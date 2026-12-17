import { WashGuideWorkspace } from '@/components/features/WashGuideWorkspace';
import { REGION_PRESETS } from '@/data/car-washes';
import { searchNearbyCarWashes } from '@/server/car-wash-service';
import { getCatalog } from '@/server/catalog-service';
import { getVehicleRankings } from '@/server/ranking-service';
import { getRecommendations } from '@/server/recommendation-service';
import { getProductGuideById } from '@/server/usage-guide-service';
import {
  ProductCategorySchema,
  SurfaceMaterialIdSchema,
  type ProductCategory,
  type SurfaceMaterialId,
} from '@/types/wash';

export const dynamic = 'force-dynamic';

type SearchParamsRecord = {
  vehicle?: string | string[];
  material?: string | string[];
  category?: string | string[];
  product?: string | string[];
  tab?: string | string[];
};

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value.at(0) : value;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const resolved = await searchParams;
  const catalog = getCatalog();
  const defaultVehicle = catalog.vehicles.at(0);

  if (!defaultVehicle) {
    throw new Error('카탈로그에 등록된 차량 데이터가 없습니다.');
  }

  const rawVehicle = firstParam(resolved.vehicle)?.trim();
  const vehicle =
    (rawVehicle
      ? catalog.vehicles.find((item) => item.id === rawVehicle)
      : undefined) ?? defaultVehicle;

  const rawMaterial = firstParam(resolved.material)?.trim();
  const parsedMaterial = SurfaceMaterialIdSchema.safeParse(rawMaterial);
  const materialId: SurfaceMaterialId = parsedMaterial.success
    ? parsedMaterial.data
    : vehicle.recommendedDefaultMaterial;

  const rawCategory = firstParam(resolved.category)?.trim();
  const parsedCategory = ProductCategorySchema.safeParse(rawCategory);
  const initialCategory: ProductCategory | 'all' = parsedCategory.success
    ? parsedCategory.data
    : 'all';

  const initialRecommendations = getRecommendations({
    vehicleId: vehicle.id,
    materialId,
  });

  const initialRankings = getVehicleRankings({
    vehicleId: vehicle.id,
    category: initialCategory === 'all' ? undefined : initialCategory,
  });

  const rawProduct = firstParam(resolved.product)?.trim();
  const requestedProduct = rawProduct
    ? getProductGuideById(rawProduct)
    : undefined;

  const fallbackProduct =
    initialRecommendations.primaryShampoosOrCleaners.at(0)?.product ??
    initialRecommendations.allRecommended.at(0)?.product ??
    initialRankings.entries.at(0)?.product ??
    null;

  const initialProduct = requestedProduct ?? fallbackProduct;

  const defaultRegion = REGION_PRESETS[0]!;
  const initialCarWashes = await searchNearbyCarWashes({
    lat: defaultRegion.lat,
    lng: defaultRegion.lng,
    washType: 'all',
    sortBy: 'distance',
    radiusKm: 15,
    liveOsm: '0',
  });

  const rawTab = firstParam(resolved.tab)?.trim();
  const initialTab: 'home' | 'washlog' | 'products' | 'rankings' | 'carwashes' | 'all' =
    rawTab === 'washlog' ||
    rawTab === 'products' ||
    rawTab === 'rankings' ||
    rawTab === 'carwashes' ||
    rawTab === 'all'
      ? rawTab
      : 'home';

  return (
    <WashGuideWorkspace
      catalog={catalog}
      initialVehicleId={vehicle.id}
      initialMaterialId={materialId}
      initialCategory={initialCategory}
      initialRecommendations={initialRecommendations}
      initialRankings={initialRankings}
      initialProduct={initialProduct}
      initialCarWashes={initialCarWashes}
      initialTab={initialTab}
    />
  );
}
