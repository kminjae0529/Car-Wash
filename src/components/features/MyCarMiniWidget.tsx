'use client';

import { useState, useSyncExternalStore } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  Palette,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ANGLE_ORDER,
  CarSilhouette360,
} from '@/components/features/CarSilhouette360';
import { getVehicleColorPresets } from '@/data/vehicle-colors';
import { resolveActiveColor, useUserTurntable } from '@/lib/user-turntable-registry';
import {
  getClientGarageSnapshot,
  getClientGarageViewSnapshot,
  getServerGarageSnapshot,
  getServerGarageViewSnapshot,
  setGarageViewAngle,
  subscribeGarageStore,
  updateClientGarageState,
  updateClientGarageViewState,
} from '@/lib/car-garage-storage';
import {
  CAR_PART_META,
  CAR_PART_META_MAP,
  getPartDirtLevels,
} from '@/lib/dirt-analyzer';
import { getCarMoodReaction } from '@/lib/car-mood-reaction';
import type {
  CarAngleId,
  CarPartId,
  ProductCategory,
  SurfaceMaterialId,
  VehicleModel,
} from '@/types/wash';

const SHORT_ANGLE_LABELS: Record<CarAngleId, string> = {
  front: '전면',
  right: '우측',
  rear: '후면',
  left: '좌측',
};

export interface MyCarMiniWidgetProps {
  vehicle: VehicleModel;
  materialId: SurfaceMaterialId;
  overridePhotoSrc?: string;
  isOpen: boolean;
  onClose: () => void;
  onOpen: () => void;
  onEditMyCar: () => void;
  onViewRecommendations?: (
    materialHint: SurfaceMaterialId,
    categoryHint?: ProductCategory,
  ) => void;
  isHomeTabActive?: boolean;
}

/**
 * DESKTOP / LAPTOP (>= 768px): Inline Toolbar Car Model Widget
 * Lives directly inside the top app toolbar (<header>) with a live car model
 * preview thumbnail and expandable quick popover for 360° spin & OEM color switch.
 */
