import { z } from 'zod';

// 1. Core Enums & Constants
export const CORE_MATERIAL_IDS = [
  'gloss-paint',
  'matte-paint',
  'ppf',
  'leather',
] as const;

export const SURFACE_MATERIAL_IDS = [
  ...CORE_MATERIAL_IDS,
  'alcantara',
  'trim-plastic',
  'wheels-tires',
  'glass',
] as const;

export const SurfaceMaterialIdSchema = z.enum(SURFACE_MATERIAL_IDS);
export type SurfaceMaterialId = z.infer<typeof SurfaceMaterialIdSchema>;

export const PRODUCT_CATEGORIES = [
  'car_shampoo',
  'prewash',
  'rinseless',
  'decontamination',
  'sealant_qd',
  'leather_interior',
  'wheel_tire',
  'glass_care',
] as const;

export const ProductCategorySchema = z.enum(PRODUCT_CATEGORIES);
export type ProductCategory = z.infer<typeof ProductCategorySchema>;

export const VEHICLE_SEGMENTS = ['sedan', 'suv', 'ev', 'rv', 'luxury'] as const;
export const VehicleSegmentSchema = z.enum(VEHICLE_SEGMENTS);
export type VehicleSegment = z.infer<typeof VehicleSegmentSchema>;

export const SourceTypeSchema = z.enum([
  'manufacturer_spec',
  'community_forum',
  'detailing_guide',
  'review_aggregation',
]);
export type SourceType = z.infer<typeof SourceTypeSchema>;

export const CompatibilitySuitabilitySchema = z.enum(['recommended', 'safe']);
export type CompatibilitySuitability = z.infer<typeof CompatibilitySuitabilitySchema>;

export const IncompatibilitySeveritySchema = z.enum(['critical', 'caution']);
export type IncompatibilitySeverity = z.infer<typeof IncompatibilitySeveritySchema>;

export const DilutionTypeSchema = z.enum(['ratio', 'pir_percent', 'rtu']);
export type DilutionType = z.infer<typeof DilutionTypeSchema>;

export const GuideDifficultySchema = z.enum(['초급', '중급', '상급']);
export type GuideDifficulty = z.infer<typeof GuideDifficultySchema>;

export const PAINT_TONE_FITS = ['all', 'dark', 'light', 'matte', 'coated'] as const;
export const PaintToneFitSchema = z.enum(PAINT_TONE_FITS);
export type PaintToneFit = z.infer<typeof PaintToneFitSchema>;

export const CAR_PART_IDS = [
  'hood',
  'wheel',
  'tire',
  'door',
  'glass',
  'bumper',
  'roof',
] as const;
export const CarPartIdSchema = z.enum(CAR_PART_IDS);
export type CarPartId = z.infer<typeof CarPartIdSchema>;

export const PartDirtLevelsSchema = z.object({
  hood: z.number().min(0).max(100),
  wheel: z.number().min(0).max(100),
  tire: z.number().min(0).max(100),
  door: z.number().min(0).max(100),
  glass: z.number().min(0).max(100),
  bumper: z.number().min(0).max(100),
  roof: z.number().min(0).max(100),
});
export type PartDirtLevels = z.infer<typeof PartDirtLevelsSchema>;

/** 직접 올린 차 사진 한 장을 분석한 결과 */
export const AnglePhotoScanSchema = z.object({
  partDirt: PartDirtLevelsSchema,
  /** 사진과 같은 비율이고 차가 있는 곳만 불투명한 PNG */
  mask: z.string().startsWith('data:image/png'),
});
export type AnglePhotoScan = z.infer<typeof AnglePhotoScanSchema>;

function isValidCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }
  const [, yearStr, monthStr, dayStr] = match;
  if (yearStr === undefined || monthStr === undefined || dayStr === undefined) {
    return false;
  }
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

