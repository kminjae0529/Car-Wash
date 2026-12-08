'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  CarFront,
  ChevronDown,
  ChevronUp,
  MapPin,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { HeaderVehicleSelector } from '@/components/features/HeaderVehicleSelector';
import { MyCarGarageWidget } from '@/components/features/MyCarGarageWidget';
import { MyCarMiniWidget } from '@/components/features/MyCarMiniWidget';
import { NearbyCarWashFinder } from '@/components/features/NearbyCarWashFinder';
import { PopularityRankingSection } from '@/components/features/PopularityRankingSection';
import { RecommendationSection } from '@/components/features/RecommendationSection';
import { ScreenWidgetLauncher } from '@/components/features/ScreenWidgetLauncher';
import { UsageGuidePanel } from '@/components/features/UsageGuidePanel';
import { VehicleMaterialSelector } from '@/components/features/VehicleMaterialSelector';
import { CarCarePlannerCard } from '@/components/features/CarCarePlannerCard';
import { WashLogPanel } from '@/components/features/WashLogPanel';
import { WashWeatherChecklist } from '@/components/features/WashWeatherChecklist';
import {
  getVehicleYearVariants,
  type VehicleYearVariant,
} from '@/data/vehicle-years';
import {
  getClientGarageSnapshot,
  getServerGarageSnapshot,
  subscribeGarageStore,
} from '@/lib/car-garage-storage';
import {
  ProductCategorySchema,
  ProductDetailResponseSchema,
  RecommendationResultSchema,
  SurfaceMaterialIdSchema,
  VehicleRankingResultSchema,
  createApiSuccessSchema,
  type CarWashSearchResult,
  type CatalogResponse,
  type ProductCategory,
  type RecommendationResult,
  type SurfaceMaterialId,
  type VehicleModel,
  type VehicleRankingResult,
  type WashProduct,
} from '@/types/wash';

const RecommendationsApiResponseSchema = createApiSuccessSchema(
  RecommendationResultSchema,
);
const RankingsApiResponseSchema = createApiSuccessSchema(
  VehicleRankingResultSchema,
);
const ProductDetailApiResponseSchema = createApiSuccessSchema(
  ProductDetailResponseSchema,
);

export type WorkspaceTabId =
  | 'home'
  | 'products'
  | 'rankings'
  | 'carwashes'
  | 'all';

export interface WashGuideWorkspaceProps {
  catalog: CatalogResponse;
  initialVehicleId: string;
  initialMaterialId: SurfaceMaterialId;
  initialCategory: ProductCategory | 'all';
  initialRecommendations: RecommendationResult;
  initialRankings: VehicleRankingResult;
  initialProduct: WashProduct | null;
  initialCarWashes: CarWashSearchResult;
  initialTab?: WorkspaceTabId;
}

function buildWorkspaceUrl(params: {
  vehicleId: string;
  materialId: SurfaceMaterialId;
  category: ProductCategory | 'all';
  productId: string | null;
}): string {
  const search = new URLSearchParams();
  search.set('vehicle', params.vehicleId);
  search.set('material', params.materialId);
  if (params.category !== 'all') {
    search.set('category', params.category);
  }
  if (params.productId) {
    search.set('product', params.productId);
  }
  const query = search.toString();
  return query.length > 0 ? `/?${query}` : '/';
}

function pickDefaultProductFromResults(
  recs: RecommendationResult,
  rankings: VehicleRankingResult,
): WashProduct | null {
  return (
    recs.primaryShampoosOrCleaners.at(0)?.product ??
    recs.allRecommended.at(0)?.product ??
    rankings.entries.at(0)?.product ??
    null
  );
}

function findProductInState(
  productId: string,
  recs: RecommendationResult,
  rankings: VehicleRankingResult,
): WashProduct | undefined {
  return (
    recs.allRecommended.find((item) => item.product.id === productId)?.product ??
    rankings.entries.find((item) => item.product.id === productId)?.product
  );
}

