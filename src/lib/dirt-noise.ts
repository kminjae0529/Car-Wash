/** Tileable textures the dirt layers are built from. Generated once and reused. */
export const NOISE_SIZE = 512;
const MASK = NOISE_SIZE - 1;

/** Deterministic PRNG (Mulberry32) so a given seed always produces the same pattern */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rank-equalizes values to 0..1 so a threshold t always covers a share t of the area */
function equalize(values: Float32Array): Float32Array {
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    if (value < min) min = value;
    if (value > max) max = value;
  }
  const bins = 4096;
  const scale = (bins - 1) / Math.max(1e-6, max - min);
  const cumulative = new Float32Array(bins);
  for (const value of values) {
    const bin = Math.floor((value - min) * scale);
    cumulative[bin] = cumulative[bin]! + 1;
  }
  for (let i = 1; i < bins; i += 1) {
    cumulative[i] = cumulative[i]! + cumulative[i - 1]!;
  }
  return values.map(
    (value) => cumulative[Math.floor((value - min) * scale)]! / values.length,
  );
}

/** Cloud-like fractal noise */
function createFractal(baseCells: number, octaves: number): Float32Array {
  const rand = mulberry32(baseCells * 97 + octaves);
  const out = new Float32Array(NOISE_SIZE * NOISE_SIZE);
  let amplitude = 1;
  for (let octave = 0; octave < octaves; octave += 1) {
    const cells = baseCells << octave;
    const lattice = Float32Array.from({ length: cells * cells }, rand);
    const step = cells / NOISE_SIZE;
    for (let y = 0; y < NOISE_SIZE; y += 1) {
      const gy = y * step;
      const iy = Math.floor(gy);
      const fy = gy - iy;
      const ty = fy * fy * (3 - 2 * fy);
      const row0 = iy * cells;
      const row1 = ((iy + 1) % cells) * cells;
      for (let x = 0; x < NOISE_SIZE; x += 1) {
        const gx = x * step;
        const ix = Math.floor(gx);
        const fx = gx - ix;
        const tx = fx * fx * (3 - 2 * fx);
        const ix1 = (ix + 1) % cells;
        const top = lattice[row0 + ix]! * (1 - tx) + lattice[row0 + ix1]! * tx;
        const low = lattice[row1 + ix]! * (1 - tx) + lattice[row1 + ix1]! * tx;
        const i = y * NOISE_SIZE + x;
        out[i] = out[i]! + (top * (1 - ty) + low * ty) * amplitude;
      }
    }
    amplitude *= 0.55;
  }
  return equalize(out);
}

/**
 * Droplet marks with many small and few large ones. Each pixel stores the coverage at
 * which its droplet appears (1 = never), so raising coverage only ever adds droplets.
 */
function createDroplets(
  count: number,
  minRadius: number,
  maxRadius: number,
): Float32Array {
  const rand = mulberry32(count);
  const out = new Float32Array(NOISE_SIZE * NOISE_SIZE).fill(1);
  for (let n = 0; n < count; n += 1) {
    const cx = rand() * NOISE_SIZE;
    const cy = rand() * NOISE_SIZE;
    const radius = minRadius + (maxRadius - minRadius) * Math.pow(rand(), 7);
    const threshold = rand() * 0.92;
    const lobes = 2 + Math.floor(rand() * 4);
    const phase = rand() * Math.PI * 2;
    const wobble = 0.1 + rand() * 0.25;
    const reach = Math.ceil(radius * 1.4 + 1);
    for (let dy = -reach; dy <= reach; dy += 1) {
      for (let dx = -reach; dx <= reach; dx += 1) {
        const edge =
          radius *
          (1 + wobble * Math.sin(Math.atan2(dy, dx) * lobes + phase));
        const inside = edge + 0.5 - Math.hypot(dx, dy);
        if (inside <= 0) continue;
        const i =
          (((Math.floor(cy) + dy) & MASK) * NOISE_SIZE) |
          ((Math.floor(cx) + dx) & MASK);
        const value = threshold + (1 - threshold) * (1 - Math.min(1, inside));
        if (value < out[i]!) out[i] = value;
      }
    }
  }
  return out;
}

/** Dried water marks: a crisp mineral rim around a faint center, 0..1 opacity */
function createWaterMarks(): Float32Array {
  const rand = mulberry32(77);
  const out = new Float32Array(NOISE_SIZE * NOISE_SIZE);
  for (let n = 0; n < 1500; n += 1) {
    const cx = Math.floor(rand() * NOISE_SIZE);
    const cy = Math.floor(rand() * NOISE_SIZE);
    const radius = 1.6 + 6 * Math.pow(rand(), 2.5);
    const strength = 0.35 + rand() * 0.65;
    const phase = rand() * Math.PI * 2;
    const reach = Math.ceil(radius * 1.3 + 1);
    for (let dy = -reach; dy <= reach; dy += 1) {
      for (let dx = -reach; dx <= reach; dx += 1) {
        const angle = Math.atan2(dy, dx);
        const edge = radius * (1 + 0.12 * Math.sin(angle * 3 + phase));
        const inside = edge - Math.hypot(dx, dy);
        if (inside < -0.7) continue;
        const rim = Math.max(0, 1 - Math.abs(inside - 0.4) / 0.9);
        // Water collects at the lower edge before it dries
        const pooled = 0.55 + 0.45 * Math.sin(angle + phase * 0.15);
        const value = strength * Math.max(rim * pooled, inside > 0 ? 0.22 : 0);
        const i = (((cy + dy) & MASK) * NOISE_SIZE) | ((cx + dx) & MASK);
        if (value > out[i]!) out[i] = value;
      }
    }
  }
  return out;
}

export interface DirtTextures {
  cloud: Float32Array;
  grain: Float32Array;
  spray: Float32Array;
  waterMarks: Float32Array;
}

let textures: DirtTextures | null = null;

export function getDirtTextures(): DirtTextures {
  textures ??= {
    cloud: createFractal(4, 6),
    grain: createFractal(64, 3),
    spray: createDroplets(13000, 0.6, 5.5),
    waterMarks: createWaterMarks(),
  };
  return textures;
}

/** Bilinear, wrapping lookup. Coordinates are in texels. */
export function sampleNoise(texture: Float32Array, u: number, v: number): number {
  const iu = Math.floor(u);
  const iv = Math.floor(v);
  const fu = u - iu;
  const fv = v - iv;
  const x0 = iu & MASK;
  const x1 = (iu + 1) & MASK;
  const y0 = (iv & MASK) * NOISE_SIZE;
  const y1 = ((iv + 1) & MASK) * NOISE_SIZE;
  return (
    (texture[y0 + x0]! * (1 - fu) + texture[y0 + x1]! * fu) * (1 - fv) +
    (texture[y1 + x0]! * (1 - fu) + texture[y1 + x1]! * fu) * fv
  );
}
