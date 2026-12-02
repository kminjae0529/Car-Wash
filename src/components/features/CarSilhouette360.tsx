'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, MoveHorizontal, RotateCw } from 'lucide-react';
import {
  angleIdToFrameIndex,
  getVehicleTurntableData,
} from '@/data/vehicle-photos';
import { renderProceduralDirtCanvas } from '@/lib/car-dirt-renderer';
import type { CarColorPreset, CarPhotoMap } from '@/lib/car-garage-storage';
import {
  getCachedRecoloredUrl,
  recolorCarImageToDataUrl,
} from '@/lib/car-paint-recolor';
import type {
  CarAngleId,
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
  showDirtMarkers?: boolean;
  onSelectDirtZone?: (key: DirtMetricKey) => void;
  onCarTap?: () => void;
  onQuickUploadPhoto?: () => void;
  isEditorOpen?: boolean;
  compact?: boolean;
  autoSpin?: boolean;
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
  showDirtMarkers = true,
  onSelectDirtZone,
  onCarTap,
  onQuickUploadPhoto,
  isEditorOpen = false,
  compact = false,
  autoSpin = false,
}: CarSilhouette360Props) {
  const dragStartXRef = useRef<number | null>(null);
  const pointerDownXRef = useRef<number | null>(null);
  const movedPixelsRef = useRef<number>(0);
  const dirtCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const turntable = useMemo(
    () => getVehicleTurntableData(vehicleId),
    [vehicleId],
  );
  const isVr360 = turntable.mode === 'vr360' && turntable.frames.length > 1;

  // Smooth 20-frame index for 360° VR vehicles
  const [frameIndex, setFrameIndex] = useState<number>(
    turntable.defaultFrameIndex,
  );
  // Smooth 3D showroom tilt (-18°..+18°) for single-studio vehicles (zero abrupt flipping!)
  const [studioTiltDeg, setStudioTiltDeg] = useState<number>(0);

  // Track previous props in state (React 19 recommended pattern instead of mutating refs during render)
  const [prevVehicleId, setPrevVehicleId] = useState<string>(vehicleId);
  const [prevActiveAngle, setPrevActiveAngle] = useState<CarAngleId>(activeAngle);

  if (prevVehicleId !== vehicleId) {
    setPrevVehicleId(vehicleId);
    setPrevActiveAngle(activeAngle);
    setFrameIndex(turntable.defaultFrameIndex);
    setStudioTiltDeg(0);
  } else if (prevActiveAngle !== activeAngle) {
    setPrevActiveAngle(activeAngle);
    if (isVr360) {
      setFrameIndex(angleIdToFrameIndex(activeAngle, turntable.frames.length));
    } else {
      const tiltByAngle: Record<CarAngleId, number> = {
        front: 0,
        right: 12,
        rear: -14,
        left: -10,
      };
      setStudioTiltDeg(tiltByAngle[activeAngle]);
    }
  }

  // Preload all 20 VR frames into memory for butter-smooth zero-flicker dragging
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
      setFrameIndex(nextIdx);
      const nextFrame = turntable.frames[nextIdx];
      if (nextFrame && nextFrame.angleGroup !== activeAngle) {
        setPrevActiveAngle(nextFrame.angleGroup);
        onAngleChange(nextFrame.angleGroup);
      }
    } else {
      setStudioTiltDeg((prev) =>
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
        setStudioTiltDeg((prev) => {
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
        setStudioTiltDeg((prev) =>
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

  const isCutoutMode = viewMode === 'model' && (Boolean(overridePhotoSrc) || Boolean(activeFrame?.isCutout));
  const rawImageSrc =
    viewMode === 'photos'
      ? userPhotoUrl
      : (overridePhotoSrc ?? activeFrame?.src ?? null);

  // Render procedural organic dirt onto canvas masked strictly to the car silhouette!
  useEffect(() => {
    const canvas = dirtCanvasRef.current;
    if (!canvas || !rawImageSrc || !isCutoutMode) {
      return;
    }
    if (dirt.overallDirtScore <= 0) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    let cancelled = false;
    const maskImg = new window.Image();
    maskImg.crossOrigin = 'anonymous';
    maskImg.onload = () => {
      if (cancelled || !dirtCanvasRef.current) return;
      const targetW = maskImg.naturalWidth || 940;
      const targetH = maskImg.naturalHeight || 515;
      if (
        dirtCanvasRef.current.width !== targetW ||
        dirtCanvasRef.current.height !== targetH
      ) {
        dirtCanvasRef.current.width = targetW;
        dirtCanvasRef.current.height = targetH;
      }
      renderProceduralDirtCanvas(
        dirtCanvasRef.current,
        maskImg,
        dirt,
        activeAngle,
        dirtSeed,
      );
    };
    maskImg.src = rawImageSrc;
    return () => {
      cancelled = true;
    };
  }, [rawImageSrc, isCutoutMode, dirt, activeAngle, dirtSeed]);

  const needsBodyPaintRecolor =
    isCutoutMode && Boolean(rawImageSrc) && color.id !== 'atlas-white';
  const recolorCacheKey = rawImageSrc
    ? `${rawImageSrc}|${color.id}|${isMatte ? 'm' : 'g'}`
    : '';

  // Paint-only Canvas recoloring (wheels, tires, glass, lights remain 100% untouched!)
  const [recoloredEntry, setRecoloredEntry] = useState<{
    key: string;
    url: string;
  } | null>(null);

  useEffect(() => {
    if (!needsBodyPaintRecolor || !rawImageSrc) {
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
        const dataUrl = recolorCarImageToDataUrl(
          img,
          color.hex,
          recolorCacheKey,
          isMatte,
        );
        if (!cancelled) {
          setRecoloredEntry({ key: recolorCacheKey, url: dataUrl });
        }
      } catch {
        // Fallback to raw image if canvas fails
      }
    };
    img.src = rawImageSrc;
    return () => {
      cancelled = true;
    };
  }, [needsBodyPaintRecolor, rawImageSrc, recolorCacheKey, color.hex, isMatte]);

  const displayedImageSrc = needsBodyPaintRecolor
    ? (getCachedRecoloredUrl(recolorCacheKey) ??
      (recoloredEntry?.key === recolorCacheKey
        ? recoloredEntry.url
        : rawImageSrc))
    : rawImageSrc;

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
      data-testid={compact ? 'car-360-stage-compact' : 'car-360-stage'}
      data-dirt-score={dirt.overallDirtScore}
      data-active-angle={activeAngle}
      data-turntable-degree={activeFrame?.degree ?? 0}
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
            data-testid={compact ? 'car-dirt-badge-compact' : 'car-dirt-badge'}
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
            data-testid={compact ? 'car-dirt-badge-compact' : 'car-dirt-badge'}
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
          className={`relative z-10 flex h-full w-full items-center justify-center ${
            isCutoutMode ? 'px-4 pt-6 pb-8' : ''
          }`}
          style={studio3dTransform}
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

          {/* Procedural Organic Canvas Dirt Overlay — clipped strictly to car alpha */}
          {isCutoutMode && dirt.overallDirtScore > 0 ? (
            <canvas
              ref={dirtCanvasRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 top-6 bottom-8 z-20 h-[calc(100%-3.5rem)] w-[calc(100%-2rem)] object-contain"
            />
          ) : null}

          {/* User-uploaded photo dirt tint */}
          {!isCutoutMode && dirt.overallDirtScore > 0 ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20"
              style={{
                background: `linear-gradient(to top, rgba(68, 44, 24, ${(dirt.mudLevel / 100) * 0.65}) 0%, rgba(148, 134, 112, ${(dirt.dustLevel / 100) * 0.35}) 50%, transparent 100%)`,
              }}
            />
          ) : null}

          {/* Interactive Dirt Zone Hotspot Markers showing WHERE the car is dirty */}
          {!compact && showDirtMarkers ? (
            <div
              aria-label="차량 오염 부위 표시"
              data-testid="dirt-zone-markers-layer"
              className="pointer-events-none absolute inset-0 z-25"
            >
              {DIRT_ZONE_METAS.map((zone) => {
                const value = dirt[zone.key];
                const isHighlighted = highlightedDirtKey === zone.key;
                if (value < 15 && !isHighlighted) {
                  return null;
                }
                const pos = zone.coords[activeAngle];
                const isSevere = value >= 60;
                return (
                  <button
                    key={zone.key}
                    type="button"
                    data-testid={`dirt-zone-marker-${zone.key}`}
                    data-highlighted={isHighlighted ? 'true' : 'false'}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectDirtZone?.(zone.key);
                    }}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 transition-transform ${
                      isHighlighted ? 'z-30 scale-110' : 'z-20 hover:scale-105'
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
                        className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-extrabold shadow-sm backdrop-blur-xs ${
                          isHighlighted
                            ? 'border-rose-500 bg-rose-600 text-white'
                            : isSevere
                              ? 'border-amber-700/80 bg-amber-900/90 text-amber-50'
                              : 'border-amber-300 bg-white/95 text-amber-950'
                        }`}
                      >
                        {zone.zoneKo} · {zone.shortLabel} {value}%
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}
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

      {/* Tap-to-edit floating hint badge on top-right */}
      {!compact && onCarTap ? (
        <div className="pointer-events-none absolute top-3 right-3 z-30">
          <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-white/92 px-2.5 py-1 text-[11px] font-bold text-sky-900 shadow-xs backdrop-blur-xs">
            {isEditorOpen ? '상태 수정 닫기 (터치)' : '차량 터치 → 내 차 상태 수정'}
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
              setFrameIndex(nextIdx);
              const nextFrame = turntable.frames[nextIdx];
              if (nextFrame && nextFrame.angleGroup !== activeAngle) {
                setPrevActiveAngle(nextFrame.angleGroup);
                onAngleChange(nextFrame.angleGroup);
              }
            }}
            className="h-1.5 flex-1 cursor-pointer accent-sky-600"
          />
          <span className="w-10 shrink-0 text-right text-[11px] font-extrabold text-sky-800">
            {activeFrame?.degree ?? 0}°
          </span>
        </div>
      ) : !compact ? (
        <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-30 flex items-center justify-between text-[11px] font-semibold">
          <span
            className={
              isCutoutMode ? 'text-slate-600' : 'text-slate-200/90'
            }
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
            <MoveHorizontal className="h-3 w-3 text-sky-600" aria-hidden="true" />
            좌우 드래그 3D 각도 보기
          </span>
        </div>
      ) : null}
    </div>
  );
}
