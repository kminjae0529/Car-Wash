'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, MoveHorizontal, RotateCw } from 'lucide-react';
import { CarWashEffectCanvas } from '@/components/features/CarWashEffectCanvas';
import {
  angleIdToFrameIndex,
  findFrameIndexForAngle,
  getVehicleTurntableData,
  type TurntableFrame,
  type VehicleTurntableData,
} from '@/data/vehicle-photos';
import {
  getImageVehicleBounds,
  projectVehiclePartToScreen,
  renderProceduralDirtCanvas,
  type NormalizedBounds,
} from '@/lib/car-dirt-renderer';
import type { CarColorPreset, CarPhotoMap } from '@/lib/car-garage-storage';
import {
  getCachedRecoloredCanvas,
  getCanonicalBaseProfile,
  needsBodyPaintRecolorForImage,
  primeCanonicalBaseProfile,
  recolorCarImageToCanvas,
} from '@/lib/car-paint-recolor';
import { cn } from '@/lib/cn';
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

const MAX_SHARED_IMAGE_CACHE = 96;
const loadedImageCache = new Map<string, HTMLImageElement>();
const inflightImageLoads = new Map<string, Promise<HTMLImageElement>>();

function getLoadedSharedCarImage(src: string): HTMLImageElement | undefined {
  const cached = loadedImageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    loadedImageCache.delete(src);
    loadedImageCache.set(src, cached);
    return cached;
  }
  return undefined;
}

function loadSharedCarImage(
  src: string,
  priority: 'high' | 'low' | 'auto' = 'auto',
): Promise<HTMLImageElement> {
  const ready = getLoadedSharedCarImage(src);
  if (ready) {
    return Promise.resolve(ready);
  }
  const existingPromise = inflightImageLoads.get(src);
  if (existingPromise) {
    return existingPromise;
  }
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    if ('fetchPriority' in img) {
      img.fetchPriority = priority;
    }
    img.onload = () => {
      inflightImageLoads.delete(src);
      if (loadedImageCache.size >= MAX_SHARED_IMAGE_CACHE) {
        const oldestKey = loadedImageCache.keys().next().value;
        if (oldestKey !== undefined) {
          loadedImageCache.delete(oldestKey);
        }
      }
      loadedImageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => {
      inflightImageLoads.delete(src);
      reject(new Error(`Failed to load vehicle image: ${src}`));
    };
    img.src = src;
  });
  inflightImageLoads.set(src, promise);
  return promise;
}

export function resolveEffectiveVr360(
  turntable: VehicleTurntableData,
  overridePhotoSrc?: string,
): boolean {
  return (
    !overridePhotoSrc &&
    turntable.mode === 'vr360' &&
    turntable.frames.length > 1
  );
}

export function resolveCanonicalProfileKey(
  vehicleId: string,
  overridePhotoSrc?: string,
): string {
  return overridePhotoSrc
    ? `${vehicleId}:override:${overridePhotoSrc}`
    : vehicleId;
}

export function selectCanonicalReferenceFrame(
  turntable: VehicleTurntableData,
): TurntableFrame | null {
  if (turntable.frames.length === 0) {
    return null;
  }
  let bestSideFrame: TurntableFrame | null = null;
  let bestSideScore = Number.POSITIVE_INFINITY;
  for (const frame of turntable.frames) {
    const norm = ((frame.degree % 360) + 360) % 360;
    const inRightBand = norm >= 60 && norm <= 110;
    const inLeftBand = norm >= 250 && norm <= 300;
    if (inRightBand || inLeftBand) {
      const score = Math.min(Math.abs(norm - 75), Math.abs(norm - 285));
      if (score < bestSideScore) {
        bestSideScore = score;
        bestSideFrame = frame;
      }
    }
  }
  if (bestSideFrame) {
    return bestSideFrame;
  }
  const defaultFrame =
    turntable.frames[turntable.defaultFrameIndex] ?? turntable.frames[0] ?? null;
  if (defaultFrame && turntable.frames.length > 1) {
    const deg = ((defaultFrame.degree % 360) + 360) % 360;
    const nearFrontOrRear =
      deg <= 20 || deg >= 340 || Math.abs(deg - 180) <= 20;
    if (nearFrontOrRear) {
      const nonEndFrame = turntable.frames.find((frame) => {
        const d = ((frame.degree % 360) + 360) % 360;
        return d > 20 && d < 340 && Math.abs(d - 180) > 20;
      });
      if (nonEndFrame) {
        return nonEndFrame;
      }
    }
  }
  return defaultFrame;
}

