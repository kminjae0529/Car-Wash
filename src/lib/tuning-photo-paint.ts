/**
 * Repaints a car photo by separating what paint does to light: the color coat scatters it
 * (`shade`), the clear coat mirrors it (`gloss`). Only the color coat changes, so highlights
 * and reflections stay those of the photo.
 */

import type { PhotoWheel } from '@/types/wash';

type Rgb = readonly [r: number, g: number, b: number];

const LINEAR = Float32Array.from({ length: 256 }, (_, value) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
const SRGB_STEPS = 4095;
const SRGB = Uint8ClampedArray.from({ length: SRGB_STEPS + 1 }, (_, value) => {
  const c = value / SRGB_STEPS;
  return Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055) * 255);
});
const toSrgb = (value: number) =>
  SRGB[Math.round(Math.min(1, Math.max(0, value)) * SRGB_STEPS)] ?? 0;

const hexToLinear = (hex: string): Rgb => {
  const channel = (start: number) => LINEAR[Number.parseInt(hex.slice(start, start + 2), 16)] ?? 0;
  return [channel(1), channel(3), channel(5)];
};
const luminance = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Paint for the existing engine that differs in hue from every factory color */
export const PROBE_HEX = '#d400ff';

export interface PaintMap {
  /** 0..255 per pixel: how surely this is painted body */
  mask: Uint8ClampedArray;
  /** Linear color of the fully lit paint in the photo */
  native: Rgb;
  isChromatic: boolean;
}

function blur(source: Uint8ClampedArray, width: number, height: number, radius: number) {
  const run = (from: Uint8ClampedArray, length: number, lines: number, step: number, next: number) => {
    const to = new Uint8ClampedArray(from.length);
    const size = radius * 2 + 1;
    for (let line = 0; line < lines; line += 1) {
      const start = line * next;
      let sum = 0;
      for (let i = -radius; i <= radius; i += 1) {
        sum += from[start + Math.min(length - 1, Math.max(0, i)) * step] ?? 0;
      }
      for (let i = 0; i < length; i += 1) {
        to[start + i * step] = sum / size;
        sum += from[start + Math.min(length - 1, i + radius + 1) * step] ?? 0;
        sum -= from[start + Math.max(0, i - radius) * step] ?? 0;
      }
    }
    return to;
  };
  return run(run(source, width, height, 1, width), height, width, width, 1);
}

/** Direction of the color away from gray, length 1 */
const chromaOf = (r: number, g: number, b: number): Rgb => {
  const gray = (r + g + b) / 3;
  const length = Math.hypot(r - gray, g - gray, b - gray);
  return length < 1e-4 ? [0, 0, 0] : [(r - gray) / length, (g - gray) / length, (b - gray) / length];
};

const median = (values: number[], share: number) => {
  values.sort((a, b) => a - b);
  return values[Math.floor((values.length - 1) * share)] ?? 0;
};

/** Fully lit color of the coat, measured where `mask` is sure of it */
function measurePaint(photo: Uint8ClampedArray, mask: Uint8ClampedArray): Omit<PaintMap, 'mask'> {
  const lights: number[] = [];
  const saturated: { color: Rgb; light: number }[] = [];
  let samples = 0;
  for (let i = 0; i < mask.length; i += 23) {
    if ((mask[i] ?? 0) < 200) continue;
    const p = i * 4;
    const color: Rgb = [LINEAR[photo[p]!]!, LINEAR[photo[p + 1]!]!, LINEAR[photo[p + 2]!]!];
    const light = luminance(...color);
    samples += 1;
    lights.push(light);
    const top = Math.max(...color);
    if (top > 0.01 && (top - Math.min(...color)) / top > 0.55) saturated.push({ color, light });
  }
  if (saturated.length > samples * 0.4) {
    // The most saturated half shows the coat without reflections on it
    const reference = median(saturated.map(({ light }) => light), 0.72);
    const pure = saturated.filter(({ light }) => Math.abs(light / reference - 1) < 0.35);
    const pick = (channel: 0 | 1 | 2) => median(pure.map(({ color }) => color[channel]), 0.5);
    return { native: [pick(0), pick(1), pick(2)], isChromatic: true };
  }
  const reference = Math.max(0.004, median(lights, 0.72));
  return { native: [reference, reference, reference], isChromatic: false };
}

