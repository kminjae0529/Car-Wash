'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  CarPartId,
  DirtAnalysisResult,
  SurfaceMaterialId,
  VehicleSegment,
} from '@/types/wash';
import type { CarColorPreset } from '@/lib/car-garage-storage';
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
  yaw: number;
  pitch: number;
  radius: number;
  lookAt: [number, number, number];
  label: string;
}

const WALK_RADIUS = 4.65;
const WALK_PITCH = 0.22;
const DEFAULT_LOOK_AT: [number, number, number] = [0, 0.65, 0];

const PART_CAMERA_MAP: Readonly<Record<CarPartId, PartCameraTarget>> = {
  hood: {
    yaw: 0.36,
    pitch: 0.42,
    radius: 2.35,
    lookAt: [0, 0.72, 1.25],
    label: '본넷 포커스',
  },
  bumper: {
    yaw: 0.14,
    pitch: 0.14,
    radius: 2.25,
    lookAt: [0, 0.38, 1.95],
    label: '전면 범퍼 포커스',
  },
  wheel: {
    yaw: 1.38,
    pitch: 0.12,
    radius: 2.0,
    lookAt: [0.85, 0.34, 1.25],
    label: '휠 포커스',
  },
  tire: {
    yaw: 1.48,
    pitch: 0.09,
    radius: 1.9,
    lookAt: [0.9, 0.28, 1.25],
    label: '타이어 포커스',
  },
  door: {
    yaw: 1.56,
    pitch: 0.18,
    radius: 2.65,
    lookAt: [0.8, 0.62, -0.05],
    label: '도어 포커스',
  },
  glass: {
    yaw: 0.56,
    pitch: 0.36,
    radius: 2.45,
    lookAt: [0, 1.02, 0.35],
    label: '유리 포커스',
  },
  roof: {
    yaw: 0.82,
    pitch: 0.62,
    radius: 2.7,
    lookAt: [0, 1.18, -0.25],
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
    const grad = ctx.createRadialGradient(128, 256, 26, 128, 256, 124);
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

/** Map any 3D click point on the real GLB car mesh to the closest logical wash part */
function resolvePartIdFrom3DPoint(
  point: THREE.Vector3,
  meshName: string,
): CarPartId {
  const lower = meshName.toLowerCase();
  if (lower.includes('glass') || lower.includes('windshield')) return 'glass';
  if (lower.includes('rim') || lower.includes('brake') || lower.includes('wheel')) {
    return point.y < 0.25 ? 'tire' : 'wheel';
  }
  if (lower.includes('tire') || lower.includes('tyre')) return 'tire';
  if (point.y > 1.05) return 'roof';
  if (point.y < 0.52 && Math.abs(point.x) > 0.65 && Math.abs(point.z) > 0.75) {
    return point.y < 0.28 ? 'tire' : 'wheel';
  }
  if (point.z > 1.65) return 'bumper';
  if (point.z > 0.75 && point.y > 0.52) return 'hood';
  if (point.z < -1.65) return 'bumper';
  if (point.y > 0.82 && Math.abs(point.x) < 0.72) return 'glass';
  return 'door';
}

export function WashBay3DCanvas({
  vehicleId,
  vehicleName,
  segment,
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
  const [isModelLoading, setIsModelLoading] = useState(true);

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
    yaw: 0.42,
    pitch: WALK_PITCH,
    radius: WALK_RADIUS,
    lookAt: new THREE.Vector3(...DEFAULT_LOOK_AT),
  });

  // Live references to PBR materials inside the loaded GLB car for instant OEM paint & dirt updates
  const glbMaterialsRef = useRef<{
    body: THREE.MeshPhysicalMaterial | null;
    details: THREE.MeshStandardMaterial | null;
    glass: THREE.MeshPhysicalMaterial | null;
  }>({ body: null, details: null, glass: null });

  const paintStateRef = useRef({
    hex: color.hex,
    isMatte: materialId === 'matte-paint',
    dirt,
  });

  const applyPaintAndDirtToGlb = () => {
    const mats = glbMaterialsRef.current;
    const { hex, isMatte, dirt: curDirt } = paintStateRef.current;
    const partDirt = getPartDirtLevels(curDirt);
    const bodyDirtRatio =
      Math.max(
        curDirt.overallDirtScore,
        partDirt.hood,
        partDirt.door,
        partDirt.bumper,
      ) / 100;
    const wheelDirtRatio = Math.max(partDirt.wheel, partDirt.tire) / 100;
    const glassDirtRatio = partDirt.glass / 100;

    const baseColor = new THREE.Color(hex);
    const mudDustTint = new THREE.Color('#665442');

    if (mats.body) {
      mats.body.color.copy(baseColor).lerp(mudDustTint, bodyDirtRatio * 0.42);
      mats.body.metalness = isMatte ? 0.22 : 0.65;
      mats.body.roughness = isMatte
        ? Math.min(0.95, 0.62 + bodyDirtRatio * 0.28)
        : Math.min(0.85, 0.16 + bodyDirtRatio * 0.58);
      mats.body.clearcoat = isMatte
        ? 0.06
        : Math.max(0.14, 1.0 - bodyDirtRatio * 0.78);
      mats.body.clearcoatRoughness = isMatte ? 0.55 : 0.04 + bodyDirtRatio * 0.45;
      mats.body.needsUpdate = true;
    }

    if (mats.details) {
      mats.details.color
        .set('#e2e8f0')
        .lerp(new THREE.Color('#2c241d'), wheelDirtRatio * 0.7);
      mats.details.roughness = Math.min(0.9, 0.25 + wheelDirtRatio * 0.6);
      mats.details.needsUpdate = true;
    }

    if (mats.glass) {
      mats.glass.roughness = Math.min(0.55, 0.04 + glassDirtRatio * 0.45);
      mats.glass.needsUpdate = true;
    }
  };

  useEffect(() => {
    paintStateRef.current = {
      hex: color.hex,
      isMatte: materialId === 'matte-paint',
      dirt,
    };
    applyPaintAndDirtToGlb();
  }, [color.hex, materialId, dirt]);

  // Respond to external 8-direction button clicks by walking camera smoothly on circular path
  useEffect(() => {
    if (targetViewpointSeq === 0) return;
    const rad = (targetViewpointDeg * Math.PI) / 180;
    const cur = cameraTargetRef.current.yaw;
    let delta = ((rad - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    if (Math.abs(delta + Math.PI) < 0.001) delta = Math.PI;
    cameraTargetRef.current.yaw = cur + delta;
    cameraTargetRef.current.pitch = WALK_PITCH;
    cameraTargetRef.current.radius = WALK_RADIUS;
    cameraTargetRef.current.lookAt.set(...DEFAULT_LOOK_AT);
  }, [targetViewpointDeg, targetViewpointSeq]);

  // Respond to cameraFocusPart (GTA Los Santos Customs smooth camera zoom onto clicked part)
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

  // Main Three.js GTA-Style 3D Self-Wash Garage + Real High-Poly GLB 3D Car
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
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 45);

    // Overhead Detailing Garage Lighting + Real Cast Shadow
    const hemiLight = new THREE.HemisphereLight(0xe2f2ff, 0x222c38, 1.15);
    scene.add(hemiLight);

    const overheadSpot = new THREE.DirectionalLight(0xffffff, 1.85);
    overheadSpot.position.set(1.8, 5.4, 2.4);
    overheadSpot.castShadow = true;
    overheadSpot.shadow.mapSize.set(1024, 1024);
    overheadSpot.shadow.camera.near = 0.5;
    overheadSpot.shadow.camera.far = 14;
    overheadSpot.shadow.camera.left = -3.8;
    overheadSpot.shadow.camera.right = 3.8;
    overheadSpot.shadow.camera.top = 3.8;
    overheadSpot.shadow.camera.bottom = -3.8;
    overheadSpot.shadow.bias = -0.0005;
    scene.add(overheadSpot);

    // 1. Seamless 360° Cylindrical Self-Wash Bay Room (ZERO corners, ZERO wall seams!)
    const bayRadius = 7.4;
    const bayHeight = 4.7;

    const floorTex = createFloorTexture();
    const floorGeo = new THREE.CircleGeometry(bayRadius + 0.15, 64);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.24,
      metalness: 0.3,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.receiveShadow = true;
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
      const rad = (wp.deg * Math.PI) / 180;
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

    // 3. Load Real AAA High-Poly 3D Car GLB (auto-grounded 0.000mm on epoxy floor!)
    const carInteractMeshes: THREE.Mesh[] = [];
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(2.35, 4.75);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.position.set(0, 0.004, 0);
    scene.add(shadowPlane);

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    const bodyMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(paintStateRef.current.hex),
      metalness: 0.65,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });
    const detailsMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#e2e8f0'),
      metalness: 0.9,
      roughness: 0.25,
    });
    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#111827'),
      metalness: 0.15,
      roughness: 0.05,
      transmission: 0.65,
      transparent: true,
      opacity: 0.88,
    });

    glbMaterialsRef.current = {
      body: bodyMaterial,
      details: detailsMaterial,
      glass: glassMaterial,
    };

    let loadedCarGroup: THREE.Object3D | null = null;

    const mountLoadedGlb = (rootObj: THREE.Object3D, isFallbackFerrari: boolean) => {
      if (cancelled) return;
      rootObj.rotation.set(0, isFallbackFerrari ? Math.PI : 0, 0);
      rootObj.updateMatrixWorld(true);

      // Auto-normalize any external GLB (ASAM OpenX / Sketchfab / Blender) to real 4.63m car length facing +Z
      const rawBox = new THREE.Box3().setFromObject(rootObj);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      if (rawSize.x > rawSize.z * 1.15) {
        rootObj.rotation.y += Math.PI / 2;
        rootObj.updateMatrixWorld(true);
      }

      // Ensure front bumper / front license plate faces +Z (toward the entrance camera at 0°)
      const frontPlate = rootObj.getObjectByName('NumberPlateFront');
      if (frontPlate) {
        const platePos = new THREE.Vector3();
        frontPlate.getWorldPosition(platePos);
        const curCenter = new THREE.Box3()
          .setFromObject(rootObj)
          .getCenter(new THREE.Vector3());
        if (platePos.z < curCenter.z) {
          rootObj.rotation.y += Math.PI;
          rootObj.updateMatrixWorld(true);
        }
      }

      const orientedBox = new THREE.Box3().setFromObject(rootObj);
      const orientedSize = orientedBox.getSize(new THREE.Vector3());
      const longestHorizontal = Math.max(orientedSize.x, orientedSize.z);
      if (longestHorizontal > 0.001 && (longestHorizontal < 3.8 || longestHorizontal > 5.2)) {
        const scaleFactor = 4.63 / longestHorizontal;
        rootObj.scale.multiplyScalar(scaleFactor);
        rootObj.updateMatrixWorld(true);
      }

      // Compute exact 3D bounding box to seat all 4 tires at EXACT y = 0.000m on the wet epoxy floor
      const box = new THREE.Box3().setFromObject(rootObj);
      const center = box.getCenter(new THREE.Vector3());
      rootObj.position.set(-center.x, -box.min.y, -center.z);

      rootObj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          carInteractMeshes.push(mesh);

          const meshName = mesh.name.toLowerCase();
          const matName = Array.isArray(mesh.material)
            ? mesh.material.map((m) => m.name.toLowerCase()).join(' ')
            : (mesh.material?.name?.toLowerCase() ?? '');
          const isPlate = meshName.includes('plate');

          if (
            !isPlate &&
            (matName.includes('cover_paint_white') ||
              meshName === 'body' ||
              matName.includes('carpaint') ||
              matName.includes('body_paint'))
          ) {
            mesh.material = bodyMaterial;
          } else if (
            meshName === 'rim_fl' ||
            meshName === 'rim_fr' ||
            meshName === 'rim_rr' ||
            meshName === 'rim_rl' ||
            meshName === 'trim' ||
            (meshName.includes('wheel') && matName.includes('metal_aluminum'))
          ) {
            mesh.material = detailsMaterial;
          } else if (
            meshName === 'glass' ||
            matName.includes('glass_tempered') ||
            matName.includes('windshield')
          ) {
            mesh.material = glassMaterial;
          }
        }
      });

      loadedCarGroup = rootObj;
      scene.add(rootObj);
      applyPaintAndDirtToGlb();
      setIsModelLoading(false);
    };

    // Select matching real 3D GLB: vehicle-specific first -> segment GLB (rv / sedan-luxury / hyundai-suv) -> showroom fallback
    const segmentModelUrl =
      segment === 'rv'
        ? '/models/rv-car.glb'
        : segment === 'sedan' || segment === 'luxury'
          ? '/models/sedan-car.glb'
          : '/models/hyundai-suv.glb';
    const customModelUrl = `/models/${vehicleId}.glb`;
    const fallbackModelUrl = '/models/showroom-car.glb';

    gltfLoader.load(
      customModelUrl,
      (gltf) => mountLoadedGlb(gltf.scene, false),
      undefined,
      () => {
        if (cancelled) return;
        gltfLoader.load(
          segmentModelUrl,
          (gltf) => mountLoadedGlb(gltf.scene, false),
          undefined,
          () => {
            if (cancelled) return;
            gltfLoader.load(
              fallbackModelUrl,
              (gltf) => mountLoadedGlb(gltf.scene, true),
              undefined,
              () => {
                if (!cancelled) setIsModelLoading(false);
              },
            );
          },
        );
      },
    );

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

        // Orbit ONLY the camera around the 100% parked 3D car!
        cameraTargetRef.current.yaw -= dx * 0.0075;
        cameraTargetRef.current.pitch = Math.max(
          0.07,
          Math.min(0.88, cameraTargetRef.current.pitch + dy * 0.005),
        );
        hoverRing.visible = false;
        return;
      }

      raycaster.setFromCamera(pointerNdc, camera);
      const carHits = raycaster.intersectObjects(carInteractMeshes, false);
      if (carHits.length > 0) {
        const hit = carHits[0]!;
        const partId = resolvePartIdFrom3DPoint(hit.point, hit.object.name);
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

      const carHits = raycaster.intersectObjects(carInteractMeshes, false);
      if (carHits.length > 0) {
        const hit = carHits[0]!;
        const partId = resolvePartIdFrom3DPoint(hit.point, hit.object.name);
        onSelectPartRef.current(partId);
        return;
      }

      const wpHits = raycaster.intersectObjects(waypointMeshes, false);
      if (wpHits.length > 0) {
        const deg = wpHits[0]?.object.userData.waypointDeg as number | undefined;
        if (deg !== undefined) {
          const targetRad = (deg * Math.PI) / 180;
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

    // 60fps GTA-Style Smooth Camera Walk Loop (Car stays 100% locked inside the bay!)
    let currentYaw = cameraTargetRef.current.yaw;
    let currentPitch = cameraTargetRef.current.pitch;
    let currentRadius = cameraTargetRef.current.radius;
    const currentLookAt = cameraTargetRef.current.lookAt.clone();
    let lastReportedDeg = -999;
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
        0.38,
        currentLookAt.y + Math.sin(currentPitch) * currentRadius,
      );

      camera.position.set(camX, camY, camZ);
      camera.lookAt(currentLookAt);

      const normDeg = Math.round((((currentYaw * 180) / Math.PI) % 360 + 360) % 360);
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
      dracoLoader.dispose();
      floorTex.dispose();
      ceilingTex.dispose();
      shadowTex.dispose();
      cylinderWallGeo.dispose();
      cylinderWallMat.dispose();
      bodyMaterial.dispose();
      detailsMaterial.dispose();
      glassMaterial.dispose();
      envRT.dispose();
      if (loadedWallTexture) {
        loadedWallTexture.dispose();
      }
      if (loadedCarGroup) {
        scene.remove(loadedCarGroup);
      }
      renderer.dispose();
      glbMaterialsRef.current = { body: null, details: null, glass: null };
    };
  }, [vehicleId, segment]);

  return (
    <div
      className="relative h-[clamp(420px,58vh,600px)] w-full overflow-hidden"
      data-testid="wash-bay-3d-canvas-wrapper"
    >
      <div
        ref={containerRef}
        role="img"
        aria-label={`${vehicleName} GTA급 3D 셀프 세차장 게러지`}
        className="h-full w-full touch-none"
      />

      {isModelLoading ? (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#131921]/70 text-sm font-bold text-slate-200 backdrop-blur-xs">
          고정밀 3D 차량 모델을 세차장 베이에 입고하는 중...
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
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-4">
        <span className="rounded-full border border-white/15 bg-black/65 px-3.5 py-1.5 text-xs font-semibold text-slate-100 backdrop-blur-md">
          {hoveredPartLabel ??
            '3D 실물 차량 주차 고정 · 바닥 클릭으로 걸어 이동 · 드래그로 상하좌우 360° 탐색 · 부위 클릭 시 확대'}
        </span>
      </div>
    </div>
  );
}
