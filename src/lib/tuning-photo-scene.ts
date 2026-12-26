import * as THREE from 'three';
import type { TuningView } from '@/data/tuning-options';
import { getVehicleColorPresets } from '@/data/vehicle-colors';
import { getPhotoWheels, hasPhotoWheels } from '@/data/vehicle-photo-wheels';
import type { TurntableFrame } from '@/data/vehicle-photos';
import {
  buildRenderStateKey,
  loadSharedCarImage,
  paintVehicleFrame,
  restorePlates,
} from '@/lib/car-frame-renderer';
import { computeForegroundBounds } from '@/lib/car-paint-recolor';
import { readPaintMap } from '@/lib/paint-area';
import {
  createGlowTexture,
  createParticles,
  createStudioEnvironment,
} from '@/lib/tuning-effects';
import {
  createPaintMap,
  PROBE_HEX,
  repaintPhoto,
  type PaintMap,
} from '@/lib/tuning-photo-paint';
import type { TuningScene, TuningSceneOptions } from '@/lib/tuning-scene';
import {
  createWheelKit,
  RIM_EDGE,
  RIM_FACE_Z,
  setRimFinish,
} from '@/lib/tuning-wheels';
import { getActiveTurntable, getUserTurntable } from '@/lib/user-turntable-registry';
import type { PhotoWheel, TunedCar } from '@/types/wash';

/** The photo is this many units wide; x and y of the stage are photo coordinates */
const PHOTO_WIDTH = 10;
const TEXTURE_SIZE = 1280;
const MAX_WHEELS = 2;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeIn = (t: number) => t ** 3;

/** null when the car already has this color in its photo */
export function getRepaintHex(vehicleId: string, paintHex: string): string | null {
  const factory = getVehicleColorPresets(vehicleId)[0];
  return factory?.isPhotoNative && factory.hex.toLowerCase() === paintHex ? null : paintHex;
}

/** Orientation of a round wheel that is seen as this ellipse */
export function getWheelRotation(wheel: PhotoWheel): THREE.Matrix4 {
  const lean = Math.sqrt(Math.max(0, 1 - wheel.ratio ** 2));
  // The short axis of the ellipse points along the axle; y grows upward here
  const outward = new THREE.Vector3(
    wheel.facing * Math.cos(wheel.tilt) * lean,
    -wheel.facing * Math.sin(wheel.tilt) * lean,
    wheel.ratio,
  );
  const up = new THREE.Vector3(Math.sin(wheel.tilt), Math.cos(wheel.tilt), 0);
  const across = new THREE.Vector3().crossVectors(up, outward);
  return new THREE.Matrix4().makeBasis(across, up, outward);
}

// Photos are premultiplied sRGB and go to the canvas unchanged
const PHOTO_VERTEX = /* glsl */ `
varying vec2 vUv;
varying vec2 vPlace;
void main() {
  vUv = uv;
  vPlace = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const PHOTO_FRAGMENT = /* glsl */ `
