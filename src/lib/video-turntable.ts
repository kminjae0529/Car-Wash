/**
 * Pure math that turns separate video frames of a car into one steady turntable:
 * mask clean-up, edge refinement, and size/floor alignment.
 */
import {
  getAngleGroupForDegree,
  getKoreanAngleLabel,
  type VehicleTurntableData,
} from '@/data/vehicle-photos';

export interface PixelBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Grows (`pick` = max) or shrinks (`pick` = min) a 0/1 mask by `radius` pixels */
function spreadMask(
  source: Uint8Array,
  width: number,
  height: number,
  radius: number,
  pick: (a: number, b: number) => number,
): Uint8Array {
  const rows = new Uint8Array(source.length);
  const out = new Uint8Array(source.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let value = source[y * width + x] ?? 0;
      const last = Math.min(width - 1, x + radius);
      for (let nx = Math.max(0, x - radius); nx <= last; nx += 1) {
        value = pick(value, source[y * width + nx] ?? 0);
      }
      rows[y * width + x] = value;
    }
  }
  for (let y = 0; y < height; y += 1) {
    const last = Math.min(height - 1, y + radius);
    for (let x = 0; x < width; x += 1) {
      let value = rows[y * width + x] ?? 0;
      for (let ny = Math.max(0, y - radius); ny <= last; ny += 1) {
        value = pick(value, rows[ny * width + x] ?? 0);
      }
      out[y * width + x] = value;
    }
  }
  return out;
}

/** Marks every pixel of `source` that is 1 and connected to `start`. Returns the area */
function floodFill(
  source: Uint8Array,
  width: number,
  start: number,
  labels: Int32Array,
  label: number,
  queue: Int32Array,
): number {
  let head = 0;
  let tail = 0;
  queue[tail++] = start;
  labels[start] = label;
  const visit = (index: number) => {
    if (labels[index] === 0 && source[index] === 1) {
      labels[index] = label;
      queue[tail++] = index;
    }
  };
  while (head < tail) {
    const index = queue[head++] ?? 0;
    const x = index % width;
    if (x > 0) visit(index - 1);
    if (x < width - 1) visit(index + 1);
    if (index >= width) visit(index - width);
    if (index < source.length - width) visit(index + width);
  }
  return tail;
}

function keepLargestObject(source: Uint8Array, width: number): Uint8Array {
  const labels = new Int32Array(source.length);
  const queue = new Int32Array(source.length);
  let label = 0;
  let bestLabel = 0;
  let bestArea = 0;
  for (let i = 0; i < source.length; i += 1) {
    if (labels[i] !== 0 || source[i] !== 1) continue;
    label += 1;
    const area = floodFill(source, width, i, labels, label, queue);
    if (area > bestArea) {
      bestArea = area;
      bestLabel = label;
    }
  }
  return source.map((_, i) => (bestLabel > 0 && labels[i] === bestLabel ? 1 : 0));
}

/** Everything the outside cannot reach belongs to the car */
function fillHoles(source: Uint8Array, width: number): Uint8Array {
  const open = source.map((value) => 1 - value);
  const labels = new Int32Array(source.length);
  const queue = new Int32Array(source.length);
  for (let i = 0; i < source.length; i += 1) {
    const x = i % width;
    const isBorder =
      x === 0 || x === width - 1 || i < width || i >= source.length - width;
    if (isBorder && labels[i] === 0 && open[i] === 1) {
      floodFill(open, width, i, labels, 1, queue);
    }
  }
  return source.map((_, i) => (labels[i] === 1 ? 0 : 1));
}

/** Removes thin things that touch the car, such as floor lines, poles and hoses */
function cutThinAttachments(
  source: Uint8Array,
  width: number,
  height: number,
): Uint8Array {
  const THIN_RADIUS = 2;
  const core = spreadMask(source, width, height, THIN_RADIUS, Math.min);
  // One extra pixel gives rounded corners back
  const restored = spreadMask(core, width, height, THIN_RADIUS + 1, Math.max);
  return source.map((value, i) => value & (restored[i] ?? 0));
}

