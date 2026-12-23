import type { CarPhotoMap } from '@/lib/car-garage-storage';
import type { CarAngleId } from '@/types/wash';

export type QualityGrade = 'good' | 'warn' | 'bad';

export interface AngleSectorQuality {
  angle: CarAngleId;
  labelKo: string;
  degreeRange: string;
  brightness: number; // 0-100
  saturation: number; // 0-100
  sharpness: number; // 0-100
  motionDelta: number; // 0-100 (higher = faster pan / blur risk)
  needsMoreCapture: boolean;
  reasonKo: string;
  previewDataUrl: string;
}

export interface Video360AnalysisResult {
  durationSec: number;
  frameCount: number;
  brightnessScore: number; // 0-100
  brightnessGrade: QualityGrade;
  brightnessFeedback: string;
  saturationScore: number; // 0-100
  saturationGrade: QualityGrade;
  saturationFeedback: string;
  speedScore: number; // 0-100 (100 = ideal steady speed)
  speedGrade: QualityGrade;
  speedFeedback: string;
  overallScore: number; // 0-100
  missingOrWeakSectors: AngleSectorQuality[];
  sectors: AngleSectorQuality[];
  extractedPhotos: CarPhotoMap;
}

const SECTOR_META: ReadonlyArray<{
  angle: CarAngleId;
  labelKo: string;
  degreeRange: string;
}> = [
  { angle: 'front', labelKo: '전면 (앞범퍼·본닛)', degreeRange: '0°~90°' },
  { angle: 'right', labelKo: '우측면 (도어·휠)', degreeRange: '90°~180°' },
  { angle: 'rear', labelKo: '후면 (트렁크·리어)', degreeRange: '180°~270°' },
  { angle: 'left', labelKo: '좌측면 (운전석·휠)', degreeRange: '270°~360°' },
];

export interface RawFrameMetrics {
  brightness: number;
  saturation: number;
  sharpness: number;
  motionDelta: number;
  previewDataUrl: string;
}

/**
 * Pure pixel-level analyzer for a sampled video frame (RGBA Uint8ClampedArray).
 * Computes average luminance (brightness), HSV saturation, edge sharpness (Laplacian proxy),
 * and frame-to-frame motion delta against the previous frame.
 */
export function computeFrameMetrics(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  prevLuma: Float32Array | null,
): {
  brightness: number;
  saturation: number;
  sharpness: number;
  motionDelta: number;
  lumaBuffer: Float32Array;
} {
  const totalPixels = Math.max(1, width * height);
  const lumaBuffer = new Float32Array(totalPixels);

  let sumLum = 0;
  let sumSat = 0;
  let sumEdge = 0;
  let sumMotion = 0;

  for (let i = 0; i < totalPixels; i += 1) {
    const o = i * 4;
    const r = (rgba[o] ?? 0) / 255;
    const g = (rgba[o + 1] ?? 0) / 255;
    const b = (rgba[o + 2] ?? 0) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const sat = max === 0 ? 0 : (max - min) / max;

    lumaBuffer[i] = lum;
    sumLum += lum;
    sumSat += sat;

    if (prevLuma && prevLuma.length === totalPixels) {
      sumMotion += Math.abs(lum - (prevLuma[i] ?? lum));
    }
  }

  // Horizontal + vertical gradient magnitude as sharpness proxy
  let edgeSamples = 0;
  for (let y = 1; y < height - 1; y += 2) {
    for (let x = 1; x < width - 1; x += 2) {
      const idx = y * width + x;
      const center = lumaBuffer[idx] ?? 0;
      const gx = Math.abs((lumaBuffer[idx + 1] ?? center) - center);
      const gy = Math.abs((lumaBuffer[idx + width] ?? center) - center);
      sumEdge += gx + gy;
      edgeSamples += 1;
    }
  }

  const brightness = Math.round((sumLum / totalPixels) * 100);
  const saturation = Math.round((sumSat / totalPixels) * 100);
  const avgEdge = edgeSamples > 0 ? sumEdge / edgeSamples : 0;
  const sharpness = Math.min(100, Math.round(avgEdge * 420));
  const motionDelta = prevLuma
    ? Math.min(100, Math.round((sumMotion / totalPixels) * 320))
    : 18;

  return { brightness, saturation, sharpness, motionDelta, lumaBuffer };
}

