/**
 * Photorealistic automotive body-paint-only pixel recolorer.
 * Preserves front grilles (chrome slats / honeycomb mesh), alloy wheels,
 * black tires, tinted windows, headlights, badges, and taillights while
 * recoloring only smooth painted body panels with metallic clearcoat shading.
 */

const recolorCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 120;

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

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(
    0,
    Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)),
  );
  return t * t * (3 - 2 * t);
}

/**
 * Pure pixel-buffer recoloring (also unit-testable in Node/Vitest without DOM).
 */
export function applyBodyPaintRecolor(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  targetHex: string,
  options: { isMatte?: boolean } = {},
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba);
  const [tr, tg, tb] = parseHexRgb(targetHex);
  const trN = tr / 255;
  const tgN = tg / 255;
  const tbN = tb / 255;
  const targetLum = 0.299 * trN + 0.587 * tgN + 0.114 * tbN;
  const isMatte = Boolean(options.isMatte);

  // Step 1: Precompute luminance map & dark-cavity mask (tires, grille mesh openings, dark glass)
  const total = width * height;
  const lumMap = new Float32Array(total);
  const isDarkCavity = new Uint8Array(total);

  for (let i = 0; i < total; i += 1) {
    const o = i * 4;
    if ((rgba[o + 3] ?? 0) < 24) {
      lumMap[i] = -1;
      continue;
    }
    const lum =
      (0.299 * (rgba[o] ?? 0) +
        0.587 * (rgba[o + 1] ?? 0) +
        0.114 * (rgba[o + 2] ?? 0)) /
      255;
    lumMap[i] = lum;
    if (lum < 0.23) {
      isDarkCavity[i] = 1;
    }
  }

  // Step 2: Detect alloy wheel rims & front grille chrome/mesh cavities
  const wheelBandStartY = Math.floor(height * 0.52);
  const rimSpanX = Math.max(8, Math.floor(width * 0.068));
  const rimSpanY = Math.max(6, Math.floor(height * 0.09));
  const grilleRadius = Math.max(4, Math.floor(width * 0.008));

  for (let y = 0; y < height; y += 1) {
    const ny = y / Math.max(1, height);
    for (let x = 0; x < width; x += 1) {
      const idx = y * width + x;
      const lum = lumMap[idx] ?? -1;
      if (lum < 0) continue;

      const o = idx * 4;
      const r = rgba[o] ?? 0;
      const g = rgba[o + 1] ?? 0;
      const b = rgba[o + 2] ?? 0;

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;

      // 1) Exclude dark tires, black grilles, dark tinted windows & deep shadows
      const lumWeight = smoothstep(0.22, 0.39, lum);
      if (lumWeight <= 0.01) continue;

      // 2) Exclude colored lights & badges (red taillights, amber turn signals, blue emblems)
      const satWeight = 1 - smoothstep(0.13, 0.24, sat);
      if (satWeight <= 0.01) continue;

      // 3) Exclude upper cabin window reflections (cool bluish-grey tint in upper 44%)
      let glassWeight = 1;
      if (ny < 0.44 && b > r + 6 && lum < 0.74) {
        glassWeight = 0.06;
      }

      // 4) Exclude front grille chrome/mesh slats, vents, headlights & badges:
      //    Smooth painted body panels have low local luminance variance and are NOT
      //    interleaved with dark cavity openings on both sides or high-frequency contrast.
      let grilleWeight = 1;
      if (ny > 0.34 && ny < 0.84) {
        let darkNeighbors = 0;
        let sampleCount = 0;
        let diffSum = 0;

        for (let dy = -grilleRadius; dy <= grilleRadius; dy += 2) {
          const sy = y + dy;
          if (sy < 0 || sy >= height) continue;
          for (let dx = -grilleRadius; dx <= grilleRadius; dx += 2) {
            const sx = x + dx;
            if (sx < 0 || sx >= width) continue;
            const nIdx = sy * width + sx;
            const nLum = lumMap[nIdx] ?? -1;
            if (nLum < 0) continue;
            sampleCount += 1;
            if (isDarkCavity[nIdx] === 1) {
              darkNeighbors += 1;
            }
            diffSum += Math.abs(nLum - lum);
          }
        }

        if (sampleCount > 0) {
          const darkRatio = darkNeighbors / sampleCount;
          const avgLocalContrast = diffSum / sampleCount;
          // Grille mesh / chrome slats sit right next to dark cavities with sharp contrast
          if (darkRatio >= 0.22 || (darkRatio >= 0.1 && avgLocalContrast >= 0.16)) {
            grilleWeight = 0;
          } else if (darkRatio > 0.06 && avgLocalContrast > 0.11) {
            grilleWeight = 1 - smoothstep(0.06, 0.22, darkRatio);
          }
        }
      }
      if (grilleWeight <= 0.01) continue;

      // 5) Exclude metallic silver alloy wheel rims enclosed by dark rubber tires
      let wheelWeight = 1;
      if (y >= wheelBandStartY) {
        let darkLeft = false;
        let darkRight = false;
        let darkTop = false;
        let darkBottom = false;

        for (let dx = 4; dx <= rimSpanX; dx += 4) {
          if (!darkLeft && x - dx >= 0 && isDarkCavity[y * width + (x - dx)] === 1) {
            darkLeft = true;
          }
          if (!darkRight && x + dx < width && isDarkCavity[y * width + (x + dx)] === 1) {
            darkRight = true;
          }
        }
        if (darkLeft && darkRight) {
          for (let dy = 4; dy <= rimSpanY; dy += 4) {
            if (!darkTop && y - dy >= 0 && isDarkCavity[(y - dy) * width + x] === 1) {
              darkTop = true;
            }
            if (!darkBottom && y + dy < height && isDarkCavity[(y + dy) * width + x] === 1) {
              darkBottom = true;
            }
          }
        }
        if (darkLeft && darkRight && (darkTop || darkBottom)) {
          wheelWeight = 0;
        }
      }

      const paintMask =
        lumWeight * satWeight * glassWeight * grilleWeight * wheelWeight;
      if (paintMask <= 0.01) continue;

      // Photorealistic OEM metallic clearcoat tone-mapping
      const normShade = Math.max(0, Math.min(1, (lum - 0.18) / 0.78));
      const metallicCurve = Math.pow(normShade, targetLum < 0.3 ? 1.25 : 1.08);
      const baseGain = 0.22 + metallicCurve * 1.18;

      let paintedR = tr * baseGain;
      let paintedG = tg * baseGain;
      let paintedB = tb * baseGain;

      const specular = isMatte
        ? smoothstep(0.86, 0.99, lum) * 0.14
        : Math.pow(smoothstep(0.68, 0.98, lum), 1.6) *
          (targetLum < 0.3 ? 0.52 : 0.42);

      paintedR = Math.min(255, paintedR + specular * (255 - paintedR));
      paintedG = Math.min(255, paintedG + specular * (255 - paintedG));
      paintedB = Math.min(255, paintedB + specular * (255 - paintedB));

      out[o] = Math.round(r * (1 - paintMask) + paintedR * paintMask);
      out[o + 1] = Math.round(g * (1 - paintMask) + paintedG * paintMask);
      out[o + 2] = Math.round(b * (1 - paintMask) + paintedB * paintMask);
    }
  }

  return out;
}

export function getCachedRecoloredUrl(cacheKey: string): string | undefined {
  return recolorCache.get(cacheKey);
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
  const recolored = applyBodyPaintRecolor(imageData.data, w, h, targetHex, {
    isMatte,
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