// 2. Domain Entity Schemas
export const ResearchSourceSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  sourceType: SourceTypeSchema,
  publisher: z.string().trim().min(1),
  url: z
    .string()
    .trim()
    .url()
    .regex(/^https?:\/\//i, 'URL must use http or https protocol'),
  verifiedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'verifiedAt must follow YYYY-MM-DD format')
    .refine(isValidCalendarDate, 'verifiedAt must be a valid calendar date'),
  excerpt: z.string().trim().min(1),
});
export type ResearchSource = z.infer<typeof ResearchSourceSchema>;

export const SurfaceMaterialSchema = z
  .object({
    id: SurfaceMaterialIdSchema,
    nameKo: z.string().trim().min(1),
    nameEn: z.string().trim().min(1),
    isCoreMaterial: z.boolean(),
    description: z.string().trim().min(1),
    keyRuleSummary: z.string().trim().min(1),
    recommendedPhRange: z.string().trim().min(1),
    avoidIngredients: z.array(z.string().trim().min(1)).min(1),
    criticalWarnings: z.array(z.string().trim().min(1)).min(1),
    sources: z.array(ResearchSourceSchema).min(1),
  })
  .superRefine((val, ctx) => {
    const expectedIsCore = (CORE_MATERIAL_IDS as readonly string[]).includes(val.id);
    if (val.isCoreMaterial !== expectedIsCore) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['isCoreMaterial'],
        message: `isCoreMaterial must be ${String(expectedIsCore)} for material "${val.id}"`,
      });
    }
  });
export type SurfaceMaterial = z.infer<typeof SurfaceMaterialSchema>;

export const VehicleSurfaceProfileSchema = z.object({
  paintSummary: z.string().trim().min(1),
  trimSummary: z.string().trim().min(1),
  interiorSummary: z.string().trim().min(1),
  wheelSummary: z.string().trim().min(1),
});
export type VehicleSurfaceProfile = z.infer<typeof VehicleSurfaceProfileSchema>;

export const VehicleModelSchema = z
  .object({
    id: z.string().trim().min(1),
    brand: z.string().trim().min(1),
    modelNameKo: z.string().trim().min(1),
    modelNameEn: z.string().trim().min(1),
    generationOrCode: z.string().trim().min(1),
    segment: VehicleSegmentSchema,
    availableMaterials: z.array(SurfaceMaterialIdSchema).min(1),
    recommendedDefaultMaterial: SurfaceMaterialIdSchema,
    surfaceProfile: VehicleSurfaceProfileSchema,
    vehicleCareNotes: z.array(z.string().trim().min(1)).min(1),
    sources: z.array(ResearchSourceSchema).min(1),
  })
  .superRefine((val, ctx) => {
    const uniqueCount = new Set(val.availableMaterials).size;
    if (uniqueCount !== val.availableMaterials.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['availableMaterials'],
        message: 'availableMaterials must not contain duplicate material IDs',
      });
    }
    if (!val.availableMaterials.includes(val.recommendedDefaultMaterial)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['recommendedDefaultMaterial'],
        message: 'recommendedDefaultMaterial must be included in availableMaterials',
      });
    }
  });
export type VehicleModel = z.infer<typeof VehicleModelSchema>;

export const DilutionRatioSchema = z
  .object({
    method: z.string().trim().min(1),
    ratioText: z.string().trim().min(1),
    type: DilutionTypeSchema,
    ratioDenominator: z.number().finite().positive().optional(),
    pirMinPercent: z.number().finite().gt(0).lte(100).optional(),
    pirMaxPercent: z.number().finite().gt(0).lte(100).optional(),
    defaultWaterMl: z.number().finite().positive().optional(),
    defaultProductMl: z.number().finite().nonnegative().optional(),
    note: z.string().trim().min(1),
  })
  .superRefine((val, ctx) => {
    if (val.type === 'ratio' && val.ratioDenominator === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ratioDenominator'],
        message: 'ratioDenominator is required when type is "ratio"',
      });
    }
    if (val.type === 'pir_percent') {
      if (val.pirMinPercent === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['pirMinPercent'],
          message: 'pirMinPercent is required when type is "pir_percent"',
        });
      }
      if (
        val.pirMinPercent !== undefined &&
        val.pirMaxPercent !== undefined &&
        val.pirMaxPercent < val.pirMinPercent
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['pirMaxPercent'],
          message: 'pirMaxPercent must be greater than or equal to pirMinPercent',
        });
      }
    }
  });
