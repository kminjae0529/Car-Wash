'use client';

import { useState, useSyncExternalStore } from 'react';
import { X } from 'lucide-react';
import { IosWidgetSteps, MacBarSteps } from '@/components/features/WidgetGuides';
import {
  buildIosWidgetScript,
  LOCK_SCREEN_MESSAGES,
  showOnLockScreen,
  type LockScreenResult,
} from '@/lib/lock-screen-widget';
import { describeTunedCar, sendToCarBar } from '@/lib/mac-car-bar';
import {
  getClientTunedCarState,
  getServerTunedCarState,
  subscribeTunedCar,
} from '@/lib/tuned-car-storage';
import { getTunedPaintLabel } from '@/lib/tuned-vehicle';
import type { WidgetTarget } from '@/lib/widget-target';
import { openTuningWidget } from '@/lib/widget-window';

export interface TuningWidgetPanelProps {
  target: Exclude<WidgetTarget, 'window'>;
  /** The menu bar app did not answer the first try */
  isMacAppMissing: boolean;
  onClose: () => void;
}

const TITLES = {
  mac: '맥 상단바에 띄우기',
  ios: '잠금화면에 띄우기',
  android: '잠금화면에 띄우기',
} as const;

const BUTTON =
  'inline-flex min-h-11 w-full items-center justify-center rounded-xl px-3 text-sm font-bold';

/** What to do on this device to keep the finished car in sight */
export function TuningWidgetPanel({ target, isMacAppMissing, onClose }: TuningWidgetPanelProps) {
  const state = useSyncExternalStore(
    subscribeTunedCar,
    getClientTunedCarState,
    getServerTunedCarState,
  );
  const [isMissing, setIsMissing] = useState(isMacAppMissing);
  const [lockScreen, setLockScreen] = useState<LockScreenResult | null>(null);
  const lockScreenCar = {
    name: state.car.name,
    status: '튜닝 완료',
    colorName: getTunedPaintLabel(state.car),
    picture: state.snapshot,
    // Tapping the car goes straight back to tuning it
    openUrl: `${window.location.origin}/widget?mode=tuning`,
  };

  return (
    <section
      aria-label={TITLES[target]}
      data-testid="tuning-widget-panel"
      className="absolute inset-x-0 bottom-0 z-10 max-h-full space-y-3 overflow-y-auto rounded-t-2xl bg-white p-4 text-slate-900 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-96 sm:rounded-2xl"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-bold">{TITLES[target]}</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="위젯 안내 닫기"
          className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {target === 'mac' ? (
        isMissing ? (
          <>
            <p role="status" className="text-sm font-semibold">
              상단바 앱이 켜져 있지 않습니다.
            </p>
            <MacBarSteps />
            <button
              type="button"
              data-testid="car-bar-retry-btn"
              onClick={() => 
                void sendToCarBar(describeTunedCar(state)).then((result) =>
                  setIsMissing(result === 'offline'),
                )
              }
              className={`${BUTTON} border border-slate-300 hover:bg-slate-50`}
            >
              상단바에 다시 보내기
            </button>
            <button
              type="button"
              onClick={() => void openTuningWidget()}
              className={`${BUTTON} border border-slate-300 hover:bg-slate-50`}
            >
              앱 없이 작은 창으로 열기
            </button>
          </>
        ) : (
          <p role="status" className="text-sm leading-relaxed">
            맥 상단바에 <strong>{state.car.name}</strong>을(를) 표시했습니다. 상단바의 차를 누르면
            그 안에서 차량을 고르고 꾸밀 수 있습니다. 그 안의 <strong>띄우기</strong>를 누르면
            다른 앱을 쓰는 동안에도 화면 위에 계속 떠 있습니다.
          </p>
        )
      ) : null}

      {target === 'ios' ? <IosWidgetSteps script={buildIosWidgetScript(lockScreenCar)} /> : null}

      {target === 'android' ? (
        <>
          <p className="text-sm leading-relaxed">
            꾸민 차를 소리 없는 알림으로 잠금화면에 표시합니다.
          </p>
          <button
            type="button"
            data-testid="android-lockscreen-btn"
            onClick={() =>
              void showOnLockScreen(state.car.vehicleId ?? '', lockScreenCar).then(setLockScreen)
            }
            className={`${BUTTON} bg-sky-700 text-white hover:bg-sky-800`}
          >
            잠금화면에 표시하기
          </button>
          {lockScreen ? (
            <p role="status" className="text-sm font-semibold">
              {LOCK_SCREEN_MESSAGES[lockScreen]}
            </p>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
