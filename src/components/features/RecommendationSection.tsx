'use client';

import Link from 'next/link';
import {
  AlertOctagon,
  ArrowUpRight,
  Ban,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { ResearchSourceList } from '@/components/features/ResearchSourceList';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { PRODUCT_CATEGORY_LABELS } from '@/components/ui/labels';
import { cn } from '@/lib/cn';
import type { RecommendationResult, RecommendedProductItem } from '@/types/wash';

export interface RecommendationSectionProps {
  recommendations: RecommendationResult;
  activeProductId: string | null;
  onSelectProduct: (productId: string) => void;
  isUpdating?: boolean;
}

function ProductRecommendationCard({
  item,
  isActive,
  onSelectProduct,
}: {
  item: RecommendedProductItem;
  isActive: boolean;
  onSelectProduct: (productId: string) => void;
}) {
  const { product } = item;

  return (
    <Card as="article" highlighted={isActive} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={item.suitability === 'recommended' ? 'success' : 'info'}>
            {item.suitability === 'recommended' ? '재질 권장' : '안전 사용'}
          </Badge>
          <Badge variant="neutral">{product.categoryLabelKo}</Badge>
          <Badge variant="neutral">pH {product.phLevel}</Badge>
          {item.segmentMatched ? (
            <Badge variant="accent">차종 세그먼트 일치</Badge>
          ) : null}
        </div>
        <span className="text-xs font-semibold text-slate-600">
          {product.priceRangeKrw}
        </span>
      </div>

      <div className="min-w-0">
        <p className="text-xs font-bold text-slate-600">{product.brand}</p>
        <h4 className="mt-0.5 break-words text-base font-extrabold text-slate-950">
          {product.nameKo}
        </h4>
        <p className="break-words text-xs font-medium text-slate-600">
          {product.name}
        </p>
      </div>

      <p className="rounded-xl border border-slate-200 bg-slate-50/90 px-3 py-2 text-xs leading-relaxed text-slate-800 break-words">
        {item.compatibilityNote}
      </p>

      <ul className="flex flex-wrap gap-1.5">
        {product.keyFeatures.slice(0, 3).map((feature, index) => (
          <li key={`${product.id}-kf-${index}`}>
            <Badge variant="neutral">{feature}</Badge>
          </li>
        ))}
      </ul>

      <ResearchSourceList sources={product.sources} compact />

      <footer className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => onSelectProduct(product.id)}
          aria-pressed={isActive}
          className={cn(
            'inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-bold transition-colors',
            isActive
              ? 'border-sky-800 bg-sky-800 text-white'
              : 'border-sky-700 bg-white text-sky-900 hover:bg-sky-50',
          )}
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{isActive ? '선택된 가이드' : '활용법 보기'}</span>
          <span className="visually-hidden"> ({product.nameKo})</span>
        </button>

        <Link
          href={`/products/${product.id}`}
          className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
        >
          <span>상세 페이지</span>
          <span className="visually-hidden"> ({product.nameKo})</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </Link>
      </footer>
    </Card>
  );
}

