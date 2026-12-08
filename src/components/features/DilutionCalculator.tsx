'use client';

import { useId, useRef, useState } from 'react';
import { Calculator, Info } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import type { DilutionRatio, WashProduct } from '@/types/wash';

export interface ClientDilutionCalculationOptions {
  pirPercent?: number;
}

export interface ClientDilutionCalculationResult {
  productMl: number;
  waterMl: number;
  formulaNote: string;
}

function round1(value: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }
  const scaled = value * 10;
  if (!Number.isFinite(scaled)) {
    return value;
  }
  const rounded = Math.round(scaled) / 10;
  return rounded === 0 ? 0 : rounded;
}

export function calculateClientDilutionAmount(
  ratio: DilutionRatio,
  waterVolumeMl: number,
  options?: ClientDilutionCalculationOptions,
): ClientDilutionCalculationResult {
  if (!Number.isFinite(waterVolumeMl) || waterVolumeMl <= 0) {
    return {
      productMl: 0,
      waterMl: 0,
      formulaNote:
        ratio.type === 'rtu'
          ? '원액 사용 (RTU) — 0보다 큰 기준 용량(mL)을 입력해 주세요.'
          : '물 용량은 0보다 큰 유한한 값이어야 합니다.',
    };
  }

  if (ratio.type === 'rtu') {
    const productMl = round1(waterVolumeMl);
    return {
      productMl,
      waterMl: 0,
      formulaNote: `희석 없이 원액 그대로 사용 (RTU · 기준 용량 ${productMl}mL, 물 추가 없음)`,
    };
  }

  if (ratio.type === 'ratio') {
    const denominator = ratio.ratioDenominator;
    if (
      denominator === undefined ||
      !Number.isFinite(denominator) ||
      denominator <= 0
    ) {
      return {
        productMl: 0,
        waterMl: round1(waterVolumeMl),
        formulaNote: '유효하지 않은 희석 비율입니다.',
      };
    }

    const waterMl = round1(waterVolumeMl);
    const rawProductMl = waterVolumeMl / denominator;
    if (!Number.isFinite(rawProductMl)) {
      return {
        productMl: 0,
        waterMl,
        formulaNote: '계산 가능한 범위를 초과한 희석 비율입니다.',
      };
    }
    const productMl = round1(rawProductMl);
    return {
      productMl,
      waterMl,
      formulaNote: `1:${denominator} 희석 기준 (물 ${waterMl}mL당 원액 ${productMl}mL)`,
    };
  }

  const defaultPir = ratio.pirMinPercent ?? 1;
  const rawPir = options?.pirPercent ?? defaultPir;

  if (!Number.isFinite(rawPir) || rawPir <= 0) {
    return {
      productMl: 0,
      waterMl: round1(waterVolumeMl),
      formulaNote: 'PIR(%)는 0보다 큰 유한한 값이어야 합니다.',
    };
  }

  const effectivePir = Math.min(100, rawPir);
  const waterMl = round1(waterVolumeMl);
  const productMl = round1(waterVolumeMl * (effectivePir / 100));

  let rangeNote = '';
  if (
    ratio.pirMinPercent !== undefined &&
    ratio.pirMaxPercent !== undefined
  ) {
    const minMl = round1(waterVolumeMl * (ratio.pirMinPercent / 100));
    const maxMl = round1(waterVolumeMl * (ratio.pirMaxPercent / 100));
    rangeNote = ` · 권장 범위 ${ratio.pirMinPercent}%~${ratio.pirMaxPercent}% (${minMl}mL~${maxMl}mL)`;
  } else if (ratio.pirMinPercent !== undefined) {
    const minMl = round1(waterVolumeMl * (ratio.pirMinPercent / 100));
    rangeNote = ` · 최소 권장 ${ratio.pirMinPercent}% (${minMl}mL)`;
  }

  return {
    productMl,
    waterMl,
    formulaNote: `PIR ${effectivePir}% 기준 (총 토출량 ${waterMl}mL당 원액 ${productMl}mL${rangeNote})`,
  };
}

const WATER_TOOL_PRESETS = [
  { ml: 1000, label: '폼랜스 1L (1000 mL)' },
  { ml: 1500, label: '압축분무기 1.5L (1500 mL)' },
  { ml: 10000, label: '버킷 10L (10000 mL)' },
  { ml: 20000, label: '대형 버킷 20L (20000 mL)' },
] as const;