export type DilutionRatio = z.infer<typeof DilutionRatioSchema>;

export const ToolComboSchema = z.object({
  name: z.string().trim().min(1),
  role: z.string().trim().min(1),
  reasonForMaterial: z.string().trim().min(1),
});
export type ToolCombo = z.infer<typeof ToolComboSchema>;

export const GuideStepSchema = z.object({
  stepNumber: z.number().int().min(1),
  title: z.string().trim().min(1),
  instruction: z.string().trim().min(1),
  tip: z.string().trim().min(1).optional(),
  caution: z.string().trim().min(1).optional(),
});
export type GuideStep = z.infer<typeof GuideStepSchema>;

export const CompatibleMaterialEntrySchema = z.object({
  materialId: SurfaceMaterialIdSchema,
  suitability: CompatibilitySuitabilitySchema,
  note: z.string().trim().min(1),
});
export type CompatibleMaterialEntry = z.infer<typeof CompatibleMaterialEntrySchema>;

export const IncompatibleMaterialEntrySchema = z.object({
  materialId: SurfaceMaterialIdSchema,
  severity: IncompatibilitySeveritySchema,
  reason: z.string().trim().min(1),
});
export type IncompatibleMaterialEntry = z.infer<typeof IncompatibleMaterialEntrySchema>;

export const UsageSummarySchema = z.object({
  washStage: z.string().trim().min(1),
  sequenceOrder: z.number().int().min(1),
  quickSteps: z.array(z.string().trim().min(1)).min(1),
  precautions: z.array(z.string().trim().min(1)).min(1),
});
export type UsageSummary = z.infer<typeof UsageSummarySchema>;

export const UsageDetailSchema = z.object({
  dilutionRatios: z.array(DilutionRatioSchema).min(1),
  toolCombinations: z.array(ToolComboSchema).min(1),
  stepByStepGuide: z.array(GuideStepSchema).min(1),
  estimatedMinutes: z.number().int().min(1),
  difficulty: GuideDifficultySchema,
});
export type UsageDetail = z.infer<typeof UsageDetailSchema>;

export const WashProductSchema = z
  .object({
    id: z.string().trim().min(1),
    name: z.string().trim().min(1),
    nameKo: z.string().trim().min(1),
    brand: z.string().trim().min(1),
    category: ProductCategorySchema,
    categoryLabelKo: z.string().trim().min(1),
    phLevel: z.string().trim().min(1),
    keyFeatures: z.array(z.string().trim().min(1)).min(1),
    priceRangeKrw: z.string().trim().min(1),
    imageUrl: z.string().trim().min(1).optional(),
    paintToneFit: z.array(PaintToneFitSchema).optional(),
    paintMatchReason: z.string().trim().min(1).optional(),
    compatibleMaterials: z.array(CompatibleMaterialEntrySchema).min(1),
    incompatibleMaterials: z.array(IncompatibleMaterialEntrySchema),
    suitableVehicleSegments: z.array(VehicleSegmentSchema).min(1),
    usageSummary: UsageSummarySchema,
    usageDetail: UsageDetailSchema,
    sources: z.array(ResearchSourceSchema).min(1),
  })
  .superRefine((val, ctx) => {
    const compatIds = new Set<SurfaceMaterialId>();
    for (const entry of val.compatibleMaterials) {
      if (compatIds.has(entry.materialId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['compatibleMaterials'],
          message: `Duplicate materialId "${entry.materialId}" in compatibleMaterials`,
        });
      }
      compatIds.add(entry.materialId);
    }

    const incompatIds = new Set<SurfaceMaterialId>();
    for (const entry of val.incompatibleMaterials) {
      if (incompatIds.has(entry.materialId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['incompatibleMaterials'],
          message: `Duplicate materialId "${entry.materialId}" in incompatibleMaterials`,
        });
      }
      if (compatIds.has(entry.materialId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['incompatibleMaterials'],
          message: `materialId "${entry.materialId}" cannot appear in both compatibleMaterials and incompatibleMaterials`,
        });
      }
      incompatIds.add(entry.materialId);
    }

    if (new Set(val.suitableVehicleSegments).size !== val.suitableVehicleSegments.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['suitableVehicleSegments'],
        message: 'suitableVehicleSegments must not contain duplicate segments',
      });
    }
  });
