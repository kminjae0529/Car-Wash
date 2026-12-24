import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getPhotoMeshCamera } from '@/data/vehicle-photo-meshes';
import {
  approximateCarSurface,
  parsePhotoMesh,
  rasterizeCarMesh,
  type CarSurface,
} from '@/lib/car-surface';
import { paintCarDirt } from '@/lib/dirt-painter';
import { CAR_PART_IDS, type PartDirtLevels } from '@/types/wash';

const WIDTH = 470;
const HEIGHT = 258;

function loadSantafe() {
  const camera = getPhotoMeshCamera('hyundai-santafe-mx5');
  if (!camera) throw new Error('missing camera');
  const file = readFileSync('public/models/photo3d/hyundai-santafe-mx5.glb');
  return parsePhotoMesh(new Uint8Array(file).buffer, camera);
}
const mesh = loadSantafe();

function levels(value: number, only?: keyof PartDirtLevels): PartDirtLevels {
  return Object.fromEntries(
    CAR_PART_IDS.map((id) => [id, !only || id === only ? value : 0]),
  ) as PartDirtLevels;
}

function paint(surface: CarSurface, dirt: PartDirtLevels, seed = 42) {
  const photo = new Uint8ClampedArray(WIDTH * HEIGHT * 4).fill(200);
  const out = new Uint8ClampedArray(photo.length);
  paintCarDirt(out, photo, surface, dirt, seed);
  return out;
}

/** Mean dirt opacity over the pixels accepted by `where` */
function opacity(
  out: Uint8ClampedArray,
  surface: CarSurface,
  where: (x: number, y: number, z: number) => boolean = () => true,
): number {
  let sum = 0;
  let count = 0;
  surface.mask.forEach((inside, i) => {
    const [x = 0, y = 0, z = 0] = surface.position.subarray(i * 3, i * 3 + 3);
    if (!inside || !where(x, y, z)) return;
    sum += out[i * 4 + 3] ?? 0;
    count += 1;
  });
  return sum / Math.max(1, count);
}

describe('car surface and dirt', () => {
  const left = rasterizeCarMesh(mesh, 270, WIDTH, HEIGHT);

  it('좌측면(270°) 사진의 픽셀은 차체 왼쪽 면에 대응하고 배경은 비어 있다', () => {
    const center = 130 * WIDTH + 235;
    expect(left.mask[center]).toBe(1);
    expect(left.position[center * 3]).toBeGreaterThan(0.5);
    expect(left.mask[0]).toBe(0);
    expect(mesh.dims.frontWheelZ).toBeGreaterThan(1);
    expect(mesh.dims.rearWheelZ).toBeLessThan(-1);
  });

  it('오염도 0은 아무것도 그리지 않고, 단계가 오를수록 짙어진다', () => {
    const steps = [0, 25, 50, 75, 100].map((v) =>
      opacity(paint(left, levels(v)), left),
    );
    expect(steps[0]).toBe(0);
    for (let i = 1; i < steps.length; i += 1) {
      expect(steps[i]!).toBeGreaterThan(steps[i - 1]! + 5);
    }
  });

  it('선택한 부위만 더러워진다', () => {
    const { frontWheelZ, wheelRadius } = mesh.dims;
    const onRim = (_: number, y: number, z: number) =>
      Math.hypot(y - wheelRadius, z - frontWheelZ) < wheelRadius * 0.5;
    const onDoor = (_: number, y: number, z: number) =>
      y > 0.6 && y < 0.95 && Math.abs(z) < 0.6;
    const wheelOnly = paint(left, levels(100, 'wheel'));
    expect(opacity(wheelOnly, left, onRim)).toBeGreaterThan(80);
    expect(opacity(wheelOnly, left, onDoor)).toBe(0);
    const doorOnly = paint(left, levels(100, 'door'));
    expect(opacity(doorOnly, left, onDoor)).toBeGreaterThan(60);
    expect(opacity(doorOnly, left, onRim)).toBe(0);
  });

  it('진흙은 도어 위쪽보다 아래쪽에 짙게 쌓인다', () => {
    const out = paint(left, levels(100));
    const band = (from: number, to: number) =>
      opacity(out, left, (_, y, z) => y > from && y < to && Math.abs(z) < 0.8);
    expect(band(0.35, 0.55)).toBeGreaterThan(band(0.8, 1.0) + 30);
  });

  it('회전해도 같은 얼룩이 차체의 같은 자리에 남는다', () => {
    const turned = rasterizeCarMesh(mesh, 288, WIDTH, HEIGHT);
    const collect = (surface: CarSurface) => {
      const out = paint(surface, levels(80));
      const cells = new Map<string, number>();
      surface.mask.forEach((inside, i) => {
        const [x = 0, y = 0, z = 0] = surface.position.subarray(i * 3, i * 3 + 3);
        if (!inside || x < 0.7 || y < 0.5 || y > 0.95 || Math.abs(z) > 0.9) return;
        cells.set(`${Math.round(y * 50)}/${Math.round(z * 50)}`, out[i * 4 + 3] ?? 0);
      });
      return cells;
    };
    const a = collect(left);
    const b = collect(turned);
    const pairs = [...a].flatMap(([key, value]) => {
      const other = b.get(key);
      return other === undefined ? [] : [[value, other] as const];
    });
    expect(pairs.length).toBeGreaterThan(300);
    const mean = (index: 0 | 1) =>
      pairs.reduce((sum, pair) => sum + pair[index], 0) / pairs.length;
    const [ma, mb] = [mean(0), mean(1)];
    let cov = 0;
    let va = 0;
    let vb = 0;
    for (const [p, q] of pairs) {
      cov += (p - ma) * (q - mb);
      va += (p - ma) ** 2;
      vb += (q - mb) ** 2;
    }
    expect(cov / Math.sqrt(va * vb)).toBeGreaterThan(0.6);
  });

  it('메시가 없는 차종은 실루엣 상자로 근사한다', () => {
    const surface = approximateCarSurface(
      { minX: 0.1, maxX: 0.9, minY: 0.2, maxY: 0.8 },
      320,
      WIDTH,
      HEIGHT,
    );
    expect(surface.mask[0]).toBe(0);
    expect(opacity(paint(surface, levels(75)), surface)).toBeGreaterThan(40);
  });
});
