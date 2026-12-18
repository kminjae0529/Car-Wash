import * as THREE from 'three';
import type { CarPartId } from '@/types/wash';

export interface Built3DCarModel {
  root: THREE.Group;
  partMaterials: Record<CarPartId, THREE.MeshPhysicalMaterial[]>;
  partMeshes: THREE.Mesh[];
  disposables: Array<{ dispose: () => void }>;
}

function tagPartRecursive(obj: THREE.Object3D, partId: CarPartId): void {
  obj.userData.partId = partId;
  for (const child of obj.children) {
    tagPartRecursive(child, partId);
  }
}

/** Crisp canvas texture for Hyundai IONIQ 5 Front Parametric Pixel LED Visor */
function createIoniq5FrontVisorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep gloss-black acrylic visor panel
    ctx.fillStyle = '#090b0f';
    ctx.fillRect(0, 0, 1024, 160);

    // Subtle parametric micro-grid texture across center garnish
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for (let x = 260; x < 764; x += 14) {
      for (let y = 26; y < 134; y += 14) {
        ctx.fillRect(x, y, 8, 8);
      }
    }

    // Twin U-shaped glowing white LED Parametric Pixel DRLs on Left & Right
    const drawPixelU = (ox: number) => {
      ctx.fillStyle = '#f8fdff';
      ctx.shadowColor = '#bae6fd';
      ctx.shadowBlur = 16;
      // Left vertical pixels
      for (let py = 36; py <= 104; py += 16) {
        ctx.fillRect(ox, py, 12, 12);
      }
      // Bottom horizontal pixels
      for (let px = ox; px <= ox + 64; px += 16) {
        ctx.fillRect(px, 104, 12, 12);
      }
      // Right vertical pixels
      for (let py = 36; py <= 104; py += 16) {
        ctx.fillRect(ox + 64, py, 12, 12);
      }
      // Inner projector cube
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(ox + 22, 52, 32, 34);
    };

    // Left pair
    drawPixelU(36);
    drawPixelU(136);
    // Right pair
    drawPixelU(812);
    drawPixelU(912);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp canvas texture for Hyundai IONIQ 5 Rear Parametric Pixel LED Taillight Bar */
function createIoniq5RearPixelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0a0c10';
    ctx.fillRect(0, 0, 1024, 160);

    // Glowing red pixel matrix on left & right clusters
    ctx.fillStyle = '#ff1f2d';
    ctx.shadowColor = '#ff2a38';
    ctx.shadowBlur = 14;
    const drawRedMatrix = (startX: number, cols: number) => {
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < 4; r++) {
          ctx.fillRect(startX + c * 20, 34 + r * 24, 13, 15);
        }
      }
    };
    drawRedMatrix(32, 15);
    drawRedMatrix(692, 15);

    // Center white-silver "I O N I Q  5" lettering
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('I O N I Q  5', 512, 82);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp canvas texture for Korean IONIQ 5 Front/Rear License Plate */
function createIoniq5PlateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 128);
    // Blue EV left stripe
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 56, 128);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EV', 28, 72);
    // Border
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 506, 122);
    // Text
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 54px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('IONIQ 5', 284, 68);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Iconic IONIQ 5 20-inch Fractal Aero Alloy Wheel Face Texture */
function createIoniq5WheelFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = 256;
    const cy = 256;
    // Gloss black aero dish background
    ctx.fillStyle = '#11151b';
    ctx.beginPath();
    ctx.arc(cx, cy, 250, 0, Math.PI * 2);
    ctx.fill();

    // Outer machined silver rim ring
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(cx, cy, 238, 0, Math.PI * 2);
    ctx.stroke();

    // 5 directional fractal turbine machined spokes
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((i * Math.PI * 2) / 5);

      // Main silver turbine blade
      const grad = ctx.createLinearGradient(0, -40, 0, -230);
      grad.addColorStop(0, '#cbd5e1');
      grad.addColorStop(0.5, '#f8fafc');
      grad.addColorStop(1, '#94a3b8');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-18, -32);
      ctx.lineTo(26, -32);
      ctx.lineTo(68, -225);
      ctx.lineTo(20, -232);
      ctx.closePath();
      ctx.fill();

      // Secondary thin geometric fractal rib
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-24, -65);
      ctx.lineTo(-78, -210);
      ctx.stroke();
      ctx.restore();
    }

    // Center hub cap with subtle silver ring
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Ribbed silver-gray parametric pixel lower door cladding texture */
function createIoniq5CladdingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#8b939e';
    ctx.fillRect(0, 0, 512, 128);
    // Horizontal embossed IONIQ 5 pixel ribs
    ctx.fillStyle = '#5c6470';
    for (let y = 18; y < 110; y += 16) {
      ctx.fillRect(24, y, 464, 7);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 256, 26, 128, 256, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.9)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.6)');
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