/** Keeps only the largest object and fills the holes inside it (windows, dark grilles) */
export function cleanVehicleMask(
  mask: Float32Array,
  width: number,
  height: number,
): Float32Array {
  const SOFT_EDGE = 2;
  const solid = Uint8Array.from(mask, (value) => (value > 0.5 ? 1 : 0));
  // Holes are filled first: a roof above a missed window would look like a thin line
  const filled = fillHoles(keepLargestObject(solid, width), width);
  const vehicle = keepLargestObject(
    cutThinAttachments(filled, width, height),
    width,
  );
  const nearby = spreadMask(vehicle, width, height, SOFT_EDGE, Math.max);
  return mask.map((value, i) => {
    if (vehicle[i] === 1) return value > 0.5 ? value : 1;
    // Soft edge pixels count only next to the car, so stray blobs disappear
    return nearby[i] === 1 && value >= 0.05 && value <= 0.5 ? value : 0;
  });
}

/**
 * Background next to the car is usually picked up at only one of the two sizes the photo
 * is examined at. Keeps what the overview also saw, plus a small margin for its coarse edge.
 */
export function keepWhereOverviewAgrees(
  mask: Float32Array,
  overview: Float32Array,
  width: number,
  height: number,
): Float32Array {
  const seen = Uint8Array.from(overview, (value) => (value > 0.1 ? 1 : 0));
  const allowed = spreadMask(seen, width, height, 3, Math.max);
  return mask.map((value, i) => (allowed[i] === 1 ? value : 0));
}

export function resizeBilinear(
  source: Float32Array,
  sourceW: number,
  sourceH: number,
  targetW: number,
  targetH: number,
): Float32Array {
  const out = new Float32Array(targetW * targetH);
  for (let y = 0; y < targetH; y += 1) {
    const sy = Math.min(
      sourceH - 1,
      Math.max(0, ((y + 0.5) * sourceH) / targetH - 0.5),
    );
    const y0 = Math.floor(sy);
    const y1 = Math.min(sourceH - 1, y0 + 1);
    const fy = sy - y0;
    for (let x = 0; x < targetW; x += 1) {
      const sx = Math.min(
        sourceW - 1,
        Math.max(0, ((x + 0.5) * sourceW) / targetW - 0.5),
      );
      const x0 = Math.floor(sx);
      const x1 = Math.min(sourceW - 1, x0 + 1);
      const fx = sx - x0;
      const top =
        (source[y0 * sourceW + x0] ?? 0) * (1 - fx) +
        (source[y0 * sourceW + x1] ?? 0) * fx;
      const bottom =
        (source[y1 * sourceW + x0] ?? 0) * (1 - fx) +
        (source[y1 * sourceW + x1] ?? 0) * fx;
      out[y * targetW + x] = top * (1 - fy) + bottom * fy;
    }
  }
  return out;
}

function boxBlur(
  source: Float32Array,
  width: number,
  height: number,
  radius: number,
): Float32Array {
  const rows = new Float32Array(source.length);
  const out = new Float32Array(source.length);
  const blurLine = (
    from: Float32Array,
    to: Float32Array,
    start: number,
    stride: number,
    length: number,
  ) => {
    let sum = 0;
    for (let i = 0; i < Math.min(radius, length); i += 1) {
      sum += from[start + i * stride] ?? 0;
    }
    for (let i = 0; i < length; i += 1) {
      if (i + radius < length) sum += from[start + (i + radius) * stride] ?? 0;
      if (i - radius - 1 >= 0) {
        sum -= from[start + (i - radius - 1) * stride] ?? 0;
      }
      const count =
        Math.min(length - 1, i + radius) - Math.max(0, i - radius) + 1;
      to[start + i * stride] = sum / count;
    }
  };
  for (let y = 0; y < height; y += 1) {
    blurLine(source, rows, y * width, 1, width);
  }
  for (let x = 0; x < width; x += 1) blurLine(rows, out, x, width, height);
  return out;
}

