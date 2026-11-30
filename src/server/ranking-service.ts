import { RANKINGS_BY_VEHICLE_ID, WASH_PRODUCT_BY_ID } from '@/data';
import {
  RankingQuerySchema,
  type ProductCategory,
  type RankedProductItem,
  type VehiclePopularityEntry,
  type VehicleRankingResult,
  type WashProduct,
} from '@/types/wash';
import {
  ServiceNotFoundError,
  ServiceValidationError,
  cloneDomainValue,
  getVehicleById,
} from './catalog-service';

export interface RankingInput {
  vehicleId: string;
  category?: ProductCategory | string;
}

interface JoinedRankingRecord {
  entry: VehiclePopularityEntry;
  product: WashProduct;
}

export function getVehicleRankings(input: RankingInput): VehicleRankingResult {
  const parsed = RankingQuerySchema.safeParse(input);
  if (!parsed.success) {
    throw new ServiceValidationError(parsed.error);
  }

  const { vehicleId, category } = parsed.data;

  const vehicle = getVehicleById(vehicleId);
  if (!vehicle) {
    throw new ServiceNotFoundError(
      'VEHICLE_NOT_FOUND',
      `차량을 찾을 수 없습니다: ${vehicleId}`,
      { vehicleId }
    );
  }

  const rawEntries = RANKINGS_BY_VEHICLE_ID.get(vehicle.id) ?? [];
  const joined: JoinedRankingRecord[] = [];

  for (const entry of rawEntries) {
    const product = WASH_PRODUCT_BY_ID.get(entry.productId);
    if (!product) {
      continue;
    }
    joined.push({ entry, product });
  }

  joined.sort((a, b) => {
    const rankDiff = a.entry.rank - b.entry.rank;
    if (rankDiff !== 0) {
      return rankDiff;
    }
    const mentionDiff = b.entry.mentionCount - a.entry.mentionCount;
    if (mentionDiff !== 0) {
      return mentionDiff;
    }
    return a.product.id.localeCompare(b.product.id);
  });

  const filtered =
    category !== undefined
      ? joined.filter((item) => item.product.category === category)
      : joined;

  const entries: RankedProductItem[] = filtered.map((item, index) => ({
    displayRank: index + 1,
    originalRank: item.entry.rank,
    usageSharePercent: item.entry.usageSharePercent,
    mentionCount: item.entry.mentionCount,
    avgRating: item.entry.avgRating,
    ownerConsensus: item.entry.ownerConsensus,
    highlightMaterial: item.entry.highlightMaterial,
    sources: cloneDomainValue(item.entry.sources),
    product: cloneDomainValue(item.product),
  }));

  return {
    vehicle,
    categoryFilter: category ?? 'all',
    totalMatched: entries.length,
    entries,
  };
}
