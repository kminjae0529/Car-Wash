import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { GET as getHealth } from '@/app/api/health/route';
import {
  apiBadRequest,
  apiError,
  apiNotFound,
  apiSuccess,
  apiZodError,
} from '@/lib/api-response';
import { cn } from '@/lib/cn';
import { emptyToUndefined, getEnv, parseEnv } from '@/lib/env';
import {
  ApiErrorSchema,
  ApiSuccessSchema,
  CORE_MATERIAL_IDS,
  CatalogResponseSchema,
  DilutionRatioSchema,
  GuideDifficultySchema,
  GuideStepSchema,
  HealthResponseSchema,
  IncompatibleProductNoticeSchema,
  PRODUCT_CATEGORIES,
  ProductCategorySchema,
  ProductDetailResponseSchema,
  RankedProductItemSchema,
  RankingQuerySchema,
  RecommendationQuerySchema,
  RecommendationResultSchema,
  RecommendedProductItemSchema,
  ResearchSourceSchema,
  SURFACE_MATERIAL_IDS,
  SurfaceMaterialIdSchema,
  SurfaceMaterialSchema,
  ToolComboSchema,
  VEHICLE_SEGMENTS,
  VehicleModelSchema,
  VehiclePopularityEntrySchema,
  VehicleRankingResultSchema,
  VehicleSegmentSchema,
  WashProductSchema,
  createApiSuccessSchema,
} from '@/types/wash';

const sampleSource = {
  id: 'src-carpro-reset-1',
  title: 'CarPro Reset Intensive Car Shampoo Official Guide',
  sourceType: 'manufacturer_spec' as const,
  publisher: 'CarPro Official',
  url: 'https://www.carpro-us.com/wash/carpro-reset-intensive-car-shampoo/',
  verifiedAt: '2026-11-30',
  excerpt: 'Pure pH-neutral maintenance shampoo with 1:500 dilution ratio.',
};

const sampleMaterial = {
  id: 'gloss-paint' as const,
  nameKo: '유광 도장 (클리어코트)',
  nameEn: 'Gloss Paint (Clear Coat)',
  isCoreMaterial: true,
  description: '투명 클리어코트 마감의 일반적인 유광 외장 도장면',
  keyRuleSummary: 'pH 중성 카샴푸와 투버킷 세차법으로 스월 마크 최소화',
  recommendedPhRange: 'pH 6.5 ~ 8.0 (중성 권장)',
  avoidIngredients: ['강산성 세정제', '연마 입자 포함 컴파운드(일상 세차 시)'],
  criticalWarnings: ['직사광선 아래 뜨거운 도장면에 케미컬 건조 금지'],
  sources: [sampleSource],
};

const sampleVehicle = {
  id: 'hyundai-ioniq-5',
  brand: '현대자동차',
  modelNameKo: '아이오닉 5',
  modelNameEn: 'Hyundai IONIQ 5',
  generationOrCode: 'NE1',
  segment: 'ev' as const,
  availableMaterials: ['gloss-paint', 'matte-paint', 'ppf', 'leather', 'trim-plastic', 'glass'] as const,
  recommendedDefaultMaterial: 'gloss-paint' as const,
  surfaceProfile: {
    paintSummary: '유광 및 슈팅스타 그레이 매트(무광) 순정 옵션 공존',
    trimSummary: '블랙 하이그로시 B필러 및 무광 플라스틱 클래딩 적용',
    interiorSummary: '친환경 나파가죽/에코 가죽 및 직물·도어트림 조합',
    wheelSummary: '에어로 다이나믹 다이아몬드 컷 20인치 휠',
  },
  vehicleCareNotes: ['무광 컬러 선택 차량은 반드시 무광 전용 케미컬만 사용해야 함'],
  sources: [sampleSource],
};

