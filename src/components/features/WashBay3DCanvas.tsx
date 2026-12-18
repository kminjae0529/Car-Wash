'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  CarPartId,
  DirtAnalysisResult,
  SurfaceMaterialId,
  VehicleSegment,
} from '@/types/wash';
import type { CarColorPreset } from '@/lib/car-garage-storage';
import { getPartDirtLevels } from '@/lib/dirt-analyzer';
import {
  buildIoniq53DCar,
  type Built3DCarModel,
} from '@/lib/three-ioniq5-builder';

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
  /** Orbit yaw in radians (0 = +Z front, +PI/2 = +X driver/right-screen, PI = -Z rear) */
  yaw: number;
  pitch: number;
  radius: number;
  lookAt: [number, number, number];
  label: string;
}

const WALK_RADIUS = 4.55;
const WALK_PITCH = 0.24;
const DEFAULT_LOOK_AT: [number, number, number] = [0, 0.72, 0];

const PART_CAMERA_MAP: Readonly<Record<CarPartId, PartCameraTarget>> = {
  hood: {
    yaw: 0.34,
    pitch: 0.42,
    radius: 2.35,
    lookAt: [0, 0.88, 1.38],
    label: '본넷 포커스',
  },
  bumper: {
    yaw: 0.16,
    pitch: 0.16,
    radius: 2.15,
    lookAt: [0, 0.44, 2.08],
    label: '전면 범퍼 포커스',
  },
  wheel: {
    yaw: 1.38,
    pitch: 0.14,
    radius: 2.05,
    lookAt: [0.95, 0.36, 1.32],
    label: '휠 포커스',
  },
  tire: {
    yaw: 1.48,
    pitch: 0.11,
    radius: 1.95,
    lookAt: [0.98, 0.3, 1.32],
    label: '타이어 포커스',
  },
  door: {
    yaw: 1.56,
    pitch: 0.2,
    radius: 2.65,
    lookAt: [0.92, 0.72, -0.05],
    label: '도어 포커스',
  },
  glass: {
    yaw: 0.52,
    pitch: 0.38,
    radius: 2.45,
    lookAt: [0, 1.24, 0.55],
    label: '유리 포커스',
  },
  roof: {
    yaw: 0.78,
    pitch: 0.62,
    radius: 2.75,
    lookAt: [0, 1.48, -0.25],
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

interface SegmentDimensions {
  length: number;
  width: number;
  bodyHeight: number;
  cabinHeight: number;
  groundClearance: number;
  wheelRadius: number;
  wheelWidth: number;
  wheelBase: number;
  hoodLength: number;
  trunkLength: number;
  isHatch: boolean;
}

function getSegmentDimensions(segment: VehicleSegment): SegmentDimensions {
  switch (segment) {
    case 'suv':
      return {
        length: 4.58,
        width: 1.9,
        bodyHeight: 0.76,
        cabinHeight: 0.64,
        groundClearance: 0.24,
        wheelRadius: 0.38,
        wheelWidth: 0.25,
        wheelBase: 2.78,
        hoodLength: 1.18,
        trunkLength: 0.42,
        isHatch: true,
      };
    case 'rv':
      return {
        length: 4.86,
        width: 1.96,
        bodyHeight: 0.8,
        cabinHeight: 0.76,
        groundClearance: 0.22,
        wheelRadius: 0.37,
        wheelWidth: 0.24,
        wheelBase: 2.98,
        hoodLength: 0.96,
        trunkLength: 0.25,
        isHatch: true,
      };
    case 'ev':
      return {
        length: 4.52,
        width: 1.88,
        bodyHeight: 0.7,
        cabinHeight: 0.56,
        groundClearance: 0.2,
        wheelRadius: 0.37,
        wheelWidth: 0.25,
        wheelBase: 2.9,
        hoodLength: 1.05,
        trunkLength: 0.38,
        isHatch: true,
      };
    case 'luxury':
      return {
        length: 4.92,
        width: 1.9,
        bodyHeight: 0.64,
        cabinHeight: 0.5,
        groundClearance: 0.17,
        wheelRadius: 0.35,
        wheelWidth: 0.25,
        wheelBase: 2.96,
        hoodLength: 1.32,
        trunkLength: 0.72,
        isHatch: false,
      };
    case 'sedan':
    default:
      return {
        length: 4.65,
        width: 1.84,
        bodyHeight: 0.62,
        cabinHeight: 0.49,
        groundClearance: 0.17,
        wheelRadius: 0.34,
        wheelWidth: 0.23,
        wheelBase: 2.74,
        hoodLength: 1.22,
        trunkLength: 0.68,
        isHatch: false,
      };
  }
}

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
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.88)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.58)');
    grad.addColorStop(0.85, 'rgba(0, 0, 0, 0.18)');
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

    // Subtle industrial beams
    ctx.fillStyle = '#1e2631';
    for (let x = 0; x < 1024; x += 256) {
      ctx.fillRect(x, 0, 18, 1024);
    }

    // Glowing white hexagonal detailing LED grid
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