uniform sampler2D uOld;
uniform sampler2D uNew;
uniform float uEdge;  // the new coat covers everything on its far side
uniform float uSide;  // +1: the coat moves from left to right
uniform float uFade;
varying vec2 vUv;
varying vec2 vPlace;
void main() {
  float wave = sin(vPlace.y * 9.0) * 0.05 + sin(vPlace.y * 23.0) * 0.02;
  float fresh = smoothstep(-0.12, 0.12, (uEdge - vPlace.x + wave) * uSide);
  gl_FragColor = mix(texture2D(uOld, vUv), texture2D(uNew, vUv), fresh) * uFade;
  if (gl_FragColor.a < 0.004) discard;
}`;

interface Coat {
  /** null: the color of the photo */
  hex: string | null;
  isMatte: boolean;
  textures: Map<number, THREE.CanvasTexture>;
}

interface PhotoSet {
  vehicleId: string;
  /** Filmed by the user: shown as is */
  isOwn: boolean;
  frames: readonly TurntableFrame[];
  images: Map<number, HTMLImageElement>;
  paintMaps: Map<number, PaintMap>;
  defaultFrame: number;
  aspect: number;
  /** Car in the first photo, in stage units */
  box: { left: number; right: number; top: number; bottom: number };
}

interface WheelSlot {
  /** Placed on the photo's wheel; its children keep to a tire radius of 1 */
  holder: THREE.Group;
  mask: THREE.Mesh;
  brake: THREE.Group;
  rim: THREE.Group;
  /** The wheel of the photo, cut out for the moment it comes off */
  cutout: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
}

interface Tween {
  startedAt: number;
  duration: number;
  update: (t: number) => void;
}

/** Tunes a catalog vehicle on its own photos: new paint, 3D wheels and floor light */
export function createPhotoTuningScene(
  container: HTMLElement,
  options: TuningSceneOptions,
): TuningScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, stencil: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.85;
  renderer.domElement.style.cssText =
    'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const environment = createStudioEnvironment(renderer);
  scene.environment = environment.texture;
  const key = new THREE.DirectionalLight('#ffffff', 1.4);
  key.position.set(-2, 6, 7);
  scene.add(key);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  camera.position.z = 30;

  // --- floor
  const spotTexture = createGlowTexture([
    [0, 'rgba(120,134,152,0.8)'],
    [0.6, 'rgba(60,70,84,0.35)'],
    [1, 'rgba(20,24,30,0)'],
  ]);
  const glowTexture = createGlowTexture([
    [0, 'rgba(255,255,255,1)'],
    [0.5, 'rgba(255,255,255,0.6)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
  const addFloor = (texture: THREE.Texture, order: number, blending: THREE.Blending) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        toneMapped: false,
        blending,
      }),
    );
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  };
  const spot = addFloor(spotTexture, 0, THREE.NormalBlending);
  const glow = addFloor(glowTexture, 1, THREE.AdditiveBlending);
  glow.material.color.set('#000000');

  // --- car photo
  const createPhotoMaterial = () =>
    new THREE.ShaderMaterial({
      vertexShader: PHOTO_VERTEX,
      fragmentShader: PHOTO_FRAGMENT,
      uniforms: {
        uOld: { value: null as THREE.Texture | null },
        uNew: { value: null as THREE.Texture | null },
        uEdge: { value: 100 },
        uSide: { value: 1 },
        uFade: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
  const photoMaterial = createPhotoMaterial();
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), photoMaterial);
  photo.renderOrder = 2;
  photo.visible = false;
  scene.add(photo);

  // --- wheels: drawn inside the opening of the photo's tire
  const kit = createWheelKit();
  const caliperMaterial = new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 1 });
  const wheelMaterials: THREE.Material[] = [
    kit.materials.rim,
    kit.materials.rotor,
    kit.materials.well,
    caliperMaterial,
  ];
  wheelMaterials.forEach((material) => {
    material.stencilWrite = true;
    material.stencilRef = 1;
    // Same queue as the transparent photo, so the draw order below is kept
    material.transparent = true;
  });
  const clipToTires = (isClipped: boolean) => {
    kit.materials.rim.stencilFunc = isClipped ? THREE.EqualStencilFunc : THREE.AlwaysStencilFunc;
  };
  kit.materials.rotor.stencilFunc = THREE.EqualStencilFunc;
  kit.materials.well.stencilFunc = THREE.EqualStencilFunc;
  caliperMaterial.stencilFunc = THREE.EqualStencilFunc;
  clipToTires(true);
  const maskMaterial = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    depthTest: false,
    transparent: true,
    stencilWrite: true,
    stencilRef: 1,
    stencilZPass: THREE.ReplaceStencilOp,
  });
  const maskShape = new THREE.CircleGeometry(RIM_EDGE + 0.004, 72).translate(0, 0, RIM_FACE_Z);
  const slots: WheelSlot[] = Array.from({ length: MAX_WHEELS }, () => {
    const holder = new THREE.Group();
    const mask = new THREE.Mesh(maskShape, maskMaterial);
    mask.renderOrder = 3;
    const brake = kit.buildBrake(caliperMaterial);
    brake.traverse((part) => {
      part.renderOrder = 4;
    });
    const rim = new THREE.Group();
    const cutout = new THREE.Mesh(new THREE.BufferGeometry(), createPhotoMaterial());
    cutout.renderOrder = 6;
    cutout.visible = false;
    holder.add(mask, brake, rim);
    holder.visible = false;
    scene.add(holder, cutout);
    return { holder, mask, brake, rim, cutout };
  });

  const particles = createParticles(9);
  const particleMaterial = particles.points.material;
  particleMaterial.sizeAttenuation = false;
  particleMaterial.depthTest = false;
  particles.points.renderOrder = 7;
  scene.add(particles.points);

  let isDisposed = false;
  let set: PhotoSet | null = null;
  let shown: TunedCar | null = null;
  let coat: Coat | null = null;
  let previousCoat: Coat | null = null;
  let frame = 0;
  let wantedFrame = 0;
  let turnClock = 0;
  let hasCustomWheels = false;

  // --- animations, the same rule as the 3D stage: a second tap finishes the first one
  const tweens = new Map<string, Tween>();
  let isBusy = false;
  let snapshotDue = false;
  const finishTween = (name: string) => {
    const tween = tweens.get(name);
    tweens.delete(name);
    tween?.update(1);
  };
  const animate = (name: string, duration: number, instant: boolean, update: (t: number) => void) => {
    finishTween(name);
    snapshotDue = true;
    if (instant || options.isReducedMotion) {
      update(1);
      return;
    }
    update(0);
    tweens.set(name, { startedAt: performance.now(), duration, update });
  };

  // --- photos
  const loadImage = async (photos: PhotoSet, index: number) => {
    const ready = photos.images.get(index);
    if (ready) return ready;
    const image = await loadSharedCarImage(photos.frames[index]!.src, 'high');
    photos.images.set(index, image);
    return image;
  };

  const getPaintMap = (photos: PhotoSet, index: number, image: HTMLImageElement, photo: ImageData) => {
    const ready = photos.paintMaps.get(index);
    if (ready) return ready;
    const exact = readPaintMap(image, photo);
    if (exact) {
      photos.paintMaps.set(index, exact);
      return exact;
    }
    const probe = document.createElement('canvas');
    const color = { id: 'tuning-probe', nameKo: '', hex: PROBE_HEX, accentHex: PROBE_HEX };
    paintVehicleFrame(probe, image, {
      color,
      isMatte: false,
      renderStateKey: buildRenderStateKey({
        vehicleId: photos.vehicleId,
        rawImageSrc: photos.frames[index]!.src,
        colorId: color.id,
        targetHex: color.hex,
        accentHex: color.accentHex,
        isMatte: false,
        maxDimension: TEXTURE_SIZE,
      }),
      canonicalProfileKey: photos.vehicleId,
      maxDimension: TEXTURE_SIZE,
    });
    const { width, height } = photo;
    const fitted = document.createElement('canvas');
    fitted.width = width;
    fitted.height = height;
    const ctx = fitted.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(probe, 0, 0, width, height);
    const map = createPaintMap(
      photo.data,
      ctx.getImageData(0, 0, width, height).data,
      width,
      height,
      getPhotoWheels(photos.vehicleId, index),
    );
    photos.paintMaps.set(index, map);
    return map;
  };

  const getTexture = (photos: PhotoSet, wanted: Coat, index: number) => {
    const ready = wanted.textures.get(index);
    if (ready) return ready;
    const image = photos.images.get(index);
    if (!image) return null;
    const scale = Math.min(1, TEXTURE_SIZE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const needsPaint = !photos.isOwn && (wanted.hex !== null || wanted.isMatte);
    const ctx = canvas.getContext('2d', { willReadFrequently: needsPaint });
    ctx?.drawImage(image, 0, 0, canvas.width, canvas.height);
    if (ctx && needsPaint) {
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const map = getPaintMap(photos, index, image, pixels);
      if (map) {
        repaintPhoto(pixels.data, map, wanted.hex, wanted.isMatte);
        ctx.putImageData(pixels, 0, 0);
        restorePlates(canvas, image);
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.premultiplyAlpha = true;
    texture.colorSpace = THREE.NoColorSpace;
    texture.anisotropy = 4;
    wanted.textures.set(index, texture);
    return texture;
  };

  const disposeCoat = (old: Coat | null) => {
    old?.textures.forEach((texture) => texture.dispose());
    old?.textures.clear();
  };

  /** Puts the wheels where this photo shows them */
  const placeWheels = (photos: PhotoSet, index: number) => {
    const wheels = getPhotoWheels(photos.vehicleId, index);
    slots.forEach((slot, i) => {
      const wheel = wheels[i];
      slot.holder.userData.wheel = wheel ?? null;
      slot.holder.visible = Boolean(wheel) && hasCustomWheels;
      if (!wheel) return;
      // Slightly larger, so that no edge of the old rim shows around the new one
      const scale = (wheel.radius * PHOTO_WIDTH * 1.025) / RIM_EDGE;
      const rotation = getWheelRotation(wheel);
      slot.holder.setRotationFromMatrix(rotation);
      slot.holder.scale.setScalar(scale);
      // The ellipse is the front edge of the rim, which lies ahead of the axle's middle
      const face = new THREE.Vector3(0, 0, RIM_FACE_Z * scale).applyMatrix4(rotation);
      slot.holder.position
        .set((wheel.x - 0.5) * PHOTO_WIDTH, (0.5 * photos.aspect - wheel.y) * PHOTO_WIDTH, 8)
        .sub(face);
    });
  };

  const showFrame = (index: number): boolean => {
    if (!set || !coat) return false;
    const texture = getTexture(set, coat, index);
    if (!texture) return false;
    frame = index;
    photo.scale.set(1, 1, 1);
    photoMaterial.uniforms.uNew!.value = texture;
    photoMaterial.uniforms.uOld!.value =
      (previousCoat && getTexture(set, previousCoat, index)) || texture;
    photo.visible = true;
    placeWheels(set, index);
    return true;
  };

  const prefetch = (photos: PhotoSet, index: number) => {
    const count = photos.frames.length;
    if (count < 2) return;
    for (const step of [1, -1, 2, -2]) {
      void loadImage(photos, (index + step + count) % count).catch(() => undefined);
    }
  };

  // --- camera
  const eye = { x: 0, y: 0, width: PHOTO_WIDTH };
  let viewName: TuningView = 'whole';
  let stageAspect = 1.6;
  const getWantedEye = (photos: PhotoSet) => {
    const { left, right, top, bottom } = photos.box;
    const whole = {
      x: (left + right) / 2,
      y: (top + bottom) / 2,
      width: Math.max((right - left) * 1.14, (top - bottom) * 1.5 * stageAspect),
    };
    if (viewName !== 'wheel') return whole;
    const wheels = getPhotoWheels(photos.vehicleId, frame);
    const nearest = wheels.reduce<PhotoWheel | null>(
      (best, wheel) => (!best || wheel.radius > best.radius ? wheel : best),
      null,
    );
    if (!nearest) return whole;
    const width = nearest.radius * PHOTO_WIDTH * 5.2 * Math.max(1, stageAspect);
    return {
      x: (nearest.x - 0.5) * PHOTO_WIDTH,
      y: (0.5 * photos.aspect - nearest.y) * PHOTO_WIDTH + nearest.radius * PHOTO_WIDTH * 0.35,
      width: Math.min(whole.width, width),
    };
  };
  const placeCamera = (x: number, y: number, width: number, aspect: number) => {
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = width / aspect / 2;
    camera.bottom = -width / aspect / 2;
    camera.position.x = x;
    camera.position.y = y;
    camera.updateProjectionMatrix();
  };
  const resize = () => {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height, false);
    stageAspect = width / height;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  let dragX: number | null = null;
  let dragRest = 0;
  const handleDown = (event: PointerEvent) => {
    dragX = event.clientX;
    dragRest = 0;
    renderer.domElement.setPointerCapture(event.pointerId);
  };
  const handleMove = (event: PointerEvent) => {
    if (dragX === null || !set || set.frames.length < 2) return;
    dragRest += event.clientX - dragX;
    dragX = event.clientX;
    const step = Math.max(14, container.clientWidth / (set.frames.length * 1.2));
    const frames = Math.trunc(dragRest / step);
    if (frames === 0) return;
    dragRest -= frames * step;
    // Dragging to the right turns the car's nose to the right
    const count = set.frames.length;
    const isRising = degreeStep(set) > 0;
    wantedFrame = (wantedFrame + (isRising ? -frames : frames) + count * 10) % count;
  };
  const handleUp = () => {
    dragX = null;
  };
  renderer.domElement.addEventListener('pointerdown', handleDown);
  renderer.domElement.addEventListener('pointermove', handleMove);
  renderer.domElement.addEventListener('pointerup', handleUp);
  renderer.domElement.addEventListener('pointercancel', handleUp);

  /** Turns toward the photo that shows the wheels best */
  const turnToWheels = (photos: PhotoSet) => {
    let best = -1;
    let bestScore = -Infinity;
    const count = photos.frames.length;
    for (let i = 0; i < count; i += 1) {
      const wheels = getPhotoWheels(photos.vehicleId, i);
      if (wheels.length === 0) continue;
      const gap = Math.min(Math.abs(i - frame), count - Math.abs(i - frame));
      const front = Math.max(...wheels.map(({ radius, ratio }) => radius * 14 + ratio));
      const score = front + (wheels.length > 1 ? 0.3 : 0) - gap * 0.12;
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    if (best >= 0) wantedFrame = best;
  };

  // --- parts
  const spark = new THREE.Color('#ffc46b');
  const point = new THREE.Vector3();

  const swapWheels = (photos: PhotoSet, config: TunedCar, instant: boolean) => {
    finishTween('wheels');
    const design = config.wheelDesign;
    const hadCustom = hasCustomWheels;
    const moves = slots.map((slot) => {
      const wheel = slot.holder.userData.wheel as PhotoWheel | null;
      const old = slot.rim.children[0] ?? null;
      const next = design === 'stock' ? null : kit.buildRim(design);
      if (next) next.renderOrder = 5;
      if (old) old.renderOrder = 6;
      if (wheel) cutOutWheel(slot, wheel, photos);
      return { slot, wheel, old, next, hasLanded: false };
    });
    const source = photoMaterial.uniforms.uNew!.value as THREE.Texture | null;
    slots.forEach(({ cutout }) => {
      cutout.material.uniforms.uNew!.value = source;
      cutout.material.uniforms.uOld!.value = source;
    });
    animate('wheels', 2100, instant, (t) => {
      const isDone = t >= 1;
      clipToTires(isDone);
      hasCustomWheels = isDone ? design !== 'stock' : true;
      moves.forEach((move, index) => {
        const { slot, wheel, old, next } = move;
        slot.holder.visible = Boolean(wheel) && hasCustomWheels;
        const local = clamp01((t - index * 0.08) / 0.92);
        const off = easeIn(clamp01(local / 0.42));
        const on = easeOut(clamp01((local - 0.46) / 0.54));
        if (old) {
          old.visible = local < 0.42;
          old.position.z = off * 1.9;
          old.rotation.z = -off * 7;
          if (isDone) old.removeFromParent();
        }
        const comesFromPhoto = !hadCustom;
        const returnsToPhoto = design === 'stock';
        const { cutout } = slot;
        cutout.visible =
          Boolean(wheel) &&
          !isDone &&
          ((comesFromPhoto && local < 0.42) || (returnsToPhoto && local >= 0.46));
        if (cutout.visible && wheel) {
          const away = local < 0.42 ? off : 1 - on;
          const reach = wheel.radius * PHOTO_WIDTH * 2.4 * away;
          cutout.position.x = cutout.userData.x + wheel.facing * reach;
          cutout.position.y = cutout.userData.y - reach * 0.25;
          cutout.scale.setScalar(1 + away * 0.12);
          cutout.material.uniforms.uFade!.value = 1 - away * away;
        }
        if (next) {
          if (local >= 0.46 && next.parent !== slot.rim) slot.rim.add(next);
          next.position.z = (1 - on) * 1.9;
          next.rotation.z = (1 - on) * 10;
          next.scale.setScalar(0.8 + 0.2 * on);
        }
        if (local > 0.95 && !isDone && !move.hasLanded && wheel) {
          move.hasLanded = true;
          for (let i = 0; i < 22; i += 1) {
            const angle = Math.random() * Math.PI * 2;
            const radius = wheel.radius * PHOTO_WIDTH;
            point.set(
              cutout.userData.x + Math.cos(angle) * radius * wheel.ratio,
              cutout.userData.y + Math.sin(angle) * radius,
              12,
            );
            particles.emit(point, spark, 3, 5);
          }
        }
      });
    });
  };

  const cutOutWheel = (slot: WheelSlot, wheel: PhotoWheel, photos: PhotoSet) => {
    const { cutout } = slot;
    const x = (wheel.x - 0.5) * PHOTO_WIDTH;
    const y = (0.5 * photos.aspect - wheel.y) * PHOTO_WIDTH;
    const points: number[] = [0, 0, 0];
    const uvs: number[] = [wheel.x, 1 - wheel.y / photos.aspect];
    const indices: number[] = [];
    const corners = 48;
    for (let i = 0; i <= corners; i += 1) {
      const angle = (i / corners) * Math.PI * 2;
      const u = Math.cos(angle) * wheel.radius * wheel.ratio;
      const v = Math.sin(angle) * wheel.radius;
      const dx = u * Math.cos(wheel.tilt) - v * Math.sin(wheel.tilt);
      const dy = u * Math.sin(wheel.tilt) + v * Math.cos(wheel.tilt);
      points.push(dx * PHOTO_WIDTH, -dy * PHOTO_WIDTH, 0);
      uvs.push(wheel.x + dx, 1 - (wheel.y + dy) / photos.aspect);
      if (i > 0) indices.push(0, i, i + 1);
    }
    cutout.geometry.dispose();
    cutout.geometry = new THREE.BufferGeometry();
    cutout.geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    cutout.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    cutout.geometry.setIndex(indices);
    cutout.material.side = THREE.DoubleSide;
    cutout.userData = { x, y };
    cutout.position.set(x, y, 10);
  };

  const repaint = (photos: PhotoSet, config: TunedCar, instant: boolean) => {
    finishTween('paint');
    const next: Coat = {
      hex: photos.isOwn ? null : getRepaintHex(photos.vehicleId, config.paintHex),
      isMatte: config.finish === 'matte',
      textures: new Map(),
    };
    if (coat && coat.hex === next.hex && coat.isMatte === next.isMatte) return;
    previousCoat = coat;
    coat = next;
    showFrame(frame);
    const wheel = getPhotoWheels(photos.vehicleId, frame)[0];
    const side = wheel?.facing ?? 1;
    const { left, right, top, bottom } = photos.box;
    const mist = new THREE.Color(config.paintHex).lerp(new THREE.Color('#ffffff'), 0.25);
    const from = side > 0 ? left - 0.4 : right + 0.4;
    const to = side > 0 ? right + 0.4 : left - 0.4;
    photoMaterial.uniforms.uSide!.value = side;
    animate('paint', 2100, instant || !previousCoat, (t) => {
      const x = from + (to - from) * easeInOut(t);
      photoMaterial.uniforms.uEdge!.value = t >= 1 ? side * 100 : x;
      if (t > 0 && t < 1) {
        for (let i = 0; i < 5; i += 1) {
          point.set(x, bottom + (0.15 + Math.random() * 0.75) * (top - bottom), 12);
          particles.emit(point, mist, 1.1, 0.4);
        }
      }
      if (t >= 1) {
        disposeCoat(previousCoat);
        previousCoat = null;
        photoMaterial.uniforms.uOld!.value = photoMaterial.uniforms.uNew!.value;
      }
    });
  };

  const fadeColor = (
    name: string,
    material: THREE.MeshStandardMaterial,
    hex: string,
    instant: boolean,
  ) => {
    const start = material.color.clone();
    const target = new THREE.Color(hex);
    animate(name, 900, instant, (t) => {
      material.color.lerpColors(start, target, easeInOut(t));
    });
  };

  const applyParts = (photos: PhotoSet, config: TunedCar, before: TunedCar | null) => {
    const instant = before === null;
    const changed = (...fields: (keyof TunedCar)[]) =>
      !before || fields.some((field) => before[field] !== config[field]);
    if (changed('paintHex', 'finish')) repaint(photos, config, instant);
    if (changed('wheelDesign')) swapWheels(photos, config, instant);
    if (changed('wheelHex')) {
      setRimFinish(kit.materials.rim, config.wheelHex);
      fadeColor('rims', kit.materials.rim, config.wheelHex, instant);
    }
    if (changed('caliperHex')) fadeColor('calipers', caliperMaterial, config.caliperHex, instant);
    if (changed('glowHex')) {
      const color = new THREE.Color(config.glowHex ?? '#000000');
      animate('glow', 1300, instant, (t) => {
        // Neon tubes flicker before they stay on
        const flicker = t < 0.55 && Math.sin(t * 90) + Math.sin(t * 37) < 0.2 ? 0.15 : 1;
        glow.material.color.copy(color).multiplyScalar(flicker * clamp01(t * 1.6));
      });
    }
  };

  const loadPhotos = async (vehicleId: string): Promise<PhotoSet> => {
    const own = getUserTurntable(vehicleId);
    const turntable = getActiveTurntable(vehicleId);
    const defaultFrame = turntable.frames[turntable.defaultFrameIndex]
      ? turntable.defaultFrameIndex
      : 0;
    const photos: PhotoSet = {
      vehicleId: own?.renderId ?? vehicleId,
      isOwn: own !== null,
      frames: turntable.frames,
      images: new Map(),
      paintMaps: new Map(),
      defaultFrame,
      aspect: 1,
      box: { left: -5, right: 5, top: 2, bottom: -2 },
    };
    const image = await loadImage(photos, defaultFrame);
    const width = 360;
    const height = Math.round((width * image.naturalHeight) / image.naturalWidth);
    photos.aspect = image.naturalHeight / image.naturalWidth;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      ctx.drawImage(image, 0, 0, width, height);
      const bounds = computeForegroundBounds(
        ctx.getImageData(0, 0, width, height).data,
        width,
        height,
      );
      const unit = PHOTO_WIDTH / width;
      photos.box = {
        left: bounds.minX * unit - PHOTO_WIDTH / 2,
        right: bounds.maxX * unit - PHOTO_WIDTH / 2,
        top: (height / 2 - bounds.minY) * unit,
        bottom: (height / 2 - bounds.maxY) * unit,
      };
    }
    return photos;
  };

  const layFloor = ({ box, aspect }: PhotoSet) => {
    const width = box.right - box.left;
    const center = (box.left + box.right) / 2;
    photo.geometry.dispose();
    photo.geometry = new THREE.PlaneGeometry(PHOTO_WIDTH, PHOTO_WIDTH * aspect);
    spot.scale.set(width * 1.9, width * 0.62, 1);
    spot.position.set(center, box.bottom + width * 0.05, -2);
    glow.scale.set(width * 1.22, width * 0.24, 1);
    glow.position.set(center, box.bottom + width * 0.05, -1);
  };

  const takeSnapshot = (photos: PhotoSet) => {
    const ratio = renderer.getPixelRatio();
    const width = Math.min(256, container.clientWidth);
    const height = Math.round((width * 9) / 16);
    if (height > container.clientHeight) return;
    const picture = document.createElement('canvas');
    picture.width = 256;
    picture.height = 144;
    const ctx = picture.getContext('2d');
    if (!ctx) return;
    const { left, right, top, bottom } = photos.box;
    const hidden = [spot, glow, particles.points];
    hidden.forEach((object) => {
      object.visible = false;
    });
    placeCamera(
      (left + right) / 2,
      (top + bottom) / 2,
      Math.max((right - left) * 1.06, (top - bottom) * 1.1 * (16 / 9)),
      16 / 9,
    );
    renderer.setViewport(0, 0, width, height);
    renderer.render(scene, camera);
    ctx.drawImage(
      renderer.domElement,
      0,
      renderer.domElement.height - height * ratio,
      width * ratio,
      height * ratio,
      0,
      0,
      256,
      144,
    );
    hidden.forEach((object) => {
      object.visible = true;
    });
    renderer.setViewport(0, 0, container.clientWidth, container.clientHeight);
    options.onSnapshot(picture.toDataURL('image/png'));
  };

  let previous = performance.now();
  let frameId = 0;
  const tick = (now: number) => {
    frameId = window.requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0, now - previous) / 1000);
    previous = now;
    for (const [name, tween] of [...tweens]) {
      const t = clamp01((now - tween.startedAt) / tween.duration);
      if (t >= 1) finishTween(name);
      else tween.update(t);
    }
    particles.step(dt);

    turnClock += dt;
    if (set && wantedFrame !== frame && turnClock > 0.055) {
      // Coats and wheels are cut to one photo: finish them before the car turns
      finishTween('paint');
      finishTween('wheels');
      const count = set.frames.length;
      const ahead = (wantedFrame - frame + count) % count;
      const next = (frame + (ahead <= count / 2 ? 1 : count - 1)) % count;
      void loadImage(set, next).catch(() => undefined);
      if (showFrame(next)) {
        turnClock = 0;
        if (next === wantedFrame) snapshotDue = true;
        prefetch(set, next);
      }
    }

    if (set) {
      if (!tweens.size && snapshotDue && wantedFrame === frame) {
        snapshotDue = false;
        takeSnapshot(set);
      }
      const wanted = getWantedEye(set);
      const follow = options.isReducedMotion ? 1 : 1 - Math.exp(-dt * 5);
      eye.x += (wanted.x - eye.x) * follow;
      eye.y += (wanted.y - eye.y) * follow;
      eye.width += (wanted.width - eye.width) * follow;
      const slide = arrival * (set.box.right - set.box.left) * 1.3;
      placeCamera(eye.x - slide, eye.y, eye.width, stageAspect);
    }
    renderer.render(scene, camera);
    const busyNow = tweens.size > 0;
    if (busyNow !== isBusy) {
      isBusy = busyNow;
      options.onBusyChange(isBusy);
    }
  };
  let arrival = 0;
  frameId = window.requestAnimationFrame(tick);

  let loadCount = 0;
  return {
    hasWheels: () => set !== null && hasPhotoWheels(set.vehicleId),
    apply: async (config, instant = false) => {
      if (!config.vehicleId) return;
      if (!shown || shown.vehicleId !== config.vehicleId) {
        loadCount += 1;
        const ticket = loadCount;
        shown = config;
        set = null;
        const photos = await loadPhotos(config.vehicleId).catch((error: unknown) => {
          // Lets the next choice try again
          if (ticket === loadCount) shown = null;
          throw error;
        });
        if (isDisposed || ticket !== loadCount) return;
        [...tweens.keys()].forEach(finishTween);
        disposeCoat(coat);
        coat = null;
        slots.forEach(({ rim }) => rim.clear());
        hasCustomWheels = false;
        set = photos;
        frame = photos.defaultFrame;
        wantedFrame = frame;
        layFloor(photos);
        placeWheels(photos, frame);
        applyParts(photos, shown, null);
        prefetch(photos, frame);
        Object.assign(eye, getWantedEye(photos));
        if (viewName === 'wheel') turnToWheels(photos);
        if (!instant) {
          animate('arrive', 1000, false, (t) => {
            arrival = 1 - easeOut(t);
          });
        }
        return;
      }
      const before = shown;
      shown = config;
      // Still loading: the newest choice is applied when the photos arrive
      if (set) applyParts(set, config, before);
    },
    setView: (name) => {
      viewName = name;
      if (!set) return;
      if (name === 'wheel') turnToWheels(set);
    },
    dispose: () => {
      isDisposed = true;
      window.cancelAnimationFrame(frameId);
      observer.disconnect();
      disposeCoat(coat);
      disposeCoat(previousCoat);
      [spot, glow, photo].forEach((mesh) => {
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
      slots.forEach(({ cutout }) => {
        cutout.geometry.dispose();
        cutout.material.dispose();
      });
      [spotTexture, glowTexture].forEach((texture) => texture.dispose());
      maskShape.dispose();
      maskMaterial.dispose();
      caliperMaterial.dispose();
      kit.dispose();
      particles.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

/** Sign of the turntable angle from one photo to the next */
function degreeStep({ frames }: PhotoSet): number {
  const first = frames[0]?.degree ?? 0;
  const second = frames[1]?.degree ?? 0;
  return ((second - first + 540) % 360) - 180;
}
