'use client';

import { useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { RotateCcw, Shuffle } from 'lucide-react';
import { TuningCarSelect, TuningCarShortcuts } from '@/components/features/TuningCarPicker';
import { applyTuningOption, randomizeTuning } from '@/data/tuning-options';
import { isLowFidelityRepaint } from '@/data/vehicle-colors';
import { VEHICLE_MODELS } from '@/data/vehicles';
import { FloatingCarBarButton } from '@/components/features/FloatingCarBarButton';
import { isInsideCarBar, updateOwnCarBar } from '@/lib/mac-car-bar';
import { TUNING_BODIES } from '@/lib/tuning-bodies';
import { createStockCar, getTuningCategories } from '@/lib/tuned-vehicle';
import {
  getClientTunedCarState,
  getServerTunedCarState,
  subscribeTunedCar,
  updateTunedCar,
} from '@/lib/tuned-car-storage';
import type { TuningScene } from '@/lib/tuning-scene';
import { useCustomVehicles, useUserTurntable } from '@/lib/user-turntable-registry';
import { TunedCarSchema, type TunedCar } from '@/types/wash';

export interface TuningStudioProps {
  /** Vehicle chosen on the home screen, offered as a shortcut */
  currentVehicleId?: string;
  /** The 3D view takes the height that is left inside this box */
  className?: string;
}

/** Build your own car from a 3D body or from the photos of a real vehicle. Every change is animated and saved in this browser */
export function TuningStudio({ currentVehicleId, className = '' }: TuningStudioProps) {
  const savedState = useSyncExternalStore(
    subscribeTunedCar,
    getClientTunedCarState,
    getServerTunedCarState,
  );
  const { car: savedCar } = savedState;
  const customVehicles = useCustomVehicles();
  const ownTurntable = useUserTurntable(savedCar.vehicleId ?? '');
  const vehicle = [...customVehicles, ...VEHICLE_MODELS].find(
    ({ id }) => id === savedCar.vehicleId,
  );
  // A car the user registered and later deleted falls back to the 3D body
  const car = useMemo(
    () => (vehicle ? savedCar : { ...savedCar, vehicleId: null }),
    [savedCar, vehicle],
  );
  const stageKind = car.vehicleId ? `photo:${ownTurntable?.renderId ?? ''}` : 'model';
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<TuningScene | null>(null);
  const [categoryId, setCategoryId] = useState('base');
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [isBusy, setIsBusy] = useState(false);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [hasWheels, setHasWheels] = useState(true);
  const categories = getTuningCategories(car.vehicleId, hasWheels);
  const category = categories.find(({ id }) => id === categoryId) ?? categories[0]!;
  const getLatest = useEffectEvent(() => ({ car, view: category.view }));

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let isCancelled = false;
    let ownScene: TuningScene | null = null;
    void (async () => {
      setLoadState('loading');
      try {
        const create =
          stageKind === 'model'
            ? (await import('@/lib/tuning-scene')).createTuningScene
            : (await import('@/lib/tuning-photo-scene')).createPhotoTuningScene;
        if (isCancelled) return;
        const scene = create(stage, {
          isReducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          onBusyChange: setIsBusy,
          onSnapshot: (snapshot) => updateTunedCar({ snapshot }),
        });
        ownScene = scene;
        sceneRef.current = scene;
        scene.setView(getLatest().view);
        await scene.apply(getLatest().car, true);
        if (isCancelled) return;
        setHasWheels(scene.hasWheels());
        setLoadState('ready');
      } catch {
        if (!isCancelled) setLoadState('error');
      }
    })();
    return () => {
      isCancelled = true;
      ownScene?.dispose();
      sceneRef.current = null;
    };
  }, [stageKind]);

  // Also runs when another window changes the car
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || loadState === 'loading') return;
    scene
      .apply(car)
      .then(() => {
        if (sceneRef.current !== scene) return;
        setHasWheels(scene.hasWheels());
        setLoadState('ready');
      })
      .catch(() => {
        if (sceneRef.current === scene) setLoadState('error');
      });
  }, [car, loadState]);

  // Only does something inside the menu bar app
  useEffect(() => {
    // A car registered in another browser cannot be drawn here: keep the picture that came with it
    const isDrawable = !savedState.car.vehicleId || Boolean(vehicle);
    if (savedState.snapshot && isDrawable) updateOwnCarBar(savedState);
  }, [savedState, vehicle]);

  const change = (next: TunedCar) => {
    if (next === car) return;
    updateTunedCar(isInsideCarBar() ? { car: next, widgetSubject: 'tuned' } : { car: next });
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
      className={`tuning-studio flex flex-col overflow-hidden bg-slate-950 text-white ${className}`}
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
          onClick={() => change(randomizeTuning(car, Math.random, categories))}
          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg bg-slate-800 px-2.5 text-xs font-bold hover:bg-slate-700"
        >
          <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
          랜덤
        </button>
        <button
          type="button"
          data-testid="tuning-reset-btn"
          onClick={() => change(createStockCar(car, car.vehicleId))}
          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg bg-slate-800 px-2.5 text-xs font-bold hover:bg-slate-700"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          처음으로
        </button>
        <FloatingCarBarButton />
      </div>

      <TuningCarSelect
        car={car}
        customVehicles={customVehicles}
        onPickVehicle={(vehicleId) => change(createStockCar(car, vehicleId))}
        onPickBody={(baseId) => change(createStockCar({ ...car, baseId }, null))}
      />

      <div className="tuning-studio-stage relative min-h-0 flex-1">
        <div
          ref={stageRef}
          role="img"
          aria-label={`${car.name} 미리보기. 드래그하면 회전합니다`}
          data-testid="tuning-stage"
          data-vehicle={car.vehicleId ?? car.baseId}
          className="absolute inset-0"
        />
        {loadState !== 'ready' ? (
          <p
            role="status"
            className="absolute inset-0 flex items-center justify-center px-6 text-center text-xs font-semibold text-slate-300"
          >
            {loadState === 'loading'
              ? '차량을 불러오는 중...'
              : '차량을 표시하지 못했습니다. 창을 닫고 다시 열어 주세요.'}
          </p>
        ) : null}
      </div>

      <div
        role="tablist"
        aria-label="튜닝 부위"
        className="flex shrink-0 gap-1 overflow-x-auto border-t border-slate-800 px-2 pt-2"
      >
        {categories.map(({ id, labelKo, view }) => (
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
        {category.id === 'base' ? (
          <TuningCarShortcuts
            vehicleId={car.vehicleId}
            currentVehicleId={currentVehicleId}
            customVehicles={customVehicles}
            onPick={(vehicleId) => change(createStockCar(car, vehicleId))}
          />
        ) : null}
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
        {category.id === 'base' && !car.vehicleId ? (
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
        {category.id === 'paint' &&
        car.vehicleId &&
        isLowFidelityRepaint(car.vehicleId, { hex: car.paintHex }) ? (
          <p data-testid="tuning-paint-note" className="text-[11px] text-slate-300">
            어두운 색 차를 찍은 사진이라 밝은 색을 칠하면 얼룩져 보일 수 있습니다.
          </p>
        ) : null}
        {category.id === 'base' && car.vehicleId ? (
          <p data-testid="tuning-photo-note" className="text-[11px] text-slate-300">
            {ownTurntable
              ? '직접 찍은 영상의 차는 색과 휠을 바꿀 수 없습니다. 언더글로만 바꿀 수 있습니다.'
              : hasWheels
                ? '실차 사진이라 색상, 휠, 캘리퍼, 언더글로를 바꿀 수 있습니다. 랩핑, 차고, 스포일러, 틴팅은 3D 차체에서만 됩니다.'
                : '이 차는 사진에 휠이 잘 보이지 않아 색상과 언더글로만 바꿀 수 있습니다.'}
          </p>
        ) : null}
      </div>
    </section>
  );
}
