/**
 * Works out which spot of the car body every photo pixel shows. Vehicles with a
 * reconstructed mesh get exact positions; the rest use a box approximation.
 *
 * Car space is in meters: x = driver's (left) side, y = up from the ground, z = nose.
 */
import { getPhotoMeshCamera, getPhotoMeshUrl } from '@/data/vehicle-photo-meshes';
import { createPhotoProjection } from '@/lib/photo-car-projection';
import type { PhotoMeshCamera } from '@/types/wash';

export interface CarDimensions {
  halfWidth: number;
  height: number;
  halfLength: number;
  frontWheelZ: number;
  rearWheelZ: number;
  wheelRadius: number;
}

export interface CarSurface {
  width: number;
  height: number;
  /** 1 where the pixel belongs to the car body (0 for background and floor shadow) */
  mask: Uint8Array;
  /** xyz per pixel */
  position: Float32Array;
  /** Unnormalized xyz per pixel */
  normal: Float32Array;
  dims: CarDimensions;
}

export interface CarMesh {
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
  /** Added to a stored vertex to get car space */
  offset: readonly [number, number, number];
  camera: PhotoMeshCamera;
  dims: CarDimensions;
}

const GLB_JSON_CHUNK = 0x4e4f534a;

interface GlbJson {
  accessors: Array<{
    bufferView: number;
    byteOffset?: number;
    count: number;
    componentType: number;
  }>;
  bufferViews: Array<{ byteOffset?: number }>;
  meshes: Array<{
    primitives: Array<{ attributes: { POSITION: number }; indices: number }>;
  }>;
}

/** Minimal reader for the single-mesh files written by scripts/build-photo-meshes.py */
export function parsePhotoMesh(
  buffer: ArrayBuffer,
  camera: PhotoMeshCamera,
): CarMesh {
  const view = new DataView(buffer);
  const jsonLength = view.getUint32(12, true);
  if (view.getUint32(16, true) !== GLB_JSON_CHUNK) throw new Error('Invalid GLB');
  const json = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength)),
  ) as GlbJson;
  const binStart = 20 + jsonLength + 8;
  const primitive = json.meshes[0]?.primitives[0];
  if (!primitive) throw new Error('GLB has no mesh');
  const locate = (index: number) => {
    const accessor = json.accessors[index];
    const bufferView = accessor && json.bufferViews[accessor.bufferView];
    if (!accessor || !bufferView) throw new Error('Invalid GLB accessor');
    return {
      start:
        binStart + (bufferView.byteOffset ?? 0) + (accessor.byteOffset ?? 0),
      count: accessor.count,
      componentType: accessor.componentType,
    };
  };

  const pos = locate(primitive.attributes.POSITION);
  const idx = locate(primitive.indices);
  const positions = new Float32Array(
    buffer.slice(pos.start, pos.start + pos.count * 12),
  );
  const indices =
    idx.componentType === 5123
      ? Uint32Array.from(
          new Uint16Array(buffer.slice(idx.start, idx.start + idx.count * 2)),
        )
      : new Uint32Array(buffer.slice(idx.start, idx.start + idx.count * 4));

  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 1) {
    const axis = i % 3;
    const value = positions[i]!;
    if (value < min[axis]!) min[axis] = value;
    if (value > max[axis]!) max[axis] = value;
  }
  const centerX = (min[0]! + max[0]!) / 2;
  const centerZ = (min[2]! + max[2]!) / 2;

  const normals = new Float32Array(positions.length);
  for (let t = 0; t < indices.length; t += 3) {
    const a = indices[t]! * 3;
    const b = indices[t + 1]! * 3;
    const c = indices[t + 2]! * 3;
    const e1x = positions[b]! - positions[a]!;
    const e1y = positions[b + 1]! - positions[a + 1]!;
    const e1z = positions[b + 2]! - positions[a + 2]!;
    const e2x = positions[c]! - positions[a]!;
    const e2y = positions[c + 1]! - positions[a + 1]!;
    const e2z = positions[c + 2]! - positions[a + 2]!;
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;
    for (const v of [a, b, c]) {
      normals[v] = normals[v]! + nx;
      normals[v + 1] = normals[v + 1]! + ny;
      normals[v + 2] = normals[v + 2]! + nz;
    }
  }
  for (let i = 0; i < normals.length; i += 3) {
    const length =
      Math.hypot(normals[i]!, normals[i + 1]!, normals[i + 2]!) || 1;
    normals[i] = normals[i]! / length;
    normals[i + 1] = normals[i + 1]! / length;
    normals[i + 2] = normals[i + 2]! / length;
  }

  return {
    positions,
    normals,
    indices,
    offset: [-centerX, -min[1]!, -centerZ],
    camera,
    dims: {
      halfWidth: (max[0]! - min[0]!) / 2,
      height: max[1]! - min[1]!,
      halfLength: (max[2]! - min[2]!) / 2,
      frontWheelZ: camera.wheels.frontZ - centerZ,
      rearWheelZ: camera.wheels.rearZ - centerZ,
      wheelRadius: camera.wheels.radius,
    },
  };
}