export function MyCarToolbarWidget({
  vehicle,
  materialId,
  overridePhotoSrc,
  onEditMyCar,
  onViewRecommendations,
  isHomeTabActive = false,
}: Omit<MyCarMiniWidgetProps, 'isOpen' | 'onClose' | 'onOpen'>) {
  const garageState = useSyncExternalStore(
    subscribeGarageStore,
    () => getClientGarageSnapshot(vehicle.id),
    getServerGarageSnapshot,
  );
  const viewState = useSyncExternalStore(
    subscribeGarageStore,
    () => getClientGarageViewSnapshot(vehicle.id),
    getServerGarageViewSnapshot,
  );
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);

  const userTurntable = useUserTurntable(vehicle.id);
  const vehicleColors = userTurntable
    ? [userTurntable.color]
    : getVehicleColorPresets(vehicle.id);
  const selectedColor = resolveActiveColor(
    userTurntable,
    vehicle.id,
    garageState.colorId,
  );
  const { dirt } = garageState;
  const partDirt = getPartDirtLevels(dirt);
  const topDirtyParts = CAR_PART_META.filter((p) => partDirt[p.id] >= 15)
    .sort((a, b) => partDirt[b.id] - partDirt[a.id])
    .slice(0, 3);

  const { activeAngle, frameIndex, studioTiltDeg, autoSpin, dirtSeed, selectedPart } =
    viewState;

  const handleSelectPart = (partId: CarPartId) => {
    const meta = CAR_PART_META_MAP[partId];
    updateClientGarageViewState(vehicle.id, (prev) => ({
      ...prev,
      selectedPart: partId,
    }));
    setGarageViewAngle(vehicle.id, meta.preferredAngle);
  };

  return (
    <div
      className="relative hidden md:flex items-center"
      data-testid="desktop-toolbar-car-widget"
    >
      <button
        type="button"
        onClick={() => setIsPopoverOpen((prev) => !prev)}
        aria-expanded={isPopoverOpen}
        aria-label="내 차 툴바 위젯 열기"
        data-testid="toolbar-car-trigger"
        title="내 차 상태 모니터 (클릭하여 360° · 색상 · 오염도 제어)"
        className="group flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900/95 py-1 pr-2.5 pl-1.5 text-left text-white shadow-sm ring-1 ring-white/10 backdrop-blur-md transition hover:border-sky-400/70 hover:bg-slate-900"
      >
        {/* Ultra-compact MacBook monitor-style miniature car icon */}
        <div className="pointer-events-none relative h-7 w-14 shrink-0 overflow-hidden rounded-full border border-white/15 bg-gradient-to-b from-slate-100 to-slate-200 shadow-inner">
          <CarSilhouette360
            vehicleId={vehicle.id}
            vehicleName={`${vehicle.brand} ${vehicle.modelNameKo}`}
            segment={vehicle.segment}
            color={selectedColor}
            materialId={materialId}
            activeAngle={activeAngle}
            onAngleChange={(angle) => setGarageViewAngle(vehicle.id, angle)}
            frameIndex={frameIndex}
            studioTiltDeg={studioTiltDeg}
            viewMode={garageState.viewMode}
            photos={garageState.photos}
            photoScans={garageState.photoScans}
            dirt={dirt}
            dirtSeed={dirtSeed}
            overridePhotoSrc={overridePhotoSrc}
            compact
            interactive={false}
            className="h-full w-full rounded-none border-0"
            showStatusBadges={false}
            showDirtMarkers={false}
            autoSpin={false}
          />
        </div>

        {/* MacBook temperature-monitor style live telemetry readout */}
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-1.5">
            <span
              className="h-2 w-2 shrink-0 rounded-full ring-1 ring-white/50"
              style={{ backgroundColor: selectedColor.hex }}
              aria-hidden="true"
            />
            <span className="max-w-[96px] truncate text-[11px] font-bold tracking-tight text-slate-100">
              {vehicle.modelNameKo}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                dirt.overallDirtScore > 45
                  ? 'bg-rose-400'
                  : dirt.overallDirtScore > 0
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
              }`}
              aria-hidden="true"
            />
            <span
              data-testid="car-dirt-badge-compact"
              className={`font-mono text-[10px] font-bold tabular-nums ${
                dirt.overallDirtScore > 45
                  ? 'text-rose-300'
                  : dirt.overallDirtScore > 0
                    ? 'text-amber-300'
                    : 'text-emerald-300'
              }`}
            >
              {dirt.overallDirtScore > 0
                ? `오염도 ${dirt.overallDirtScore}%`
                : '청결 100%'}
            </span>
          </div>
        </div>

        {isPopoverOpen ? (
          <ChevronUp className="h-3.5 w-3.5 text-slate-400 transition group-hover:text-white" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-slate-400 transition group-hover:text-white" aria-hidden="true" />
        )}
      </button>

      {/* Expandable Toolbar Popover */}
      {isPopoverOpen ? (
        <aside
          aria-label="내 차 360도 툴바 상세 위젯"
          data-testid="floating-car-widget"
          className="absolute top-full right-0 z-50 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xl"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-950">
                {vehicle.brand} {vehicle.modelNameKo}
              </p>
              <p className="truncate text-[11px] font-semibold text-slate-500">
                {selectedColor.nameKo} ·{' '}
                {dirt.overallDirtScore > 0
                  ? `오염도 ${dirt.overallDirtScore}% (${dirt.statusLabel})`
                  : '청결도 100%'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsPopoverOpen(false)}
              aria-label="툴바 위젯 닫기"
              className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <CarSilhouette360
            vehicleId={vehicle.id}
            vehicleName={`${vehicle.brand} ${vehicle.modelNameKo}`}
            segment={vehicle.segment}
            color={selectedColor}
            materialId={materialId}
            activeAngle={activeAngle}
            onAngleChange={(angle) => setGarageViewAngle(vehicle.id, angle)}
            frameIndex={frameIndex}
            onFrameIndexChange={(nextIdx) =>
              updateClientGarageViewState(vehicle.id, (prev) => ({
                ...prev,
                frameIndex: nextIdx,
              }))
            }
            studioTiltDeg={studioTiltDeg}
            onStudioTiltDegChange={(nextTilt) =>
              updateClientGarageViewState(vehicle.id, (prev) => ({
                ...prev,
                studioTiltDeg: nextTilt,
              }))
            }
            viewMode={garageState.viewMode}
            photos={garageState.photos}
            photoScans={garageState.photoScans}
            dirt={dirt}
            dirtSeed={dirtSeed}
            overridePhotoSrc={overridePhotoSrc}
            selectedPart={selectedPart}
            onSelectPart={handleSelectPart}
            compact
            autoSpin={!isHomeTabActive && autoSpin}
          />

          {/* 4-angle buttons */}
          <div className="mt-2 grid grid-cols-4 gap-1">
            {ANGLE_ORDER.map((angle) => (
              <button
                key={angle}
                type="button"
                onClick={() => setGarageViewAngle(vehicle.id, angle)}
                className={`rounded-lg py-1 text-[10px] font-bold transition ${
                  activeAngle === angle
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {SHORT_ANGLE_LABELS[angle]}
              </button>
            ))}
          </div>

          {/* OEM Release Color Quick Swatches */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2">
            <span className="text-[10px] font-bold text-slate-500">출시 색상:</span>
            {vehicleColors.map((preset) => (
              <button
                key={preset.id}
                type="button"
                title={preset.nameKo}
                aria-label={`${preset.nameKo} 색상 적용`}
                onClick={() =>
                  updateClientGarageState(vehicle.id, (prev) => ({
                    ...prev,
                    colorId: preset.id,
                    isColorChosen: true,
                    viewMode: 'model',
                  }))
                }
                className={`h-5 w-5 rounded-full border transition ${
                  preset.id === selectedColor.id
                    ? 'scale-110 border-sky-600 ring-2 ring-sky-200'
                    : 'border-slate-300 hover:scale-105'
                }`}
                style={{ backgroundColor: preset.hex }}
              />
            ))}
          </div>

          {/* Dirty parts summary */}
          {topDirtyParts.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1">
              {topDirtyParts.map((part) => (
                <button
                  key={part.id}
                  type="button"
                  onClick={() => handleSelectPart(part.id)}
                  className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-950 hover:bg-amber-200"
                >
                  {part.labelKo} {partDirt[part.id]}%
                </button>
              ))}
            </div>
          ) : null}

          <div className="mt-2.5 flex items-center gap-1.5 border-t border-slate-100 pt-2.5">
            <button
              type="button"
              onClick={() =>
                updateClientGarageViewState(vehicle.id, (prev) => ({
                  ...prev,
                  autoSpin: !prev.autoSpin,
                }))
              }
              className={`inline-flex flex-1 items-center justify-center gap-1 rounded-xl border py-1.5 text-[11px] font-bold transition ${
                autoSpin
                  ? 'border-sky-600 bg-sky-50 text-sky-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <RotateCw
                className={`h-3 w-3 ${autoSpin ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              자동회전
            </button>
            {onViewRecommendations && dirt.overallDirtScore > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setIsPopoverOpen(false);
                  onViewRecommendations(
                    dirt.recommendedMaterialHint,
                    dirt.recommendedCategoryHint,
                  );
                }}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-transparent bg-amber-50 py-1.5 text-[11px] font-bold text-amber-950 hover:bg-amber-100"
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                맞춤 용품
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setIsPopoverOpen(false);
                onEditMyCar();
              }}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-slate-950 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800"
            >
              <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
              상태 수정
            </button>
          </div>
        </aside>
      ) : null}
    </div>
  );
}