export type WashProduct = z.infer<typeof WashProductSchema>;

export const VehiclePopularityEntrySchema = z.object({
  vehicleId: z.string().trim().min(1),
  productId: z.string().trim().min(1),
  rank: z.number().int().min(1),
  usageSharePercent: z.number().min(0).max(100),
  mentionCount: z.number().int().min(1),
  avgRating: z.number().min(0).max(5),
  ownerConsensus: z.string().trim().min(1),
  highlightMaterial: SurfaceMaterialIdSchema,
  sources: z.array(ResearchSourceSchema).min(1),
});
export type VehiclePopularityEntry = z.infer<typeof VehiclePopularityEntrySchema>;

// 3. Service & API Query / Response Schemas
export const HealthResponseSchema = z.object({
  ok: z.literal(true),
  service: z.literal('car_wash_guide'),
  timestamp: z.string().datetime(),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const CatalogResponseSchema = z.object({
  vehicles: z.array(VehicleModelSchema),
  materials: z.array(SurfaceMaterialSchema),
});
export type CatalogResponse = z.infer<typeof CatalogResponseSchema>;

export const RecommendationQuerySchema = z.object({
  vehicleId: z.string().trim().min(1),
  materialId: SurfaceMaterialIdSchema,
  category: ProductCategorySchema.optional(),
});
export type RecommendationQuery = z.infer<typeof RecommendationQuerySchema>;

export const RecommendedProductItemSchema = z.object({
  product: WashProductSchema,
  suitability: CompatibilitySuitabilitySchema,
  compatibilityNote: z.string().trim().min(1),
  isPrimaryForMaterial: z.boolean(),
  segmentMatched: z.boolean(),
  matchScore: z.number().finite(),
});
export type RecommendedProductItem = z.infer<typeof RecommendedProductItemSchema>;

export const IncompatibleProductNoticeSchema = z.object({
  productId: z.string().trim().min(1),
  productName: z.string().trim().min(1),
  productNameKo: z.string().trim().min(1),
  brand: z.string().trim().min(1),
  category: ProductCategorySchema,
  severity: IncompatibilitySeveritySchema,
  reason: z.string().trim().min(1),
});
export type IncompatibleProductNotice = z.infer<typeof IncompatibleProductNoticeSchema>;

export const RecommendationResultSchema = z.object({
  vehicle: VehicleModelSchema,
  material: SurfaceMaterialSchema,
  primaryShampoosOrCleaners: z.array(RecommendedProductItemSchema),
  complementaryProducts: z.array(RecommendedProductItemSchema),
  allRecommended: z.array(RecommendedProductItemSchema),
  excludedWarnings: z.array(IncompatibleProductNoticeSchema),
});
export type RecommendationResult = z.infer<typeof RecommendationResultSchema>;

export const ProductDetailResponseSchema = z.object({
  product: WashProductSchema,
});
export type ProductDetailResponse = z.infer<typeof ProductDetailResponseSchema>;

export const RankingQuerySchema = z.object({
  vehicleId: z.string().trim().min(1),
  category: ProductCategorySchema.optional(),
});
export type RankingQuery = z.infer<typeof RankingQuerySchema>;

export const RankedProductItemSchema = z.object({
  displayRank: z.number().int().min(1),
  originalRank: z.number().int().min(1),
  usageSharePercent: z.number().min(0).max(100),
  mentionCount: z.number().int().min(1),
  avgRating: z.number().min(0).max(5),
  ownerConsensus: z.string().trim().min(1),
  highlightMaterial: SurfaceMaterialIdSchema,
  sources: z.array(ResearchSourceSchema).min(1),
  product: WashProductSchema,
});
export type RankedProductItem = z.infer<typeof RankedProductItemSchema>;

export const VehicleRankingResultSchema = z.object({
  vehicle: VehicleModelSchema,
  categoryFilter: z.union([ProductCategorySchema, z.literal('all')]),
  totalMatched: z.number().int().min(0),
  entries: z.array(RankedProductItemSchema),
});
export type VehicleRankingResult = z.infer<typeof VehicleRankingResultSchema>;

export const ApiErrorDetailSchema = z.object({
  code: z.string().trim().min(1),
  message: z.string().trim().min(1),
  details: z.unknown().optional(),
});
export type ApiErrorDetail = z.infer<typeof ApiErrorDetailSchema>;

export const ApiErrorSchema = z.object({
  ok: z.literal(false),
  error: ApiErrorDetailSchema,
});
export type ApiErrorResponse = z.infer<typeof ApiErrorSchema>;

export const ApiSuccessSchema = z.object({
  ok: z.literal(true),
  data: z.unknown(),
});
export interface ApiSuccessResponse<T = unknown> {
  ok: true;
  data: T;
}

export function createApiSuccessSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    ok: z.literal(true),
    data: dataSchema,
  });
}

