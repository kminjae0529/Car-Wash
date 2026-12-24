import type { CarSurface } from '@/lib/car-surface';
import {
  getDirtTextures,
  mulberry32,
  sampleNoise,
} from '@/lib/dirt-noise';
import type { PartDirtLevels } from '@/types/wash';

type Rgb = readonly [number, number, number];

const DUST: Rgb = [170, 151, 122];
const ROAD_FILM: Rgb = [134, 112, 84];
const DRY_MUD: Rgb = [128, 101, 71];
const WET_MUD: Rgb = [82, 60, 39];
const RUN: Rgb = [98, 82, 62];
const BRAKE_DUST: Rgb = [66, 49, 37];
const MINERAL: Rgb = [224, 226, 224];
const BUG_DARK: Rgb = [58, 42, 24];
const BUG_AMBER: Rgb = [156, 122, 52];
const DROPPING: Rgb = [230, 229, 216];

/** Texels per meter of car body */
const CLOUD_SCALE = 150;
const GRAIN_SCALE = 420;
const SPRAY_SCALE = 330;

const smooth = (from: number, to: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
// Math.hypot is an order of magnitude slower than this in every engine
const distance2d = (a: number, b: number): number => Math.sqrt(a * a + b * b);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/**
 * Paints dust, road film, wheel spray, rain runs, water marks, bugs and brake dust onto
 * `out` (straight-alpha RGBA). Everything is placed in car space, so the same stain sits
 * on the same spot of the body from every angle.
 */
export function paintCarDirt(
  out: Uint8ClampedArray,
  photo: Uint8ClampedArray,
  surface: CarSurface,
  levels: PartDirtLevels,
  seed: number,
): void {
  const { cloud, grain, spray, waterMarks } = getDirtTextures();
  const { mask, position, normal, dims } = surface;
  const { halfWidth, halfLength, height, wheelRadius: R } = dims;
  const rand = mulberry32(seed);
  const offsetU = rand() * 512;
  const offsetV = rand() * 512;
  const hood = levels.hood / 100;
  const roof = levels.roof / 100;
  const door = levels.door / 100;
  const bumper = levels.bumper / 100;
  const glass = levels.glass / 100;
  const wheel = levels.wheel / 100;
  const tire = levels.tire / 100;

  const hubs = [dims.frontWheelZ, dims.rearWheelZ];

  const droppings = Array.from({ length: 4 }, (_, i) => ({
    x: (rand() - 0.5) * halfWidth * 1.1,
    z: i % 2 === 0 ? mix(0.5, 0.85, rand()) * halfLength : mix(-0.5, 0.05, rand()) * halfLength,
    radius: 0.025 + rand() * 0.03,
    level: i % 2 === 0 ? hood : roof,
  }));

  let r = 0;
  let g = 0;
  let b = 0;
  let alpha = 0;
  const lay = (color: Rgb, amount: number, shade: number) => {
    const a = Math.max(0, Math.min(1, amount));
    if (a === 0) return;
    const keep = 1 - a;
    r = color[0] * shade * a + r * keep;
    g = color[1] * shade * a + g * keep;
    b = color[2] * shade * a + b * keep;
    alpha = a + alpha * keep;
  };

  for (let i = 0; i < mask.length; i += 1) {
    const photoAlpha = photo[i * 4 + 3]!;
    if (mask[i] === 0 || photoAlpha < 8) continue;
    const x = position[i * 3]!;
    const y = position[i * 3 + 1]!;
    const z = position[i * 3 + 2]!;
    let nx = normal[i * 3]!;
    let ny = normal[i * 3 + 1]!;
    let nz = normal[i * 3 + 2]!;
    const length = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= length;
    ny /= length;
    nz /= length;
    const luma =
      photo[i * 4]! * 0.3 + photo[i * 4 + 1]! * 0.59 + photo[i * 4 + 2]! * 0.11;
    const rise = y / height;
    const outer = Math.abs(x) / halfWidth;

    // --- Wheels -------------------------------------------------------------
    const wheelZ = z > 0 ? dims.frontWheelZ : dims.rearWheelZ;
    const fromHub = distance2d(y - R, z - wheelZ) / R;
    const onWheel = outer > 0.55 ? 1 - smooth(0.96, 1.06, fromHub) : 0;
    const rim = onWheel * (1 - smooth(0.66, 0.74, fromHub));

    // The silhouette also contains the dark floor shadow between the wheels
    let exposure = smooth(-0.75, -0.35, ny);
    if (onWheel < 1) {
      const sill = smooth(R * 0.35, R * 0.7, y) * (y < R ? smooth(6, 30, luma) : 1);
      exposure *= mix(sill, 1, onWheel);
    }
    if (exposure <= 0) continue;

    // --- Which part this pixel belongs to -------------------------------------
    const up = smooth(0.55, 0.85, ny);
    const front = smooth(0.35, 0.65, nz);
    const back = smooth(0.35, 0.65, -nz);
    const isGlass =
      smooth(0.6, 0.65, rise) *
      (1 - smooth(0.9, 0.95, rise)) *
      (1 - smooth(0.8, 0.92, ny));
    const onHood = up * smooth(0.25, 0.4, z / halfLength) * (1 - isGlass);
    const onRoof = up * (1 - onHood) * smooth(0.5, 0.6, rise);
    let level = mix(door, bumper, front);
    level = mix(level, roof, back * smooth(0.25, 0.5, rise));
    level = mix(level, hood, onHood);
    level = mix(level, roof, onRoof);
    level = mix(level, glass, isGlass);
    level *= 1 - onWheel;

    // --- Texture coordinates on the dominant plane of the body ------------------
    let u: number;
    let v: number;
    if (Math.abs(ny) > Math.abs(nx) && Math.abs(ny) > Math.abs(nz)) {
      u = x;
      v = z + 9.1;
    } else if (Math.abs(nx) >= Math.abs(nz)) {
      u = z + (nx > 0 ? 3.7 : 21.3);
      v = -y;
    } else {
      u = x + (nz > 0 ? 13.9 : 31.7);
      v = -y;
    }
    if (level <= 0.01 && onWheel <= 0) continue;
    const cloudy = sampleNoise(cloud, u * CLOUD_SCALE + offsetU, v * CLOUD_SCALE + offsetV);
    const grainy = sampleNoise(grain, u * GRAIN_SCALE + offsetV, v * GRAIN_SCALE + offsetU);

    r = 0;
    g = 0;
    b = 0;
    alpha = 0;
    // Dirt is matte: it follows the light on the photo but never its highlights
    const shade =
      (0.72 + 0.2 * Math.min(1, luma / 190) + 0.1 * Math.max(0, ny)) *
      (0.94 + 0.12 * grainy);

    if (level > 0.01) {
      // Loose dust settles on upward faces and thins out toward the belt line
      const settle = 0.95 + 0.2 * up + 0.3 * (1 - smooth(0.15, 0.6, rise));
      const film = Math.sqrt(level) * (0.45 + 0.55 * level) * (0.17 + 0.4 * cloudy) * settle;
      let cleared = 1;
      if (isGlass > 0 && nz > 0.15) {
        // Wiper arcs stay clean while the corners of the windshield collect dust
        const reachY = (y - height * 0.6) * 1.7;
        const armA = distance2d(x - halfWidth * 0.42, reachY);
        const armB = distance2d(x + halfWidth * 0.28, reachY);
        const arc = (d: number) => smooth(0.1, 0.13, d) * (1 - smooth(0.62, 0.65, d));
        cleared = 1 - 0.8 * isGlass * Math.max(arc(armA), arc(armB));
      }
      lay(DUST, film * cleared * mix(1, 0.8, isGlass), shade);

      const vertical = 1 - Math.max(up, isGlass);
      if (vertical > 0.01) {
        // Road film: densest at the sill with a ragged upper edge
        const edge = rise + (cloudy - 0.5) * 0.24;
        lay(
          ROAD_FILM,
          vertical * level * 0.62 * (1 - smooth(0.1, 0.5, edge)) * (0.7 + 0.3 * grainy),
          shade,
        );

        // Rain drags dirt down in thin runs
        const run = sampleNoise(cloud, u * 1500 + offsetV, v * 26 + offsetU);
        lay(
          RUN,
          vertical * level * 0.3 * smooth(0.72, 0.98, run) *
            (1 - smooth(0.35, 0.68, rise)) * (0.4 + 0.6 * cloudy),
          shade,
        );

        // Spray thrown backward by each wheel, plus splashes along the sill
        let plume = 0;
        for (const hub of hubs) {
          const behind = hub - z;
          if (behind < -R * 1.5) continue;
          if (y > R * 3.4) continue;
          const reach = Math.exp(-Math.max(0, behind - R * 0.8) / 0.55);
          const top = R * (2.1 + 1.3 * reach);
          plume = Math.max(plume, reach * smooth(-R * 1.5, 0, behind) * (1 - smooth(R * 0.7, top, y)));
        }
        const sill = 0.62 * (1 - smooth(R * 0.4, R * 2.4, y));
        const behindCar = back * 0.55 * (1 - smooth(0.2, 0.75, rise));
        const mudLevel = mix(mix(door, bumper * 0.55, front), Math.max(door, roof), back);
        const splash =
          vertical * mudLevel * Math.sqrt(mudLevel) * Math.max(plume, sill, behindCar) * (0.55 + 0.9 * cloudy);
        if (splash > 0.01) {
          const drops = sampleNoise(spray, u * SPRAY_SCALE * 0.75 + offsetU, v * SPRAY_SCALE + offsetV);
          const mist = sampleNoise(spray, u * 560 + offsetV, v * 700 + offsetU);
          const coverage = Math.min(0.9, splash * 0.8);
          // Dense fine mist carries the spray; larger drops are the exception
          lay(DRY_MUD, 0.62 * (1 - smooth(coverage, coverage + 0.2, mist)), shade);
          lay(
            cloudy > 0.45 ? DRY_MUD : WET_MUD,
            0.8 * (1 - smooth(coverage * 0.38, coverage * 0.38 + 0.12, drops)),
            shade,
          );
          // Caked mud where the spray is heaviest, with crumbly borders
          const caked = splash - 0.42 - 0.5 * (1 - cloudy) + (grainy - 0.5) * 0.16;
          lay(DRY_MUD, 0.92 * smooth(0, 0.1, caked), shade * 1.04);
          lay(WET_MUD, 0.7 * smooth(0.14, 0.34, caked), shade);
        }
      }

      if (isGlass > 0.01) {
        const marks = sampleNoise(waterMarks, u * 300 + offsetU, v * 300 + offsetV);
        lay(MINERAL, isGlass * glass * marks * (0.3 + 0.45 * cloudy) * cleared, 0.92);
      }

      if (front > 0.05 && rise < 0.68 && bumper > 0.05) {
        const bug = sampleNoise(spray, u * 250 + offsetV + 77, v * 170 + offsetU);
        const density = bumper * 0.06;
        lay(
          grainy > 0.55 ? BUG_AMBER : BUG_DARK,
          front * (1 - isGlass) * 0.85 * (1 - smooth(density, density + 0.04, bug)),
          shade,
        );
      }

      if (up > 0.3) {
        for (const drop of droppings) {
          if (drop.level < 0.75) continue;
          const distance =
            distance2d(x - drop.x, (z - drop.z) * 0.75) / drop.radius +
            (cloudy - 0.5) * 0.8 + (grainy - 0.5) * 0.5;
          lay(DROPPING, 0.9 * up * (1 - smooth(0.8, 1.05, distance)), 0.96);
          lay(WET_MUD, 0.6 * up * (1 - smooth(0.2, 0.45, distance)), 1);
        }
      }
    }

    if (onWheel > 0) {
      const sidewall = onWheel - rim;
      lay(DRY_MUD, sidewall * tire * (0.3 + 0.5 * cloudy), shade * 0.92);
      lay(BRAKE_DUST, rim * wheel * (0.42 + 0.42 * cloudy), shade);
      const drops = sampleNoise(spray, u * SPRAY_SCALE + offsetU, v * SPRAY_SCALE + offsetV);
      const coverage = (rim * wheel + sidewall * tire) * (0.12 + 0.3 * cloudy);
      if (coverage > 0.01) {
        lay(DRY_MUD, 0.8 * onWheel * (1 - smooth(coverage, coverage + 0.06, drops)), shade);
      }
    }

    if (alpha <= 0) continue;
    out[i * 4] = r / alpha;
    out[i * 4 + 1] = g / alpha;
    out[i * 4 + 2] = b / alpha;
    out[i * 4 + 3] = alpha * exposure * photoAlpha;
  }
}