/** For photos that come with an exact paint area: nothing has to be found */
export function createPaintMapFromArea(
  photo: Uint8ClampedArray,
  area: Uint8ClampedArray,
): PaintMap {
  return { mask: area, ...measurePaint(photo, area) };
}

/**
 * Finds the painted body: `probe` is the same photo repainted in PROBE_HEX, so every pixel
 * that took on the probe's hue belongs to it.
 */
export function createPaintMap(
  photo: Uint8ClampedArray,
  probe: Uint8ClampedArray,
  width: number,
  height: number,
  wheels: readonly PhotoWheel[] = [],
): PaintMap {
  const count = width * height;
  const raw = new Uint8ClampedArray(count);
  for (let i = 0; i < count; i += 1) {
    const p = i * 4;
    if ((photo[p + 3] ?? 0) < 8) continue;
    const top = Math.max(photo[p]!, photo[p + 1]!, photo[p + 2]!, 6);
    const probeTop = Math.max(probe[p]!, probe[p + 1]!, probe[p + 2]!, 6);
    // Share of each channel, so that brightness does not matter
    const move = (channel: 0 | 1 | 2) =>
      Math.abs(photo[p + channel]! / top - probe[p + channel]! / probeTop);
    const shift = move(1) + (move(0) + move(2)) * 0.5;
    raw[i] = smooth(0.1, 0.4, shift) * 255;
  }
  // Rims and tires of a black car look like its paint
  for (const wheel of wheels) {
    const reach = wheel.radius * width * 1.16;
    const cos = Math.cos(wheel.tilt);
    const sin = Math.sin(wheel.tilt);
    const [cx, cy] = [wheel.x * width, wheel.y * width];
    for (let y = Math.max(0, Math.floor(cy - reach)); y < Math.min(height, cy + reach); y += 1) {
      for (let x = Math.max(0, Math.floor(cx - reach)); x < Math.min(width, cx + reach); x += 1) {
        const u = ((x - cx) * cos + (y - cy) * sin) / wheel.ratio;
        const v = (y - cy) * cos - (x - cx) * sin;
        if (u * u + v * v < reach * reach) raw[y * width + x] = 0;
      }
    }
  }
  const near = blur(raw, width, height, Math.max(1, Math.round(width / 640)));
  const { native, isChromatic } = measurePaint(photo, near);

  if (isChromatic) {
    // The probe misses reflections and shaded edges: near the body, the hue alone decides
    const around = blur(near, width, height, Math.max(3, Math.round(width / 40)));
    const wide = blur(raw, width, height, Math.max(2, Math.round(width / 160)));
    const hue = chromaOf(...native);
    const mask = new Uint8ClampedArray(count);
    for (let i = 0; i < count; i += 1) {
      const p = i * 4;
      const [cr, cg, cb] = chromaOf(LINEAR[photo[p]!]!, LINEAR[photo[p + 1]!]!, LINEAR[photo[p + 2]!]!);
      const likeness = cr * hue[0] + cg * hue[1] + cb * hue[2];
      const byHue = smooth(0.65, 0.9, likeness) * smooth(15, 60, around[i] ?? 0);
      mask[i] = Math.max(byHue, smooth(30, 110, wide[i] ?? 0) * smooth(-0.1, 0.5, likeness)) * 255;
    }
    return { mask, native, isChromatic };
  }
  const reference = native[0];
  if (reference > 0.3) {
    // Patches as bright as the paint and enclosed by it are paint the probe missed
    const around = blur(near, width, height, Math.max(3, Math.round(width / 45)));
    for (let i = 0; i < count; i += 1) {
      const p = i * 4;
      const top = Math.max(photo[p]!, photo[p + 1]!, photo[p + 2]!);
      const gray = 1 - (top - Math.min(photo[p]!, photo[p + 1]!, photo[p + 2]!)) / Math.max(1, top);
      const relative = (LINEAR[photo[p + 1]!] ?? 0) / reference;
      const isPaint = smooth(0.3, 0.55, relative) * smooth(0.8, 0.9, gray);
      const fill = isPaint * smooth(95, 150, around[i] ?? 0) * 255;
      if (fill > (near[i] ?? 0) && (photo[p + 3] ?? 0) > 200) near[i] = fill;
    }
  }
  return { mask: near, native, isChromatic };
}