/** Guided filter: moves the soft low-resolution mask edge onto the edge seen in the photo */
export function refineMaskToPhoto(
  mask: Float32Array,
  luma: Float32Array,
  width: number,
  height: number,
  radius: number,
  epsilon = 1e-4,
): Float32Array {
  const total = width * height;
  const product = new Float32Array(total);
  const squared = new Float32Array(total);
  for (let i = 0; i < total; i += 1) {
    const guide = luma[i] ?? 0;
    product[i] = guide * (mask[i] ?? 0);
    squared[i] = guide * guide;
  }
  const meanGuide = boxBlur(luma, width, height, radius);
  const meanMask = boxBlur(mask, width, height, radius);
  const meanProduct = boxBlur(product, width, height, radius);
  const meanSquared = boxBlur(squared, width, height, radius);
  const slope = new Float32Array(total);
  const offset = new Float32Array(total);
  for (let i = 0; i < total; i += 1) {
    const g = meanGuide[i] ?? 0;
    const m = meanMask[i] ?? 0;
    const variance = (meanSquared[i] ?? 0) - g * g;
    const a = ((meanProduct[i] ?? 0) - g * m) / (variance + epsilon);
    slope[i] = a;
    offset[i] = m - a * g;
  }
  const meanSlope = boxBlur(slope, width, height, radius);
  const meanOffset = boxBlur(offset, width, height, radius);
  const out = new Float32Array(total);
  for (let i = 0; i < total; i += 1) {
    out[i] = clamp01((meanSlope[i] ?? 0) * (luma[i] ?? 0) + (meanOffset[i] ?? 0));
  }
  return out;
}

/** Hardens the soft edge slightly inward, so no background color rims the car */
export function maskToAlpha(mask: Float32Array): Uint8ClampedArray {
  const alpha = new Uint8ClampedArray(mask.length);
  for (let i = 0; i < mask.length; i += 1) {
    const t = clamp01(((mask[i] ?? 0) - 0.4) / 0.4);
    alpha[i] = Math.round(t * t * (3 - 2 * t) * 255);
  }
  return alpha;
}

/** Bounds of the car. Rows and columns with only a few stray pixels are ignored */
export function measureAlphaBounds(
  alpha: ArrayLike<number>,
  width: number,
  height: number,
): PixelBounds | null {
  const rows = new Uint32Array(height);
  const columns = new Uint32Array(width);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if ((alpha[y * width + x] ?? 0) >= 175) {
        rows[y] = (rows[y] ?? 0) + 1;
        columns[x] = (columns[x] ?? 0) + 1;
      }
    }
  }
  const minRow = Math.max(2, width * 0.01);
  const minColumn = Math.max(2, height * 0.01);
  const minY = rows.findIndex((count) => count >= minRow);
  const minX = columns.findIndex((count) => count >= minColumn);
  if (minX < 0 || minY < 0) return null;
  return {
    minX,
    maxX: columns.findLastIndex((count) => count >= minColumn) + 1,
    minY,
    maxY: rows.findLastIndex((count) => count >= minRow) + 1,
  };
}

/** True when the car runs out of the camera frame, so part of it is missing */
export function isCutOffAtFrameEdge(
  bounds: PixelBounds,
  width: number,
  height: number,
): boolean {
  const marginX = width * 0.006;
  const marginY = height * 0.006;
  return (
    bounds.minX <= marginX ||
    bounds.maxX >= width - marginX ||
    bounds.minY <= marginY ||
    bounds.maxY >= height - marginY
  );
}

/** Median of three, then a weighted average, both wrapping around the full turn */
export function smoothAroundTurn(values: readonly number[]): number[] {
  const count = values.length;
  if (count < 3) return [...values];
  const at = (list: readonly number[], index: number) =>
    list[(index + count) % count] ?? 0;
  const median = values.map(
    (value, i) =>
      [at(values, i - 1), value, at(values, i + 1)].sort((a, b) => a - b)[1] ??
      value,
  );
  return median.map(
    (value, i) => (at(median, i - 1) + 2 * value + at(median, i + 1)) / 4,
  );
}

export interface FramePlacement {
  scale: number;
  x: number;
  y: number;
}