export function buildRenderStateKey(params: {
  vehicleId: string;
  rawImageSrc: string;
  colorId: string;
  targetHex: string;
  accentHex?: string;
  isMatte: boolean;
  maxDimension?: number;
}): string {
  return [
    params.vehicleId,
    params.rawImageSrc,
    params.colorId,
    params.targetHex.toLowerCase(),
    (params.accentHex ?? '').toLowerCase(),
    params.isMatte ? 'm' : 'g',
    String(params.maxDimension ?? 0),
  ].join('|');
}

export function canReuseRenderedBuffer(
  renderedMeta: { vehicleId: string; rawImageSrc: string } | null | undefined,
  nextVehicleId: string,
  nextRawImageSrc: string | null | undefined,
): boolean {
  if (!renderedMeta || !nextRawImageSrc) {
    return false;
  }
  return (
    renderedMeta.vehicleId === nextVehicleId &&
    renderedMeta.rawImageSrc === nextRawImageSrc
  );
}

export function resolvePrewarmDecision(params: {
  isCutoutMode: boolean;
  isVr360: boolean;
  isMatte: boolean;
  needsRecolor: boolean;
}): boolean {
  return (
    params.isCutoutMode &&
    params.isVr360 &&
    (params.needsRecolor || params.isMatte)
  );
}

export function resolveStageContainerClass(options: {
  isCutoutMode: boolean;
  isDragging: boolean;
  compact: boolean;
  className?: string;
}): string {
  return cn(
    'relative touch-none select-none overflow-hidden rounded-2xl border border-slate-200 outline-none focus-visible:ring-2 focus-visible:ring-sky-500',
    options.isCutoutMode
      ? 'bg-gradient-to-b from-white via-slate-50 to-slate-100/90'
      : 'bg-slate-900',
    options.isDragging ? 'cursor-grabbing' : 'cursor-grab',
    options.compact ? 'h-24' : 'h-72 sm:h-84',
    options.className,
  );
}

function drawSourceToCanvas(
  canvas: HTMLCanvasElement,
  source: HTMLCanvasElement | HTMLImageElement,
  targetW: number,
  targetH: number,
): void {
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, targetW, targetH);
  ctx.drawImage(source, 0, 0, targetW, targetH);
}

function clearCanvas(canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx?.clearRect(0, 0, canvas.width, canvas.height);
}

function computeBoundedSize(
  natW: number,
  natH: number,
  maxDimension: number,
): { width: number; height: number } {
  const longest = Math.max(natW, natH);
  if (longest <= maxDimension || maxDimension <= 0) {
    return { width: natW, height: natH };
  }
  const scale = maxDimension / longest;
  return {
    width: Math.max(1, Math.round(natW * scale)),
    height: Math.max(1, Math.round(natH * scale)),
  };
}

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
  showStatusBadges?: boolean;
  onSelectDirtZone?: (key: DirtMetricKey) => void;
  onCarTap?: () => void;
  onQuickUploadPhoto?: () => void;
  isEditorOpen?: boolean;
  disableDragRotation?: boolean;
  cameraFocusPart?: CarPartId | null;
  onClearCameraFocus?: () => void;
  compact?: boolean;
  className?: string;
  autoSpin?: boolean;
  frameIndex?: number;
  onFrameIndexChange?: (frameIndex: number) => void;
  studioTiltDeg?: number;
  onStudioTiltDegChange?: (tiltDeg: number) => void;
  stageTestId?: string;
  dirtBadgeTestId?: string;
  isWashing?: boolean;
  washSequenceId?: number;
  interactive?: boolean;
}

