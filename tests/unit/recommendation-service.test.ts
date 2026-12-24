import { describe, expect, it } from 'vitest';
import { SURFACE_MATERIALS, VEHICLE_MODELS, WASH_PRODUCTS } from '@/data';
import {
  ServiceNotFoundError,
  ServiceValidationError,
  getAllProducts,
  getCatalog,
  getMaterialById,
  getVehicleById,
} from '@/server/catalog-service';
import {
  computeRecommendationScore,
  getRecommendations,
  isPrimaryProductForMaterial,
} from '@/server/recommendation-service';
import { getProductGuideById } from '@/server/usage-guide-service';
import { getVehicleRankings } from '@/server/ranking-service';
import {
  CatalogResponseSchema,
  RecommendationResultSchema,
} from '@/types/wash';

describe('catalog-service', () => {
  it('returns the full catalog of vehicles (>= 115) and materials passing CatalogResponseSchema', () => {
    const catalog = getCatalog();
    const parsed = CatalogResponseSchema.parse(catalog);
    expect(parsed.vehicles.length).toBeGreaterThanOrEqual(115);
    expect(parsed.vehicles).toHaveLength(VEHICLE_MODELS.length);
    expect(parsed.materials).toHaveLength(SURFACE_MATERIALS.length);
    expect(getAllProducts()).toHaveLength(WASH_PRODUCTS.length);
  });

  it('looks up vehicles and materials by trimmed ID and returns undefined for blank or unknown IDs', () => {
    expect(getVehicleById(' hyundai-ioniq-5 ')?.id).toBe('hyundai-ioniq-5');
    expect(getVehicleById('')).toBeUndefined();
    expect(getVehicleById('   ')).toBeUndefined();
    expect(getVehicleById('unknown-car')).toBeUndefined();

    expect(getMaterialById(' matte-paint ')?.id).toBe('matte-paint');
    expect(getMaterialById('')).toBeUndefined();
    expect(getMaterialById('   ')).toBeUndefined();
    expect(getMaterialById('carbon-fiber')).toBeUndefined();
  });

  it('deep-clones catalog, vehicle, material, and product return values so caller mutations never poison state', () => {
    const firstCatalog = getCatalog();
    const firstVehicle = firstCatalog.vehicles[0];
    const firstMaterial = firstCatalog.materials[0];
    expect(firstVehicle).toBeDefined();
    expect(firstMaterial).toBeDefined();
    if (!firstVehicle || !firstMaterial) {
      return;
    }

    const origVehicleName = firstVehicle.modelNameKo;
    const origAvailLen = firstVehicle.availableMaterials.length;
    const origVehicleSourceTitle = firstVehicle.sources[0]?.title;
    const origMaterialRule = firstMaterial.keyRuleSummary;
    const origAvoidLen = firstMaterial.avoidIngredients.length;

    firstVehicle.modelNameKo = 'MUTATED_VEHICLE';
    firstVehicle.availableMaterials.push('glass');
    if (firstVehicle.sources[0]) {
      firstVehicle.sources[0].title = 'MUTATED_VEHICLE_SOURCE';
    }
    firstMaterial.keyRuleSummary = 'MUTATED_MATERIAL';
    firstMaterial.avoidIngredients.push('MUTATED_INGREDIENT');

    const secondCatalog = getCatalog();
    expect(secondCatalog.vehicles[0]?.modelNameKo).toBe(origVehicleName);
    expect(secondCatalog.vehicles[0]?.availableMaterials).toHaveLength(
      origAvailLen
    );
    expect(secondCatalog.vehicles[0]?.sources[0]?.title).toBe(
      origVehicleSourceTitle
    );
    expect(secondCatalog.materials[0]?.keyRuleSummary).toBe(origMaterialRule);
    expect(secondCatalog.materials[0]?.avoidIngredients).toHaveLength(
      origAvoidLen
    );

    const lookupVehicle = getVehicleById(firstVehicle.id);
    expect(lookupVehicle).toBeDefined();
    if (lookupVehicle) {
      lookupVehicle.modelNameKo = 'MUTATED_BY_ID';
      lookupVehicle.availableMaterials.push('alcantara');
      expect(getVehicleById(firstVehicle.id)?.modelNameKo).toBe(
        origVehicleName
      );
      expect(getVehicleById(firstVehicle.id)?.availableMaterials).toHaveLength(
        origAvailLen
      );
    }

    const lookupMaterial = getMaterialById(firstMaterial.id);
    expect(lookupMaterial).toBeDefined();
    if (lookupMaterial) {
      lookupMaterial.keyRuleSummary = 'MUTATED_MATERIAL_BY_ID';
      expect(getMaterialById(firstMaterial.id)?.keyRuleSummary).toBe(
        origMaterialRule
      );
    }

    const products = getAllProducts();
    const firstProduct = products[0];
    expect(firstProduct).toBeDefined();
    if (firstProduct) {
      const origProductName = firstProduct.nameKo;
      const origCompatLen = firstProduct.compatibleMaterials.length;
      firstProduct.nameKo = 'MUTATED_ALL_PRODUCTS';
      firstProduct.compatibleMaterials.push({
        materialId: 'glass',
        suitability: 'safe',
        note: 'mutated',
      });
      const freshProducts = getAllProducts();
      expect(freshProducts[0]?.nameKo).toBe(origProductName);
      expect(freshProducts[0]?.compatibleMaterials).toHaveLength(origCompatLen);
    }
  });
});

