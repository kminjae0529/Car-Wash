import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getPhotoMeshCamera } from '@/data/vehicle-photo-meshes';
import {
  isPartMarkerVisible,
  projectPartMarkerToPhoto,
} from '@/lib/car-part-markers';
import { parsePhotoMesh, rasterizeCarMesh } from '@/lib/car-surface';
import type { CarPartId } from '@/types/wash';

const PARTS: readonly CarPartId[] = [
  'hood', 'bumper', 'wheel', 'tire', 'door', 'glass', 'roof',
];
const BOUNDS = { minX: 0.1, maxX: 0.9, minY: 0.2, maxY: 0.8 };

function loadMesh(id: string) {
  const camera = getPhotoMeshCamera(id);
  if (!camera) throw new Error(`No camera for ${id}`);
  const file = readFileSync(`public/models/photo3d/${id}.glb`);
  return parsePhotoMesh(new Uint8Array(file).buffer, camera);
}

describe('car-part-markers', () => {
  it('3D 메시가 있는 차종은 보이는 마커가 모두 차체 위에 놓인다', () => {
    for (const id of ['hyundai-santafe-mx5', 'hyundai-grandeur-gn7']) {
      const mesh = loadMesh(id);
      for (const degree of [0, 36, 90, 144, 216, 270, 324]) {
        const surface = rasterizeCarMesh(mesh, degree, 320, 160);
        for (const part of PARTS) {
          if (!isPartMarkerVisible(part, degree)) continue;
          const { x, y } = projectPartMarkerToPhoto(part, degree, BOUNDS, mesh);
          const cx = Math.floor(x * 320);
          const cy = Math.floor(y * 160);
          let onCar = false;
          for (let dy = -3; dy <= 3; dy += 1)
            for (let dx = -3; dx <= 3; dx += 1)
              onCar ||= surface.mask[(cy + dy) * 320 + cx + dx] === 1;
          expect(onCar, `${id} ${part} ${degree}°`).toBe(true);
        }
      }
    }
  });

  it('메시가 없는 사진에서는 차체 윤곽 안에서 부위 순서가 맞게 놓인다', () => {
    const at = (part: CarPartId) =>
      projectPartMarkerToPhoto(part, 320, BOUNDS, null);
    for (const part of PARTS) {
      expect(at(part).x).toBeGreaterThan(BOUNDS.minX);
      expect(at(part).x).toBeLessThan(BOUNDS.maxX);
      expect(at(part).y).toBeGreaterThan(BOUNDS.minY);
      expect(at(part).y).toBeLessThan(BOUNDS.maxY);
    }
    expect(at('roof').y).toBeLessThan(at('hood').y);
    expect(at('hood').y).toBeLessThan(at('wheel').y);
    expect(at('bumper').x).toBeLessThan(at('door').x);
    expect(at('wheel').y).toBeLessThan(at('tire').y);
  });

  it('반대편에 있는 부위는 숨긴다', () => {
    expect(isPartMarkerVisible('hood', 180)).toBe(false);
    expect(isPartMarkerVisible('bumper', 180)).toBe(false);
    expect(isPartMarkerVisible('door', 0)).toBe(false);
    expect(isPartMarkerVisible('door', 90)).toBe(true);
  });
});