function formatCapEquivalent(ml: number): string {
  if (!Number.isFinite(ml) || ml <= 0) return '';
  const caps = Math.round((ml / 10) * 10) / 10;
  return `약 ${caps}뚜껑 (일반 10mL 캡 기준)`;
}

export interface DilutionCalculatorProps {
  product: WashProduct;
}

export function DilutionCalculator({ product }: DilutionCalculatorProps) {
  const ratios = product.usageDetail.dilutionRatios;
  const firstRatio = ratios.at(0);

  const [selectedRatioIndex, setSelectedRatioIndex] = useState(0);
  const [waterInput, setWaterInput] = useState(() =>
    String(firstRatio?.defaultWaterMl ?? 1000),
  );
  const [pirInput, setPirInput] = useState(() =>
    String(firstRatio?.pirMinPercent ?? 1),
  );
  const [hasEditedWater, setHasEditedWater] = useState(false);

  const waterInputId = useId();
  const waterHintId = useId();
  const pirInputId = useId();
  const pirHintId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeRatio = ratios.at(selectedRatioIndex) ?? firstRatio;

  if (!activeRatio) {
    return null;
  }

  const trimmedWater = waterInput.trim();
  const parsedWater = trimmedWater === '' ? 0 : Number(trimmedWater);
  const isWaterValid =
    trimmedWater !== '' && Number.isFinite(parsedWater) && parsedWater > 0;

  const trimmedPir = pirInput.trim();
  const parsedPir =
    trimmedPir === ''
      ? (activeRatio.pirMinPercent ?? 1)
      : Number(trimmedPir);
  const effectivePirOption =
    activeRatio.type === 'pir_percent' ? parsedPir : undefined;

  const calculation = calculateClientDilutionAmount(
    activeRatio,
    isWaterValid ? parsedWater : 0,
    effectivePirOption !== undefined
      ? { pirPercent: effectivePirOption }
      : undefined,
  );

  const handleSelectRatio = (index: number, ratio: DilutionRatio) => {
    setSelectedRatioIndex(index);
    setWaterInput(String(ratio.defaultWaterMl ?? 1000));
    setPirInput(String(ratio.pirMinPercent ?? 1));
    setHasEditedWater(false);
  };

  const handleRatioKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    if (ratios.length === 0) {
      return;
    }

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (currentIndex + 1) % ratios.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (currentIndex - 1 + ratios.length) % ratios.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = ratios.length - 1;
    }

    if (nextIndex === null) {
      return;
    }

    const targetRatio = ratios.at(nextIndex);
    if (!targetRatio) {
      return;
    }

    event.preventDefault();
    handleSelectRatio(nextIndex, targetRatio);
    tabRefs.current.at(nextIndex)?.focus();
  };

  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50/90 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-sky-800" aria-hidden="true" />
          <h4 className="text-sm font-bold text-slate-950">
            실시간 희석량 계산기
          </h4>
        </div>
        <Badge variant="info">{activeRatio.ratioText}</Badge>
      </div>

      <div className="mt-3 space-y-2">
        <p className="text-xs font-semibold text-slate-700">희석 방식 선택</p>
        <div
          role="tablist"
          aria-label="희석 방식 선택"
          className="flex flex-wrap gap-2"
        >
          {ratios.map((ratio, idx) => {
            const isSelected = idx === selectedRatioIndex;
            return (
              <button
                key={`${ratio.method}-${ratio.ratioText}`}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectRatio(idx, ratio)}
                onKeyDown={(event) => handleRatioKeyDown(event, idx)}
                className={cn(
                  'min-h-11 rounded-xl border-2 px-3 py-2 text-left text-xs font-semibold transition-colors',
                  isSelected
                    ? 'border-sky-700 bg-white text-sky-950 shadow-xs'
                    : 'border-slate-200 bg-white/70 text-slate-700 hover:border-slate-300 hover:bg-white',
                )}
              >
                <span className="block">{ratio.method}</span>
                <span className="mt-0.5 block text-[11px] font-medium text-slate-600">
                  {ratio.ratioText}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {activeRatio.type === 'rtu' ? (
        <div
          role="note"
          className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-bold">희석 없이 원액 그대로 사용 (RTU)</p>
            <p className="mt-0.5 text-amber-900">{activeRatio.note}</p>
          </div>
        </div>
      ) : null}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-1.5">
          <label
            htmlFor={waterInputId}
            className="block text-sm font-semibold text-slate-900"
          >
            {activeRatio.type === 'rtu'
              ? '기준 용량 (mL · 원액 사용량 확인)'
              : activeRatio.type === 'pir_percent'
                ? '총 토출·희석 용량 (물 기준 mL)'
                : '물 용량 (mL)'}
          </label>
          <p id={waterHintId} className="text-xs text-slate-600">
            500 ~ 20,000 mL 이상 자유롭게 입력할 수 있습니다.
          </p>
          <input
            id={waterInputId}
            name="waterVolumeMl"
            type="number"
            inputMode="decimal"
            min={1}
            max={100000}
            step="any"
            value={waterInput}
            onChange={(event) => {
              setWaterInput(event.target.value);
            }}
            onBlur={() => setHasEditedWater(true)}
            aria-describedby={waterHintId}
            aria-invalid={hasEditedWater && !isWaterValid ? true : undefined}
            className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base font-medium text-slate-950"
          />
          {!isWaterValid ? (
            <p className="text-xs font-medium text-rose-800" role="alert">
              0보다 큰 용량(mL)을 입력해 주세요.
            </p>
          ) : null}
        </div>

        {activeRatio.type === 'pir_percent' ? (
          <div className="min-w-0 space-y-1.5">
            <label
              htmlFor={pirInputId}
              className="block text-sm font-semibold text-slate-900"
            >
              목표 PIR 농도 (%)
            </label>
            <p id={pirHintId} className="text-xs text-slate-600">
              권장 PIR: {activeRatio.pirMinPercent ?? 1}% ~{' '}
              {activeRatio.pirMaxPercent ?? 100}%
            </p>
            <input
              id={pirInputId}
              name="pirPercent"
              type="number"
              inputMode="decimal"
              min={0.1}
              max={100}
              step="0.1"
              value={pirInput}
              onChange={(event) => setPirInput(event.target.value)}
              aria-describedby={pirHintId}
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base font-medium text-slate-950"
            />
          </div>
        ) : (
          <div className="min-w-0 space-y-1.5">
            <p className="text-sm font-semibold text-slate-900">빠른 용량 선택</p>
            <p className="text-xs text-slate-600">자주 쓰는 버킷·분무기 용량</p>
            <div className="flex flex-wrap gap-2">
              {WATER_TOOL_PRESETS.map((preset) => (
                <button
                  key={preset.ml}
                  type="button"
                  onClick={() => {
                    setWaterInput(String(preset.ml));
                    setHasEditedWater(true);
                  }}
                  className={cn(
                    'min-h-11 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors',
                    parsedWater === preset.ml
                      ? 'border-sky-700 bg-sky-50 text-sky-950'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100',
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <output
        htmlFor={
          activeRatio.type === 'pir_percent'
            ? `${waterInputId} ${pirInputId}`
            : waterInputId
        }
        role="status"
        aria-live="polite"
        className="mt-4 block rounded-xl border border-sky-200 bg-white p-3.5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-slate-600">
              계산된 필요 원액량
            </p>
            <p className="mt-0.5 text-xl font-extrabold text-sky-900">
              {calculation.productMl} mL
            </p>
            {calculation.productMl > 0 ? (
              <p
                data-testid="dilution-cap-hint"
                className="mt-0.5 text-[11px] font-semibold text-slate-500"
              >
                {formatCapEquivalent(calculation.productMl)}
              </p>
            ) : null}
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold text-slate-600">
              {activeRatio.type === 'rtu' ? '물 희석 여부' : '기준 물 용량'}
            </p>
            <p className="mt-0.5 text-sm font-bold text-slate-900">
              {activeRatio.type === 'rtu'
                ? '물 추가 없음 (RTU)'
                : `${calculation.waterMl} mL`}
            </p>
          </div>
        </div>
        <p className="mt-2 border-t border-slate-100 pt-2 text-xs leading-relaxed text-slate-700">
          {calculation.formulaNote}
        </p>
      </output>
    </div>
  );
}