// 4. Location-Based Car Wash Finder Schemas
export const CAR_WASH_TYPES = ['hand', 'automatic', 'self'] as const;
export const CarWashTypeSchema = z.enum(CAR_WASH_TYPES);
export type CarWashType = z.infer<typeof CarWashTypeSchema>;

export const CAR_WASH_SORT_OPTIONS = ['distance', 'rating'] as const;
export const CarWashSortSchema = z.enum(CAR_WASH_SORT_OPTIONS);
export type CarWashSort = z.infer<typeof CarWashSortSchema>;

export const CarWashPlaceSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1),
  washTypes: z.array(CarWashTypeSchema).min(1),
  rating: z.number().min(0).max(5).nullable(),
  reviewCount: z.number().int().min(0),
  address: z.string().trim().min(1),
  region: z.string().trim().min(1),
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
  distanceKm: z.number().finite().min(0),
  hours: z.string().trim().min(1),
  priceSummary: z.string().trim().min(1),
  features: z.array(z.string().trim().min(1)),
  matteSafe: z.boolean(),
  ppfSafe: z.boolean(),
  dataSource: z.enum(['curated', 'osm_live', 'kakao_live']),
  naverMapUrl: z.string().url(),
  kakaoMapUrl: z.string().url(),
});
export type CarWashPlace = z.infer<typeof CarWashPlaceSchema>;

export const CarWashSearchQuerySchema = z.object({
  lat: z.coerce.number().finite().min(-90).max(90),
  lng: z.coerce.number().finite().min(-180).max(180),
  washType: z.union([CarWashTypeSchema, z.literal('all')]).default('all'),
  sortBy: CarWashSortSchema.default('distance'),
  radiusKm: z.coerce.number().finite().min(1).max(100).default(15),
  liveOsm: z.enum(['0', '1']).default('1'),
  areaQuery: z.string().trim().max(80).optional(),
});
export type CarWashSearchQuery = z.infer<typeof CarWashSearchQuerySchema>;

export const CarWashSearchResultSchema = z.object({
  center: z.object({
    lat: z.number().finite(),
    lng: z.number().finite(),
  }),
  resolvedLocationLabel: z.string().optional(),
  washTypeFilter: z.union([CarWashTypeSchema, z.literal('all')]),
  sortBy: CarWashSortSchema,
  radiusKm: z.number().finite(),
  liveOsmUsed: z.boolean(),
  totalCount: z.number().int().min(0),
  places: z.array(CarWashPlaceSchema),
});
export type CarWashSearchResult = z.infer<typeof CarWashSearchResultSchema>;

// 5. My Car 360° Garage & Dirt Analysis Schemas
export const CAR_ANGLE_IDS = ['front', 'right', 'rear', 'left'] as const;
export const CarAngleIdSchema = z.enum(CAR_ANGLE_IDS);
export type CarAngleId = z.infer<typeof CarAngleIdSchema>;

