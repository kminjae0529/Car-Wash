import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { GET as getCatalogRoute } from '@/app/api/catalog/route';
import { GET as getProductRoute } from '@/app/api/products/[id]/route';
import { GET as getRankingsRoute } from '@/app/api/rankings/route';
import { GET as getRecommendationsRoute } from '@/app/api/recommendations/route';
import { SURFACE_MATERIALS, VEHICLE_MODELS } from '@/data';
import { getCatalog } from '@/server/catalog-service';
import { getRecommendations } from '@/server/recommendation-service';
import { getVehicleRankings } from '@/server/ranking-service';
import {
  ApiErrorSchema,
  CatalogResponseSchema,
  PRODUCT_CATEGORIES,
  ProductDetailResponseSchema,
  RecommendationResultSchema,
  VehicleRankingResultSchema,
  createApiSuccessSchema,
} from '@/types/wash';

const CatalogSuccessSchema = createApiSuccessSchema(CatalogResponseSchema);
const RecommendationSuccessSchema = createApiSuccessSchema(
  RecommendationResultSchema
);
const ProductDetailSuccessSchema = createApiSuccessSchema(
  ProductDetailResponseSchema
);
const RankingSuccessSchema = createApiSuccessSchema(VehicleRankingResultSchema);

describe('API route handlers', () => {
  it('GET /api/catalog returns 200 with all catalog vehicles (>= 115) and materials', async () => {
    const res = await getCatalogRoute();
    expect(res.status).toBe(200);
    const body: unknown = await res.json();
    const parsed = CatalogSuccessSchema.parse(body);
    expect(parsed.data.vehicles.length).toBeGreaterThanOrEqual(115);
    expect(parsed.data.vehicles).toHaveLength(VEHICLE_MODELS.length);
    expect(parsed.data.materials).toHaveLength(SURFACE_MATERIALS.length);
  });

  it('GET /api/catalog and GET /api/products/[id] are immune to caller mutations on service outputs', async () => {
    const baselineCatalog = CatalogSuccessSchema.parse(
      await (await getCatalogRoute()).json()
    );
    const baselineVehicle = baselineCatalog.data.vehicles[0];
    expect(baselineVehicle).toBeDefined();
    if (!baselineVehicle) {
      return;
    }

    const mutatedCatalog = getCatalog();
    if (mutatedCatalog.vehicles[0]) {
      mutatedCatalog.vehicles[0].modelNameKo = 'POISONED_VEHICLE';
      mutatedCatalog.vehicles[0].availableMaterials.push('glass');
    }

    const rec = getRecommendations({
      vehicleId: baselineVehicle.id,
      materialId: 'gloss-paint',
    });
    const firstRecProduct = rec.allRecommended[0]?.product;
    expect(firstRecProduct).toBeDefined();
    if (!firstRecProduct) {
      return;
    }
    const origRecProductName = firstRecProduct.nameKo;
    firstRecProduct.nameKo = 'POISONED_PRODUCT';

    const rankings = getVehicleRankings({ vehicleId: baselineVehicle.id });
    if (rankings.entries[0]?.sources[0]) {
      rankings.entries[0].sources[0].title = 'POISONED_SOURCE';
    }

    const afterCatalog = CatalogSuccessSchema.parse(
      await (await getCatalogRoute()).json()
    );
    expect(afterCatalog.data.vehicles[0]?.modelNameKo).toBe(
      baselineVehicle.modelNameKo
    );
    expect(afterCatalog.data.vehicles[0]?.availableMaterials).toEqual(
      baselineVehicle.availableMaterials
    );

    const productRes = await getProductRoute(
      new NextRequest(`http://localhost/api/products/${firstRecProduct.id}`),
      { params: Promise.resolve({ id: firstRecProduct.id }) }
    );
    expect(productRes.status).toBe(200);
    const productParsed = ProductDetailSuccessSchema.parse(
      await productRes.json()
    );
    expect(productParsed.data.product.nameKo).toBe(origRecProductName);
  });

  describe('GET /api/recommendations', () => {
    it('returns 200 with safety-filtered recommendations for valid query and category filter', async () => {
      const req = new NextRequest(
        'http://localhost/api/recommendations?vehicleId=hyundai-ioniq-5&materialId=matte-paint'
      );
      const res = await getRecommendationsRoute(req);
      expect(res.status).toBe(200);
      const body: unknown = await res.json();
      const parsed = RecommendationSuccessSchema.parse(body);
      expect(parsed.data.primaryShampoosOrCleaners.length).toBeGreaterThanOrEqual(
        1
      );
      expect(parsed.data.excludedWarnings.length).toBeGreaterThanOrEqual(1);

      const catReq = new NextRequest(
        'http://localhost/api/recommendations?vehicleId=hyundai-ioniq-5&materialId=gloss-paint&category=car_shampoo'
      );
      const catRes = await getRecommendationsRoute(catReq);
      expect(catRes.status).toBe(200);
      const catBody: unknown = await catRes.json();
      const catParsed = RecommendationSuccessSchema.parse(catBody);
      expect(
        catParsed.data.allRecommended.every(
          (i) => i.product.category === 'car_shampoo'
        )
      ).toBe(true);
    });

    it('returns 400 VALIDATION_ERROR on missing params, invalid materialId, invalid category, or category=all', async () => {
      const badUrls = [
        'http://localhost/api/recommendations',
        'http://localhost/api/recommendations?vehicleId=hyundai-ioniq-5',
        'http://localhost/api/recommendations?materialId=gloss-paint',
        'http://localhost/api/recommendations?vehicleId=hyundai-ioniq-5&materialId=carbon-fiber',
        'http://localhost/api/recommendations?vehicleId=hyundai-ioniq-5&materialId=gloss-paint&category=wax_invalid',
        'http://localhost/api/recommendations?vehicleId=hyundai-ioniq-5&materialId=gloss-paint&category=all',
        'http://localhost/api/recommendations?vehicleId=hyundai-ioniq-5&materialId=gloss-paint&category=',
        'http://localhost/api/recommendations?vehicleId=hyundai-ioniq-5&materialId=%20gloss-paint%20',
        'http://localhost/api/recommendations?vehicleId=hyundai-ioniq-5&materialId=gloss-paint&category=%20car_shampoo%20',
      ];

      for (const url of badUrls) {
        const res = await getRecommendationsRoute(new NextRequest(url));
        expect(res.status, `Expected 400 for ${url}`).toBe(400);
        const body: unknown = await res.json();
        const parsed = ApiErrorSchema.parse(body);
        expect(parsed.error.code).toBe('VALIDATION_ERROR');
      }
    });

    it('returns 400 BAD_REQUEST when invoked directly with a malformed or relative request.url', async () => {
      for (const badUrl of [
        'not-a-valid-url',
        '/api/recommendations?vehicleId=hyundai-ioniq-5&materialId=gloss-paint',
      ]) {
        const fakeReq = { url: badUrl } as unknown as NextRequest;
        const res = await getRecommendationsRoute(fakeReq);
        expect(res.status).toBe(400);
        const parsed = ApiErrorSchema.parse(await res.json());
        expect(parsed.error.code).toBe('BAD_REQUEST');
      }
    });

    it('returns 404 NOT_FOUND on unknown vehicleId', async () => {
      const req = new NextRequest(
        'http://localhost/api/recommendations?vehicleId=unknown-car-999&materialId=gloss-paint'
      );
      const res = await getRecommendationsRoute(req);
      expect(res.status).toBe(404);
      const body: unknown = await res.json();
      const parsed = ApiErrorSchema.parse(body);
      expect(parsed.error.code).toBe('VEHICLE_NOT_FOUND');
    });
  });

  describe('GET /api/products/[id]', () => {
    it('returns 200 ProductDetailResponse for valid product ID', async () => {
      const req = new NextRequest('http://localhost/api/products/carpro-reset');
      const res = await getProductRoute(req, {
        params: Promise.resolve({ id: 'carpro-reset' }),
      });
      expect(res.status).toBe(200);
      const body: unknown = await res.json();
      const parsed = ProductDetailSuccessSchema.parse(body);
      expect(parsed.data.product.id).toBe('carpro-reset');
    });

    it('returns 400 BAD_REQUEST for blank ID and 404 for unknown product ID', async () => {
      const blankReq = new NextRequest('http://localhost/api/products/%20%20');
      const blankRes = await getProductRoute(blankReq, {
        params: Promise.resolve({ id: '   ' }),
      });
      expect(blankRes.status).toBe(400);
      ApiErrorSchema.parse(await blankRes.json());

      const missingReq = new NextRequest(
        'http://localhost/api/products/unknown-product-999'
      );
      const missingRes = await getProductRoute(missingReq, {
        params: Promise.resolve({ id: 'unknown-product-999' }),
      });
      expect(missingRes.status).toBe(404);
      const parsedMissing = ApiErrorSchema.parse(await missingRes.json());
      expect(parsedMissing.error.code).toBe('PRODUCT_NOT_FOUND');
    });
  });

  describe('GET /api/rankings', () => {
    it('returns 200 for unfiltered, category-filtered, and 0-match valid category queries', async () => {
      const unfilteredRes = await getRankingsRoute(
        new NextRequest('http://localhost/api/rankings?vehicleId=bmw-5-series')
      );
      expect(unfilteredRes.status).toBe(200);
      const unfiltered = RankingSuccessSchema.parse(await unfilteredRes.json());
      expect(unfiltered.data.categoryFilter).toBe('all');
      expect(unfiltered.data.totalMatched).toBe(5);

      const secondEntryCategory = unfiltered.data.entries.find(
        (entry) => entry.originalRank > 1
      )?.product.category;
      expect(secondEntryCategory).toBeDefined();
      if (secondEntryCategory) {
        const filteredRes = await getRankingsRoute(
          new NextRequest(
            `http://localhost/api/rankings?vehicleId=bmw-5-series&category=${secondEntryCategory}`
          )
        );
        expect(filteredRes.status).toBe(200);
        const filteredParsed = RankingSuccessSchema.parse(
          await filteredRes.json()
        );
        expect(filteredParsed.data.categoryFilter).toBe(secondEntryCategory);
        expect(filteredParsed.data.totalMatched).toBeGreaterThanOrEqual(1);
        expect(filteredParsed.data.entries[0]?.displayRank).toBe(1);
      }

      const presentCategories = new Set(
        unfiltered.data.entries.map((entry) => entry.product.category)
      );
      const emptyCategory = PRODUCT_CATEGORIES.find(
        (cat) => !presentCategories.has(cat)
      );
      expect(emptyCategory).toBeDefined();
      if (!emptyCategory) {
        return;
      }

      const emptyRes = await getRankingsRoute(
        new NextRequest(
          `http://localhost/api/rankings?vehicleId=bmw-5-series&category=${emptyCategory}`
        )
      );
      expect(emptyRes.status).toBe(200);
      const emptyParsed = RankingSuccessSchema.parse(await emptyRes.json());
      expect(emptyParsed.data.categoryFilter).toBe(emptyCategory);
      expect(emptyParsed.data.totalMatched).toBe(0);
      expect(emptyParsed.data.entries).toEqual([]);
    });

    it('returns 400 for missing vehicleId, bad category, or category=all, and 404 for unknown vehicleId', async () => {
      const badUrls = [
        'http://localhost/api/rankings',
        'http://localhost/api/rankings?vehicleId=bmw-5-series&category=bad_cat',
        'http://localhost/api/rankings?vehicleId=bmw-5-series&category=all',
        'http://localhost/api/rankings?vehicleId=bmw-5-series&category=',
      ];
      for (const url of badUrls) {
        const res = await getRankingsRoute(new NextRequest(url));
        expect(res.status, `Expected 400 for ${url}`).toBe(400);
        const parsed = ApiErrorSchema.parse(await res.json());
        expect(parsed.error.code).toBe('VALIDATION_ERROR');
      }

      const notFoundRes = await getRankingsRoute(
        new NextRequest(
          'http://localhost/api/rankings?vehicleId=nonexistent-car-999'
        )
      );
      expect(notFoundRes.status).toBe(404);
      const parsedNotFound = ApiErrorSchema.parse(await notFoundRes.json());
      expect(parsedNotFound.error.code).toBe('VEHICLE_NOT_FOUND');
    });

    it('returns 400 BAD_REQUEST when invoked directly with a malformed or relative request.url', async () => {
      for (const badUrl of [
        'not-a-valid-url',
        '/api/rankings?vehicleId=bmw-5-series',
      ]) {
        const fakeReq = { url: badUrl } as unknown as NextRequest;
        const res = await getRankingsRoute(fakeReq);
        expect(res.status).toBe(400);
        const parsed = ApiErrorSchema.parse(await res.json());
        expect(parsed.error.code).toBe('BAD_REQUEST');
      }
    });
  });
});
