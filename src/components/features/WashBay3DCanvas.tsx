'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type {
  CarPartId,
  DirtAnalysisResult,
  SurfaceMaterialId,
  VehicleSegment,
} from '@/types/wash';
import type { CarColorPreset } from '@/lib/car-garage-storage';
import { getVehicleTurntableData } from '@/data/vehicle-photos';
import {
  getImageVehicleBounds,
  renderProceduralDirtCanvas,
} from '@/lib/car-dirt-renderer';
import {
  needsBodyPaintRecolorForImage,
  primeCanonicalBaseProfile,
  recolorCarImageToCanvas,
} from '@/lib/car-paint-recolor';
import { getPartDirtLevels } from '@/lib/dirt-analyzer';

export interface WashBay3DCanvasProps {
  vehicleId: string;
  vehicleName: string;
  segment: VehicleSegment;
  color: CarColorPreset;
  materialId: SurfaceMaterialId;
  dirt: DirtAnalysisResult;
  selectedPart: CarPartId;
  cameraFocusPart: CarPartId | null;
  /** External viewpoint command (angle in degrees: 0=front, 90=right, 180=rear, 270=left) */
  targetViewpointDeg: number;
  targetViewpointSeq: number;
  onSelectPart: (partId: CarPartId) => void;
  onClearCameraFocus: () => void;
  onCameraAngleChange?: (deg: number) => void;
}

interface PartCameraTarget {
  /** Camera world orbit yaw in radians (0 = +Z front, +PI/2 = +X driver-left-side, PI = -Z rear) */
  yaw: number;
  pitch: number;
  radius: number;
  lookAt: [number, number, number];
  label: string;
}

const WALK_RADIUS = 4.75;
const WALK_PITCH = 0.13;
const DEFAULT_LOOK_AT: [number, number, number] = [0, 0.72, 0];