describe('recommendation-service', () => {
  it('excludes all matte-incompatible wax/gloss/SiO2 products and preserves safety warnings', () => {
    const result = getRecommendations({
      vehicleId: 'hyundai-ioniq-5',
      materialId: 'matte-paint',
    });

    const parsed = RecommendationResultSchema.parse(result);
    expect(parsed.primaryShampoosOrCleaners.length).toBeGreaterThanOrEqual(1);
    expect(parsed.complementaryProducts.length).toBeGreaterThanOrEqual(1);
    expect(parsed.excludedWarnings.length).toBe(27);

    // First primary shampoos should be matte-dedicated recommended shampoos
    const firstPrimary = parsed.primaryShampoosOrCleaners[0];
    expect(firstPrimary).toBeDefined();
    expect(firstPrimary?.product.category).toBe('car_shampoo');
    expect(firstPrimary?.suitability).toBe('recommended');

    const excludedIds = new Set(parsed.excludedWarnings.map((w) => w.productId));
    expect(excludedIds.has('meguiars-gold-class')).toBe(true);
    expect(excludedIds.has('bullsone-crystal-coat-plus')).toBe(true);
    expect(excludedIds.has('sonax-bsd')).toBe(true);
    expect(excludedIds.has('gyeon-q2m-wetcoat')).toBe(true);

    // Safety invariant: zero overlap between recommended and excludedWarnings
    for (const item of parsed.allRecommended) {
      expect(excludedIds.has(item.product.id)).toBe(false);
      expect(
        item.product.incompatibleMaterials.some(
          (im) => im.materialId === 'matte-paint'
        )
      ).toBe(false);
      expect(
        item.product.compatibleMaterials.some(
          (cm) => cm.materialId === 'matte-paint'
        )
      ).toBe(true);
    }

    // Warnings sorted critical before caution
    const firstCautionIndex = parsed.excludedWarnings.findIndex(
      (w) => w.severity === 'caution'
    );
    const lastCriticalIndex = parsed.excludedWarnings.findLastIndex(
      (w) => w.severity === 'critical'
    );
    if (firstCautionIndex !== -1 && lastCriticalIndex !== -1) {
      expect(lastCriticalIndex).toBeLessThan(firstCautionIndex);
    }
  });

  it('prioritizes car_shampoo ahead of rinseless for gloss-paint and excludes car_shampoo for leather', () => {
    const glossResult = getRecommendations({
      vehicleId: 'hyundai-avante-cn7',
      materialId: 'gloss-paint',
    });
    RecommendationResultSchema.parse(glossResult);

    expect(glossResult.primaryShampoosOrCleaners.length).toBeGreaterThanOrEqual(
      2
    );
    const recommendedShampoos = glossResult.primaryShampoosOrCleaners.filter(
      (i) => i.product.category === 'car_shampoo' && i.suitability === 'recommended'
    );
    const lastRecommendedShampooIdx =
      glossResult.primaryShampoosOrCleaners.findLastIndex(
        (i) =>
          i.product.category === 'car_shampoo' && i.suitability === 'recommended'
      );
    const rinselessIdx = glossResult.primaryShampoosOrCleaners.findIndex(
      (i) => i.product.category === 'rinseless'
    );
    expect(recommendedShampoos.length).toBeGreaterThanOrEqual(1);
    expect(lastRecommendedShampooIdx).toBeGreaterThanOrEqual(0);
    expect(rinselessIdx).toBeGreaterThan(lastRecommendedShampooIdx);

    const leatherResult = getRecommendations({
      vehicleId: 'hyundai-grandeur-gn7',
      materialId: 'leather',
    });
    RecommendationResultSchema.parse(leatherResult);
    expect(leatherResult.primaryShampoosOrCleaners.length).toBeGreaterThanOrEqual(
      1
    );
    expect(
      leatherResult.primaryShampoosOrCleaners.every(
        (item) => item.product.category === 'leather_interior'
      )
    ).toBe(true);
    expect(
      leatherResult.allRecommended.every(
        (item) => item.product.category !== 'car_shampoo'
      )
    ).toBe(true);
    expect(leatherResult.complementaryProducts.length).toBeGreaterThanOrEqual(1);
  });

  it('covers every combination in the 12x8 vehicle-material matrix with >= 1 primary and zero safety leaks', () => {
    for (const vehicle of VEHICLE_MODELS) {
      for (const material of SURFACE_MATERIALS) {
        const res = getRecommendations({
          vehicleId: vehicle.id,
          materialId: material.id,
        });
        RecommendationResultSchema.parse(res);

        expect(
          res.primaryShampoosOrCleaners.length,
          `Expected >= 1 primary product for ${vehicle.id} + ${material.id}`
        ).toBeGreaterThanOrEqual(1);
        expect(
          res.complementaryProducts.length,
          `Expected >= 1 complementary product for ${vehicle.id} + ${material.id}`
        ).toBeGreaterThanOrEqual(1);
        expect(res.allRecommended.length).toBe(
          res.primaryShampoosOrCleaners.length +
            res.complementaryProducts.length
        );

        for (const item of res.allRecommended) {
          const isIncompat = item.product.incompatibleMaterials.some(
            (im) => im.materialId === material.id
          );
          expect(isIncompat).toBe(false);
        }
      }
    }
  }, 30_000);

  it('filters recommendations by optional category while preserving safety warnings', () => {
    const filtered = getRecommendations({
      vehicleId: 'hyundai-ioniq-5',
      materialId: 'gloss-paint',
      category: 'prewash',
    });
    RecommendationResultSchema.parse(filtered);
    expect(filtered.allRecommended.length).toBeGreaterThanOrEqual(1);
    expect(
      filtered.allRecommended.every((i) => i.product.category === 'prewash')
    ).toBe(true);
    expect(filtered.primaryShampoosOrCleaners).toHaveLength(0);
    expect(filtered.excludedWarnings.length).toBeGreaterThanOrEqual(1);
  });

  it('computes segment match boost and deterministic primary classification across materials', () => {
    const sampleProduct = WASH_PRODUCTS[0];
    expect(sampleProduct).toBeDefined();
    if (!sampleProduct) {
      return;
    }

    const evProduct = {
      ...sampleProduct,
      suitableVehicleSegments: ['ev'] as ('ev')[],
    };
    const evScore = computeRecommendationScore({
      materialId: 'gloss-paint',
      product: evProduct,
      suitability: 'recommended',
      vehicleSegment: 'ev',
    });
    const sedanScore = computeRecommendationScore({
      materialId: 'gloss-paint',
      product: evProduct,
      suitability: 'recommended',
      vehicleSegment: 'sedan',
    });
    expect(evScore.segmentMatched).toBe(true);
    expect(sedanScore.segmentMatched).toBe(false);
    expect(evScore.matchScore - sedanScore.matchScore).toBe(15);

    expect(
      isPrimaryProductForMaterial(
        'wheels-tires',
        { ...sampleProduct, category: 'wheel_tire' },
        'safe'
      )
    ).toBe(true);
    expect(
      isPrimaryProductForMaterial(
        'glass',
        { ...sampleProduct, category: 'glass_care' },
        'safe'
      )
    ).toBe(true);
    expect(
      isPrimaryProductForMaterial(
        'alcantara',
        { ...sampleProduct, category: 'leather_interior' },
        'safe'
      )
    ).toBe(false);
  });

  it('throws ServiceValidationError for invalid inputs (including category: "all") and ServiceNotFoundError for unknown entities', () => {
    expect(() =>
      getRecommendations({ vehicleId: '   ', materialId: 'gloss-paint' })
    ).toThrow(ServiceValidationError);

    expect(() =>
      getRecommendations({
        vehicleId: 'hyundai-ioniq-5',
        materialId: 'carbon-fiber',
      })
    ).toThrow(ServiceValidationError);

    expect(() =>
      getRecommendations({
        vehicleId: 'hyundai-ioniq-5',
        materialId: 'gloss-paint',
        category: 'all',
      })
    ).toThrow(ServiceValidationError);

    expect(() =>
      getRecommendations({
        vehicleId: 'unknown-car-999',
        materialId: 'gloss-paint',
      })
    ).toThrow(ServiceNotFoundError);
  });

  it('deep-clones vehicle, material, and products in getRecommendations without cross-call or intra-response mutation leaks', () => {
    const rec1 = getRecommendations({
      vehicleId: 'hyundai-ioniq-5',
      materialId: 'gloss-paint',
    });
    const firstAll = rec1.allRecommended[0];
    expect(firstAll).toBeDefined();
    if (!firstAll) {
      return;
    }

    const origVehicleName = rec1.vehicle.modelNameKo;
    const origAvailLen = rec1.vehicle.availableMaterials.length;
    const origMaterialRule = rec1.material.keyRuleSummary;
    const origProductId = firstAll.product.id;
    const origProductName = firstAll.product.nameKo;
    const origCompatLen = firstAll.product.compatibleMaterials.length;

    rec1.vehicle.modelNameKo = 'MUTATED_REC_VEHICLE';
    rec1.vehicle.availableMaterials.push('alcantara');
    rec1.material.keyRuleSummary = 'MUTATED_REC_MATERIAL';
    firstAll.product.nameKo = 'MUTATED_REC_PRODUCT';
    firstAll.product.compatibleMaterials.push({
      materialId: 'matte-paint',
      suitability: 'safe',
      note: 'mutated',
    });

    // Sibling primaryShampoosOrCleaners entry in same response must remain uncorrupted
    const matchingPrimary = rec1.primaryShampoosOrCleaners.find(
      (item) => item.product.id === origProductId
    );
    if (matchingPrimary) {
      expect(matchingPrimary.product.nameKo).toBe(origProductName);
      expect(matchingPrimary.product.compatibleMaterials).toHaveLength(
        origCompatLen
      );
    }

    // Subsequent calls across all services must remain uncorrupted
    const rec2 = getRecommendations({
      vehicleId: 'hyundai-ioniq-5',
      materialId: 'gloss-paint',
    });
    expect(rec2.vehicle.modelNameKo).toBe(origVehicleName);
    expect(rec2.vehicle.availableMaterials).toHaveLength(origAvailLen);
    expect(rec2.material.keyRuleSummary).toBe(origMaterialRule);

    const rec2Product = rec2.allRecommended.find(
      (item) => item.product.id === origProductId
    )?.product;
    expect(rec2Product?.nameKo).toBe(origProductName);
    expect(rec2Product?.compatibleMaterials).toHaveLength(origCompatLen);

    expect(getProductGuideById(origProductId)?.nameKo).toBe(origProductName);
    expect(getCatalog().vehicles[0]?.modelNameKo).toBe(origVehicleName);
    expect(
      getVehicleRankings({ vehicleId: 'hyundai-ioniq-5' }).vehicle.modelNameKo
    ).toBe(origVehicleName);
  });
});