/**
 * MOBILE (< 768px): Always-visible Floating Car Widget
 * Stays floating on mobile screens like a live widget so the user can always
 * see their car model, cleanliness, and quick-rotate or open state editing.
 */
export function MyCarMiniWidget({
  vehicle,
  materialId,
  overridePhotoSrc,
  isOpen,
  onClose,
  onOpen,
  onEditMyCar,
  isHomeTabActive = false,
}: MyCarMiniWidgetProps) {
  const garageState = useSyncExternalStore(
    subscribeGarageStore,
    () => getClientGarageSnapshot(vehicle.id),
    getServerGarageSnapshot,
  );
  const viewState = useSyncExternalStore(
    subscribeGarageStore,
    () => getClientGarageViewSnapshot(vehicle.id),
    getServerGarageViewSnapshot,
  );
  const [isExpanded, setIsExpanded] = useState(false);
  const [isTouched, setIsTouched] = useState(false);
  const userTurntable = useUserTurntable(vehicle.id);

  const selectedColor = resolveActiveColor(
    userTurntable,
    vehicle.id,
    garageState.colorId,
  );
  const customName = garageState.customName?.trim() || '';
  const displayName = customName || vehicle.modelNameKo;
  const { dirt } = garageState;
  const mood = getCarMoodReaction(dirt.overallDirtScore);
  const partDirt = getPartDirtLevels(dirt);
  const topDirtyParts = CAR_PART_META.filter((p) => partDirt[p.id] >= 20)
    .sort((a, b) => partDirt[b.id] - partDirt[a.id])
    .slice(0, 2);

  const { activeAngle, frameIndex, studioTiltDeg, autoSpin, dirtSeed, selectedPart } =
    viewState;

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={onOpen}
        data-testid="reopen-mini-widget-btn"
        aria-label="내 차 모바일 위젯 열기"
        className="fixed right-3 bottom-3 z-50 inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900/95 px-3 py-1.5 text-xs font-bold text-white shadow-xl ring-1 ring-white/10 backdrop-blur-md transition hover:bg-slate-800 md:hidden"
      >
        <span className="text-sm leading-none" aria-hidden="true">
          {mood.idleEmoji}
        </span>
        <span className="max-w-[96px] truncate">{displayName}</span>
        <span
          className={`font-mono text-[10px] font-bold tabular-nums ${
            dirt.overallDirtScore > 45
              ? 'text-rose-300'
              : dirt.overallDirtScore > 0
                ? 'text-amber-300'
                : 'text-emerald-300'
          }`}
        >
          {dirt.overallDirtScore > 0 ? `오염 ${dirt.overallDirtScore}%` : '청결 100%'}
        </span>
      </button>
    );
  }

  return (
    <aside
      aria-label="내 차 모바일 상시 위젯"
      data-testid="mobile-floating-car-widget"
      onMouseEnter={() => setIsTouched(true)}
      onMouseLeave={() => setIsTouched(false)}
      onTouchStart={() => setIsTouched((prev) => !prev)}
      className={`mobile-garage fixed right-3 bottom-3 z-40 rounded-xl border border-slate-200 bg-white p-2 shadow-lg md:hidden ${
        isExpanded ? 'w-72' : 'compact-dock'
      }`}
    >
      {isTouched ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-2 -top-4 flex justify-around text-sm"
        >
          {mood.particles.map((emoji, idx) => (
            <span
              key={`${emoji}-${idx}`}
              className="animate-widget-bloom"
              style={{ animationDelay: `${idx * 160}ms` }}
            >
              {emoji}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mini-heading mb-1 flex items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1">
          <span className="text-sm leading-none" aria-hidden="true">
            {isTouched ? mood.hoverEmoji : mood.idleEmoji}
          </span>
          <span className="truncate text-[11px] font-bold text-slate-950">
            {displayName}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-label={isExpanded ? '위젯 축소' : '위젯 확대'}
            className="rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
          >
            {isExpanded ? (
              <Minimize2 className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="모바일 위젯 접기"
            className="rounded-md border border-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 hover:bg-slate-100"
          >
            접기
          </button>
        </div>
      </div>

      <CarSilhouette360
        vehicleId={vehicle.id}
        vehicleName={`${vehicle.brand} ${vehicle.modelNameKo}`}
        segment={vehicle.segment}
        color={selectedColor}
        materialId={materialId}
        activeAngle={activeAngle}
        onAngleChange={(angle) => setGarageViewAngle(vehicle.id, angle)}
        frameIndex={frameIndex}
        onFrameIndexChange={(nextIdx) =>
          updateClientGarageViewState(vehicle.id, (prev) => ({
            ...prev,
            frameIndex: nextIdx,
          }))
        }
        studioTiltDeg={studioTiltDeg}
        onStudioTiltDegChange={(nextTilt) =>
          updateClientGarageViewState(vehicle.id, (prev) => ({
            ...prev,
            studioTiltDeg: nextTilt,
          }))
        }
        viewMode={garageState.viewMode}
        photos={garageState.photos}
        photoScans={garageState.photoScans}
        dirt={dirt}
        dirtSeed={dirtSeed}
        overridePhotoSrc={overridePhotoSrc}
        selectedPart={selectedPart}
        compact
        autoSpin={!isHomeTabActive && autoSpin}
      />

      {topDirtyParts.length > 0 ? (
        <div className="mini-parts mt-1 flex flex-wrap gap-1">
          {topDirtyParts.map((part) => (
            <span
              key={part.id}
              className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-950"
            >
              {part.labelKo} {partDirt[part.id]}%
            </span>
          ))}
        </div>
      ) : null}

      {isExpanded ? (
        <div className="mt-2 space-y-1.5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600">
            {selectedColor.nameKo} ·{' '}
            {dirt.overallDirtScore > 0
              ? `오염도 ${dirt.overallDirtScore}% (${dirt.statusLabel})`
              : '청결 100%'}
          </div>
          <button
            type="button"
            onClick={() => {
              setIsExpanded(false);
              onEditMyCar();
            }}
            className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-slate-950 py-1.5 text-[11px] font-bold text-white"
          >
            <Palette className="h-3 w-3" aria-hidden="true" />
            메인 화면에서 수정
          </button>
        </div>
      ) : (
        <div className="mini-actions flex items-center">
          <span className="sr-only">
            뷰 전용 위젯
          </span>
          <button
            type="button"
            onClick={onEditMyCar}
            className="inline-flex items-center gap-0.5 rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-900"
          >
            <Palette className="h-2.5 w-2.5" aria-hidden="true" />
            메인에서 수정
          </button>
        </div>
      )}
    </aside>
  );
}