export function repaintPhoto(
  pixels: Uint8ClampedArray,
  { mask, native, isChromatic }: PaintMap,
  /** null keeps the color of the photo */
  targetHex: string | null,
  isMatte: boolean,
): void {
  const target = targetHex ? hexToLinear(targetHex) : native;
  const reference = luminance(...native);
  // Dark paint shows almost nothing but reflections, bright paint almost none
  const scatter = smooth(0.015, 0.3, reference);
  // Silver flakes darken toward the edges, the white coat that replaces them hardly does
  const flatten = 0.55 * scatter * smooth(0.05, 0.45, luminance(...target) - reference);
  const glossShare = isMatte ? 0.3 : 1;
  const aa = native[0] ** 2 + native[1] ** 2 + native[2] ** 2;
  const aw = native[0] + native[1] + native[2];
  const determinant = aa * 3 - aw * aw;

  for (let i = 0; i < mask.length; i += 1) {
    let amount = (mask[i] ?? 0) / 255;
    if (amount < 0.01) continue;
    const p = i * 4;
    const r = LINEAR[pixels[p]!]!;
    const g = LINEAR[pixels[p + 1]!]!;
    const b = LINEAR[pixels[p + 2]!]!;
    let shade: number;
    let gloss: number;
    if (isChromatic) {
      // Least squares: pixel = shade * native + gloss * white
      const pa = r * native[0] + g * native[1] + b * native[2];
      const pw = r + g + b;
      shade = Math.max(0, (pa * 3 - pw * aw) / determinant);
      gloss = (pw - shade * aw) / 3;
      if (gloss < 0) {
        gloss = 0;
        shade = pa / aa;
      }
    } else {
      const light = luminance(r, g, b);
      const relative = light / reference;
      // Glass and black trim of a bright car never get as bright as shaded paint
      amount *= 1 - scatter * (1 - smooth(0.04, 0.16, relative));
      const lit = Math.min(relative, 1 + (relative - 1) * 0.25);
      const flat = 0.3 + 0.7 * Math.sqrt(Math.min(1.2, relative));
      shade = flat + (lit - flat) * scatter;
      const mirrored = Math.max(0, light - reference * (0.35 + 0.65 * scatter));
      // Studio light that a white car swallows shows up on a darker coat
      const sheen = smooth(0.8, 1.25, relative) * 0.085 * scatter;
      gloss = mirrored * (1 - scatter * 0.4) + sheen;
    }
    // Matte coats have softer shading, but gaps and tires stay dark
    if (isMatte) shade += (1 - shade) * 0.2 * smooth(0.05, 0.4, shade);
    if (shade < 1) shade += (1 - shade) * flatten * smooth(0.05, 0.4, shade);
    gloss *= glossShare;
    const mix = (from: number, coat: number) =>
      toSrgb(from + (shade * coat + gloss - from) * amount);
    pixels[p] = mix(r, target[0]);
    pixels[p + 1] = mix(g, target[1]);
    pixels[p + 2] = mix(b, target[2]);
  }
}