/**
 * Evaluates sampled video frames & duration into user-friendly Korean guidance
 * for brightness, saturation, panning speed, and sectors that need more capture.
 */
export function evaluateVideo360Metrics(
  durationSec: number,
  frames: readonly RawFrameMetrics[],
): Video360AnalysisResult {
  const safeFrames = frames.length > 0 ? frames : [];
  const avgBrightness =
    safeFrames.length > 0
      ? Math.round(
          safeFrames.reduce((acc, f) => acc + f.brightness, 0) /
            safeFrames.length,
        )
      : 0;
  const avgSaturation =
    safeFrames.length > 0
      ? Math.round(
          safeFrames.reduce((acc, f) => acc + f.saturation, 0) /
            safeFrames.length,
        )
      : 0;
  const avgMotion =
    safeFrames.length > 1
      ? Math.round(
          safeFrames.slice(1).reduce((acc, f) => acc + f.motionDelta, 0) /
            (safeFrames.length - 1),
        )
      : 20;

  // 1. Brightness grading
  let brightnessGrade: QualityGrade = 'good';
  let brightnessFeedback =
    '밝기가 균일하고 적정합니다. 도장면 디테일이 잘 보입니다.';
  if (avgBrightness < 32) {
    brightnessGrade = 'bad';
    brightnessFeedback = `화면이 너무 어둡습니다(${avgBrightness}%). 실내 조명이 밝은 곳이나 낮 야외(그늘)에서 다시 촬영해 주세요.`;
  } else if (avgBrightness < 40) {
    brightnessGrade = 'warn';
    brightnessFeedback = `다소 어두운 편입니다(${avgBrightness}%). 어두운 구간에서 오염·색상 인식이 약해질 수 있습니다.`;
  } else if (avgBrightness > 82) {
    brightnessGrade = 'bad';
    brightnessFeedback = `빛 번짐/역광(과노출 ${avgBrightness}%)이 심합니다. 직사광선을 피하고 카메라 노출을 살짝 낮춰 주세요.`;
  } else if (avgBrightness > 74) {
    brightnessGrade = 'warn';
    brightnessFeedback = `하이라이트가 다소 밝습니다(${avgBrightness}%). 강한 햇빛 반사가 없는 각도에서 찍으면 더 선명합니다.`;
  }

  // 2. Saturation grading
  let saturationGrade: QualityGrade = 'good';
  let saturationFeedback =
    '도장 본연의 색감과 채도가 자연스럽게 유지되었습니다.';
  if (avgSaturation < 10) {
    saturationGrade = 'warn';
    saturationFeedback = `채도가 낮아 색감이 흐립니다(${avgSaturation}%). 역광·안개 낀 렌즈를 닦고 필터 없이 촬영해 주세요.`;
  } else if (avgSaturation > 72) {
    saturationGrade = 'bad';
    saturationFeedback = `채도가 과도하게 높습니다(${avgSaturation}%). 카메라 생생함/보정 필터를 끄고 기본 모드로 촬영해 주세요.`;
  } else if (avgSaturation > 58) {
    saturationGrade = 'warn';
    saturationFeedback = `채도가 약간 강한 편입니다(${avgSaturation}%). 원색 보존을 위해 기본 카메라 색감을 권장합니다.`;
  }

  // 3. Shooting speed grading (ideal 360 walk-around: 10~26s, steady motion)
  let speedGrade: QualityGrade = 'good';
  let speedScore = 90;
  let speedFeedback = `촬영 속도(${durationSec.toFixed(1)}초)가 안정적입니다. 360° 프레임 추출에 적합합니다.`;
  if (durationSec < 7 || avgMotion > 68) {
    speedGrade = 'bad';
    speedScore = Math.max(25, 100 - avgMotion);
    speedFeedback = `촬영 속도가 너무 빠릅니다(${durationSec.toFixed(1)}초). 차량 한 바퀴를 12~20초에 걸쳐 천천히 걸으며 다시 촬영해 주세요.`;
  } else if (durationSec < 10 || avgMotion > 50) {
    speedGrade = 'warn';
    speedScore = 68;
    speedFeedback = `이동 속도가 다소 빠릅니다(${durationSec.toFixed(1)}초). 모서리(코너) 구간에서 1~2초 더 천천히 돌아주세요.`;
  } else if (durationSec > 35) {
    speedGrade = 'warn';
    speedScore = 76;
    speedFeedback = `영상이 다소 깁니다(${durationSec.toFixed(1)}초). 15~20초 내외로 한 바퀴를 깔끔하게 돌면 처리 속도가 빨라집니다.`;
  }

  // 4. Quadrant sector audit (전면 / 우측면 / 후면 / 좌측면)
  const sectors: AngleSectorQuality[] = SECTOR_META.map((meta, idx) => {
    const start = Math.floor((idx * safeFrames.length) / 4);
    const end = Math.max(start + 1, Math.floor(((idx + 1) * safeFrames.length) / 4));
    const slice = safeFrames.slice(start, end);
    const rep = slice[Math.floor(slice.length / 2)] ?? safeFrames[0];

    const sBright =
      slice.length > 0
        ? Math.round(slice.reduce((a, f) => a + f.brightness, 0) / slice.length)
        : 0;
    const sSat =
      slice.length > 0
        ? Math.round(slice.reduce((a, f) => a + f.saturation, 0) / slice.length)
        : 0;
    const sSharp =
      slice.length > 0
        ? Math.round(slice.reduce((a, f) => a + f.sharpness, 0) / slice.length)
        : 0;
    const sMotion =
      slice.length > 0
        ? Math.round(slice.reduce((a, f) => a + f.motionDelta, 0) / slice.length)
        : 0;

    const reasons: string[] = [];
    if (slice.length === 0 || durationSec < 6) {
      reasons.push('촬영 시간 부족 (3초 이상 천천히 추가 촬영 필요)');
    }
    if (sBright < 32) {
      reasons.push(`밝기 부족(${sBright}%)`);
    } else if (sBright > 84) {
      reasons.push(`역광/과노출(${sBright}%)`);
    }
    if (sSharp < 16 || sMotion > 62) {
      reasons.push('빠른 이동/흔들림 감지 (천천히 재촬영 권장)');
    }

    const needsMoreCapture = reasons.length > 0;
    return {
      angle: meta.angle,
      labelKo: meta.labelKo,
      degreeRange: meta.degreeRange,
      brightness: sBright,
      saturation: sSat,
      sharpness: sSharp,
      motionDelta: sMotion,
      needsMoreCapture,
      reasonKo: needsMoreCapture
        ? reasons.join(' · ')
        : '선명도·밝기·속도 양호 (정상 확보)',
      previewDataUrl: rep?.previewDataUrl ?? '',
    };
  });

  const missingOrWeakSectors = sectors.filter((s) => s.needsMoreCapture);
  const extractedPhotos: CarPhotoMap = {};
  for (const s of sectors) {
    if (s.previewDataUrl) {
      extractedPhotos[s.angle] = s.previewDataUrl;
    }
  }

  const gradePoints = (g: QualityGrade) => (g === 'good' ? 100 : g === 'warn' ? 72 : 38);
  const sectorPenalty = missingOrWeakSectors.length * 10;
  const overallScore = Math.max(
    15,
    Math.min(
      100,
      Math.round(
        (gradePoints(brightnessGrade) +
          gradePoints(saturationGrade) +
          speedScore) /
          3 -
          sectorPenalty,
      ),
    ),
  );

  return {
    durationSec,
    frameCount: safeFrames.length,
    brightnessScore: avgBrightness,
    brightnessGrade,
    brightnessFeedback,
    saturationScore: avgSaturation,
    saturationGrade,
    saturationFeedback,
    speedScore,
    speedGrade,
    speedFeedback,
    overallScore,
    missingOrWeakSectors,
    sectors,
    extractedPhotos,
  };
}