const meshCache = new Map<string, Promise<CarMesh | null>>();

/** Resolves to null when the vehicle has no mesh or it cannot be loaded */
export function loadCarMesh(vehicleId: string): Promise<CarMesh | null> {
  const cached = meshCache.get(vehicleId);
  if (cached) return cached;
  const camera = getPhotoMeshCamera(vehicleId);
  if (!camera) return Promise.resolve(null);
  const request = fetch(getPhotoMeshUrl(vehicleId))
    .then((response) => {
      if (!response.ok) throw new Error(`Mesh ${response.status}`);
      return response.arrayBuffer();
    })
    .then((buffer) => parsePhotoMesh(buffer, camera))
    .catch(() => {
      meshCache.delete(vehicleId);
      return null;
    });
  meshCache.set(vehicleId, request);
  return request;
}

function createSurface(
  width: number,
  height: number,
  dims: CarDimensions,
): CarSurface {
  const size = width * height;
  return {
    width,
    height,
    mask: new Uint8Array(size),
    position: new Float32Array(size * 3),
    normal: new Float32Array(size * 3),
    dims,
  };
}

/** Draws the mesh from the photo's own camera, storing positions instead of colors */
export function rasterizeCarMesh(
  mesh: CarMesh,
  degree: number,
  width: number,
  height: number,
): CarSurface {
  const surface = createSurface(width, height, mesh.dims);
  const { mask, position, normal } = surface;
  const { positions, normals, indices, offset } = mesh;
  const m = createPhotoProjection(mesh.camera, degree).matrix;
  const count = positions.length / 3;
  const screen = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const x = positions[i * 3]!;
    const y = positions[i * 3 + 1]!;
    const z = positions[i * 3 + 2]!;
    const w = m[12]! * x + m[13]! * y + m[14]! * z + m[15]!;
    screen[i * 3] = ((m[0]! * x + m[1]! * y + m[2]! * z + m[3]!) / w) * width;
    screen[i * 3 + 1] =
      (1 - (m[4]! * x + m[5]! * y + m[6]! * z + m[7]!) / w) * height;
    screen[i * 3 + 2] = w;
  }

  const depth = new Float32Array(width * height).fill(Infinity);
  for (let t = 0; t < indices.length; t += 3) {
    const a = indices[t]! * 3;
    const b = indices[t + 1]! * 3;
    const c = indices[t + 2]! * 3;
    const ax = screen[a]!;
    const ay = screen[a + 1]!;
    const bx = screen[b]!;
    const by = screen[b + 1]!;
    const cx = screen[c]!;
    const cy = screen[c + 1]!;
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (area === 0) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5));
    const x1 = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5));
    const y1 = Math.min(height - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
    for (let py = y0; py <= y1; py += 1) {
      for (let px = x0; px <= x1; px += 1) {
        const sx = px + 0.5;
        const sy = py + 0.5;
        const wa = ((bx - sx) * (cy - sy) - (by - sy) * (cx - sx)) / area;
        const wb = ((cx - sx) * (ay - sy) - (cy - sy) * (ax - sx)) / area;
        const wc = 1 - wa - wb;
        if (wa < 0 || wb < 0 || wc < 0) continue;
        const d =
          wa * screen[a + 2]! + wb * screen[b + 2]! + wc * screen[c + 2]!;
        const i = py * width + px;
        if (d >= depth[i]!) continue;
        depth[i] = d;
        mask[i] = 1;
        for (let axis = 0; axis < 3; axis += 1) {
          position[i * 3 + axis] =
            wa * positions[a + axis]! +
            wb * positions[b + axis]! +
            wc * positions[c + axis]! +
            offset[axis]!;
          normal[i * 3 + axis] =
            wa * normals[a + axis]! +
            wb * normals[b + axis]! +
            wc * normals[c + axis]!;
        }
      }
    }
  }
  return surface;
}