const sampleProduct = {
  id: 'carpro-reset',
  name: 'CarPro Reset',
  nameKo: '카프로 리셋 카샴푸',
  brand: 'CarPro',
  category: 'car_shampoo' as const,
  categoryLabelKo: '카샴푸 (본세차)',
  phLevel: 'pH 7 (중성)',
  keyFeatures: ['무잔여물 순수 중성 세정', '1:500 고농축 희석비'],
  priceRangeKrw: '25,000원 ~ 35,000원 (500ml)',
  compatibleMaterials: [
    {
      materialId: 'gloss-paint' as const,
      suitability: 'recommended' as const,
      note: '유광 클리어코트 및 유리막 코팅 차량의 유지관리 표준 샴푸',
    },
    {
      materialId: 'ppf' as const,
      suitability: 'safe' as const,
      note: '왁스·광택 증진제 미함유로 PPF 필름에 잔여물 없이 안전',
    },
  ],
  incompatibleMaterials: [
    {
      materialId: 'leather' as const,
      severity: 'critical' as const,
      reason: '실내 가죽 시트용 제품이 아닌 외장 도장 전용 카샴푸',
    },
  ],
  suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'] as const,
  usageSummary: {
    washStage: '본세차 (Contact Wash)',
    sequenceOrder: 3,
    quickSteps: ['프리워시 후 1:500 희석액 준비', '미트로 상단부터 하단 순 세척', '고압수로 즉시 헹굼'],
    precautions: ['도장면 위에서 거품이 마르지 않게 주의'],
  },
  usageDetail: {
    dilutionRatios: [
      {
        method: '버킷 본세차 (2-Bucket)',
        ratioText: '1:500 (물 10L당 20ml)',
        type: 'ratio' as const,
        ratioDenominator: 500,
        defaultWaterMl: 10000,
        defaultProductMl: 20,
        note: '고농축이므로 과다 희석하지 않아도 윤활력이 충분함',
      },
      {
        method: '폼랜스 (참고)',
        ratioText: '1:10 ~ 1:20',
        type: 'ratio' as const,
        ratioDenominator: 15,
        defaultWaterMl: 900,
        defaultProductMl: 60,
        note: '거품량 선호에 따라 조절',
      },
    ],
    toolCombinations: [
      {
        name: '극세사 워시미트',
        role: '본세차 도장면 접촉 세정',
        reasonForMaterial: '풍성한 파일이 오염물을 가둬 스월 마크 방지',
      },
    ],
    stepByStepGuide: [
      {
        stepNumber: 1,
        title: '희석액 제조',
        instruction: '세차 버킷 물 10L에 카프로 리셋 20ml를 넣고 고압수로 거품을 냅니다.',
        tip: '그릿가드를 반드시 버킷 바닥에 장착하세요.',
      },
      {
        stepNumber: 2,
        title: '패널별 미트질 및 헹굼',
        instruction: '루프-보닛-측면 상단-하단 순서로 직선 방향으로 부드럽게 닦고 즉시 헹굽니다.',
        caution: '한 번에 너무 넓은 면적을 닦다가 건조되지 않게 주의하세요.',
      },
    ],
    estimatedMinutes: 25,
    difficulty: '초급' as const,
  },
  sources: [sampleSource],
};