function createWallSliceTexture(
  sourceImg: HTMLImageElement,
  uStart: number,
  uWidth: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const sx = Math.round(sourceImg.naturalWidth * uStart);
    const sw = Math.round(sourceImg.naturalWidth * uWidth);
    const sy = Math.round(sourceImg.naturalHeight * 0.14);
    const sh = Math.round(sourceImg.naturalHeight * 0.56);
    ctx.drawImage(sourceImg, sx, sy, sw, sh, 0, 0, 1024, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function tagPartRecursive(obj: THREE.Object3D, partId: CarPartId): void {
  obj.userData.partId = partId;
  for (const child of obj.children) {
    tagPartRecursive(child, partId);
  }
}

interface Built3DCar {
  root: THREE.Group;
  partMaterials: Record<CarPartId, THREE.MeshPhysicalMaterial[]>;
  partMeshes: THREE.Mesh[];
  disposables?: Array<{ dispose: () => void }>;
}

function buildParked3DCar(
  segment: VehicleSegment,
  baseHex: string,
  isMatte: boolean,
): Built3DCar {
  const d = getSegmentDimensions(segment);
  const root = new THREE.Group();
  const halfL = d.length / 2;
  const halfW = d.width / 2;
  const bodyBottomY = d.groundClearance;
  const beltY = bodyBottomY + d.bodyHeight;
  const roofY = beltY + d.cabinHeight;

  const partMaterials: Record<CarPartId, THREE.MeshPhysicalMaterial[]> = {
    hood: [],
    bumper: [],
    wheel: [],
    tire: [],
    door: [],
    glass: [],
    roof: [],
  };
  const partMeshes: THREE.Mesh[] = [];

  const makePaintMat = (partId: CarPartId) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(baseHex),
      metalness: isMatte ? 0.18 : 0.36,
      roughness: isMatte ? 0.62 : 0.18,
      clearcoat: isMatte ? 0.06 : 1.0,
      clearcoatRoughness: isMatte ? 0.55 : 0.08,
      reflectivity: 0.9,
    });
    partMaterials[partId].push(mat);
    return mat;
  };

  const makeTrimMat = (partId: CarPartId, hex = '#262b33', rough = 0.65) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      metalness: 0.15,
      roughness: rough,
      clearcoat: 0.1,
    });
    partMaterials[partId].push(mat);
    return mat;
  };

  const addMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    partId: CarPartId,
    pos: [number, number, number] = [0, 0, 0],
    rot: [number, number, number] = [0, 0, 0],
    parent: THREE.Object3D = root,
  ) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    tagPartRecursive(mesh, partId);
    parent.add(mesh);
    partMeshes.push(mesh);
    return mesh;
  };

  // 1. Main Lower Sculpted Body (Doors & Side Flanks) via beveled ExtrudeGeometry along X
  const doorMat = makePaintMat('door');
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-halfL + 0.12, bodyBottomY);
  lowerShape.lineTo(halfL - 0.12, bodyBottomY);
  lowerShape.quadraticCurveTo(halfL, bodyBottomY + 0.04, halfL, bodyBottomY + 0.24);
  lowerShape.lineTo(halfL - 0.06, beltY - 0.1);
  lowerShape.quadraticCurveTo(halfL - 0.14, beltY, halfL - 0.34, beltY);
  lowerShape.lineTo(-halfL + 0.22, beltY + 0.04);
  lowerShape.quadraticCurveTo(-halfL, beltY, -halfL, bodyBottomY + 0.32);
  lowerShape.lineTo(-halfL + 0.04, bodyBottomY + 0.06);
  lowerShape.closePath();

  const lowerGeo = new THREE.ExtrudeGeometry(lowerShape, {
    depth: d.width - 0.14,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 4,
  });
  // Rotate so profile X maps to car Z (front = +Z), extrusion depth maps to car X
  lowerGeo.translate(0, 0, -(d.width - 0.14) / 2);
  lowerGeo.rotateY(-Math.PI / 2);
  addMesh(lowerGeo, doorMat, 'door');

  // Lower rocker cladding trim along both sides
  const claddingMat = makeTrimMat('door', '#1e2228', 0.72);
  addMesh(
    new THREE.BoxGeometry(d.width + 0.02, 0.14, d.wheelBase - d.wheelRadius * 2.15),
    claddingMat,
    'door',
    [0, bodyBottomY + 0.05, 0],
  );

  // Side Mirrors (Left & Right)
  for (const side of [-1, 1] as const) {
    addMesh(
      new THREE.BoxGeometry(0.18, 0.11, 0.14),
      doorMat,
      'door',
      [side * (halfW + 0.09), beltY + 0.09, halfL - d.hoodLength - 0.15],
      [0, side * -0.18, 0],
    );
  }

  // 2. Hood Panel (distinct clickable & paintable part on front top)
  const hoodMat = makePaintMat('hood');
  const hoodGeo = new THREE.BoxGeometry(d.width - 0.18, 0.08, d.hoodLength - 0.08);
  addMesh(
    hoodGeo,
    hoodMat,
    'hood',
    [0, beltY - 0.01, halfL - d.hoodLength / 2 - 0.06],
    [0.065, 0, 0],
  );

  // 3. Front & Rear Bumpers + Glowing LED Headlights / Taillights + Grille + License Plate
  const bumperMat = makePaintMat('bumper');
  const frontBumperGeo = new THREE.BoxGeometry(d.width - 0.06, d.bodyHeight * 0.52, 0.24);
  addMesh(frontBumperGeo, bumperMat, 'bumper', [0, bodyBottomY + 0.19, halfL - 0.02]);

  const rearBumperGeo = new THREE.BoxGeometry(d.width - 0.06, d.bodyHeight * 0.48, 0.22);
  addMesh(rearBumperGeo, bumperMat, 'bumper', [0, bodyBottomY + 0.2, -halfL + 0.02]);

  // Front glossy black pixel visor / grille
  const grilleMat = makeTrimMat('bumper', '#11151b', 0.28);
  addMesh(
    new THREE.BoxGeometry(d.width - 0.24, 0.18, 0.08),
    grilleMat,
    'bumper',
    [0, beltY - 0.2, halfL + 0.06],
  );

  // Glowing LED Headlights
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 1.4,
    roughness: 0.1,
  });
  for (const side of [-1, 1] as const) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.09), headlightMat);
    hl.position.set(side * (halfW - 0.34), beltY - 0.2, halfL + 0.07);
    tagPartRecursive(hl, 'bumper');
    root.add(hl);
    partMeshes.push(hl);
  }

  // Front Korean white license plate
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
  });
  addMesh(
    new THREE.BoxGeometry(0.52, 0.11, 0.04),
    plateMat,
    'bumper',
    [0, bodyBottomY + 0.2, halfL + 0.1],
  );

  // Glowing LED Rear Taillight Bar
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: 0xff1e1e,
    emissiveIntensity: 1.25,
    roughness: 0.15,
  });
  const tailBar = new THREE.Mesh(
    new THREE.BoxGeometry(d.width - 0.26, 0.09, 0.08),
    taillightMat,
  );
  tailBar.position.set(0, beltY - 0.14, -halfL - 0.05);
  tagPartRecursive(tailBar, 'bumper');
  root.add(tailBar);
  partMeshes.push(tailBar);

  // 4. Sculpted Cabin Greenhouse (Glass + Pillars)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#131c26'),
    metalness: 0.1,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
  });
  partMaterials.glass.push(glassMat);

  const cabinFrontZ = halfL - d.hoodLength;
  const cabinRearZ = -halfL + d.trunkLength;
  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(cabinRearZ, beltY - 0.02);
  cabinShape.lineTo(cabinFrontZ, beltY - 0.02);
  cabinShape.lineTo(cabinFrontZ - 0.62, roofY);
  cabinShape.lineTo(cabinRearZ + (d.isHatch ? 0.34 : 0.56), roofY);
  cabinShape.closePath();

  const cabinWidth = d.width - 0.32;
  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: cabinWidth,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3,
  });
  cabinGeo.translate(0, 0, -cabinWidth / 2);
  cabinGeo.rotateY(-Math.PI / 2);
  addMesh(cabinGeo, glassMat, 'glass');

  // 5. Roof Panel + Rear Spoiler + Shark-fin Antenna
  const roofMat = makePaintMat('roof');
  const roofLength = Math.max(1.2, cabinFrontZ - 0.62 - (cabinRearZ + (d.isHatch ? 0.34 : 0.56)));
  const roofCenterZ =
    (cabinFrontZ - 0.62 + (cabinRearZ + (d.isHatch ? 0.34 : 0.56))) / 2;
  addMesh(
    new THREE.BoxGeometry(cabinWidth + 0.06, 0.07, roofLength + 0.06),
    roofMat,
    'roof',
    [0, roofY + 0.03, roofCenterZ],
  );

  // Rear roof spoiler lip
  addMesh(
    new THREE.BoxGeometry(cabinWidth + 0.04, 0.06, 0.22),
    roofMat,
    'roof',
    [0, roofY + 0.02, cabinRearZ + (d.isHatch ? 0.22 : 0.44)],
    [-0.14, 0, 0],
  );

  // Shark-fin antenna
  addMesh(
    new THREE.ConeGeometry(0.045, 0.12, 4),
    roofMat,
    'roof',
    [0, roofY + 0.11, roofCenterZ - roofLength * 0.35],
    [-0.25, 0, 0],
  );

  // 6. Four Detailed 3D Wheels & Tires sitting flush on floor (y = 0)
  const tireMat = makeTrimMat('tire', '#15181d', 0.88);
  const alloyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#cbd5e1'),
    metalness: 0.85,
    roughness: 0.22,
    clearcoat: 0.6,
  });
  partMaterials.wheel.push(alloyMat);
  const hubMat = makeTrimMat('wheel', '#1e293b', 0.45);
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.7,
    roughness: 0.35,
  });

  const axleZ = d.wheelBase / 2;
  const wheelX = halfW - d.wheelWidth * 0.42;
  const wheelPositions: Array<[number, number, number]> = [
    [-wheelX, d.wheelRadius, axleZ],
    [wheelX, d.wheelRadius, axleZ],
    [-wheelX, d.wheelRadius, -axleZ],
    [wheelX, d.wheelRadius, -axleZ],
  ];

  for (const [wx, wy, wz] of wheelPositions) {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(wx, wy, wz);
    root.add(wheelGroup);

    // Outer rubber tire
    const tireGeo = new THREE.CylinderGeometry(
      d.wheelRadius,
      d.wheelRadius,
      d.wheelWidth,
      28,
    );
    tireGeo.rotateZ(Math.PI / 2);
    addMesh(tireGeo, tireMat, 'tire', [0, 0, 0], [0, 0, 0], wheelGroup);

    // Rounded sidewall ring
    const sidewallGeo = new THREE.TorusGeometry(
      d.wheelRadius * 0.78,
      d.wheelRadius * 0.22,
      12,
      24,
    );
    sidewallGeo.rotateY(Math.PI / 2);
    addMesh(
      sidewallGeo,
      tireMat,
      'tire',
      [Math.sign(wx) * (d.wheelWidth * 0.28), 0, 0],
      [0, 0, 0],
      wheelGroup,
    );

    // Alloy Rim Barrel
    const rimGeo = new THREE.CylinderGeometry(
      d.wheelRadius * 0.66,
      d.wheelRadius * 0.66,
      d.wheelWidth + 0.02,
      24,
    );
    rimGeo.rotateZ(Math.PI / 2);
    addMesh(rimGeo, alloyMat, 'wheel', [0, 0, 0], [0, 0, 0], wheelGroup);

    // Inner brake disc
    const discGeo = new THREE.CylinderGeometry(
      d.wheelRadius * 0.48,
      d.wheelRadius * 0.48,
      0.04,
      20,
    );
    discGeo.rotateZ(Math.PI / 2);
    const disc = new THREE.Mesh(discGeo, brakeMat);
    tagPartRecursive(disc, 'wheel');
    wheelGroup.add(disc);
    partMeshes.push(disc);

    // 5-Spoke Alloy Star
    for (let s = 0; s < 5; s++) {
      const spokeGeo = new THREE.BoxGeometry(0.03, d.wheelRadius * 1.24, 0.055);
      addMesh(
        spokeGeo,
        hubMat,
        'wheel',
        [Math.sign(wx) * (d.wheelWidth * 0.51), 0, 0],
        [(s * Math.PI) / 5, 0, 0],
        wheelGroup,
      );
    }

    // Wheel Arch Fender Flare
    const archGeo = new THREE.TorusGeometry(
      d.wheelRadius + 0.06,
      0.045,
      8,
      18,
      Math.PI,
    );
    archGeo.rotateY(Math.PI / 2);
    addMesh(
      archGeo,
      claddingMat,
      'door',
      [Math.sign(wx) * (halfW - 0.01), wy + 0.02, wz],
      [0, 0, 0],
      root,
    );
  }

  // Grounded Ambient Occlusion Contact Shadow directly under car on epoxy floor
  const shadowGeo = new THREE.PlaneGeometry(d.width + 0.65, d.length + 0.55);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.92,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.position.set(0, 0.008, 0);
  root.add(shadowPlane);

  return { root, partMaterials, partMeshes };
}