/**
 * A car keeps the same height from every side, so equal heights undo the walking distance
 * changes. Every frame stands on the same floor line and is centered.
 */
export function alignTurntableFrames(
  bounds: readonly PixelBounds[],
  outputWidth: number,
  outputHeight: number,
): FramePlacement[] {
  const heights = smoothAroundTurn(bounds.map((b) => b.maxY - b.minY));
  let targetHeight = outputHeight * 0.78;
  bounds.forEach((b, i) => {
    const width = Math.max(1, b.maxX - b.minX);
    targetHeight = Math.min(
      targetHeight,
      (outputWidth * 0.94 * (heights[i] ?? 1)) / width,
    );
  });
  const floorY = outputHeight * 0.9;
  return bounds.map((b, i) => {
    const scale = targetHeight / Math.max(1, heights[i] ?? 1);
    return {
      scale,
      x: outputWidth / 2 - ((b.minX + b.maxX) / 2) * scale,
      y: floorY - b.maxY * scale,
    };
  });
}

/**
 * A car looks narrowest from the front and the rear. Returns the narrowest moment closest to
 * the start of the video, because people are asked to start filming at the front.
 */
export function suggestFrontPosition(
  frames: ReadonlyArray<{ position: number; bounds: PixelBounds }>,
): number {
  const aspects = smoothAroundTurn(
    frames.map(
      ({ bounds }) =>
        (bounds.maxX - bounds.minX) / Math.max(1, bounds.maxY - bounds.minY),
    ),
  );
  let best = 0;
  let narrowest = Number.POSITIVE_INFINITY;
  frames.forEach(({ position }, i) => {
    const aspect = aspects[i] ?? Number.POSITIVE_INFINITY;
    if (Math.min(position, 1 - position) <= 0.25 && aspect < narrowest) {
      narrowest = aspect;
      best = position;
    }
  });
  return best;
}

/** Median color of the body side, used for the color chip next to the car's name */
export function measureBodyColor(
  rgba: ArrayLike<number>,
  width: number,
  height: number,
): string {
  const bins = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  let count = 0;
  for (let i = 0; i < width * height * 4; i += 4) {
    if ((rgba[i + 3] ?? 0) < 200) continue;
    count += 1;
    bins.forEach((bin, channel) => {
      const value = rgba[i + channel] ?? 0;
      bin[value] = (bin[value] ?? 0) + 1;
    });
  }
  if (count === 0) return '#808080';
  const hex = bins.map((bin) => {
    let seen = 0;
    const median = bin.findIndex((amount) => (seen += amount) * 2 >= count);
    return median.toString(16).padStart(2, '0');
  });
  return `#${hex.join('')}`;
}

/** Turntable degree of a moment in the turn (0 = front, 90 = the car's right side) */
export function videoPositionToDegree(
  position: number,
  frontPosition: number,
  spinDirection: 1 | -1,
): number {
  const degree = Math.round((position - frontPosition) * spinDirection * 360);
  return ((degree % 360) + 360) % 360;
}

const DEFAULT_VIEW_DEGREE = 320;

export function buildVideoTurntable(
  frames: ReadonlyArray<{ position: number; src: string }>,
  frontPosition: number,
  spinDirection: 1 | -1,
): VehicleTurntableData {
  const turntableFrames = frames.map((frame, index) => {
    const degree = videoPositionToDegree(
      frame.position,
      frontPosition,
      spinDirection,
    );
    return {
      index,
      degree,
      labelKo: getKoreanAngleLabel(degree),
      angleGroup: getAngleGroupForDegree(degree),
      src: frame.src,
      isCutout: true,
    };
  });
  let defaultFrameIndex = 0;
  let bestGap = Number.POSITIVE_INFINITY;
  for (const frame of turntableFrames) {
    const gap = Math.abs(frame.degree - DEFAULT_VIEW_DEGREE);
    const distance = Math.min(gap, 360 - gap);
    if (distance < bestGap) {
      bestGap = distance;
      defaultFrameIndex = frame.index;
    }
  }
  return { mode: 'vr360', frames: turntableFrames, defaultFrameIndex };
}