const PART_CAMERA_MAP: Readonly<Record<CarPartId, PartCameraTarget>> = {
  hood: {
    yaw: 0.32,
    pitch: 0.24,
    radius: 2.65,
    lookAt: [0, 0.88, 0.8],
    label: '본넷 포커스',
  },
  bumper: {
    yaw: 0.14,
    pitch: 0.1,
    radius: 2.55,
    lookAt: [0, 0.48, 1.15],
    label: '전면 범퍼 포커스',
  },
  wheel: {
    yaw: 1.32,
    pitch: 0.09,
    radius: 2.55,
    lookAt: [0.35, 0.4, 0.65],
    label: '휠 포커스',
  },
  tire: {
    yaw: 1.44,
    pitch: 0.08,
    radius: 2.45,
    lookAt: [0.4, 0.34, 0.65],
    label: '타이어 포커스',
  },
  door: {
    yaw: 1.56,
    pitch: 0.13,
    radius: 2.9,
    lookAt: [0.25, 0.74, 0],
    label: '도어 포커스',
  },
  glass: {
    yaw: 0.48,
    pitch: 0.22,
    radius: 2.75,
    lookAt: [0, 1.15, 0.3],
    label: '유리 포커스',
  },
  roof: {
    yaw: 0.76,
    pitch: 0.3,
    radius: 2.95,
    lookAt: [0, 1.32, -0.15],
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
    // Wet dark-gray epoxy concrete base
    const grad = ctx.createRadialGradient(512, 512, 60, 512, 512, 640);
    grad.addColorStop(0, '#3a424d');
    grad.addColorStop(0.55, '#2b323b');
    grad.addColorStop(1, '#181d24');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle concrete moisture blotches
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

    // Subtle floor tile joints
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

    // Crisp white Korean self-wash bay parking boundary box
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.82)';
    ctx.lineWidth = 14;
    ctx.strokeRect(320, 200, 384, 624);

    // Yellow front wheel-stop bar inside bay
    ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.fillRect(390, 232, 244, 14);

    // Central galvanized steel drainage trench grate
    ctx.fillStyle = '#0f141c';
    ctx.fillRect(486, 256, 52, 540);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
    ctx.lineWidth = 3;
    ctx.strokeRect(486, 256, 52, 540);
    ctx.fillStyle = 'rgba(203, 213, 225, 0.45)';
    for (let y = 264; y < 790; y += 12) {
      ctx.fillRect(490, y, 44, 4);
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
    const grad = ctx.createRadialGradient(128, 256, 26, 128, 256, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.52)');
    grad.addColorStop(0.85, 'rgba(0, 0, 0, 0.14)');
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
    ctx.fillStyle = '#151a22';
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

/** Seamless 360° cylindrical wall texture cropped cleanly from the full-width photorealistic wash bay panorama */
function createCylinderBayWallTexture(
  sourceImg: HTMLImageElement,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Full 100% width of the seamless 360° Korean self-wash bay panorama, wall band only (no ceiling/floor seam distortion)
    const sy = Math.round(sourceImg.naturalHeight * 0.12);
    const sh = Math.round(sourceImg.naturalHeight * 0.52);
    ctx.drawImage(sourceImg, 0, sy, sourceImg.naturalWidth, sh, 0, 0, 2048, 512);
    // Subtle top/bottom ambient occlusion gradient so cylinder blends seamlessly into ceiling & wet epoxy floor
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

/** Invisible 3D raycast hitboxes fixed to the parked car's real world volume for clicking parts */
function buildInvisiblePartHitboxes(): {
  group: THREE.Group;
  meshes: THREE.Mesh[];
  disposables: Array<{ dispose: () => void }>;
} {
  const group = new THREE.Group();
  const meshes: THREE.Mesh[] = [];
  const disposables: Array<{ dispose: () => void }> = [];
  const invisibleMat = new THREE.MeshBasicMaterial({
    visible: false,
    transparent: true,
    opacity: 0,
  });
  disposables.push(invisibleMat);

  const addHitbox = (
    partId: CarPartId,
    size: [number, number, number],
    pos: [number, number, number],
  ) => {
    const geo = new THREE.BoxGeometry(size[0], size[1], size[2]);
    disposables.push(geo);
    const mesh = new THREE.Mesh(geo, invisibleMat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.userData.partId = partId;
    group.add(mesh);
    meshes.push(mesh);
  };

  // Accurate parked IONIQ 5 3D spatial hit volumes (car faces +Z)
  addHitbox('hood', [1.75, 0.35, 1.15], [0, 0.96, 1.55]);
  addHitbox('bumper', [1.88, 0.55, 0.55], [0, 0.5, 2.08]);
  addHitbox('bumper', [1.88, 0.55, 0.45], [0, 0.52, -2.08]);
  addHitbox('glass', [1.56, 0.52, 2.1], [0, 1.24, 0.02]);
  addHitbox('roof', [1.52, 0.25, 1.85], [0, 1.54, -0.35]);
  addHitbox('door', [0.28, 0.72, 2.15], [0.88, 0.72, 0]);
  addHitbox('door', [0.28, 0.72, 2.15], [-0.88, 0.72, 0]);

  // 4 Wheels & Tires
  for (const sx of [-0.88, 0.88] as const) {
    for (const sz of [1.42, -1.42] as const) {
      addHitbox('wheel', [0.32, 0.46, 0.46], [sx, 0.38, sz]);
      addHitbox('tire', [0.34, 0.74, 0.74], [sx, 0.38, sz]);
    }
  }

  return { group, meshes, disposables };
}

interface LoadedStudioFrame {
  index: number;
  degree: number;
  src: string;
  img: HTMLImageElement;
  /** Exact normalized bottom of the car's tires inside the PNG (e.g. 0.8485 = 15.15% bottom transparent padding) */
  bottomRatio: number;
}

/** Renders an official studio PNG frame with live OEM paint recolor + 7-part procedural dirt onto a GPU texture */
function renderStudioFrameToTexture(
  frame: LoadedStudioFrame,
  vehicleId: string,
  color: CarColorPreset,
  isMatte: boolean,
  dirt: DirtAnalysisResult,
): THREE.CanvasTexture {
  const { img } = frame;
  const natW = img.naturalWidth || 960;
  const natH = img.naturalHeight || 540;
  const maxDim = 960;
  const scale = Math.min(1, maxDim / Math.max(natW, natH));
  const w = Math.max(1, Math.round(natW * scale));
  const h = Math.max(1, Math.round(natH * scale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const ctx = outCanvas.getContext('2d');

  if (ctx) {
    const canonicalProfileKey = `${vehicleId}::canonical`;
    const renderKey = `${vehicleId}::3dbay::${frame.index}::${color.id}::${isMatte ? 'm' : 'g'}`;
    const needsRecolor = needsBodyPaintRecolorForImage(
      img,
      color.id,
      color.hex,
      {
        isMatte,
        canonicalProfileKey,
        accentHex: color.accentHex,
      },
    );

    if (needsRecolor) {
      const recolored = recolorCarImageToCanvas(img, color.hex, renderKey, {
        isMatte,
        accentHex: color.accentHex,
        canonicalProfileKey,
        maxDimension: maxDim,
      });
      if (recolored.width > 0 && recolored.height > 0) {
        ctx.drawImage(recolored, 0, 0, w, h);
      } else {
        ctx.drawImage(img, 0, 0, w, h);
      }
    } else {
      ctx.drawImage(img, 0, 0, w, h);
    }

    // Composite live 7-part procedural dirt overlay directly onto the photorealistic vehicle
    const partDirt = getPartDirtLevels(dirt);
    const hasAnyDirt =
      dirt.overallDirtScore > 0 ||
      Object.values(partDirt).some((val) => val > 0);
    if (hasAnyDirt) {
      const dirtCanvas = document.createElement('canvas');
      dirtCanvas.width = w;
      dirtCanvas.height = h;
      renderProceduralDirtCanvas(dirtCanvas, img, dirt, frame.degree, 42, {
        partDirt,
      });
      ctx.drawImage(dirtCanvas, 0, 0, w, h);
    }
  }

  const tex = new THREE.CanvasTexture(outCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  return tex;
}

export function WashBay3DCanvas({
  vehicleId,
  vehicleName,
  color,
  materialId,
  dirt,
  cameraFocusPart,
  targetViewpointDeg,
  targetViewpointSeq,
  onSelectPart,
  onClearCameraFocus,
  onCameraAngleChange,
}: WashBay3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredPartLabel, setHoveredPartLabel] = useState<string | null>(null);
  const [loadedFrameCount, setLoadedFrameCount] = useState(0);
  const [totalFrameCount, setTotalFrameCount] = useState(20);

  const onSelectPartRef = useRef(onSelectPart);
  const onCameraAngleChangeRef = useRef(onCameraAngleChange);
  useEffect(() => {
    onSelectPartRef.current = onSelectPart;
    onCameraAngleChangeRef.current = onCameraAngleChange;
  }, [onSelectPart, onCameraAngleChange]);

  const cameraTargetRef = useRef<{
    yaw: number;
    pitch: number;
    radius: number;
    lookAt: THREE.Vector3;
  }>({
    yaw: 0,
    pitch: WALK_PITCH,
    radius: WALK_RADIUS,
    lookAt: new THREE.Vector3(...DEFAULT_LOOK_AT),
  });

  // Store loaded official studio frames + GPU textures (re-rendered when color/dirt changes)
  const loadedFramesRef = useRef<LoadedStudioFrame[]>([]);
  const frameTexturesRef = useRef<Map<number, THREE.CanvasTexture>>(new Map());
  const renderConfigRef = useRef({
    vehicleId,
    color,
    isMatte: materialId === 'matte-paint',
    dirt,
    version: 0,
  });

  // Invalidate GPU texture cache when paint color, matte/gloss material, or dirt changes
  useEffect(() => {
    renderConfigRef.current = {
      vehicleId,
      color,
      isMatte: materialId === 'matte-paint',
      dirt,
      version: renderConfigRef.current.version + 1,
    };
    for (const tex of frameTexturesRef.current.values()) {
      tex.dispose();
    }
    frameTexturesRef.current.clear();
  }, [vehicleId, color, materialId, dirt]);

  // Respond to external 8-direction button clicks by walking camera smoothly on circular path
  useEffect(() => {
    if (targetViewpointSeq === 0) return;
    // Notice: button 90° ("우측방") means viewer walks to see right side (-X / -PI/2) or standard yaw
    const rad = (-targetViewpointDeg * Math.PI) / 180;
    const cur = cameraTargetRef.current.yaw;
    let delta = ((rad - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    if (Math.abs(delta + Math.PI) < 0.001) delta = Math.PI;
    cameraTargetRef.current.yaw = cur + delta;
    cameraTargetRef.current.pitch = WALK_PITCH;
    cameraTargetRef.current.radius = WALK_RADIUS;
    cameraTargetRef.current.lookAt.set(...DEFAULT_LOOK_AT);
  }, [targetViewpointDeg, targetViewpointSeq]);

  // Respond to cameraFocusPart (zoom in on specific car part, or step back to walking circle)
  useEffect(() => {
    if (!cameraFocusPart) {
      cameraTargetRef.current.pitch = WALK_PITCH;
      cameraTargetRef.current.radius = WALK_RADIUS;
      cameraTargetRef.current.lookAt.set(...DEFAULT_LOOK_AT);
      return;
    }
    const target = PART_CAMERA_MAP[cameraFocusPart];
    const cur = cameraTargetRef.current.yaw;
    let delta = ((target.yaw - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    if (Math.abs(delta + Math.PI) < 0.001) delta = Math.PI;
    cameraTargetRef.current.yaw = cur + delta;
    cameraTargetRef.current.pitch = target.pitch;
    cameraTargetRef.current.radius = target.radius;
    cameraTargetRef.current.lookAt.set(...target.lookAt);
  }, [cameraFocusPart]);

  // Main Three.js 3D Self-Wash Bay + Real Photorealistic Multi-Angle Studio Vehicle Scene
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
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#141a22');

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 45);

    // Bright Self-Wash Bay Overhead Lighting
    const hemiLight = new THREE.HemisphereLight(0xe2f2ff, 0x2a3442, 1.45);
    scene.add(hemiLight);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(2.5, 5.2, 3.2);
    scene.add(keyLight);

    // 1. Seamless 360° Cylindrical Self-Wash Bay Room (ZERO corners, ZERO stretched wall seams!)
    const bayRadius = 7.4;
    const bayHeight = 4.7;

    const floorTex = createFloorTexture();
    const floorGeo = new THREE.CircleGeometry(bayRadius + 0.15, 64);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.24,
      metalness: 0.28,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.userData.isFloor = true;
    scene.add(floorMesh);

    const ceilingTex = createHexCeilingTexture();
    const ceilingGeo = new THREE.CircleGeometry(bayRadius + 0.15, 64);
    ceilingGeo.rotateX(Math.PI / 2);
    const ceilingMat = new THREE.MeshBasicMaterial({ map: ceilingTex });
    const ceilingMesh = new THREE.Mesh(ceilingGeo, ceilingMat);
    ceilingMesh.position.set(0, bayHeight, 0);
    scene.add(ceilingMesh);

    // Smooth 64-segment 360° Cylindrical Self-Wash Bay Wall rendered on BackSide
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
    // Align center of panorama (wash control box) behind the parked car (-Z)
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
    const waypointRingGeo = new THREE.RingGeometry(0.24, 0.36, 32);
    waypointRingGeo.rotateX(-Math.PI / 2);
    const waypointDotGeo = new THREE.CircleGeometry(0.14, 24);
    waypointDotGeo.rotateX(-Math.PI / 2);

    for (const wp of FLOOR_WAYPOINT_DEFS) {
      const rad = (-wp.deg * Math.PI) / 180;
      const wx = Math.sin(rad) * 3.85;
      const wz = Math.cos(rad) * 3.85;

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(waypointRingGeo, ringMat);
      ring.position.set(wx, 0.015, wz);
      ring.userData.waypointDeg = wp.deg;
      scene.add(ring);
      waypointMeshes.push(ring);

      const dotMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.55,
      });
      const dot = new THREE.Mesh(waypointDotGeo, dotMat);
      dot.position.set(wx, 0.014, wz);
      dot.userData.waypointDeg = wp.deg;
      scene.add(dot);
      waypointMeshes.push(dot);
    }

    // Live 3D Floor Hover Cursor Ring (Naver Roadview style)
    const hoverRingGeo = new THREE.RingGeometry(0.28, 0.42, 36);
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

    // 3. Grounded Ambient Occlusion Contact Shadow tightly anchored under the parked car's tires
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(2.3, 4.75);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.95,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.position.set(0, 0.004, 0);
    scene.add(shadowPlane);

    // 4. Invisible 3D Part Hitboxes fixed at (0,0,0) for clicking real car parts
    const hitboxes = buildInvisiblePartHitboxes();
    scene.add(hitboxes.group);

    // 5. Real Photorealistic Multi-Angle Official Studio Vehicle Billboard inside 3D Bay!
    // Per-frame exact tire-bottom grounding keeps rubber tires 100% flush on the wet epoxy floor (y = 0)
    const carBillboardGroup = new THREE.Group();
    carBillboardGroup.position.set(0, 0, 0);
    scene.add(carBillboardGroup);

    const planeW = 4.85;
    const planeH = 2.66;
    const carPlaneGeo = new THREE.PlaneGeometry(planeW, planeH);
    const carMatA = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.02,
      depthWrite: true,
      side: THREE.FrontSide,
    });
    const carMatB = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      alphaTest: 0.01,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    const carPlaneA = new THREE.Mesh(carPlaneGeo, carMatA);
    carPlaneA.position.set(0, planeH / 2 - 0.38, 0);
    carBillboardGroup.add(carPlaneA);

    const carPlaneB = new THREE.Mesh(carPlaneGeo, carMatB);
    carPlaneB.position.set(0, planeH / 2 - 0.38, 0.012);
    carBillboardGroup.add(carPlaneB);

    // Preload ALL official 360° studio frames for this vehicle (e.g. 20 real Hyundai IONIQ 5 studio PNGs!)
    const turntable = getVehicleTurntableData(vehicleId);
    const frameDefs = turntable.frames;
    const textureCache = frameTexturesRef.current;
    loadedFramesRef.current = [];
    for (const tex of textureCache.values()) {
      tex.dispose();
    }
    textureCache.clear();

    let loadedCount = 0;
    const totalCount = frameDefs.length;
    window.setTimeout(() => {
      if (!cancelled) {
        setTotalFrameCount(totalCount);
        setLoadedFrameCount(0);
      }
    }, 0);

    // Sort load order so Front (0°) loads first, then every other angle around 360°
    const sortedDefs = [...frameDefs].sort((a, b) => {
      const da = Math.min(a.degree, 360 - a.degree);
      const db = Math.min(b.degree, 360 - b.degree);
      return da - db;
    });

    for (const def of sortedDefs) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        if (def.index === turntable.defaultFrameIndex || loadedFramesRef.current.length === 0) {
          primeCanonicalBaseProfile(img, `${vehicleId}::canonical`);
        }
        const detectedBounds = getImageVehicleBounds(img);
        loadedFramesRef.current.push({
          index: def.index,
          degree: def.degree,
          src: def.src,
          img,
          bottomRatio: detectedBounds.maxY,
        });
        loadedFramesRef.current.sort((a, b) => a.degree - b.degree);
        loadedCount += 1;
        setLoadedFrameCount(loadedCount);
      };
      img.src = def.src;
    }

    const getTextureForFrame = (frame: LoadedStudioFrame): THREE.CanvasTexture => {
      const existing = textureCache.get(frame.index);
      if (existing) return existing;
      const cfg = renderConfigRef.current;
      const tex = renderStudioFrameToTexture(
        frame,
        cfg.vehicleId,
        cfg.color,
        cfg.isMatte,
        cfg.dirt,
      );
      textureCache.set(frame.index, tex);
      return tex;
    };

    // Pointer / Raycaster Interaction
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

        cameraTargetRef.current.yaw -= dx * 0.0075;
        cameraTargetRef.current.pitch = Math.max(
          0.06,
          Math.min(0.32, cameraTargetRef.current.pitch + dy * 0.0035),
        );
        hoverRing.visible = false;
        return;
      }

      raycaster.setFromCamera(pointerNdc, camera);
      const carHits = raycaster.intersectObjects(hitboxes.meshes, false);
      if (carHits.length > 0) {
        const partId = carHits[0]?.object.userData.partId as CarPartId | undefined;
        if (partId) {
          hoverRing.visible = false;
          renderer.domElement.style.cursor = 'pointer';
          setHoveredPartLabel(`${PART_CAMERA_MAP[partId].label} (클릭하여 확대)`);
          return;
        }
      }

      const floorHits = raycaster.intersectObject(floorMesh, false);
      if (floorHits.length > 0) {
        const pt = floorHits[0]?.point;
        if (pt && Math.hypot(pt.x, pt.z) > 1.75 && Math.hypot(pt.x, pt.z) < 5.6) {
          hoverRing.position.set(pt.x, 0.022, pt.z);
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

      const carHits = raycaster.intersectObjects(hitboxes.meshes, false);
      if (carHits.length > 0) {
        const partId = carHits[0]?.object.userData.partId as CarPartId | undefined;
        if (partId) {
          onSelectPartRef.current(partId);
          return;
        }
      }

      const wpHits = raycaster.intersectObjects(waypointMeshes, false);
      if (wpHits.length > 0) {
        const deg = wpHits[0]?.object.userData.waypointDeg as number | undefined;
        if (deg !== undefined) {
          const targetRad = (-deg * Math.PI) / 180;
          const cur = cameraTargetRef.current.yaw;
          let delta = ((targetRad - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          if (Math.abs(delta + Math.PI) < 0.001) delta = Math.PI;
          cameraTargetRef.current.yaw = cur + delta;
          cameraTargetRef.current.pitch = WALK_PITCH;
          cameraTargetRef.current.radius = WALK_RADIUS;
          cameraTargetRef.current.lookAt.set(...DEFAULT_LOOK_AT);
          return;
        }
      }

      const floorHits = raycaster.intersectObject(floorMesh, false);
      if (floorHits.length > 0) {
        const pt = floorHits[0]?.point;
        if (pt && Math.hypot(pt.x, pt.z) > 1.5) {
          const targetRad = Math.atan2(pt.x, pt.z);
          const cur = cameraTargetRef.current.yaw;
          let delta = ((targetRad - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          if (Math.abs(delta + Math.PI) < 0.001) delta = Math.PI;
          cameraTargetRef.current.yaw = cur + delta;
          cameraTargetRef.current.pitch = WALK_PITCH;
          cameraTargetRef.current.radius = WALK_RADIUS;
          cameraTargetRef.current.lookAt.set(...DEFAULT_LOOK_AT);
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
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // 60fps Camera Walk Loop + Photorealistic Multi-Angle Studio Frame Locking
    let currentYaw = cameraTargetRef.current.yaw;
    let currentPitch = cameraTargetRef.current.pitch;
    let currentRadius = cameraTargetRef.current.radius;
    const currentLookAt = cameraTargetRef.current.lookAt.clone();
    let lastReportedDeg = -999;
    let lastFrameAIdx = -1;
    let lastFrameBIdx = -1;
    let lastRenderVer = -1;
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const tgt = cameraTargetRef.current;

      const lerpFactor = 0.1;
      currentYaw += (tgt.yaw - currentYaw) * lerpFactor;
      currentPitch += (tgt.pitch - currentPitch) * lerpFactor;
      currentRadius += (tgt.radius - currentRadius) * lerpFactor;
      currentLookAt.lerp(tgt.lookAt, lerpFactor);

      const horizR = Math.cos(currentPitch) * currentRadius;
      const camX = currentLookAt.x + Math.sin(currentYaw) * horizR;
      const camZ = currentLookAt.z + Math.cos(currentYaw) * horizR;
      const camY = Math.max(
        0.42,
        currentLookAt.y + Math.sin(currentPitch) * currentRadius,
      );

      camera.position.set(camX, camY, camZ);
      camera.lookAt(currentLookAt);

      // Keep vertical studio vehicle billboard facing camera horizontally (bottom stays locked to floor!)
      const camWorldYaw = Math.atan2(camX, camZ);
      carBillboardGroup.rotation.y = camWorldYaw;

      // Exact parked-car studio angle: walking left (-X) shows passenger-right (+90°), walking right (+X) shows driver-left (270°)
      const carViewDeg = (((-camWorldYaw * 180) / Math.PI) % 360 + 360) % 360;

      // Select two adjacent official photorealistic studio frames & lock tires flush to y = 0 floor
      const frames = loadedFramesRef.current;
      const curVer = renderConfigRef.current.version;
      if (frames.length > 0) {
        if (frames.length === 1) {
          const only = frames[0]!;
          if (lastFrameAIdx !== only.index || lastRenderVer !== curVer) {
            carMatA.map = getTextureForFrame(only);
            carMatA.needsUpdate = true;
            carMatB.opacity = 0;
            carPlaneA.position.y =
              planeH / 2 - planeH * (1 - only.bottomRatio) - 0.05;
            lastFrameAIdx = only.index;
            lastFrameBIdx = -1;
            lastRenderVer = curVer;
          }
        } else {
          let idxA = frames.length - 1;
          let idxB = 0;
          for (let i = 0; i < frames.length; i++) {
            const f = frames[i]!;
            if (f.degree <= carViewDeg) {
              idxA = i;
              idxB = (i + 1) % frames.length;
            }
          }
          const frameA = frames[idxA]!;
          const frameB = frames[idxB]!;
          const span =
            frameB.degree > frameA.degree
              ? frameB.degree - frameA.degree
              : 360 - frameA.degree + frameB.degree;
          const offset =
            carViewDeg >= frameA.degree
              ? carViewDeg - frameA.degree
              : 360 - frameA.degree + carViewDeg;
          const rawAlpha = span > 0 ? Math.max(0, Math.min(1, offset / span)) : 0;

          // Tighten crossfade to middle 34% band to avoid double-ghosting while keeping walks smooth
          const blendAlpha =
            rawAlpha < 0.33
              ? 0
              : rawAlpha > 0.67
                ? 1
                : (rawAlpha - 0.33) / 0.34;

          // Compute exact tire-bottom grounding Y per frame so tires NEVER float above the wet epoxy floor
          const yA = planeH / 2 - planeH * (1 - frameA.bottomRatio) - 0.05;
          const yB = planeH / 2 - planeH * (1 - frameB.bottomRatio) - 0.05;
          carPlaneA.position.y = yA;
          carPlaneB.position.y = yB;

          if (
            lastFrameAIdx !== frameA.index ||
            lastFrameBIdx !== frameB.index ||
            lastRenderVer !== curVer
          ) {
            carMatA.map = getTextureForFrame(frameA);
            carMatA.needsUpdate = true;
            carMatB.map = getTextureForFrame(frameB);
            carMatB.needsUpdate = true;
            lastFrameAIdx = frameA.index;
            lastFrameBIdx = frameB.index;
            lastRenderVer = curVer;
          }

          carMatB.opacity = blendAlpha;
        }
      }

      const normDeg = Math.round(carViewDeg) % 360;
      if (Math.abs(normDeg - lastReportedDeg) >= 3) {
        lastReportedDeg = normDeg;
        onCameraAngleChangeRef.current?.(normDeg);
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelled = true;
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
      carPlaneGeo.dispose();
      carMatA.dispose();
      carMatB.dispose();
      if (loadedWallTexture) {
        loadedWallTexture.dispose();
      }
      for (const tex of textureCache.values()) {
        tex.dispose();
      }
      textureCache.clear();
      for (const item of hitboxes.disposables) {
        item.dispose();
      }
      renderer.dispose();
    };
  }, [vehicleId]);

  return (
    <div
      className="relative h-[clamp(400px,56vh,590px)] w-full overflow-hidden"
      data-testid="wash-bay-3d-canvas-wrapper"
    >
      <div
        ref={containerRef}
        role="img"
        aria-label={`${vehicleName} 3D 셀프 세차장 실사 주차 차량`}
        className="h-full w-full touch-none"
      />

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

      {/* Top-Right Studio Multi-Angle Loading Indicator (auto-hides once all 20 angles are ready) */}
      {loadedFrameCount > 0 && loadedFrameCount < totalFrameCount ? (
        <div className="pointer-events-none absolute top-3 right-4 z-30 rounded-full border border-white/15 bg-black/60 px-3 py-1 text-[11px] font-semibold text-sky-200 backdrop-blur-md">
          실사 다방면 렌더링 로딩 중 ({loadedFrameCount}/{totalFrameCount})
        </div>
      ) : null}

      {/* Bottom-Center Live 3D Hover Hint */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-4">
        <span className="rounded-full border border-white/15 bg-black/60 px-3.5 py-1.5 text-xs font-semibold text-slate-100 backdrop-blur-md">
          {hoveredPartLabel ??
            '실사 차량 주차 고정 · 3D 바닥을 클릭해 걸어 이동하거나 드래그로 360° 둘러보세요 · 차량 부위 클릭 시 확대'}
        </span>
      </div>
    </div>
  );
}
