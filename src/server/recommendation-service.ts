import { WASH_PRODUCTS } from '@/data';
import {
  RecommendationQuerySchema,
  type CompatibilitySuitability,
  type IncompatibleProductNotice,
  type IncompatibilitySeverity,
  type ProductCategory,
  type RecommendationResult,
  type RecommendedProductItem,
  type SurfaceMaterialId,
  type VehicleSegment,
  type WashProduct,
} from '@/types/wash';
import {
  ServiceNotFoundError,
  ServiceValidationError,
  cloneDomainValue,
  getMaterialById,
  getVehicleById,
} from './catalog-service';

export interface RecommendationInput {
  vehicleId: string;
  materialId: SurfaceMaterialId | string;
  category?: ProductCategory | string;
}

const SEVERITY_PRIORITY: Readonly<Record<IncompatibilitySeverity, number>> = {
  critical: 0,
  caution: 1,
};

export function isPrimaryProductForMaterial(
  materialId: SurfaceMaterialId,
  product: WashProduct,
  suitability: CompatibilitySuitability
): boolean {
  switch (materialId) {
    case 'gloss-paint':
      return product.category === 'car_shampoo' || product.category === 'rinseless';
    case 'matte-paint':
      return product.category === 'car_shampoo';
    case 'ppf':
      return product.category === 'car_shampoo';
    case 'leather':
    case 'alcantara':
    case 'trim-plastic':
      return product.category === 'leather_interior' && suitability === 'recommended';
    case 'wheels-tires':
      return product.category === 'wheel_tire';
    case 'glass':
      return product.category === 'glass_care';
  }
}

export function computeRecommendationScore(params: {
  materialId: SurfaceMaterialId;
  product: WashProduct;
  suitability: CompatibilitySuitability;
  vehicleSegment: VehicleSegment;
}): {
  isPrimaryForMaterial: boolean;
  segmentMatched: boolean;
  matchScore: number;
} {
  const { materialId, product, suitability, vehicleSegment } = params;
  const isPrimaryForMaterial = isPrimaryProductForMaterial(
    materialId,
    product,
    suitability
  );
  const segmentMatched = product.suitableVehicleSegments.includes(vehicleSegment);

  let matchScore = 0;

  if (isPrimaryForMaterial) {
    matchScore += 50;
    if (product.category === 'car_shampoo') {
      matchScore += 10;
    }
    if (materialId === 'trim-plastic' && product.usageSummary.sequenceOrder <= 6) {
      matchScore += 5;
    }
  }

  matchScore += suitability === 'recommended' ? 30 : 15;
  matchScore += segmentMatched ? 15 : 0;
  matchScore += Math.max(0, 8 - product.usageSummary.sequenceOrder);

  return {
    isPrimaryForMaterial,
    segmentMatched,
    matchScore,
  };
}

export function getRecommendations(
  input: RecommendationInput
): RecommendationResult {
  const parsed = RecommendationQuerySchema.safeParse(input);
  if (!parsed.success) {
    throw new ServiceValidationError(parsed.error);
  }

  const { vehicleId, materialId, category } = parsed.data;

  const vehicle = getVehicleById(vehicleId);
  if (!vehicle) {
    throw new ServiceNotFoundError(
      'VEHICLE_NOT_FOUND',
      `차량을 찾을 수 없습니다: ${vehicleId}`,
      { vehicleId }
    );
  }

  const material = getMaterialById(materialId);
  if (!material) {
    throw new ServiceNotFoundError(
      'MATERIAL_NOT_FOUND',
      `재질을 찾을 수 없습니다: ${materialId}`,
      { materialId }
    );
  }

  const excludedWarnings: IncompatibleProductNotice[] = [];
  const allRecommended: RecommendedProductItem[] = [];

  for (const product of WASH_PRODUCTS) {
    // Hard safety exclusion: incompatible products MUST NEVER enter recommendations.
    const incompatEntry = product.incompatibleMaterials.find(
      (entry) => entry.materialId === material.id
    );
    if (incompatEntry) {
      excludedWarnings.push({
        productId: product.id,
        productName: product.name,
        productNameKo: product.nameKo,
        brand: product.brand,
        category: product.category,
        severity: incompatEntry.severity,
        reason: incompatEntry.reason,
      });
      continue;
    }

    const compatEntry = product.compatibleMaterials.find(
      (entry) => entry.materialId === material.id
    );
    if (!compatEntry) {
      continue;
    }

    if (category !== undefined && product.category !== category) {
      continue;
    }

    const { isPrimaryForMaterial, segmentMatched, matchScore } =
      computeRecommendationScore({
        materialId: material.id,
        product,
        suitability: compatEntry.suitability,
        vehicleSegment: vehicle.segment,
      });

    allRecommended.push({
      product: cloneDomainValue(product),
      suitability: compatEntry.suitability,
      compatibilityNote: compatEntry.note,
      isPrimaryForMaterial,
      segmentMatched,
      matchScore,
    });
  }

  excludedWarnings.sort((a, b) => {
    const severityDiff =
      SEVERITY_PRIORITY[a.severity] - SEVERITY_PRIORITY[b.severity];
    if (severityDiff !== 0) {
      return severityDiff;
    }
    return a.productId.localeCompare(b.productId);
  });

  allRecommended.sort((a, b) => {
    if (b.matchScore !== a.matchScore) {
      return b.matchScore - a.matchScore;
    }
    const primaryDiff =
      Number(b.isPrimaryForMaterial) - Number(a.isPrimaryForMaterial);
    if (primaryDiff !== 0) {
      return primaryDiff;
    }
    const suitabilityDiff =
      (b.suitability === 'recommended' ? 1 : 0) -
      (a.suitability === 'recommended' ? 1 : 0);
    if (suitabilityDiff !== 0) {
      return suitabilityDiff;
    }
    const segmentDiff = Number(b.segmentMatched) - Number(a.segmentMatched);
    if (segmentDiff !== 0) {
      return segmentDiff;
    }
    const sequenceDiff =
      a.product.usageSummary.sequenceOrder - b.product.usageSummary.sequenceOrder;
    if (sequenceDiff !== 0) {
      return sequenceDiff;
    }
    return a.product.id.localeCompare(b.product.id);
  });

  const primaryShampoosOrCleaners = cloneDomainValue(
    allRecommended.filter((item) => item.isPrimaryForMaterial)
  );
  const complementaryProducts = cloneDomainValue(
    allRecommended.filter((item) => !item.isPrimaryForMaterial)
  );

  return {
    vehicle,
    material,
    primaryShampoosOrCleaners,
    complementaryProducts,
    allRecommended,
    excludedWarnings,
  };
}