/** Loads a local video file into a muted off-screen element. Call `close` when finished */
export async function openLocalVideo(
  file: Blob,
): Promise<{ video: HTMLVideoElement; durationSec: number; close: () => void }> {
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  const close = () => {
    video.onloadedmetadata = null;
    video.onerror = null;
    video.onseeked = null;
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(objectUrl);
  };
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = objectUrl;
  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(
        () => reject(new Error('동영상 메타데이터를 불러오는 데 시간이 초과되었습니다.')),
        10_000,
      );
      video.onloadedmetadata = () => {
        window.clearTimeout(timeout);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error('지원하지 않는 동영상 형식이거나 파일이 손상되었습니다.'));
      };
    });
  } catch (error) {
    close();
    throw error;
  }
  const durationSec =
    Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 1;
  return { video, durationSec, close };
}

export async function seekVideo(
  video: HTMLVideoElement,
  timeSec: number,
  timeoutMs = 1500,
): Promise<void> {
  await new Promise<void>((resolve) => {
    const timer = window.setTimeout(resolve, timeoutMs);
    video.onseeked = () => {
      window.clearTimeout(timer);
      resolve();
    };
    video.currentTime = timeSec;
  });
}

/**
 * Samples 12 evenly spaced frames from a user-uploaded HTML5 Video File in the browser
 * and runs the 360° quality audit (brightness, saturation, speed, missing sectors).
 */
