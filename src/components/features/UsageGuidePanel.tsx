'use client';

import { useId, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  Clock,
  Layers,
  ListOrdered,
  Wrench,
} from 'lucide-react';
import { DilutionCalculator } from '@/components/features/DilutionCalculator';
import { ProductImage } from '@/components/features/ProductImage';
import { ResearchSourceList } from '@/components/features/ResearchSourceList';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { cn } from '@/lib/cn';
import type { WashProduct } from '@/types/wash';

export type GuideTabMode = 'summary' | 'detail';

export interface UsageGuidePanelProps {
  product: WashProduct | null;
  isUpdating?: boolean;
}

export function UsageGuidePanel({
  product,
  isUpdating = false,
}: UsageGuidePanelProps) {
  const [activeTab, setActiveTab] = useState<GuideTabMode>('summary');

  const summaryTabId = useId();
  const detailTabId = useId();
  const summaryPanelId = useId();
  const detailPanelId = useId();

  const summaryTabRef = useRef<HTMLButtonElement | null>(null);
  const detailTabRef = useRef<HTMLButtonElement | null>(null);

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'End') {
      event.preventDefault();
      setActiveTab('detail');
      detailTabRef.current?.focus();
    } else if (event.key === 'ArrowLeft' || event.key === 'Home') {
      event.preventDefault();
      setActiveTab('summary');
      summaryTabRef.current?.focus();
    }
  };

  return (
    <section
      id="usage-guide-section"
      aria-labelledby="heading-usage-guide"
      className="min-w-0 space-y-4"
    >
      <SectionHeading
        id="heading-usage-guide"
        eyebrow="R2 · USAGE GUIDE"
        title="세차용품 활용법 가이드"
        description="기본 사용 순서·주의사항 요약과 희석 비율·도구 조합·단계별 상세 가이드를 확인하세요."
      />

      {!product ? (
        <EmptyState
          title="선택된 제품이 없습니다"
          description="맞춤 추천 목록이나 동일 차량 인기 순위에서 용품을 선택하면 상세 활용법을 확인할 수 있습니다."
        />
      ) : (
        <Card className={cn(isUpdating && 'opacity-85')}>
          <div className="min-w-0 space-y-3 border-b border-slate-200 pb-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <ProductImage
                src={product.imageUrl}
                alt={`${product.brand} ${product.nameKo} 제품 사진`}
                category={product.category}
                className="h-32 w-full shrink-0 sm:h-28 sm:w-28"
                sizes="(max-width: 640px) 100vw, 112px"
              />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="info">{product.categoryLabelKo}</Badge>
                  <Badge variant="neutral">pH {product.phLevel}</Badge>
                  <Badge variant="accent">
                    세차 순서 #{product.usageSummary.sequenceOrder}
                  </Badge>
                  <Badge variant="neutral">
                    <Clock className="h-3 w-3" aria-hidden="true" />약{' '}
                    {product.usageDetail.estimatedMinutes}분 ·{' '}
                    {product.usageDetail.difficulty}
                  </Badge>
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-600">
                    {product.brand}
                  </p>
                  <h3 className="mt-0.5 break-words text-lg font-extrabold text-slate-950">
                    {product.nameKo}
                  </h3>
                  <p className="break-words text-xs font-medium text-slate-600">
                    {product.name} · 참고 가격대 {product.priceRangeKrw}
                  </p>
                </div>
              </div>
            </div>

            {product.paintMatchReason ? (
              <p className="rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2 text-xs leading-relaxed text-sky-950 break-words">
                <span className="font-bold">도장면 포인트: </span>
                {product.paintMatchReason}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs font-semibold text-slate-700">
                세차 단계: {product.usageSummary.washStage}
              </span>
              <Link
                href={`/products/${product.id}`}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-sky-700 bg-sky-50 px-3.5 py-2 text-xs font-bold text-sky-950 hover:bg-sky-100"
              >
                <span>제품 상세 페이지</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="활용법 보기 방식"
            className="mt-4 flex flex-nowrap gap-2 border-b border-slate-200"
          >
            <button
              ref={summaryTabRef}
              id={summaryTabId}
              type="button"
              role="tab"
              aria-selected={activeTab === 'summary'}
              onClick={() => setActiveTab('summary')}
              onKeyDown={handleTabKeyDown}
              className={cn(
                'relative min-h-11 flex-1 px-3 py-2.5 text-sm font-bold transition-colors',
                activeTab === 'summary'
                  ? 'text-sky-900 after:absolute after:inset-x-0 after:bottom-0 after:border-b-[3px] after:border-sky-700'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              요약 안내
            </button>
            <button
              ref={detailTabRef}
              id={detailTabId}
              type="button"
              role="tab"
              aria-selected={activeTab === 'detail'}
              onClick={() => setActiveTab('detail')}
              onKeyDown={handleTabKeyDown}
              className={cn(
                'relative min-h-11 flex-1 px-3 py-2.5 text-sm font-bold transition-colors',
                activeTab === 'detail'
                  ? 'text-sky-900 after:absolute after:inset-x-0 after:bottom-0 after:border-b-[3px] after:border-sky-700'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              상세 가이드
            </button>
          </div>

          {/* Do NOT put padding, borders, margins, or display classes on role="tabpanel" itself */}
          <div
            id={summaryPanelId}
            role="tabpanel"
            aria-labelledby={summaryTabId}
            hidden={activeTab !== 'summary'}
          >
            {activeTab === 'summary' ? (
              <div className="space-y-5 pt-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-center gap-2">
                    <ListOrdered
                      className="h-4 w-4 text-sky-800"
                      aria-hidden="true"
                    />
                    <h4 className="text-sm font-bold text-slate-950">
                      기본 사용 순서 ({product.usageSummary.washStage} ·{' '}
                      {product.usageSummary.sequenceOrder}단계)
                    </h4>
                  </div>
                  <ol className="mt-2.5 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-800">
                    {product.usageSummary.quickSteps.map((step, index) => (
                      <li
                        key={`${product.id}-quick-${index}`}
                        className="break-words"
                      >
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3.5">
                  <div className="flex items-center gap-2 text-amber-950">
                    <AlertTriangle
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <h4 className="text-sm font-bold">핵심 주의사항</h4>
                  </div>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-amber-950">
                    {product.usageSummary.precautions.map(
                      (precaution, index) => (
                        <li
                          key={`${product.id}-precaution-${index}`}
                          className="break-words"
                        >
                          {precaution}
                        </li>
                      ),
                    )}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-bold tracking-wide text-slate-700">
                    제품 핵심 특징
                  </h4>
                  <ul className="flex flex-wrap gap-1.5">
                    {product.keyFeatures.map((feature, index) => (
                      <li key={`${product.id}-feat-${index}`}>
                        <Badge variant="neutral">{feature}</Badge>
                      </li>
                    ))}
                  </ul>
                </div>

                <ResearchSourceList sources={product.sources} compact />
              </div>
            ) : null}
          </div>

          <div
            id={detailPanelId}
            role="tabpanel"
            aria-labelledby={detailTabId}
            hidden={activeTab !== 'detail'}
          >
            {activeTab === 'detail' ? (
              <div className="space-y-6 pt-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Layers
                      className="h-4 w-4 text-sky-800"
                      aria-hidden="true"
                    />
                    <h4 className="text-sm font-bold text-slate-950">
                      희석 비율 안내 및 계산
                    </h4>
                  </div>
                  <ul className="space-y-2">
                    {product.usageDetail.dilutionRatios.map((ratio) => (
                      <li
                        key={`${ratio.method}-${ratio.ratioText}`}
                        className="rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-slate-950">
                            {ratio.method}
                          </span>
                          <Badge variant="info">{ratio.ratioText}</Badge>
                        </div>
                        <p className="mt-1 break-words">{ratio.note}</p>
                      </li>
                    ))}
                  </ul>

                  <DilutionCalculator key={product.id} product={product} />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Wrench
                      className="h-4 w-4 text-sky-800"
                      aria-hidden="true"
                    />
                    <h4 className="text-sm font-bold text-slate-950">
                      추천 도구 조합
                    </h4>
                  </div>
                  <ul className="space-y-2">
                    {product.usageDetail.toolCombinations.map((tool, index) => (
                      <li
                        key={`${product.id}-tool-${index}`}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs leading-relaxed"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="font-bold text-slate-950">
                            {tool.name}
                          </span>
                          <Badge variant="neutral">{tool.role}</Badge>
                        </div>
                        <p className="mt-1 break-words text-slate-700">
                          {tool.reasonForMaterial}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-slate-950">
                    단계별 상세 사용 가이드
                  </h4>
                  <ol className="space-y-2.5">
                    {product.usageDetail.stepByStepGuide.map((step) => (
                      <li
                        key={`${product.id}-step-${step.stepNumber}`}
                        className="rounded-xl border border-slate-200 bg-white p-3.5 text-sm leading-relaxed"
                      >
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-800 text-xs font-bold text-white">
                            {step.stepNumber}
                          </span>
                          <h5 className="font-bold text-slate-950">
                            {step.title}
                          </h5>
                        </div>
                        <p className="mt-2 break-words text-slate-800">
                          {step.instruction}
                        </p>
                        {step.tip ? (
                          <p className="mt-2 rounded-lg bg-sky-50 px-2.5 py-1.5 text-xs text-sky-950">
                            <span className="font-bold">TIP:</span> {step.tip}
                          </p>
                        ) : null}
                        {step.caution ? (
                          <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-950">
                            <span className="font-bold">주의:</span>{' '}
                            {step.caution}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                </div>

                <ResearchSourceList sources={product.sources} compact />
              </div>
            ) : null}
          </div>
        </Card>
      )}
    </section>
  );
}