export function WashBay3DCanvas({
  vehicleId,
  vehicleName,
  segment,
  color,
  materialId,
  dirt,
  selectedPart,
  cameraFocusPart,
  targetViewpointDeg,
  targetViewpointSeq,
  onSelectPart,
  onClearCameraFocus,
  onCameraAngleChange,
}: WashBay3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredPartLabel, setHoveredPartLabel] = useState<string | null>(null);

  const onSelectPartRef = useRef(onSelectPart);
  const onCameraAngleChangeRef = useRef(onCameraAngleChange);
  useEffect(() => {
    onSelectPartRef.current = onSelectPart;
    onCameraAngleChangeRef.current = onCameraAngleChange;
  }, [onSelectPart, onCameraAngleChange]);

  // Camera state managed cleanly inside ref for 60fps Three.js loop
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

  const builtCarRef = useRef<Built3DCar | Built3DCarModel | null>(null);
  const baseColorHexRef = useRef(color.hex);
  const isMatteRef = useRef(materialId === 'matte-paint');
  const partDirtRef = useRef(getPartDirtLevels(dirt));
  const selectedPartRef = useRef(selectedPart);

  // Sync paint & dirtiness materials in real time without rebuilding the 3D scene
  const applyMaterialsToCar = () => {
    const car = builtCarRef.current;
    if (!car) return;
    const baseColor = new THREE.Color(baseColorHexRef.current);
    const mudColor = new THREE.Color('#5a4633');
    const dustColor = new THREE.Color('#8c8578');
    const brakeDustColor = new THREE.Color('#2c241d');
    const isMatte = isMatteRef.current;
    const partDirt = partDirtRef.current;
    const activePart = selectedPartRef.current;

    const paintParts: CarPartId[] = ['hood', 'bumper', 'door', 'roof'];
    for (const partId of paintParts) {
      const score = partDirt[partId] / 100;
      const dirtyTint = partId === 'door' || partId === 'bumper' ? mudColor : dustColor;
      const mats = car.partMaterials[partId];
      for (const mat of mats) {
        // Keep dark trim dark, only tint painted body panels
        const isDarkTrim = mat.color.getHSL({ h: 0, s: 0, l: 0 }).l < 0.22 && mat.metalness < 0.25;
        if (isDarkTrim) continue;
        mat.color.copy(baseColor).lerp(dirtyTint, score * 0.45);
        mat.roughness = isMatte
          ? Math.min(0.95, 0.62 + score * 0.28)
          : Math.min(0.88, 0.18 + score * 0.58);
        mat.clearcoat = isMatte ? 0.05 : Math.max(0.12, 1.0 - score * 0.78);
        mat.emissive.setHex(activePart === partId ? 0x3a1204 : 0x000000);
        mat.emissiveIntensity = activePart === partId ? 0.22 : 0;
      }
    }

    // Wheel alloy brake dust
    const wheelScore = partDirt.wheel / 100;
    for (const mat of car.partMaterials.wheel) {
      mat.color.set('#cbd5e1').lerp(brakeDustColor, wheelScore * 0.72);
      mat.roughness = 0.22 + wheelScore * 0.65;
      mat.emissive.setHex(activePart === 'wheel' ? 0x3a1204 : 0x000000);
      mat.emissiveIntensity = activePart === 'wheel' ? 0.3 : 0;
    }

    // Tire browning / mud
    const tireScore = partDirt.tire / 100;
    for (const mat of car.partMaterials.tire) {
      mat.color.set('#15181d').lerp(mudColor, tireScore * 0.55);
      mat.emissive.setHex(activePart === 'tire' ? 0x3a1204 : 0x000000);
      mat.emissiveIntensity = activePart === 'tire' ? 0.3 : 0;
    }

    // Glass water spots / dust haze
    const glassScore = partDirt.glass / 100;
    for (const mat of car.partMaterials.glass) {
      mat.color.set('#131c26').lerp(dustColor, glassScore * 0.32);
      mat.roughness = 0.06 + glassScore * 0.5;
      mat.emissive.setHex(activePart === 'glass' ? 0x2a1408 : 0x000000);
      mat.emissiveIntensity = activePart === 'glass' ? 0.25 : 0;
    }
  };

  useEffect(() => {
    baseColorHexRef.current = color.hex;
    isMatteRef.current = materialId === 'matte-paint';
    partDirtRef.current = getPartDirtLevels(dirt);
    selectedPartRef.current = selectedPart;
    applyMaterialsToCar();
  }, [color.hex, materialId, dirt, selectedPart]);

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

  // Respond to cameraFocusPart (zoom in on specific 3D part, or step back to walking circle)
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

  // Main Three.js 3D Self-Wash Bay + Stationary Parked Car Scene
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
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#10151d');
    scene.fog = new THREE.Fog('#10151d', 11, 22);

    // Photorealistic showroom clearcoat & metallic reflections via RoomEnvironment PMREM
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 40);

    // Lighting: Bright Cool-White Overhead Detailing Bay LEDs + Ambient Fill
    const hemiLight = new THREE.HemisphereLight(0xe2f2ff, 0x263140, 1.35);
    scene.add(hemiLight);

    const mainKeyLight = new THREE.DirectionalLight(0xffffff, 1.85);
    mainKeyLight.position.set(2.5, 5.2, 3.2);
    mainKeyLight.castShadow = true;
    mainKeyLight.shadow.mapSize.set(1024, 1024);
    scene.add(mainKeyLight);

    const rimLightLeft = new THREE.PointLight(0xbae6fd, 18, 12, 1.5);
    rimLightLeft.position.set(-3.2, 3.4, -1.2);
    scene.add(rimLightLeft);

    const rimLightRight = new THREE.PointLight(0xe0f2fe, 18, 12, 1.5);
    rimLightRight.position.set(3.2, 3.4, 1.6);
    scene.add(rimLightRight);

    // 1. Real 3D Self-Wash Bay Room (12m x 12m x 4.6m)
    const roomSize = 12;
    const roomHeight = 4.6;

    // Wet Epoxy Floor with Parking Lines & Drainage Grate
    const floorTex = createFloorTexture();
    const floorGeo = new THREE.PlaneGeometry(roomSize, roomSize);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.24,
      metalness: 0.28,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.receiveShadow = true;
    floorMesh.userData.isFloor = true;
    scene.add(floorMesh);

    // Ceiling with Glowing Hexagonal LED Detailing Lights
    const ceilingTex = createHexCeilingTexture();
    const ceilingGeo = new THREE.PlaneGeometry(roomSize, roomSize);
    ceilingGeo.rotateX(Math.PI / 2);
    const ceilingMat = new THREE.MeshBasicMaterial({ map: ceilingTex });
    const ceilingMesh = new THREE.Mesh(ceilingGeo, ceilingMat);
    ceilingMesh.position.set(0, roomHeight, 0);
    scene.add(ceilingMesh);

    // 4 Real 3D Bay Walls (loaded from photorealistic Korean self-wash bay panorama)
    const wallFallbackColor = new THREE.Color('#47525e');
    const wallMatBack = new THREE.MeshStandardMaterial({
      color: wallFallbackColor,
      roughness: 0.72,
    });
    const wallMatLeft = new THREE.MeshStandardMaterial({
      color: wallFallbackColor,
      roughness: 0.72,
    });
    const wallMatFront = new THREE.MeshStandardMaterial({
      color: wallFallbackColor,
      roughness: 0.62,
    });
    const wallMatRight = new THREE.MeshStandardMaterial({
      color: wallFallbackColor,
      roughness: 0.72,
    });

    const wallGeo = new THREE.PlaneGeometry(roomSize, roomHeight);
    const backWall = new THREE.Mesh(wallGeo, wallMatBack);
    backWall.position.set(0, roomHeight / 2, -roomSize / 2);
    scene.add(backWall);

    const frontWall = new THREE.Mesh(wallGeo, wallMatFront);
    frontWall.position.set(0, roomHeight / 2, roomSize / 2);
    frontWall.rotation.y = Math.PI;
    scene.add(frontWall);

    const leftWall = new THREE.Mesh(wallGeo, wallMatLeft);
    leftWall.position.set(-roomSize / 2, roomHeight / 2, 0);
    leftWall.rotation.y = Math.PI / 2;
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(wallGeo, wallMatRight);
    rightWall.position.set(roomSize / 2, roomHeight / 2, 0);
    rightWall.rotation.y = -Math.PI / 2;
    scene.add(rightWall);

    // Async load photorealistic wall slices from public/wash-bay-panorama.jpg
    let cancelled = false;
    const loadedWallTextures: THREE.CanvasTexture[] = [];
    const wallImg = new Image();
    wallImg.onload = () => {
      if (cancelled) return;
      const backTex = createWallSliceTexture(wallImg, 0.34, 0.32);
      const leftTex = createWallSliceTexture(wallImg, 0.0, 0.34);
      const rightTex = createWallSliceTexture(wallImg, 0.56, 0.24);
      const shutterTex = createWallSliceTexture(wallImg, 0.78, 0.22);
      loadedWallTextures.push(backTex, leftTex, rightTex, shutterTex);

      wallMatBack.map = backTex;
      wallMatBack.color.setHex(0xffffff);
      wallMatBack.needsUpdate = true;

      wallMatLeft.map = leftTex;
      wallMatLeft.color.setHex(0xffffff);
      wallMatLeft.needsUpdate = true;

      wallMatRight.map = rightTex;
      wallMatRight.color.setHex(0xffffff);
      wallMatRight.needsUpdate = true;

      wallMatFront.map = shutterTex;
      wallMatFront.color.setHex(0xffffff);
      wallMatFront.needsUpdate = true;
    };
    wallImg.src = '/wash-bay-panorama.jpg';

    // 2. Naver Roadview 3D Floor Waypoint Rings around the Parked Car (radius = 3.85m)
    const waypointMeshes: THREE.Mesh[] = [];
    const waypointRingGeo = new THREE.RingGeometry(0.24, 0.36, 32);
    waypointRingGeo.rotateX(-Math.PI / 2);
    const waypointDotGeo = new THREE.CircleGeometry(0.14, 24);
    waypointDotGeo.rotateX(-Math.PI / 2);

    for (const wp of FLOOR_WAYPOINT_DEFS) {
      const rad = (wp.deg * Math.PI) / 180;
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
      ring.userData.waypointLabel = wp.label;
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
      dot.userData.waypointLabel = wp.label;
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

    // 3. Build Stationary 3D Parked Car at (0, 0, 0) — NEVER ROTATES!
    // Use dedicated sculptural Hyundai IONIQ 5 3D model when testing IONIQ 5 / IONIQ 5 N
    const isIoniq5 =
      vehicleId === 'hyundai-ioniq-5' || vehicleId === 'hyundai-ioniq-5-n';
    const builtCar: Built3DCar | Built3DCarModel = isIoniq5
      ? buildIoniq53DCar(baseColorHexRef.current, isMatteRef.current)
      : buildParked3DCar(
          segment,
          baseColorHexRef.current,
          isMatteRef.current,
        );
    builtCarRef.current = builtCar;
    scene.add(builtCar.root);
    applyMaterialsToCar();

    // Pointer / Raycaster Interaction: Walk on Floor Click, Orbit Camera on Drag, Zoom on 3D Car Part Click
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

        // Orbit ONLY the camera around the stationary parked car
        cameraTargetRef.current.yaw -= dx * 0.0075;
        cameraTargetRef.current.pitch = Math.max(
          0.08,
          Math.min(0.88, cameraTargetRef.current.pitch + dy * 0.005),
        );
        hoverRing.visible = false;
        return;
      }

      // Hover feedback: check 3D car parts first, then 3D floor for Naver Roadview cursor
      raycaster.setFromCamera(pointerNdc, camera);
      const carHits = raycaster.intersectObjects(builtCar.partMeshes, false);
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

      // 1. Clicking a 3D car part zooms camera onto that exact part
      const carHits = raycaster.intersectObjects(builtCar.partMeshes, false);
      if (carHits.length > 0) {
        const partId = carHits[0]?.object.userData.partId as CarPartId | undefined;
        if (partId) {
          onSelectPartRef.current(partId);
          return;
        }
      }

      // 2. Clicking a 3D Roadview floor waypoint walks camera straight to that angle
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

      // 3. Clicking anywhere on the 3D floor walks camera along the circle toward that clicked spot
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

    // ResizeObserver for crisp responsive viewport
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(320, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // 60fps Smooth Camera Walking Loop (Car remains 100% immobile at origin!)
    let currentYaw = cameraTargetRef.current.yaw;
    let currentPitch = cameraTargetRef.current.pitch;
    let currentRadius = cameraTargetRef.current.radius;
    const currentLookAt = cameraTargetRef.current.lookAt.clone();
    let lastReportedDeg = -999;
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const tgt = cameraTargetRef.current;

      // Smooth damped camera walk
      const lerpFactor = 0.1;
      currentYaw += (tgt.yaw - currentYaw) * lerpFactor;
      currentPitch += (tgt.pitch - currentPitch) * lerpFactor;
      currentRadius += (tgt.radius - currentRadius) * lerpFactor;
      currentLookAt.lerp(tgt.lookAt, lerpFactor);

      // Compute camera world position on sphere around stationary parked car
      const horizR = Math.cos(currentPitch) * currentRadius;
      const camX = currentLookAt.x + Math.sin(currentYaw) * horizR;
      const camZ = currentLookAt.z + Math.cos(currentYaw) * horizR;
      const camY = Math.max(
        0.42,
        currentLookAt.y + Math.sin(currentPitch) * currentRadius,
      );

      camera.position.set(camX, camY, camZ);
      camera.lookAt(currentLookAt);

      // Report normalized angle back to parent UI for 8-direction pill highlight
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
      floorTex.dispose();
      ceilingTex.dispose();
      envRT.dispose();
      for (const tex of loadedWallTextures) {
        tex.dispose();
      }
      if (builtCar.disposables) {
        for (const item of builtCar.disposables) {
          item.dispose();
        }
      }
      renderer.dispose();
      builtCarRef.current = null;
    };
  }, [vehicleId, segment]);

  return (
    <div
      className="relative h-[clamp(400px,56vh,590px)] w-full overflow-hidden"
      data-testid="wash-bay-3d-canvas-wrapper"
    >
      <div
        ref={containerRef}
        role="img"
        aria-label={`${vehicleName} 3D 셀프 세차장 주차 차량`}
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

      {/* Bottom-Center Live 3D Hover Hint */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-4">
        <span className="rounded-full border border-white/15 bg-black/60 px-3.5 py-1.5 text-xs font-semibold text-slate-100 backdrop-blur-md">
          {hoveredPartLabel ??
            '차는 주차 고정 상태 · 바닥을 클릭해 걸어 이동하거나 드래그로 360° 둘러보세요 · 차량 부위 클릭 시 확대'}
        </span>
      </div>
    </div>
  );
}