export async function analyzeUploaded360Video(
  file: File,
): Promise<Video360AnalysisResult> {
  const { video: activeVideo, durationSec, close } = await openLocalVideo(file);
  let analysisCanvas: HTMLCanvasElement | null = null;
  let previewCanvas: HTMLCanvasElement | null = null;
  try {
    const sampleCount = 12;
    const analysisW = 160;
    const analysisH = 90;
    const previewW = 480;
    const previewH = 270;

    analysisCanvas = document.createElement('canvas');
    analysisCanvas.width = analysisW;
    analysisCanvas.height = analysisH;
    const aCtx = analysisCanvas.getContext('2d', { willReadFrequently: true });

    previewCanvas = document.createElement('canvas');
    previewCanvas.width = previewW;
    previewCanvas.height = previewH;
    const pCtx = previewCanvas.getContext('2d');

    if (!aCtx || !pCtx) {
      throw new Error('브라우저 Canvas 2D 컨텍스트를 초기화할 수 없습니다.');
    }

    const frames: RawFrameMetrics[] = [];
    let prevLuma: Float32Array | null = null;

    for (let i = 0; i < sampleCount; i += 1) {
      const targetTime = Math.min(
        Math.max(0.05, durationSec - 0.05),
        ((i + 0.5) / sampleCount) * durationSec,
      );

      await seekVideo(activeVideo, targetTime);

      aCtx.drawImage(activeVideo, 0, 0, analysisW, analysisH);
      const rgba = aCtx.getImageData(0, 0, analysisW, analysisH).data;
      const m = computeFrameMetrics(rgba, analysisW, analysisH, prevLuma);
      prevLuma = m.lumaBuffer;

      pCtx.drawImage(activeVideo, 0, 0, previewW, previewH);
      const previewDataUrl = previewCanvas.toDataURL('image/jpeg', 0.82);

      frames.push({
        brightness: m.brightness,
        saturation: m.saturation,
        sharpness: m.sharpness,
        motionDelta: m.motionDelta,
        previewDataUrl,
      });
    }

    return evaluateVideo360Metrics(durationSec, frames);
  } finally {
    close();
    if (analysisCanvas) {
      analysisCanvas.width = 0;
      analysisCanvas.height = 0;
    }
    if (previewCanvas) {
      previewCanvas.width = 0;
      previewCanvas.height = 0;
    }
  }
}
