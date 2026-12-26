'use client';

import { Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import { useSearchParams } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { TuningStudio } from '@/components/features/TuningStudio';
import { CarSilhouette360 } from '@/components/features/CarSilhouette360';
import { resolveActiveColor, useCustomVehicles, useUserTurntable } from '@/lib/user-turntable-registry';
import { VEHICLE_MODELS } from '@/data/vehicles';
import {
  getClientGarageSnapshot,
  getClientGarageViewSnapshot,
  getServerGarageSnapshot,
  getServerGarageViewSnapshot,
  setGarageViewAngle,
  subscribeGarageStore,
} from '@/lib/car-garage-storage';
import { getCarMoodReaction } from '@/lib/car-mood-reaction';
import type { SurfaceMaterialId } from '@/types/wash';

/** `/widget?mode=tuning` tunes "나만의 자동차" right inside the widget window */
function WidgetContent() {
  const isTuning = useSearchParams().get('mode') === 'tuning';
  return isTuning ? (
    <TuningStudio className="fixed inset-0 z-50" />
  ) : (
    <StandaloneWidgetContent />
  );
}

/**
 * Pure View-Only Car Monitor Widget (/widget)
 * Hovering or touching the widget triggers reactive mood emojis & blooming flower/sparkle effects.
 * All state modifications must be performed in the main Web/App workspace.
 */
function StandaloneWidgetContent() {
  const searchParams = useSearchParams();
  const queryVehicleId = searchParams.get('vehicle');
  const queryMaterialId = (searchParams.get('material') ??
    'gloss-paint') as SurfaceMaterialId;

  const [broadcastVehicleId, setBroadcastVehicleId] = useState<string | null>(
    null,
  );
  const [broadcastMaterialId, setBroadcastMaterialId] =
    useState<SurfaceMaterialId | null>(null);
  const [isTouched, setIsTouched] = useState(false);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel('car-wash-widget-sync');
    channel.onmessage = (
      event: MessageEvent<{
        vehicleId?: string;
        materialId?: SurfaceMaterialId;
      }>,
    ) => {
      if (event.data?.vehicleId) {
        setBroadcastVehicleId(event.data.vehicleId);
      }
      if (event.data?.materialId) {
        setBroadcastMaterialId(event.data.materialId);
      }
    };
    return () => channel.close();
  }, []);

  const syncedVehicleId =
    broadcastVehicleId ?? queryVehicleId ?? VEHICLE_MODELS[0]!.id;
  const syncedMaterialId = broadcastMaterialId ?? queryMaterialId;

  const customVehicles = useCustomVehicles();
  const vehicle =
    [...VEHICLE_MODELS, ...customVehicles].find(
      (v) => v.id === syncedVehicleId,
    ) ?? VEHICLE_MODELS[0]!;
  const userTurntable = useUserTurntable(vehicle.id);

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

  const selectedColor = resolveActiveColor(
    userTurntable,
    vehicle.id,
    garageState.colorId,
  );
  const { dirt } = garageState;
  const { activeAngle, frameIndex, studioTiltDeg, dirtSeed } = viewState;
  const customName = garageState.customName?.trim() || '';
  const displayName = customName || `${vehicle.brand} ${vehicle.modelNameKo}`;
  const mood = getCarMoodReaction(dirt.overallDirtScore);

  const handleOpenMainAppToEdit = () => {
    const mainUrl = `${window.location.origin}/?tab=home&vehicle=${encodeURIComponent(vehicle.id)}&material=${encodeURIComponent(syncedMaterialId)}`;
    if (window.opener && !window.opener.closed) {
      window.opener.location.href = mainUrl;
      window.opener.focus();
      return;
    }
    window.open(mainUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      onMouseEnter={() => setIsTouched(true)}
      onMouseLeave={() => setIsTouched(false)}
      onTouchStart={() => setIsTouched((prev) => !prev)}
      className="flex min-h-screen flex-col justify-between bg-slate-950 p-3 text-white select-none"
    >
      {/* View-Only Status Header with Reactive Mood Emoji */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className="text-base leading-none transition-transform duration-200"
            style={{ transform: isTouched ? 'scale(1.25)' : 'scale(1)' }}
            aria-hidden="true"
          >
            {isTouched ? mood.hoverEmoji : mood.idleEmoji}
          </span>
          <span className="truncate text-xs font-bold text-white">
            {displayName}
          </span>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums ${mood.badgeTextClass}`}
        >
          {dirt.overallDirtScore > 0
            ? `오염도 ${dirt.overallDirtScore}%`
            : '청결 100%'}
        </span>
      </div>

      {/* Pure View-Only Car Visual + Blooming Flowers / Sparkles on Hover/Touch */}
      <div className="relative my-2">
        <div className="pointer-events-none overflow-hidden rounded-2xl border border-slate-800 bg-white">
          <CarSilhouette360
            vehicleId={vehicle.id}
            vehicleName={displayName}
            segment={vehicle.segment}
            color={selectedColor}
            materialId={syncedMaterialId}
            activeAngle={activeAngle}
            onAngleChange={(angle) => setGarageViewAngle(vehicle.id, angle)}
            frameIndex={frameIndex}
            studioTiltDeg={studioTiltDeg}
            viewMode={garageState.viewMode}
            photos={garageState.photos}
            photoScans={garageState.photoScans}
            dirt={dirt}
            dirtSeed={dirtSeed}
            compact
            interactive={false}
            showStatusBadges={false}
            showDirtMarkers={false}
            autoSpin={false}
          />
        </div>

        {isTouched ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-2 flex justify-around text-lg"
          >
            {mood.particles.map((emoji, idx) => (
              <span
                key={`${emoji}-${idx}`}
                className="animate-widget-bloom"
                style={{ animationDelay: `${idx * 170}ms` }}
              >
                {emoji}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {/* Read-Only Footer + Jump to Main Web/App for Editing */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-2">
        <span className="truncate text-[11px] font-semibold text-slate-300">
          {isTouched
            ? `${mood.hoverEmoji} ${mood.hoverCaption}`
            : `${selectedColor.nameKo} · ${dirt.statusLabel}`}
        </span>
        <button
          type="button"
          onClick={handleOpenMainAppToEdit}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-sky-500 px-2.5 py-1 text-[10px] font-bold text-slate-950 transition hover:bg-sky-400"
        >
          웹/앱에서 수정
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default function StandaloneWidgetPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-950 text-xs font-bold text-slate-400">
          내 차 위젯 불러오는 중...
        </div>
      }
    >
      <WidgetContent />
    </Suspense>
  );
}
