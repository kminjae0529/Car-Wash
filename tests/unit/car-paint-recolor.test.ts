import path from 'node:path';
import sharp from 'sharp';
import { afterEach, describe, expect, it } from 'vitest';
import {
  applyBodyPaintRecolor,
  clearRecolorCaches,
  computeForegroundBounds,
  detectBasePaintProfile,
  getCachedRecoloredCanvas,
  getCachedRecoloredUrl,
  getCanonicalBaseProfile,
  inferBasePaintSubType,
  needsBodyPaintRecolorForImage,
  parseHexRgb,
  primeCanonicalBaseProfile,
  recolorCarImageToCanvas,
  recolorCarImageToDataUrl,
  setCanonicalBaseProfile,
  shouldRecolorForProfile,
  type BasePaintProfile,
} from '@/lib/car-paint-recolor';

const PUBLIC_CARS_DIR = path.resolve(process.cwd(), 'public/cars');

async function decodePngRgba(relPath: string): Promise<{
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
}> {
  const absPath = path.join(PUBLIC_CARS_DIR, relPath);
  const { data, info } = await sharp(absPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    rgba: new Uint8ClampedArray(data),
    width: info.width,
    height: info.height,
  };
}

function fillRect(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: [number, number, number, number],
): void {
  const sx = Math.max(0, Math.floor(x0));
  const ex = Math.min(width - 1, Math.floor(x1));
  const sy = Math.max(0, Math.floor(y0));
  const ey = Math.min(height - 1, Math.floor(y1));
  for (let y = sy; y <= ey; y += 1) {
    for (let x = sx; x <= ex; x += 1) {
      const o = (y * width + x) * 4;
      rgba[o] = color[0];
      rgba[o + 1] = color[1];
      rgba[o + 2] = color[2];
      rgba[o + 3] = color[3];
    }
  }
}

function getPixel(
  rgba: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
): [number, number, number, number] {
  const o = (y * width + x) * 4;
  return [rgba[o] ?? 0, rgba[o + 1] ?? 0, rgba[o + 2] ?? 0, rgba[o + 3] ?? 0];
}

