/**
 * Photorealistic automotive body-paint-only pixel recolorer.
 * Automatically detects the OEM vehicle's base paint profile (white/silver,
 * dark/black, or chromatic/colored), preserves anti-aliased edges and soft
 * ground shadows, protects cabin glass, rubber tires, alloy wheels, grilles,
 * and colored lights/emblems without hole-punching body seams, and applies
 * hue-preserving clearcoat tone-mapping.
 */

export type BasePaintType = 'white-silver' | 'dark-black' | 'chromatic';

export interface BasePaintProfile {
  type: BasePaintType;
  medianBodyLum: number;
  p15BodyLum: number;
  p85BodyLum: number;
  dominantHueDeg: number | null;
  dominantSat: number;
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  };
}

const recolorCache = new Map<string, string>();
const profileUrlCache = new Map<string, BasePaintProfile>();
const MAX_CACHE_ENTRIES = 240;

export function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) {
    return [241, 245, 249];
  }
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return [241, 245, 249];
  }
  return [r, g, b];
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function rgbToHsvInfo(
  r: number,
  g: number,
  b: number,
): { lum: number; sat: number; hueDeg: number } {
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const delta = maxC - minC;
  const sat = maxC === 0 ? 0 : delta / maxC;

  let hueDeg = 0;
  if (delta > 0) {
    if (maxC === r) {
      hueDeg = 60 * (((g - b) / delta) % 6);
    } else if (maxC === g) {
      hueDeg = 60 * ((b - r) / delta + 2);
    } else {
      hueDeg = 60 * ((r - g) / delta + 4);
    }
    if (hueDeg < 0) {
      hueDeg += 360;
    }
  }
  return { lum, sat, hueDeg };
}

function circularHueDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return Math.min(diff, 360 - diff);
}

/**
 * Samples opaque foreground pixels in the body band to classify whether the
 * source OEM vehicle image is white/silver, dark/black, or chromatic (e.g. red).
 */