describe('src/lib/env.ts', () => {
  it('returns default values when env inputs are undefined or empty', () => {
    expect(parseEnv({})).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      NEXT_PUBLIC_APP_NAME: '카워시 가이드',
      NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
    });

    expect(
      parseEnv({
        NODE_ENV: '   ',
        PORT: '',
        NEXT_PUBLIC_APP_NAME: '',
        NEXT_PUBLIC_APP_URL: ' ',
      })
    ).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      NEXT_PUBLIC_APP_NAME: '카워시 가이드',
      NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
    });
  });

  it('parses valid custom env values', () => {
    expect(
      parseEnv({
        NODE_ENV: 'production',
        PORT: '3100',
        NEXT_PUBLIC_APP_NAME: 'Car Wash Guide',
        NEXT_PUBLIC_APP_URL: 'https://carwash.example.com',
      })
    ).toEqual({
      NODE_ENV: 'production',
      PORT: 3100,
      NEXT_PUBLIC_APP_NAME: 'Car Wash Guide',
      NEXT_PUBLIC_APP_URL: 'https://carwash.example.com',
    });
  });

  it('falls back to defaults per field when invalid without clobbering valid fields', () => {
    expect(parseEnv({ PORT: '99999' }).PORT).toBe(3000);
    expect(parseEnv({ PORT: 'abc' }).PORT).toBe(3000);
    expect(parseEnv({ NODE_ENV: 'staging' }).NODE_ENV).toBe('development');
    expect(parseEnv({ NEXT_PUBLIC_APP_URL: 'not-a-url' }).NEXT_PUBLIC_APP_URL).toBe(
      'http://localhost:3000'
    );
    expect(
      parseEnv({ NEXT_PUBLIC_APP_URL: 'javascript:alert(1)' }).NEXT_PUBLIC_APP_URL
    ).toBe('http://localhost:3000');
    expect(
      parseEnv({ NEXT_PUBLIC_APP_URL: 'data:text/html,<script>alert(1)</script>' })
        .NEXT_PUBLIC_APP_URL
    ).toBe('http://localhost:3000');
    expect(
      parseEnv({ NEXT_PUBLIC_APP_URL: 'ftp://example.com/resource' }).NEXT_PUBLIC_APP_URL
    ).toBe('http://localhost:3000');
    expect(
      parseEnv({ NEXT_PUBLIC_APP_URL: 'HTTP://example.com' }).NEXT_PUBLIC_APP_URL
    ).toBe('HTTP://example.com');

    expect(
      parseEnv({
        NODE_ENV: 'production',
        PORT: 'invalid',
        NEXT_PUBLIC_APP_NAME: 'Custom',
        NEXT_PUBLIC_APP_URL: 'https://carwash.example.com',
      })
    ).toEqual({
      NODE_ENV: 'production',
      PORT: 3000,
      NEXT_PUBLIC_APP_NAME: 'Custom',
      NEXT_PUBLIC_APP_URL: 'https://carwash.example.com',
    });

    expect(
      parseEnv({
        NODE_ENV: 'production',
        PORT: '4000',
        NEXT_PUBLIC_APP_NAME: 'Custom',
        NEXT_PUBLIC_APP_URL: 'javascript:alert(1)',
      })
    ).toEqual({
      NODE_ENV: 'production',
      PORT: 4000,
      NEXT_PUBLIC_APP_NAME: 'Custom',
      NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
    });

    expect(emptyToUndefined(undefined)).toBeUndefined();
    expect(emptyToUndefined('   ')).toBeUndefined();
    expect(emptyToUndefined('  hello  ')).toBe('hello');
  });

  it('getEnv returns a valid AppEnv shape', () => {
    const env = getEnv();
    expect(['development', 'test', 'production']).toContain(env.NODE_ENV);
    expect(env.PORT).toBeGreaterThanOrEqual(1);
    expect(env.PORT).toBeLessThanOrEqual(65535);
    expect(env.NEXT_PUBLIC_APP_NAME.length).toBeGreaterThan(0);
    expect(env.NEXT_PUBLIC_APP_URL.startsWith('http')).toBe(true);
  });
});

describe('src/lib/cn.ts', () => {
  it('merges Tailwind classes and resolves conflicting utilities', () => {
    const isHidden = false;
    expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4');
    expect(cn('text-sm', isHidden && 'hidden', undefined, null, 'font-bold')).toBe(
      'text-sm font-bold'
    );
  });
});

describe('src/lib/api-response.ts and GET /api/health', () => {
  it('creates standardized apiSuccess responses', async () => {
    const res = apiSuccess({ okTest: 1 });
    expect(res.status).toBe(200);
    const body = (await res.json()) as unknown;
    expect(ApiSuccessSchema.safeParse(body).success).toBe(true);
    expect(
      createApiSuccessSchema(z.object({ okTest: z.number() })).parse(body)
    ).toEqual({ ok: true, data: { okTest: 1 } });

    const createdRes = apiSuccess({ id: 'abc' }, 201);
    expect(createdRes.status).toBe(201);
  });

  it('creates standardized apiError, apiBadRequest, apiNotFound, and apiZodError responses', async () => {
    const errRes = apiError('ERR', 'fail', 422, { field: 'x' });
    expect(errRes.status).toBe(422);
    const errBody = (await errRes.json()) as unknown;
    expect(ApiErrorSchema.parse(errBody)).toEqual({
      ok: false,
      error: { code: 'ERR', message: 'fail', details: { field: 'x' } },
    });

    const badRes = apiBadRequest('잘못된 요청');
    expect(badRes.status).toBe(400);
    const badBody = (await badRes.json()) as Record<string, unknown>;
    expect(ApiErrorSchema.parse(badBody)).toEqual({
      ok: false,
      error: { code: 'BAD_REQUEST', message: '잘못된 요청' },
    });
    expect('details' in (badBody.error as Record<string, unknown>)).toBe(false);

    const notFoundRes = apiNotFound('찾을 수 없음');
    expect(notFoundRes.status).toBe(404);
    expect(ApiErrorSchema.parse(await notFoundRes.json())).toEqual({
      ok: false,
      error: { code: 'NOT_FOUND', message: '찾을 수 없음' },
    });

    const parsed = RecommendationQuerySchema.safeParse({
      vehicleId: '',
      materialId: 'unknown',
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const zodRes = apiZodError(parsed.error);
      expect(zodRes.status).toBe(400);
      const zodBody = ApiErrorSchema.parse(await zodRes.json());
      expect(zodBody.error.code).toBe('VALIDATION_ERROR');
      expect(zodBody.error.details).toBeDefined();
    }
  });

  it('GET /api/health returns valid HealthResponse payload', async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const body = HealthResponseSchema.parse(await res.json());
    expect(body.ok).toBe(true);
    expect(body.service).toBe('car_wash_guide');
    expect(Number.isNaN(Date.parse(body.timestamp))).toBe(false);
  });
});

