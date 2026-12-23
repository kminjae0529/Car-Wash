import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { TuningView } from '@/data/tuning-options';
import { TUNING_BODIES, type TuningBody } from '@/lib/tuning-bodies';
import { createTuningPaint } from '@/lib/tuning-paint';
import {
  buildWheel,
  createCaliperShape,
  createWheelShapes,
  type WheelShapes,
} from '@/lib/tuning-wheels';
import type { TunedCar } from '@/types/wash';

const RIDE_OFFSET: Readonly<Record<TunedCar['rideHeight'], number>> = {
  low: -0.075,
  sport: -0.04,
  stock: 0,
  lift: 0.075,
};
const TINT_OPACITY: Readonly<Record<TunedCar['tint'], number>> = {
  clear: 0.16,
  light: 0.42,
  medium: 0.68,
  dark: 0.93,
};

interface ViewTarget {
  /** 0 = looking at the nose, positive = toward the driver's side */
  yaw: number;
  pitch: number;
  distance: number;
  target: readonly [x: number, y: number, z: number];
}
const VIEWS: Readonly<Record<TuningView, ViewTarget>> = {
  whole: { yaw: 0.72, pitch: 0.2, distance: 7.6, target: [0, 0.62, 0] },
  side: { yaw: 1.25, pitch: 0.1, distance: 7.2, target: [0, 0.6, 0] },
  wheel: { yaw: 1.12, pitch: 0.1, distance: 3.5, target: [1.3, 0.42, 0.5] },
  rear: { yaw: 2.45, pitch: 0.26, distance: 6.2, target: [-0.7, 0.85, 0] },
  roof: { yaw: 0.62, pitch: 0.5, distance: 7.2, target: [0, 0.7, 0] },
};

const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeIn = (t: number) => t ** 3;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

interface Tween {
  startedAt: number;
  duration: number;
  update: (t: number) => void;
}

interface WheelSlot {
  /** Stays at the axle; the wheel inside it moves and spins */
  pivot: THREE.Group;
  /** +1 when the outside of the wheel faces +z */
  side: number;
  radius: number;
  current: THREE.Object3D;
  stock: THREE.Object3D;
}

interface LoadedCar {
  spec: TuningBody;
  root: THREE.Group;
  body: THREE.Group;
  slots: WheelSlot[];
  halfLength: number;
  calipers: THREE.MeshStandardMaterial;
  stockRims: THREE.MeshStandardMaterial[];
  glass: THREE.MeshPhysicalMaterial;
  headlights: THREE.MeshStandardMaterial;
  taillights: THREE.MeshStandardMaterial;
  /** Halos in front of the lamps: the lenses hide most of the lit bulb */
  halos: { sprite: THREE.Sprite; facing: THREE.Vector3 }[];
  haloStrength: number;
  spoiler: THREE.Object3D | null;
}

export interface TuningScene {
  /** Shows this car. Changed parts are swapped with an animation unless `instant` */
  apply: (car: TunedCar, instant?: boolean) => Promise<void>;
  setView: (view: TuningView) => void;
  dispose: () => void;
}

export interface TuningSceneOptions {
  isReducedMotion: boolean;
  onBusyChange: (isBusy: boolean) => void;
  /** Transparent picture of the finished car, for the menu bar and lock screen */
  onSnapshot: (dataUrl: string) => void;
}

