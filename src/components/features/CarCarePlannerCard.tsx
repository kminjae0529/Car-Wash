'use client';

import { useMemo, useState } from 'react';
import { Droplets, Layers, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import {
  buildSafeStarterKit,
  evaluateCoatingSelfCheck,
  type ParkingEnvironment,
  type StarterKitTier,
  type WashFrequency,
  type WaterBeadingState,
} from '@/lib/care-planner';
import type { SurfaceMaterialId, WashProduct } from '@/types/wash';

export interface CarCarePlannerCardProps {
  vehicleLabel: string;
  materialId: SurfaceMaterialId;
  materialNameKo: string;
  recommendedProducts: readonly WashProduct[];
  onSelectProduct?: (productId: string) => void;
}

function formatKrw(amount: number): string {
  return `${amount.toLocaleString('ko-KR')}원`;
}

export function CarCarePlannerCard({
  vehicleLabel,
  materialId,
  materialNameKo,
  recommendedProducts,
  onSelectProduct,
}: CarCarePlannerCardProps) {
  const [activeMode, setActiveMode] = useState<'kit' | 'coating'>('kit');
  const [tier, setTier] = useState<StarterKitTier>('balanced');

  const [beading, setBeading] = useState<WaterBeadingState>('weak');
  const [parking, setParking] = useState<ParkingEnvironment>('mixed');
  const [washFreq, setWashFreq] = useState<WashFrequency>('biweekly');

  const kitPlan = useMemo(
    () => buildSafeStarterKit(recommendedProducts, tier),
    [recommendedProducts, tier],
  );

  const coatingCheck = useMemo(
    () =>
      evaluateCoatingSelfCheck({
        beading,
        parking,
        washFreq,
        materialId,
      }),
    [beading, parking, washFreq, materialId],
  );

  return (
    <Card className="space-y-4 p-5 sm:p-6" data-testid="car-care-planner-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge variant="info">MY CAR SAFE CARE PLANNER</Badge>
          <h3 className="mt-1.5 text-base font-extrabold text-slate-950">
            {vehicleLabel} · {materialNameKo} 맞춤 관리 도우미
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            선택한 재질에 위험한 성분을 제외한 첫 세차 준비물 조합과 현재 도장 발수 상태를 바로 점검하세요.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="맞춤 관리 도우미 모드"
          className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'kit'}
            data-testid="planner-tab-kit"
            onClick={() => setActiveMode('kit')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
              activeMode === 'kit'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
            첫 세차 준비물 조합
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'coating'}
            data-testid="planner-tab-coating"
            onClick={() => setActiveMode('coating')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
              activeMode === 'coating'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Droplets className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            발수·코팅 셀프 체크
          </button>
        </div>
      </div>

      {activeMode === 'kit' ? (
        <div className="space-y-3" data-testid="starter-kit-panel">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'light', label: '가볍게 시작' },
                  { id: 'balanced', label: '표준 관리 세트' },
                  { id: 'thorough', label: '풀 케어 구성' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`kit-tier-${opt.id}`}
                  aria-pressed={tier === opt.id}
                  onClick={() => setTier(opt.id)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    tier === opt.id
                      ? 'border-slate-950 bg-slate-950 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-extrabold text-sky-950">
              예상 준비 범위: {formatKrw(kitPlan.minTotalKrw)} ~{' '}
              {formatKrw(kitPlan.maxTotalKrw)}
            </div>
          </div>

          <p className="text-xs text-slate-600">{kitPlan.summary}</p>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {kitPlan.items.map((item) => (
              <div
                key={item.product.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div>
                  <span className="text-[11px] font-extrabold text-sky-800">
                    {item.roleLabel}
                  </span>
                  <p className="mt-0.5 text-sm font-extrabold text-slate-950">
                    {item.product.nameKo}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    {item.product.priceRangeKrw}
                  </p>
                </div>
                {onSelectProduct ? (
                  <button
                    type="button"
                    onClick={() => onSelectProduct(item.product.id)}
                    className="mt-2.5 w-fit rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 hover:border-sky-400 hover:text-sky-900"
                  >
                    활용법 · 희석비 보기 →
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4" data-testid="coating-self-check-panel">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-xs font-extrabold text-slate-800">
                1. 비 온 뒤 물방울 상태
              </p>
              <div className="mt-2 flex flex-col gap-1.5">
                {(
                  [
                    { id: 'strong', label: '동그랗게 잘 맺힘' },
                    { id: 'weak', label: '반쯤 퍼져 흐름' },
                    { id: 'flat', label: '넓게 퍼져 안 구름' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={beading === opt.id}
                    onClick={() => setBeading(opt.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-bold transition ${
                      beading === opt.id
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-xs font-extrabold text-slate-800">
                2. 평소 주 주차 환경
              </p>
              <div className="mt-2 flex flex-col gap-1.5">
                {(
                  [
                    { id: 'indoor', label: '지하·실내 주차장' },
                    { id: 'mixed', label: '실내·야외 반반' },
                    { id: 'outdoor', label: '야외 노상 주차' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={parking === opt.id}
                    onClick={() => setParking(opt.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-bold transition ${
                      parking === opt.id
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-xs font-extrabold text-slate-800">
                3. 평소 세차 빈도
              </p>
              <div className="mt-2 flex flex-col gap-1.5">
                {(
                  [
                    { id: 'weekly', label: '주 1회 이상' },
                    { id: 'biweekly', label: '2주에 1회' },
                    { id: 'monthly_plus', label: '월 1회 이하' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={washFreq === opt.id}
                    onClick={() => setWashFreq(opt.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-bold transition ${
                      washFreq === opt.id
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div
            data-testid="coating-self-check-result"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <ShieldCheck
                  className="h-4 w-4 text-emerald-700"
                  aria-hidden="true"
                />
                <span className="text-sm font-extrabold text-slate-950">
                  도장 보호력 {coatingCheck.healthScore}점 ·{' '}
                  {coatingCheck.statusLabel}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-700">
                {coatingCheck.advice}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-300 bg-white px-3.5 py-2.5 text-xs">
              <p className="font-bold text-slate-500">맞춤 추천 코팅제</p>
              <p className="mt-0.5 font-extrabold text-emerald-900">
                {coatingCheck.recommendedPreset.nameKo} (
                {coatingCheck.recommendedPreset.durationDays}일)
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-slate-600">
                세차일지 등록 시 {coatingCheck.suggestedReminderDays}일 뒤(종료 D-14) 자동 알림
              </p>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