export function detectBasePaintProfile(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): BasePaintProfile {
  let minX = width;
  let maxX = -1;
  let minY = height;
  let maxY = -1;

  const stride = Math.max(1, Math.floor(Math.max(width, height) / 360));
  for (let y = 0; y < height; y += stride) {
    for (let x = 0; x < width; x += stride) {
      const a = rgba[(y * width + x) * 4 + 3] ?? 0;
      if (a >= 200) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    maxX = Math.max(1, width - 1);
    minY = 0;
    maxY = Math.max(1, height - 1);
  }

  const boxW = Math.max(1, maxX - minX);
  const boxH = Math.max(1, maxY - minY);

  const lumBins = new Uint32Array(64);
  const hueWeightBins = new Float64Array(36);
  let sampleCount = 0;
  let chromaticCount = 0;
  let satSum = 0;

  for (let y = minY; y <= maxY; y += stride) {
    const relY = (y - minY) / boxH;
    if (relY < 0.16 || relY > 0.8) continue;
    for (let x = minX; x <= maxX; x += stride) {
      const relX = (x - minX) / boxW;
      if (relX < 0.06 || relX > 0.94) continue;

      const o = (y * width + x) * 4;
      const a = rgba[o + 3] ?? 0;
      if (a < 220) continue;

      const r = rgba[o] ?? 0;
      const g = rgba[o + 1] ?? 0;
      const b = rgba[o + 2] ?? 0;
      const chromaDelta = Math.max(r, g, b) - Math.min(r, g, b);
      const { lum, sat, hueDeg } = rgbToHsvInfo(r, g, b);

      sampleCount += 1;
      const bin = clamp(Math.floor(lum * 63.99), 0, 63);
      lumBins[bin] = (lumBins[bin] ?? 0) + 1;

      if (sat >= 0.24 && chromaDelta >= 28 && lum >= 0.12) {
        chromaticCount += 1;
        satSum += sat;
        const hBin = Math.floor(hueDeg / 10) % 36;
        hueWeightBins[hBin] = (hueWeightBins[hBin] ?? 0) + sat;
      }
    }
  }

  const percentileLum = (p: number): number => {
    if (sampleCount === 0) return 0.5;
    const target = sampleCount * p;
    let acc = 0;
    for (let i = 0; i < 64; i += 1) {
      acc += lumBins[i] ?? 0;
      if (acc >= target) {
        return (i + 0.5) / 64;
      }
    }
    return 0.95;
  };

  const p15BodyLum = percentileLum(0.15);
  const medianBodyLum = percentileLum(0.5);
  const p75BodyLum = percentileLum(0.75);
  const p85BodyLum = percentileLum(0.85);

  const chromaticRatio = sampleCount > 0 ? chromaticCount / sampleCount : 0;

  let dominantHueDeg: number | null = null;
  if (chromaticRatio >= 0.18 && chromaticCount > 0) {
    let bestBin = 0;
    let bestWeight = -1;
    for (let i = 0; i < 36; i += 1) {
      const w = hueWeightBins[i] ?? 0;
      if (w > bestWeight) {
        bestWeight = w;
        bestBin = i;
      }
    }
    // Smooth circular centroid around peak bin ±1
    let sinAcc = 0;
    let cosAcc = 0;
    for (let d = -1; d <= 1; d += 1) {
      const idx = (bestBin + d + 36) % 36;
      const w = hueWeightBins[idx] ?? 0;
      const rad = ((idx * 10 + 5) * Math.PI) / 180;
      sinAcc += Math.sin(rad) * w;
      cosAcc += Math.cos(rad) * w;
    }
    let avgDeg = (Math.atan2(sinAcc, cosAcc) * 180) / Math.PI;
    if (avgDeg < 0) avgDeg += 360;
    dominantHueDeg = avgDeg;
  }

  let type: BasePaintType = 'white-silver';
  if (dominantHueDeg !== null) {
    type = 'chromatic';
  } else if (p75BodyLum < 0.42 || medianBodyLum < 0.32) {
    type = 'dark-black';
  }

  return {
    type,
    medianBodyLum,
    p15BodyLum,
    p85BodyLum,
    dominantHueDeg,
    dominantSat: chromaticCount > 0 ? satSum / chromaticCount : 0,
    bounds: { minX, maxX, minY, maxY },
  };
}

/**
 * Pure pixel-buffer recoloring (also unit-testable in Node/Vitest without DOM).
 */
export function applyBodyPaintRecolor(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  targetHex: string,
  options: { isMatte?: boolean; baseProfile?: BasePaintProfile } = {},
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba);
  if (width <= 0 || height <= 0) {
    return out;
  }

  const [tr, tg, tb] = parseHexRgb(targetHex);
  const trN = tr / 255;
  const tgN = tg / 255;
  const tbN = tb / 255;
  const targetLum = 0.299 * trN + 0.587 * tgN + 0.114 * tbN;
  const isMatte = Boolean(options.isMatte);

  const profile =
    options.baseProfile ?? detectBasePaintProfile(rgba, width, height);
  const { minX, maxX, minY, maxY } = profile.bounds;
  const boxW = Math.max(1, maxX - minX);
  const boxH = Math.max(1, maxY - minY);

  // Precompute luminance, dark-rubber, and enclosed alloy-rim masks
  const total = width * height;
  const lumMap = new Float32Array(total);
  const isDarkRubber = new Uint8Array(total);
  const isRimPixel = new Uint8Array(total);

  for (let i = 0; i < total; i += 1) {
    const o = i * 4;
    const alpha = rgba[o + 3] ?? 0;
    if (alpha < 120) {
      lumMap[i] = -1;
      continue;
    }
    const r = rgba[o] ?? 0;
    const g = rgba[o + 1] ?? 0;
    const b = rgba[o + 2] ?? 0;
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    lumMap[i] = lum;
    if (alpha >= 180 && lum < 0.16) {
      isDarkRubber[i] = 1;
    }
  }

  // Cardinal search radii for enclosed alloy wheel rims (supports 17" to 22" wheels)
  const rimSpanX = clamp(Math.floor(boxW * 0.068), 6, 52);
  const rimSpanY = clamp(Math.floor(boxH * 0.13), 6, 44);
  const rimBandStartY = Math.max(0, Math.floor(minY + boxH * 0.48));
  const rimBandEndY = Math.min(height - 1, Math.ceil(minY + boxH * 0.96));

  for (let y = rimBandStartY; y <= rimBandEndY; y += 1) {
    const relY = (y - minY) / boxH;
    for (let x = minX; x <= maxX; x += 1) {
      const idx = y * width + x;
      const lum = lumMap[idx] ?? -1;
      if (lum < 0.15) continue;
      const o = idx * 4;
      const r = rgba[o] ?? 0;
      const g = rgba[o + 1] ?? 0;
      const b = rgba[o + 2] ?? 0;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
      if (sat >= 0.19) continue;

      let darkLeft = false;
      let darkRight = false;
      let darkTop = false;
      let darkBottom = false;

      for (let dx = 3; dx <= rimSpanX; dx += 3) {
        if (
          !darkLeft &&
          x - dx >= 0 &&
          isDarkRubber[y * width + (x - dx)] === 1
        ) {
          darkLeft = true;
        }
        if (
          !darkRight &&
          x + dx < width &&
          isDarkRubber[y * width + (x + dx)] === 1
        ) {
          darkRight = true;
        }
      }
      if (darkLeft && darkRight) {
        for (let dy = 3; dy <= rimSpanY; dy += 3) {
          if (
            !darkTop &&
            y - dy >= 0 &&
            isDarkRubber[(y - dy) * width + x] === 1
          ) {
            darkTop = true;
          }
          if (
            !darkBottom &&
            y + dy < height &&
            isDarkRubber[(y + dy) * width + x] === 1
          ) {
            darkBottom = true;
          }
        }
      }
      if (darkLeft && darkRight && darkTop && (darkBottom || relY >= 0.7)) {
        isRimPixel[idx] = 1;
      }
    }
  }

  // Dilate detected alloy rim mask by 2px so high-saturation paints never bleed onto wheel lips
  const rimDilated = new Uint8Array(isRimPixel);
  for (let y = rimBandStartY + 2; y <= rimBandEndY - 2; y += 1) {
    for (let x = minX + 2; x <= maxX - 2; x += 1) {
      if (isRimPixel[y * width + x] !== 1) continue;
      for (let dy = -2; dy <= 2; dy += 1) {
        const row = (y + dy) * width;
        for (let dx = -2; dx <= 2; dx += 1) {
          rimDilated[row + x + dx] = 1;
        }
      }
    }
  }

  const tireExpandRadius = clamp(Math.floor(boxH * 0.045), 4, 18);
  const tireProbeStep = Math.max(2, Math.floor(tireExpandRadius / 3));

  // Relative luminance normalization range calibrated to detected OEM base paint
  const shadeLow =
    profile.type === 'dark-black'
      ? 0.025
      : profile.type === 'chromatic'
        ? Math.max(0.05, profile.p15BodyLum * 0.55)
        : Math.max(0.22, profile.p15BodyLum * 0.74);
  const shadeHigh =
    profile.type === 'dark-black'
      ? Math.max(0.28, profile.p85BodyLum * 0.92)
      : Math.max(shadeLow + 0.18, profile.p85BodyLum * 1.04);

  // Pass 1: Compute per-pixel raw paint mask with high-frequency grille/emblem edge protection
  const rawPaintMask = new Float32Array(total);

  for (let y = 0; y < height; y += 1) {
    const relY = (y - minY) / boxH;
    for (let x = 0; x < width; x += 1) {
      const idx = y * width + x;
      const lum = lumMap[idx] ?? -1;
      if (lum < 0) continue;

      if (rimDilated[idx] === 1) continue;

      const o = idx * 4;
      const alpha = rgba[o + 3] ?? 0;
      // Smoothly attenuate semi-transparent fringes and soft ground shadows
      const alphaWeight = smoothstep(140, 235, alpha);
      if (alphaWeight <= 0.01) continue;

      const r = rgba[o] ?? 0;
      const g = rgba[o + 1] ?? 0;
      const b = rgba[o + 2] ?? 0;
      const { sat, hueDeg } = rgbToHsvInfo(r, g, b);
      const relX = (x - minX) / boxW;

      // 1) Base-profile-aware luminance inclusion
      let lumWeight = 1;
      if (profile.type === 'white-silver') {
        const lowEdge = clamp(profile.p15BodyLum * 0.36, 0.15, 0.22);
        const highEdge = clamp(profile.p15BodyLum * 0.65, 0.28, 0.36);
        lumWeight = smoothstep(lowEdge, highEdge, lum);
      } else if (profile.type === 'chromatic') {
        const matchesHue =
          profile.dominantHueDeg !== null &&
          sat >= 0.16 &&
          circularHueDistance(hueDeg, profile.dominantHueDeg) <= 46;
        lumWeight = matchesHue
          ? smoothstep(0.02, 0.08, lum)
          : smoothstep(0.24, 0.42, lum);
      } else {
        // dark-black OEM paint: include glossy dark clearcoat panels while keeping deep intake vents dark
        lumWeight = smoothstep(0.02, 0.06, lum);
      }
      if (lumWeight <= 0.01) continue;

      // 2) Chroma / colored-part preservation (taillights, turn signals, badges, tow hooks)
      let chromaWeight = 1;
      if (profile.type === 'chromatic' && profile.dominantHueDeg !== null) {
        const hueDist = circularHueDistance(hueDeg, profile.dominantHueDeg);
        if (sat >= 0.18 && hueDist > 46) {
          chromaWeight = 1 - smoothstep(0.18, 0.34, sat);
        }
      } else if (profile.type === 'dark-black') {
        const isWarmAccent = hueDeg >= 325 || hueDeg <= 58;
        const isCoolSkyReflection =
          hueDeg >= 180 && hueDeg <= 265 && sat < 0.52;
        if (isWarmAccent && sat > 0.16) {
          chromaWeight = 1 - smoothstep(0.16, 0.3, sat);
        } else if (!isCoolSkyReflection) {
          chromaWeight = 1 - smoothstep(0.22, 0.42, sat);
        }
      } else {
        chromaWeight = 1 - smoothstep(0.14, 0.28, sat);
      }
      if (chromaWeight <= 0.01) continue;

      // 3) Smooth cabin glass preservation (never slices white/silver roofs or dark hoods!)
      let glassWeight = 1;
      if (
        relY >= 0.07 &&
        relY <= 0.42 &&
        relX >= 0.14 &&
        relX <= 0.86
      ) {
        if (profile.type === 'white-silver') {
          if (lum < 0.56) {
            glassWeight = smoothstep(0.42, 0.58, lum);
          } else if ((b > r + 6 || g > r + 5) && lum < 0.7 && relY <= 0.38) {
            glassWeight = 0.06;
          }
        } else if (profile.type === 'chromatic') {
          // Neutral/dark cabin glass on colored cars stays untouched
          if (sat < 0.18 && relY >= 0.09 && relY <= 0.39) {
            glassWeight = smoothstep(0.62, 0.82, lum);
          }
        } else {
          // Smoothly tapered 2D window-zone attenuation on dark-black cars (zero hard borders)
          const vertBand =
            smoothstep(0.08, 0.12, relY) * (1 - smoothstep(0.23, 0.29, relY));
          const horizBand =
            smoothstep(0.16, 0.24, relX) * (1 - smoothstep(0.76, 0.84, relX));
          const windowMask = vertBand * horizBand;
          if (windowMask > 0.01 && lum >= 0.12 && lum <= 0.48 && sat < 0.18) {
            glassWeight = 1 - windowMask * 0.9;
          }
        }
      }
      if (glassWeight <= 0.01) continue;

      // 4) Protect horizontal chrome grille bars & front/rear license plates inside grille/bumper
      let grilleChromeWeight = 1;
      if (
        relY >= 0.4 &&
        relY <= 0.76 &&
        relX >= 0.24 &&
        relX <= 0.76 &&
        lum > 0.52 &&
        sat < 0.14
      ) {
        let darkAbove = false;
        let darkBelow = false;
        for (let dy = 1; dy <= 6; dy += 1) {
          if (
            !darkAbove &&
            y - dy >= 0 &&
            isDarkRubber[(y - dy) * width + x] === 1
          ) {
            darkAbove = true;
          }
          if (
            !darkBelow &&
            y + dy < height &&
            isDarkRubber[(y + dy) * width + x] === 1
          ) {
            darkBelow = true;
          }
        }
        if (darkAbove && darkBelow) {
          grilleChromeWeight = 0.06;
        } else if (lum > 0.82 && sat < 0.09 && relY >= 0.52 && relY <= 0.74) {
          // Bright rectangular license plates surrounded horizontally by dark grille/intake
          let plateLeft = false;
          let plateRight = false;
          const plateSpan = clamp(Math.floor(boxW * 0.085), 10, 56);
          for (let dx = 4; dx <= plateSpan; dx += 4) {
            if (!plateLeft && x - dx >= 0 && isDarkRubber[y * width + (x - dx)] === 1) {
              plateLeft = true;
            }
            if (!plateRight && x + dx < width && isDarkRubber[y * width + (x + dx)] === 1) {
              plateRight = true;
            }
          }
          if (plateLeft && plateRight) {
            grilleChromeWeight = 0.04;
          }
        }
      }

      // 5) On dark-black OEM cars, preserve black rubber tires around detected alloy rims
      let tireWeight = 1;
      if (
        profile.type === 'dark-black' &&
        relY >= 0.5 &&
        lum < 0.24 &&
        sat < 0.18
      ) {
        if (relY >= 0.84 && lum < 0.2) {
          tireWeight = 0.04;
        } else {
          let nearRim = false;
          for (
            let dy = -tireExpandRadius;
            dy <= tireExpandRadius && !nearRim;
            dy += tireProbeStep
          ) {
            const sy = y + dy;
            if (sy < rimBandStartY || sy > rimBandEndY) continue;
            for (
              let dx = -tireExpandRadius;
              dx <= tireExpandRadius;
              dx += tireProbeStep
            ) {
              const sx = x + dx;
              if (sx < minX || sx > maxX) continue;
              if (
                dx * dx + dy * dy <= tireExpandRadius * tireExpandRadius &&
                isRimPixel[sy * width + sx] === 1
              ) {
                nearRim = true;
                break;
              }
            }
          }
          if (nearRim) {
            tireWeight = 0.04;
          }
        }
      }

      // 4.5) High-frequency grille mesh & emblem edge protection (free Sobel-like gradient check)
      let edgeWeight = 1;
      if (
        relY >= 0.42 &&
        relY <= 0.8 &&
        x > 0 &&
        x < width - 1 &&
        y > 0 &&
        y < height - 1
      ) {
        const lx = Math.abs((lumMap[idx + 1] ?? lum) - (lumMap[idx - 1] ?? lum));
        const ly = Math.abs(
          (lumMap[idx + width] ?? lum) - (lumMap[idx - width] ?? lum),
        );
        const grad = lx + ly;
        if (grad > 0.34) {
          edgeWeight = 1 - smoothstep(0.34, 0.72, grad) * 0.75;
        }
      }

      rawPaintMask[idx] =
        alphaWeight *
        lumWeight *
        chromaWeight *
        glassWeight *
        grilleChromeWeight *
        edgeWeight *
        tireWeight;
    }
  }

  // Pass 2: Free 3x3 spatial noise suppression & soft edge feathering
  // Removes isolated salt-and-pepper noise speckles on tires/grilles/wheels and softens borders
  const smoothMask = new Float32Array(total);
  for (let y = 1; y < height - 1; y += 1) {
    const row = y * width;
    for (let x = 1; x < width - 1; x += 1) {
      const idx = row + x;
      const center = rawPaintMask[idx] ?? 0;
      const neighborSum =
        (rawPaintMask[idx - width - 1] ?? 0) +
        (rawPaintMask[idx - width] ?? 0) +
        (rawPaintMask[idx - width + 1] ?? 0) +
        (rawPaintMask[idx - 1] ?? 0) +
        (rawPaintMask[idx + 1] ?? 0) +
        (rawPaintMask[idx + width - 1] ?? 0) +
        (rawPaintMask[idx + width] ?? 0) +
        (rawPaintMask[idx + width + 1] ?? 0);
      const neighborAvg = neighborSum * 0.125;

      // Suppress isolated noise dots (e.g. bright tire tread / grille mesh pixels)
      if (center > 0.1 && neighborAvg < 0.22) {
        smoothMask[idx] = 0;
      } else {
        smoothMask[idx] = center * 0.55 + neighborAvg * 0.45;
      }
    }
  }

  // Pass 3: Hue-preserving clearcoat tone-mapping with smoothed mask
  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    for (let x = 0; x < width; x += 1) {
      const idx = row + x;
      const paintMask = smoothMask[idx] ?? 0;
      if (paintMask <= 0.01) continue;

      const lum = lumMap[idx] ?? -1;
      if (lum < 0) continue;

      const o = idx * 4;
      const r = rgba[o] ?? 0;
      const g = rgba[o + 1] ?? 0;
      const b = rgba[o + 2] ?? 0;

      // 6) Hue-preserving clearcoat tone-mapping (zero asymmetric 255 channel clipping!)
      const relLum = clamp(
        (lum - shadeLow) / Math.max(0.05, shadeHigh - shadeLow),
        0,
        1,
      );
      const tone = Math.pow(
        relLum,
        isMatte ? 0.88 : targetLum < 0.25 ? 1.18 : 1.0,
      );

      let shade: number;
      if (targetLum > 0.65) {
        shade = 0.58 + tone * 0.46;
      } else if (targetLum >= 0.25) {
        shade = 0.36 + tone * 0.7;
      } else {
        shade = 0.18 + tone * 0.86;
      }

      let paintedR = tr * shade;
      let paintedG = tg * shade;
      let paintedB = tb * shade;

      // Uniform peak scaling prevents channel clipping hue shifts on bright targets
      const maxPainted = Math.max(paintedR, paintedG, paintedB);
      if (maxPainted > 255) {
        const scale = 255 / maxPainted;
        paintedR *= scale;
        paintedG *= scale;
        paintedB *= scale;
      }

      const spec = isMatte
        ? smoothstep(0.8, 0.99, relLum) * 0.11
        : Math.pow(smoothstep(0.72, 0.99, relLum), 1.6) *
          (targetLum < 0.25 ? 0.36 : 0.26);

      paintedR = paintedR + spec * (255 - paintedR);
      paintedG = paintedG + spec * (255 - paintedG);
      paintedB = paintedB + spec * (255 - paintedB);

      out[o] = clamp(Math.round(r * (1 - paintMask) + paintedR * paintMask), 0, 255);
      out[o + 1] = clamp(
        Math.round(g * (1 - paintMask) + paintedG * paintMask),
        0,
        255,
      );
      out[o + 2] = clamp(
        Math.round(b * (1 - paintMask) + paintedB * paintMask),
        0,
        255,
      );
    }
  }

  return out;
}

