'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  ArrowRight,
  ChevronUp,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { CarBarSync } from '@/components/features/CarBarSync';
import { HeaderVehicleSelector } from '@/components/features/HeaderVehicleSelector';
import { MyCarGarageWidget } from '@/components/features/MyCarGarageWidget';
import { MyCarMiniWidget } from '@/components/features/MyCarMiniWidget';
import { NearbyCarWashFinder } from '@/components/features/NearbyCarWashFinder';
import { PopularityRankingSection } from '@/components/features/PopularityRankingSection';
import { RecommendationSection } from '@/components/features/RecommendationSection';
import { ScreenWidgetLauncher } from '@/components/features/ScreenWidgetLauncher';
import { SettingsPanel } from '@/components/features/SettingsPanel';
import { UsageGuidePanel } from '@/components/features/UsageGuidePanel';
import { Video360CaptureModal } from '@/components/features/Video360CaptureModal';
import { VehicleMaterialSelector } from '@/components/features/VehicleMaterialSelector';
import { CarCarePlannerCard } from '@/components/features/CarCarePlannerCard';
import { WashLogPanel } from '@/components/features/WashLogPanel';
import { WashWeatherChecklist } from '@/components/features/WashWeatherChecklist';
import { useInteractive } from '@/components/ui/useInteractive';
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
  getCustomVehicles,
  subscribeUserTurntables,
  toCatalogVehicleId,
  useCustomVehicles,
} from '@/lib/user-turntable-registry';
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
  | 'washlog'
  | 'products'
  | 'rankings'
  | 'carwashes'
  | 'settings'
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
  const interactive = useInteractive();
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

  const customVehicles = useCustomVehicles();
  const vehicles = useMemo(
    () => [...catalog.vehicles, ...customVehicles],
    [catalog.vehicles, customVehicles],
  );
  const [videoBuilderMode, setVideoBuilderMode] = useState<
    'current' | 'unlisted' | null
  >(null);

  const selectedVehicle: VehicleModel =
    vehicles.find((v) => v.id === vehicleId) ??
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
          vehicleId: toCatalogVehicleId(nextVehicleId),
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
        const query = new URLSearchParams({
          vehicleId: toCatalogVehicleId(nextVehicleId),
        });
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
          (latestRankingsRef.current.vehicle.id ===
          toCatalogVehicleId(nextVehicleId)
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
          latestRankingsRef.current.vehicle.id ===
          toCatalogVehicleId(currentVehicleId)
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
          ? [...catalog.vehicles, ...getCustomVehicles()].find(
              (v) => v.id === rawVehicle,
            )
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
            (latestRankingsRef.current.vehicle.id ===
            toCatalogVehicleId(nextVehicle.id)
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
    // The server does not know cars registered in this browser: open the one in the
    // address once the stored list has been read
    const restoreCustomVehicle = () => {
      const wanted = new URLSearchParams(window.location.search).get('vehicle');
      if (
        wanted !== latestVehicleIdRef.current &&
        getCustomVehicles().some((v) => v.id === wanted)
      ) {
        handlePopState();
      }
    };
    const unsubscribe = subscribeUserTurntables(restoreCustomVehicle);
    restoreCustomVehicle();
    return () => {
      unsubscribe();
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

  const handleReturnToMain = () => {
    setActiveTab('home');
    setIsCarEditorOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems = [
    { id: 'home', label: '내 차' },
    { id: 'washlog', label: '날씨 · 세차일지' },
    { id: 'products', label: '세차용품' },
    { id: 'rankings', label: '인기 순위' },
    { id: 'carwashes', label: '주변 세차장' },
    { id: 'settings', label: '설정' },
  ] as const;

  return (
    <>
      <header className="site-header sticky top-0 z-40 bg-white">
        <div className="site-bar">
          <button
            type="button"
            data-testid="wordmark-home-btn"
            onClick={handleReturnToMain}
            className="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg py-1"
            aria-label="세차 가이드 홈"
          >
            <h1 className="wordmark">
              <svg aria-hidden="true" viewBox="0 0 42 30" width="39" height="30" fill="currentColor">
                <path d="M0 3h8l3 16L19 3h7l3 16 6-16h7L32 27h-8l-3-14-7 14H6Z" />
              </svg>
              Washguide
            </h1>
          </button>

          <div className="ml-auto flex min-w-0 items-center md:order-last">
            <HeaderVehicleSelector
              vehicles={vehicles}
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
              onRegisterUnlisted={() => setVideoBuilderMode('unlisted')}
              isUpdating={isUpdatingRecs || isUpdatingRankings}
            />
          </div>

          <nav
            aria-label="주요 메뉴"
            data-testid="main-nav-menu"
            className="site-nav"
          >
            {navItems.map((item) => {
              const isSelected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`nav-tab-${item.id}`}
                  disabled={!interactive}
                  aria-current={isSelected ? 'page' : undefined}
                  onClick={() => {
                    if (item.id === 'home') {
                      handleReturnToMain();
                    } else {
                      setActiveTab(item.id);
                    }
                  }}
                  className="nav-link"
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

    <main
      id="main-content"
      aria-busy={!interactive}
      className="workspace"
    >
      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900"
        >
          {errorMessage}
        </div>
      ) : null}

      {activeTab === 'home' || activeTab === 'all' ? (
        <div className="garage-home" data-testid="tab-panel-home">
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
            onOpenVideoBuilder={() => setVideoBuilderMode('current')}
            onCustomVehicleRemoved={handleVehicleChange}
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

          {isHomeVehiclePickerOpen ? (
            <div className="mt-4 border-t border-slate-200 pt-4">
              <div className="vehicle-picker">
                <button
                  type="button"
                  data-testid="home-toggle-vehicle-picker"
                  aria-expanded
                  onClick={() => setIsHomeVehiclePickerOpen(false)}
                  className="tool-line"
                >
                  차량 선택 닫기
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <VehicleMaterialSelector
                vehicles={vehicles}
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
              onRegisterUnlisted={() => setVideoBuilderMode('unlisted')}
                isUpdating={isUpdatingRecs || isUpdatingRankings}
              />
            </div>
          ) : null}

          {/* LITHIC-inspired Editorial Studio Marquee Strip */}
          {activeTab === 'home' ? (
            <div
              aria-hidden="true"
              data-testid="studio-editorial-marquee"
              className="editorial-marquee"
            >
              <div className="editorial-marquee-track">
                {Array.from({ length: 2 }).map((_, dupIdx) => (
                  <div key={dupIdx} className="flex items-center gap-9">
                    <span className="editorial-marquee-item">
                      <strong>WASHGUIDE</strong> STUDIO
                    </span>
                    <span className="editorial-marquee-item">
                      360° OEM PAINT CONFIGURATOR
                    </span>
                    <span className="editorial-marquee-item">
                      <strong>{catalog.vehicles.length}</strong> VERIFIED VEHICLES
                    </span>
                    <span className="editorial-marquee-item">
                      MATTE &amp; PPF SAFE CARE
                    </span>
                    <span className="editorial-marquee-item">
                      <strong>OSRM</strong> LIVE CAR WASH RADAR
                    </span>
                    <span className="editorial-marquee-item">
                      COATING D-14 AUTO SCHEDULE
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Visual Image Category Showcase (Home tab only: 세차용품 & 주변 세차장) */}
          {activeTab === 'home' ? (
            <section
              aria-label="주요 카테고리 바로가기"
              data-testid="home-visual-categories"
              className="mx-auto w-(--content) border-t border-slate-200 py-8"
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <button
                  type="button"
                  data-testid="home-category-card-products"
                  onClick={() => setActiveTab('products')}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                >
                  <div className="relative h-48 w-full overflow-hidden bg-slate-900 sm:h-52">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/category-wash-products.jpg"
                      alt="프리미엄 세차용품 스튜디오 연출 이미지"
                      className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent"
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-bold text-[#111111] shadow-xs backdrop-blur-xs">
                      <Sparkles className="h-3 w-3 text-[#FF5A1F]" aria-hidden="true" />
                      34종 재질별 추천
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-5 py-4">
                    <div className="min-w-0">
                      <p className="text-base font-bold text-[#111111]">세차용품</p>
                      <p className="mt-0.5 text-sm text-slate-500">
                        내 차 재질에 안전한 제품 추천 · 희석 비율 · 단계별 활용법
                      </p>
                    </div>
                    <ArrowRight
                      className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-[#FF5A1F]"
                      aria-hidden="true"
                    />
                  </div>
                </button>

                <button
                  type="button"
                  data-testid="home-category-card-carwashes"
                  onClick={() => setActiveTab('carwashes')}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                >
                  <div className="relative h-48 w-full overflow-hidden bg-slate-900 sm:h-52">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/category-nearby-carwash.jpg"
                      alt="셀프 세차장 베이 연출 이미지"
                      className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent"
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-bold text-[#111111] shadow-xs backdrop-blur-xs">
                      <MapPin className="h-3 w-3 text-[#FF5A1F]" aria-hidden="true" />
                      실시간 도로 지도 · OSRM 경로
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-5 py-4">
                    <div className="min-w-0">
                      <p className="text-base font-bold text-[#111111]">주변 세차장</p>
                      <p className="mt-0.5 text-sm text-slate-500">
                        손세차·자동·셀프 세차장 위치와 무광/PPF 안전 여부 확인
                      </p>
                    </div>
                    <ArrowRight
                      className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-[#FF5A1F]"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              </div>
            </section>
          ) : null}
        </div>
      ) : null}

      {/* TAB 2: WEATHER & WASH LOG — DEDICATED CATEGORY */}
      {activeTab === 'washlog' || activeTab === 'all' ? (
        <div className="mx-auto w-(--content) space-y-6" data-testid="tab-panel-washlog">
          <div className="grid gap-12 border-t border-slate-200 py-10 lg:grid-cols-12">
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
        </div>
      ) : null}

      {activeTab === 'products' || activeTab === 'all' ? (
        <div className="product-page tab-page" data-testid="tab-panel-products">
          <div className="page-heading">
            <h2>세차용품</h2>
            <nav aria-label="세차용품 바로가기">
              <a href="#product-list">제품 추천</a>
              <a href="#usage-guide-section">활용법</a>
              <a href="#care-planner">맞춤 관리</a>
            </nav>
          </div>
          <VehicleMaterialSelector
            vehicles={vehicles}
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
              onRegisterUnlisted={() => setVideoBuilderMode('unlisted')}
            isUpdating={isUpdatingRecs || isUpdatingRankings}
            mode={activeTab === 'products' ? 'materials-only' : 'full'}
          />

          <div className="grid items-start gap-10 lg:grid-cols-12">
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
        </div>
      ) : null}

      {activeTab === 'rankings' || activeTab === 'all' ? (
        <div className="tab-page" data-testid="tab-panel-rankings">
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

      {activeTab === 'carwashes' || activeTab === 'all' ? (
        <div className="tab-page" data-testid="tab-panel-carwashes">
          <NearbyCarWashFinder
            initialResult={initialCarWashes}
            selectedMaterialId={materialId}
            autoLocateOnMount={activeTab === 'carwashes'}
          />
        </div>
      ) : null}

      {activeTab === 'settings' || activeTab === 'all' ? (
        <div className="tab-page" data-testid="tab-panel-settings">
          <SettingsPanel
            vehicle={selectedVehicle}
            materialId={materialId}
            materialNameKo={selectedMaterial.nameKo}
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
            isFloatingWidgetOpen={isFloatingWidgetOpen}
            onToggleFloatingWidget={() =>
              setIsFloatingWidgetOpen((prev) => !prev)
            }
            widgetTools={
              <ScreenWidgetLauncher
                vehicle={selectedVehicle}
                materialId={materialId}
                overridePhotoSrc={
                  selectedYearByVehicle[selectedVehicle.id]?.overridePhotoSrc
                }
              />
            }
            onCustomVehicleRemoved={handleVehicleChange}
            onOpenVehicleSelector={() => {
              setActiveTab('home');
              setIsCarEditorOpen(false);
              setIsHomeVehiclePickerOpen(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      ) : null}

      {videoBuilderMode ? (
        <Video360CaptureModal
          vehicle={selectedVehicle}
          isOpen
          onClose={() => setVideoBuilderMode(null)}
          unlistedFrom={
            videoBuilderMode === 'unlisted' ? catalog.vehicles : undefined
          }
          onSaved={(savedVehicleId) => {
            if (savedVehicleId !== latestVehicleIdRef.current) {
              handleVehicleChange(savedVehicleId);
            }
            handleReturnToMain();
          }}
        />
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
      <CarBarSync vehicle={selectedVehicle} isHome={activeTab === 'home'} />
    </main>
    </>
  );
}