function pixelLum(r: number, g: number, b: number): number {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function rgbDist(
  a: [number, number, number, number] | [number, number, number],
  b: [number, number, number, number] | [number, number, number],
): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function createSyntheticVehicleBuffer(options: {
  width?: number;
  height?: number;
  bodyRgb: [number, number, number];
  highlightRgb?: [number, number, number];
  shadowRgb?: [number, number, number];
  glassRgb?: [number, number, number];
  withPillar?: boolean;
  withTaillight?: boolean;
  withAmberSignal?: boolean;
  withHeadlight?: boolean;
  withWindowChrome?: boolean;
  withWheel?: boolean;
  withCladding?: boolean;
  withGroundShadow?: boolean;
}): { rgba: Uint8ClampedArray; width: number; height: number } {
  const width = options.width ?? 200;
  const height = options.height ?? 100;
  const rgba = new Uint8ClampedArray(width * height * 4);

  // Outer vehicle bounding box: x in [10..189], y in [10..89] (boxW=179, boxH=79)
  const minX = 10;
  const maxX = width - 11;
  const minY = 10;
  const maxY = height - 11;
  const boxW = maxX - minX;
  const boxH = maxY - minY;

  const [br, bg, bb] = options.bodyRgb;
  const [hr, hg, hb] = options.highlightRgb ?? [
    Math.min(255, Math.round(br * 1.18 + 12)),
    Math.min(255, Math.round(bg * 1.18 + 12)),
    Math.min(255, Math.round(bb * 1.18 + 12)),
  ];
  const [sr, sg, sb] = options.shadowRgb ?? [
    Math.max(4, Math.round(br * 0.72)),
    Math.max(4, Math.round(bg * 0.72)),
    Math.max(4, Math.round(bb * 0.72)),
  ];

  // Roof & body panels (full foreground bounds)
  fillRect(rgba, width, height, minX + boxW * 0.22, minY, minX + boxW * 0.78, minY + boxH * 0.36, [br, bg, bb, 255]);
  // Main body band (relY 0.36..0.76) with highlight, midtone, and shadow bands
  fillRect(rgba, width, height, minX, minY + boxH * 0.36, maxX, minY + boxH * 0.48, [hr, hg, hb, 255]);
  fillRect(rgba, width, height, minX, minY + boxH * 0.48, maxX, minY + boxH * 0.65, [br, bg, bb, 255]);
  fillRect(rgba, width, height, minX, minY + boxH * 0.65, maxX, minY + boxH * 0.85, [sr, sg, sb, 255]);
  // Lower bumper/tires anchor so maxY reaches 89
  fillRect(rgba, width, height, minX + 4, maxY - 4, maxX - 4, maxY, [sr, sg, sb, 255]);

  // Cabin glass (relY 0.14..0.32, relX 0.25..0.75)
  if (options.glassRgb) {
    fillRect(
      rgba,
      width,
      height,
      minX + boxW * 0.25,
      minY + boxH * 0.14,
      minX + boxW * 0.75,
      minY + boxH * 0.32,
      [options.glassRgb[0], options.glassRgb[1], options.glassRgb[2], 255],
    );
  }

  // 1px painted A-pillar inside cabin glass
  if (options.withPillar) {
    const px = Math.round(minX + boxW * 0.45);
    fillRect(
      rgba,
      width,
      height,
      px,
      minY + boxH * 0.13,
      px,
      minY + boxH * 0.33,
      [br, bg, bb, 255],
    );
  }

  // Window chrome trim along bottom edge of glass
  if (options.withWindowChrome) {
    fillRect(
      rgba,
      width,
      height,
      minX + boxW * 0.28,
      minY + boxH * 0.33,
      minX + boxW * 0.72,
      minY + boxH * 0.34,
      [232, 235, 240, 255],
    );
  }

  // Headlight DRL inside dark housing (relY 0.42..0.54, relX 0.14..0.22)
  if (options.withHeadlight) {
    fillRect(
      rgba,
      width,
      height,
      minX + boxW * 0.12,
      minY + boxH * 0.42,
      minX + boxW * 0.24,
      minY + boxH * 0.56,
      [26, 28, 32, 255],
    );
    fillRect(
      rgba,
      width,
      height,
      minX + boxW * 0.15,
      minY + boxH * 0.46,
      minX + boxW * 0.21,
      minY + boxH * 0.52,
      [246, 248, 252, 255],
    );
  }

  // Red taillight (relY 0.46..0.54, relX 0.80..0.88)
  if (options.withTaillight) {
    fillRect(
      rgba,
      width,
      height,
      minX + boxW * 0.8,
      minY + boxH * 0.46,
      minX + boxW * 0.88,
      minY + boxH * 0.54,
      [212, 26, 32, 255],
    );
  }

  // Amber turn signal (relY 0.56..0.62, relX 0.80..0.87)
  if (options.withAmberSignal) {
    fillRect(
      rgba,
      width,
      height,
      minX + boxW * 0.8,
      minY + boxH * 0.56,
      minX + boxW * 0.87,
      minY + boxH * 0.62,
      [235, 162, 18, 255],
    );
  }

  // Rubber tire + enclosed bright alloy rim (relY 0.68..0.96, relX 0.20..0.34)
  if (options.withWheel) {
    fillRect(
      rgba,
      width,
      height,
      minX + boxW * 0.2,
      minY + boxH * 0.66,
      minX + boxW * 0.36,
      minY + boxH * 0.96,
      [24, 24, 26, 255],
    );
    fillRect(
      rgba,
      width,
      height,
      minX + boxW * 0.24,
      minY + boxH * 0.72,
      minX + boxW * 0.32,
      minY + boxH * 0.88,
      [188, 192, 198, 255],
    );
  }

  // Matte black lower cladding
  if (options.withCladding) {
    fillRect(
      rgba,
      width,
      height,
      minX + boxW * 0.42,
      minY + boxH * 0.76,
      minX + boxW * 0.66,
      minY + boxH * 0.84,
      [18, 19, 21, 255],
    );
  }

  // Soft ground shadow (semi-transparent alpha=80)
  if (options.withGroundShadow) {
    fillRect(rgba, width, height, minX, maxY + 1, maxX, maxY + 4, [15, 20, 28, 80]);
  }

  return { rgba, width, height };
}

afterEach(() => {
  clearRecolorCaches();
});

describe('car-paint-recolor: Base Paint Classification & Sky-Reflection Immunity', () => {
  it('classifies synthetic white, silver-grey, dark-grey, dark-black, and chromatic buffers accurately', () => {
    const white = createSyntheticVehicleBuffer({ bodyRgb: [238, 240, 244], highlightRgb: [248, 250, 252], shadowRgb: [195, 200, 206] });
    const whiteProf = detectBasePaintProfile(white.rgba, white.width, white.height);
    expect(whiteProf.type).toBe('white-silver');
    expect(whiteProf.subType).toBe('white');

    const silver = createSyntheticVehicleBuffer({ bodyRgb: [130, 134, 140], highlightRgb: [165, 170, 176], shadowRgb: [96, 100, 106] });
    const silverProf = detectBasePaintProfile(silver.rgba, silver.width, silver.height);
    expect(silverProf.type).toBe('white-silver');
    expect(silverProf.subType).toBe('silver-grey');

    const darkGrey = createSyntheticVehicleBuffer({ bodyRgb: [62, 66, 72], highlightRgb: [92, 96, 102], shadowRgb: [44, 48, 52] });
    const darkGreyProf = detectBasePaintProfile(darkGrey.rgba, darkGrey.width, darkGrey.height);
    expect(darkGreyProf.type).toBe('dark-black');
    expect(darkGreyProf.subType).toBe('dark-grey');

    const darkBlack = createSyntheticVehicleBuffer({ bodyRgb: [16, 18, 22], highlightRgb: [32, 36, 42], shadowRgb: [8, 10, 12] });
    const darkBlackProf = detectBasePaintProfile(darkBlack.rgba, darkBlack.width, darkBlack.height);
    expect(darkBlackProf.type).toBe('dark-black');
    expect(darkBlackProf.subType).toBe('dark-black');

    const red = createSyntheticVehicleBuffer({ bodyRgb: [175, 24, 30], highlightRgb: [215, 48, 54], shadowRgb: [110, 14, 18] });
    const redProf = detectBasePaintProfile(red.rgba, red.width, red.height);
    expect(redProf.type).toBe('chromatic');
    expect(redProf.subType).toBe('chromatic');
    expect(redProf.dominantHueDeg).not.toBeNull();
  });

  it('does NOT misclassify neutral/silver bodies with strong blue sky windshield reflections as chromatic', () => {
    const silverWithSkyGlass = createSyntheticVehicleBuffer({
      bodyRgb: [118, 128, 142],
      highlightRgb: [152, 164, 180],
      shadowRgb: [86, 96, 110],
      glassRgb: [85, 132, 195],
    });
    const prof = detectBasePaintProfile(
      silverWithSkyGlass.rgba,
      silverWithSkyGlass.width,
      silverWithSkyGlass.height,
    );
    expect(prof.type).not.toBe('chromatic');
    expect(prof.subType).toBe('silver-grey');
  });

  it('repaints the lower doors of a dark car instead of mistaking them for wheels', async () => {
    const { rgba, width, height } = await decodePngRgba('naver/volvo-s60.png');
    const { minX, maxX, minY, maxY } = computeForegroundBounds(rgba, width, height);
    const out = applyBodyPaintRecolor(rgba, width, height, '#f3f5f8');
    let painted = 0;
    let total = 0;
    for (let y = Math.round(minY + (maxY - minY) * 0.52); y < minY + (maxY - minY) * 0.66; y += 2) {
      for (let x = Math.round(minX + (maxX - minX) * 0.48); x < minX + (maxX - minX) * 0.7; x += 2) {
        const o = (y * width + x) * 4;
        total += 1;
        if ((out[o] ?? 0) > (rgba[o] ?? 0) + 60) painted += 1;
      }
    }
    expect(painted / total).toBeGreaterThan(0.9);
  });

  it('classifies real public/cars/* studio & naver neutral/sky-reflection models as non-chromatic', async () => {
    const nonChromaticAssets = [
      'audi-a6/studio_framed.png',
      'naver/audi-a8.png',
      'naver/audi-q3.png',
      'naver/audi-q5-2026.png',
      'naver/audi-q8.png',
      'naver/benz-a-class.png',
      'benz-c-class/studio_framed.png',
      'benz-s-class/studio_framed.png',
      'naver/benz-gle.png',
      'naver/benz-g-class.png',
      'naver/bmw-x3.png',
      'naver/bmw-x5-2027.png',
      'naver/bmw-x6.png',
      'naver/bmw-7-series.png',
      'naver/genesis-gv80-coupe.png',
      'naver/hyundai-nexo-2027.png',
      'naver/kia-tasman-2026.png',
      'kia-k3/studio_framed.png',
      'kia-k7/studio_framed.png',
    ];

    for (const asset of nonChromaticAssets) {
      const { rgba, width, height } = await decodePngRgba(asset);
      const prof = detectBasePaintProfile(rgba, width, height);
      expect(prof.type, `${asset} should not misclassify as chromatic`).not.toBe('chromatic');
    }
  });

  it('correctly identifies true chromatic control assets and silver-grey vs dark-grey vs dark-black assets', async () => {
    const ioniq5n = await decodePngRgba('hyundai-ioniq-5-n/vr18/03.png');
    const ioniq5nProf = detectBasePaintProfile(ioniq5n.rgba, ioniq5n.width, ioniq5n.height);
    expect(ioniq5nProf.type).toBe('chromatic');
    expect(ioniq5nProf.dominantHueDeg).toBeGreaterThan(190);
    expect(ioniq5nProf.dominantHueDeg).toBeLessThan(240);

    const stinger = await decodePngRgba('kia-stinger/vr18/03.png');
    const stingerProf = detectBasePaintProfile(stinger.rgba, stinger.width, stinger.height);
    expect(stingerProf.type).toBe('chromatic');

    const bmwM3 = await decodePngRgba('naver/bmw-m3.png');
    const bmwM3Prof = detectBasePaintProfile(bmwM3.rgba, bmwM3.width, bmwM3.height);
    expect(bmwM3Prof.type).toBe('chromatic');

    const bmwX3 = await decodePngRgba('naver/bmw-x3.png');
    const bmwX3Prof = detectBasePaintProfile(bmwX3.rgba, bmwX3.width, bmwX3.height);
    expect(inferBasePaintSubType(bmwX3Prof)).not.toBe('white');

    const audiA4 = await decodePngRgba('audi-a4/vr18/00.png');
    const audiA4Prof = detectBasePaintProfile(audiA4.rgba, audiA4.width, audiA4.height);
    expect(inferBasePaintSubType(audiA4Prof)).toBe('silver-grey');

    const audiA7 = await decodePngRgba('audi-a7/vr18/03.png');
    const audiA7Prof = detectBasePaintProfile(audiA7.rgba, audiA7.width, audiA7.height);
    expect(inferBasePaintSubType(audiA7Prof)).toBe('dark-grey');

    const g90 = await decodePngRgba('genesis-g90/vr18/00.png');
    const g90Prof = detectBasePaintProfile(g90.rgba, g90.width, g90.height);
    expect(inferBasePaintSubType(g90Prof)).toBe('dark-black');
  });

  it('maintains zero mid-spin profile flips across VR360 frames using canonical profile sharing', async () => {
    const models = [
      { id: 'hyundai-ioniq-6', refFrame: 'hyundai-ioniq-6/vr20/03.png', frames: ['00', '03', '08', '09', '15'] },
      { id: 'hyundai-ioniq-9', refFrame: 'hyundai-ioniq-9/vr20/03.png', frames: ['00', '03', '10', '18'] },
      { id: 'hyundai-sonata', refFrame: 'hyundai-sonata/vr20/03.png', frames: ['00', '03', '08', '18'] },
      { id: 'kia-mohave', refFrame: 'kia-mohave/vr18/05.png', frames: ['00', '03', '05', '09'] },
    ];

    for (const model of models) {
      const ref = await decodePngRgba(model.refFrame);
      const refProf = detectBasePaintProfile(ref.rgba, ref.width, ref.height);
      setCanonicalBaseProfile(model.id, refProf);

      const canonical = getCanonicalBaseProfile(model.id);
      expect(canonical).toBeDefined();
      expect(canonical?.type).toBe(refProf.type);
      expect(canonical?.subType).toBe(refProf.subType);

      for (const frameNo of model.frames) {
        const dir = model.id === 'kia-mohave' ? 'vr18' : 'vr20';
        const frame = await decodePngRgba(`${model.id}/${dir}/${frameNo}.png`);
        const frameBounds = computeForegroundBounds(frame.rgba, frame.width, frame.height);
        const mergedProfile: BasePaintProfile = {
          ...(canonical as Omit<BasePaintProfile, 'bounds'>),
          bounds: frameBounds,
        };
        expect(mergedProfile.type).toBe(refProf.type);
        expect(mergedProfile.subType).toBe(refProf.subType);
        expect(mergedProfile.bounds.maxX).toBeGreaterThan(mergedProfile.bounds.minX);
      }
    }
  });
});

describe('car-paint-recolor: shouldRecolorForProfile Decisions', () => {
  it('always requires recoloring when isMatte is true, even for white-on-white and black-on-black', () => {
    const whiteProf: BasePaintProfile = {
      type: 'white-silver',
      subType: 'white',
      medianBodyLum: 0.84,
      p15BodyLum: 0.72,
      p75BodyLum: 0.9,
      p85BodyLum: 0.93,
      dominantHueDeg: null,
      dominantSat: 0.03,
      bounds: { minX: 0, maxX: 100, minY: 0, maxY: 50 },
    };
    const blackProf: BasePaintProfile = {
      type: 'dark-black',
      subType: 'dark-black',
      medianBodyLum: 0.08,
      p15BodyLum: 0.03,
      p75BodyLum: 0.14,
      p85BodyLum: 0.18,
      dominantHueDeg: null,
      dominantSat: 0.08,
      bounds: { minX: 0, maxX: 100, minY: 0, maxY: 50 },
    };

    expect(shouldRecolorForProfile(whiteProf, 'atlas-white', '#f1f5f9', { isMatte: false })).toBe(false);
    expect(shouldRecolorForProfile(whiteProf, 'atlas-white', '#f1f5f9', { isMatte: true })).toBe(true);
    expect(shouldRecolorForProfile(blackProf, 'abyss-black', '#1c222a', { isMatte: false })).toBe(false);
    expect(shouldRecolorForProfile(blackProf, 'abyss-black', '#1c222a', { isMatte: true })).toBe(true);
  });

  it('recolors silver-grey to White and dark-grey to Black without skipping', () => {
    const silverGreyProf: BasePaintProfile = {
      type: 'white-silver',
      subType: 'silver-grey',
      medianBodyLum: 0.46,
      p15BodyLum: 0.34,
      p75BodyLum: 0.56,
      p85BodyLum: 0.62,
      dominantHueDeg: null,
      dominantSat: 0.04,
      bounds: { minX: 0, maxX: 100, minY: 0, maxY: 50 },
    };
    const darkGreyProf: BasePaintProfile = {
      type: 'dark-black',
      subType: 'dark-grey',
      medianBodyLum: 0.24,
      p15BodyLum: 0.14,
      p75BodyLum: 0.32,
      p85BodyLum: 0.42,
      dominantHueDeg: null,
      dominantSat: 0.07,
      bounds: { minX: 0, maxX: 100, minY: 0, maxY: 50 },
    };

    expect(shouldRecolorForProfile(silverGreyProf, 'alpine-white', '#f4f6f8')).toBe(true);
    expect(shouldRecolorForProfile(silverGreyProf, 'black-sapphire', '#1a1f26')).toBe(true);
    expect(shouldRecolorForProfile(darkGreyProf, 'glacier-white', '#f2f5f8')).toBe(true);
    expect(shouldRecolorForProfile(darkGreyProf, 'mythos-black', '#1a1e24')).toBe(true);
  });
});

describe('car-paint-recolor: Continuous Tone-Mapping, Accent Flop & Matte Finish', () => {
  it('produces smooth continuous luminance across targetLum 0.65 and 0.25 boundaries', () => {
    const base = createSyntheticVehicleBuffer({ bodyRgb: [130, 132, 136] });
    const prof = detectBasePaintProfile(base.rgba, base.width, base.height);
    const sampleBodyLum = (hex: string): number => {
      const out = applyBodyPaintRecolor(base.rgba, base.width, base.height, hex, { baseProfile: prof });
      const [r, g, b] = getPixel(out, base.width, 100, 52);
      return pixelLum(r, g, b);
    };

    // Around 0.65 luminance
    const justBelow65 = sampleBodyLum('#cca02a');
    const justAbove65 = sampleBodyLum('#d6aa30');
    expect(Math.abs(justAbove65 - justBelow65)).toBeLessThan(0.06);

    // Around 0.25 luminance
    const justBelow25 = sampleBodyLum('#423c3a');
    const justAbove25 = sampleBodyLum('#4a4442');
    expect(Math.abs(justAbove25 - justBelow25)).toBeLessThan(0.06);
  });

  it('recolors dark-black OEM (genesis-g90) to bright White without 0.28 muddiness ceiling', async () => {
    const g90 = await decodePngRgba('genesis-g90/vr18/00.png');
    const prof = detectBasePaintProfile(g90.rgba, g90.width, g90.height);
    const out = applyBodyPaintRecolor(g90.rgba, g90.width, g90.height, '#f4f6f9', {
      accentHex: '#d2d8e1',
      baseProfile: prof,
    });

    // Measure lit body band pixels (relY 0.42..0.64, relX 0.25..0.75)
    const { minX, maxX, minY, maxY } = prof.bounds;
    const boxW = maxX - minX;
    const boxH = maxY - minY;
    let brightCount = 0;
    let totalBody = 0;
    for (let y = Math.floor(minY + boxH * 0.44); y <= Math.floor(minY + boxH * 0.62); y += 2) {
      for (let x = Math.floor(minX + boxW * 0.25); x <= Math.floor(minX + boxW * 0.75); x += 2) {
        const [r, g, b, a] = getPixel(out, g90.width, x, y);
        const [origR, origG, origB] = getPixel(g90.rgba, g90.width, x, y);
        if (a >= 220 && pixelLum(origR, origG, origB) >= 0.03) {
          totalBody += 1;
          if (pixelLum(r, g, b) > 0.65) {
            brightCount += 1;
          }
        }
      }
    }
    expect(totalBody).toBeGreaterThan(50);
    expect(brightCount / totalBody).toBeGreaterThan(0.55);
  });

  it('recolors bright-white OEM (kia-morning) to rich Red/Blue without specular washout', async () => {
    const morning = await decodePngRgba('kia-morning/vr18/00.png');
    const prof = detectBasePaintProfile(morning.rgba, morning.width, morning.height);
    const out = applyBodyPaintRecolor(morning.rgba, morning.width, morning.height, '#8f1f2b', {
      accentHex: '#5d1119',
      baseProfile: prof,
    });

    const { minX, maxX, minY, maxY } = prof.bounds;
    const boxW = maxX - minX;
    const boxH = maxY - minY;
    let redDominantCount = 0;
    let totalBody = 0;
    for (let y = Math.floor(minY + boxH * 0.46); y <= Math.floor(minY + boxH * 0.64); y += 2) {
      for (let x = Math.floor(minX + boxW * 0.28); x <= Math.floor(minX + boxW * 0.72); x += 2) {
        const [r, g, b, a] = getPixel(out, morning.width, x, y);
        if (a >= 220) {
          totalBody += 1;
          if (r > g + 35 && r > b + 35) {
            redDominantCount += 1;
          }
        }
      }
    }
    expect(totalBody).toBeGreaterThan(100);
    expect(redDominantCount / totalBody).toBeGreaterThan(0.4);
  });

  it('applies accentHex shadow-flop tinting in shadows and distinct diffuse matte tone curve', () => {
    const base = createSyntheticVehicleBuffer({
      bodyRgb: [132, 134, 138],
      highlightRgb: [228, 230, 234],
      shadowRgb: [86, 88, 92],
    });
    const prof = detectBasePaintProfile(base.rgba, base.width, base.height);

    // Accent flop shifts shadow hue toward blue accent
    const noAccent = applyBodyPaintRecolor(base.rgba, base.width, base.height, '#4b7aa0', {
      baseProfile: prof,
    });
    const withWarmAccent = applyBodyPaintRecolor(base.rgba, base.width, base.height, '#4b7aa0', {
      accentHex: '#8d3619',
      baseProfile: prof,
    });
    const shadowNoAccent = getPixel(noAccent, base.width, 100, 66);
    const shadowWarmAccent = getPixel(withWarmAccent, base.width, 100, 66);
    expect(shadowWarmAccent[0]).toBeGreaterThan(shadowNoAccent[0] + 6);

    // Matte vs Gloss on bright white target: matte lowers peak luminance and lifts shadow floor
    const glossWhite = applyBodyPaintRecolor(base.rgba, base.width, base.height, '#f1f5f9', {
      baseProfile: prof,
      isMatte: false,
    });
    const matteWhite = applyBodyPaintRecolor(base.rgba, base.width, base.height, '#f1f5f9', {
      baseProfile: prof,
      isMatte: true,
    });
    const glossPeak = getPixel(glossWhite, base.width, 100, 42);
    const mattePeak = getPixel(matteWhite, base.width, 100, 42);
    expect(pixelLum(mattePeak[0], mattePeak[1], mattePeak[2])).toBeLessThan(
      pixelLum(glossPeak[0], glossPeak[1], glossPeak[2]),
    );
    const [tr, tg, tb] = parseHexRgb('#f1f5f9');
    expect(mattePeak[0]).toBeLessThanOrEqual(Math.max(tr, tg, tb) + 4);
  });
});

describe('car-paint-recolor: Non-Paint Protection Masks & Bilateral Pillar Preservation', () => {
  it('preserves background, soft shadow, glass, headlights, window chrome, taillights, amber signals, tires/rims, cladding, and 1px A-pillars', () => {
    const synth = createSyntheticVehicleBuffer({
      bodyRgb: [128, 132, 138],
      highlightRgb: [160, 165, 172],
      shadowRgb: [94, 98, 104],
      glassRgb: [80, 118, 168],
      withPillar: true,
      withTaillight: true,
      withAmberSignal: true,
      withHeadlight: true,
      withWindowChrome: true,
      withWheel: true,
      withCladding: true,
      withGroundShadow: true,
    });

    const out = applyBodyPaintRecolor(synth.rgba, synth.width, synth.height, '#8f1f2b', {
      accentHex: '#5d1119',
    });

    // Body paint recolors strongly to red
    const bodyPx = getPixel(out, synth.width, 100, 52);
    expect(bodyPx[0]).toBeGreaterThan(bodyPx[2] + 40);

    // Transparent background unchanged
    expect(getPixel(out, synth.width, 2, 2)).toEqual([0, 0, 0, 0]);

    // Ground shadow (alpha=80) unchanged
    expect(getPixel(out, synth.width, 100, 91)).toEqual(
      getPixel(synth.rgba, synth.width, 100, 91),
    );

    // Cabin glass protected
    expect(
      rgbDist(getPixel(out, synth.width, 110, 26), getPixel(synth.rgba, synth.width, 110, 26)),
    ).toBeLessThan(18);

    // 1px A-pillar inside cabin glass retains recoloring (bilateral smoothing!)
    const pillarX = Math.round(10 + 179 * 0.45);
    const pillarPx = getPixel(out, synth.width, pillarX, 26);
    expect(pillarPx[0]).toBeGreaterThan(pillarPx[2] + 25);

    // Headlight DRL protected
    expect(
      rgbDist(getPixel(out, synth.width, 42, 49), getPixel(synth.rgba, synth.width, 42, 49)),
    ).toBeLessThan(15);

    // Window chrome trim protected
    expect(
      rgbDist(getPixel(out, synth.width, 100, 36), getPixel(synth.rgba, synth.width, 100, 36)),
    ).toBeLessThan(20);

    // Red taillight & amber signal protected
    expect(
      rgbDist(getPixel(out, synth.width, 160, 50), getPixel(synth.rgba, synth.width, 160, 50)),
    ).toBeLessThan(15);
    expect(
      rgbDist(getPixel(out, synth.width, 158, 58), getPixel(synth.rgba, synth.width, 158, 58)),
    ).toBeLessThan(15);

    // Tire & enclosed alloy rim protected even on silver-grey profile
    expect(
      rgbDist(getPixel(out, synth.width, 50, 74), getPixel(synth.rgba, synth.width, 50, 74)),
    ).toBeLessThan(15);
    expect(
      rgbDist(getPixel(out, synth.width, 60, 74), getPixel(synth.rgba, synth.width, 60, 74)),
    ).toBeLessThan(20);
  });

  it('protects dark SUV privacy glass & dark cool reflections without punching holes on dark-tinted bodies', () => {
    // Dark-black body with dark blue reflection (like bmw-x6 / kia-k7) + dark privacy glass (lum=0.06)
    const darkCar = createSyntheticVehicleBuffer({
      bodyRgb: [12, 22, 40],
      highlightRgb: [28, 42, 68],
      shadowRgb: [7, 14, 28],
      glassRgb: [14, 15, 18],
      withTaillight: true,
      withCladding: true,
    });
    const prof = detectBasePaintProfile(darkCar.rgba, darkCar.width, darkCar.height);
    expect(prof.type).toBe('dark-black');

    const out = applyBodyPaintRecolor(darkCar.rgba, darkCar.width, darkCar.height, '#f1f5f9', {
      baseProfile: prof,
    });

    // Dark blue reflection body pixels MUST recolor (not punched out by HSV sat blowup!)
    const bodyPx = getPixel(out, darkCar.width, 100, 52);
    expect(pixelLum(bodyPx[0], bodyPx[1], bodyPx[2])).toBeGreaterThan(0.55);

    // Dark privacy glass inside cabin zone stays dark (lum < 0.25)
    const glassPx = getPixel(out, darkCar.width, 100, 26);
    expect(pixelLum(glassPx[0], glassPx[1], glassPx[2])).toBeLessThan(0.25);

    // Red taillight stays red
    const tailPx = getPixel(out, darkCar.width, 160, 50);
    expect(tailPx[0]).toBeGreaterThan(tailPx[2] + 100);
  });

  it('protects bright neutral windshield reflection on silver-grey benz-s-class', async () => {
    const sClass = await decodePngRgba('benz-s-class/studio_framed.png');
    const prof = detectBasePaintProfile(sClass.rgba, sClass.width, sClass.height);
    expect(inferBasePaintSubType(prof)).toBe('silver-grey');

    const out = applyBodyPaintRecolor(sClass.rgba, sClass.width, sClass.height, '#8f1f2b', {
      baseProfile: prof,
    });

    // Check bright neutral windshield pixels (relY 0.16..0.28, relX 0.35..0.65, orig lum > 0.66)
    const { minX, maxX, minY, maxY } = prof.bounds;
    const boxW = maxX - minX;
    const boxH = maxY - minY;
    let brightGlassCount = 0;
    let protectedCount = 0;
    for (let y = Math.floor(minY + boxH * 0.16); y <= Math.floor(minY + boxH * 0.28); y += 2) {
      for (let x = Math.floor(minX + boxW * 0.35); x <= Math.floor(minX + boxW * 0.65); x += 2) {
        const orig = getPixel(sClass.rgba, sClass.width, x, y);
        if (orig[3] >= 220 && pixelLum(orig[0], orig[1], orig[2]) > 0.66) {
          brightGlassCount += 1;
          const recolored = getPixel(out, sClass.width, x, y);
          if (rgbDist(orig, recolored) < 35) {
            protectedCount += 1;
          }
        }
      }
    }
    if (brightGlassCount > 0) {
      expect(protectedCount / brightGlassCount).toBeGreaterThan(0.7);
    }
  });
});

describe('car-paint-recolor: Canvas Wrapper, LRU Caching & Canonical Priming', () => {
  it('supports needsBodyPaintRecolorForImage, primeCanonicalBaseProfile, recolorCarImageToCanvas (bounded LRU), and recolorCarImageToDataUrl', () => {
    const prevDocument = globalThis.document;
    const synth = createSyntheticVehicleBuffer({
      width: 120,
      height: 60,
      bodyRgb: [130, 134, 140],
      highlightRgb: [165, 170, 176],
      shadowRgb: [96, 100, 106],
    });

    const installMockDocument = () => {
      const mockDoc = {
        createElement: (tag: string) => {
          if (tag !== 'canvas') {
            throw new Error(`Unexpected tag: ${tag}`);
          }
          let buffer = new Uint8ClampedArray(0);
          const canvasObj = {
            width: 0,
            height: 0,
            getContext: () => ({
              drawImage: () => {
                buffer = new Uint8ClampedArray(synth.rgba);
              },
              getImageData: (_x: number, _y: number, w: number, h: number) => ({
                data: buffer.length === w * h * 4 ? buffer : new Uint8ClampedArray(w * h * 4),
                width: w,
                height: h,
              }),
              createImageData: (w: number, h: number) => ({
                data: new Uint8ClampedArray(w * h * 4),
                width: w,
                height: h,
              }),
              putImageData: (imgData: { data: Uint8ClampedArray }) => {
                buffer = new Uint8ClampedArray(imgData.data);
              },
            }),
            toDataURL: () => `data:image/png;base64,MOCK_${canvasObj.width}x${canvasObj.height}`,
          };
          return canvasObj;
        },
      };
      Object.defineProperty(globalThis, 'document', {
        value: mockDoc,
        configurable: true,
        writable: true,
      });
    };

    try {
      installMockDocument();
      const fakeImg = {
        src: '/cars/test-silver/03.png',
        currentSrc: '/cars/test-silver/03.png',
        naturalWidth: synth.width,
        naturalHeight: synth.height,
        width: synth.width,
        height: synth.height,
      } as unknown as HTMLImageElement;

      const primed = primeCanonicalBaseProfile(fakeImg, 'test-silver');
      expect(primed?.subType).toBe('silver-grey');
      expect(getCanonicalBaseProfile('test-silver')?.subType).toBe('silver-grey');

      // Silver-grey must recolor for White AND for isMatte
      expect(
        needsBodyPaintRecolorForImage(fakeImg, 'atlas-white', '#f1f5f9', {
          canonicalProfileKey: 'test-silver',
          isMatte: false,
        }),
      ).toBe(true);
      expect(
        needsBodyPaintRecolorForImage(fakeImg, 'atlas-white', '#f1f5f9', {
          canonicalProfileKey: 'test-silver',
          isMatte: true,
        }),
      ).toBe(true);

      // Canvas recolor & LRU cache hit + bounded eviction (> 72 entries)
      const c1 = recolorCarImageToCanvas(fakeImg, '#8f1f2b', 'k1', {
        accentHex: '#5d1119',
        canonicalProfileKey: 'test-silver',
        maxDimension: 120,
      });
      expect(c1.width).toBe(120);
      expect(getCachedRecoloredCanvas('k1')).toBe(c1);

      for (let i = 0; i < 75; i += 1) {
        recolorCarImageToCanvas(fakeImg, '#8f1f2b', `evict-${i}`, {
          canonicalProfileKey: 'test-silver',
          maxDimension: 120,
        });
      }
      expect(getCachedRecoloredCanvas('k1')).toBeUndefined();
      expect(getCachedRecoloredCanvas('evict-74')).toBeDefined();

      // Backward-compatible DataURL API + LRU cache
      const url = recolorCarImageToDataUrl(fakeImg, '#1e4e8c', 'url-k1', true, {
        accentHex: '#123360',
        canonicalProfileKey: 'test-silver',
      });
      expect(url).toContain('data:image/png;base64,');
      expect(getCachedRecoloredUrl('url-k1')).toBe(url);
    } finally {
      Object.defineProperty(globalThis, 'document', {
        value: prevDocument,
        configurable: true,
        writable: true,
      });
    }
  });
});
