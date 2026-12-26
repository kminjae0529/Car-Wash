import { readFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { afterEach, describe, expect, it, vi } from 'vitest';
import manifest from '@/data/vehicle-photo-plates.json';
import { restorePlates } from '@/lib/car-frame-renderer';
import { PhotoPlateSchema, type PhotoPlate } from '@/types/wash';

/** How much the brightness jumps from one pixel to the next along the plate: letters make it jump */
async function readDetail(file: string, [[ax, ay], [bx, by], [cx, cy], [dx, dy]]: PhotoPlate) {
  const { data, info } = await sharp(file).greyscale().raw().toBuffer({ resolveWithObject: true });
  const steps = Math.round(Math.hypot(bx - ax, by - ay));
  let [total, count] = [0, 0];
  for (const down of [0.3, 0.4, 0.5, 0.6, 0.7]) {
    let previous: number | null = null;
    for (let step = 1; step < steps; step += 1) {
      const right = step / steps;
      const mix = (a: number, b: number, c: number, d: number) =>
        Math.round((a + (b - a) * right) * (1 - down) + (d + (c - d) * right) * down);
      const pixel = mix(ay, by, cy, dy) * info.width + mix(ax, bx, cx, dx);
      const value = data[pixel * info.channels]!;
      if (previous !== null) {
        total += Math.abs(value - previous);
        count += 1;
      }
      previous = value;
    }
  }
  return total / count;
}

afterEach(() => vi.unstubAllGlobals());

describe('license plates', () => {
  it('cannot be read on any car photo that had one', async () => {
    const files = Object.entries(manifest);
    expect(files.length).toBeGreaterThanOrEqual(80);
    await Promise.all(
      files.map(async ([file, areas]) => {
        for (const corners of areas) {
          const plate = PhotoPlateSchema.parse(corners);
          expect(await readDetail(path.join('public/cars', file), plate), file).toBeLessThan(3);
        }
      }),
    );
  });

  it('keep the colors of the photo when the car is painted', () => {
    vi.stubGlobal('Path2D', class { constructor(readonly outline: string) {} });
    const ctx = { save: vi.fn(), scale: vi.fn(), clip: vi.fn(), drawImage: vi.fn(), restore: vi.fn() };
    const canvas = { width: 500, height: 300, getContext: () => ctx } as unknown as HTMLCanvasElement;
    const show = (src: string) => {
      const photo = { src, naturalWidth: 1000, naturalHeight: 600 } as HTMLImageElement;
      restorePlates(canvas, photo);
      return photo;
    };
    show('http://localhost/cars/hyundai-ioniq-5/studio.png?v=2');
    show('blob:http://localhost/1');
    // Its body mirrors the plate of another car
    expect(manifest).toHaveProperty(['genesis-bh/studio.png']);
    show('http://localhost/cars/genesis-bh/studio.png?v=2');
    expect(ctx.drawImage).not.toHaveBeenCalled();

    const photo = show('http://localhost/cars/porsche-cayenne/studio_framed.png?v=2');
    expect(ctx.scale).toHaveBeenCalledExactlyOnceWith(0.5, 0.5);
    expect(ctx.clip.mock.calls[0]![0].outline).toMatch(/^(M[\d.,L]+Z){2}$/);
    expect(ctx.drawImage).toHaveBeenCalledExactlyOnceWith(photo, 0, 0);
    expect(ctx.restore).toHaveBeenCalledOnce();
  });

  it.each(['hyundai-suv', 'rv-car', 'sedan-car'])('have no letters on the 3D body %s', (name) => {
    const file = readFileSync(`public/models/${name}.glb`);
    const model = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString()) as {
      materials: { name: string }[];
      accessors: { max: number[] }[];
      meshes: { name: string; primitives: { material: number; attributes: { POSITION: number } }[] }[];
    };
    const parts = model.meshes
      .filter((mesh) => mesh.name.startsWith('NumberPlate'))
      .flatMap((mesh) => mesh.primitives)
      .map(({ material, attributes }) => ({
        name: model.materials[material]!.name,
        // How far it stands out of the plate, in meters
        height: model.accessors[attributes.POSITION]!.max[0]!,
      }));
    const sheets = parts.filter(({ name }) => name.endsWith('Retroreflective_White'));
    expect(sheets).toHaveLength(4);
    expect(Math.max(...sheets.map(({ height }) => height))).toBeLessThan(1e-6);
    expect(parts.some(({ name }) => name.endsWith('Retroreflective_Black'))).toBe(false);
  });
});
