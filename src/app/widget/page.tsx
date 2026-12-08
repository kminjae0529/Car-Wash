'use client';

import { Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import { useSearchParams } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { CarSilhouette360 } from '@/components/features/CarSilhouette360';
import { resolveVehicleColorPreset } from '@/data/vehicle-colors';
import { VEHICLE_MODELS } from '@/data/vehicles';
import {
  getClientGarageSnapshot,
  getClientGarageViewSnapshot,
  getServerGarageSnapshot,
  getServerGarageViewSnapshot,
  setGarageViewAngle,
  subscribeGarageStore,
} from '@/lib/car-garage-storage';
import type { SurfaceMaterialId } from '@/types/wash';

/**
 * Pure View-Only Car Monitor Widget (/widget)
 * Displays live vehicle visual, OEM color, and cleanliness/dirt status ONLY.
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

  const vehicle =
    VEHICLE_MODELS.find((v) => v.id === syncedVehicleId) ?? VEHICLE_MODELS[0]!;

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

  const selectedColor = resolveVehicleColorPreset(
    vehicle.id,
    garageState.colorId,
  );
  const { dirt } = garageState;
  const { activeAngle, frameIndex, studioTiltDeg, dirtSeed } = viewState;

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
    <div className="flex min-h-screen flex-col justify-between bg-slate-950 p-3 text-white select-none">
      {/* View-Only Status Header */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/50"
            style={{ backgroundColor: selectedColor.hex }}
            aria-hidden="true"
          />
          <span className="truncate text-xs font-extrabold text-white">
            {vehicle.brand} {vehicle.modelNameKo}
          </span>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
            dirt.overallDirtScore > 45
              ? 'bg-rose-500/20 text-rose-300'
              : dirt.overallDirtScore > 0
                ? 'bg-amber-500/20 text-amber-300'
                : 'bg-emerald-500/20 text-emerald-300'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              dirt.overallDirtScore > 45
                ? 'bg-rose-400'
                : dirt.overallDirtScore > 0
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'
            }`}
          />
          {dirt.overallDirtScore > 0
            ? `오염도 ${dirt.overallDirtScore}%`
            : '청결 100%'}
        </span>
      </div>

      {/* Pure View-Only Car Visual (Non-Interactive) */}
      <div className="pointer-events-none my-2 overflow-hidden rounded-2xl border border-slate-800 bg-white">
        <CarSilhouette360
          vehicleId={vehicle.id}
          vehicleName={`${vehicle.brand} ${vehicle.modelNameKo}`}
          segment={vehicle.segment}
          color={selectedColor}
          materialId={syncedMaterialId}
          activeAngle={activeAngle}
          onAngleChange={(angle) => setGarageViewAngle(vehicle.id, angle)}
          frameIndex={frameIndex}
          studioTiltDeg={studioTiltDeg}
          viewMode={garageState.viewMode}
          photos={garageState.photos}
          dirt={dirt}
          dirtSeed={dirtSeed}
          compact
          interactive={false}
          showStatusBadges={false}
          showDirtMarkers={false}
          autoSpin={false}
        />
      </div>

      {/* Read-Only Footer + Jump to Main Web/App for Editing */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-2">
        <span className="truncate text-[11px] font-semibold text-slate-400">
          {selectedColor.nameKo} · {dirt.statusLabel}
        </span>
        <button
          type="button"
          onClick={handleOpenMainAppToEdit}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-sky-500 px-2.5 py-1 text-[10px] font-extrabold text-slate-950 transition hover:bg-sky-400"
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
      <StandaloneWidgetContent />
    </Suspense>
  );
}
