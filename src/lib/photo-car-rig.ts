import * as THREE from 'three';
import { PART_ANCHORS, PART_MARKER_ANCHORS } from '@/lib/car-part-markers';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  createPhotoProjection,
  projectMeshPointToPhoto,
  resolveMeshLength,
  selectPhotoBlend,
  type PhotoProjection,
} from '@/lib/photo-car-projection';
import type { CarPartId, PhotoMeshCamera } from '@/types/wash';

const VERTEX_SHADER = /* glsl */ `
invariant gl_Position;
uniform mat4 photoA;
uniform mat4 photoB;
uniform float floorY;
uniform float meterScale;
varying vec4 vPhotoA;
varying vec4 vPhotoB;
varying vec3 vNormalLocal;
varying vec3 vViewLocal;
varying float vHeight;
uniform vec3 cameraLocal;
void main() {
  vec4 local = vec4(position, 1.0);
  vPhotoA = photoA * local;
  vPhotoB = photoB * local;
  vNormalLocal = normal;
  vViewLocal = cameraLocal - position;
  vHeight = (position.y - floorY) * meterScale;
  gl_Position = projectionMatrix * modelViewMatrix * local;
}`;

// Photo texels are premultiplied sRGB and are written straight to the canvas, exactly
// like the browser composites the home studio's 2D canvas.
const FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D mapA;
uniform sampler2D mapB;
uniform float blend;
uniform vec3 toCameraA;
uniform vec3 toCameraB;
uniform vec3 paint;
uniform float gloss;
uniform float reflection;
varying vec4 vPhotoA;
varying vec4 vPhotoB;
varying vec3 vNormalLocal;
varying vec3 vViewLocal;
varying float vHeight;
void main() {
  vec3 n = normalize(vNormalLocal);
  vec4 color = mix(
    texture2D(mapA, vPhotoA.xy / vPhotoA.w),
    texture2D(mapB, vPhotoB.xy / vPhotoB.w),
    blend
  );

  // The photos were taken at eye level, so the roof and far hood are barely visible in
  // them. Cover those upward faces with the paint color instead of stretched pixels.
  float facing = mix(dot(n, toCameraA), dot(n, toCameraB), blend);
  // Low upward faces are only the photo's floor shadow caught in the silhouette.
  float body = smoothstep(0.45, 0.6, vHeight);
  float up = smoothstep(0.6, 0.88, n.y) * body;
  float unseen = max(1.0 - smoothstep(0.04, 0.2, facing), 1.0 - color.a);
  // Seen from above, flat panels switch to paint entirely; glass is steeper and stays.
  float fromAbove = smoothstep(0.17, 0.34, normalize(vViewLocal).y);
  float panel = smoothstep(0.95, 0.985, n.y) * fromAbove * body;
  color = mix(color, vec4(paint * (0.8 + 0.12 * n.y), 1.0), max(up * unseen, panel));

  float under = smoothstep(0.5, 0.85, -n.y);
  color = mix(color, vec4(0.03, 0.035, 0.04, 1.0), under);
  if (color.a < 0.02) discard;

  // Bay lighting: LED ceiling from above, darker toward the floor
  vec3 light = mix(vec3(0.8, 0.83, 0.88), vec3(1.0), smoothstep(-0.5, 0.7, n.y));
  light *= mix(0.72, 1.0, smoothstep(0.0, 0.55, vHeight));
  color.rgb *= light;
  float glare = pow(max(reflect(-normalize(vViewLocal), n).y, 0.0), 24.0);
  color.rgb += glare * gloss * smoothstep(0.3, 0.8, n.y) * color.a;

  if (reflection > 0.0) {
    color *= reflection * (1.0 - smoothstep(0.0, 1.0, vHeight));
  }
  gl_FragColor = color;
}`;

/** Also shown on this layer: only the car itself, without its reflection */
export const CAR_ONLY_LAYER = 1;

export interface PhotoCarRig {
  group: THREE.Group;
  size: { width: number; height: number; length: number };
  setPhoto: (index: number, texture: THREE.Texture) => void;
  setPaint: (hex: string, dust: number, isMatte: boolean) => void;
  /** Chooses the photos for this viewpoint; returns the dominant photo index */
  update: (cameraYaw: number, cameraPosition: THREE.Vector3) => number;
  getPartAnchor: (
    partId: CarPartId,
    cameraYaw: number,
    out: THREE.Vector3,
    forMarker?: boolean,
  ) => THREE.Vector3;
  /** Photo position under the ray, or null when it misses the car */
  pick: (raycaster: THREE.Raycaster, photoIndex: number) => { x: number; y: number } | null;
  dispose: () => void;
}

/** Real 3D car: a mesh reconstructed from the turntable photos, textured by those photos */
export async function loadPhotoCarRig(params: {
  url: string;
  camera: PhotoMeshCamera;
  degrees: readonly number[];
  lengthMeters: number;
}): Promise<PhotoCarRig> {
  const gltf = await new GLTFLoader().loadAsync(params.url);
  let source: THREE.Mesh | null = null;
  gltf.scene.traverse((child) => {
    if (!source && child instanceof THREE.Mesh) source = child;
  });
  if (!source) throw new Error(`No mesh in ${params.url}`);
  const geometry = (source as THREE.Mesh).geometry;
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  const box = geometry.boundingBox ?? new THREE.Box3();
  const extent = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const scale =
    resolveMeshLength(params.lengthMeters, extent.y / extent.z) / extent.z;

  const projections: PhotoProjection[] = params.degrees.map((degree) =>
    createPhotoProjection(params.camera, degree),
  );
  const matrices = projections.map(({ matrix }) =>
    new THREE.Matrix4().fromArray([...matrix]).transpose(),
  );
  const photos = new Map<number, THREE.Texture>();

  const uniforms = {
    mapA: { value: null as THREE.Texture | null },
    mapB: { value: null as THREE.Texture | null },
    photoA: { value: new THREE.Matrix4() },
    photoB: { value: new THREE.Matrix4() },
    toCameraA: { value: new THREE.Vector3() },
    toCameraB: { value: new THREE.Vector3() },
    blend: { value: 0 },
    paint: { value: new THREE.Vector3(1, 1, 1) },
    gloss: { value: 0.16 },
    floorY: { value: box.min.y },
    meterScale: { value: scale },
    cameraLocal: { value: new THREE.Vector3() },
  };
  const createMaterial = (reflection: number) =>
    new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { ...uniforms, reflection: { value: reflection } },
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
  const carMaterial = createMaterial(0);
  const reflectionMaterial = createMaterial(0.42);
  // Shares the vertex shader so both passes land on exactly the same depth
  const depthMaterial = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }',
    uniforms,
    colorWrite: false,
    transparent: true, // stays in the sorted queue, right before the color pass
  });

  const group = new THREE.Group();
  group.visible = false;
  const addCopy = (material: THREE.Material, order: number, mirrored: boolean) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.set(scale, mirrored ? -scale : scale, scale);
    mesh.position.set(
      -center.x * scale,
      (mirrored ? 1 : -1) * box.min.y * scale,
      -center.z * scale,
    );
    mesh.renderOrder = order;
    group.add(mesh);
    return mesh;
  };
  // Depth first, so only the nearest surface of the translucent car is ever blended
  addCopy(depthMaterial, -6, true);
  addCopy(reflectionMaterial, -5, true);
  addCopy(depthMaterial, 9, false).layers.enable(CAR_ONLY_LAYER);
  const carMesh = addCopy(carMaterial, 10, false);
  carMesh.layers.enable(CAR_ONLY_LAYER);
  group.updateMatrixWorld(true);

  const size = {
    width: extent.x * scale,
    height: extent.y * scale,
    length: extent.z * scale,
  };

  return {
    group,
    size,
    setPhoto: (index, texture) => {
      photos.set(index, texture);
      group.visible = true;
    },
    setPaint: (hex, dust, isMatte) => {
      const value = Number.parseInt(hex.replace('#', ''), 16);
      const mixDust = (channel: number, dustChannel: number) =>
        (channel * (1 - dust * 0.45) + dustChannel * dust * 0.45) / 255;
      uniforms.paint.value.set(
        mixDust((value >> 16) & 255, 150),
        mixDust((value >> 8) & 255, 134),
        mixDust(value & 255, 108),
      );
      uniforms.gloss.value = (isMatte ? 0.04 : 0.16) * (1 - dust * 0.85);
    },
    update: (cameraYaw, cameraPosition) => {
      const available = [...photos.keys()].map((index) => ({
        index,
        yaw: projections[index]?.yaw ?? 0,
      }));
      const choice = selectPhotoBlend(available, cameraYaw);
      if (!choice) return -1;
      const { primary, secondary } = choice;
      uniforms.mapA.value = photos.get(primary) ?? null;
      uniforms.mapB.value = photos.get(secondary) ?? null;
      uniforms.photoA.value.copy(matrices[primary] ?? uniforms.photoA.value);
      uniforms.photoB.value.copy(matrices[secondary] ?? uniforms.photoB.value);
      uniforms.toCameraA.value.fromArray([...(projections[primary]?.toCamera ?? [])]);
      uniforms.toCameraB.value.fromArray([...(projections[secondary]?.toCamera ?? [])]);
      uniforms.blend.value = choice.weight;
      uniforms.cameraLocal.value.copy(cameraPosition);
      carMesh.worldToLocal(uniforms.cameraLocal.value);
      return primary;
    },
    getPartAnchor: (partId, cameraYaw, out, forMarker = false) => {
      const [side, height, nose] = (
        forMarker ? PART_MARKER_ANCHORS : PART_ANCHORS
      )[partId];
      return out.set(
        side * (Math.sin(cameraYaw) >= 0 ? 1 : -1) * (size.width / 2),
        height * size.height,
        forMarker && partId === 'wheel'
          ? (params.camera.wheels.frontZ - center.z) * scale
          : forMarker && partId === 'tire'
            ? (params.camera.wheels.rearZ - center.z) * scale
            : nose * (size.length / 2),
      );
    },
    pick: (raycaster, photoIndex) => {
      const projection = projections[photoIndex];
      const hit = raycaster.intersectObject(carMesh, false)[0];
      if (!projection || !hit) return null;
      return projectMeshPointToPhoto(projection, carMesh.worldToLocal(hit.point.clone()));
    },
    dispose: () => {
      geometry.dispose();
      carMaterial.dispose();
      reflectionMaterial.dispose();
      depthMaterial.dispose();
    },
  };
}
