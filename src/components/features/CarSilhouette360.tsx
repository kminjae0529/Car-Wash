'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, MoveHorizontal, RotateCw } from 'lucide-react';
import {
  angleIdToFrameIndex,
  findFrameIndexForAngle,
  getVehicleTurntableData,
} from '@/data/vehicle-photos';
import {
  getImageVehicleBounds,
  projectVehiclePartToScreen,
  renderProceduralDirtCanvas,
  type NormalizedBounds,
} from '@/lib/car-dirt-renderer';
import type { CarColorPreset, CarPhotoMap } from '@/lib/car-garage-storage';
import {
  getCachedRecoloredUrl,
  needsBodyPaintRecolorForImage,
  recolorCarImageToDataUrl,
} from '@/lib/car-paint-recolor';
import { CAR_PART_META, getPartDirtLevels } from '@/lib/dirt-analyzer';
import type {
  CarAngleId,
  CarPartId,
  DirtAnalysisResult,
  SurfaceMaterialId,
  VehicleSegment,
} from '@/types/wash';

export const ANGLE_ORDER: readonly CarAngleId[] = [
  'front',
  'right',
  'rear',
  'left',
] as const;

export const ANGLE_LABELS_KO: Record<CarAngleId, string> = {
  front: '전면 (0°)',
  right: '우측면 (90°)',
  rear: '후면 (180°)',
  left: '좌측면 (270°)',
};

export type DirtMetricKey =
  | 'dustLevel'
  | 'mudLevel'
  | 'waterSpotLevel'
  | 'bugLevel'
  | 'wheelDustLevel';

export interface DirtZoneMeta {
  key: DirtMetricKey;
  zoneKo: string;
  shortLabel: string;
  preferredAngle: CarAngleId;
  coords: Record<CarAngleId, { x: number; y: number }>;
}

export const DIRT_ZONE_METAS: readonly DirtZoneMeta[] = [
  {
    key: 'bugLevel',
    zoneKo: '전면 범퍼 · 그릴',
    shortLabel: '벌레자국',
    preferredAngle: 'front',
    coords: {
      front: { x: 46, y: 62 },
      right: { x: 24, y: 58 },
      rear: { x: 50, y: 56 },
      left: { x: 76, y: 58 },
    },
  },
  {
    key: 'mudLevel',
    zoneKo: '하단 도어 · 스커트',
    shortLabel: '진흙 튐',
    preferredAngle: 'right',
    coords: {
      front: { x: 28, y: 71 },
      right: { x: 50, y: 69 },
      rear: { x: 72, y: 71 },
      left: { x: 50, y: 69 },
    },
  },
  {
    key: 'wheelDustLevel',
    zoneKo: '휠 · 타이어',
    shortLabel: '휠 분진',
    preferredAngle: 'right',
    coords: {
      front: { x: 72, y: 70 },
      right: { x: 72, y: 70 },
      rear: { x: 28, y: 70 },
      left: { x: 28, y: 70 },
    },
  },
  {
    key: 'waterSpotLevel',
    zoneKo: '유리 · 루프',
    shortLabel: '물때',
    preferredAngle: 'front',
    coords: {
      front: { x: 50, y: 34 },
      right: { x: 48, y: 34 },
      rear: { x: 50, y: 35 },
      left: { x: 52, y: 34 },
    },
  },
  {
    key: 'dustLevel',
    zoneKo: '보닛 · 도장 전체',
    shortLabel: '먼지',
    preferredAngle: 'front',
    coords: {
      front: { x: 55, y: 48 },
      right: { x: 36, y: 49 },
      rear: { x: 50, y: 48 },
      left: { x: 64, y: 49 },
    },
  },
] as const;

const LEGACY_PART_MARKER_TEST_IDS: Partial<Record<CarPartId, string>> = {
  hood: 'dirt-zone-marker-dustLevel',
  door: 'dirt-zone-marker-mudLevel',
  glass: 'dirt-zone-marker-waterSpotLevel',
  bumper: 'dirt-zone-marker-bugLevel',
  wheel: 'dirt-zone-marker-wheelDustLevel',
};

const DEFAULT_STAGE_BOUNDS: NormalizedBounds = {
  minX: 0.12,
  maxX: 0.88,
  minY: 0.2,
  maxY: 0.82,
};

