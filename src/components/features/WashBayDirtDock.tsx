'use client';

import { Droplets } from 'lucide-react';
import { CAR_PART_META, getPartDirtLevels } from '@/lib/dirt-analyzer';
import type { CarPartId, DirtAnalysisResult } from '@/types/wash';

const DIRT_LEVELS = [
  { label: '깨끗함', score: 0 },
  { label: '약간', score: 25 },
  { label: '보통', score: 50 },
  { label: '심함', score: 75 },
  { label: '매우 심함', score: 100 },
] as const;

export interface WashBayDirtDockProps {
  dirt: DirtAnalysisResult;
  /** Part being edited, or null for the whole car */
  targetPart: CarPartId | null;
  onSelectTarget: (partId: CarPartId | null) => void;
  onChangeLevel: (partId: CarPartId | null, score: number) => void;
}

/** Dirt picker right under the 3D bay so the car stays in view while editing */
export function WashBayDirtDock({
  dirt,
  targetPart,
  onSelectTarget,
  onChangeLevel,
}: WashBayDirtDockProps) {
  const partDirt = getPartDirtLevels(dirt);
  const value = targetPart ? partDirt[targetPart] : dirt.overallDirtScore;
  const targets = [
    { id: null, label: '전체' },
    ...CAR_PART_META.map((part) => ({ id: part.id, label: part.shortLabelKo })),
  ];
  const targetLabel =
    targets.find((target) => target.id === targetPart)?.label ?? '전체';

  return (
    <div
      role="group"
      aria-label="차량 수정: 오염도 선택"
      data-testid="wash-bay-dirt-dock"
      className="mx-auto mt-3 w-[var(--content)] space-y-2.5 rounded-2xl border border-white/15 bg-white/10 p-3 text-white backdrop-blur-md"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 inline-flex items-center gap-1.5 text-sm font-bold">
          <Droplets className="h-4 w-4 text-[#FF5A1F]" aria-hidden="true" />
          차량 수정 · 오염도
        </span>
        {targets.map((target) => (
          <button
            key={target.id ?? 'all'}
            type="button"
            data-testid={`bay-dirt-target-${target.id ?? 'all'}`}
            aria-pressed={target.id === targetPart}
            onClick={() => onSelectTarget(target.id)}
            className={`min-h-[32px] rounded-full px-3 text-xs font-bold transition ${
              target.id === targetPart
                ? 'bg-white text-slate-900'
                : 'border border-white/20 bg-white/10 text-slate-100 hover:bg-white/20'
            }`}
          >
            {target.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex flex-wrap gap-1.5">
          {DIRT_LEVELS.map((level) => (
            <button
              key={level.score}
              type="button"
              data-testid={`bay-dirt-level-${level.score}`}
              aria-pressed={value === level.score}
              onClick={() => onChangeLevel(targetPart, level.score)}
              className={`min-h-[32px] rounded-lg px-3 text-xs font-bold transition ${
                value === level.score
                  ? 'bg-[#FF5A1F] text-white'
                  : 'border border-white/20 bg-black/25 text-slate-100 hover:bg-black/40'
              }`}
            >
              {level.label}
            </button>
          ))}
        </div>
        <div className="flex min-w-[180px] flex-1 items-center gap-2">
          <input
            type="range"
            min={0}
            max={100}
            value={value}
            aria-label={`${targetLabel} 오염도 (3D 베이)`}
            data-testid="bay-dirt-slider"
            onChange={(e) => onChangeLevel(targetPart, Number(e.target.value))}
            className="h-6 min-w-0 flex-1 cursor-pointer accent-[#FF5A1F]"
          />
          <output className="w-20 shrink-0 text-right text-xs font-bold tabular-nums">
            {targetLabel} {value}%
          </output>
        </div>
      </div>
    </div>
  );
}
