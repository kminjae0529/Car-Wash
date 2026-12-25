'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  CarPartId,
  DirtAnalysisResult,
  SurfaceMaterialId,
  VehicleSegment,
} from '@/types/wash';
import {
  findNearestFrameIndexForDegree,
  getVehicleTurntableData,
  type VehicleTurntableData,
} from '@/data/vehicle-photos';
import {
  getImageVehicleBounds,
  projectVehiclePartToScreen,
  type NormalizedBounds,
} from '@/lib/car-dirt-renderer';
import {
  buildRenderStateKey,
  composeVehicleFrame,
  loadSharedCarImage,
  resolveCanonicalProfileKey,
  resolveEffectiveVr360,
  selectCanonicalReferenceFrame,
} from '@/lib/car-frame-renderer';
import {
  getPhotoMeshCamera,
  getPhotoMeshUrl,
} from '@/data/vehicle-photo-meshes';
import {
  isPartMarkerVisible,
  projectPartMarkerToPhoto,
} from '@/lib/car-part-markers';
import { loadCarMesh } from '@/lib/car-surface';
import {
  CAR_PART_META,
  DIRT_MARKER_MIN_SCORE,
  getPartDirtLevels,
} from '@/lib/dirt-analyzer';
import { DirtMarkerBadge } from '@/components/features/DirtMarkerBadge';
import { withoutPhotoDirt } from '@/lib/photo-dirt';
import { useUserTurntable } from '@/lib/user-turntable-registry';
import {
  CAR_ONLY_LAYER,
  loadPhotoCarRig,
  type PhotoCarRig,
} from '@/lib/photo-car-rig';
import type { DrawCarOnScreen } from '@/lib/wash-effect-renderer';
import type { CarColorPreset } from '@/lib/car-garage-storage';
import { primeCanonicalBaseProfile } from '@/lib/car-paint-recolor';
import {
  CAR_LENGTH_M,
  cameraYawToTurntableDegree,
  computeCarPhotoPlacement,
  nearestEquivalentYaw,
  resolveBayFov,
  resolvePartFromPhotoPoint,
  resolvePhotoWorldWidth,
  turntableDegreeToCameraYaw,
} from '@/lib/wash-bay-car-layout';

export interface WashBay3DCanvasProps {
  vehicleId: string;
  vehicleName: string;
  segment: VehicleSegment;
  color: CarColorPreset;
  materialId: SurfaceMaterialId;
  dirt: DirtAnalysisResult;
  dirtSeed: number;
  /** Model-year photo chosen on the home studio; replaces the turntable frames */
  overridePhotoSrc?: string;
  cameraFocusPart: CarPartId | null;
  showDirtMarkers: boolean;
  isWashing: boolean;
  /** Viewpoint command in turntable degrees (0=front, 90=right, 180=rear, 270=left) */
  targetViewpointDeg: number;
  targetViewpointSeq: number;
  onSelectPart: (partId: CarPartId) => void;
  onClearCameraFocus: () => void;
  onCameraAngleChange?: (deg: number) => void;
  /** Receives a function that draws only the car, as seen by the bay camera */
  onCarCaptureChange?: (drawCar: DrawCarOnScreen | null) => void;
}

interface PartCameraTarget {
  yaw: number;
  pitch: number;
  radius: number;
  label: string;
}

// A longer lens from further back matches the perspective of the studio photos
const WALK_RADIUS = 5.9;
const WALK_PITCH = 0.15;
// Vehicles with a single flat photo would look like a tilted cutout from above
const MIN_PITCH = 0.06;
const FLAT_PHOTO_MAX_PITCH = 0.28;
// The photos carry no detail of the roof, so stop before it fills the view
const MESH_MAX_PITCH = 0.26;
/** Part close-ups were framed for a 42 degree lens */
const FOCUS_RADIUS_SCALE = 1.3;
/** Same +-20 degree limit the home studio applies to single-photo vehicles */
const SINGLE_PHOTO_YAW_LIMIT = (20 * Math.PI) / 180;
const PHOTO_MAX_DIMENSION = 1280;
const DEFAULT_LOOK_AT: [number, number, number] = [0, 0.65, 0];

const PART_CAMERA_MAP: Readonly<Record<CarPartId, PartCameraTarget>> = {
  hood: {
    yaw: 0.36,
    pitch: 0.42,
    radius: 2.35,
    label: '본넷 포커스',
  },
  bumper: {
    yaw: 0.14,
    pitch: 0.14,
    radius: 2.25,
    label: '전면 범퍼 포커스',
  },
  wheel: {
    yaw: 1.38,
    pitch: 0.12,
    radius: 2.0,
    label: '휠 포커스',
  },
  tire: {
    yaw: 1.48,
    pitch: 0.09,
    radius: 1.9,
    label: '타이어 포커스',
  },
  door: {
    yaw: 1.56,
    pitch: 0.18,
    radius: 2.65,
    label: '도어 포커스',
  },
  glass: {
    yaw: 0.56,
    pitch: 0.36,
    radius: 2.45,
    label: '유리 포커스',
  },
  roof: {
    yaw: 0.82,
    pitch: 0.62,
    radius: 2.7,
    label: '루프·트렁크 포커스',
  },
};