const PART_CAMERA_TARGETS: Readonly<
  Record<CarPartId, { originX: string; originY: string; scale: number; label: string }>
> = {
  hood: { originX: '50%', originY: '52%', scale: 1.72, label: '본넷 확대 포커스' },
  bumper: { originX: '50%', originY: '72%', scale: 1.78, label: '전면 범퍼 확대 포커스' },
  wheel: { originX: '56%', originY: '74%', scale: 1.88, label: '휠 확대 포커스' },
  tire: { originX: '60%', originY: '78%', scale: 1.9, label: '타이어 확대 포커스' },
  door: { originX: '58%', originY: '58%', scale: 1.72, label: '도어 확대 포커스' },
  glass: { originX: '50%', originY: '36%', scale: 1.76, label: '유리 확대 포커스' },
  roof: { originX: '50%', originY: '26%', scale: 1.72, label: '루프·트렁크 확대 포커스' },
};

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
  showStatusBadges = true,
  onSelectDirtZone,
  onCarTap,
  onQuickUploadPhoto,
  isEditorOpen = false,
  disableDragRotation = false,
  cameraFocusPart = null,
  onClearCameraFocus,
  compact = false,
  className,
  autoSpin = false,
  frameIndex: controlledFrameIndex,
  onFrameIndexChange,
  studioTiltDeg: controlledStudioTiltDeg,
  onStudioTiltDegChange,
  stageTestId,
  dirtBadgeTestId,
  isWashing = false,
  washSequenceId = 0,
  interactive = true,
}: CarSilhouette360Props) {
  const dragStartXRef = useRef<number | null>(null);
  const pointerDownXRef = useRef<number | null>(null);
  const movedPixelsRef = useRef<number>(0);
  const paintCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dirtCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageViewportRef = useRef<HTMLDivElement | null>(null);
  const renderedMetaRef = useRef<{
    vehicleId: string;
    rawImageSrc: string;
    renderKey: string;
  } | null>(null);
  const spinDirRef = useRef<1 | -1>(1);
  const spinCallbackRef = useRef<() => void>(() => {});
  const [isDragging, setIsDragging] = useState(false);

  const turntable = useMemo(
    () => getVehicleTurntableData(vehicleId),
    [vehicleId],
  );
  const isVr360 = resolveEffectiveVr360(turntable, overridePhotoSrc);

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
  const [prevActiveAngle, setPrevActiveAngle] =
    useState<CarAngleId>(activeAngle);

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

  // Defer background VR frame preloading until after initial LCP hero frame settles
  useEffect(() => {
    if (typeof window === 'undefined' || turntable.frames.length <= 1) {
      return;
    }
    let cancelled = false;
    const backgroundFrames = turntable.frames.slice(1);
    const BATCH_SIZE = 4;

    const preloadBatches = async () => {
      for (let i = 0; i < backgroundFrames.length; i += BATCH_SIZE) {
        if (cancelled) return;
        const batch = backgroundFrames.slice(i, i + BATCH_SIZE);
        await Promise.allSettled(
          batch.map((frame) => loadSharedCarImage(frame.src, 'low')),
        );
      }
    };

    const idleWindow = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof idleWindow.requestIdleCallback === 'function') {
      const idleId = idleWindow.requestIdleCallback(
        () => {
          void preloadBatches();
        },
        { timeout: 600 },
      );
      return () => {
        cancelled = true;
        idleWindow.cancelIdleCallback?.(idleId);
      };
    }

    const timerId = window.setTimeout(() => {
      void preloadBatches();
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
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

  useEffect(() => {
    spinCallbackRef.current = () => {
      if (viewMode === 'model' && !isVr360) {
        updateStudioTiltDeg((prev) => {
          if (prev >= 18) spinDirRef.current = -1;
          if (prev <= -18) spinDirRef.current = 1;
          return prev + spinDirRef.current * 2;
        });
      } else {
        advanceStep(1);
      }
    };
  });

  // Smooth auto-spin (180ms per frame on 20-frame VR360 = fluid 3.6s full rotation!)
  useEffect(() => {
    if (!autoSpin) {
      return;
    }
    const intervalMs = viewMode === 'photos' ? 1400 : isVr360 ? 180 : 120;
    const timer = window.setInterval(() => {
      spinCallbackRef.current();
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [autoSpin, viewMode, isVr360]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (disableDragRotation) {
      return;
    }
    dragStartXRef.current = event.clientX;
    pointerDownXRef.current = event.clientX;
    movedPixelsRef.current = 0;
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (disableDragRotation || dragStartXRef.current === null) {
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

  const isMatte =
    materialId === 'matte-paint' || Boolean(color.isMatteDefault);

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

  const activeDegree = overridePhotoSrc ? 0 : (activeFrame?.degree ?? 0);
  const effectiveTiltDeg = isVr360 ? 0 : studioTiltDeg;
  const partDirt = useMemo(() => getPartDirtLevels(dirt), [dirt]);
  const hasAnyDirt = useMemo(() => {
    if (dirt.overallDirtScore > 0) return true;
    return Object.values(partDirt).some((v) => v > 0);
  }, [dirt.overallDirtScore, partDirt]);

  const canonicalProfileKey = resolveCanonicalProfileKey(
    vehicleId,
    overridePhotoSrc,
  );
  const canonicalRefFrame = useMemo(
    () => (isVr360 ? selectCanonicalReferenceFrame(turntable) : null),
    [isVr360, turntable],
  );
  const maxDimension = compact ? 480 : 1280;

  // Measure padded stage container so canvas, dirt canvas, and markers share exact aspect box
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

  const renderStateKey = rawImageSrc
    ? buildRenderStateKey({
        vehicleId,
        rawImageSrc,
        colorId: color.id,
        targetHex: color.hex,
        accentHex: color.accentHex,
        isMatte,
        maxDimension,
      })
    : '';

  const [activeRenderResult, setActiveRenderResult] = useState<{
    key: string;
    needsRecolor: boolean;
  }>({ key: '', needsRecolor: false });

  // Direct Canvas paint rendering (zero PNG toDataURL stall, zero stale-angle/OEM flash)
  useEffect(() => {
    if (!isCutoutMode || !rawImageSrc || !renderStateKey) {
      clearCanvas(paintCanvasRef.current);
      renderedMetaRef.current = null;
      return;
    }

    let cancelled = false;

    const commitMeta = (img: HTMLImageElement) => {
      const targetW = img.naturalWidth || 940;
      const targetH = img.naturalHeight || 515;
      const detectedBounds = getImageVehicleBounds(img);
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
    };

    const paintFromImage = (img: HTMLImageElement) => {
      const canvas = paintCanvasRef.current;
      if (!canvas) return;
      if (!getCanonicalBaseProfile(canonicalProfileKey)) {
        primeCanonicalBaseProfile(img, canonicalProfileKey);
      }
      const needsRecolor = needsBodyPaintRecolorForImage(
        img,
        color.id,
        color.hex,
        {
          isMatte,
          canonicalProfileKey,
          accentHex: color.accentHex,
        },
      );
      if (needsRecolor) {
        const resultCanvas = recolorCarImageToCanvas(
          img,
          color.hex,
          renderStateKey,
          {
            isMatte,
            accentHex: color.accentHex,
            canonicalProfileKey,
            maxDimension,
          },
        );
        if (resultCanvas.width > 0 && resultCanvas.height > 0) {
          drawSourceToCanvas(
            canvas,
            resultCanvas,
            resultCanvas.width,
            resultCanvas.height,
          );
        }
      } else {
        const natW = img.naturalWidth || img.width || 940;
        const natH = img.naturalHeight || img.height || 515;
        const { width: tw, height: th } = computeBoundedSize(
          natW,
          natH,
          maxDimension,
        );
        drawSourceToCanvas(canvas, img, tw, th);
      }
      renderedMetaRef.current = {
        vehicleId,
        rawImageSrc,
        renderKey: renderStateKey,
      };
      commitMeta(img);
      setActiveRenderResult((prev) =>
        prev.key === renderStateKey && prev.needsRecolor === needsRecolor
          ? prev
          : { key: renderStateKey, needsRecolor },
      );
    };

    const cachedCanvas = getCachedRecoloredCanvas(renderStateKey);
    if (
      cachedCanvas &&
      cachedCanvas.width > 0 &&
      cachedCanvas.height > 0 &&
      paintCanvasRef.current
    ) {
      drawSourceToCanvas(
        paintCanvasRef.current,
        cachedCanvas,
        cachedCanvas.width,
        cachedCanvas.height,
      );
      renderedMetaRef.current = {
        vehicleId,
        rawImageSrc,
        renderKey: renderStateKey,
      };
      setActiveRenderResult((prev) =>
        prev.key === renderStateKey && prev.needsRecolor
          ? prev
          : { key: renderStateKey, needsRecolor: true },
      );
      const cachedImg = getLoadedSharedCarImage(rawImageSrc);
      if (cachedImg) {
        commitMeta(cachedImg);
      } else {
        void loadSharedCarImage(rawImageSrc, 'high')
          .then((img) => {
            if (!cancelled) commitMeta(img);
          })
          .catch(() => {});
      }
      return () => {
        cancelled = true;
      };
    }

    // Clear stale canvas immediately when vehicleId or angle changes before async load
    if (!canReuseRenderedBuffer(renderedMetaRef.current, vehicleId, rawImageSrc)) {
      clearCanvas(paintCanvasRef.current);
      clearCanvas(dirtCanvasRef.current);
    }

    const needsCanonicalRefPrime =
      isVr360 &&
      Boolean(canonicalRefFrame) &&
      canonicalRefFrame?.src !== rawImageSrc &&
      !getCanonicalBaseProfile(canonicalProfileKey);

    if (needsCanonicalRefPrime && canonicalRefFrame) {
      const refLoaded = getLoadedSharedCarImage(canonicalRefFrame.src);
      if (refLoaded) {
        primeCanonicalBaseProfile(refLoaded, canonicalProfileKey);
      }
    }

    const loadedImg = getLoadedSharedCarImage(rawImageSrc);
    const canonicalReady =
      !isVr360 ||
      !canonicalRefFrame ||
      canonicalRefFrame.src === rawImageSrc ||
      Boolean(getCanonicalBaseProfile(canonicalProfileKey));

    if (loadedImg && canonicalReady) {
      try {
        paintFromImage(loadedImg);
      } catch {
        const natW = loadedImg.naturalWidth || 940;
        const natH = loadedImg.naturalHeight || 515;
        if (paintCanvasRef.current) {
          drawSourceToCanvas(paintCanvasRef.current, loadedImg, natW, natH);
        }
      }
      return () => {
        cancelled = true;
      };
    }

    const canonicalPrimePromise =
      needsCanonicalRefPrime && canonicalRefFrame
        ? loadSharedCarImage(canonicalRefFrame.src)
            .then((refImg) => {
              if (!cancelled) {
                primeCanonicalBaseProfile(refImg, canonicalProfileKey);
              }
            })
            .catch(() => null)
        : Promise.resolve(null);

    void Promise.all([loadSharedCarImage(rawImageSrc, 'high'), canonicalPrimePromise])
      .then(([img]) => {
        if (cancelled) return;
        try {
          paintFromImage(img);
        } catch {
          if (paintCanvasRef.current) {
            const natW = img.naturalWidth || 940;
            const natH = img.naturalHeight || 515;
            drawSourceToCanvas(paintCanvasRef.current, img, natW, natH);
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [
    isCutoutMode,
    rawImageSrc,
    renderStateKey,
    vehicleId,
    color.id,
    color.hex,
    color.accentHex,
    isMatte,
    canonicalProfileKey,
    canonicalRefFrame,
    isVr360,
    maxDimension,
  ]);

  // Render procedural organic dirt onto canvas using the shared image cache
  useEffect(() => {
    const canvas = dirtCanvasRef.current;
    if (!rawImageSrc || !isCutoutMode) {
      clearCanvas(canvas);
      return;
    }
    if (!hasAnyDirt) {
      if (!isWashing) {
        clearCanvas(canvas);
      }
      return;
    }

    let cancelled = false;
    const renderDirtWithImg = (maskImg: HTMLImageElement) => {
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

    const cachedImg = getLoadedSharedCarImage(rawImageSrc);
    if (cachedImg) {
      renderDirtWithImg(cachedImg);
      return () => {
        cancelled = true;
      };
    }

    clearCanvas(canvas);
    void loadSharedCarImage(rawImageSrc, 'high')
      .then((maskImg) => {
        renderDirtWithImg(maskImg);
      })
      .catch(() => {});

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

  // Background pre-warm remaining VR360 frames using bounded canvas cache (zero toDataURL stall)
  const shouldPrewarmFrames = resolvePrewarmDecision({
    isCutoutMode,
    isVr360,
    isMatte,
    needsRecolor:
      activeRenderResult.key === renderStateKey
        ? activeRenderResult.needsRecolor
        : false,
  });

  useEffect(() => {
    if (!shouldPrewarmFrames || typeof window === 'undefined') {
      return;
    }
    let cancelled = false;
    let timerId: number | null = null;
    let idleId: number | null = null;
    const total = Math.min(turntable.frames.length, 20);
    let offset = 1;

    const scheduleStep = (fn: () => void, delayMs: number) => {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(() => {
          if (!cancelled) fn();
        });
      } else {
        timerId = window.setTimeout(fn, delayMs);
      }
    };

    const processNext = () => {
      if (cancelled || offset >= total) {
        return;
      }
      const stepOffset =
        offset % 2 === 1 ? Math.ceil(offset / 2) : -Math.floor(offset / 2);
      const targetIdx =
        (((frameIndex + stepOffset) % turntable.frames.length) +
          turntable.frames.length) %
        turntable.frames.length;
      offset += 1;

      const frame = turntable.frames[targetIdx];
      if (!frame) {
        scheduleStep(processNext, 8);
        return;
      }
      const key = buildRenderStateKey({
        vehicleId,
        rawImageSrc: frame.src,
        colorId: color.id,
        targetHex: color.hex,
        accentHex: color.accentHex,
        isMatte,
        maxDimension,
      });
      if (getCachedRecoloredCanvas(key)) {
        scheduleStep(processNext, 8);
        return;
      }

      void loadSharedCarImage(frame.src, 'low')
        .then((img) => {
          if (cancelled) return;
          try {
            if (
              needsBodyPaintRecolorForImage(img, color.id, color.hex, {
                isMatte,
                canonicalProfileKey,
                accentHex: color.accentHex,
              })
            ) {
              recolorCarImageToCanvas(img, color.hex, key, {
                isMatte,
                accentHex: color.accentHex,
                canonicalProfileKey,
                maxDimension,
              });
            }
          } catch {
            // Ignore single prewarm failure
          }
          if (!cancelled) {
            scheduleStep(processNext, 24);
          }
        })
        .catch(() => {
          if (!cancelled) {
            scheduleStep(processNext, 24);
          }
        });
    };

    timerId = window.setTimeout(processNext, 60);
    return () => {
      cancelled = true;
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
      if (
        idleId !== null &&
        typeof window.cancelIdleCallback === 'function'
      ) {
        window.cancelIdleCallback(idleId);
      }
    };
  }, [
    shouldPrewarmFrames,
    turntable.frames,
    frameIndex,
    vehicleId,
    color.id,
    color.hex,
    color.accentHex,
    isMatte,
    canonicalProfileKey,
    maxDimension,
  ]);

  const displayAngleLabel =
    viewMode === 'photos'
      ? ANGLE_LABELS_KO[activeAngle]
      : overridePhotoSrc
        ? '연식 스튜디오 뷰'
        : (activeFrame?.labelKo ?? ANGLE_LABELS_KO[activeAngle]);

  // Real-time dirtiness filter only (matte is handled genuinely on body paint pixels!)
  const photoFilters: string[] = [];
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

  // Aspect-ratio-matched inner stage box so canvas, dirt canvas, and markers share exact pixel box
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
      : DEFAULT_STAGE_BOUNDS;

  const isCompactThumbnail =
    compact && Boolean(className?.includes('h-full'));

  const containerClassName = resolveStageContainerClass({
    isCutoutMode,
    isDragging,
    compact,
    className,
  });

  return (
    <div
      role={interactive ? 'region' : undefined}
      aria-label={
        interactive
          ? `${vehicleName} 360도 차량 뷰 (${displayAngleLabel})`
          : undefined
      }
      aria-hidden={interactive ? undefined : true}
      tabIndex={interactive ? 0 : undefined}
      onPointerDown={interactive ? handlePointerDown : undefined}
      onPointerMove={interactive ? handlePointerMove : undefined}
      onPointerUp={interactive ? handlePointerUp : undefined}
      onPointerCancel={interactive ? handlePointerUp : undefined}
      onKeyDown={interactive ? handleKeyDown : undefined}
      data-testid={
        stageTestId ?? (compact ? 'car-360-stage-compact' : 'car-360-stage')
      }
      data-dirt-score={dirt.overallDirtScore}
      data-active-angle={activeAngle}
      data-turntable-degree={activeDegree}
      className={containerClassName}
      data-view={isCutoutMode ? 'cutout' : 'photo'}
    >
      {/* Top-left Angle & Dirt Status Badges */}
      {showStatusBadges ? (
        <div
          className={`stage-caption pointer-events-none absolute z-30 flex flex-wrap items-center gap-1 ${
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
      ) : null}

      {/* Studio Turntable Floor Ring */}
      {isCutoutMode && compact ? (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 z-0 flex flex-col items-center ${
            isCompactThumbnail ? 'bottom-1' : 'bottom-5'
          }`}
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

      {/* Main Cutout Car Canvas or User Photo (with smooth camera gaze-tracking zoom) */}
      {rawImageSrc ? (
        <div
          ref={stageViewportRef}
          className={`camera-gaze-stage relative z-10 flex h-full w-full items-center justify-center ${
            isCutoutMode
              ? isCompactThumbnail
                ? 'px-1 py-0.5'
                : compact
                  ? 'px-2 py-1.5'
                  : 'px-4 pt-6 pb-8'
              : ''
          }`}
          style={(() => {
            if (compact || !cameraFocusPart) {
              return {
                transformOrigin: '50% 50%',
                transform: 'translate3d(0, 0, 0) scale(1)',
              };
            }
            const target = PART_CAMERA_TARGETS[cameraFocusPart];
            const projected = projectVehiclePartToScreen(
              cameraFocusPart,
              activeDegree,
              activeBounds,
              effectiveTiltDeg,
            );
            const ox = projected.visible
              ? Math.max(18, Math.min(82, projected.xPercent))
              : Number.parseFloat(target.originX);
            const oy = projected.visible
              ? Math.max(18, Math.min(82, projected.yPercent))
              : Number.parseFloat(target.originY);
            const panX = Math.max(-14, Math.min(14, (50 - ox) * 0.42));
            const panY = Math.max(-14, Math.min(14, (50 - oy) * 0.42));
            return {
              transformOrigin: `${ox.toFixed(1)}% ${oy.toFixed(1)}%`,
              transform: `translate3d(${panX.toFixed(1)}%, ${panY.toFixed(1)}%, 0) scale(${target.scale})`,
            };
          })()}
        >
          <div
            className={`relative flex h-full w-full shrink-0 items-center justify-center ${
              isEditorOpen && !compact && isCutoutMode
                ? 'wash-bay-car-grounded'
                : ''
            }`}
            style={{
              ...fittedStageStyle,
              ...studio3dTransform,
            }}
          >
            {isEditorOpen && !compact && isCutoutMode ? (
              <div className="wash-bay-tire-shadow" aria-hidden="true" />
            ) : null}
            {isCutoutMode ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={rawImageSrc}
                  alt={`${vehicleName} ${displayAngleLabel} 원본 컷아웃`}
                  draggable={false}
                  loading="eager"
                  decoding="async"
                  fetchPriority={compact ? 'auto' : 'high'}
                  className="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-0"
                />
                <canvas
                  ref={paintCanvasRef}
                  role="img"
                  aria-label={`${vehicleName} ${displayAngleLabel} 360도 차량 이미지`}
                  data-testid={
                    compact ? 'car-360-canvas-compact' : 'car-360-canvas'
                  }
                  className={`relative z-10 h-full w-full object-contain transition-transform duration-300 ease-out will-change-transform ${
                    compact
                      ? 'drop-shadow-[0_12px_18px_rgba(15,23,42,0.20)]'
                      : isEditorOpen
                        ? 'scale-[1.035] cursor-pointer drop-shadow-[0_22px_32px_rgba(255,90,31,0.22)] active:scale-[0.985]'
                        : 'cursor-pointer drop-shadow-[0_12px_18px_rgba(15,23,42,0.20)] hover:scale-[1.02] active:scale-[0.985]'
                  }`}
                  style={{
                    filter:
                      photoFilters.length > 0
                        ? photoFilters.join(' ')
                        : undefined,
                  }}
                />
              </>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={rawImageSrc}
                alt={`${vehicleName} ${displayAngleLabel} 360도 차량 이미지`}
                draggable={false}
                loading="eager"
                decoding="async"
                fetchPriority={compact ? 'auto' : 'high'}
                className="h-full w-full object-cover object-center"
                style={{
                  filter:
                    photoFilters.length > 0
                      ? photoFilters.join(' ')
                      : undefined,
                }}
              />
            )}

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
                  if (!isEditorOpen && value < 15 && !isHighlighted) {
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
                      data-clean={value === 0}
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
                            className={`absolute inline-flex h-full w-full rounded-full opacity-30 ${
                              isHighlighted ? 'bg-rose-500' : 'bg-amber-500'
                            }`}
                          />
                        </span>
                        <span
                          data-testid={legacyTestId}
                          className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-sm backdrop-blur-xs ${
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
          <p className="text-xs font-bold text-slate-900 sm:text-sm">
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

      {/* Organic Waterfall, Snow-Foam Bubbles, Splash Droplets & Diamond Sparkle Canvas */}
      {isWashing && !compact ? (
        <div
          key={`carwash-overlay-${washSequenceId}`}
          aria-hidden="true"
          data-testid="car-wash-animation-overlay"
          className="pointer-events-none absolute inset-0 z-35 overflow-hidden rounded-2xl"
        >
          <CarWashEffectCanvas sequenceId={washSequenceId} durationMs={2500} />

          {/* Post-rinse diagonal clearcoat gloss sweep */}
          <div className="animate-carwash-shine absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/75 to-transparent opacity-0" />
        </div>
      ) : null}

      {/* Tap-to-edit floating hint badge on top-right */}
      {!compact && onCarTap ? (
        <div className="sr-only">
          <span>
            {isEditorOpen
              ? '상태 수정 닫기 (터치)'
              : '차량 터치 → 내 차 상태 수정'}
          </span>
        </div>
      ) : null}

      {/* Camera Zoom Reset Pill when focusing on a specific car part */}
      {!compact && cameraFocusPart && onClearCameraFocus ? (
        <div className="absolute top-3 left-3 z-40 flex items-center gap-1.5">
          <span className="rounded-full bg-[#FF5A1F] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
            {PART_CAMERA_TARGETS[cameraFocusPart].label}
          </span>
          <button
            type="button"
            data-testid="camera-zoom-reset-btn"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onClearCameraFocus();
            }}
            className="rounded-full border border-white/25 bg-black/75 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm backdrop-blur-xs transition hover:bg-black"
          >
            전체 보기
          </button>
        </div>
      ) : null}

      {/* Interactive 360° Free-Rotation Scrubber Bar */}
      {!compact && viewMode === 'model' && isVr360 ? (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="rotation-bar"
        >
          <span className="shrink-0 text-sm font-semibold">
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
            className="h-6 min-w-0 flex-1 cursor-pointer"
          />
          <span className="w-10 shrink-0 text-right text-sm font-bold tabular-nums">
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
