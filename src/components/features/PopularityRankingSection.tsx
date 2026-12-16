'use client';

import Link from 'next/link';
import { ArrowUpRight, BookOpen, Star } from 'lucide-react';
import { ProductImage } from '@/components/features/ProductImage';
import { ResearchSourceList } from '@/components/features/ResearchSourceList';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { useInteractive } from '@/components/ui/useInteractive';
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
  const interactive = useInteractive();
  return (
    <section
      id="rankings-section"
      aria-labelledby="heading-rankings"
      className={cn('min-w-0 space-y-5', isUpdating && 'opacity-85')}
    >
      <SectionHeading
        id="heading-rankings"
        title="인기 순위"
        description={`${rankings.vehicle.brand} ${rankings.vehicle.modelNameKo} 오너의 커뮤니티 글과 리뷰를 바탕으로 집계했어요.`}
        badge={<Badge variant="info">총 {rankings.totalMatched}개</Badge>}
      />

      <div
        role="group"
        aria-label="인기 순위 카테고리 필터"
        className="ranking-filters flex flex-wrap gap-2"
      >
        <button
          type="button"
          aria-pressed={selectedCategory === 'all'}
          disabled={!interactive}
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
              disabled={!interactive}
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
        <ol className="ranking-list">
          {rankings.entries.map((entry) => {
            const isActive = entry.product.id === activeProductId;

            return (
              <li key={`${rankings.vehicle.id}-${entry.product.id}`}>
                <Card as="article" highlighted={isActive} className="rank-item">
                  <div className="rank-overview">
                    <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-6">
                      <span className="rank-number">{entry.displayRank}위</span>
                      <ProductImage
                        src={entry.product.imageUrl}
                        alt={`${entry.product.brand} ${entry.product.nameKo} 제품 사진`}
                        category={entry.product.category}
                        className="h-24 w-20 shrink-0 sm:h-32 sm:w-32"
                        sizes="128px"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="info">
                            {entry.product.categoryLabelKo}
                          </Badge>
                          <Badge variant="neutral">
                            {SURFACE_MATERIAL_LABELS[entry.highlightMaterial]}
                          </Badge>
                          {selectedCategory !== 'all' &&
                          entry.originalRank !== entry.displayRank ? (
                            <Badge variant="neutral">
                              전체 {entry.originalRank}위
                            </Badge>
                          ) : null}
                        </div>
                        <h3 className="mt-1.5 break-words text-lg font-bold text-slate-950 sm:text-2xl">
                          {entry.product.nameKo}
                        </h3>
                        <p className="break-words text-xs font-medium text-slate-600">
                          {entry.product.brand} · {entry.product.name}
                        </p>
                      </div>
                    </div>

                    <dl className="grid grid-cols-3 gap-2 text-center tabular-nums">
                      <div className="px-1">
                        <dt className="text-xs font-semibold text-slate-600">
                          사용 비율
                        </dt>
                        <dd className="text-sm font-bold text-sky-900">
                          {entry.usageSharePercent}%
                        </dd>
                      </div>
                      <div className="border-x border-slate-200 px-2">
                        <dt className="text-xs font-semibold text-slate-600">
                          리뷰·언급
                        </dt>
                        <dd className="text-sm font-bold text-slate-950">
                          {entry.mentionCount}건
                        </dd>
                      </div>
                      <div className="px-1">
                        <dt className="text-xs font-semibold text-slate-600">
                          평점
                        </dt>
                        <dd className="inline-flex items-center justify-center gap-0.5 text-sm font-bold text-amber-800">
                          <Star
                            className="h-3.5 w-3.5 fill-amber-400 text-amber-500"
                            aria-hidden="true"
                          />
                          <span>{entry.avgRating.toFixed(1)}</span>
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <p className="owner-note text-sm leading-relaxed text-slate-700">
                    <span className="mr-2 font-bold text-slate-950">오너 평가</span>
                    {entry.ownerConsensus}
                  </p>

                  <ResearchSourceList sources={entry.sources} heading="리뷰 출처" inline />

                  <footer className="flex flex-wrap items-center gap-2">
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
