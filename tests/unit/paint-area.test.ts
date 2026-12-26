import sharp from 'sharp';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getPhotoWheels } from '@/data/vehicle-photo-wheels';
import {
  getPaintAreaSrc,
  getVehicleTurntableData,
  isGeneratedVehicleImage,
} from '@/data/vehicle-photos';
import { VEHICLE_MODELS } from '@/data/vehicles';
import { loadSharedCarImage } from '@/lib/car-frame-renderer';
import { repaintWithArea } from '@/lib/paint-area';
import { createPaintMapFromArea, repaintPhoto } from '@/lib/tuning-photo-paint';

const generatedIds = VEHICLE_MODELS.map(({ id }) => id).filter(isGeneratedVehicleImage);

async function readCar(id: string) {
  const src = getVehicleTurntableData(id).frames[0]!.src.split('?')[0]!;
  const [photo, area] = await Promise.all([
    sharp(`public${src}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
    sharp(`public${getPaintAreaSrc(src)}`).greyscale().raw().toBuffer({ resolveWithObject: true }),
  ]);
  const { width, height } = photo.info;
  expect([area.info.width, area.info.height]).toEqual([width, height]);
  return {
    pixels: new Uint8ClampedArray(photo.data),
    area: new Uint8ClampedArray(area.data),
    width,
  };
}

describe('paint areas of generated images', () => {
  it('leaves the wheels of every car out and covers a plausible share of it', async () => {
    expect(generatedIds.length).toBeGreaterThanOrEqual(38);
    await Promise.all(
      generatedIds.map(async (id) => {
        const { pixels, area, width } = await readCar(id);
        for (const { x, y } of getPhotoWheels(id, 0)) {
          expect(area[Math.round(y * width) * width + Math.round(x * width)], id).toBe(0);
        }
        let [car, painted] = [0, 0];
        for (let i = 0; i < area.length; i += 7) {
          if (pixels[i * 4 + 3]! > 200) car += 1;
          if (area[i]! > 127) painted += 1;
        }
        expect(painted / car, id).toBeGreaterThan(0.33);
        expect(painted / car, id).toBeLessThan(0.65);
      }),
    );
  });

  it.each(['renault-sm3', 'bmw-xm'])('recolors the body of %s and nothing else', async (id) => {
    const { pixels, area } = await readCar(id);
    const result = new Uint8ClampedArray(pixels);
    repaintPhoto(result, createPaintMapFromArea(pixels, area), '#8f1f2b', false);
    let [body, red, spilled] = [0, 0, 0];
    for (let i = 0; i < area.length; i += 1) {
      const [r, g, b] = [result[i * 4]!, result[i * 4 + 1]!, result[i * 4 + 2]!];
      if (area[i] === 255) {
        body += 1;
        if (r > g * 1.2 && r > b * 1.2) red += 1;
      } else if (area[i] === 0) {
        const isSame = r === pixels[i * 4] && g === pixels[i * 4 + 1] && b === pixels[i * 4 + 2];
        if (!isSame) spilled += 1;
      }
    }
    expect(red / body).toBeGreaterThan(0.95);
    expect(spilled).toBe(0);
  });

  it('exists only for generated images', () => {
    expect(getPaintAreaSrc('/cars/renault-sm3/studio.png')).toBe('/cars/renault-sm3/paint-area.png');
    expect(getPaintAreaSrc('/cars/renault-sm3/studio.png?v=2')).toBe(
      '/cars/renault-sm3/paint-area.png?v=2',
    );
    expect(getPaintAreaSrc('/cars/hyundai-ioniq-5/studio.png')).toBeNull();
    expect(getPaintAreaSrc('/cars/renault-sm3/paint-area.png')).toBeNull();
    expect(getPaintAreaSrc('blob:http://localhost/1')).toBeNull();
  });
});

describe('loading a photo with its paint area', () => {
  const SIZE = 48;
  /** A silver car, painted in the left half; the right half is a plate just as bright */
  const stubImages = (missing: string[]) => {
    const requested: string[] = [];
    class FakeImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      naturalWidth = 1280;
      complete = true;
      pixels = new Uint8ClampedArray();
      set src(value: string) {
        requested.push(value);
        this.pixels = Uint8ClampedArray.from({ length: SIZE * SIZE * 4 }, (_, i) => {
          if (i % 4 === 3) return 255;
          if (!value.endsWith('paint-area.png')) return 180;
          return Math.floor(i / 4) % SIZE < SIZE / 2 ? 255 : 0;
        });
        queueMicrotask(() => (missing.includes(value) ? this.onerror : this.onload)?.());
      }
    }
    vi.stubGlobal('window', { Image: FakeImage });
    vi.stubGlobal('document', {
      createElement: () => {
        const canvas = { width: 0, height: 0, data: new Uint8ClampedArray(), getContext: () => ctx };
        const ctx = {
          canvas,
          drawImage: (image: FakeImage) => (canvas.data = new Uint8ClampedArray(image.pixels)),
          getImageData: (_x: number, _y: number, width: number, height: number) => ({
            data: new Uint8ClampedArray(canvas.data),
            width,
            height,
          }),
          putImageData: (image: ImageData) => (canvas.data = new Uint8ClampedArray(image.data)),
        };
        return canvas;
      },
    });
    return requested;
  };
  const repaint = (photo: HTMLImageElement, hex: string) =>
    repaintWithArea(photo, { hex, isMatte: false, width: SIZE, height: SIZE });
  afterEach(() => vi.unstubAllGlobals());

  it('fetches both once and paints only the area', async () => {
    const requested = stubImages([]);
    const src = '/cars/renault-sm7/studio.png';
    const [photo, again] = await Promise.all([loadSharedCarImage(src), loadSharedCarImage(src)]);
    expect(photo).toBe(again);
    expect(requested).toEqual([src, '/cars/renault-sm7/paint-area.png']);

    const blue = repaint(photo, '#123a7a');
    expect(blue).toMatchObject({ width: SIZE, height: SIZE });
    const { data } = blue!.getContext('2d')!.getImageData(0, 0, SIZE, SIZE);
    expect(data[2]!).toBeGreaterThan(data[0]! * 2);
    expect([...data.slice(-4)]).toEqual([180, 180, 180, 255]);
    // Dirt redraws the same paint, another color starts over
    expect(repaint(photo, '#123a7a')).toBe(blue);
    expect(repaint(photo, '#8f1f2b')).not.toBe(blue);
  });

  it('leaves the car to the paint detection when the area is missing', async () => {
    stubImages(['/cars/renault-qm5/paint-area.png']);
    const photo = await loadSharedCarImage('/cars/renault-qm5/studio.png');
    expect(photo.naturalWidth).toBe(1280);
    expect(repaint(photo, '#123a7a')).toBeNull();
  });

  it('reports a missing photo and tries again next time', async () => {
    const src = '/cars/renault-qm3/studio.png';
    stubImages([src]);
    await expect(loadSharedCarImage(src)).rejects.toThrow(src);
    stubImages([]);
    await expect(loadSharedCarImage(src)).resolves.toBeDefined();
  });
});
