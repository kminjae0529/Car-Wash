'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Camera, RotateCw } from 'lucide-react';
import type { CarColorPreset, CarPhotoMap } from '@/lib/car-garage-storage';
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

export interface CarSilhouette360Props {
  vehicleName: string;
  segment: VehicleSegment;
  color: CarColorPreset;
  materialId: SurfaceMaterialId;
  activeAngle: CarAngleId;
  onAngleChange: (angle: CarAngleId) => void;
  viewMode: 'model' | 'photos';
  photos: CarPhotoMap;
  dirt: DirtAnalysisResult;
  compact?: boolean;
  autoSpin?: boolean;
}

function getBodyDimensions(segment: VehicleSegment): {
  roofHeight: number;
  hoodSlope: number;
  groundClearance: number;
  widthScale: number;
  rearType: 'trunk' | 'hatch' | 'van';
} {
  switch (segment) {
    case 'suv':
      return {
        roofHeight: 54,
        hoodSlope: 18,
        groundClearance: 18,
        widthScale: 1.06,
        rearType: 'hatch',
      };
    case 'rv':
      return {
        roofHeight: 44,
        hoodSlope: 12,
        groundClearance: 16,
        widthScale: 1.1,
        rearType: 'van',
      };
    case 'ev':
      return {
        roofHeight: 62,
        hoodSlope: 28,
        groundClearance: 14,
        widthScale: 1.04,
        rearType: 'hatch',
      };
    case 'luxury':
      return {
        roofHeight: 66,
        hoodSlope: 22,
        groundClearance: 11,
        widthScale: 1.05,
        rearType: 'trunk',
      };
    case 'sedan':
    default:
      return {
        roofHeight: 68,
        hoodSlope: 24,
        groundClearance: 12,
        widthScale: 1,
        rearType: 'trunk',
      };
  }
}