describe('src/types/wash.ts schemas and invariants', () => {
  it('enforces enum and constant contracts', () => {
    expect(CORE_MATERIAL_IDS).toEqual(['gloss-paint', 'matte-paint', 'ppf', 'leather']);
    expect(SURFACE_MATERIAL_IDS).toHaveLength(8);
    for (const id of SURFACE_MATERIAL_IDS) {
      expect(SurfaceMaterialIdSchema.safeParse(id).success).toBe(true);
    }
    expect(SurfaceMaterialIdSchema.safeParse('gloss').success).toBe(false);
    expect(SurfaceMaterialIdSchema.safeParse('wheel_tire').success).toBe(false);

    expect(PRODUCT_CATEGORIES).toHaveLength(8);
    for (const category of PRODUCT_CATEGORIES) {
      expect(ProductCategorySchema.safeParse(category).success).toBe(true);
    }
    expect(ProductCategorySchema.safeParse('leather_care').success).toBe(false);

    expect(VEHICLE_SEGMENTS).toHaveLength(5);
    for (const seg of VEHICLE_SEGMENTS) {
      expect(VehicleSegmentSchema.safeParse(seg).success).toBe(true);
    }
    expect(VehicleSegmentSchema.safeParse('compact').success).toBe(false);
    expect(GuideDifficultySchema.safeParse('초급').success).toBe(true);
    expect(GuideDifficultySchema.safeParse('expert').success).toBe(false);
  });

  it('validates ResearchSourceSchema URL protocol and calendar-valid date format', () => {
    expect(ResearchSourceSchema.safeParse(sampleSource).success).toBe(true);
    expect(
      ResearchSourceSchema.safeParse({ ...sampleSource, url: 'http://example.com' }).success
    ).toBe(true);
    expect(
      ResearchSourceSchema.safeParse({ ...sampleSource, url: 'HTTP://example.com' }).success
    ).toBe(true);
    expect(
      ResearchSourceSchema.safeParse({ ...sampleSource, url: 'ftp://example.com/file' }).success
    ).toBe(false);
    expect(
      ResearchSourceSchema.safeParse({ ...sampleSource, url: 'javascript:alert(1)' }).success
    ).toBe(false);
    expect(
      ResearchSourceSchema.safeParse({ ...sampleSource, url: 'not-a-url' }).success
    ).toBe(false);
    expect(
      ResearchSourceSchema.safeParse({ ...sampleSource, verifiedAt: '2026/11/30' }).success
    ).toBe(false);
    expect(
      ResearchSourceSchema.safeParse({ ...sampleSource, verifiedAt: '2026-13-01' }).success
    ).toBe(false);
    expect(
      ResearchSourceSchema.safeParse({ ...sampleSource, verifiedAt: '2026-02-30' }).success
    ).toBe(false);
    expect(
      ResearchSourceSchema.safeParse({ ...sampleSource, verifiedAt: '2026-00-00' }).success
    ).toBe(false);
    expect(
      ResearchSourceSchema.safeParse({ ...sampleSource, verifiedAt: '2026-02-29' }).success
    ).toBe(false);
    expect(
      ResearchSourceSchema.safeParse({ ...sampleSource, verifiedAt: '2024-02-29' }).success
    ).toBe(true);
    expect(
      ResearchSourceSchema.safeParse({ ...sampleSource, excerpt: '   ' }).success
    ).toBe(false);
  });

  it('validates SurfaceMaterialSchema required non-empty arrays and isCoreMaterial consistency', () => {
    expect(SurfaceMaterialSchema.safeParse(sampleMaterial).success).toBe(true);
    expect(
      SurfaceMaterialSchema.safeParse({
        ...sampleMaterial,
        id: 'alcantara',
        isCoreMaterial: false,
      }).success
    ).toBe(true);
    expect(
      SurfaceMaterialSchema.safeParse({
        ...sampleMaterial,
        id: 'gloss-paint',
        isCoreMaterial: false,
      }).success
    ).toBe(false);
    expect(
      SurfaceMaterialSchema.safeParse({
        ...sampleMaterial,
        id: 'alcantara',
        isCoreMaterial: true,
      }).success
    ).toBe(false);
    expect(
      SurfaceMaterialSchema.safeParse({ ...sampleMaterial, avoidIngredients: [] }).success
    ).toBe(false);
    expect(
      SurfaceMaterialSchema.safeParse({ ...sampleMaterial, criticalWarnings: [] }).success
    ).toBe(false);
    expect(
      SurfaceMaterialSchema.safeParse({ ...sampleMaterial, sources: [] }).success
    ).toBe(false);
  });

  it('validates VehicleModelSchema superRefine invariants', () => {
    expect(VehicleModelSchema.safeParse(sampleVehicle).success).toBe(true);
    expect(
      VehicleModelSchema.safeParse({
        ...sampleVehicle,
        recommendedDefaultMaterial: 'alcantara',
      }).success
    ).toBe(false);
    expect(
      VehicleModelSchema.safeParse({
        ...sampleVehicle,
        availableMaterials: ['gloss-paint', 'gloss-paint'],
      }).success
    ).toBe(false);
    expect(
      VehicleModelSchema.safeParse({
        ...sampleVehicle,
        vehicleCareNotes: [],
      }).success
    ).toBe(false);
  });

  it('validates DilutionRatioSchema conditional superRefine rules for ratio, pir_percent, and rtu', () => {
    expect(
      DilutionRatioSchema.safeParse({
        method: '버킷 세차',
        ratioText: '1:500',
        type: 'ratio',
        ratioDenominator: 500,
        note: '표준 희석비',
      }).success
    ).toBe(true);
    expect(
      DilutionRatioSchema.safeParse({
        method: '버킷 세차',
        ratioText: '1:500',
        type: 'ratio',
        note: '누락된 분모',
      }).success
    ).toBe(false);
    expect(
      DilutionRatioSchema.safeParse({
        method: '버킷 세차',
        ratioText: '1:0',
        type: 'ratio',
        ratioDenominator: 0,
        note: '0 불가',
      }).success
    ).toBe(false);

    expect(
      DilutionRatioSchema.safeParse({
        method: '폼랜스 PIR',
        ratioText: '0.5% ~ 2% PIR',
        type: 'pir_percent',
        pirMinPercent: 0.5,
        pirMaxPercent: 2,
        note: '빌트함버 터치리스 권장 PIR',
      }).success
    ).toBe(true);
    expect(
      DilutionRatioSchema.safeParse({
        method: '폼랜스 PIR',
        ratioText: '1% PIR',
        type: 'pir_percent',
        note: 'pirMinPercent 누락',
      }).success
    ).toBe(false);
    expect(
      DilutionRatioSchema.safeParse({
        method: '폼랜스 PIR',
        ratioText: '0% PIR',
        type: 'pir_percent',
        pirMinPercent: 0,
        note: '0% 불가',
      }).success
    ).toBe(false);
    expect(
      DilutionRatioSchema.safeParse({
        method: '폼랜스 PIR',
        ratioText: '150% PIR',
        type: 'pir_percent',
        pirMinPercent: 101,
        note: '100% 초과 불가',
      }).success
    ).toBe(false);
    expect(
      DilutionRatioSchema.safeParse({
        method: '폼랜스 PIR',
        ratioText: '3% ~ 1% PIR',
        type: 'pir_percent',
        pirMinPercent: 3,
        pirMaxPercent: 1,
        note: '최대값이 최소값보다 작음',
      }).success
    ).toBe(false);

    expect(
      DilutionRatioSchema.safeParse({
        method: '원액 분사 (RTU)',
        ratioText: '원액 사용 (희석 불필요)',
        type: 'rtu',
        note: '패널에 직접 분사 후 버핑',
      }).success
    ).toBe(true);

    expect(
      DilutionRatioSchema.safeParse({
        method: '버킷 세차',
        ratioText: '1:Infinity',
        type: 'ratio',
        ratioDenominator: Infinity,
        note: '무한대 분모 불가',
      }).success
    ).toBe(false);
    expect(
      DilutionRatioSchema.safeParse({
        method: '버킷 세차',
        ratioText: '1:500',
        type: 'ratio',
        ratioDenominator: 500,
        defaultWaterMl: Infinity,
        note: '무한대 물 용량 불가',
      }).success
    ).toBe(false);
    expect(
      DilutionRatioSchema.safeParse({
        method: '버킷 세차',
        ratioText: '1:500',
        type: 'ratio',
        ratioDenominator: 500,
        defaultProductMl: Infinity,
        note: '무한대 제품 용량 불가',
      }).success
    ).toBe(false);
    expect(
      DilutionRatioSchema.safeParse({
        method: '폼랜스 PIR',
        ratioText: '1% PIR',
        type: 'pir_percent',
        pirMinPercent: Infinity,
        note: '무한대 PIR 불가',
      }).success
    ).toBe(false);
  });

  it('validates ToolComboSchema and GuideStepSchema', () => {
    expect(
      ToolComboSchema.safeParse({
        name: '극세사 타월',
        role: '버핑',
        reasonForMaterial: '스크래치 최소화',
      }).success
    ).toBe(true);
    expect(
      GuideStepSchema.safeParse({
        stepNumber: 1,
        title: '분사',
        instruction: '패널에 고르게 분사합니다.',
      }).success
    ).toBe(true);
    expect(
      GuideStepSchema.safeParse({
        stepNumber: 0,
        title: '분사',
        instruction: '패널에 고르게 분사합니다.',
      }).success
    ).toBe(false);
    expect(
      GuideStepSchema.safeParse({
        stepNumber: 1.5,
        title: '분사',
        instruction: '패널에 고르게 분사합니다.',
      }).success
    ).toBe(false);
  });

  it('validates WashProductSchema including disjoint compatible/incompatible material superRefine', () => {
    expect(WashProductSchema.safeParse(sampleProduct).success).toBe(true);

    expect(
      WashProductSchema.safeParse({
        ...sampleProduct,
        compatibleMaterials: [],
      }).success
    ).toBe(false);

    expect(
      WashProductSchema.safeParse({
        ...sampleProduct,
        sources: [],
      }).success
    ).toBe(false);

    expect(
      WashProductSchema.safeParse({
        ...sampleProduct,
        usageDetail: { ...sampleProduct.usageDetail, dilutionRatios: [] },
      }).success
    ).toBe(false);

    expect(
      WashProductSchema.safeParse({
        ...sampleProduct,
        usageDetail: { ...sampleProduct.usageDetail, estimatedMinutes: 0 },
      }).success
    ).toBe(false);

    expect(
      WashProductSchema.safeParse({
        ...sampleProduct,
        compatibleMaterials: [
          ...sampleProduct.compatibleMaterials,
          {
            materialId: 'gloss-paint',
            suitability: 'safe',
            note: '중복 재질',
          },
        ],
      }).success
    ).toBe(false);

    expect(
      WashProductSchema.safeParse({
        ...sampleProduct,
        incompatibleMaterials: [
          {
            materialId: 'leather',
            severity: 'critical',
            reason: '첫 번째',
          },
          {
            materialId: 'leather',
            severity: 'caution',
            reason: '중복',
          },
        ],
      }).success
    ).toBe(false);

    expect(
      WashProductSchema.safeParse({
        ...sampleProduct,
        incompatibleMaterials: [
          {
            materialId: 'gloss-paint',
            severity: 'critical',
            reason: 'compatibleMaterials와 충돌',
          },
        ],
      }).success
    ).toBe(false);

    expect(
      WashProductSchema.safeParse({
        ...sampleProduct,
        suitableVehicleSegments: ['ev', 'ev'],
      }).success
    ).toBe(false);
  });

  it('validates VehiclePopularityEntrySchema boundaries', () => {
    const validEntry = {
      vehicleId: 'hyundai-ioniq-5',
      productId: 'carpro-reset',
      rank: 1,
      usageSharePercent: 34.5,
      mentionCount: 120,
      avgRating: 4.8,
      ownerConsensus: '코팅 유지력이 뛰어나 아이오닉 5 오너들이 가장 많이 선택',
      highlightMaterial: 'gloss-paint' as const,
      sources: [sampleSource],
    };

    expect(VehiclePopularityEntrySchema.safeParse(validEntry).success).toBe(true);
    expect(VehiclePopularityEntrySchema.safeParse({ ...validEntry, rank: 0 }).success).toBe(false);
    expect(
      VehiclePopularityEntrySchema.safeParse({ ...validEntry, usageSharePercent: 101 }).success
    ).toBe(false);
    expect(
      VehiclePopularityEntrySchema.safeParse({ ...validEntry, usageSharePercent: -1 }).success
    ).toBe(false);
    expect(
      VehiclePopularityEntrySchema.safeParse({ ...validEntry, mentionCount: 0 }).success
    ).toBe(false);
    expect(
      VehiclePopularityEntrySchema.safeParse({ ...validEntry, avgRating: 5.5 }).success
    ).toBe(false);
    expect(
      VehiclePopularityEntrySchema.safeParse({ ...validEntry, avgRating: -0.1 }).success
    ).toBe(false);
    expect(
      VehiclePopularityEntrySchema.safeParse({ ...validEntry, sources: [] }).success
    ).toBe(false);
  });

  it('validates Service & API query/response schemas', () => {
    expect(
      CatalogResponseSchema.safeParse({
        vehicles: [sampleVehicle],
        materials: [sampleMaterial],
      }).success
    ).toBe(true);

    expect(
      RecommendationQuerySchema.safeParse({
        vehicleId: 'hyundai-ioniq-5',
        materialId: 'gloss-paint',
      }).success
    ).toBe(true);
    expect(
      RecommendationQuerySchema.safeParse({
        vehicleId: '',
        materialId: 'gloss-paint',
      }).success
    ).toBe(false);

    const recItem = {
      product: sampleProduct,
      suitability: 'recommended' as const,
      compatibilityNote: '유광 도장 적합',
      isPrimaryForMaterial: true,
      segmentMatched: true,
      matchScore: 95,
    };
    expect(RecommendedProductItemSchema.safeParse(recItem).success).toBe(true);
    expect(
      RecommendedProductItemSchema.safeParse({ ...recItem, matchScore: Infinity }).success
    ).toBe(false);
    expect(
      RecommendedProductItemSchema.safeParse({ ...recItem, matchScore: -Infinity }).success
    ).toBe(false);

    const incompatNotice = {
      productId: 'other-product',
      productName: 'Strong Acid Cleaner',
      productNameKo: '강산성 세정제',
      brand: 'Brand',
      category: 'wheel_tire' as const,
      severity: 'critical' as const,
      reason: '유광 도장 손상 우려',
    };
    expect(IncompatibleProductNoticeSchema.safeParse(incompatNotice).success).toBe(true);

    expect(
      RecommendationResultSchema.safeParse({
        vehicle: sampleVehicle,
        material: sampleMaterial,
        primaryShampoosOrCleaners: [recItem],
        complementaryProducts: [],
        allRecommended: [recItem],
        excludedWarnings: [incompatNotice],
      }).success
    ).toBe(true);

    expect(ProductDetailResponseSchema.safeParse({ product: sampleProduct }).success).toBe(true);

    expect(
      RankingQuerySchema.safeParse({ vehicleId: 'hyundai-ioniq-5', category: 'car_shampoo' })
        .success
    ).toBe(true);
    expect(RankingQuerySchema.safeParse({ vehicleId: 'hyundai-ioniq-5', category: 'all' }).success).toBe(
      false
    );

    const rankedItem = {
      displayRank: 1,
      originalRank: 1,
      usageSharePercent: 34.5,
      mentionCount: 120,
      avgRating: 4.8,
      ownerConsensus: '가장 널리 쓰이는 기본 샴푸',
      highlightMaterial: 'gloss-paint' as const,
      sources: [sampleSource],
      product: sampleProduct,
    };
    expect(RankedProductItemSchema.safeParse(rankedItem).success).toBe(true);

    expect(
      VehicleRankingResultSchema.safeParse({
        vehicle: sampleVehicle,
        categoryFilter: 'all',
        totalMatched: 1,
        entries: [rankedItem],
      }).success
    ).toBe(true);
  });
});
