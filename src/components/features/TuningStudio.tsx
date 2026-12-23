'use client';

import { TUNING_BODIES } from '@/lib/tuning-bodies';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { RotateCcw, Shuffle } from 'lucide-react';
import {
  applyTuningOption,
  DEFAULT_TUNED_CAR,
  randomizeTuning,
  TUNING_CATEGORIES,
} from '@/data/tuning-options';
import {
  getClientTunedCarState,
  getServerTunedCarState,
  subscribeTunedCar,
  updateTunedCar,
} from '@/lib/tuned-car-storage';
import type { TuningScene } from '@/lib/tuning-scene';
import { TunedCarSchema, type TunedCar } from '@/types/wash';

export interface TuningStudioProps {
  /** The 3D view takes the height that is left inside this box */
  className?: string;
}

/** Build your own 3D car. Every change is animated and saved in this browser */
export function TuningStudio({ className = '' }: TuningStudioProps) {
  const { car } = useSyncExternalStore(
    subscribeTunedCar,
    getClientTunedCarState,
    getServerTunedCarState,
  );
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<TuningScene | null>(null);
  const [categoryId, setCategoryId] = useState(TUNING_CATEGORIES[0]!.id);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [isBusy, setIsBusy] = useState(false);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const category =
    TUNING_CATEGORIES.find(({ id }) => id === categoryId) ?? TUNING_CATEGORIES[0]!;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let isCancelled = false;
    void (async () => {
      try {
        const { createTuningScene } = await import('@/lib/tuning-scene');
        if (isCancelled) return;
        const scene = createTuningScene(stage, {
          isReducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          onBusyChange: setIsBusy,
          onSnapshot: (snapshot) => updateTunedCar({ snapshot }),
        });
        sceneRef.current = scene;
        await scene.apply(getClientTunedCarState().car, true);
        if (!isCancelled) setLoadState('ready');
      } catch {
        if (!isCancelled) setLoadState('error');
      }
    })();
    return () => {
      isCancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Also runs when another window changes the car
  useEffect(() => {
    if (loadState !== 'ready') return;
    sceneRef.current?.apply(car).catch(() => setLoadState('error'));
  }, [car, loadState]);

  const change = (next: TunedCar) => {
    if (next !== car) updateTunedCar({ car: next });
  };

  const saveName = () => {
    const parsed = TunedCarSchema.shape.name.safeParse(nameDraft);
    if (parsed.success) change({ ...car, name: parsed.data });
    setNameDraft(null);
  };

  return (
    <section
      aria-label="나만의 자동차 튜닝"
      data-testid="tuning-studio"
      data-load-state={loadState}
      data-busy={isBusy}
      className={`flex flex-col overflow-hidden bg-slate-950 text-white ${className}`}
    >
      <div className="flex items-center gap-2 px-3 pt-2">
        <input
          type="text"
          value={nameDraft ?? car.name}
          maxLength={20}
          aria-label="나만의 자동차 이름"
          data-testid="tuning-name-input"
          onChange={(event) => setNameDraft(event.target.value)}
          onBlur={saveName}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
          className="min-h-9 min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1.5 text-sm font-bold text-white hover:border-slate-700 focus:border-slate-500"
        />
        <button
          type="button"
          data-testid="tuning-random-btn"
          onClick={() => change(randomizeTuning(car))}
          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg bg-slate-800 px-2.5 text-xs font-bold hover:bg-slate-700"
        >
          <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
          랜덤
        </button>
        <button
          type="button"
          data-testid="tuning-reset-btn"
          onClick={() =>
            change({ ...DEFAULT_TUNED_CAR, baseId: car.baseId, name: car.name })
          }
          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg bg-slate-800 px-2.5 text-xs font-bold hover:bg-slate-700"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          처음으로
        </button>
      </div>

      <div className="relative min-h-0 flex-1">
        <div
          ref={stageRef}
          role="img"
          aria-label={`${car.name} 3D 미리보기. 드래그하면 회전합니다`}
          className="absolute inset-0"
        />
        {loadState !== 'ready' ? (
          <p
            role="status"
            className="absolute inset-0 flex items-center justify-center px-6 text-center text-xs font-semibold text-slate-300"
          >
            {loadState === 'loading'
              ? '3D 차량을 불러오는 중...'
              : '3D 차량을 표시하지 못했습니다. 창을 닫고 다시 열어 주세요.'}
          </p>
        ) : null}
      </div>

      <div
        role="tablist"
        aria-label="튜닝 부위"
        className="flex shrink-0 gap-1 overflow-x-auto border-t border-slate-800 px-2 pt-2"
      >
        {TUNING_CATEGORIES.map(({ id, labelKo, view }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`tuning-tab-${id}`}
            aria-selected={id === category.id}
            aria-controls="tuning-options"
            data-testid={`tuning-tab-${id}`}
            onClick={() => {
              setCategoryId(id);
              sceneRef.current?.setView(view);
            }}
            className={`min-h-9 shrink-0 rounded-lg px-3 text-xs font-bold ${
              id === category.id
                ? 'bg-white text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            {labelKo}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id="tuning-options"
        aria-labelledby={`tuning-tab-${category.id}`}
        className="min-h-[7.25rem] shrink-0 space-y-2 px-3 py-2.5"
      >
        {category.groups.map(({ field, labelKo, options }) => (
            <div
              key={field}
              role="group"
              aria-label={labelKo}
              className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
            >
              {options.map((option) => {
                const isSelected = car[field] === option.value;
                return (
                  <button
                    key={option.value ?? 'none'}
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={option.hex ? option.labelKo : undefined}
                    title={option.labelKo}
                    data-testid={`tuning-${field}-${(option.value ?? 'none').replace('#', '')}`}
                    onClick={() =>
                      change(applyTuningOption(car, field, option.value))
                    }
                    className={
                      option.hex
                        ? `h-10 w-10 shrink-0 rounded-full border-4 ${
                            isSelected ? 'border-white' : 'border-slate-700'
                          }`
                        : `min-h-10 shrink-0 rounded-lg border px-3 text-xs font-bold ${
                            isSelected
                              ? 'border-white bg-white text-slate-950'
                              : 'border-slate-700 text-slate-200 hover:bg-slate-800'
                          }`
                    }
                    style={option.hex ? { backgroundColor: option.hex } : undefined}
                  >
                    {option.hex ? null : option.labelKo}
                  </button>
                );
              })}
            </div>
          ))}
        {category.id === 'base' ? (
          <p className="text-[11px] text-slate-400">
            3D 모델: {TUNING_BODIES[car.baseId].credit} (
            <a
              href="https://creativecommons.org/licenses/by/4.0/deed.ko"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              CC BY 4.0
            </a>
            , 일부 수정)
          </p>
        ) : null}
      </div>
    </section>
  );
}