const FLOOR_WAYPOINT_DEFS: ReadonlyArray<{
  id: string;
  label: string;
  deg: number;
}> = [
  { id: 'front', label: '정면', deg: 0 },
  { id: 'front-right', label: '전측(우)', deg: 45 },
  { id: 'right', label: '우측', deg: 90 },
  { id: 'rear-right', label: '후측(우)', deg: 135 },
  { id: 'rear', label: '후방', deg: 180 },
  { id: 'rear-left', label: '후측(좌)', deg: 225 },
  { id: 'left', label: '좌측', deg: 270 },
  { id: 'front-left', label: '전측(좌)', deg: 315 },
];

function createFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(512, 512, 60, 512, 512, 640);
    grad.addColorStop(0, '#3a424d');
    grad.addColorStop(0.55, '#2b323b');
    grad.addColorStop(1, '#181d24');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    for (let i = 0; i < 160; i++) {
      const rx = ((i * 197) % 980) + 22;
      const ry = ((i * 313) % 980) + 22;
      const rad = 18 + (i % 55);
      ctx.fillStyle =
        i % 2 === 0 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.05)';
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 2;
    for (let g = 0; g <= 1024; g += 128) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 1024);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(1024, g);
      ctx.stroke();
    }

    // Crisp white self-wash bay parking lines sized accurately for a real 4.6m car
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.84)';
    ctx.lineWidth = 12;
    ctx.strokeRect(360, 260, 304, 504);

    // Yellow front wheel-stop bar
    ctx.fillStyle = 'rgba(250, 204, 21, 0.88)';
    ctx.fillRect(410, 290, 204, 12);

    // Central galvanized steel drainage trench grate
    ctx.fillStyle = '#0f141c';
    ctx.fillRect(490, 314, 44, 424);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
    ctx.lineWidth = 3;
    ctx.strokeRect(490, 314, 44, 424);
    ctx.fillStyle = 'rgba(203, 213, 225, 0.45)';
    for (let y = 322; y < 732; y += 11) {
      ctx.fillRect(494, y, 36, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 26, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.92)');
    grad.addColorStop(0.58, 'rgba(0, 0, 0, 0.62)');
    grad.addColorStop(0.86, 'rgba(0, 0, 0, 0.18)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.save();
    ctx.scale(1, 2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.restore();
  }
  return new THREE.CanvasTexture(canvas);
}

function createHexCeilingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#141921';
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.fillStyle = '#1e2631';
    for (let x = 0; x < 1024; x += 256) {
      ctx.fillRect(x, 0, 18, 1024);
    }

    ctx.strokeStyle = '#ffffff';
    ctx.shadowColor = '#bae6fd';
    ctx.shadowBlur = 18;
    ctx.lineWidth = 7;

    const r = 68;
    const dx = r * 1.5;
    const dy = r * Math.sqrt(3);
    for (let row = 2; row <= 6; row++) {
      for (let col = 2; col <= 7; col++) {
        const cx = 140 + col * dx;
        const cy = 120 + row * dy + (col % 2 === 0 ? 0 : dy / 2);
        if (cx < 200 || cx > 824 || cy < 180 || cy > 844) continue;
        ctx.beginPath();
        for (let s = 0; s < 6; s++) {
          const a = (Math.PI / 3) * s;
          const px = cx + r * Math.cos(a);
          const py = cy + r * Math.sin(a);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCylinderBayWallTexture(
  sourceImg: HTMLImageElement,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const sy = Math.round(sourceImg.naturalHeight * 0.12);
    const sh = Math.round(sourceImg.naturalHeight * 0.52);
    ctx.drawImage(sourceImg, 0, sy, sourceImg.naturalWidth, sh, 0, 0, 2048, 512);
    const ao = ctx.createLinearGradient(0, 0, 0, 512);
    ao.addColorStop(0, 'rgba(12, 16, 24, 0.45)');
    ao.addColorStop(0.14, 'rgba(12, 16, 24, 0)');
    ao.addColorStop(0.84, 'rgba(12, 16, 24, 0)');
    ao.addColorStop(1, 'rgba(12, 16, 24, 0.52)');
    ctx.fillStyle = ao;
    ctx.fillRect(0, 0, 2048, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  return tex;
}

interface BayFrame {
  src: string;
  label: string;
  /** Where the photo was taken from, for the camera position */
  poseDegree: number;
  /** Angle the home studio uses to place dirt on this photo */
  dirtDegree: number;
}

interface RenderedBayFrame {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  bounds: NormalizedBounds;
}

/** Lets the camera loop and sliders run between frame redraws */
function waitForIdle(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => resolve(), { timeout: 120 });
    } else {
      window.setTimeout(resolve, 30);
    }
  });
}

function resolveBayFrames(
  turntable: VehicleTurntableData,
  overridePhotoSrc: string | undefined,
): BayFrame[] {
  if (overridePhotoSrc) {
    return [
      {
        src: overridePhotoSrc,
        label: '연식 스튜디오 뷰',
        poseDegree: 320,
        dirtDegree: 0,
      },
    ];
  }
  return turntable.frames.map((frame) => ({
    src: frame.src,
    label: frame.labelKo,
    poseDegree: frame.degree,
    dirtDegree: frame.degree,
  }));
}

export function WashBay3DCanvas({
  vehicleId: catalogVehicleId,
  vehicleName,
  segment,
  color: selectedColor,
  materialId: selectedMaterialId,
  dirt,
  dirtSeed,
  overridePhotoSrc: yearPhotoSrc,
  cameraFocusPart,
  showDirtMarkers,
  isWashing,
  targetViewpointDeg,
  targetViewpointSeq,
  onSelectPart,
  onClearCameraFocus,
  onCameraAngleChange,
  onCarCaptureChange,
}: WashBay3DCanvasProps) {
  // A car made from the user's own video replaces the photos, the year photo and the paint
  const userTurntable = useUserTurntable(catalogVehicleId);
  const vehicleId = userTurntable?.renderId ?? catalogVehicleId;
  const overridePhotoSrc = userTurntable ? undefined : yearPhotoSrc;
  const color = userTurntable?.color ?? selectedColor;
  const materialId = userTurntable ? 'gloss-paint' : selectedMaterialId;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredPartLabel, setHoveredPartLabel] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [carKind, setCarKind] = useState<'mesh' | 'photo'>('photo');
  const [frameLabel, setFrameLabel] = useState('');
  const [frameDegree, setFrameDegree] = useState<number | null>(null);

  const onSelectPartRef = useRef(onSelectPart);
  const onClearCameraFocusRef = useRef(onClearCameraFocus);
  const onCameraAngleChangeRef = useRef(onCameraAngleChange);
  const onCarCaptureChangeRef = useRef(onCarCaptureChange);
  useEffect(() => {
    onSelectPartRef.current = onSelectPart;
    onClearCameraFocusRef.current = onClearCameraFocus;
    onCameraAngleChangeRef.current = onCameraAngleChange;
    onCarCaptureChangeRef.current = onCarCaptureChange;
  }, [
    onSelectPart,
    onClearCameraFocus,
    onCameraAngleChange,
    onCarCaptureChange,
  ]);

  const cameraTargetRef = useRef<{
    yaw: number;
    pitch: number;
    radius: number;
    focusPart: CarPartId | null;
  }>({
    yaw: turntableDegreeToCameraYaw(targetViewpointDeg),
    pitch: WALK_PITCH,
    radius: WALK_RADIUS,
    focusPart: null,
  });

  // A video of a dirty car already shows its dirt: only draw what was added to it
  const dirtInPhoto = userTurntable?.partDirt;
  const drawnDirt = useMemo(() => withoutPhotoDirt(dirt, dirtInPhoto), [dirt, dirtInPhoto]);
  const paintStateRef = useRef({ color, materialId, dirt: drawnDirt, dirtSeed });
  const markerRefs = useRef(new Map<CarPartId, HTMLButtonElement>());
  const refreshCarRef = useRef<() => void>(() => {});
  const maxPitchRef = useRef(FLAT_PHOTO_MAX_PITCH);
  const isPartVisibleRef = useRef<(partId: CarPartId) => boolean>(() => true);

  // Redraw the parked car whenever paint or dirt changes in the editor
  useEffect(() => {
    paintStateRef.current = { color, materialId, dirt: drawnDirt, dirtSeed };
    refreshCarRef.current();
  }, [color, materialId, drawnDirt, dirtSeed]);

  // Walk the camera to the requested viewpoint
  useEffect(() => {
    if (targetViewpointSeq === 0) return;
    const target = cameraTargetRef.current;
    target.yaw = nearestEquivalentYaw(
      target.yaw,
      turntableDegreeToCameraYaw(targetViewpointDeg),
    );
    target.pitch = WALK_PITCH;
    target.radius = WALK_RADIUS;
    target.focusPart = null;
  }, [targetViewpointDeg, targetViewpointSeq]);

  // Zoom onto a part, walking around the car only when it is hidden from here
  useEffect(() => {
    const target = cameraTargetRef.current;
    target.focusPart = cameraFocusPart;
    if (!cameraFocusPart) {
      target.pitch = WALK_PITCH;
      target.radius = WALK_RADIUS;
      return;
    }
    const preset = PART_CAMERA_MAP[cameraFocusPart];
    if (!isPartVisibleRef.current(cameraFocusPart)) {
      target.yaw = nearestEquivalentYaw(target.yaw, preset.yaw);
    }
    target.pitch = Math.min(maxPitchRef.current, preset.pitch);
    target.radius = preset.radius * FOCUS_RADIUS_SCALE;
  }, [cameraFocusPart]);

  // Three.js self-wash bay with the home studio's vehicle photo parked inside
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      container.innerHTML =
        '<div style="display:flex;height:100%;align-items:center;justify-content:center;color:#cbd5e1;font-size:14px;font-weight:600;">WebGL 3D 세차장 뷰를 초기화할 수 없습니다.</div>';
      return;
    }

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(320, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
        container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#131921');

    // AAA Showroom HDR Reflections via RoomEnvironment PMREM
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      resolveBayFov(width / height, WALK_RADIUS),
      width / height,
      0.1,
      45,
    );

    // Overhead detailing garage lighting
    const hemiLight = new THREE.HemisphereLight(0xe2f2ff, 0x222c38, 1.15);
    scene.add(hemiLight);

    const overheadSpot = new THREE.DirectionalLight(0xffffff, 1.85);
    overheadSpot.position.set(1.8, 5.4, 2.4);
    scene.add(overheadSpot);

    // 1. Seamless 360° Cylindrical Self-Wash Bay Room (ZERO corners, ZERO wall seams!)
    const bayRadius = 7.4;
    const bayHeight = 4.7;

    const floorTex = createFloorTexture();
    const floorGeo = new THREE.CircleGeometry(bayRadius + 0.15, 64);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.5, // a glossier floor blows out white against the overhead light
      metalness: 0.3,
    });
    floorMat.depthWrite = false; // lets the car's reflection show below the floor
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.renderOrder = -10;
    floorMesh.userData.isFloor = true;
    scene.add(floorMesh);

    const ceilingTex = createHexCeilingTexture();
    const ceilingGeo = new THREE.CircleGeometry(bayRadius + 0.15, 64);
    ceilingGeo.rotateX(Math.PI / 2);
    const ceilingMat = new THREE.MeshBasicMaterial({ map: ceilingTex });
    const ceilingMesh = new THREE.Mesh(ceilingGeo, ceilingMat);
    ceilingMesh.position.set(0, bayHeight, 0);
    scene.add(ceilingMesh);

    const cylinderWallGeo = new THREE.CylinderGeometry(
      bayRadius,
      bayRadius,
      bayHeight,
      64,
      1,
      true,
    );
    const cylinderWallMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#3a4452'),
      side: THREE.BackSide,
    });
    const cylinderWall = new THREE.Mesh(cylinderWallGeo, cylinderWallMat);
    cylinderWall.position.set(0, bayHeight / 2, 0);
    cylinderWall.rotation.y = Math.PI;
    scene.add(cylinderWall);

    let cancelled = false;
    let loadedWallTexture: THREE.CanvasTexture | null = null;
    const wallImg = new Image();
    wallImg.onload = () => {
      if (cancelled) return;
      loadedWallTexture = createCylinderBayWallTexture(wallImg);
      cylinderWallMat.map = loadedWallTexture;
      cylinderWallMat.color.setHex(0xffffff);
      cylinderWallMat.needsUpdate = true;
    };
    wallImg.src = '/wash-bay-panorama.jpg';

    // 2. Naver Roadview 3D Floor Waypoint Rings around the Parked Car
    const waypointMeshes: THREE.Mesh[] = [];
    const waypointRingGeo = new THREE.RingGeometry(0.24, 0.35, 32);
    waypointRingGeo.rotateX(-Math.PI / 2);
    const waypointDotGeo = new THREE.CircleGeometry(0.13, 24);
    waypointDotGeo.rotateX(-Math.PI / 2);

    for (const wp of FLOOR_WAYPOINT_DEFS) {
      const rad = turntableDegreeToCameraYaw(wp.deg);
      const wx = Math.sin(rad) * 3.85;
      const wz = Math.cos(rad) * 3.85;

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(waypointRingGeo, ringMat);
      ring.position.set(wx, 0.014, wz);
      ring.userData.waypointDeg = wp.deg;
      scene.add(ring);
      waypointMeshes.push(ring);

      const dotMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.5,
      });
      const dot = new THREE.Mesh(waypointDotGeo, dotMat);
      dot.position.set(wx, 0.013, wz);
      dot.userData.waypointDeg = wp.deg;
      scene.add(dot);
      waypointMeshes.push(dot);
    }

    // Live 3D Floor Hover Cursor Ring
    const hoverRingGeo = new THREE.RingGeometry(0.28, 0.41, 36);
    hoverRingGeo.rotateX(-Math.PI / 2);
    const hoverRingMat = new THREE.MeshBasicMaterial({
      color: 0xff5a1f,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const hoverRing = new THREE.Mesh(hoverRingGeo, hoverRingMat);
    hoverRing.position.set(0, 0.02, 3.85);
    hoverRing.visible = false;
    scene.add(hoverRing);

    // 3. The home studio's car, standing on the floor and drawn by the same renderer
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(2.35, 4.75);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.position.set(0, 0.004, 0);
    scene.add(shadowPlane);

    const turntable =
      userTurntable?.turntable ?? getVehicleTurntableData(vehicleId);
    const frames = resolveBayFrames(turntable, overridePhotoSrc);
    const isVr360 = resolveEffectiveVr360(turntable, overridePhotoSrc);
    const canonicalProfileKey = resolveCanonicalProfileKey(
      vehicleId,
      overridePhotoSrc,
    );
    const canonicalFrame = isVr360
      ? selectCanonicalReferenceFrame(turntable)
      : null;
    const singlePhotoYaw = turntableDegreeToCameraYaw(
      frames[0]?.poseDegree ?? 0,
    );

    // The canvas already holds premultiplied sRGB pixels: blending them as-is matches
    // how the browser composites the same canvas on the home screen.
    const carMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    const carGeometry = new THREE.PlaneGeometry(1, 1);
    const carMesh = new THREE.Mesh(carGeometry, carMaterial);
    carMesh.renderOrder = 10;
    carMesh.visible = false;
    carMesh.layers.enable(CAR_ONLY_LAYER);
    scene.add(carMesh);

    const renderedFrames = new Map<number, RenderedBayFrame>();
    const frameVersions = frames.map(() => 0);
    let version = 1;
    let isPumping = false;
    let isCarReady = false;
    let shownFrameIndex = -1;
    let photoWorldWidth = 0;
    let rig: PhotoCarRig | null = null;

    const frameIndexForYaw = (yaw: number) =>
      frames.length > 1
        ? findNearestFrameIndexForDegree(
            turntable.frames,
            cameraYawToTurntableDegree(yaw),
          )
        : 0;

    const composeFrame = async (index: number) => {
      const frame = frames[index];
      if (!frame) return;
      const targetVersion = version;
      try {
        const [img, refImg, dirtMesh] = await Promise.all([
          loadSharedCarImage(frame.src, 'high'),
          canonicalFrame ? loadSharedCarImage(canonicalFrame.src) : null,
          isVr360 ? loadCarMesh(vehicleId) : null,
        ]);
        if (cancelled) return;
        const bounds = getImageVehicleBounds(img);
        if (refImg && canonicalFrame) {
          primeCanonicalBaseProfile(refImg, canonicalProfileKey);
        }
        if (photoWorldWidth === 0) {
          photoWorldWidth =
            refImg && canonicalFrame
              ? resolvePhotoWorldWidth(
                  segment,
                  getImageVehicleBounds(refImg),
                  canonicalFrame.degree,
                )
              : resolvePhotoWorldWidth(segment, bounds, frame.poseDegree);
        }

        const paint = paintStateRef.current;
        const isMatte =
          paint.materialId === 'matte-paint' ||
          Boolean(paint.color.isMatteDefault);
        const canvas =
          renderedFrames.get(index)?.canvas ?? document.createElement('canvas');
        composeVehicleFrame(canvas, img, {
          color: paint.color,
          isMatte,
          renderStateKey: buildRenderStateKey({
            vehicleId,
            rawImageSrc: frame.src,
            colorId: paint.color.id,
            targetHex: paint.color.hex,
            accentHex: paint.color.accentHex,
            isMatte,
            maxDimension: PHOTO_MAX_DIMENSION,
          }),
          canonicalProfileKey,
          maxDimension: PHOTO_MAX_DIMENSION,
          dirt: paint.dirt,
          dirtSeed: paint.dirtSeed,
          degree: frame.dirtDegree,
          mesh: dirtMesh,
        });

        let rendered = renderedFrames.get(index);
        if (!rendered) {
          const texture = new THREE.CanvasTexture(canvas);
          // The mesh shader writes photo pixels as-is, so they must not be decoded
          texture.colorSpace = rig ? THREE.NoColorSpace : THREE.SRGBColorSpace;
          texture.premultiplyAlpha = true;
          texture.anisotropy = 8;
          rendered = { canvas, texture, bounds };
          renderedFrames.set(index, rendered);
          rig?.setPhoto(index, texture);
        }
        rendered.texture.needsUpdate = true;
        rig?.setPaint(
          paint.color.hex,
          getPartDirtLevels(paint.dirt).roof / 100,
          isMatte,
        );
        setLoadState('ready');
      } catch {
        if (!cancelled && renderedFrames.size === 0) setLoadState('error');
      }
      frameVersions[index] = targetVersion;
    };

    // Draw the visible angle first, then the remaining angles from nearest to farthest
    const pumpFrames = async () => {
      if (isPumping) return;
      isPumping = true;
      while (!cancelled) {
        const center = frameIndexForYaw(cameraTargetRef.current.yaw);
        let next = -1;
        let nextDistance = Number.POSITIVE_INFINITY;
        for (let i = 0; i < frames.length; i += 1) {
          if (frameVersions[i] === version) continue;
          const gap = Math.abs(i - center);
          const distance = Math.min(gap, frames.length - gap);
          if (distance < nextDistance) {
            next = i;
            nextDistance = distance;
          }
        }
        if (next < 0) break;
        await composeFrame(next);
        await waitForIdle();
      }
      isPumping = false;
    };
    refreshCarRef.current = () => {
      version += 1;
      if (isCarReady) void pumpFrames();
    };

    // Vehicles with 360 photos get the reconstructed 3D mesh; others stand as a photo
    const prepareCar = async () => {
      const meshCamera = isVr360 ? getPhotoMeshCamera(vehicleId) : null;
      if (meshCamera) {
        const loaded = await loadPhotoCarRig({
          url: getPhotoMeshUrl(vehicleId),
          camera: meshCamera,
          degrees: frames.map((frame) => frame.poseDegree),
          lengthMeters: CAR_LENGTH_M[segment],
        }).catch(() => null);
        if (cancelled) {
          loaded?.dispose();
          return;
        }
        if (loaded) {
          rig = loaded;
          maxPitchRef.current = MESH_MAX_PITCH;
          scene.add(loaded.group);
          shadowPlane.scale.set(
            (loaded.size.width * 1.3) / 2.35,
            1,
            (loaded.size.length * 1.12) / 4.75,
          );
          shadowMat.opacity = 0.9;
          setCarKind('mesh');
        }
      }
      isCarReady = true;
      void pumpFrames();
    };
    void prepareCar();

    const showFrame = (index: number) => {
      const frame = frames[index];
      if (!frame || index === shownFrameIndex) return;
      shownFrameIndex = index;
      setFrameLabel(frame.label);
      setFrameDegree(frame.poseDegree);
    };

    const layoutCar = (yaw: number) => {
      if (rig) {
        showFrame(rig.update(yaw, camera.position));
        return;
      }
      const wantedIndex = frameIndexForYaw(yaw);
      const index = renderedFrames.has(wantedIndex)
        ? wantedIndex
        : shownFrameIndex;
      const frame = frames[index];
      const rendered = renderedFrames.get(index);
      if (!frame || !rendered) return;

      if (index !== shownFrameIndex) {
        carMaterial.map = rendered.texture;
        carMaterial.needsUpdate = true;
        carMesh.visible = true;
        showFrame(index);
      }
      const placement = computeCarPhotoPlacement({
        photoWorldWidth,
        photoAspect: rendered.canvas.width / rendered.canvas.height,
        bounds: rendered.bounds,
        degree: frame.poseDegree,
        cameraDistance: WALK_RADIUS,
      });
      // A single photo keeps its own pose; turntable frames always face the camera
      const facingYaw = frames.length > 1 ? yaw : singlePhotoYaw;
      const shiftX =
        frames.length > 1
          ? 0
          : (0.5 - (rendered.bounds.minX + rendered.bounds.maxX) / 2) *
            placement.width;
      carMesh.scale.set(placement.width, placement.height, 1);
      carMesh.rotation.y = facingYaw;
      carMesh.position.set(
        Math.sin(facingYaw) * placement.forward + Math.cos(facingYaw) * shiftX,
        placement.centerY,
        Math.cos(facingYaw) * placement.forward - Math.sin(facingYaw) * shiftX,
      );
      carMesh.updateMatrixWorld();
    };

    isPartVisibleRef.current = (partId) => {
      const frame = frames[shownFrameIndex];
      return (
        frames.length <= 1 ||
        !frame ||
        projectVehiclePartToScreen(partId, frame.dirtDegree).opacity >= 0.6
      );
    };

    const partAnchor = new THREE.Vector3();
    const resolveLookAt = (partId: CarPartId | null): THREE.Vector3 => {
      if (partId && rig) {
        return rig.getPartAnchor(partId, cameraTargetRef.current.yaw, partAnchor);
      }
      const frame = frames[shownFrameIndex];
      const rendered = renderedFrames.get(shownFrameIndex);
      if (!partId || !frame || !rendered) {
        return partAnchor.set(...DEFAULT_LOOK_AT);
      }
      const anchor = projectVehiclePartToScreen(
        partId,
        frame.dirtDegree,
        rendered.bounds,
      );
      return carMesh.localToWorld(
        partAnchor.set(
          anchor.xPercent / 100 - 0.5,
          0.5 - anchor.yPercent / 100,
          0,
        ),
      );
    };

    /** Keeps the HTML dirt markers glued to the car while the camera moves */
    const markerPoint = new THREE.Vector3();
    const layoutMarkers = (cameraYaw: number) => {
      const frame = frames[shownFrameIndex];
      const rendered = renderedFrames.get(shownFrameIndex);
      for (const [partId, element] of markerRefs.current) {
        if (!frame || !rendered) {
          element.style.visibility = 'hidden';
          continue;
        }
        if (rig) {
          rig.getPartAnchor(partId, cameraYaw, markerPoint, true);
        } else {
          const point = projectPartMarkerToPhoto(
            partId,
            frame.poseDegree,
            rendered.bounds,
            null,
          );
          carMesh.localToWorld(markerPoint.set(point.x - 0.5, 0.5 - point.y, 0));
        }
        markerPoint.project(camera);
        element.style.left = `${((markerPoint.x + 1) * 50).toFixed(2)}%`;
        element.style.top = `${((1 - markerPoint.y) * 50).toFixed(2)}%`;
        element.style.visibility =
          isPartMarkerVisible(partId, frame.poseDegree) && markerPoint.z < 1
            ? 'visible'
            : 'hidden';
      }
    };

    /** Part under the pointer, ignoring the transparent area around the car */
    const pickPart = (): CarPartId | null => {
      const frame = frames[shownFrameIndex];
      const rendered = renderedFrames.get(shownFrameIndex);
      if (!frame || !rendered) return null;
      const { canvas, bounds } = rendered;
      if (rig) {
        const point = rig.pick(raycaster, shownFrameIndex);
        return (
          point &&
          resolvePartFromPhotoPoint(
            point.x,
            point.y,
            frame.dirtDegree,
            bounds,
            canvas.width / canvas.height,
          )
        );
      }
      const uv = raycaster.intersectObject(carMesh, false)[0]?.uv;
      if (!uv) return null;
      const alpha =
        canvas
          .getContext('2d')
          ?.getImageData(
            Math.min(canvas.width - 1, Math.floor(uv.x * canvas.width)),
            Math.min(canvas.height - 1, Math.floor((1 - uv.y) * canvas.height)),
            1,
            1,
          ).data[3] ?? 0;
      if (alpha < 150) return null;
      return resolvePartFromPhotoPoint(
        uv.x,
        1 - uv.y,
        frame.dirtDegree,
        bounds,
        canvas.width / canvas.height,
      );
    };

    // Pointer / Raycaster Interaction (GTA Los Santos Customs Orbit + Floor Walk + Part Zoom)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragMovedPx = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    };

    const handlePointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragMovedPx = 0;
      renderer.domElement.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: PointerEvent) => {
      updateNdc(e.clientX, e.clientY);

      if (isDragging) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        dragMovedPx += Math.hypot(dx, dy);
        dragStartX = e.clientX;
        dragStartY = e.clientY;

        // Orbit only the camera; the car stays parked
        cameraTargetRef.current.yaw -= dx * 0.0075;
        cameraTargetRef.current.pitch = Math.max(
          MIN_PITCH,
          Math.min(maxPitchRef.current, cameraTargetRef.current.pitch + dy * 0.005),
        );
        hoverRing.visible = false;
        return;
      }

      raycaster.setFromCamera(pointerNdc, camera);
      const partId = pickPart();
      if (partId) {
        hoverRing.visible = false;
        renderer.domElement.style.cursor = 'pointer';
        setHoveredPartLabel(`${PART_CAMERA_MAP[partId].label} (클릭하여 확대)`);
        return;
      }

      const floorHits = raycaster.intersectObject(floorMesh, false);
      if (floorHits.length > 0) {
        const pt = floorHits[0]?.point;
        if (pt && Math.hypot(pt.x, pt.z) > 1.75 && Math.hypot(pt.x, pt.z) < 6.4) {
          hoverRing.position.set(pt.x, 0.02, pt.z);
          hoverRing.visible = true;
          renderer.domElement.style.cursor = 'pointer';
          setHoveredPartLabel('바닥 클릭 → 이 위치로 걸어 이동');
          return;
        }
      }

      hoverRing.visible = false;
      renderer.domElement.style.cursor = 'grab';
      setHoveredPartLabel(null);
    };

    const handlePointerUp = (e: PointerEvent) => {
      const wasClick = isDragging && dragMovedPx < 7;
      isDragging = false;
      if (renderer.domElement.hasPointerCapture(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId);
      }
      if (!wasClick) return;

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);

      const partId = pickPart();
      if (partId) {
        onSelectPartRef.current(partId);
        return;
      }

      const wpHits = raycaster.intersectObjects(waypointMeshes, false);
      if (wpHits.length > 0) {
        const deg = wpHits[0]?.object.userData.waypointDeg as number | undefined;
        if (deg !== undefined) {
          cameraTargetRef.current.yaw = nearestEquivalentYaw(
            cameraTargetRef.current.yaw,
            turntableDegreeToCameraYaw(deg),
          );
          cameraTargetRef.current.pitch = WALK_PITCH;
          cameraTargetRef.current.radius = WALK_RADIUS;
          cameraTargetRef.current.focusPart = null;
          onClearCameraFocusRef.current();
          return;
        }
      }

      const floorHits = raycaster.intersectObject(floorMesh, false);
      if (floorHits.length > 0) {
        const pt = floorHits[0]?.point;
        if (pt && Math.hypot(pt.x, pt.z) > 1.5) {
          cameraTargetRef.current.yaw = nearestEquivalentYaw(
            cameraTargetRef.current.yaw,
            Math.atan2(pt.x, pt.z),
          );
          cameraTargetRef.current.pitch = WALK_PITCH;
          cameraTargetRef.current.radius = WALK_RADIUS;
          cameraTargetRef.current.focusPart = null;
          onClearCameraFocusRef.current();
        }
      }
    };

    const handlePointerLeave = () => {
      hoverRing.visible = false;
      setHoveredPartLabel(null);
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointercancel', handlePointerUp);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(320, container.clientHeight);
      camera.aspect = w / h;
      camera.fov = resolveBayFov(w / h, WALK_RADIUS);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Smooth camera walk loop
    let currentYaw = cameraTargetRef.current.yaw;
    let currentPitch = cameraTargetRef.current.pitch;
    let currentRadius = cameraTargetRef.current.radius;
    const currentLookAt = new THREE.Vector3(...DEFAULT_LOOK_AT);
    let lastReportedDeg = -999;
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const tgt = cameraTargetRef.current;
      if (frames.length <= 1) {
        const near = nearestEquivalentYaw(tgt.yaw, singlePhotoYaw);
        tgt.yaw = Math.max(
          near - SINGLE_PHOTO_YAW_LIMIT,
          Math.min(near + SINGLE_PHOTO_YAW_LIMIT, tgt.yaw),
        );
      }

      const lerpFactor = 0.1;
      currentYaw += (tgt.yaw - currentYaw) * lerpFactor;
      currentPitch += (tgt.pitch - currentPitch) * lerpFactor;
      currentRadius += (tgt.radius - currentRadius) * lerpFactor;
      layoutCar(currentYaw);
      currentLookAt.lerp(resolveLookAt(tgt.focusPart), lerpFactor);

      const horizR = Math.cos(currentPitch) * currentRadius;
      const camX = currentLookAt.x + Math.sin(currentYaw) * horizR;
      const camZ = currentLookAt.z + Math.cos(currentYaw) * horizR;
      const camY = Math.max(
        0.38,
        currentLookAt.y + Math.sin(currentPitch) * currentRadius,
      );

      camera.position.set(camX, camY, camZ);
      camera.lookAt(currentLookAt);

      const normDeg = Math.round(cameraYawToTurntableDegree(currentYaw));
      if (Math.abs(normDeg - lastReportedDeg) >= 3) {
        lastReportedDeg = normDeg;
        onCameraAngleChangeRef.current?.(normDeg);
      }

      renderer.render(scene, camera);
      layoutMarkers(currentYaw);
    };
    animate();

    const captureTarget = new THREE.WebGLRenderTarget(1, 1);
    const captureCamera = new THREE.PerspectiveCamera();
    captureCamera.layers.set(CAR_ONLY_LAYER);
    onCarCaptureChangeRef.current?.((ctx, w, h) => {
      if (cancelled || !isCarReady) return false;
      captureCamera.copy(camera, false);
      captureCamera.layers.set(CAR_ONLY_LAYER);
      captureTarget.setSize(w, h);
      const background = scene.background;
      scene.background = null;
      renderer.setRenderTarget(captureTarget);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scene, captureCamera);
      const pixels = new Uint8Array(w * h * 4);
      renderer.readRenderTargetPixels(captureTarget, 0, 0, w, h, pixels);
      renderer.setRenderTarget(null);
      scene.background = background;
      const image = ctx.createImageData(w, h);
      for (let y = 0; y < h; y += 1) {
        const row = (h - 1 - y) * w * 4;
        image.data.set(pixels.subarray(row, row + w * 4), y * w * 4);
      }
      ctx.putImageData(image, 0, 0);
      return true;
    });

    return () => {
      cancelled = true;
      onCarCaptureChangeRef.current?.(null);
      captureTarget.dispose();
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointercancel', handlePointerUp);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      floorTex.dispose();
      ceilingTex.dispose();
      shadowTex.dispose();
      cylinderWallGeo.dispose();
      cylinderWallMat.dispose();
      rig?.dispose();
      carGeometry.dispose();
      carMaterial.dispose();
      for (const rendered of renderedFrames.values()) {
        rendered.texture.dispose();
      }
      envRT.dispose();
      if (loadedWallTexture) {
        loadedWallTexture.dispose();
      }
      renderer.dispose();
      refreshCarRef.current = () => {};
    };
  }, [vehicleId, userTurntable, segment, overridePhotoSrc]);

  const partDirt = getPartDirtLevels(dirt);

  return (
    <div
      className="relative h-[clamp(420px,58vh,600px)] w-full overflow-hidden"
      data-testid="wash-bay-3d-canvas-wrapper"
      data-load-state={loadState}
      data-car-kind={carKind}
      data-frame-degree={frameDegree ?? undefined}
      data-dirt-score={dirt.overallDirtScore}
    >
      <div
        ref={containerRef}
        role="img"
        aria-label={`${vehicleName} ${frameLabel} 360도 차량 이미지, 3D 셀프 세차장 · 오염도 ${dirt.overallDirtScore}%`}
        className="h-full w-full touch-none"
      />

      {loadState !== 'ready' ? (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#131921]/70 text-sm font-bold text-slate-200 backdrop-blur-xs">
          {loadState === 'loading'
            ? '내 차를 세차장 베이에 입고하는 중...'
            : '차량 이미지를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'}
        </div>
      ) : null}

      {showDirtMarkers && loadState === 'ready' ? (
        <div
          role="group"
          aria-label="차량 오염 부위 표시"
          data-testid="bay-dirt-markers-layer"
          className="pointer-events-none absolute inset-0 z-10"
        >
          {CAR_PART_META.filter(
            ({ id }) => partDirt[id] >= DIRT_MARKER_MIN_SCORE,
          ).map(({ id, labelKo, shortLabelKo }) => (
            <button
              key={id}
              ref={(element) => {
                if (element) markerRefs.current.set(id, element);
                else markerRefs.current.delete(id);
              }}
              type="button"
              data-testid={`bay-dirt-marker-${id}`}
              aria-label={`${labelKo} 오염도 ${partDirt[id]}% 선택`}
              onClick={() => onSelectPart(id)}
              style={{ visibility: 'hidden' }}
              className="pointer-events-auto absolute -translate-x-[7px] -translate-y-1/2"
            >
              <DirtMarkerBadge
                label={shortLabelKo}
                value={partDirt[id]}
                isHighlighted={cameraFocusPart === id}
              />
            </button>
          ))}
        </div>
      ) : null}

      {/* Top-Left Focus Reset Pill */}
      {cameraFocusPart ? (
        <div className="pointer-events-auto absolute top-3 left-4 z-30 flex items-center gap-1.5">
          <span className="rounded-full bg-[#FF5A1F] px-3 py-1 text-xs font-bold text-white shadow-sm">
            {PART_CAMERA_MAP[cameraFocusPart].label}
          </span>
          <button
            type="button"
            data-testid="camera-zoom-reset-btn"
            onClick={onClearCameraFocus}
            className="rounded-full border border-white/25 bg-black/75 px-3 py-1 text-xs font-bold text-white shadow-sm backdrop-blur-xs transition hover:bg-black"
          >
            전체 보기
          </button>
        </div>
      ) : null}

      {/* Bottom-Center Live 3D Hover Hint */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-4 ${
          isWashing ? 'invisible' : ''
        }`}
      >
        <span className="rounded-full border border-white/15 bg-black/65 px-3.5 py-1.5 text-xs font-semibold text-slate-100 backdrop-blur-md">
          {hoveredPartLabel ??
            '바닥 클릭으로 걸어 이동 · 드래그로 둘러보기 · 부위 클릭 시 확대'}
        </span>
      </div>
    </div>
  );
}