export function CarSilhouette360({
  vehicleName,
  segment,
  color,
  materialId,
  activeAngle,
  onAngleChange,
  viewMode,
  photos,
  dirt,
  compact = false,
  autoSpin = false,
}: CarSilhouette360Props) {
  const uid = useId().replace(/:/g, '');
  const dragStartXRef = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!autoSpin) {
      return;
    }
    const timer = window.setInterval(() => {
      const idx = ANGLE_ORDER.indexOf(activeAngle);
      const nextAngle = ANGLE_ORDER[(idx + 1) % ANGLE_ORDER.length] ?? 'front';
      onAngleChange(nextAngle);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [activeAngle, autoSpin, onAngleChange]);

  const stepAngle = (delta: number) => {
    const idx = ANGLE_ORDER.indexOf(activeAngle);
    const nextIdx = (idx + delta + ANGLE_ORDER.length) % ANGLE_ORDER.length;
    const next = ANGLE_ORDER[nextIdx];
    if (next) {
      onAngleChange(next);
    }
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    dragStartXRef.current = event.clientX;
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) {
      return;
    }
    const deltaX = event.clientX - dragStartXRef.current;
    if (Math.abs(deltaX) >= 48) {
      stepAngle(deltaX > 0 ? 1 : -1);
      dragStartXRef.current = event.clientX;
    }
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    dragStartXRef.current = null;
    setIsDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepAngle(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepAngle(-1);
    }
  };

  const isMatte = materialId === 'matte-paint' || Boolean(color.isMatteDefault);
  const dims = getBodyDimensions(segment);
  const dustOpacity = Math.min(0.62, (dirt.dustLevel / 100) * 0.62);
  const mudOpacity = Math.min(0.88, (dirt.mudLevel / 100) * 0.88);
  const waterSpotOpacity = Math.min(0.75, (dirt.waterSpotLevel / 100) * 0.75);
  const bugOpacity = Math.min(0.85, (dirt.bugLevel / 100) * 0.85);
  const wheelDustOpacity = Math.min(0.82, (dirt.wheelDustLevel / 100) * 0.82);

  const activePhotoUrl = photos[activeAngle];

  return (
    <div
      role="region"
      aria-label={`${vehicleName} 360도 차량 뷰 (${ANGLE_LABELS_KO[activeAngle]})`}
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      data-testid={compact ? 'car-360-stage-compact' : 'car-360-stage'}
      data-dirt-score={dirt.overallDirtScore}
      data-active-angle={activeAngle}
      className={`relative select-none overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      } ${compact ? 'h-36' : 'h-64 sm:h-72'}`}
    >
      {/* Studio floor turntable ring */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 bottom-4 h-10 rounded-full border border-sky-400/25 bg-sky-400/5 blur-[0.5px]"
      />

      {/* Angle & Dirt status pill */}
      <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/75 px-2.5 py-1 text-[11px] font-bold text-slate-100 backdrop-blur-xs">
          <RotateCw className="h-3 w-3 text-sky-400" aria-hidden="true" />
          {ANGLE_LABELS_KO[activeAngle]}
        </span>
        {dirt.overallDirtScore > 0 ? (
          <span
            data-testid={compact ? 'car-dirt-badge-compact' : 'car-dirt-badge'}
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold backdrop-blur-xs ${
              dirt.overallDirtScore > 65
                ? 'bg-amber-900/85 text-amber-100'
                : 'bg-slate-800/85 text-amber-200'
            }`}
          >
            오염도 {dirt.overallDirtScore}% · {dirt.statusLabel}
          </span>
        ) : (
          <span
            data-testid={compact ? 'car-dirt-badge-compact' : 'car-dirt-badge'}
            className="rounded-full bg-emerald-900/80 px-2.5 py-1 text-[11px] font-bold text-emerald-100 backdrop-blur-xs"
          >
            청결도 100% · 깨끗함
          </span>
        )}
      </div>

      {/* View mode: User 4-angle 360 photos */}
      {viewMode === 'photos' ? (
        activePhotoUrl ? (
          <div className="relative flex h-full w-full items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activePhotoUrl}
              alt={`${vehicleName} ${ANGLE_LABELS_KO[activeAngle]} 사진`}
              draggable={false}
              className="h-full w-full object-cover"
              style={{
                filter:
                  dirt.overallDirtScore > 15
                    ? `saturate(${Math.max(0.55, 1 - dirt.dustLevel / 220)}) contrast(${Math.max(0.84, 1 - dirt.dustLevel / 350)}) sepia(${(dirt.mudLevel / 100) * 0.25})`
                    : undefined,
              }}
            />
            {dirt.overallDirtScore > 10 ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background: `linear-gradient(to top, rgba(92, 64, 38, ${mudOpacity * 0.55}) 0%, rgba(148, 134, 112, ${dustOpacity * 0.32}) 45%, transparent 100%)`,
                }}
              />
            ) : null}
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-slate-300">
            <Camera className="h-8 w-8 text-sky-400/80" aria-hidden="true" />
            <p className="text-xs font-semibold sm:text-sm">
              {ANGLE_LABELS_KO[activeAngle]} 사진이 아직 등록되지 않았습니다.
            </p>
            <p className="text-[11px] text-slate-400">
              오른쪽 4방면 사진 슬롯에서 촬영하거나 업로드하면 360° 위젯에 표시됩니다.
            </p>
          </div>
        )
      ) : (
        /* View mode: Dynamic Segment SVG 360 Silhouette + Real-Time Dirt Layers */
        <div className="flex h-full w-full items-center justify-center px-4 pt-6 pb-4">
          <svg
            viewBox="0 0 420 210"
            className="h-full w-full max-w-[420px] drop-shadow-[0_14px_20px_rgba(0,0,0,0.55)]"
            role="img"
            aria-label={`${vehicleName} ${color.nameKo} ${ANGLE_LABELS_KO[activeAngle]} 외형`}
          >
            <defs>
              <linearGradient
                id={`paint-${uid}`}
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <stop offset="0%" stopColor={color.hex} />
                <stop offset="55%" stopColor={color.hex} />
                <stop offset="100%" stopColor={color.accentHex} />
              </linearGradient>
              <linearGradient
                id={`gloss-${uid}`}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#ffffff" stopOpacity={isMatte ? 0.08 : 0.42} />
                <stop offset="45%" stopColor="#ffffff" stopOpacity={isMatte ? 0.02 : 0.08} />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.16" />
              </linearGradient>
              <linearGradient
                id={`glass-${uid}`}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
                <stop offset="50%" stopColor="#0f172a" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#1e293b" stopOpacity="0.95" />
              </linearGradient>
              <radialGradient id={`mud-${uid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#5c3d22" stopOpacity="0.95" />
                <stop offset="70%" stopColor="#7c5634" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#7c5634" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Ground shadow */}
            <ellipse cx="210" cy="182" rx="158" ry="12" fill="rgba(0,0,0,0.45)" />

            {/* SIDE VIEW (right or left) */}
            {activeAngle === 'right' || activeAngle === 'left' ? (
              <g
                transform={
                  activeAngle === 'left' ? 'translate(420, 0) scale(-1, 1)' : undefined
                }
              >
                {/* Main side body */}
                <path
                  d={
                    dims.rearType === 'van'
                      ? `M 58 ${168 - dims.groundClearance} L 54 ${dims.roofHeight + 22} Q 60 ${dims.roofHeight} 86 ${dims.roofHeight} L 265 ${dims.roofHeight} Q 305 ${dims.roofHeight} 334 ${dims.roofHeight + 40} L 366 ${dims.roofHeight + 52} Q 378 ${dims.roofHeight + 60} 376 ${168 - dims.groundClearance} Z`
                      : dims.rearType === 'hatch'
                        ? `M 54 ${168 - dims.groundClearance} L 62 ${dims.roofHeight + 30} Q 82 ${dims.roofHeight} 118 ${dims.roofHeight} L 245 ${dims.roofHeight} Q 290 ${dims.roofHeight} 325 ${dims.roofHeight + 38} L 368 ${dims.roofHeight + 50} Q 380 ${dims.roofHeight + 58} 376 ${168 - dims.groundClearance} Z`
                        : `M 48 ${168 - dims.groundClearance} L 52 ${dims.roofHeight + 38} L 96 ${dims.roofHeight + 32} Q 132 ${dims.roofHeight} 166 ${dims.roofHeight} L 248 ${dims.roofHeight} Q 290 ${dims.roofHeight} 324 ${dims.roofHeight + 38} L 370 ${dims.roofHeight + 48} Q 382 ${dims.roofHeight + 56} 378 ${168 - dims.groundClearance} Z`
                  }
                  fill={`url(#paint-${uid})`}
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="1.5"
                />

                {/* Gloss / matte reflection overlay */}
                <path
                  d={`M 70 ${dims.roofHeight + 48} L 360 ${dims.roofHeight + 48} L 352 ${dims.roofHeight + 62} L 66 ${dims.roofHeight + 62} Z`}
                  fill={`url(#gloss-${uid})`}
                />

                {/* Side Windows */}
                <path
                  d={
                    dims.rearType === 'van'
                      ? `M 78 ${dims.roofHeight + 36} L 86 ${dims.roofHeight + 10} L 256 ${dims.roofHeight + 10} L 310 ${dims.roofHeight + 36} Z`
                      : dims.rearType === 'hatch'
                        ? `M 92 ${dims.roofHeight + 36} L 122 ${dims.roofHeight + 10} L 240 ${dims.roofHeight + 10} L 302 ${dims.roofHeight + 36} Z`
                        : `M 118 ${dims.roofHeight + 36} L 166 ${dims.roofHeight + 10} L 244 ${dims.roofHeight + 10} L 302 ${dims.roofHeight + 36} Z`
                  }
                  fill={`url(#glass-${uid})`}
                  stroke="rgba(148,163,184,0.35)"
                  strokeWidth="1"
                />

                {/* Headlight & Taillight */}
                <rect
                  x="352"
                  y={dims.roofHeight + 52}
                  width="22"
                  height="9"
                  rx="4"
                  fill="#e0f2fe"
                />
                <rect
                  x="52"
                  y={dims.roofHeight + 44}
                  width="18"
                  height="9"
                  rx="3"
                  fill="#ef4444"
                />

                {/* Dirt Layer 1: Dust Haze over body */}
                {dustOpacity > 0.02 ? (
                  <rect
                    x="48"
                    y={dims.roofHeight}
                    width="334"
                    height={170 - dims.roofHeight}
                    rx="28"
                    fill="#b8a890"
                    fillOpacity={dustOpacity * 0.42}
                  />
                ) : null}

                {/* Dirt Layer 2: Lower-body Mud Splatters */}
                {mudOpacity > 0.05 ? (
                  <g opacity={mudOpacity}>
                    <ellipse cx="145" cy="154" rx="26" ry="8" fill={`url(#mud-${uid})`} />
                    <ellipse cx="215" cy="158" rx="38" ry="10" fill={`url(#mud-${uid})`} />
                    <ellipse cx="285" cy="154" rx="24" ry="8" fill={`url(#mud-${uid})`} />
                    <circle cx="176" cy="145" r="4" fill="#6b4423" />
                    <circle cx="242" cy="143" r="5" fill="#5c3d22" />
                    <circle cx="262" cy="149" r="3" fill="#7c5634" />
                    <circle cx="192" cy="149" r="3.5" fill="#6b4423" />
                  </g>
                ) : null}

                {/* Dirt Layer 3: Water Spots on windows/roof */}
                {waterSpotOpacity > 0.05 ? (
                  <g opacity={waterSpotOpacity} fill="none" stroke="#e2e8f0" strokeWidth="1.2">
                    <circle cx="160" cy={dims.roofHeight + 22} r="3.5" />
                    <circle cx="182" cy={dims.roofHeight + 26} r="2.5" />
                    <circle cx="208" cy={dims.roofHeight + 20} r="4" />
                    <circle cx="236" cy={dims.roofHeight + 25} r="3" />
                    <circle cx="268" cy={dims.roofHeight + 24} r="2.5" />
                  </g>
                ) : null}

                {/* Wheels + Brake Dust Layer */}
                {[118, 308].map((cx) => (
                  <g key={cx}>
                    <circle cx={cx} cy="160" r="26" fill="#0f172a" stroke="#334155" strokeWidth="3" />
                    <circle cx={cx} cy="160" r="15" fill="#94a3b8" />
                    <circle cx={cx} cy="160" r="6" fill="#334155" />
                    {wheelDustOpacity > 0.05 ? (
                      <circle
                        cx={cx}
                        cy="160"
                        r="16"
                        fill="#3b2618"
                        fillOpacity={wheelDustOpacity * 0.72}
                      />
                    ) : null}
                  </g>
                ))}
              </g>
            ) : (
              /* FRONT or REAR VIEW */
              <g>
                {/* Side mirrors */}
                <rect x="86" y={dims.roofHeight + 26} width="24" height="12" rx="5" fill={color.accentHex} />
                <rect x="310" y={dims.roofHeight + 26} width="24" height="12" rx="5" fill={color.accentHex} />

                {/* Tires */}
                <rect x="104" y="136" width="32" height="44" rx="8" fill="#0f172a" />
                <rect x="284" y="136" width="32" height="44" rx="8" fill="#0f172a" />

                {/* Upper cabin */}
                <path
                  d={`M 134 ${dims.roofHeight + 34} L 152 ${dims.roofHeight} L 268 ${dims.roofHeight} L 286 ${dims.roofHeight + 34} Z`}
                  fill={`url(#paint-${uid})`}
                />
                {/* Windshield / Rear glass */}
                <path
                  d={`M 142 ${dims.roofHeight + 32} L 157 ${dims.roofHeight + 7} L 263 ${dims.roofHeight + 7} L 278 ${dims.roofHeight + 32} Z`}
                  fill={`url(#glass-${uid})`}
                  stroke="rgba(148,163,184,0.35)"
                  strokeWidth="1"
                />

                {/* Lower body */}
                <rect
                  x="102"
                  y={dims.roofHeight + 32}
                  width="216"
                  height={162 - dims.groundClearance - (dims.roofHeight + 32)}
                  rx="22"
                  fill={`url(#paint-${uid})`}
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="1.5"
                />

                {/* Front grille & headlights OR Rear lightbar */}
                {activeAngle === 'front' ? (
                  <g>
                    <rect x="114" y={dims.roofHeight + 52} width="38" height="12" rx="5" fill="#e0f2fe" />
                    <rect x="268" y={dims.roofHeight + 52} width="38" height="12" rx="5" fill="#e0f2fe" />
                    <rect
                      x="162"
                      y={dims.roofHeight + 58}
                      width="96"
                      height="24"
                      rx="8"
                      fill="#0f172a"
                      stroke="#475569"
                    />
                    <rect x="184" y={dims.roofHeight + 86} width="52" height="12" rx="3" fill="#f8fafc" />
                  </g>
                ) : (
                  <g>
                    <rect x="114" y={dims.roofHeight + 52} width="192" height="10" rx="5" fill="#ef4444" />
                    <rect x="182" y={dims.roofHeight + 74} width="56" height="14" rx="3" fill="#f8fafc" />
                    <rect x="122" y={dims.roofHeight + 92} width="26" height="8" rx="3" fill="#334155" />
                    <rect x="272" y={dims.roofHeight + 92} width="26" height="8" rx="3" fill="#334155" />
                  </g>
                )}

                {/* Dirt Layer 1: Dust haze */}
                {dustOpacity > 0.02 ? (
                  <rect
                    x="102"
                    y={dims.roofHeight}
                    width="216"
                    height={164 - dims.roofHeight}
                    rx="22"
                    fill="#b8a890"
                    fillOpacity={dustOpacity * 0.42}
                  />
                ) : null}

                {/* Dirt Layer 2: Bumper Mud */}
                {mudOpacity > 0.05 ? (
                  <g opacity={mudOpacity}>
                    <ellipse cx="155" cy="148" rx="34" ry="9" fill={`url(#mud-${uid})`} />
                    <ellipse cx="265" cy="148" rx="34" ry="9" fill={`url(#mud-${uid})`} />
                    <ellipse cx="210" cy="152" rx="44" ry="8" fill={`url(#mud-${uid})`} />
                  </g>
                ) : null}

                {/* Dirt Layer 3: Front Bug Splatters */}
                {activeAngle === 'front' && bugOpacity > 0.05 ? (
                  <g opacity={bugOpacity}>
                    <circle cx="144" cy={dims.roofHeight + 48} r="2.8" fill="#a16207" />
                    <circle cx="166" cy={dims.roofHeight + 44} r="2.2" fill="#713f12" />
                    <circle cx="248" cy={dims.roofHeight + 46} r="3" fill="#854d0e" />
                    <circle cx="278" cy={dims.roofHeight + 50} r="2.4" fill="#713f12" />
                    <circle cx="210" cy={dims.roofHeight + 42} r="2.5" fill="#a16207" />
                  </g>
                ) : null}

                {/* Dirt Layer 4: Glass Water Spots */}
                {waterSpotOpacity > 0.05 ? (
                  <g opacity={waterSpotOpacity} fill="none" stroke="#e2e8f0" strokeWidth="1.2">
                    <circle cx="176" cy={dims.roofHeight + 18} r="3.5" />
                    <circle cx="204" cy={dims.roofHeight + 22} r="3" />
                    <circle cx="232" cy={dims.roofHeight + 17} r="4" />
                    <circle cx="250" cy={dims.roofHeight + 24} r="2.5" />
                  </g>
                ) : null}
              </g>
            )}
          </svg>
        </div>
      )}

      {!compact ? (
        <p className="pointer-events-none absolute right-3 bottom-2.5 text-[11px] font-medium text-slate-300/80">
          좌우 드래그 또는 ←/→ 키로 360° 회전
        </p>
      ) : null}
    </div>
  );
}