function createGlowTexture(stops: readonly (readonly [number, string])[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(canvas);
}

const PARTICLES = 260;

/** Paint mist and sparks. Every burst reuses the oldest points */
function createParticles() {
  const positions = new Float32Array(PARTICLES * 3);
  const colors = new Float32Array(PARTICLES * 4);
  const velocity = new Float32Array(PARTICLES * 3);
  const life = new Float32Array(PARTICLES);
  const fall = new Float32Array(PARTICLES);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4));
  const texture = createGlowTexture([
    [0, 'rgba(255,255,255,1)'],
    [0.4, 'rgba(255,255,255,0.45)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
  const material = new THREE.PointsMaterial({
    size: 0.11,
    map: texture,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  let cursor = 0;
  return {
    points,
    emit: (at: THREE.Vector3, color: THREE.Color, speed: number, gravity: number) => {
      const i = cursor;
      cursor = (cursor + 1) % PARTICLES;
      positions.set([at.x, at.y, at.z], i * 3);
      velocity.set(
        [0, 1, 2].map(() => (Math.random() - 0.5) * speed),
        i * 3,
      );
      colors.set([color.r, color.g, color.b, 1], i * 4);
      life[i] = 1;
      fall[i] = gravity;
    },
    step: (dt: number) => {
      for (let i = 0; i < PARTICLES; i += 1) {
        const left = Math.max(0, (life[i] ?? 0) - dt * 1.9);
        life[i] = left;
        colors[i * 4 + 3] = left * 0.7;
        velocity[i * 3 + 1] = (velocity[i * 3 + 1] ?? 0) - (fall[i] ?? 0) * dt;
        for (let axis = 0; axis < 3; axis += 1) {
          positions[i * 3 + axis] =
            (positions[i * 3 + axis] ?? 0) + (velocity[i * 3 + axis] ?? 0) * dt;
        }
      }
      geometry.attributes.position!.needsUpdate = true;
      geometry.attributes.color!.needsUpdate = true;
    },
    dispose: () => {
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}

function buildSpoiler(kind: 'lip' | 'wing', body: TuningBody, material: THREE.Material) {
  const { halfWidth, tilt, wingX } = body.spoiler;
  const group = new THREE.Group();
  const add = (
    size: readonly [number, number, number],
    at: readonly [number, number, number],
    rotationZ = 0,
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size, 1, 1, 1), material);
    mesh.position.set(...at);
    mesh.rotation.z = rotationZ;
    group.add(mesh);
  };
  // Blade with a rounded front edge and a thin tail
  const blade = (chord: number, thickness: number, width: number) => {
    const shape = new THREE.Shape();
    shape.moveTo(chord / 2, 0);
    shape.quadraticCurveTo(chord / 2, thickness, chord * 0.15, thickness);
    shape.lineTo(-chord / 2, thickness * 0.35);
    shape.lineTo(-chord / 2, thickness * 0.1);
    shape.quadraticCurveTo(0, -thickness * 0.25, chord / 2, 0);
    return new THREE.ExtrudeGeometry(shape, {
      depth: width,
      bevelEnabled: false,
      curveSegments: 10,
    }).translate(0, 0, -width / 2);
  };
  if (kind === 'lip') {
    const lip = new THREE.Mesh(blade(0.27, 0.035, halfWidth * 2), material);
    lip.position.set(-0.05, 0.005, 0);
    lip.rotation.z = -tilt;
    group.add(lip);
    return group;
  }
  const height = 0.27;
  const span = halfWidth * 2.35;
  const plank = new THREE.Mesh(blade(0.3, 0.035, span), material);
  plank.position.set(wingX - 0.1, height, 0);
  plank.rotation.z = -0.14;
  group.add(plank);
  for (const side of [-1, 1]) {
    add([0.11, height + 0.06, 0.018], [wingX - 0.03, height / 2 - 0.02, side * halfWidth * 0.6], 0.2);
    add([0.34, 0.13, 0.014], [wingX - 0.1, height + 0.01, (side * span) / 2]);
  }
  return group;
}

export function createTuningScene(
  container: HTMLElement,
  options: TuningSceneOptions,
): TuningScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.85;
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.03);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.7;
  room.dispose();
  pmrem.dispose();
  const key = new THREE.DirectionalLight('#ffffff', 1.6);
  key.position.set(3, 6, 4);
  scene.add(key);

  // Floor: soft spotlight, contact shadow and underglow, all plain textures
  const spotTexture = createGlowTexture([
    [0, 'rgba(120,134,152,0.75)'],
    [0.6, 'rgba(60,70,84,0.35)'],
    [1, 'rgba(20,24,30,0)'],
  ]);
  const shadowTexture = createGlowTexture([
    [0, 'rgba(0,0,0,0.95)'],
    [0.55, 'rgba(0,0,0,0.75)'],
    [1, 'rgba(0,0,0,0)'],
  ]);
  const glowTexture = createGlowTexture([
    [0, 'rgba(255,255,255,1)'],
    [0.5, 'rgba(255,255,255,0.6)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
  const haloTexture = createGlowTexture([
    [0, 'rgba(255,255,255,1)'],
    [0.12, 'rgba(255,255,255,0.8)'],
    [0.35, 'rgba(255,255,255,0.2)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
  const floor = new THREE.Group();
  const addFloor = (texture: THREE.Texture, size: readonly [number, number], y: number, additive = false) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(...size).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      }),
    );
    mesh.position.y = y;
    mesh.renderOrder = y * 100;
    floor.add(mesh);
    return mesh;
  };
  addFloor(spotTexture, [12, 9], 0);
  addFloor(shadowTexture, [5.6, 2.9], 0.004);
  const glow = addFloor(glowTexture, [6.4, 3.9], 0.008, true);
  scene.add(floor);
  const glowLights = [-1.2, 1.2].map((x) => {
    const light = new THREE.PointLight('#ffffff', 0, 3.2, 1.6);
    light.position.set(x, 0.12, 0);
    scene.add(light);
    return light;
  });
  const setGlow = (hex: string | null, strength: number) => {
    const color = new THREE.Color(hex ?? '#000000');
    glow.material.color.copy(color).multiplyScalar(strength);
    glowLights.forEach((light) => {
      light.color.copy(color);
      light.intensity = hex ? 2.6 * strength : 0;
    });
  };
  setGlow(null, 0);

  const paint = createTuningPaint();
  const particles = createParticles();
  scene.add(particles.points);
  const rimMaterial = new THREE.MeshStandardMaterial({ metalness: 0.85, roughness: 0.28, side: THREE.DoubleSide });
  const tireMaterial = new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.86, side: THREE.DoubleSide });
  const steelMaterial = new THREE.MeshStandardMaterial({ color: '#8d9299', metalness: 0.9, roughness: 0.4 });
  const spoilerMaterial = new THREE.MeshPhysicalMaterial({ color: '#15171a', roughness: 0.35, clearcoat: 1 });
  const wheelShapes = new Map<string, WheelShapes>();
  const draco = new DRACOLoader().setDecoderPath('/draco/');
  const loader = new GLTFLoader().setDRACOLoader(draco);

  let isDisposed = false;
  let loaded: LoadedCar | null = null;
  let shown: TunedCar | null = null;
  let jack = 0;
  let settle = 0;
  let settleSpeed = 0;
  let ride = 0;

  // --- animations: one per part, so a second tap finishes the first one at once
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

  const disposeObject = (object: THREE.Object3D) => {
    object.traverse((child) => {
      if (child instanceof THREE.Sprite) child.material.dispose();
      if (!(child instanceof THREE.Mesh)) return;
      child.geometry.dispose();
      const materials: THREE.Material[] = [child.material].flat();
      materials.forEach((material) => material.dispose());
    });
  };

  const loadCar = async (car: TunedCar): Promise<LoadedCar> => {
    const spec = TUNING_BODIES[car.baseId];
    const model = (await loader.loadAsync(spec.url)).scene;
    model.rotation.y = spec.rotationY;
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const middle = box.getCenter(new THREE.Vector3());
    model.position.set(-middle.x, -box.min.y, -middle.z);
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);
    body.add(model);
    root.updateMatrixWorld(true);

    const calipers = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.1 });
    const glass = new THREE.MeshPhysicalMaterial({
      color: '#0a0e12',
      transparent: true,
      roughness: 0.04,
      metalness: 0,
      depthWrite: false,
    });
    const headlights = new THREE.MeshStandardMaterial({ color: '#dfe6ee', roughness: 0.2, emissive: '#eaf4ff', emissiveIntensity: 0 });
    const taillights = new THREE.MeshStandardMaterial({ color: '#8d0f16', roughness: 0.25, emissive: '#ff1a24', emissiveIntensity: 0 });
    const rimClones = new Map<THREE.Material, THREE.MeshStandardMaterial>();

    const slots: WheelSlot[] = [];
    for (const name of spec.wheelPivots) {
      const node = model.getObjectByName(name);
      if (!node) throw new Error(`Wheel ${name} is missing in ${spec.url}`);
      const center = node.getWorldPosition(new THREE.Vector3());
      const pivot = new THREE.Group();
      pivot.position.copy(center);
      root.add(pivot);
      pivot.updateMatrixWorld(true);
      const stock = new THREE.Group();
      pivot.add(stock);
      const parts: THREE.Object3D[] = [];
      node.traverse((child) => {
        if (child instanceof THREE.Mesh) parts.push(child);
      });
      for (const part of parts) {
        let holder: THREE.Object3D | null = part;
        let isCaliper = false;
        while (holder && holder !== node) {
          isCaliper ||= spec.caliper?.test(holder.name) ?? false;
          holder = holder.parent;
        }
        (isCaliper ? pivot : stock).attach(part);
        if (!(part instanceof THREE.Mesh)) continue;
        const material: THREE.Material = part.material;
        if (isCaliper) {
          part.material = calipers;
        } else if (
          material instanceof THREE.MeshStandardMaterial &&
          !/tire|Rubber/i.test(material.name) &&
          !part.name.startsWith('brake') &&
          spec.stockRim.test(material.name)
        ) {
          const clone = rimClones.get(material) ?? material.clone();
          clone.metalness = 0.8;
          clone.roughness = 0.3;
          rimClones.set(material, clone);
          part.material = clone;
        }
      }
      const size = new THREE.Box3().setFromObject(stock);
      const side = center.z >= 0 ? 1 : -1;
      const radius = (size.max.y - size.min.y) / 2;
      if (!spec.caliper) {
        const caliper = new THREE.Mesh(createCaliperShape(), calipers);
        caliper.scale.setScalar(radius);
        if (side < 0) caliper.rotation.y = Math.PI;
        pivot.add(caliper);
      }
      slots.push({
        pivot,
        side,
        radius,
        stock,
        current: stock,
      });
    }

    const toRoot = root.matrixWorld.clone().invert();
    model.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const material: THREE.Material = child.material;
      const names: string[] = [];
      for (let node: THREE.Object3D | null = child; node && node !== model; node = node.parent) {
        names.push(node.name);
      }
      if (material.name === spec.paint.material && names.some((name) => name.startsWith(spec.paint.node))) {
        child.material = paint.createMaterial(toRoot.clone().multiply(child.matrixWorld));
      } else if (names.some((name) => spec.headlights.test(name))) {
        child.material = headlights;
      } else if (names.some((name) => spec.taillights.test(name))) {
        child.material = taillights;
      } else if (material.name === spec.glass) {
        child.material = glass;
        child.renderOrder = 2;
      }
    });
    const halos = [
      { lamp: spec.headlamp, color: '#dcecff', size: 0.85 },
      { lamp: spec.taillamp, color: '#ff2430', size: 0.6 },
    ].flatMap(({ lamp: [x, y, z], color, size }) =>
      [-1, 1].map((side) => {
        const sprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: haloTexture,
            color,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthTest: false,
            depthWrite: false,
          }),
        );
        sprite.position.set(x, y, side * z);
        sprite.scale.setScalar(size);
        sprite.renderOrder = 5;
        body.add(sprite);
        return { sprite, facing: new THREE.Vector3(Math.sign(x) * 0.88, 0, side * 0.47) };
      }),
    );
    paint.setBody(spec.roofY, spec.sillY);
    return {
      spec,
      root,
      body,
      slots,
      halfLength: (box.max.x - box.min.x) / 2,
      calipers,
      stockRims: [...rimClones.values()],
      glass,
      headlights,
      taillights,
      halos,
      haloStrength: 0,
      spoiler: null,
    };
  };

  const createWheel = (design: TunedCar['wheelDesign'], slot: WheelSlot): THREE.Object3D => {
    if (design === 'stock') return slot.stock;
    let shapes = wheelShapes.get(design);
    if (!shapes) {
      shapes = createWheelShapes(design);
      wheelShapes.set(design, shapes);
    }
    const wheel = buildWheel(
      shapes,
      { rim: rimMaterial, tire: tireMaterial, steel: steelMaterial },
      slot.radius,
    );
    if (slot.side < 0) wheel.rotation.y = Math.PI;
    const holder = new THREE.Group();
    holder.add(wheel);
    return holder;
  };

  const spark = new THREE.Color('#ffc46b');
  const point = new THREE.Vector3();

  const swapWheels = (car: LoadedCar, design: TunedCar['wheelDesign'], instant: boolean) => {
    finishTween('wheels');
    const swaps = car.slots.map((slot) => {
      const old = slot.current;
      const next = createWheel(design, slot);
      slot.current = next;
      return { slot, old, next, hasLanded: false };
    });
    // Jack up, old wheels off, new wheels on, down again
    animate('wheels', 2600, instant, (t) => {
      jack = 0.1 * easeInOut(clamp01(t / 0.14)) * (1 - easeIn(clamp01((t - 0.86) / 0.1)));
      swaps.forEach((swap, index) => {
        const { slot, old, next } = swap;
        const local = clamp01((t - 0.12 - index * 0.035) / 0.62);
        const off = easeIn(clamp01(local / 0.45));
        const on = easeOut(clamp01((local - 0.45) / 0.55));
        if (local < 0.45 && old !== next) {
          if (old.parent !== slot.pivot) slot.pivot.add(old);
          old.position.z = slot.side * off * 1.5;
          old.rotation.z = -off * 9;
          old.scale.setScalar(1 - off * 0.35);
        } else {
          if (old !== next) {
            old.removeFromParent();
            old.position.set(0, 0, 0);
            old.rotation.set(0, 0, 0);
            old.scale.setScalar(1);
          }
          if (next.parent !== slot.pivot) slot.pivot.add(next);
          next.position.z = slot.side * (1 - on) * 1.5;
          next.rotation.z = (1 - on) * 14;
          next.scale.setScalar(0.65 + 0.35 * on);
        }
        if (local >= 0.97 && !swap.hasLanded && !instant && t < 1) {
          swap.hasLanded = true;
          slot.pivot.getWorldPosition(point);
          point.z += slot.side * 0.12;
          for (let i = 0; i < 16; i += 1) particles.emit(point, spark, 2.6, 4);
        }
      });
      if (t >= 1 && !instant) settleSpeed = -0.55;
    });
  };

  const swapSpoiler = (car: LoadedCar, kind: TunedCar['spoiler'], instant: boolean) => {
    finishTween('spoiler');
    const old = car.spoiler;
    const next = kind === 'none' ? null : buildSpoiler(kind, car.spec, spoilerMaterial);
    car.spoiler = next;
    const { x, y } = car.spec.spoiler;
    if (next) car.body.add(next);
    let hasLanded = false;
    animate('spoiler', 1500, instant, (t) => {
      if (old) {
        const away = easeIn(clamp01(t / 0.45));
        old.position.set(x - away * 0.5, y + away * 1.3, 0);
        old.scale.setScalar(Math.max(0.001, 1 - away));
        if (t >= 1 || away >= 1) old.removeFromParent();
      }
      if (next) {
        const down = clamp01((t - (old ? 0.35 : 0)) / (old ? 0.5 : 0.8));
        const drop = 1 - easeIn(down);
        next.visible = down > 0;
        next.position.set(x - drop * 0.25, y + drop * 1.1, 0);
        next.rotation.z = drop * 0.35;
        if (down >= 1 && !hasLanded && !instant) {
          hasLanded = true;
          settleSpeed = -0.35;
          for (let i = 0; i < 26; i += 1) {
            point.set(x, y, (Math.random() - 0.5) * 2 * car.spec.spoiler.halfWidth);
            particles.emit(point, spark, 2, 4);
          }
        }
      }
    });
  };

  const repaint = (car: LoadedCar, config: TunedCar, instant: boolean) => {
    finishTween('paint');
    const from = car.halfLength + 0.15;
    const mist = new THREE.Color(config.paintHex).lerp(new THREE.Color('#ffffff'), 0.25);
    paint.setFront(from);
    paint.startCoat(config);
    animate('paint', 2300, instant, (t) => {
      const x = from - easeInOut(t) * (from * 2);
      paint.setFront(t >= 1 ? -100 : x);
      if (t > 0 && t < 1) {
        for (let i = 0; i < 4; i += 1) {
          const side = Math.random() < 0.5 ? -1 : 1;
          point.set(x, 0.35 + Math.random() * 0.9, side * (0.95 + Math.random() * 0.15));
          particles.emit(point, mist, 0.7, 0.3);
        }
      }
    });
  };

  const fadeColor = (name: string, materials: readonly THREE.MeshStandardMaterial[], hex: string, instant: boolean) => {
    const target = new THREE.Color(hex);
    const starts = materials.map((material) => material.color.clone());
    animate(name, 900, instant, (t) => {
      materials.forEach((material, i) => material.color.lerpColors(starts[i] ?? target, target, easeInOut(t)));
    });
  };

  const applyParts = (car: LoadedCar, config: TunedCar, before: TunedCar | null) => {
    const instant = before === null;
    const changed = (...fields: (keyof TunedCar)[]) =>
      !before || fields.some((field) => before[field] !== config[field]);
    if (changed('paintHex', 'finish', 'roof', 'decal')) repaint(car, config, instant);
    if (changed('wheelDesign')) swapWheels(car, config.wheelDesign, instant);
    if (changed('wheelHex')) fadeColor('rims', [rimMaterial, ...car.stockRims], config.wheelHex, instant);
    if (changed('caliperHex')) fadeColor('calipers', [car.calipers], config.caliperHex, instant);
    if (changed('spoiler')) swapSpoiler(car, config.spoiler, instant);
    if (changed('rideHeight')) {
      const start = ride;
      const target = RIDE_OFFSET[config.rideHeight];
      animate('ride', 1500, instant, (t) => {
        // Air springs: a slow move that overshoots a little
        ride = start + (target - start) * (easeInOut(t) + Math.sin(t * Math.PI * 3) * 0.12 * (1 - t));
      });
    }
    if (changed('tint')) {
      const start = car.glass.opacity;
      const target = TINT_OPACITY[config.tint];
      animate('tint', 1200, instant, (t) => {
        car.glass.opacity = start + (target - start) * easeInOut(t);
      });
    }
    if (changed('glowHex')) {
      animate('glow', 1300, instant, (t) => {
        // Neon tubes flicker before they stay on
        const flicker = t < 0.55 && Math.sin(t * 90) + Math.sin(t * 37) < 0.2 ? 0.15 : 1;
        setGlow(config.glowHex, flicker * clamp01(t * 1.6));
      });
    }
    if (changed('lights')) {
      const isOn = config.lights === 'on';
      animate('lights', 900, instant, (t) => {
        const blink = isOn ? (t > 0.2 && t < 0.4 ? 0 : clamp01(t * 3)) : 1 - t;
        car.headlights.emissiveIntensity = blink * 6;
        car.taillights.emissiveIntensity = blink * 2.2;
        car.haloStrength = blink;
      });
    }
  };

  // --- camera
  let view: ViewTarget = VIEWS.whole;
  let wantedYaw = view.yaw;
  let wantedPitch = view.pitch;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const eye = { yaw: view.yaw + 0.5, pitch: view.pitch, distance: view.distance, target: new THREE.Vector3(...view.target) };
  const placeCamera = (cam: THREE.PerspectiveCamera, yaw: number, pitch: number, distance: number, target: THREE.Vector3) => {
    cam.position.set(
      target.x + Math.cos(yaw) * Math.cos(pitch) * distance,
      Math.max(0.12, target.y + Math.sin(pitch) * distance),
      target.z + Math.sin(yaw) * Math.cos(pitch) * distance,
    );
    cam.lookAt(target);
  };
  const resize = () => {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // A narrow window has to step back to keep the whole car in view
    camera.fov = camera.aspect > 1.7 ? 30 : THREE.MathUtils.radToDeg(2 * Math.atan((Math.tan(THREE.MathUtils.degToRad(15)) * 1.7) / camera.aspect));
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  let dragFrom: { x: number; y: number } | null = null;
  const handleDown = (event: PointerEvent) => {
    dragFrom = { x: event.clientX, y: event.clientY };
    renderer.domElement.setPointerCapture(event.pointerId);
  };
  const handleMove = (event: PointerEvent) => {
    if (!dragFrom) return;
    wantedYaw += (event.clientX - dragFrom.x) * 0.011;
    wantedPitch = Math.min(0.9, Math.max(0.02, wantedPitch + (event.clientY - dragFrom.y) * 0.006));
    dragFrom = { x: event.clientX, y: event.clientY };
  };
  const handleUp = () => {
    dragFrom = null;
  };
  renderer.domElement.addEventListener('pointerdown', handleDown);
  renderer.domElement.addEventListener('pointermove', handleMove);
  renderer.domElement.addEventListener('pointerup', handleUp);
  renderer.domElement.addEventListener('pointercancel', handleUp);

  const takeSnapshot = () => {
    const ratio = renderer.getPixelRatio();
    const width = Math.min(256, container.clientWidth);
    const height = Math.round((width * 9) / 16);
    if (height > container.clientHeight) return;
    const picture = document.createElement('canvas');
    picture.width = 256;
    picture.height = 144;
    const ctx = picture.getContext('2d');
    if (!ctx) return;
    const portrait = new THREE.PerspectiveCamera(24, 16 / 9, 0.1, 60);
    placeCamera(portrait, VIEWS.whole.yaw, 0.17, 7.9, new THREE.Vector3(0, 0.66, 0));
    floor.visible = false;
    particles.points.visible = false;
    renderer.setViewport(0, 0, width, height);
    renderer.render(scene, portrait);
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
    floor.visible = true;
    particles.points.visible = true;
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
    // Springs of the suspension
    settleSpeed += (-settle * 190 - settleSpeed * 11) * dt;
    settle += settleSpeed * dt;
    if (loaded) {
      loaded.body.position.y = ride + jack + settle;
      loaded.slots.forEach(({ pivot, radius }) => {
        pivot.position.y = radius + jack;
      });
    }
    particles.step(dt);

    const follow = 1 - Math.exp(-dt * 5);
    eye.yaw += (wantedYaw - eye.yaw) * follow;
    eye.pitch += (wantedPitch - eye.pitch) * follow;
    eye.distance += (view.distance - eye.distance) * follow;
    eye.target.lerp(point.set(...view.target), follow);

    const busyNow = tweens.size > 0;
    if (loaded && !busyNow && snapshotDue && Math.abs(settleSpeed) < 0.01) {
      snapshotDue = false;
      takeSnapshot();
    }
    loaded?.halos.forEach(({ sprite, facing }) => {
      // A lamp glares only when it points toward the viewer
      point.set(Math.cos(eye.yaw), 0, Math.sin(eye.yaw));
      sprite.material.opacity =
        (loaded?.haloStrength ?? 0) * clamp01(point.dot(facing) * 2.2 - 0.1);
    });
    placeCamera(camera, eye.yaw, eye.pitch, eye.distance, eye.target);
    renderer.render(scene, camera);
    if (busyNow !== isBusy) {
      isBusy = busyNow;
      options.onBusyChange(isBusy);
    }
  };
  frameId = window.requestAnimationFrame(tick);

  let loadCount = 0;
  return {
    apply: async (config, instant = false) => {
      if (!loaded || !shown || shown.baseId !== config.baseId) {
        loadCount += 1;
        const ticket = loadCount;
        shown = config;
        const next = await loadCar(config);
        // Another body was chosen meanwhile, or the window closed
        if (isDisposed || ticket !== loadCount) {
          disposeObject(next.root);
          return;
        }
        [...tweens.keys()].forEach(finishTween);
        if (loaded) {
          loaded.root.removeFromParent();
          disposeObject(loaded.root);
        }
        loaded = next;
        scene.add(next.root);
        ride = RIDE_OFFSET[shown.rideHeight];
        applyParts(next, shown, null);
        if (!instant && !options.isReducedMotion) {
          animate('arrive', 1100, false, (t) => {
            next.root.position.x = -(1 - easeOut(t)) * 6;
            next.slots.forEach(({ current }) => {
              current.rotation.z = (1 - easeOut(t)) * 16;
            });
          });
        }
        return;
      }
      const before = shown;
      shown = config;
      // Still loading: the newest choice is applied when the body arrives
      if (loaded.root.parent) applyParts(loaded, config, before);
    },
    setView: (name) => {
      view = VIEWS[name];
      // Shortest way around, also after the person has turned the car
      const turns = Math.round((eye.yaw - view.yaw) / (Math.PI * 2));
      wantedYaw = view.yaw + turns * Math.PI * 2;
      wantedPitch = view.pitch;
    },
    dispose: () => {
      isDisposed = true;
      window.cancelAnimationFrame(frameId);
      observer.disconnect();
      if (loaded) disposeObject(loaded.root);
      disposeObject(floor);
      particles.dispose();
      wheelShapes.forEach(({ rim, tire, disc }) => [rim, tire, disc].forEach((shape) => shape.dispose()));
      [rimMaterial, tireMaterial, steelMaterial, spoilerMaterial].forEach((material) => material.dispose());
      [spotTexture, shadowTexture, glowTexture, haloTexture].forEach((texture) => texture.dispose());
      environment.dispose();
      draco.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