export const DirtAnalysisResultSchema = z.object({
  overallDirtScore: z.number().int().min(0).max(100),
  cleanlinessScore: z.number().int().min(0).max(100),
  statusLabel: z.string().trim().min(1),
  dustLevel: z.number().int().min(0).max(100),
  mudLevel: z.number().int().min(0).max(100),
  waterSpotLevel: z.number().int().min(0).max(100),
  bugLevel: z.number().int().min(0).max(100),
  wheelDustLevel: z.number().int().min(0).max(100),
  summary: z.string().trim().min(1),
  recommendedAction: z.string().trim().min(1),
  recommendedMaterialHint: SurfaceMaterialIdSchema,
  recommendedCategoryHint: ProductCategorySchema.optional(),
  partDirt: PartDirtLevelsSchema.optional(),
  analyzedAt: z.string().trim().min(1),
});
export type DirtAnalysisResult = z.infer<typeof DirtAnalysisResultSchema>;

/** 목록에 없어 사용자가 직접 등록한 차 */
export const CustomVehicleSchema = z.object({
  id: z.string().startsWith('my-car-'),
  brand: z.string().trim().min(1).max(20),
  modelNameKo: z.string().trim().min(1).max(24),
  segment: VehicleSegmentSchema,
  /** 세차용품 추천·인기 순위를 대신 조회할 같은 차급의 등록 차종 */
  referenceVehicleId: z.string().trim().min(1),
});
export type CustomVehicle = z.infer<typeof CustomVehicleSchema>;

const VideoPositionSchema = z.number().min(0).lt(1);

/** 사용자가 올린 영상으로 만든 360° 차량. 브라우저 IndexedDB에만 저장한다 */
export const UserTurntableRecordSchema = z
  .object({
    vehicleId: z.string().trim().min(1),
    createdAt: z.string().datetime(),
    /** 한 바퀴를 0..1로 봤을 때 차의 정면이 보이는 위치 */
    frontPosition: VideoPositionSchema,
    /** 1: 정면 → 우측 → 후면 순으로 촬영, -1: 정면 → 좌측 → 후면 순으로 촬영 */
    spinDirection: z.union([z.literal(1), z.literal(-1)]),
    paintHex: z.string().regex(/^#[0-9a-f]{6}$/),
    frames: z
      .array(
        z.object({
          position: VideoPositionSchema,
          image: z.instanceof(Blob),
        }),
      )
      .min(12)
      .max(48),
    /** 영상에 이미 찍혀 있는 오염. 화면에서 그 위에 또 그리지 않기 위해 쓴다 */
    partDirt: PartDirtLevelsSchema.optional(),
    customVehicle: CustomVehicleSchema.optional(),
  })
  .refine(
    (record) =>
      !record.customVehicle || record.customVehicle.id === record.vehicleId,
    { message: 'customVehicle.id must match vehicleId', path: ['customVehicle'] },
  );
export type UserTurntableRecord = z.infer<typeof UserTurntableRecordSchema>;

/** 360° 사진에서 복원한 차량 메시(`public/models/photo3d`)를 촬영한 카메라 값 */
export const PhotoMeshCameraSchema = z.object({
  distance: z.number().positive(),
  pitch: z.number(),
  yawOffset: z.number(),
  /** 턴테이블 축의 화면 위치 (이미지 폭·높이 기준 0..1) */
  centerX: z.number().min(0).max(1),
  centerY: z.number().min(0).max(1),
  /** 축 깊이에서 1m가 차지하는 폭 (이미지 폭 기준) */
  pixelsPerMeter: z.number().positive(),
  aspect: z.number().positive(),
  /** 메시 좌표계(m)에서 앞·뒤 휠 중심과 타이어 반지름 */
  wheels: z.object({
    frontZ: z.number(),
    rearZ: z.number(),
    radius: z.number().positive(),
  }),
});
export type PhotoMeshCamera = z.infer<typeof PhotoMeshCameraSchema>;

const HexColorSchema = z.string().regex(/^#[0-9a-f]{6}$/);

/** 차량 사진 한 장에 보이는 휠의 금속 부분(림) 타원. 길이는 모두 사진 폭 기준 0..1 */
export const PhotoWheelSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  /** 타원의 긴 반지름 */
  radius: z.number().positive().max(0.2),
  /** 짧은 반지름 / 긴 반지름. 1이면 정측면 */
  ratio: z.number().min(0.1).max(1),
  /** 긴 축이 수직에서 기운 각도 (rad, 화면 시계 방향 +) */
  tilt: z.number().min(-0.8).max(0.8),
  /** 휠 바깥면이 향하는 화면 쪽: 1 = 오른쪽, -1 = 왼쪽 */
  facing: z.union([z.literal(1), z.literal(-1)]),
});
export type PhotoWheel = z.infer<typeof PhotoWheelSchema>;

