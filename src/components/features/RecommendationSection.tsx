'use client';

import { useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  AlertOctagon,
  ArrowUpRight,
  Ban,
  CheckCircle2,
  Palette,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { ProductImage } from '@/components/features/ProductImage';
import { ResearchSourceList } from '@/components/features/ResearchSourceList';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { PRODUCT_CATEGORY_LABELS } from '@/components/ui/labels';
import {
  getClientGarageSnapshot,
  getServerGarageSnapshot,
  subscribeGarageStore,
} from '@/lib/car-garage-storage';
import { resolveVehicleColorPreset } from '@/data/vehicle-colors';
import { cn } from '@/lib/cn';
import {
  PRODUCT_CATEGORIES,
  type PaintToneFit,
  type ProductCategory,
  type RecommendationResult,
  type RecommendedProductItem,
  type SurfaceMaterial,
  type SurfaceMaterialId,
  type VehicleModel,
} from '@/types/wash';

export interface RecommendationSectionProps {
  vehicle?: VehicleModel;
  material?: SurfaceMaterial;
  recommendations: RecommendationResult | null;
  selectedProductId?: string | null;
  activeProductId?: string | null;
  onSelectProduct: (productId: string) => void;
  activeColorId?: string;
  onSelectMaterial?: (materialId: SurfaceMaterialId) => void;
  preferredCategory?: ProductCategory | null;
  isUpdating?: boolean;
}

const LIGHT_COLOR_IDS = new Set(['atlas-white', 'ceramic-silver']);

function isLightHexColor(hex?: string): boolean {
  if (!hex) return false;
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const sat = max === 0 ? 0 : (max - min) / max;
  return lum >= 0.58 && sat <= 0.18;
}

function resolvePaintTone(
  materialId: SurfaceMaterialId,
  colorId: string,
  isMatteColor?: boolean,
  colorHex?: string,
): {
  tone: PaintToneFit;
  toneLabel: string;
  guidanceText: string;
} {
  if (materialId === 'matte-paint' || isMatteColor) {
    return {
      tone: 'matte',
      toneLabel: '무광 도장 톤',
      guidanceText:
        '무광·새틴 도장은 왁스·광택제·실리콘 성분이 얼룩과 번들거림을 유발하므로 논왁스 매트 전용 케어만 우선 추천합니다.',
    };
  }
  if (materialId === 'ppf') {
    return {
      tone: 'coated',
      toneLabel: 'PPF · 코팅 보호층',
      guidanceText:
        'PPF 필름 및 보호 코팅층의 황변과 오염 고착을 예방하는 잔사 없는 전용 워시·부스트 제품을 우선 추천합니다.',
    };
  }
  if (LIGHT_COLOR_IDS.has(colorId) || isLightHexColor(colorHex)) {
    return {
      tone: 'light',
      toneLabel: '밝은 · 화이트 도장 톤',
      guidanceText:
        '화이트·실버 도장은 철분 녹 점과 미네랄 물때가 눈에 띄기 쉬워 철분 제거·약산성 세정·방오 코팅 조합을 우선 추천합니다.',
    };
  }
  return {
    tone: 'dark',
    toneLabel: '어두운 · 딥 컬러 도장 톤',
    guidanceText:
      '블랙·딥블루·버건디 같은 어두운 도장은 스월마크와 물자국이 도드라지므로 고윤활 중성 샴푸와 딥 글로스 케어를 우선 추천합니다.',
  };
}

function isPaintToneMatched(
  productToneFit: readonly PaintToneFit[] | undefined,
  effectiveTone: PaintToneFit,
): boolean {
  if (!productToneFit || productToneFit.length === 0) {
    return false;
  }
  return productToneFit.includes(effectiveTone);
}

function ProductRecommendationCard({
  item,
  isActive,
  effectiveTone,
  toneLabel,
  onSelectProduct,
}: {
  item: RecommendedProductItem;
  isActive: boolean;
  effectiveTone: PaintToneFit;
  toneLabel: string;
  onSelectProduct: (productId: string) => void;
}) {
  const { product } = item;
  const matchedPaintTone = isPaintToneMatched(product.paintToneFit, effectiveTone);

  return (
    <Card
      as="article"
      highlighted={isActive}
      className="flex flex-col justify-between gap-3"
    >
      <div className="space-y-3">
        <ProductImage
          src={product.imageUrl}
          alt={`${product.brand} ${product.nameKo} 제품 사진`}
          category={product.category}
          className="h-40 w-full"
          sizes="(max-width: 768px) 100vw, 320px"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={item.suitability === 'recommended' ? 'success' : 'info'}>
              {item.suitability === 'recommended' ? '재질 권장' : '안전 사용'}
            </Badge>
            {item.isPrimaryForMaterial ? (
              <Badge variant="accent">핵심 세정</Badge>
            ) : null}
            {matchedPaintTone ? (
              <Badge variant="success">도장 맞춤 · {toneLabel}</Badge>
            ) : null}
            <Badge variant="neutral">pH {product.phLevel}</Badge>
            {item.segmentMatched ? (
              <Badge variant="neutral">차종 일치</Badge>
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

        {product.paintMatchReason ? (
          <p
            className={cn(
              'rounded-xl border px-3 py-2 text-xs leading-relaxed break-words',
              matchedPaintTone
                ? 'border-emerald-200 bg-emerald-50/75 text-emerald-950'
                : 'border-sky-200 bg-sky-50/60 text-sky-950',
            )}
          >
            <span className="font-bold">도장면 포인트: </span>
            {product.paintMatchReason}
          </p>
        ) : null}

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
      </div>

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
  vehicle: vehicleProp,
  material: materialProp,
  recommendations,
  selectedProductId,
  activeProductId,
  onSelectProduct,
  activeColorId,
  onSelectMaterial,
  preferredCategory = null,
  isUpdating = false,
}: RecommendationSectionProps) {
  const vehicle = vehicleProp ?? recommendations?.vehicle ?? null;
  const material = materialProp ?? recommendations?.material ?? null;
  const resolvedActiveProductId = selectedProductId ?? activeProductId ?? null;

  const storeVehicleId = vehicle?.id ?? 'hyundai-avante-cn7';
  const garageSnapshot = useSyncExternalStore(
    subscribeGarageStore,
    () => getClientGarageSnapshot(storeVehicleId),
    getServerGarageSnapshot,
  );
  const effectiveColorId = activeColorId ?? garageSnapshot.colorId;
  const activeColorPreset = resolveVehicleColorPreset(
    storeVehicleId,
    effectiveColorId,
  );

  const [selectedCategory, setSelectedCategory] = useState<
    ProductCategory | 'all'
  >(preferredCategory ?? 'all');
  const [prevPreferredCategory, setPrevPreferredCategory] =
    useState<ProductCategory | null>(preferredCategory);

  if (preferredCategory !== prevPreferredCategory) {
    setPrevPreferredCategory(preferredCategory);
    if (preferredCategory) {
      setSelectedCategory(preferredCategory);
    }
  }

  const tablistId = useId();
  const tabRefs = useRef<Partial<Record<ProductCategory | 'all', HTMLButtonElement | null>>>({});

  const allRecommended = useMemo(
    () => recommendations?.allRecommended ?? [],
    [recommendations],
  );

  const paintToneInfo = useMemo(
    () =>
      resolvePaintTone(
        material?.id ?? 'gloss-paint',
        effectiveColorId,
        activeColorPreset?.isMatteDefault,
        activeColorPreset?.hex,
      ),
    [
      material?.id,
      effectiveColorId,
      activeColorPreset?.isMatteDefault,
      activeColorPreset?.hex,
    ],
  );

  const groupedCategories = useMemo(() => {
    const groups: Array<{
      category: ProductCategory;
      label: string;
      items: RecommendedProductItem[];
    }> = [];

    for (const cat of PRODUCT_CATEGORIES) {
      const catItems = allRecommended
        .filter((item) => item.product.category === cat)
        .sort((a, b) => {
          const aMatch = isPaintToneMatched(
            a.product.paintToneFit,
            paintToneInfo.tone,
          )
            ? 1
            : 0;
          const bMatch = isPaintToneMatched(
            b.product.paintToneFit,
            paintToneInfo.tone,
          )
            ? 1
            : 0;
          if (aMatch !== bMatch) {
            return bMatch - aMatch;
          }
          return b.matchScore - a.matchScore;
        });

      if (catItems.length > 0) {
        groups.push({
          category: cat,
          label: PRODUCT_CATEGORY_LABELS[cat],
          items: catItems,
        });
      }
    }

    return groups;
  }, [allRecommended, paintToneInfo.tone]);

  const effectiveSelectedCategory: ProductCategory | 'all' =
    selectedCategory === 'all' ||
    groupedCategories.some((group) => group.category === selectedCategory)
      ? selectedCategory
      : 'all';

  const visibleGroups =
    effectiveSelectedCategory === 'all'
      ? groupedCategories
      : groupedCategories.filter(
          (group) => group.category === effectiveSelectedCategory,
        );

  const tabKeys: Array<ProductCategory | 'all'> = [
    'all',
    ...groupedCategories.map((group) => group.category),
  ];

  const handleCategoryTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    currentKey: ProductCategory | 'all',
  ) => {
    const currentIdx = tabKeys.indexOf(currentKey);
    if (currentIdx === -1 || tabKeys.length === 0) {
      return;
    }

    let nextIdx = currentIdx;
    if (event.key === 'ArrowRight') {
      nextIdx = (currentIdx + 1) % tabKeys.length;
    } else if (event.key === 'ArrowLeft') {
      nextIdx = (currentIdx - 1 + tabKeys.length) % tabKeys.length;
    } else if (event.key === 'Home') {
      nextIdx = 0;
    } else if (event.key === 'End') {
      nextIdx = tabKeys.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    const targetKey = tabKeys[nextIdx];
    if (targetKey) {
      setSelectedCategory(targetKey);
      const btn = tabRefs.current[targetKey];
      btn?.focus();
      btn?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  };

  if (!recommendations || !vehicle || !material) {
    return (
      <section
        id="recommendations-section"
        aria-labelledby="heading-recommendations"
        className="min-w-0 space-y-6"
      >
        <EmptyState
          title="추천 데이터를 불러오는 중입니다"
          description="차량과 도장 재질을 선택하면 맞춤 세차용품 추천이 표시됩니다."
        />
      </section>
    );
  }

  const { excludedWarnings } = recommendations;
  const showMatteSwitchPrompt =
    Boolean(activeColorPreset?.isMatteDefault) &&
    material.id === 'gloss-paint';

  return (
    <section
      id="recommendations-section"
      aria-labelledby="heading-recommendations"
      className={cn('min-w-0 space-y-6', isUpdating && 'opacity-85')}
    >
      <SectionHeading
        id="heading-recommendations"
        eyebrow="R4 · PAINT & CATEGORY MATCH"
        title="도장면 맞춤 시중 세차용품 추천"
        description={`${vehicle.brand} ${vehicle.modelNameKo} · ${material.nameKo} 기준 안전성이 검증된 시중 제품을 카테고리별 사진과 함께 안내합니다.`}
        badge={
          <Badge variant="info">
            추천 {allRecommended.length}종 · 제외 {excludedWarnings.length}종
          </Badge>
        }
      />

      {/* Current My Car Paint & Finish Matching Card */}
      <Card className="space-y-3 border-emerald-200 bg-gradient-to-br from-emerald-50/70 via-white to-sky-50/60">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-white shadow-sm ring-1 ring-slate-300"
              style={{ backgroundColor: activeColorPreset?.hex ?? '#f1f5f9' }}
              aria-hidden="true"
            />
            <div>
              <p className="flex items-center gap-1 text-[11px] font-extrabold tracking-wide text-emerald-900">
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                <span>현재 내 차 도장면 맞춤 추천</span>
              </p>
              <h3 className="text-sm font-extrabold text-slate-950 sm:text-base">
                {activeColorPreset?.nameKo ?? '순정 색상'} · {material.nameKo}
              </h3>
            </div>
          </div>

          <Badge variant="success">{paintToneInfo.toneLabel}</Badge>
        </div>

        <p className="text-xs leading-relaxed text-slate-800 sm:text-sm">
          {paintToneInfo.guidanceText}
        </p>

        {showMatteSwitchPrompt ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
            <p className="font-semibold">
              선택하신 차량 색상이 <strong>{activeColorPreset?.nameKo}</strong>
              (무광)입니다. 무광 도장 전용 안전 필터로 전환해 왁스·광택제
              성분을 자동 차단하세요.
            </p>
            {onSelectMaterial &&
            vehicle.availableMaterials.includes('matte-paint') ? (
              <button
                type="button"
                onClick={() => onSelectMaterial('matte-paint')}
                className="min-h-10 shrink-0 rounded-xl bg-amber-900 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-amber-950"
              >
                무광 도장 모드로 전환
              </button>
            ) : null}
          </div>
        ) : null}
      </Card>

      {/* Material Safety Rules Card */}
      <Card className="space-y-4 border-sky-200 bg-sky-50/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-sky-900">{material.nameEn}</p>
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

      {/* Category Filter Tabs (Scrollable single-row accessible tablist) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-sky-800" aria-hidden="true" />
            <h3 className="text-base font-bold text-slate-950">
              카테고리별 추천 세차용품 ({allRecommended.length})
            </h3>
          </div>
          <span className="text-xs font-medium text-slate-500">
            도장 맞춤 제품을 상단에 우선 정렬했습니다
          </span>
        </div>

        <div
          role="tablist"
          aria-label="세차용품 카테고리 필터"
          className="flex flex-wrap gap-2 pb-1.5"
        >
          <button
            ref={(el) => {
              tabRefs.current.all = el;
            }}
            id={`${tablistId}-tab-all`}
            type="button"
            role="tab"
            aria-selected={effectiveSelectedCategory === 'all'}
            onClick={() => setSelectedCategory('all')}
            onKeyDown={(e) => handleCategoryTabKeyDown(e, 'all')}
            className={cn(
              'relative inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border-2 px-4 py-2 text-xs font-bold transition-colors',
              effectiveSelectedCategory === 'all'
                ? 'border-sky-900 bg-sky-800 text-white shadow-xs'
                : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50',
            )}
          >
            {effectiveSelectedCategory === 'all' ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : null}
            <span>전체 ({allRecommended.length})</span>
          </button>

          {groupedCategories.map((group) => {
            const isSelected = effectiveSelectedCategory === group.category;
            return (
              <button
                key={group.category}
                ref={(el) => {
                  tabRefs.current[group.category] = el;
                }}
                id={`${tablistId}-tab-${group.category}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedCategory(group.category)}
                onKeyDown={(e) => handleCategoryTabKeyDown(e, group.category)}
                className={cn(
                  'relative inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border-2 px-3.5 py-2 text-xs font-bold transition-colors',
                  isSelected
                    ? 'border-sky-900 bg-sky-800 text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50',
                )}
              >
                {isSelected ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : null}
                <span>
                  {group.label} ({group.items.length})
                </span>
              </button>
            );
          })}
        </div>

        {visibleGroups.length === 0 ? (
          <EmptyState
            title="선택한 재질에 권장되는 세차용품이 없습니다"
            description="다른 재질이나 카테고리를 선택해 추천 제품 목록을 확인해 보세요."
          />
        ) : (
          <div
            role="tabpanel"
            aria-labelledby={`${tablistId}-tab-${effectiveSelectedCategory}`}
          >
            <div className="space-y-6">
              {visibleGroups.map((group) => (
                <div
                  key={group.category}
                  data-testid={`category-group-${group.category}`}
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-extrabold text-slate-950 sm:text-base">
                        {group.label}
                      </h4>
                      <Badge variant="info">{group.items.length}종</Badge>
                    </div>
                    {effectiveSelectedCategory === 'all' ? (
                      <button
                        type="button"
                        onClick={() => setSelectedCategory(group.category)}
                        className="text-xs font-bold text-sky-800 hover:underline"
                      >
                        이 카테고리만 보기
                      </button>
                    ) : null}
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    {group.items.map((item) => (
                      <ProductRecommendationCard
                        key={item.product.id}
                        item={item}
                        isActive={item.product.id === resolvedActiveProductId}
                        effectiveTone={paintToneInfo.tone}
                        toneLabel={paintToneInfo.toneLabel}
                        onSelectProduct={onSelectProduct}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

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