/**
 * Builds a high-detail, unmistakable 3D Hyundai IONIQ 5 parked at (0, 0, 0)
 * Real dimensions: 4.635m L x 1.890m W x 1.605m H, 3.000m wheelbase
 */
export function buildIoniq53DCar(
  baseHex: string,
  isMatte: boolean,
): Built3DCarModel {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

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

  // Accurate Hyundai IONIQ 5 proportions (meters)
  const halfL = 2.315; // 4.63m total length
  const halfW = 0.945; // 1.89m total width
  const groundY = 0.21;
  const beltY = 0.96;
  const roofY = 1.59;
  const wheelRadius = 0.375; // 20-inch wheel + 255/45R20 tire
  const wheelWidth = 0.255;
  const axleZ = 1.48; // ~3.00m EV wheelbase!

  const makePaintMat = (partId: CarPartId) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(baseHex),
      metalness: isMatte ? 0.2 : 0.38,
      roughness: isMatte ? 0.62 : 0.14,
      clearcoat: isMatte ? 0.06 : 1.0,
      clearcoatRoughness: isMatte ? 0.55 : 0.06,
      reflectivity: 0.95,
    });
    partMaterials[partId].push(mat);
    disposables.push(mat);
    return mat;
  };

  const makeTrimMat = (
    partId: CarPartId,
    hex: string,
    rough: number,
    metal = 0.2,
    map?: THREE.Texture,
  ) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      metalness: metal,
      roughness: rough,
      clearcoat: 0.15,
      map,
    });
    partMaterials[partId].push(mat);
    disposables.push(mat);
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
    disposables.push(geo);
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

  // 1. Sculpted IONIQ 5 Lower Body & Iconic Fastback Wedge Profile (Doors)
  const doorMat = makePaintMat('door');
  const bodyShape = new THREE.Shape();
  // Profile coordinates: x = car Z (-rear to +front), y = car Y
  bodyShape.moveTo(-halfL + 0.12, groundY + 0.05);
  bodyShape.lineTo(halfL - 0.14, groundY);
  bodyShape.lineTo(halfL, groundY + 0.16);
  bodyShape.lineTo(halfL - 0.02, 0.72); // sharp IONIQ 5 front nose
  bodyShape.quadraticCurveTo(halfL - 0.08, 0.88, halfL - 0.24, 0.91);
  bodyShape.lineTo(1.08, beltY); // clamshell hood line
  bodyShape.lineTo(-1.82, beltY + 0.07); // rising crisp shoulder line
  bodyShape.lineTo(-halfL + 0.06, 0.92); // rear pixel garnish lip
  bodyShape.lineTo(-halfL, 0.62);
  bodyShape.lineTo(-halfL + 0.06, groundY + 0.08);
  bodyShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: halfW * 2 - 0.16,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.05,
    bevelSegments: 4,
  });
  bodyGeo.translate(0, 0, -(halfW * 2 - 0.16) / 2);
  bodyGeo.rotateY(-Math.PI / 2);
  addMesh(bodyGeo, doorMat, 'door');

  // Iconic IONIQ 5 Diagonal Z-Crease Accent Strip on Left & Right Doors
  const creaseMat = makePaintMat('door');
  for (const side of [-1, 1] as const) {
    addMesh(
      new THREE.BoxGeometry(0.035, 0.055, 2.08),
      creaseMat,
      'door',
      [side * (halfW - 0.005), 0.66, -0.04],
      [-0.22, 0, 0],
    );
    // Flush pop-out door handles (front & rear)
    const handleMat = makeTrimMat('door', '#cbd5e1', 0.28, 0.65);
    addMesh(
      new THREE.BoxGeometry(0.025, 0.035, 0.21),
      handleMat,
      'door',
      [side * (halfW + 0.004), 0.86, 0.28],
    );
    addMesh(
      new THREE.BoxGeometry(0.025, 0.035, 0.21),
      handleMat,
      'door',
      [side * (halfW + 0.004), 0.88, -0.68],
    );
    // Sleek sculpted IONIQ 5 Side Mirrors (two-tone body + gloss black stem)
    addMesh(
      new THREE.BoxGeometry(0.2, 0.1, 0.14),
      doorMat,
      'door',
      [side * (halfW + 0.1), beltY + 0.11, 0.86],
      [0, side * -0.18, 0],
    );
    addMesh(
      new THREE.BoxGeometry(0.08, 0.06, 0.08),
      makeTrimMat('door', '#11151b', 0.25, 0.3),
      'door',
      [side * (halfW + 0.02), beltY + 0.06, 0.86],
    );
  }

  // Iconic IONIQ 5 Silver-Gray Ribbed Lower Door Pixel Cladding
  const claddingTex = createIoniq5CladdingTexture();
  disposables.push(claddingTex);
  const silverCladdingMat = makeTrimMat('door', '#9aa3af', 0.48, 0.35, claddingTex);
  for (const side of [-1, 1] as const) {
    addMesh(
      new THREE.BoxGeometry(0.05, 0.2, 1.98),
      silverCladdingMat,
      'door',
      [side * (halfW - 0.005), groundY + 0.12, 0],
    );
  }

  // 2. Signature IONIQ 5 Clamshell Hood Panel (clickable 'hood')
  const hoodMat = makePaintMat('hood');
  const hoodGeo = new THREE.BoxGeometry(halfW * 2 - 0.04, 0.09, 1.18);
  addMesh(hoodGeo, hoodMat, 'hood', [0, beltY - 0.02, 1.62], [0.075, 0, 0]);
  // Subtle silver Hyundai hood emblem oval
  addMesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.015, 20),
    makeTrimMat('hood', '#e2e8f0', 0.2, 0.85),
    'hood',
    [0, beltY - 0.015, 2.08],
    [0.12, 0, 0],
  );

  // 3. Front & Rear Bumpers + Iconic Parametric Pixel Headlights & Taillights
  const bumperMat = makePaintMat('bumper');
  const silverBumperLipMat = makeTrimMat('bumper', '#949da8', 0.38, 0.42);
  const darkIntakeMat = makeTrimMat('bumper', '#141820', 0.42, 0.25);

  // Front painted upper bumper fascia
  addMesh(
    new THREE.BoxGeometry(halfW * 2 - 0.06, 0.26, 0.22),
    bumperMat,
    'bumper',
    [0, groundY + 0.34, halfL - 0.04],
  );
  // Front metallic silver lower bumper & V-garnish lip
  addMesh(
    new THREE.BoxGeometry(halfW * 2 - 0.04, 0.22, 0.26),
    silverBumperLipMat,
    'bumper',
    [0, groundY + 0.11, halfL - 0.02],
  );
  // Active air-flap dark lower intake
  addMesh(
    new THREE.BoxGeometry(1.18, 0.16, 0.08),
    darkIntakeMat,
    'bumper',
    [0, groundY + 0.1, halfL + 0.09],
  );

  // Iconic Full-Width Gloss-Black Front Parametric Pixel LED Visor
  const frontVisorTex = createIoniq5FrontVisorTexture();
  disposables.push(frontVisorTex);
  const frontVisorMat = new THREE.MeshStandardMaterial({
    map: frontVisorTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: frontVisorTex,
    emissiveIntensity: 1.35,
    roughness: 0.12,
    metalness: 0.2,
  });
  disposables.push(frontVisorMat);
  addMesh(
    new THREE.BoxGeometry(halfW * 2 - 0.08, 0.2, 0.09),
    frontVisorMat,
    'bumper',
    [0, 0.77, halfL + 0.02],
  );

  // Korean EV Front & Rear License Plates ("IONIQ 5")
  const plateTex = createIoniq5PlateTexture();
  disposables.push(plateTex);
  const plateMat = new THREE.MeshStandardMaterial({
    map: plateTex,
    roughness: 0.3,
  });
  disposables.push(plateMat);
  addMesh(
    new THREE.BoxGeometry(0.52, 0.12, 0.03),
    plateMat,
    'bumper',
    [0, groundY + 0.28, halfL + 0.08],
  );
  addMesh(
    new THREE.BoxGeometry(0.52, 0.12, 0.03),
    plateMat,
    'bumper',
    [0, groundY + 0.36, -halfL - 0.06],
    [0, Math.PI, 0],
  );

  // Rear Bumper + Metallic Silver Diffuser
  addMesh(
    new THREE.BoxGeometry(halfW * 2 - 0.06, 0.34, 0.24),
    silverBumperLipMat,
    'bumper',
    [0, groundY + 0.2, -halfL + 0.04],
  );
  addMesh(
    new THREE.BoxGeometry(halfW * 2 - 0.24, 0.12, 0.1),
    darkIntakeMat,
    'bumper',
    [0, groundY + 0.07, -halfL - 0.04],
  );

  // Iconic Full-Width Rear Parametric Pixel Red LED Taillight Bar
  const rearPixelTex = createIoniq5RearPixelTexture();
  disposables.push(rearPixelTex);
  const rearPixelMat = new THREE.MeshStandardMaterial({
    map: rearPixelTex,
    emissive: new THREE.Color('#ff2230'),
    emissiveMap: rearPixelTex,
    emissiveIntensity: 1.4,
    roughness: 0.14,
    metalness: 0.15,
  });
  disposables.push(rearPixelMat);
  addMesh(
    new THREE.BoxGeometry(halfW * 2 - 0.1, 0.2, 0.09),
    rearPixelMat,
    'bumper',
    [0, 0.88, -halfL - 0.01],
    [0, Math.PI, 0],
  );

  // 4. Sculpted IONIQ 5 Greenhouse Cabin (45° Sloped C-Pillar Fastback Glass)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0f1722'),
    metalness: 0.15,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
  });
  partMaterials.glass.push(glassMat);
  disposables.push(glassMat);

  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(-halfL + 0.14, beltY + 0.04); // angled rear hatch base
  cabinShape.lineTo(1.1, beltY - 0.02); // windshield base
  cabinShape.lineTo(0.32, roofY); // raked windshield top
  cabinShape.lineTo(-1.42, roofY); // flat EV roofline
  cabinShape.closePath();

  const cabinW = halfW * 2 - 0.34;
  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: cabinW,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
  cabinGeo.translate(0, 0, -cabinW / 2);
  cabinGeo.rotateY(-Math.PI / 2);
  addMesh(cabinGeo, glassMat, 'glass');

  // Iconic IONIQ 5 45-degree thick painted C-Pillar Sail Panels on both sides
  const pillarMat = makePaintMat('door');
  for (const side of [-1, 1] as const) {
    addMesh(
      new THREE.BoxGeometry(0.08, 0.72, 0.3),
      pillarMat,
      'door',
      [side * (cabinW / 2 + 0.02), beltY + 0.3, -1.66],
      [-0.64, 0, 0],
    );
  }

  // 5. Roof Panel (Vision Panoramic Glass + Painted Side Rails + Split Rear Spoiler)
  const roofMat = makePaintMat('roof');
  const visionRoofGlass = makeTrimMat('roof', '#0b1017', 0.06, 0.25);
  addMesh(
    new THREE.BoxGeometry(cabinW + 0.08, 0.06, 1.76),
    roofMat,
    'roof',
    [0, roofY + 0.02, -0.55],
  );
  addMesh(
    new THREE.BoxGeometry(cabinW - 0.14, 0.03, 1.56),
    visionRoofGlass,
    'roof',
    [0, roofY + 0.05, -0.55],
  );
  // Iconic IONIQ 5 Winged Rear Roof Spoiler
  addMesh(
    new THREE.BoxGeometry(cabinW + 0.06, 0.065, 0.32),
    roofMat,
    'roof',
    [0, roofY + 0.01, -1.6],
    [-0.16, 0, 0],
  );
  // Shark-fin antenna
  addMesh(
    new THREE.ConeGeometry(0.045, 0.11, 4),
    roofMat,
    'roof',
    [0, roofY + 0.1, -1.18],
    [-0.24, 0, 0],
  );

  // 6. Four Iconic 20-inch IONIQ 5 Fractal Aero Alloy Wheels & Tires (y = 0 grounded)
  const tireMat = makeTrimMat('tire', '#16191f', 0.88, 0.08);
  const wheelFaceTex = createIoniq5WheelFaceTexture();
  disposables.push(wheelFaceTex);
  const wheelFaceMat = new THREE.MeshPhysicalMaterial({
    map: wheelFaceTex,
    metalness: 0.78,
    roughness: 0.22,
    clearcoat: 0.7,
  });
  partMaterials.wheel.push(wheelFaceMat);
  disposables.push(wheelFaceMat);

  const wheelBarrelMat = makeTrimMat('wheel', '#1e242d', 0.32, 0.75);
  const archCladdingMat = makeTrimMat('door', '#8b939e', 0.5, 0.3);

  const wheelX = halfW - wheelWidth * 0.4;
  const wheelCoords: Array<[number, number, number]> = [
    [-wheelX, wheelRadius, axleZ],
    [wheelX, wheelRadius, axleZ],
    [-wheelX, wheelRadius, -axleZ],
    [wheelX, wheelRadius, -axleZ],
  ];

  for (const [wx, wy, wz] of wheelCoords) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    root.add(wg);

    // Rubber tire cylinder
    const tireGeo = new THREE.CylinderGeometry(
      wheelRadius,
      wheelRadius,
      wheelWidth,
      32,
    );
    tireGeo.rotateZ(Math.PI / 2);
    addMesh(tireGeo, tireMat, 'tire', [0, 0, 0], [0, 0, 0], wg);

    // Rounded rubber sidewall torus
    const sidewallGeo = new THREE.TorusGeometry(
      wheelRadius * 0.78,
      wheelRadius * 0.22,
      14,
      28,
    );
    sidewallGeo.rotateY(Math.PI / 2);
    addMesh(
      sidewallGeo,
      tireMat,
      'tire',
      [Math.sign(wx) * (wheelWidth * 0.26), 0, 0],
      [0, 0, 0],
      wg,
    );

    // Inner rim barrel
    const barrelGeo = new THREE.CylinderGeometry(
      wheelRadius * 0.69,
      wheelRadius * 0.69,
      wheelWidth + 0.015,
      28,
    );
    barrelGeo.rotateZ(Math.PI / 2);
    addMesh(barrelGeo, wheelBarrelMat, 'wheel', [0, 0, 0], [0, 0, 0], wg);

    // Outer Fractal Aero Alloy Face Disc
    const faceGeo = new THREE.CircleGeometry(wheelRadius * 0.69, 32);
    faceGeo.rotateY(wx > 0 ? Math.PI / 2 : -Math.PI / 2);
    addMesh(
      faceGeo,
      wheelFaceMat,
      'wheel',
      [Math.sign(wx) * (wheelWidth * 0.515), 0, 0],
      [0, 0, 0],
      wg,
    );

    // Iconic IONIQ 5 Silver-Gray Geometric Wheel Arch Flare
    const archGeo = new THREE.TorusGeometry(
      wheelRadius + 0.065,
      0.052,
      8,
      18,
      Math.PI,
    );
    archGeo.rotateY(Math.PI / 2);
    addMesh(
      archGeo,
      archCladdingMat,
      'door',
      [Math.sign(wx) * (halfW - 0.005), wy + 0.02, wz],
      [0, 0, 0],
      root,
    );
  }

  // Grounded Ambient Occlusion Contact Shadow directly under IONIQ 5 on epoxy floor
  const shadowTex = createContactShadowTexture();
  disposables.push(shadowTex);
  const shadowGeo = new THREE.PlaneGeometry(halfW * 2 + 0.68, halfL * 2 + 0.58);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.94,
  });
  disposables.push(shadowMat);
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.position.set(0, 0.008, 0);
  root.add(shadowPlane);

  return { root, partMaterials, partMeshes, disposables };
}