const PhotoPointSchema = z.tuple([z.number().nonnegative(), z.number().nonnegative()]);

/** 차량 사진에 보이는 번호판의 네 모서리 [x, y] (사진 픽셀). 정면에서 볼 때 왼쪽 위부터 시계 방향 */
export const PhotoPlateSchema = z.tuple([
  PhotoPointSchema,
  PhotoPointSchema,
  PhotoPointSchema,
  PhotoPointSchema,
]);
export type PhotoPlate = z.infer<typeof PhotoPlateSchema>;

/** "나만의 자동차": 3D 모델 위에 고른 튜닝 부품. 이 브라우저에만 저장한다 */
export const TunedCarSchema = z.object({
  /** 실차 사진으로 꾸미는 차종. null이면 baseId의 3D 차체를 쓴다 */
  vehicleId: z.string().min(1).max(80).nullable().default(null),
  baseId: z.enum(['suv', 'large-suv', 'wagon', 'sports']),
  name: z.string().trim().min(1).max(20),
  paintHex: HexColorSchema,
  finish: z.enum(['gloss', 'metallic', 'matte']),
  roof: z.enum(['body', 'black', 'white']),
  decal: z.enum(['none', 'twin', 'side']),
  wheelDesign: z.enum(['stock', 'five', 'multi', 'mesh', 'turbine', 'disc']),
  wheelHex: HexColorSchema,
  caliperHex: HexColorSchema,
  tint: z.enum(['clear', 'light', 'medium', 'dark']),
  rideHeight: z.enum(['low', 'sport', 'stock', 'lift']),
  spoiler: z.enum(['none', 'lip', 'wing']),
  glowHex: HexColorSchema.nullable(),
  lights: z.enum(['off', 'on']),
});
export type TunedCar = z.infer<typeof TunedCarSchema>;

export const TunedCarStateSchema = z.object({
  car: TunedCarSchema,
  /** 상단바·잠금화면 위젯에 보여 줄 차: 선택한 내 차 또는 나만의 자동차 */
  widgetSubject: z.enum(['vehicle', 'tuned']),
  /** 완성된 차의 그림 (PNG data URL). 아직 그려지지 않았으면 null */
  snapshot: z.string().startsWith('data:image/png').max(400_000).nullable(),
  /** 차를 마지막으로 바꾼 시각(ms). 상단바와 웹 중 최신 차를 고르는 데 쓴다 */
  updatedAt: z.number().int().nonnegative().default(0),
});
export type TunedCarState = z.infer<typeof TunedCarStateSchema>;

/** 맥 상단바 앱(`macos/`)에 보내는 내용 */
export const CarBarUpdateSchema = z.object({
  modelNameKo: z.string().min(1).max(80),
  statusText: z.string().max(80),
  snapshotDataUrl: z.string().startsWith('data:image/png').max(400_000).optional(),
  /** 나만의 자동차 저장 데이터(TunedCarState JSON). 상단바 안의 꾸미기 화면이 이어받는다 */
  tunedCarState: z.string(),
  dirtScore: z.number().int().min(0).max(100).optional(),
  /** 다음 세차일(현지 날짜). 기록이 없으면 null, 보내지 않으면 앱이 가진 값을 유지한다 */
  nextWashDate: z.string().date().nullable().optional(),
});
export type CarBarUpdate = z.infer<typeof CarBarUpdateSchema>;