export interface CarSilhouette360Props {
  vehicleId: string;
  vehicleName: string;
  segment: VehicleSegment;
  color: CarColorPreset;
  materialId: SurfaceMaterialId;
  activeAngle: CarAngleId;
  onAngleChange: (angle: CarAngleId) => void;
  viewMode: 'model' | 'photos';
  photos: CarPhotoMap;
  dirt: DirtAnalysisResult;
  dirtSeed?: number;
  overridePhotoSrc?: string;
  highlightedDirtKey?: DirtMetricKey | null;
  selectedPart?: CarPartId | null;
  onSelectPart?: (partId: CarPartId) => void;
  showDirtMarkers?: boolean;
  onSelectDirtZone?: (key: DirtMetricKey) => void;
  onCarTap?: () => void;
  onQuickUploadPhoto?: () => void;
  isEditorOpen?: boolean;
  compact?: boolean;
  autoSpin?: boolean;
  frameIndex?: number;
  onFrameIndexChange?: (frameIndex: number) => void;
  studioTiltDeg?: number;
  onStudioTiltDegChange?: (tiltDeg: number) => void;
  stageTestId?: string;
  dirtBadgeTestId?: string;
  isWashing?: boolean;
  washSequenceId?: number;
}

export function CarSilhouette360({
  vehicleId,
  vehicleName,
  color,
  materialId,
  activeAngle,
  onAngleChange,
  viewMode,
  photos,
  dirt,
  dirtSeed = 42,
  overridePhotoSrc,
  highlightedDirtKey = null,
  selectedPart = null,
  onSelectPart,
  showDirtMarkers = true,
  onSelectDirtZone,
  onCarTap,
  onQuickUploadPhoto,
  isEditorOpen = false,
  compact = false,
  autoSpin = false,
  frameIndex: controlledFrameIndex,
  onFrameIndexChange,
  studioTiltDeg: controlledStudioTiltDeg,
  onStudioTiltDegChange,
  stageTestId,
  dirtBadgeTestId,
  isWashing = false,
  washSequenceId = 0,
}: CarSilhouette360Props) {
  const dragStartXRef = useRef<number | null>(null);
  const pointerDownXRef = useRef<number | null>(null);
  const movedPixelsRef = useRef<number>(0);
  const dirtCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageViewportRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const turntable = useMemo(
    () => getVehicleTurntableData(vehicleId),
    [vehicleId],
  );
  const isVr360 = turntable.mode === 'vr360' && turntable.frames.length > 1;

  // Smooth 20/18-frame index for 360° VR vehicles (supports controlled or local state)
  const [internalFrameIndex, setInternalFrameIndex] = useState<number>(
    turntable.defaultFrameIndex,
  );
  const [internalStudioTiltDeg, setInternalStudioTiltDeg] = useState<number>(0);

  const frameIndex =
    controlledFrameIndex !== undefined
      ? Math.max(0, Math.min(turntable.frames.length - 1, controlledFrameIndex))
      : internalFrameIndex;
  const studioTiltDeg =
    controlledStudioTiltDeg !== undefined
      ? controlledStudioTiltDeg
      : internalStudioTiltDeg;

  const updateFrameIndex = (nextIdx: number) => {
    if (onFrameIndexChange) {
      onFrameIndexChange(nextIdx);
    } else {
      setInternalFrameIndex(nextIdx);
    }
  };

  const updateStudioTiltDeg = (
    next: number | ((prev: number) => number),
  ) => {
    const resolved = typeof next === 'function' ? next(studioTiltDeg) : next;
    if (onStudioTiltDegChange) {
      onStudioTiltDegChange(resolved);
    } else {
      setInternalStudioTiltDeg(resolved);
    }
  };

  // Track previous props in state (React 19 recommended pattern instead of mutating refs during render)
  const [prevVehicleId, setPrevVehicleId] = useState<string>(vehicleId);
  const [prevActiveAngle, setPrevActiveAngle] = useState<CarAngleId>(activeAngle);

  if (prevVehicleId !== vehicleId) {
    setPrevVehicleId(vehicleId);
    setPrevActiveAngle(activeAngle);
    if (controlledFrameIndex === undefined) {
      setInternalFrameIndex(turntable.defaultFrameIndex);
    }
    if (controlledStudioTiltDeg === undefined) {
      setInternalStudioTiltDeg(0);
    }
  } else if (prevActiveAngle !== activeAngle) {
    setPrevActiveAngle(activeAngle);
    if (controlledFrameIndex === undefined) {
      if (isVr360) {
        setInternalFrameIndex(
          turntable.frames.length > 0
            ? findFrameIndexForAngle(turntable.frames, activeAngle)
            : angleIdToFrameIndex(
                activeAngle,
                turntable.frames.length,
                vehicleId,
              ),
        );
      } else {
        const tiltByAngle: Record<CarAngleId, number> = {
          front: 0,
          right: 12,
          rear: -14,
          left: -10,
        };
        setInternalStudioTiltDeg(tiltByAngle[activeAngle]);
      }
    }
  }

  // Preload all VR frames into memory for butter-smooth zero-flicker dragging
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    for (const frame of turntable.frames) {
      const preloadImg = new window.Image();
      preloadImg.src = frame.src;
    }
  }, [turntable.frames]);

  const advanceStep = (delta: number) => {
    if (viewMode === 'photos') {
      const idx = ANGLE_ORDER.indexOf(activeAngle);
      const nextAngle =
        ANGLE_ORDER[(idx + delta + ANGLE_ORDER.length) % ANGLE_ORDER.length] ??
        'front';
      setPrevActiveAngle(nextAngle);
      onAngleChange(nextAngle);
      return;
    }

    if (isVr360) {
      const total = turntable.frames.length;
      const nextIdx = (((frameIndex + delta) % total) + total) % total;
      const nextFrame = turntable.frames[nextIdx];
      if (nextFrame && nextFrame.angleGroup !== activeAngle) {
        setPrevActiveAngle(nextFrame.angleGroup);
        onAngleChange(nextFrame.angleGroup);
      }
      updateFrameIndex(nextIdx);
    } else {
      updateStudioTiltDeg((prev) =>
        Math.max(-20, Math.min(20, prev + delta * 3)),
      );
    }
  };

  // Smooth auto-spin (180ms per frame on 20-frame VR360 = fluid 3.6s full rotation!)
  useEffect(() => {
    if (!autoSpin) {
      return;
    }
    const intervalMs = viewMode === 'photos' ? 1400 : isVr360 ? 180 : 120;
    let dir = 1;
    const timer = window.setInterval(() => {
      if (viewMode === 'model' && !isVr360) {
        updateStudioTiltDeg((prev) => {
          if (prev >= 18) dir = -1;
          if (prev <= -18) dir = 1;
          return prev + dir * 2;
        });
      } else {
        advanceStep(1);
      }
    }, intervalMs);
    return () => window.clearInterval(timer);
  });

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    dragStartXRef.current = event.clientX;
    pointerDownXRef.current = event.clientX;
    movedPixelsRef.current = 0;
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) {
      return;
    }
    if (pointerDownXRef.current !== null) {
      movedPixelsRef.current = Math.max(
        movedPixelsRef.current,
        Math.abs(event.clientX - pointerDownXRef.current),
      );
    }
    const deltaX = event.clientX - dragStartXRef.current;
    if (viewMode === 'model' && !isVr360) {
      if (Math.abs(deltaX) >= 4) {
        updateStudioTiltDeg((prev) =>
          Math.max(-20, Math.min(20, prev + deltaX * 0.18)),
        );
        dragStartXRef.current = event.clientX;
      }
      return;
    }

    // Ultra-responsive 8px drag step on 360° VR feels completely free & fluid!
    const threshold = viewMode === 'photos' ? 42 : 8;
    if (Math.abs(deltaX) >= threshold) {
      const steps = Math.trunc(deltaX / threshold);
      advanceStep(steps);
      dragStartXRef.current = event.clientX;
    }
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const wasTap =
      pointerDownXRef.current !== null && movedPixelsRef.current < 6;
    dragStartXRef.current = null;
    pointerDownXRef.current = null;
    setIsDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (wasTap && onCarTap) {
      onCarTap();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      advanceStep(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      advanceStep(-1);
    }
  };

  const isMatte = materialId === 'matte-paint' || Boolean(color.isMatteDefault);

  const activeFrame =
    turntable.frames[frameIndex] ?? turntable.frames[0] ?? null;
  const userPhotoUrl = photos[activeAngle];

  const isCutoutMode =
    viewMode === 'model' &&
    (Boolean(overridePhotoSrc) || Boolean(activeFrame?.isCutout));
  const rawImageSrc =
    viewMode === 'photos'
      ? userPhotoUrl
      : (overridePhotoSrc ?? activeFrame?.src ?? null);

  const activeDegree = activeFrame?.degree ?? 0;
  const effectiveTiltDeg = isVr360 ? 0 : studioTiltDeg;
  const partDirt = useMemo(() => getPartDirtLevels(dirt), [dirt]);
  const hasAnyDirt = useMemo(() => {
    if (dirt.overallDirtScore > 0) return true;
    return Object.values(partDirt).some((v) => v > 0);
  }, [dirt.overallDirtScore, partDirt]);

  // Measure padded stage container so image, dirt canvas, and markers share exact aspect box
  const [stageViewportSize, setStageViewportSize] = useState<{
    width: number;
    height: number;
  }>({ width: 0, height: 0 });

  useEffect(() => {
    const el = stageViewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') {
      return;
    }
    const measure = () => {
      const styles = window.getComputedStyle(el);
      const padX =
        (Number.parseFloat(styles.paddingLeft) || 0) +
        (Number.parseFloat(styles.paddingRight) || 0);
      const padY =
        (Number.parseFloat(styles.paddingTop) || 0) +
        (Number.parseFloat(styles.paddingBottom) || 0);
      const width = Math.max(0, el.clientWidth - padX);
      const height = Math.max(0, el.clientHeight - padY);
      setStageViewportSize((prev) =>
        Math.abs(prev.width - width) < 1 && Math.abs(prev.height - height) < 1
          ? prev
          : { width, height },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isCutoutMode, compact]);

  // Track loaded image natural dimensions & vehicle silhouette bounds
  const [imageStageMeta, setImageStageMeta] = useState<{
    src: string;
    naturalWidth: number;
    naturalHeight: number;
    bounds: NormalizedBounds;
  } | null>(null);

  // Render procedural organic dirt onto canvas masked strictly to the car silhouette!
  useEffect(() => {
    const canvas = dirtCanvasRef.current;
    if (!rawImageSrc || !isCutoutMode) {
      return;
    }
    if (!hasAnyDirt && canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }

    let cancelled = false;
    const maskImg = new window.Image();
    maskImg.crossOrigin = 'anonymous';
    maskImg.onload = () => {
      if (cancelled) return;
      const targetW = maskImg.naturalWidth || 940;
      const targetH = maskImg.naturalHeight || 515;
      const detectedBounds = getImageVehicleBounds(maskImg);
      setImageStageMeta((prev) =>
        prev?.src === rawImageSrc &&
        prev.naturalWidth === targetW &&
        prev.naturalHeight === targetH
          ? prev
          : {
              src: rawImageSrc,
              naturalWidth: targetW,
              naturalHeight: targetH,
              bounds: detectedBounds,
            },
      );

      const activeCanvas = dirtCanvasRef.current;
      if (!activeCanvas) return;
      if (!hasAnyDirt) {
        if (!isWashing) {
          const ctx = activeCanvas.getContext('2d');
          ctx?.clearRect(0, 0, activeCanvas.width, activeCanvas.height);
        }
        return;
      }
      if (activeCanvas.width !== targetW || activeCanvas.height !== targetH) {
        activeCanvas.width = targetW;
        activeCanvas.height = targetH;
      }
      renderProceduralDirtCanvas(
        activeCanvas,
        maskImg,
        dirt,
        activeDegree,
        dirtSeed,
        {
          partDirt,
          tiltDeg: effectiveTiltDeg,
        },
      );
    };
    maskImg.src = rawImageSrc;
    return () => {
      cancelled = true;
    };
  }, [
    rawImageSrc,
    isCutoutMode,
    dirt,
    partDirt,
    hasAnyDirt,
    isWashing,
    activeDegree,
    frameIndex,
    effectiveTiltDeg,
    dirtSeed,
  ]);

  const recolorCacheKey = rawImageSrc
    ? `${rawImageSrc}|${color.id}|${isMatte ? 'm' : 'g'}`
    : '';

  // Zero-flash paint-only Canvas recoloring (retains last valid frame/color until next is ready!)
  const [stableDisplay, setStableDisplay] = useState<{
    vehicleId: string;
    key: string;
    src: string;
    didRecolor: boolean;
  } | null>(null);

  useEffect(() => {
    if (!isCutoutMode || !rawImageSrc || !recolorCacheKey) {
      return;
    }
    const cached = getCachedRecoloredUrl(recolorCacheKey);
    if (cached) {
      return;
    }

    let cancelled = false;
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      try {
        const needsRecolor = needsBodyPaintRecolorForImage(
          img,
          color.id,
          color.hex,
        );
        const resultUrl = needsRecolor
          ? recolorCarImageToDataUrl(img, color.hex, recolorCacheKey, isMatte)
          : rawImageSrc;
        if (!cancelled) {
          setStableDisplay({
            vehicleId,
            key: recolorCacheKey,
            src: resultUrl,
            didRecolor: needsRecolor,
          });
        }
      } catch {
        if (!cancelled) {
          setStableDisplay({
            vehicleId,
            key: recolorCacheKey,
            src: rawImageSrc,
            didRecolor: false,
          });
        }
      }
    };
    img.src = rawImageSrc;
    return () => {
      cancelled = true;
    };
  }, [
    isCutoutMode,
    rawImageSrc,
    recolorCacheKey,
    color.id,
    color.hex,
    isMatte,
    vehicleId,
  ]);

  // Background pre-warm remaining VR360 frames for zero-lag spinning across 20/18 frames
  const shouldPrewarmFrames =
    isCutoutMode &&
    isVr360 &&
    (color.id !== 'atlas-white' ||
      (stableDisplay?.vehicleId === vehicleId && stableDisplay.didRecolor));

  useEffect(() => {
    if (!shouldPrewarmFrames || typeof window === 'undefined') {
      return;
    }
    let cancelled = false;
    let timerId: number | null = null;
    const total = turntable.frames.length;
    let offset = 1;

    const processNext = () => {
      if (cancelled || offset >= total) {
        return;
      }
      // Alternating +offset / -offset radiates outward from current frame
      const stepOffset =
        offset % 2 === 1 ? Math.ceil(offset / 2) : -Math.floor(offset / 2);
      const targetIdx = (((frameIndex + stepOffset) % total) + total) % total;
      offset += 1;

      const frame = turntable.frames[targetIdx];
      if (!frame) {
        timerId = window.setTimeout(processNext, 10);
        return;
      }
      const key = `${frame.src}|${color.id}|${isMatte ? 'm' : 'g'}`;
      if (getCachedRecoloredUrl(key)) {
        timerId = window.setTimeout(processNext, 10);
        return;
      }

      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        try {
          if (needsBodyPaintRecolorForImage(img, color.id, color.hex)) {
            recolorCarImageToDataUrl(img, color.hex, key, isMatte);
          }
        } catch {
          // Ignore single prewarm failure
        }
        if (!cancelled) {
          timerId = window.setTimeout(processNext, 45);
        }
      };
      img.onerror = () => {
        if (!cancelled) {
          timerId = window.setTimeout(processNext, 45);
        }
      };
      img.src = frame.src;
    };

    timerId = window.setTimeout(processNext, 80);
    return () => {
      cancelled = true;
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [
    shouldPrewarmFrames,
    turntable.frames,
    frameIndex,
    color.id,
    color.hex,
    isMatte,
  ]);

  const cachedRecoloredSrc =
    isCutoutMode && recolorCacheKey
      ? getCachedRecoloredUrl(recolorCacheKey)
      : undefined;

  const displayedImageSrc = useMemo(() => {
    if (!rawImageSrc) return null;
    if (!isCutoutMode) return rawImageSrc;
    if (cachedRecoloredSrc) return cachedRecoloredSrc;
    if (stableDisplay?.key === recolorCacheKey) return stableDisplay.src;
    if (stableDisplay && stableDisplay.vehicleId === vehicleId) {
      return stableDisplay.src;
    }
    return rawImageSrc;
  }, [
    rawImageSrc,
    isCutoutMode,
    cachedRecoloredSrc,
    stableDisplay,
    recolorCacheKey,
    vehicleId,
  ]);

  const displayAngleLabel =
    viewMode === 'photos'
      ? ANGLE_LABELS_KO[activeAngle]
      : (activeFrame?.labelKo ?? ANGLE_LABELS_KO[activeAngle]);

  // Matte + real-time dirtiness filter
  const photoFilters: string[] = [];
  if (isMatte && viewMode === 'model') {
    photoFilters.push('contrast(0.94) saturate(0.88)');
  }
  if (dirt.overallDirtScore > 5) {
    const sat = Math.max(0.45, 1 - (dirt.dustLevel / 100) * 0.5);
    const con = Math.max(0.8, 1 - (dirt.dustLevel / 100) * 0.2);
    const sep = ((dirt.mudLevel / 100) * 0.3).toFixed(2);
    const bri = Math.max(0.8, 1 - (dirt.overallDirtScore / 100) * 0.16);
    photoFilters.push(
      `saturate(${sat.toFixed(2)}) contrast(${con.toFixed(2)}) sepia(${sep}) brightness(${bri.toFixed(2)})`,
    );
  }

  const studio3dTransform: React.CSSProperties | undefined =
    isCutoutMode && !isVr360
      ? {
          transform: `perspective(1100px) rotateY(${studioTiltDeg.toFixed(1)}deg)`,
          transition: isDragging ? 'none' : 'transform 240ms ease-out',
        }
      : undefined;

  // Aspect-ratio-matched inner stage box so <img>, <canvas>, and markers share exact pixel box
  const fittedStageStyle: React.CSSProperties | undefined = useMemo(() => {
    if (
      !isCutoutMode ||
      stageViewportSize.width <= 0 ||
      stageViewportSize.height <= 0
    ) {
      return undefined;
    }
    const nw = imageStageMeta?.naturalWidth || 940;
    const nh = imageStageMeta?.naturalHeight || 515;
    const imgAspect = nw / Math.max(1, nh);
    const boxAspect = stageViewportSize.width / stageViewportSize.height;
    let fittedW = stageViewportSize.width;
    let fittedH = stageViewportSize.height;
    if (boxAspect > imgAspect) {
      fittedH = stageViewportSize.height;
      fittedW = fittedH * imgAspect;
    } else {
      fittedW = stageViewportSize.width;
      fittedH = fittedW / imgAspect;
    }
    return {
      width: `${Math.max(1, Math.round(fittedW))}px`,
      height: `${Math.max(1, Math.round(fittedH))}px`,
    };
  }, [
    isCutoutMode,
    stageViewportSize.width,
    stageViewportSize.height,
    imageStageMeta?.naturalWidth,
    imageStageMeta?.naturalHeight,
  ]);

  const activeBounds =
    imageStageMeta && imageStageMeta.src === rawImageSrc
      ? imageStageMeta.bounds
      : (imageStageMeta?.bounds ?? DEFAULT_STAGE_BOUNDS);

  return (
    <div
      role="region"
      aria-label={`${vehicleName} 360도 차량 뷰 (${displayAngleLabel})`}
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      data-testid={
        stageTestId ?? (compact ? 'car-360-stage-compact' : 'car-360-stage')
      }
      data-dirt-score={dirt.overallDirtScore}
      data-active-angle={activeAngle}
      data-turntable-degree={activeDegree}
      className={`relative touch-none select-none overflow-hidden rounded-2xl border border-slate-200 outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
        isCutoutMode
          ? 'bg-gradient-to-b from-white via-slate-50 to-slate-100/90'
          : 'bg-slate-900'
      } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'} ${
        compact ? 'h-24' : 'h-72 sm:h-84'
      }`}
    >
      {/* Top-left Angle & Dirt Status Badges */}
      <div
        className={`pointer-events-none absolute z-30 flex flex-wrap items-center gap-1 ${
          compact ? 'top-1.5 left-1.5' : 'top-3 left-3 gap-1.5'
        }`}
      >
        {!compact ? (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold backdrop-blur-xs ${
              isCutoutMode
                ? 'border border-slate-200 bg-white/90 text-slate-800 shadow-xs'
                : 'bg-slate-950/75 text-slate-100'
            }`}
          >
            <RotateCw className="h-3 w-3 text-sky-600" aria-hidden="true" />
            {isVr360 ? `360° VR · ${displayAngleLabel}` : displayAngleLabel}
          </span>
        ) : null}
        {dirt.overallDirtScore > 0 ? (
          <span
            data-testid={
              dirtBadgeTestId ??
              (compact ? 'car-dirt-badge-compact' : 'car-dirt-badge')
            }
            className={`rounded-full font-bold backdrop-blur-xs ${
              compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
            } ${
              dirt.overallDirtScore > 65
                ? 'bg-amber-700 text-white'
                : 'bg-amber-100 text-amber-950'
            }`}
          >
            {compact
              ? `오염도 ${dirt.overallDirtScore}%`
              : `오염도 ${dirt.overallDirtScore}% · ${dirt.statusLabel}`}
          </span>
        ) : (
          <span
            data-testid={
              dirtBadgeTestId ??
              (compact ? 'car-dirt-badge-compact' : 'car-dirt-badge')
            }
            className={`rounded-full bg-emerald-600 font-bold text-white ${
              compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
            }`}
          >
            {compact ? '청결 100%' : '청결도 100% · 깨끗함'}
          </span>
        )}
      </div>

      {/* Naver-style Studio Turntable Floor Ring */}
      {isCutoutMode ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-5 z-0 flex flex-col items-center"
        >
          <svg viewBox="0 0 600 90" className="w-[88%] max-w-[560px]">
            <ellipse
              cx="300"
              cy="46"
              rx="255"
              ry="28"
              fill="rgba(148, 163, 184, 0.14)"
              stroke="rgba(148, 163, 184, 0.45)"
              strokeWidth="1.5"
              strokeDasharray="6 6"
            />
            <ellipse
              cx="300"
              cy="46"
              rx="185"
              ry="16"
              fill="rgba(15, 23, 42, 0.12)"
            />
          </svg>
        </div>
      ) : null}

      {/* Main Cutout Car or User Photo */}
      {displayedImageSrc ? (
        <div
          ref={stageViewportRef}
          className={`relative z-10 flex h-full w-full items-center justify-center ${
            isCutoutMode ? (compact ? 'px-2 py-1.5' : 'px-4 pt-6 pb-8') : ''
          }`}
        >
          <div
            className="relative flex h-full w-full shrink-0 items-center justify-center"
            style={{
              ...fittedStageStyle,
              ...studio3dTransform,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={displayedImageSrc}
              alt={`${vehicleName} ${displayAngleLabel} 360도 차량 이미지`}
              draggable={false}
              className={
                isCutoutMode
                  ? 'h-full w-full object-contain drop-shadow-[0_12px_18px_rgba(15,23,42,0.20)]'
                  : 'h-full w-full object-cover object-center'
              }
              style={{
                filter:
                  photoFilters.length > 0 ? photoFilters.join(' ') : undefined,
              }}
            />

            {/* Procedural Organic Canvas Dirt Overlay — locked 1:1 with aspect-matched image box */}
            {isCutoutMode && (hasAnyDirt || isWashing) ? (
              <canvas
                ref={dirtCanvasRef}
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 z-20 h-full w-full ${
                  isWashing ? 'animate-carwash-dirt-wipe' : ''
                }`}
              />
            ) : null}

            {/* User-uploaded photo dirt tint */}
            {!isCutoutMode && hasAnyDirt ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20"
                style={{
                  background: `linear-gradient(to top, rgba(68, 44, 24, ${(dirt.mudLevel / 100) * 0.65}) 0%, rgba(148, 134, 112, ${(dirt.dustLevel / 100) * 0.35}) 50%, transparent 100%)`,
                }}
              />
            ) : null}

            {/* Continuous 3D Projected Per-Part Hotspot Markers */}
            {!compact && showDirtMarkers ? (
              <div
                aria-label="차량 오염 부위 표시"
                data-testid="dirt-zone-markers-layer"
                className="pointer-events-none absolute inset-0 z-25"
              >
                {CAR_PART_META.map((partMeta) => {
                  const value = partDirt[partMeta.id];
                  const isHighlighted = selectedPart
                    ? selectedPart === partMeta.id
                    : highlightedDirtKey === partMeta.legacyMetricKey;
                  if (value < 15 && !isHighlighted) {
                    return null;
                  }

                  const projected = projectVehiclePartToScreen(
                    partMeta.id,
                    activeDegree,
                    activeBounds,
                    effectiveTiltDeg,
                  );
                  if (!projected.visible && !isHighlighted) {
                    return null;
                  }

                  const isSevere = value >= 60;
                  const markerOpacity = projected.visible
                    ? projected.opacity
                    : 0.42;
                  const legacyTestId = LEGACY_PART_MARKER_TEST_IDS[partMeta.id];

                  return (
                    <button
                      key={partMeta.id}
                      type="button"
                      data-testid={`dirt-part-marker-${partMeta.id}`}
                      data-highlighted={isHighlighted ? 'true' : 'false'}
                      aria-label={`${partMeta.labelKo} 오염도 ${value}% 선택`}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectPart?.(partMeta.id);
                        onSelectDirtZone?.(partMeta.legacyMetricKey);
                      }}
                      style={{
                        left: `${projected.xPercent.toFixed(2)}%`,
                        top: `${projected.yPercent.toFixed(2)}%`,
                        opacity: markerOpacity,
                      }}
                      className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 transition-transform ${
                        isHighlighted
                          ? 'z-30 scale-110'
                          : 'z-20 hover:scale-105'
                      }`}
                    >
                      <span className="relative flex items-center gap-1">
                        <span
                          className={`relative flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border-2 border-white shadow-md ${
                            isHighlighted
                              ? 'bg-rose-600'
                              : isSevere
                                ? 'bg-amber-600'
                                : 'bg-amber-500'
                          }`}
                        >
                          <span
                            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-70 ${
                              isHighlighted ? 'bg-rose-500' : 'bg-amber-500'
                            }`}
                          />
                        </span>
                        <span
                          data-testid={legacyTestId}
                          className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-extrabold shadow-sm backdrop-blur-xs ${
                            isHighlighted
                              ? 'border-rose-500 bg-rose-600 text-white'
                              : isSevere
                                ? 'border-amber-700/80 bg-amber-900/90 text-amber-50'
                                : 'border-amber-300 bg-white/95 text-amber-950'
                          }`}
                        >
                          {partMeta.shortLabelKo} · {value}%
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-2.5 bg-gradient-to-b from-slate-50 via-white to-slate-100 px-5 text-center text-slate-700">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
            <Camera className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-xs font-extrabold text-slate-900 sm:text-sm">
            {viewMode === 'photos'
              ? `${ANGLE_LABELS_KO[activeAngle]} 본인 차량 사진이 아직 등록되지 않았습니다.`
              : `${vehicleName} — 공식 360° 이미지 미제공 모델`}
          </p>
          <p className="max-w-sm text-[11px] leading-relaxed text-slate-500">
            단종 인기 차종 또는 공식 360° 미제공 모델입니다. 본인 차량 사진을
            직접 촬영하거나 업로드해 나만의 360° 가라지를 완성해 보세요!
          </p>
          {onQuickUploadPhoto ? (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onQuickUploadPhoto}
              data-testid="stage-quick-upload-btn"
              className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-sky-800"
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              내 차 사진 직접 촬영 / 업로드
            </button>
          ) : null}
        </div>
      )}

      {/* Automatic Car Wash Waterfall, Foam & Shine Reveal Overlay */}
      {isWashing && !compact ? (
        <div
          key={`carwash-overlay-${washSequenceId}`}
          aria-hidden="true"
          data-testid="car-wash-animation-overlay"
          className="pointer-events-none absolute inset-0 z-35 overflow-hidden rounded-2xl"
        >
          {/* High-pressure water curtain pouring from top to bottom */}
          <div className="animate-carwash-curtain absolute inset-0 bg-gradient-to-b from-sky-300/35 via-cyan-200/25 to-white/10" />

          {/* Sweeping Automatic Car Wash Nozzle Gantry Bar + Snow Foam Edge */}
          <div className="animate-carwash-gantry absolute inset-x-0 z-20">
            {/* Upper water spray mist trailing above the nozzle */}
            <div className="h-14 w-full bg-gradient-to-b from-transparent via-sky-200/35 to-sky-300/65" />
            {/* Metallic wash gantry nozzle bar */}
            <div className="relative flex h-2.5 w-full items-center justify-around bg-gradient-to-r from-slate-600 via-sky-300 to-slate-600 shadow-[0_2px_14px_rgba(14,165,233,0.7)]">
              {Array.from({ length: 9 }).map((_, idx) => (
                <span
                  key={idx}
                  className="h-2 w-2 rounded-full bg-white shadow-[0_0_8px_#38bdf8]"
                />
              ))}
            </div>
            {/* Foamy rinse wave right beneath the water jet */}
            <div className="h-7 w-full bg-gradient-to-b from-white/95 via-sky-100/75 to-transparent blur-[1px]" />
          </div>

          {/* Post-wash clean clearcoat diagonal shine sweep */}
          <div className="animate-carwash-shine absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/80 to-transparent opacity-0" />

          {/* Live wash status pill */}
          <div className="absolute right-3 bottom-12 z-30">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-600/95 px-3 py-1 text-xs font-extrabold text-white shadow-lg backdrop-blur-xs">
              💧 자동세차 고압수 헹굼 중...
            </span>
          </div>
        </div>
      ) : null}

      {/* Tap-to-edit floating hint badge on top-right */}
      {!compact && onCarTap ? (
        <div className="pointer-events-none absolute top-3 right-3 z-30">
          <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-white/92 px-2.5 py-1 text-[11px] font-bold text-sky-900 shadow-xs backdrop-blur-xs">
            {isEditorOpen
              ? '상태 수정 닫기 (터치)'
              : '차량 터치 → 내 차 상태 수정'}
          </span>
        </div>
      ) : null}

      {/* Interactive 360° Free-Rotation Scrubber Bar */}
      {!compact && viewMode === 'model' && isVr360 ? (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute inset-x-3 bottom-2 z-30 flex items-center gap-2.5 rounded-full border border-slate-200/90 bg-white/92 px-3 py-1 shadow-xs backdrop-blur-xs"
        >
          <span className="shrink-0 text-[11px] font-bold text-slate-700">
            360° 회전
          </span>
          <input
            type="range"
            min={0}
            max={Math.max(0, turntable.frames.length - 1)}
            value={frameIndex}
            aria-label="차량 360도 각도 조절"
            data-testid="car-360-scrubber"
            onChange={(e) => {
              const nextIdx = Number(e.target.value);
              const nextFrame = turntable.frames[nextIdx];
              if (nextFrame && nextFrame.angleGroup !== activeAngle) {
                setPrevActiveAngle(nextFrame.angleGroup);
                onAngleChange(nextFrame.angleGroup);
              }
              updateFrameIndex(nextIdx);
            }}
            className="h-1.5 flex-1 cursor-pointer accent-sky-600"
          />
          <span className="w-10 shrink-0 text-right text-[11px] font-extrabold text-sky-800">
            {activeDegree}°
          </span>
        </div>
      ) : !compact ? (
        <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-30 flex items-center justify-between text-[11px] font-semibold">
          <span
            className={isCutoutMode ? 'text-slate-600' : 'text-slate-200/90'}
          >
            {viewMode === 'model'
              ? `${vehicleName} · ${color.nameKo}`
              : `${vehicleName} · 내 차 등록 사진`}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              isCutoutMode
                ? 'border border-slate-200 bg-white/90 text-slate-700 shadow-xs'
                : 'bg-slate-950/70 text-slate-200'
            }`}
          >
            <MoveHorizontal
              className="h-3 w-3 text-sky-600"
              aria-hidden="true"
            />
            좌우 드래그 3D 각도 보기
          </span>
        </div>
      ) : null}
    </div>
  );
}