const BOX_DIMS: CarDimensions = {
  halfWidth: 1.0,
  height: 1.6,
  halfLength: 2.35,
  frontWheelZ: 1.42,
  rearWheelZ: -1.42,
  wheelRadius: 0.35,
};

const ramp = (from: number, to: number, value: number): number =>
  Math.max(0, Math.min(1, (value - from) / (to - from)));

/** Box approximation fitted to the silhouette, for vehicles without a mesh */
export function approximateCarSurface(
  bounds: { minX: number; maxX: number; minY: number; maxY: number },
  degree: number,
  width: number,
  height: number,
): CarSurface {
  const surface = createSurface(width, height, BOX_DIMS);
  const { mask, position, normal } = surface;
  const { halfWidth, halfLength } = BOX_DIMS;
  const rad = (degree * Math.PI) / 180;
  const sin = Math.sin(rad);
  const cos = Math.cos(rad);
  const side = sin >= 0 ? -1 : 1;
  const end = cos >= 0 ? 1 : -1;
  const reach = halfWidth * Math.abs(cos) + halfLength * Math.abs(sin);
  const x0 = Math.max(0, Math.floor(bounds.minX * width));
  const x1 = Math.min(width, Math.ceil(bounds.maxX * width));
  const y0 = Math.max(0, Math.floor(bounds.minY * height));
  const y1 = Math.min(height, Math.ceil(bounds.maxY * height));

  for (let px = x0; px < x1; px += 1) {
    const screenX = (((px + 0.5 - x0) / Math.max(1, x1 - x0)) * 2 - 1) * reach;
    const sideZ =
      Math.abs(sin) > 0.05 ? (screenX - side * halfWidth * cos) / sin : Infinity;
    const onSide = Math.abs(sideZ) <= halfLength;
    const x = onSide
      ? side * halfWidth
      : Math.max(
          -halfWidth,
          Math.min(halfWidth, (screenX - end * halfLength * sin) / cos || 0),
        );
    const z = onSide ? sideZ : end * halfLength;
    for (let py = y0; py < y1; py += 1) {
      const y = (1 - (py + 0.5 - y0) / Math.max(1, y1 - y0)) * BOX_DIMS.height;
      const i = py * width + px;
      const top = y / BOX_DIMS.height;
      const roof = ramp(0.84, 0.94, top);
      const hood =
        ramp(0.7, 1.5, z) * ramp(0.46, 0.56, top) * (1 - ramp(0.6, 0.7, top));
      mask[i] = 1;
      position[i * 3] = x;
      position[i * 3 + 1] = y;
      position[i * 3 + 2] = z;
      normal[i * 3] = onSide ? side : 0;
      normal[i * 3 + 1] = 0.1 + 1.6 * Math.max(roof, hood);
      normal[i * 3 + 2] = onSide ? 0 : end;
    }
  }
  return surface;
}
