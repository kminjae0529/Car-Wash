'use client';

import { useState, useSyncExternalStore } from 'react';
import {
  CarFront,
  Maximize2,
  Minimize2,
  Palette,
  RotateCw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ANGLE_ORDER,
  CarSilhouette360,
  DIRT_ZONE_METAS,
} from '@/components/features/CarSilhouette360';
import {
  CAR_COLOR_PRESETS,
  getClientGarageSnapshot,
  getServerGarageSnapshot,
  subscribeGarageStore,
} from '@/lib/car-garage-storage';
import type {
  CarAngleId,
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
}

export function MyCarMiniWidget({
  vehicle,
  materialId,
  overridePhotoSrc,
  isOpen,
  onClose,
  onOpen,
  onEditMyCar,
}: MyCarMiniWidgetProps) {
  const garageState = useSyncExternalStore(
    subscribeGarageStore,
    () => getClientGarageSnapshot(vehicle.id),
    getServerGarageSnapshot,
  );
  const [activeAngle, setActiveAngle] = useState<CarAngleId>('front');
  const [isExpanded, setIsExpanded] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);

  const selectedColor =
    CAR_COLOR_PRESETS.find((c) => c.id === garageState.colorId) ??
    CAR_COLOR_PRESETS[0]!;
  const { dirt } = garageState;

  const topDirtyZones = DIRT_ZONE_METAS.filter((z) => dirt[z.key] >= 25)
    .sort((a, b) => dirt[b.key] - dirt[a.key])
    .slice(0, 2);

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={onOpen}
        data-testid="reopen-mini-widget-btn"
        aria-label="내 차 미니 위젯 열기"
        className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-full border border-slate-300 bg-slate-950 px-3.5 py-2 text-xs font-extrabold text-white shadow-xl transition hover:bg-slate-800"
      >
        <CarFront className="h-4 w-4 text-sky-400" aria-hidden="true" />
        <span>{vehicle.modelNameKo}</span>
        <span
          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
            dirt.overallDirtScore > 40
              ? 'bg-amber-500 text-slate-950'
              : 'bg-emerald-500 text-slate-950'
          }`}
        >
          {dirt.overallDirtScore > 0
            ? `오염 ${dirt.overallDirtScore}%`
            : '100%'}
        </span>
      </button>
    );
  }

  return (
    <aside
      aria-label="내 차 미니 위젯"
      data-testid="floating-car-widget"
      className={`fixed bottom-4 left-4 z-50 rounded-2xl border border-slate-200/95 bg-white/95 p-2 shadow-2xl backdrop-blur-md transition-all ${
        isExpanded ? 'w-72 sm:w-80' : 'w-48 sm:w-52'
      }`}
    >
      {/* Top Bar */}
      <div className="mb-1.5 flex items-center justify-between gap-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full border border-slate-300"
            style={{ backgroundColor: selectedColor.hex }}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="truncate text-[11px] font-extrabold text-slate-950">
              내 차 · {vehicle.modelNameKo}
            </p>
            <p className="truncate text-[10px] font-semibold text-slate-500">
              {dirt.overallDirtScore > 0
                ? `오염도 ${dirt.overallDirtScore}% (${dirt.statusLabel})`
                : '청결도 100% · 깨끗함'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-label={isExpanded ? '미니 위젯 축소' : '미니 위젯 확대'}
            title={isExpanded ? '작게 보기' : '360° 크게 보기'}
            className="rounded-lg border border-slate-200 p-1 text-slate-600 transition hover:bg-slate-100"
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
            aria-label="미니 위젯 접기"
            title="접기"
            data-testid="close-mini-widget-btn"
            className="rounded-lg border border-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 transition hover:bg-slate-100"
          >
            접기
          </button>
        </div>
      </div>

      {/* Live Compact 360° Car Stage */}
      <CarSilhouette360
        vehicleId={vehicle.id}
        vehicleName={`${vehicle.brand} ${vehicle.modelNameKo}`}
        segment={vehicle.segment}
        color={selectedColor}
        materialId={materialId}
        activeAngle={activeAngle}
        onAngleChange={setActiveAngle}
        viewMode={garageState.viewMode}
        photos={garageState.photos}
        dirt={dirt}
        overridePhotoSrc={overridePhotoSrc}
        compact
        autoSpin={autoSpin}
      />

      {/* Dirty zone quick tags when car is dirty */}
      {topDirtyZones.length > 0 ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {topDirtyZones.map((zone) => (
            <span
              key={zone.key}
              className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-950"
            >
              {zone.zoneKo} {dirt[zone.key]}%
            </span>
          ))}
        </div>
      ) : null}

      {/* Expanded 4-angle & spin controls */}
      {isExpanded ? (
        <div className="mt-2 space-y-1.5">
          <div className="grid grid-cols-4 gap-1">
            {ANGLE_ORDER.map((angle) => (
              <button
                key={angle}
                type="button"
                onClick={() => setActiveAngle(angle)}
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
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAutoSpin((prev) => !prev)}
              aria-pressed={autoSpin}
              className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg border py-1 text-[10px] font-bold transition ${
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
            <button
              type="button"
              onClick={onEditMyCar}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-900 py-1 text-[10px] font-bold text-white transition hover:bg-slate-800"
            >
              <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
              내 차 상태 수정
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-1.5 flex items-center justify-between gap-1.5">
          <span className="text-[10px] font-semibold text-slate-500">
            드래그로 360° 회전
          </span>
          <button
            type="button"
            onClick={onEditMyCar}
            className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-1 text-[10px] font-extrabold text-sky-900 transition hover:bg-sky-100"
          >
            <Palette className="h-3 w-3" aria-hidden="true" />
            상태 수정
          </button>
        </div>
      )}
    </aside>
  );
}