export function RecommendationSection({
  recommendations,
  activeProductId,
  onSelectProduct,
  isUpdating = false,
}: RecommendationSectionProps) {
  const {
    vehicle,
    material,
    primaryShampoosOrCleaners,
    complementaryProducts,
    excludedWarnings,
  } = recommendations;

  return (
    <section
      id="recommendations-section"
      aria-labelledby="heading-recommendations"
      className={cn('min-w-0 space-y-6', isUpdating && 'opacity-85')}
    >
      <SectionHeading
        id="heading-recommendations"
        eyebrow="R1 · VEHICLE & MATERIAL MATCH"
        title="차량·재질별 맞춤 세차용품 추천"
        description={`${vehicle.brand} ${vehicle.modelNameKo} · ${material.nameKo} 기준 안전성이 검증된 카샴푸·전용 클리너와 금지 성분 경고를 안내합니다.`}
        badge={
          <Badge variant="info">
            추천 {recommendations.allRecommended.length}종 · 제외{' '}
            {excludedWarnings.length}종
          </Badge>
        }
      />

      <Card className="space-y-4 border-sky-200 bg-sky-50/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-sky-900">
              {material.nameEn}
            </p>
            <h3 className="text-base font-extrabold text-slate-950">
              {material.nameKo} 재질 안전 규칙
            </h3>
          </div>
          <Badge variant="info">권장 {material.recommendedPhRange}</Badge>
        </div>

        <p className="text-sm leading-relaxed text-slate-800">
          {material.description}
        </p>

        <div className="rounded-xl border border-sky-200 bg-white p-3.5 text-sm leading-relaxed text-slate-900">
          <span className="font-bold text-sky-950">핵심 기준: </span>
          {material.keyRuleSummary}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-rose-950">
              <Ban className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>피해야 할 성분·도구</span>
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-rose-950">
              {material.avoidIngredients.map((item, idx) => (
                <li key={`${material.id}-avoid-${idx}`} className="break-words">
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>치명적 손상 예방 주의사항</span>
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-amber-950">
              {material.criticalWarnings.map((warning, idx) => (
                <li key={`${material.id}-warn-${idx}`} className="break-words">
                  {warning}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <ResearchSourceList
          sources={material.sources}
          heading="재질 관리 기준 리서치 출처"
          compact
        />
      </Card>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-sky-800" aria-hidden="true" />
          <h3 className="text-base font-bold text-slate-950">
            핵심 추천 제품 (카샴푸 · 전용 클리너) ({primaryShampoosOrCleaners.length})
          </h3>
        </div>
        {primaryShampoosOrCleaners.length === 0 ? (
          <EmptyState
            title="직접 분류된 주력 세정제가 없습니다"
            description="아래 보조 케어 제품과 재질 안전 가이드를 참고해 주세요."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {primaryShampoosOrCleaners.map((item) => (
              <ProductRecommendationCard
                key={item.product.id}
                item={item}
                isActive={item.product.id === activeProductId}
                onSelectProduct={onSelectProduct}
              />
            ))}
          </div>
        )}
      </div>

      {complementaryProducts.length > 0 ? (
        <div className="space-y-3">
          <h3 className="text-base font-bold text-slate-950">
            보조 케어 · 병행 추천 제품 ({complementaryProducts.length})
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            {complementaryProducts.map((item) => (
              <ProductRecommendationCard
                key={item.product.id}
                item={item}
                isActive={item.product.id === activeProductId}
                onSelectProduct={onSelectProduct}
              />
            ))}
          </div>
        </div>
      ) : null}

      {excludedWarnings.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-rose-950">
            <AlertOctagon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h3 className="text-base font-bold">
              {material.nameKo} 사용 금지 · 제외 경고 제품 ({excludedWarnings.length})
            </h3>
          </div>
          <ul className="grid gap-3 md:grid-cols-2">
            {excludedWarnings.map((warning) => (
              <li
                key={warning.productId}
                className={cn(
                  'rounded-2xl border p-4 text-xs leading-relaxed',
                  warning.severity === 'critical'
                    ? 'border-rose-300 bg-rose-50/90 text-rose-950'
                    : 'border-amber-300 bg-amber-50/80 text-amber-950',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge
                    variant={warning.severity === 'critical' ? 'danger' : 'warning'}
                  >
                    {warning.severity === 'critical'
                      ? '사용 절대 금지'
                      : '사용 주의'}
                  </Badge>
                  <span className="font-semibold">
                    {PRODUCT_CATEGORY_LABELS[warning.category]}
                  </span>
                </div>
                <p className="mt-2 text-sm font-bold">{warning.productNameKo}</p>
                <p className="text-[11px] opacity-80">
                  {warning.brand} · {warning.productName}
                </p>
                <p className="mt-1.5 break-words font-medium">{warning.reason}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
