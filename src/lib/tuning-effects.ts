import * as THREE from 'three';

/** Sparks and paint mist shared by the 3D stage and the photo stage */

export function createGlowTexture(
  stops: readonly (readonly [number, string])[],
): THREE.CanvasTexture {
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
export function createParticles(size = 0.11) {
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
    size,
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

/**
 * Photo studio with large softboxes. Long bright edges against a dark room are what make
 * polished metal and clear coat look real.
 */
export function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const room = new THREE.Scene();
  const box = new THREE.BoxGeometry();
  const materials: THREE.Material[] = [];
  const add = (
    hex: string,
    strength: number,
    size: readonly [number, number, number],
    at: readonly [number, number, number],
    side: THREE.Side = THREE.FrontSide,
  ) => {
    const material = new THREE.MeshBasicMaterial({ side });
    material.color.set(hex).multiplyScalar(strength);
    materials.push(material);
    const mesh = new THREE.Mesh(box, material);
    mesh.scale.set(...size);
    mesh.position.set(...at);
    room.add(mesh);
  };
  add('#ffffff', 0.3, [24, 10, 24], [0, 4.4, 0], THREE.BackSide);
  add('#3a3d42', 0.35, [23, 0.1, 23], [0, -0.5, 0]);
  // Ceiling light over the length of the car, plus a strip at each side
  add('#ffffff', 9, [9, 0.1, 2.6], [0, 8.4, 0]);
  add('#f3f7ff', 6, [13, 0.1, 0.7], [0, 7.4, 5.2]);
  add('#f3f7ff', 6, [13, 0.1, 0.7], [0, 7.4, -5.2]);
  // Tall softboxes around the car
  add('#fff6ea', 5, [0.1, 5, 3], [11, 3.4, 5.5]);
  add('#eef4ff', 4, [0.1, 5, 3], [-11, 3.4, -5.5]);
  add('#ffffff', 3.2, [6, 2.2, 0.1], [2, 3.6, 11.4]);
  add('#ffffff', 3.2, [6, 2.2, 0.1], [-2, 3.6, -11.4]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(room, 0.012);
  pmrem.dispose();
  box.dispose();
  materials.forEach((material) => material.dispose());
  return target;
}
