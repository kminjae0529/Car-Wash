import { describe, expect, it } from 'vitest';
import { VEHICLE_MODELS } from '@/data';
import {
  ServiceNotFoundError,
  ServiceValidationError,
  getCatalog,
} from '@/server/catalog-service';
import { getVehicleRankings } from '@/server/ranking-service';
import { getProductGuideById } from '@/server/usage-guide-service';
import {
  PRODUCT_CATEGORIES,
  VehicleRankingResultSchema,
  type ProductCategory,
} from '@/types/wash';

describe('ranking-service', () => {
  it('returns 5 sorted rankings with valid joined products for all 12 vehicles when unfiltered', () => {
    for (const vehicle of VEHICLE_MODELS) {
      const result = getVehicleRankings({ vehicleId: vehicle.id });
      const parsed = VehicleRankingResultSchema.parse(result);

      expect(parsed.vehicle.id).toBe(vehicle.id);
      expect(parsed.categoryFilter).toBe('all');
      expect(parsed.totalMatched).toBe(5);
      expect(parsed.entries).toHaveLength(5);

      parsed.entries.forEach((entry, idx) => {
        expect(entry.displayRank).toBe(idx + 1);
        expect(entry.originalRank).toBe(idx + 1);
        expect(entry.product.id.length).toBeGreaterThan(0);
      });
    }
  });

  it('re-indexes displayRank 1..N while preserving originalRank when filtered by category', () => {
    const unfiltered = getVehicleRankings({ vehicleId: 'hyundai-ioniq-5' });
    const firstNonTopCategory = unfiltered.entries.find(
      (entry) => entry.originalRank > 1
    )?.product.category;

    const targetCategory: ProductCategory =
      firstNonTopCategory ?? unfiltered.entries[0]?.product.category ?? 'car_shampoo';

    const filtered = getVehicleRankings({
      vehicleId: 'hyundai-ioniq-5',
      category: targetCategory,
    });
    const parsed = VehicleRankingResultSchema.parse(filtered);

    expect(parsed.categoryFilter).toBe(targetCategory);
    expect(parsed.totalMatched).toBeGreaterThanOrEqual(1);
    expect(parsed.totalMatched).toBe(parsed.entries.length);

    parsed.entries.forEach((entry, idx) => {
      expect(entry.displayRank).toBe(idx + 1);
      expect(entry.product.category).toBe(targetCategory);
      if (idx > 0) {
        const prev = parsed.entries[idx - 1];
        if (prev) {
          expect(entry.originalRank).toBeGreaterThanOrEqual(prev.originalRank);
        }
      }
    });
  });

  it('returns empty entries with totalMatched 0 when a valid category has 0 ranking matches', () => {
    const bmwUnfiltered = getVehicleRankings({ vehicleId: 'bmw-5-series' });
    const presentCategories = new Set(
      bmwUnfiltered.entries.map((entry) => entry.product.category)
    );
    const missingCategory = PRODUCT_CATEGORIES.find(
      (cat) => !presentCategories.has(cat)
    );
    expect(missingCategory).toBeDefined();
    if (!missingCategory) {
      return;
    }

    const emptyResult = getVehicleRankings({
      vehicleId: 'bmw-5-series',
      category: missingCategory,
    });
    const parsed = VehicleRankingResultSchema.parse(emptyResult);
    expect(parsed.categoryFilter).toBe(missingCategory);
    expect(parsed.totalMatched).toBe(0);
    expect(parsed.entries).toEqual([]);
  });

  it('throws ServiceValidationError for invalid inputs (including category: "all") and ServiceNotFoundError for unknown vehicleId', () => {
    expect(() => getVehicleRankings({ vehicleId: '   ' })).toThrow(
      ServiceValidationError
    );

    expect(() =>
      getVehicleRankings({
        vehicleId: 'bmw-5-series',
        category: 'all',
      })
    ).toThrow(ServiceValidationError);

    expect(() =>
      getVehicleRankings({
        vehicleId: 'bmw-5-series',
        category: 'bad_category',
      })
    ).toThrow(ServiceValidationError);

    expect(() =>
      getVehicleRankings({ vehicleId: 'nonexistent-car-999' })
    ).toThrow(ServiceNotFoundError);
  });

  it('deep-clones vehicle, sources, and product in getVehicleRankings so mutations do not leak', () => {
    const first = getVehicleRankings({ vehicleId: 'bmw-5-series' });
    const firstEntry = first.entries[0];
    expect(firstEntry).toBeDefined();
    if (!firstEntry) {
      return;
    }

    const origVehicleName = first.vehicle.modelNameKo;
    const origAvailLen = first.vehicle.availableMaterials.length;
    const origSourceTitle = firstEntry.sources[0]?.title;
    const origProductId = firstEntry.product.id;
    const origProductName = firstEntry.product.nameKo;
    const origCompatLen = firstEntry.product.compatibleMaterials.length;

    first.vehicle.modelNameKo = 'MUTATED_RANKING_VEHICLE';
    first.vehicle.availableMaterials.push('matte-paint');
    if (firstEntry.sources[0]) {
      firstEntry.sources[0].title = 'MUTATED_RANKING_SOURCE';
    }
    firstEntry.product.nameKo = 'MUTATED_RANKING_PRODUCT';
    firstEntry.product.compatibleMaterials.push({
      materialId: 'glass',
      suitability: 'safe',
      note: 'mutated',
    });

    const second = getVehicleRankings({ vehicleId: 'bmw-5-series' });
    expect(second.vehicle.modelNameKo).toBe(origVehicleName);
    expect(second.vehicle.availableMaterials).toHaveLength(origAvailLen);
    expect(second.entries[0]?.sources[0]?.title).toBe(origSourceTitle);
    expect(second.entries[0]?.product.nameKo).toBe(origProductName);
    expect(second.entries[0]?.product.compatibleMaterials).toHaveLength(
      origCompatLen
    );

    expect(
      getCatalog().vehicles.find((v) => v.id === 'bmw-5-series')?.modelNameKo
    ).toBe(origVehicleName);
    expect(getProductGuideById(origProductId)?.nameKo).toBe(origProductName);
  });
});
