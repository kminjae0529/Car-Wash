'use client';

import { useEffect, useState } from 'react';
import { MonitorUp, X } from 'lucide-react';
import { TuningStudio } from '@/components/features/TuningStudio';
import { TuningWidgetPanel } from '@/components/features/TuningWidgetPanel';
import { describeTunedCar, sendToCarBar } from '@/lib/mac-car-bar';
import { updateTunedCar } from '@/lib/tuned-car-storage';
import { getWidgetTarget, type WidgetTarget } from '@/lib/widget-target';
import { openTuningWidget } from '@/lib/widget-window';

export interface TuningStudioModalProps {
  /** Vehicle chosen on the home screen */
  currentVehicleId: string;
  onClose: () => void;
}

export function TuningStudioModal({ currentVehicleId, onClose }: TuningStudioModalProps) {
  const [panel, setPanel] = useState<{
    target: Exclude<WidgetTarget, 'window'>;
    isMacAppMissing: boolean;
  } | null>(null);

  const placeWidget = async () => {
    const state = updateTunedCar({ widgetSubject: 'tuned' });
    const target = getWidgetTarget(navigator);
    if (target === 'window') {
      void openTuningWidget();
      onClose();
      return;
    }
    const isMacAppMissing = target === 'mac' && (await sendToCarBar(describeTunedCar(state))) === 'offline';
    setPanel({ target, isMacAppMissing });
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="나만의 자동차 만들기"
      data-testid="tuning-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 sm:p-4"
    >
      <div className="relative flex h-dvh w-full max-w-4xl flex-col overflow-hidden bg-slate-950 sm:h-[min(86vh,760px)] sm:rounded-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5 text-white">
          <h2 className="min-w-0 truncate text-base font-bold">나만의 자동차 만들기</h2>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              data-testid="tuning-open-widget-btn"
              onClick={() => void placeWidget()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#FF5A1F] px-3.5 text-xs font-bold text-slate-950 hover:bg-[#ff7442]"
            >
              <MonitorUp className="h-4 w-4" aria-hidden="true" />
              위젯으로 띄우기
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="나만의 자동차 만들기 닫기"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
        <TuningStudio currentVehicleId={currentVehicleId} className="min-h-0 flex-1" />
        {panel ? <TuningWidgetPanel {...panel} onClose={() => setPanel(null)} /> : null}
      </div>
    </div>
  );
}