export function getCachedRecoloredUrl(cacheKey: string): string | undefined {
  return recolorCache.get(cacheKey);
}

/**
 * Checks whether an image requires body-paint recoloring for the requested
 * color preset (always true for non-atlas-white, and ALSO true for atlas-white
 * when the OEM vehicle base paint is dark/black or chromatic!).
 */
export function needsBodyPaintRecolorForImage(
  img: HTMLImageElement,
  colorId: string,
  targetHex?: string,
): boolean {
  let isTargetWhite = colorId === 'atlas-white' || colorId.includes('white') || colorId === 'cloud-pearl';
  let isTargetBlack = colorId.includes('black');
  if (targetHex) {
    const [tr, tg, tb] = parseHexRgb(targetHex);
    const { lum, sat } = rgbToHsvInfo(tr, tg, tb);
    isTargetWhite = lum >= 0.88 && sat <= 0.12;
    isTargetBlack = lum <= 0.16 && sat <= 0.28;
  }
  if (!isTargetWhite && !isTargetBlack) {
    return true;
  }
  const srcKey = img.currentSrc || img.src;
  let profile = srcKey ? profileUrlCache.get(srcKey) : undefined;
  if (!profile) {
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (w === 0 || h === 0 || typeof document === 'undefined') {
      return false;
    }
    try {
      const sampleW = Math.min(240, w);
      const sampleH = Math.max(1, Math.round((h / w) * sampleW));
      const canvas = document.createElement('canvas');
      canvas.width = sampleW;
      canvas.height = sampleH;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return false;
      ctx.drawImage(img, 0, 0, sampleW, sampleH);
      const data = ctx.getImageData(0, 0, sampleW, sampleH).data;
      profile = detectBasePaintProfile(data, sampleW, sampleH);
      if (srcKey) {
        if (profileUrlCache.size >= MAX_CACHE_ENTRIES) {
          const first = profileUrlCache.keys().next().value;
          if (first) profileUrlCache.delete(first);
        }
        profileUrlCache.set(srcKey, profile);
      }
    } catch {
      return false;
    }
  }
  if (isTargetWhite && profile.type === 'white-silver') {
    return false;
  }
  if (isTargetBlack && profile.type === 'dark-black') {
    return false;
  }
  return true;
}

export function recolorCarImageToDataUrl(
  img: HTMLImageElement,
  targetHex: string,
  cacheKey: string,
  isMatte = false,
): string {
  const existing = recolorCache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w === 0 || h === 0) {
    return img.src;
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return img.src;
  }

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const profile = detectBasePaintProfile(imageData.data, w, h);

  const srcKey = img.currentSrc || img.src;
  if (srcKey) {
    if (profileUrlCache.size >= MAX_CACHE_ENTRIES) {
      const first = profileUrlCache.keys().next().value;
      if (first) profileUrlCache.delete(first);
    }
    profileUrlCache.set(srcKey, profile);
  }

  const recolored = applyBodyPaintRecolor(imageData.data, w, h, targetHex, {
    isMatte,
    baseProfile: profile,
  });
  imageData.data.set(recolored);
  ctx.putImageData(imageData, 0, 0);

  const dataUrl = canvas.toDataURL('image/png');
  if (recolorCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = recolorCache.keys().next().value;
    if (firstKey) {
      recolorCache.delete(firstKey);
    }
  }
  recolorCache.set(cacheKey, dataUrl);
  return dataUrl;
}