export function WashGuideWorkspace({
  catalog,
  initialVehicleId,
  initialMaterialId,
  initialCategory,
  initialRecommendations,
  initialRankings,
  initialProduct,
  initialCarWashes,
  initialTab = 'home',
}: WashGuideWorkspaceProps) {
  const [vehicleId, setVehicleId] = useState(initialVehicleId);
  const [materialId, setMaterialId] =
    useState<SurfaceMaterialId>(initialMaterialId);
  const [category, setCategory] = useState<ProductCategory | 'all'>(
    initialCategory,
  );
  const [recommendations, setRecommendations] = useState<RecommendationResult>(
    initialRecommendations,
  );
  const [rankings, setRankings] =
    useState<VehicleRankingResult>(initialRankings);
  const [activeProduct, setActiveProduct] = useState<WashProduct | null>(
    initialProduct,
  );

  const [isUpdatingRecs, setIsUpdatingRecs] = useState(false);
  const [isUpdatingRankings, setIsUpdatingRankings] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTabId>(initialTab);
  const [isHomeVehiclePickerOpen, setIsHomeVehiclePickerOpen] = useState(false);
  const [isFloatingWidgetOpen, setIsFloatingWidgetOpen] = useState(true);
  const [isCarEditorOpen, setIsCarEditorOpen] = useState(false);
  const [preferredCategory, setPreferredCategory] =
    useState<ProductCategory | null>(null);
  const [selectedYearByVehicle, setSelectedYearByVehicle] = useState<
    Record<string, VehicleYearVariant>
  >({});

  // Synchronous refs eliminate stale-closure races during rapid sequential updates
  const latestVehicleIdRef = useRef(initialVehicleId);
  const latestMaterialIdRef = useRef<SurfaceMaterialId>(initialMaterialId);
  const latestCategoryRef = useRef<ProductCategory | 'all'>(initialCategory);
  const latestProductIdRef = useRef<string | null>(initialProduct?.id ?? null);
  const latestRecsRef = useRef(initialRecommendations);
  const latestRankingsRef = useRef(initialRankings);

  const recsAbortRef = useRef<AbortController | null>(null);
  const rankingsAbortRef = useRef<AbortController | null>(null);
  const productAbortRef = useRef<AbortController | null>(null);

  const recsSeqRef = useRef(0);
  const rankingsSeqRef = useRef(0);
  const productSeqRef = useRef(0);
  const productIntentEpochRef = useRef(0);

  const selectedVehicle: VehicleModel =
    catalog.vehicles.find((v) => v.id === vehicleId) ??
    recommendations.vehicle;
  const selectedMaterial =
    catalog.materials.find((m) => m.id === materialId) ??
    recommendations.material;

  const garageState = useSyncExternalStore(
    subscribeGarageStore,
    () => getClientGarageSnapshot(selectedVehicle.id),
    getServerGarageSnapshot,
  );

  const fetchRecommendationsData = useCallback(
    async (
      nextVehicleId: string,
      nextMaterialId: SurfaceMaterialId,
    ): Promise<RecommendationResult | null> => {
      recsAbortRef.current?.abort();
      const controller = new AbortController();
      recsAbortRef.current = controller;
      const seq = ++recsSeqRef.current;

      setIsUpdatingRecs(true);
      setErrorMessage(null);

      try {
        const query = new URLSearchParams({
          vehicleId: nextVehicleId,
          materialId: nextMaterialId,
        });
        const response = await fetch(
          `/api/recommendations?${query.toString()}`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          throw new Error(`추천 조회 실패 (HTTP ${response.status})`);
        }
        const json: unknown = await response.json();
        const parsed = RecommendationsApiResponseSchema.safeParse(json);
        if (!parsed.success) {
          throw new Error('추천 응답 형식이 올바르지 않습니다.');
        }

        if (seq !== recsSeqRef.current) {
          return null;
        }

        const nextRecs = parsed.data.data;
        latestRecsRef.current = nextRecs;
        setRecommendations(nextRecs);
        return nextRecs;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return null;
        }
        if (seq === recsSeqRef.current) {
          setErrorMessage(
            '맞춤 추천 정보를 불러오는 중 오류가 발생했습니다. 다시 시도해 주세요.',
          );
        }
        return null;
      } finally {
        if (seq === recsSeqRef.current) {
          setIsUpdatingRecs(false);
        }
      }
    },
    [],
  );

  const fetchRankingsData = useCallback(
    async (
      nextVehicleId: string,
      nextCategory: ProductCategory | 'all',
    ): Promise<VehicleRankingResult | null> => {
      rankingsAbortRef.current?.abort();
      const controller = new AbortController();
      rankingsAbortRef.current = controller;
      const seq = ++rankingsSeqRef.current;

      setIsUpdatingRankings(true);
      setErrorMessage(null);

      try {
        const query = new URLSearchParams({ vehicleId: nextVehicleId });
        if (nextCategory !== 'all') {
          query.set('category', nextCategory);
        }
        const response = await fetch(`/api/rankings?${query.toString()}`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`인기 순위 조회 실패 (HTTP ${response.status})`);
        }
        const json: unknown = await response.json();
        const parsed = RankingsApiResponseSchema.safeParse(json);
        if (!parsed.success) {
          throw new Error('인기 순위 응답 형식이 올바르지 않습니다.');
        }

        if (seq !== rankingsSeqRef.current) {
          return null;
        }

        const nextRankings = parsed.data.data;
        latestRankingsRef.current = nextRankings;
        setRankings(nextRankings);
        return nextRankings;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return null;
        }
        if (seq === rankingsSeqRef.current) {
          setErrorMessage(
            '인기 순위 정보를 불러오는 중 오류가 발생했습니다. 다시 시도해 주세요.',
          );
        }
        return null;
      } finally {
        if (seq === rankingsSeqRef.current) {
          setIsUpdatingRankings(false);
        }
      }
    },
    [],
  );

  const fetchSingleProductData = useCallback(
    async (
      productId: string,
      expectedEpoch: number,
    ): Promise<WashProduct | null> => {
      productAbortRef.current?.abort();
      const controller = new AbortController();
      productAbortRef.current = controller;
      const seq = ++productSeqRef.current;

      try {
        const response = await fetch(
          `/api/products/${encodeURIComponent(productId)}`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          if (
            seq === productSeqRef.current &&
            productIntentEpochRef.current === expectedEpoch &&
            latestProductIdRef.current === productId
          ) {
            latestProductIdRef.current = null;
          }
          return null;
        }
        const json: unknown = await response.json();
        const parsed = ProductDetailApiResponseSchema.safeParse(json);
        if (
          !parsed.success ||
          seq !== productSeqRef.current ||
          productIntentEpochRef.current !== expectedEpoch
        ) {
          return null;
        }
        latestProductIdRef.current = parsed.data.data.product.id;
        setActiveProduct(parsed.data.data.product);
        return parsed.data.data.product;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return null;
        }
        return null;
      }
    },
    [],
  );

  const pushWorkspaceHistory = (next: {
    vehicleId: string;
    materialId: SurfaceMaterialId;
    category: ProductCategory | 'all';
    productId: string | null;
  }) => {
    const nextUrl = buildWorkspaceUrl(next);
    window.history.pushState(null, '', nextUrl);
  };

  const handleVehicleChange = (nextVehicleId: string) => {
    const nextMaterialId = latestMaterialIdRef.current;
    const nextCategory = latestCategoryRef.current;
    const currentProductId = latestProductIdRef.current;
    const startEpoch = ++productIntentEpochRef.current;

    latestVehicleIdRef.current = nextVehicleId;
    setVehicleId(nextVehicleId);

    pushWorkspaceHistory({
      vehicleId: nextVehicleId,
      materialId: nextMaterialId,
      category: nextCategory,
      productId: currentProductId,
    });

    const recsPromise = fetchRecommendationsData(nextVehicleId, nextMaterialId);
    const rankingsPromise = fetchRankingsData(nextVehicleId, nextCategory);

    void Promise.all([recsPromise, rankingsPromise]).then(
      ([nextRecs, nextRankings]) => {
        if (!nextRecs || productIntentEpochRef.current !== startEpoch) {
          return;
        }

        const rankingsToCheck =
          nextRankings ??
          (latestRankingsRef.current.vehicle.id === nextVehicleId
            ? latestRankingsRef.current
            : {
                vehicle: nextRecs.vehicle,
                categoryFilter: latestCategoryRef.current,
                totalMatched: 0,
                entries: [],
              });
        if (currentProductId) {
          const found = findProductInState(
            currentProductId,
            nextRecs,
            rankingsToCheck,
          );
          if (found) {
            latestProductIdRef.current = found.id;
            setActiveProduct(found);
            return;
          }
        }

        const fallback = pickDefaultProductFromResults(
          nextRecs,
          rankingsToCheck,
        );
        latestProductIdRef.current = fallback?.id ?? null;
        setActiveProduct(fallback);
        if (currentProductId) {
          const nextUrl = buildWorkspaceUrl({
            vehicleId: nextVehicleId,
            materialId: nextMaterialId,
            category: latestCategoryRef.current,
            productId: fallback?.id ?? null,
          });
          window.history.replaceState(null, '', nextUrl);
        }
      },
    );
  };

  const handleMaterialChange = (
    nextMaterialId: SurfaceMaterialId,
    options?: { preferredCategory?: ProductCategory | null },
  ) => {
    const currentVehicleId = latestVehicleIdRef.current;
    const currentCategory = latestCategoryRef.current;
    const startEpoch = ++productIntentEpochRef.current;

    latestMaterialIdRef.current = nextMaterialId;
    latestProductIdRef.current = null;
    productAbortRef.current?.abort();
    productSeqRef.current += 1;
    setMaterialId(nextMaterialId);
    setPreferredCategory(options?.preferredCategory ?? null);

    pushWorkspaceHistory({
      vehicleId: currentVehicleId,
      materialId: nextMaterialId,
      category: currentCategory,
      productId: null,
    });

    void fetchRecommendationsData(currentVehicleId, nextMaterialId).then(
      (nextRecs) => {
        if (!nextRecs || productIntentEpochRef.current !== startEpoch) {
          return;
        }
        const rankingsToCheck =
          latestRankingsRef.current.vehicle.id === currentVehicleId
            ? latestRankingsRef.current
            : {
                vehicle: nextRecs.vehicle,
                categoryFilter: latestCategoryRef.current,
                totalMatched: 0,
                entries: [],
              };
        const fallback = pickDefaultProductFromResults(
          nextRecs,
          rankingsToCheck,
        );
        latestProductIdRef.current = fallback?.id ?? null;
        setActiveProduct(fallback);
      },
    );
  };

  const navigateToDirtRecommendations = (
    nextMaterial: SurfaceMaterialId,
    categoryHint?: ProductCategory,
  ) => {
    if (selectedVehicle.availableMaterials.includes(nextMaterial)) {
      handleMaterialChange(nextMaterial, {
        preferredCategory: categoryHint ?? null,
      });
    } else {
      setPreferredCategory(categoryHint ?? null);
    }
    setActiveTab('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCategoryChange = (nextCategory: ProductCategory | 'all') => {
    const currentVehicleId = latestVehicleIdRef.current;
    const currentMaterialId = latestMaterialIdRef.current;
    const currentProductId = latestProductIdRef.current;

    latestCategoryRef.current = nextCategory;
    setCategory(nextCategory);

    pushWorkspaceHistory({
      vehicleId: currentVehicleId,
      materialId: currentMaterialId,
      category: nextCategory,
      productId: currentProductId,
    });

    void fetchRankingsData(currentVehicleId, nextCategory);
  };

  const handleSelectProduct = (
    productId: string,
    options?: { scrollToGuide?: boolean },
  ) => {
    const found = findProductInState(
      productId,
      latestRecsRef.current,
      latestRankingsRef.current,
    );

    const selectEpoch = ++productIntentEpochRef.current;
    latestProductIdRef.current = productId;

    pushWorkspaceHistory({
      vehicleId: latestVehicleIdRef.current,
      materialId: latestMaterialIdRef.current,
      category: latestCategoryRef.current,
      productId,
    });

    if (found) {
      productAbortRef.current?.abort();
      productSeqRef.current += 1;
      setActiveProduct(found);
    } else {
      void fetchSingleProductData(productId, selectEpoch);
    }

    if (options?.scrollToGuide) {
      document.getElementById('usage-guide-section')?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      const search = new URLSearchParams(window.location.search);
      const rawVehicle = search.get('vehicle');
      const fallbackVehicle = catalog.vehicles.at(0);
      if (!fallbackVehicle) {
        return;
      }

      const nextVehicle =
        (rawVehicle
          ? catalog.vehicles.find((v) => v.id === rawVehicle)
          : undefined) ?? fallbackVehicle;

      const parsedMat = SurfaceMaterialIdSchema.safeParse(
        search.get('material'),
      );
      const nextMaterial: SurfaceMaterialId = parsedMat.success
        ? parsedMat.data
        : nextVehicle.recommendedDefaultMaterial;

      const parsedCat = ProductCategorySchema.safeParse(search.get('category'));
      const nextCategory: ProductCategory | 'all' = parsedCat.success
        ? parsedCat.data
        : 'all';

      const rawProduct = search.get('product')?.trim() || null;
      const popEpoch = ++productIntentEpochRef.current;

      latestVehicleIdRef.current = nextVehicle.id;
      latestMaterialIdRef.current = nextMaterial;
      latestCategoryRef.current = nextCategory;
      latestProductIdRef.current = rawProduct;

      setVehicleId(nextVehicle.id);
      setMaterialId(nextMaterial);
      setCategory(nextCategory);

      const recsPromise = fetchRecommendationsData(nextVehicle.id, nextMaterial);
      const rankingsPromise = fetchRankingsData(nextVehicle.id, nextCategory);

      const foundInCurrent = rawProduct
        ? findProductInState(
            rawProduct,
            latestRecsRef.current,
            latestRankingsRef.current,
          )
        : undefined;

      let productPromise: Promise<WashProduct | null> = Promise.resolve(null);
      if (rawProduct) {
        if (foundInCurrent) {
          productAbortRef.current?.abort();
          productSeqRef.current += 1;
          setActiveProduct(foundInCurrent);
          productPromise = Promise.resolve(foundInCurrent);
        } else {
          productPromise = fetchSingleProductData(rawProduct, popEpoch);
        }
      } else {
        productAbortRef.current?.abort();
        productSeqRef.current += 1;
      }

      void Promise.all([recsPromise, rankingsPromise, productPromise]).then(
        ([nextRecs, nextRankings, fetchedProduct]) => {
          if (productIntentEpochRef.current !== popEpoch) {
            return;
          }

          if (fetchedProduct) {
            latestProductIdRef.current = fetchedProduct.id;
            setActiveProduct(fetchedProduct);
            return;
          }

          if (!nextRecs) {
            return;
          }

          const rankingsToCheck =
            nextRankings ??
            (latestRankingsRef.current.vehicle.id === nextVehicle.id
              ? latestRankingsRef.current
              : {
                  vehicle: nextRecs.vehicle,
                  categoryFilter: latestCategoryRef.current,
                  totalMatched: 0,
                  entries: [],
                });
          if (rawProduct) {
            const foundInNext = findProductInState(
              rawProduct,
              nextRecs,
              rankingsToCheck,
            );
            if (foundInNext) {
              latestProductIdRef.current = foundInNext.id;
              setActiveProduct(foundInNext);
              return;
            }
          }

          const fallback = pickDefaultProductFromResults(
            nextRecs,
            rankingsToCheck,
          );
          latestProductIdRef.current = fallback?.id ?? null;
          setActiveProduct(fallback);
        },
      );
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      recsAbortRef.current?.abort();
      rankingsAbortRef.current?.abort();
      productAbortRef.current?.abort();
    };
  }, [
    catalog.vehicles,
    fetchRankingsData,
    fetchRecommendationsData,
    fetchSingleProductData,
  ]);

  const handleEditMyCarFromWidget = () => {
    setActiveTab('home');
    setIsCarEditorOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <main
      id="main-content"
      className="mx-auto max-w-7xl space-y-6 px-4 pt-5 pb-40 sm:px-6 sm:pt-7 md:pb-14 lg:px-8"
    >
      {/* Top App Header & 4-Tab Navigation Menu + Desktop Toolbar Car Widget */}
      <header className="sticky top-2 z-40 rounded-3xl border border-slate-200/90 bg-white/95 px-4 py-3 shadow-sm backdrop-blur-md sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold tracking-widest text-sky-800 uppercase">
              CAR WASH GUIDE · MY GARAGE
            </p>
            <h1 className="truncate text-lg font-extrabold tracking-tight text-slate-950 sm:text-xl">
              차량·재질별 세차용품 가이드
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <nav
              aria-label="주요 메뉴"
              data-testid="main-nav-menu"
              className="flex flex-wrap items-center gap-1.5"
            >
              {(
                [
                  { id: 'home', label: '홈 · 내 차', icon: CarFront },
                  { id: 'products', label: '세차용품 · 활용법', icon: Sparkles },
                  { id: 'rankings', label: '오너 인기 순위', icon: Trophy },
                  { id: 'carwashes', label: '주변 세차장', icon: MapPin },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const isSelected = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`nav-tab-${item.id}`}
                    aria-current={isSelected ? 'page' : undefined}
                    onClick={() => setActiveTab(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-extrabold transition sm:text-sm ${
                      isSelected
                        ? 'bg-slate-950 text-white shadow-xs'
                        : 'bg-slate-100/80 text-slate-700 hover:bg-slate-200/80 hover:text-slate-950'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Main Header Vehicle Switcher (replaces old toolbar car widget slot) */}
            <HeaderVehicleSelector
              vehicles={catalog.vehicles}
              materials={catalog.materials}
              selectedVehicle={selectedVehicle}
              selectedMaterialId={materialId}
              selectedYearId={selectedYearByVehicle[selectedVehicle.id]?.id}
              onVehicleChange={handleVehicleChange}
              onYearChange={(variant) =>
                setSelectedYearByVehicle((prev) => ({
                  ...prev,
                  [selectedVehicle.id]: variant,
                }))
              }
              onMaterialChange={handleMaterialChange}
              isUpdating={isUpdatingRecs || isUpdatingRankings}
            />
          </div>
        </div>
      </header>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-950"
        >
          {errorMessage}
        </div>
      ) : null}

      {/* TAB 1: HOME — MY CAR HERO FIRST */}
      {activeTab === 'home' || activeTab === 'all' ? (
        <div className="space-y-6" data-testid="tab-panel-home">
          {/* Separated Screen Widget Bar (MacBook Top Menu Bar + Desktop Popout + Mobile Lock Screen) */}
          <ScreenWidgetLauncher
            vehicle={selectedVehicle}
            materialId={materialId}
            overridePhotoSrc={
              selectedYearByVehicle[selectedVehicle.id]?.overridePhotoSrc
            }
          />

          <MyCarGarageWidget
            vehicle={selectedVehicle}
            materialId={materialId}
            selectedYearLabel={
              (
                selectedYearByVehicle[selectedVehicle.id] ??
                getVehicleYearVariants(
                  selectedVehicle.id,
                  selectedVehicle.brand,
                  selectedVehicle.modelNameKo,
                  selectedVehicle.generationOrCode,
                )[0]
              )?.yearLabel
            }
            overridePhotoSrc={
              selectedYearByVehicle[selectedVehicle.id]?.overridePhotoSrc
            }
            isFloatingWidgetOpen={isFloatingWidgetOpen}
            onToggleFloatingWidget={() =>
              setIsFloatingWidgetOpen((prev) => !prev)
            }
            isEditorOpen={isCarEditorOpen}
            onToggleEditor={(open) =>
              setIsCarEditorOpen((prev) =>
                open !== undefined ? open : !prev,
              )
            }
            onRecommendMaterial={(nextMaterial, categoryHint) =>
              navigateToDirtRecommendations(nextMaterial, categoryHint)
            }
          />

          {/* Compact Expandable Vehicle Switcher on Home */}
          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-500">
                  현재 선택된 내 차량
                </p>
                <p className="text-sm font-extrabold text-slate-950 sm:text-base">
                  {selectedVehicle.brand} {selectedVehicle.modelNameKo}{' '}
                  <span className="font-semibold text-slate-500">
                    ({selectedVehicle.generationOrCode})
                  </span>
                </p>
              </div>
              <button
                type="button"
                data-testid="home-toggle-vehicle-picker"
                aria-expanded={isHomeVehiclePickerOpen}
                onClick={() => setIsHomeVehiclePickerOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-900 transition hover:bg-slate-100"
              >
                {isHomeVehiclePickerOpen ? (
                  <>
                    차량 선택 닫기
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    다른 차량으로 변경 (12개 제조사 · {catalog.vehicles.length}종)
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>

            {isHomeVehiclePickerOpen ? (
              <div className="mt-4 border-t border-slate-200 pt-4">
                <VehicleMaterialSelector
                  vehicles={catalog.vehicles}
                  materials={catalog.materials}
                  selectedVehicle={selectedVehicle}
                  selectedMaterialId={materialId}
                  selectedYearId={selectedYearByVehicle[selectedVehicle.id]?.id}
                  onVehicleChange={handleVehicleChange}
                  onYearChange={(variant) =>
                    setSelectedYearByVehicle((prev) => ({
                      ...prev,
                      [selectedVehicle.id]: variant,
                    }))
                  }
                  onMaterialChange={handleMaterialChange}
                  isUpdating={isUpdatingRecs || isUpdatingRankings}
                />
              </div>
            ) : null}
          </div>

          {/* Real-Time Weather Wash Index + 3-Step Checklist & Persistent My Garage Wash Log */}
          {activeTab === 'home' ? (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-6">
                <WashWeatherChecklist
                  materialId={materialId}
                  dirt={garageState.dirt}
                  recommendedProducts={recommendations.allRecommended.map(
                    (r) => r.product,
                  )}
                />
              </div>
              <div className="min-w-0 lg:col-span-6">
                <WashLogPanel
                  vehicle={selectedVehicle}
                  materialId={materialId}
                  currentDirtScore={garageState.dirt.overallDirtScore}
                  recommendedProducts={recommendations.allRecommended.map(
                    (r) => r.product,
                  )}
                  onRestoreProfile={(nextVehId, nextMatId) => {
                    handleVehicleChange(nextVehId);
                    handleMaterialChange(nextMatId);
                  }}
                />
              </div>
            </div>
          ) : null}

          {/* Quick Jump Menu Cards (Home tab only) */}
          {activeTab === 'home' ? (
          <div className="grid gap-4 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className="group rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-sky-300 hover:shadow-sm"
            >
              <Sparkles className="h-5 w-5 text-sky-700" aria-hidden="true" />
              <h3 className="mt-2.5 text-sm font-extrabold text-slate-950 group-hover:text-sky-800">
                내 차 맞춤 세차용품 · 활용법 →
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                유광·무광·PPF·가죽 재질별 안전한 카샴푸와 희석 비율·단계별 가이드
              </p>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('rankings')}
              className="group rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-amber-300 hover:shadow-sm"
            >
              <Trophy className="h-5 w-5 text-amber-600" aria-hidden="true" />
              <h3 className="mt-2.5 text-sm font-extrabold text-slate-950 group-hover:text-amber-800">
                {selectedVehicle.modelNameKo} 오너 인기 순위 →
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                동일 차량 오너들이 가장 많이 사용하는 세차용품 TOP 5 확인
              </p>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('carwashes')}
              className="group rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-emerald-300 hover:shadow-sm"
            >
              <MapPin className="h-5 w-5 text-emerald-700" aria-hidden="true" />
              <h3 className="mt-2.5 text-sm font-extrabold text-slate-950 group-hover:text-emerald-800">
                내 주변 세차장 찾기 (평점) →
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                GPS 기반 손세차·자동세차·셀프세차 평점과 무광/PPF 안전 여부 비교
              </p>
            </button>
          </div>
          ) : null}
        </div>
      ) : null}

      {/* TAB 2: PRODUCTS & USAGE GUIDES */}
      {activeTab === 'products' || activeTab === 'all' ? (
        <div className="space-y-6" data-testid="tab-panel-products">
          <VehicleMaterialSelector
            vehicles={catalog.vehicles}
            materials={catalog.materials}
            selectedVehicle={selectedVehicle}
            selectedMaterialId={materialId}
            selectedYearId={selectedYearByVehicle[selectedVehicle.id]?.id}
            onVehicleChange={handleVehicleChange}
            onYearChange={(variant) =>
              setSelectedYearByVehicle((prev) => ({
                ...prev,
                [selectedVehicle.id]: variant,
              }))
            }
            onMaterialChange={handleMaterialChange}
            isUpdating={isUpdatingRecs || isUpdatingRankings}
            mode={activeTab === 'products' ? 'materials-only' : 'full'}
          />

          <CarCarePlannerCard
            vehicleLabel={`${selectedVehicle.brand} ${selectedVehicle.modelNameKo}`}
            materialId={materialId}
            materialNameKo={selectedMaterial.nameKo}
            recommendedProducts={recommendations.allRecommended.map(
              (r) => r.product,
            )}
            onSelectProduct={(id) =>
              handleSelectProduct(id, { scrollToGuide: true })
            }
          />

          <div className="grid items-start gap-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <RecommendationSection
                vehicle={selectedVehicle}
                material={selectedMaterial}
                recommendations={recommendations}
                selectedProductId={activeProduct?.id ?? null}
                activeProductId={activeProduct?.id ?? null}
                onSelectProduct={(id) => handleSelectProduct(id)}
                activeColorId={garageState.colorId}
                onSelectMaterial={(nextMat) => handleMaterialChange(nextMat)}
                preferredCategory={preferredCategory}
                isUpdating={isUpdatingRecs}
              />
            </div>

            <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
              <UsageGuidePanel
                product={activeProduct}
                isUpdating={isUpdatingRecs}
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* TAB 3: OWNER POPULARITY RANKINGS */}
      {activeTab === 'rankings' || activeTab === 'all' ? (
        <div className="space-y-6" data-testid="tab-panel-rankings">
          <PopularityRankingSection
            rankings={rankings}
            selectedCategory={category}
            activeProductId={activeProduct?.id ?? null}
            onCategoryChange={handleCategoryChange}
            onSelectProduct={(id) => {
              handleSelectProduct(id, { scrollToGuide: true });
              setActiveTab('products');
            }}
            isUpdating={isUpdatingRankings}
          />
        </div>
      ) : null}

      {/* TAB 4: NEARBY CAR WASH FINDER */}
      {activeTab === 'carwashes' || activeTab === 'all' ? (
        <div className="space-y-6" data-testid="tab-panel-carwashes">
          <NearbyCarWashFinder
            initialResult={initialCarWashes}
            selectedMaterialId={materialId}
            autoLocateOnMount={activeTab === 'carwashes'}
          />
        </div>
      ) : null}

      {/* Mobile Only (< 768px): Always-visible Floating Car Widget */}
      <MyCarMiniWidget
        vehicle={selectedVehicle}
        materialId={materialId}
        overridePhotoSrc={
          selectedYearByVehicle[selectedVehicle.id]?.overridePhotoSrc
        }
        isOpen={isFloatingWidgetOpen}
        onClose={() => setIsFloatingWidgetOpen(false)}
        onOpen={() => setIsFloatingWidgetOpen(true)}
        onEditMyCar={handleEditMyCarFromWidget}
        onViewRecommendations={navigateToDirtRecommendations}
        isHomeTabActive={activeTab === 'home' || activeTab === 'all'}
      />
    </main>
  );
}
