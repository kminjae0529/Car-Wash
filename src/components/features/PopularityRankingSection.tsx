'use client';

import Link from 'next/link';
import { ArrowUpRight, BookOpen, Star, Trophy } from 'lucide-react';
import { ProductImage } from '@/components/features/ProductImage';
import { ResearchSourceList } from '@/components/features/ResearchSourceList';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionHeading } from '@/components/ui/SectionHeading';
import {
  PRODUCT_CATEGORY_LABELS,
  SURFACE_MATERIAL_LABELS,
} from '@/components/ui/labels';
import { cn } from '@/lib/cn';
import {
  PRODUCT_CATEGORIES,
  type ProductCategory,
  type VehicleRankingResult,
} from '@/types/wash';

export interface PopularityRankingSectionProps {
  rankings: VehicleRankingResult;
  selectedCategory: ProductCategory | 'all';
  activeProductId: string | null;
  onCategoryChange: (category: ProductCategory | 'all') => void;
  onSelectProduct: (productId: string) => void;
  isUpdating?: boolean;
}

export function PopularityRankingSection({
  rankings,
  selectedCategory,
  activeProductId,
  onCategoryChange,
  onSelectProduct,
  isUpdating = false,
}: PopularityRankingSectionProps) {
  return (
    <section
      id="rankings-section"
      aria-labelledby="heading-rankings"
      className={cn('min-w-0 space-y-5', isUpdating && 'opacity-85')}
    >
      <SectionHeading
        id="heading-rankings"
        eyebrow="R3 · OWNER POPULARITY"
        title="동일 차량 오너 인기 순위"
        description={`${rankings.vehicle.brand} ${rankings.vehicle.modelNameKo} 오너 커뮤니티·리뷰 리서치 기반 최다 사용 세차용품 순위입니다.`}
        badge={<Badge variant="info">총 {rankings.totalMatched}개 매칭</Badge>}
      />

      <div
        role="group"
        aria-label="인기 순위 카테고리 필터"
        className="flex flex-wrap gap-2"
      >
        <button
          type="button"
          aria-pressed={selectedCategory === 'all'}
          onClick={() => onCategoryChange('all')}
          className={cn(
            'min-h-11 rounded-full border-2 px-4 py-2 text-xs font-bold transition-colors',
            selectedCategory === 'all'
              ? 'border-sky-800 bg-sky-800 text-white'
              : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50',
          )}
        >
          전체
        </button>

        {PRODUCT_CATEGORIES.map((category) => {
          const isSelected = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onCategoryChange(category)}
              className={cn(
                'min-h-11 rounded-full border-2 px-3.5 py-2 text-xs font-bold transition-colors',
                isSelected
                  ? 'border-sky-800 bg-sky-800 text-white'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50',
              )}
            >
              {PRODUCT_CATEGORY_LABELS[category]}
            </button>
          );
        })}
      </div>

      {rankings.totalMatched === 0 ? (
        <EmptyState
          title="선택한 카테고리에 등록된 동일 차량 인기 용품이 없습니다"
          description="다른 카테고리를 선택하거나 '전체' 필터로 돌아가 동일 차량 오너들의 인기 용품을 확인해 보세요."
          action={
            <button
              type="button"
              onClick={() => onCategoryChange('all')}
              className="min-h-11 rounded-xl border border-sky-700 bg-sky-50 px-4 py-2 text-sm font-bold text-sky-950 hover:bg-sky-100"
            >
              전체 순위로 되돌리기
            </button>
          }
        />
      ) : (
        <ol className="space-y-4">
          {rankings.entries.map((entry) => {
            const isActive = entry.product.id === activeProductId;

            return (
              <li key={`${rankings.vehicle.id}-${entry.product.id}`}>
                <Card as="article" highlighted={isActive} className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span
                        className={cn(
                          'inline-flex h-10 min-w-12 shrink-0 items-center justify-center gap-1 rounded-xl px-2.5 text-sm font-extrabold',
                          entry.displayRank === 1
                            ? 'bg-amber-400 text-slate-950'
                            : entry.displayRank <= 3
                              ? 'bg-sky-800 text-white'
                              : 'bg-slate-200 text-slate-900',
                        )}
                      >
                        {entry.displayRank === 1 ? (
                          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : null}
                        <span>{entry.displayRank}위</span>
                      </span>

                      <ProductImage
                        src={entry.product.imageUrl}
                        alt={`${entry.product.brand} ${entry.product.nameKo} 제품 사진`}
                        category={entry.product.category}
                        className="h-20 w-20 shrink-0 sm:h-24 sm:w-24"
                        sizes="96px"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="info">
                            {entry.product.categoryLabelKo}
                          </Badge>
                          <Badge variant="neutral">
                            주요 재질:{' '}
                            {SURFACE_MATERIAL_LABELS[entry.highlightMaterial]}
                          </Badge>
                          {selectedCategory !== 'all' &&
                          entry.originalRank !== entry.displayRank ? (
                            <Badge variant="neutral">
                              전체 {entry.originalRank}위
                            </Badge>
                          ) : null}
                        </div>
                        <h3 className="mt-1.5 break-words text-base font-extrabold text-slate-950 sm:text-lg">
                          {entry.product.nameKo}
                        </h3>
                        <p className="break-words text-xs font-medium text-slate-600">
                          {entry.product.brand} · {entry.product.name}
                        </p>
                      </div>
                    </div>

                    <dl className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center sm:shrink-0">
                      <div className="px-1">
                        <dt className="text-[11px] font-semibold text-slate-600">
                          사용 비율
                        </dt>
                        <dd className="text-sm font-extrabold text-sky-900">
                          {entry.usageSharePercent}%
                        </dd>
                      </div>
                      <div className="border-x border-slate-200 px-2">
                        <dt className="text-[11px] font-semibold text-slate-600">
                          리뷰·언급
                        </dt>
                        <dd className="text-sm font-extrabold text-slate-950">
                          {entry.mentionCount}건
                        </dd>
                      </div>
                      <div className="px-1">
                        <dt className="text-[11px] font-semibold text-slate-600">
                          평점
                        </dt>
                        <dd className="inline-flex items-center justify-center gap-0.5 text-sm font-extrabold text-amber-800">
                          <Star
                            className="h-3.5 w-3.5 fill-amber-400 text-amber-500"
                            aria-hidden="true"
                          />
                          <span>{entry.avgRating.toFixed(1)}</span>
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <p className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-sm leading-relaxed text-slate-800 break-words">
                    <span className="font-bold text-slate-950">오너 평가: </span>
                    {entry.ownerConsensus}
                  </p>

                  <ResearchSourceList
                    sources={entry.sources}
                    heading="커뮤니티·리뷰 출처"
                    compact
                  />

                  <footer className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(entry.product.id)}
                      aria-pressed={isActive}
                      className={cn(
                        'inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-bold transition-colors',
                        isActive
                          ? 'border-sky-800 bg-sky-800 text-white'
                          : 'border-sky-700 bg-white text-sky-900 hover:bg-sky-50',
                      )}
                    >
                      <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {isActive ? '현재 활용법 표시 중' : '사용법 보기'}
                      </span>
                      <span className="visually-hidden">
                        {' '}
                        ({entry.product.nameKo})
                      </span>
                    </button>

                    <Link
                      href={`/products/${entry.product.id}`}
                      className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                    >
                      <span>상세 페이지</span>
                      <span className="visually-hidden">
                        {' '}
                        ({entry.product.nameKo})
                      </span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    </Link>
                  </footer>
                </Card>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
