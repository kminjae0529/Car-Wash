'use client';

import { useEffect, useSyncExternalStore } from 'react';
import {
  getClientGarageSnapshot,
  getServerGarageSnapshot,
  subscribeGarageStore,
} from '@/lib/car-garage-storage';
import { captureCarStage } from '@/lib/car-stage-snapshot';
import {
  describeTunedCar,
  isCarBarLinked,
  isInsideCarBar,
  pullFromCarBar,
  sendToCarBar,
  subscribeCarBarLink,
} from '@/lib/mac-car-bar';
import {
  getClientTunedCarState,
  getServerTunedCarState,
  subscribeTunedCar,
} from '@/lib/tuned-car-storage';
import {
  getClientWashLogsSnapshot,
  getServerWashLogsSnapshot,
  subscribeWashLogStore,
  toLocalDate,
} from '@/lib/wash-log-storage';
import type { VehicleModel } from '@/types/wash';

/** Long enough for a new color or dirt to be painted on the car */
const SETTLE_MS = 800;

/** Keeps the car of this browser and the car in the Mac menu bar the same, once they have met */
export function CarBarSync({ vehicle, isHome }: { vehicle: VehicleModel; isHome: boolean }) {
  const isLinked = useSyncExternalStore(subscribeCarBarLink, isCarBarLinked, () => false);
  const tuned = useSyncExternalStore(
    subscribeTunedCar,
    getClientTunedCarState,
    getServerTunedCarState,
  );
  const garage = useSyncExternalStore(
    subscribeGarageStore,
    () => getClientGarageSnapshot(vehicle.id),
    getServerGarageSnapshot,
  );
  const logs = useSyncExternalStore(
    subscribeWashLogStore,
    getClientWashLogsSnapshot,
    getServerWashLogsSnapshot,
  );
  const nextWashAt = logs.find(({ vehicleId }) => vehicleId === vehicle.id)?.nextRecommendedAt;
  const name = garage.customName?.trim() || vehicle.modelNameKo;
  const { colorId, dirt } = garage;
  const dirtScore = dirt.overallDirtScore;

  useEffect(() => {
    if (!isLinked || isInsideCarBar()) return;
    const pull = () => {
      if (document.visibilityState === 'visible') void pullFromCarBar();
    };
    pull();
    window.addEventListener('focus', pull);
    document.addEventListener('visibilitychange', pull);
    return () => {
      window.removeEventListener('focus', pull);
      document.removeEventListener('visibilitychange', pull);
    };
  }, [isLinked]);

  useEffect(() => {
    if (!isLinked || isInsideCarBar()) return;
    const timer = window.setTimeout(() => {
      const car =
        tuned.widgetSubject === 'tuned'
          ? describeTunedCar(tuned)
          : {
              modelNameKo: name,
              statusText: dirtScore > 0 ? `오염도 ${dirtScore}%` : '청결 100%',
              snapshotDataUrl:
                captureCarStage(
                  document.querySelector<HTMLElement>('[data-testid^="car-360-stage"]'),
                ) ?? undefined,
              tunedCarState: JSON.stringify(tuned),
            };
      void sendToCarBar({
        ...car,
        dirtScore,
        nextWashDate: nextWashAt ? toLocalDate(nextWashAt) : null,
      }).then((result) => {
        if (result === 'stale') void pullFromCarBar();
      });
    }, SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [isLinked, tuned, name, colorId, dirt, dirtScore, nextWashAt, isHome]);

  return null;
}
