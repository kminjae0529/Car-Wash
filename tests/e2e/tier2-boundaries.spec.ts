import {
  CORE_VEHICLE_IDS,
  PRODUCT_CATEGORIES,
  categoryLabelRegexFor,
  escapeRegex,
  expect,
  expectButtonsNotClipped,
  expectNoHorizontalOverflow,
  expectValidExternalSources,
  extractExcludedNotice,
  extractRankedEntry,
  extractRecommendedProduct,
  fetchCatalog,
  fetchRankings,
  fetchRecommendations,
  filterRankingCategory,
  getGuideRegion,
  getRankingsRegion,
  getRecommendationsRegion,
  getWaterVolumeInput,
  gotoWorkspace,
  isApiErrorBody,
  mustFirst,
  parseJsonResponse,
  pickRatioProductAndOption,
  selectMaterial,
  selectVehicle,
  switchGuideTab,
  test,
  type WashProductDto,
} from './helpers';

test.describe('Tier 2 — Boundaries, Safety Exclusions & Error Validation (F1–F5)', () => {
  // ==========================================================================
  // F1: Material Safety Gates, Prohibited Chemicals & SSR Deep-Linking
  // ==========================================================================

  test('T2-F1-1: matte-paint excludes wax/silicone/gloss enhancers and surfaces safety warnings', async ({
    page,
    request,
  }) => {
    const recs = await fetchRecommendations(request, 'hyundai-ioniq-5', 'matte-paint');
    const recommended = recs.allRecommended.map(extractRecommendedProduct);
    const forbiddenPattern = /Gold Class|Crystal Coat|크리스탈\s*코트|Bullet|불렛|BSD|Turtle\s*Wax|터틀왁스|Sonax\s*Gloss|소낙스\s*글로스/i;

    for (const prod of recommended) {
      expect(
        forbiddenPattern.test(`${prod.name} ${prod.nameKo}`),
        `Hazardous gloss/wax product "${prod.nameKo}" must NOT be recommended for matte-paint`,
      ).toBe(false);
    }

    const excluded = recs.excludedWarnings.map(extractExcludedNotice);
    expect(excluded.length).toBeGreaterThanOrEqual(1);
    expect(
      excluded.some((w) => forbiddenPattern.test(`${w.productName} ${w.productNameKo}`)),
      'Expected gloss/wax products to appear in excludedWarnings for matte-paint',
    ).toBe(true);

    await gotoWorkspace(page, { vehicle: 'hyundai-ioniq-5', material: 'matte-paint' });
    const recsRegion = getRecommendationsRegion(page).first();
    await expect(recsRegion.getByText(/왁스|실리콘|광택|번들거림|금지/).first()).toBeVisible();
    const firstExcluded = mustFirst(excluded, 'excluded warning');
    await expect(
      recsRegion
        .getByText(
          new RegExp(
            `${escapeRegex(firstExcluded.productName)}|${escapeRegex(firstExcluded.productNameKo)}`,
            'i',
          ),
        )
        .first(),
    ).toBeVisible();
  });

  test('T2-F1-2: leather material surfaces perforated-seat foam-only and no-direct-spray caution', async ({
    page,
    request,
  }) => {
    const recs = await fetchRecommendations(request, 'hyundai-grandeur-gn7', 'leather');
    const warningsText = [
      recs.material.keyRuleSummary,
      ...recs.material.criticalWarnings,
      ...recs.material.avoidIngredients,
    ].join(' ');
    expect(warningsText).toMatch(/타공|직접\s*분사|폼/);

    await gotoWorkspace(page, { vehicle: 'hyundai-grandeur-gn7', material: 'leather' });
    const recsRegion = getRecommendationsRegion(page).first();
    await expect(recsRegion.getByText(/타공|직접\s*분사|폼/).first()).toBeVisible();
  });

  test('T2-F1-3: ppf material surfaces 48/72h cure wait and pressure-washer distance/edge cautions', async ({
    page,
    request,
  }) => {
    const recs = await fetchRecommendations(request, 'tesla-model-y', 'ppf');
    const rulesText = [
      recs.material.keyRuleSummary,
      ...recs.material.criticalWarnings,
    ].join(' ');
    expect(rulesText).toMatch(/48|72/);
    expect(rulesText).toMatch(/경계면|엣지|이격|30|90|1~3피트/);

    await gotoWorkspace(page, { vehicle: 'tesla-model-y', material: 'ppf' });
    const recsRegion = getRecommendationsRegion(page).first();
    await expect(recsRegion.getByText(/48시간|72시간/).first()).toBeVisible();
    await expect(
      recsRegion.getByText(/경계면|엣지|이격|30~90|1~3피트/i).first(),
    ).toBeVisible();
  });

  test('T2-F1-4: Extended materials (alcantara, trim-plastic, wheels-tires, glass) surface domain warnings', async ({
    page,
    request,
  }) => {
    const extendedCases: Array<{
      vehicleId: string;
      materialId: string;
      expectedRegex: RegExp;
      secondaryRegex?: RegExp;
    }> = [
      {
        vehicleId: 'kia-ev6',
        materialId: 'alcantara',
        expectedRegex: /포화|직분사|브러싱|결/,
      },
      {
        vehicleId: 'hyundai-santafe-mx5',
        materialId: 'trim-plastic',
        expectedRegex: /매직블록|멜라민|백화|스월/,
      },
      {
        vehicleId: 'bmw-5-series',
        materialId: 'wheels-tires',
        expectedRegex: /뜨거운|고온|3~5분|3분|5분|건조.*금지|식힌/i,
        secondaryRegex: /비산성|철분/i,
      },
      {
        vehicleId: 'tesla-model-y',
        materialId: 'glass',
        expectedRegex: /암모니아|틴팅|썬팅|유막|12시간/,
      },
    ];

    for (const item of extendedCases) {
      const recs = await fetchRecommendations(request, item.vehicleId, item.materialId);
      expect(recs.allRecommended.length).toBeGreaterThanOrEqual(1);
      const joined = [
        recs.material.keyRuleSummary,
        ...recs.material.avoidIngredients,
        ...recs.material.criticalWarnings,
      ].join(' ');
      expect(joined).toMatch(item.expectedRegex);
      if (item.secondaryRegex) {
        expect(joined).toMatch(item.secondaryRegex);
      }

      await gotoWorkspace(page, { vehicle: item.vehicleId, material: item.materialId });
      const recsRegion = getRecommendationsRegion(page).first();
      await expect(recsRegion.getByText(item.expectedRegex).first()).toBeVisible();
      if (item.secondaryRegex) {
        await expect(recsRegion.getByText(item.secondaryRegex).first()).toBeVisible();
      }
    }
  });

  test('T2-F1-5: Deep-linking GET /?vehicle=genesis-gv70&material=matte-paint hydrates SSR cleanly', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const gv70 = catalog.vehicles.find((v) => v.id === 'genesis-gv70');
    expect(gv70).toBeDefined();
    if (!gv70) return;

    await gotoWorkspace(page, { vehicle: 'genesis-gv70', material: 'matte-paint' });
    await expect(page).toHaveURL(/vehicle=genesis-gv70/);
    await expect(page).toHaveURL(/material=matte-paint/);
    await expect(
      page.getByText(new RegExp(escapeRegex(gv70.modelNameKo), 'i')).first(),
    ).toBeVisible();
    await expect(page.getByText(/무광/).first()).toBeVisible();
  });

  // ==========================================================================
  // F2: Dilution Calculator Edge Modes (RTU, PIR, Extreme Inputs) & 404 UI
  // ==========================================================================

  test('T2-F2-1: Dilution calculator handles RTU (원액 사용) product cleanly without NaN', async ({
    page,
    request,
  }) => {
    const recs = await fetchRecommendations(request, 'bmw-5-series', 'wheels-tires');
    const allProducts: WashProductDto[] = recs.allRecommended.map(extractRecommendedProduct);
    const rtuProduct = allProducts.find((p) =>
      p.usageDetail.dilutionRatios.some((r) => r.type === 'rtu'),
    );
    expect(rtuProduct, 'Expected an RTU product for wheels-tires').toBeDefined();
    if (!rtuProduct) return;

    await gotoWorkspace(page, {
      vehicle: 'bmw-5-series',
      material: 'wheels-tires',
      product: rtuProduct.id,
    });
    await switchGuideTab(page, 'detail');

    const guideRegion = getGuideRegion(page).first();
    const guideText = await guideRegion.innerText();
    expect(guideText).not.toContain('NaN');
    expect(guideText).toMatch(/원액|RTU|희석\s*없이|그대로/i);
  });

  test('T2-F2-2: Dilution calculator handles PIR (%) or multi-ratio product cleanly', async ({
    page,
    request,
  }) => {
    const candidatePairs = [
      { vehicleId: 'kia-sorento-mq4', materialId: 'gloss-paint' },
      { vehicleId: 'tesla-model-y', materialId: 'gloss-paint' },
      { vehicleId: 'tesla-model-y', materialId: 'ppf' },
    ];

    let targetProduct: WashProductDto | undefined;
    let targetPair = candidatePairs[0];
    for (const pair of candidatePairs) {
      const recs = await fetchRecommendations(request, pair.vehicleId, pair.materialId);
      const products = recs.allRecommended.map(extractRecommendedProduct);
      const found = products.find(
        (p) =>
          p.usageDetail.dilutionRatios.some((r) => r.type === 'pir_percent') ||
          p.usageDetail.dilutionRatios.length >= 2,
      );
      if (found) {
        targetProduct = found;
        targetPair = pair;
        break;
      }
    }

    expect(targetProduct, 'Expected a PIR or multi-ratio product').toBeDefined();
    if (!targetProduct || !targetPair) return;

    await gotoWorkspace(page, {
      vehicle: targetPair.vehicleId,
      material: targetPair.materialId,
      product: targetProduct.id,
    });
    await switchGuideTab(page, 'detail');

    const guideRegion = getGuideRegion(page).first();
    const guideText = await guideRegion.innerText();
    expect(guideText).not.toContain('NaN');
    const firstRatio = mustFirst(targetProduct.usageDetail.dilutionRatios, 'first ratio');
    await expect(
      guideRegion.getByText(new RegExp(escapeRegex(firstRatio.ratioText), 'i')).first(),
    ).toBeVisible();
  });

  test('T2-F2-3: Dilution calculator handles 0, negative, empty, and 20000 ml inputs without NaN or crash', async ({
    page,
    request,
  }) => {
    const recs = await fetchRecommendations(request, 'hyundai-avante-cn7', 'gloss-paint');
    const products = recs.allRecommended.map(extractRecommendedProduct);
    const selected = pickRatioProductAndOption(products);
    expect(selected).toBeDefined();
    if (!selected) return;

    await gotoWorkspace(page, {
      vehicle: 'hyundai-avante-cn7',
      material: 'gloss-paint',
      product: selected.product.id,
    });
    await switchGuideTab(page, 'detail');

    const guideRegion = getGuideRegion(page).first();
    const volumeInput = getWaterVolumeInput(guideRegion);
    await expect(volumeInput).toBeVisible();

    for (const edgeVal of ['0', '-500', '', '20000']) {
      await volumeInput.fill(edgeVal);
      const guideText = await guideRegion.innerText();
      expect(guideText, `NaN rendered for input "${edgeVal}"`).not.toContain('NaN');
      expect(guideText, `Infinity rendered for input "${edgeVal}"`).not.toContain('Infinity');
    }
  });

  test('T2-F2-4: Navigating to /products/nonexistent-product-999 displays clean 404/not-found UI', async ({
    page,
    runtimeHygiene,
  }) => {
    runtimeHygiene.allowExpectedNotFoundPath('/products/nonexistent-product-999');
    const res = await page.goto('/products/nonexistent-product-999', {
      waitUntil: 'domcontentloaded',
    });
    expect(res).not.toBeNull();
    expect(res?.status()).toBe(404);
    await expect(
      page.getByText(/찾을\s*수\s*없|존재하지\s*않|제품.*없|상품.*없/i).first(),
    ).toBeVisible();
    await expect(page.locator('a[href="/"]').first()).toBeVisible();
  });

  test('T2-F2-5: Query param ?product=<validId> selects and renders that exact product in R2 guide on load', async ({
    page,
    request,
  }) => {
    const recs = await fetchRecommendations(request, 'hyundai-ioniq-5', 'matte-paint');
    const products = recs.allRecommended.map(extractRecommendedProduct);
    const target = products.at(1) ?? mustFirst(products, 'matte product');

    await gotoWorkspace(page, {
      vehicle: 'hyundai-ioniq-5',
      material: 'matte-paint',
      product: target.id,
    });

    const guideRegion = getGuideRegion(page).first();
    const firstQuick = mustFirst(target.usageSummary.quickSteps, 'quickStep');
    await expect(
      guideRegion.getByText(new RegExp(escapeRegex(firstQuick.slice(0, 12)), 'i')).first(),
    ).toBeVisible();
  });

  // ==========================================================================
  // F3: R3 Ranking Category Boundaries, Empty States & All-Vehicle Coverage
  // ==========================================================================

  test('T2-F3-1: Filtering R3 rankings by populated categories keeps monotonic displayRank 1..N and updates URL', async ({
    page,
    request,
  }) => {
    const rankings = await fetchRankings(request, 'bmw-5-series');
    const entries = rankings.entries.map(extractRankedEntry);
    const distinctCategories = Array.from(
      new Set(entries.map((e) => e.category).filter((c) => c.length > 0)),
    );
    expect(distinctCategories.length).toBeGreaterThanOrEqual(2);

    await gotoWorkspace(page, { vehicle: 'bmw-5-series' });

    for (const cat of distinctCategories.slice(0, 3)) {
      const catRes = await fetchRankings(request, 'bmw-5-series', cat);
      const catEntries = catRes.entries.map(extractRankedEntry);
      catEntries.forEach((entry, idx) => {
        expect(entry.displayRank).toBe(idx + 1);
      });

      await filterRankingCategory(page, categoryLabelRegexFor(cat));
      await expect(page).toHaveURL(new RegExp(`category=${escapeRegex(cat)}`));
      const firstEntry = mustFirst(catEntries, `category ${cat} entry`);
      await expect(
        getRankingsRegion(page)
          .first()
          .getByText(new RegExp(escapeRegex(firstEntry.productNameKo), 'i'))
          .first(),
      ).toBeVisible();
    }
  });

  test('T2-F3-2: Filtering R3 rankings to a category with 0 entries shows graceful empty state', async ({
    page,
    request,
  }) => {
    let emptyPair: { vehicleId: string; category: string } | undefined;

    for (const vehicleId of CORE_VEHICLE_IDS) {
      for (const cat of PRODUCT_CATEGORIES) {
        const res = await fetchRankings(request, vehicleId, cat);
        if (res.totalMatched === 0) {
          emptyPair = { vehicleId, category: cat };
          break;
        }
      }
      if (emptyPair) break;
    }

    expect(emptyPair, 'Expected at least one (vehicle, category) pair with 0 ranking entries').toBeDefined();
    if (!emptyPair) return;

    await gotoWorkspace(page, {
      vehicle: emptyPair.vehicleId,
      category: emptyPair.category,
    });

    const rankingsRegion = getRankingsRegion(page).first();
    await expect(rankingsRegion).toBeVisible();
    await expect(
      rankingsRegion.getByText(/없습니다|없음|없어요|해당\s*카테고리.*없|결과가\s*없|0개|0건/i).first(),
    ).toBeVisible();
  });

  test('T2-F3-3: Reloading /?vehicle=bmw-5-series&category=<cat> restores filtered ranking state on SSR', async ({
    page,
    request,
  }) => {
    const rankings = await fetchRankings(request, 'bmw-5-series');
    const entries = rankings.entries.map(extractRankedEntry);
    const targetCat = mustFirst(entries, 'bmw entry').category;
    const catRankings = await fetchRankings(request, 'bmw-5-series', targetCat);
    const firstMatch = extractRankedEntry(mustFirst(catRankings.entries, 'filtered match'));

    await gotoWorkspace(page, { vehicle: 'bmw-5-series', category: targetCat });
    await page.reload({ waitUntil: 'domcontentloaded' });

    await expect(page).toHaveURL(new RegExp(`vehicle=bmw-5-series`));
    await expect(page).toHaveURL(new RegExp(`category=${escapeRegex(targetCat)}`));
    await expect(
      getRankingsRegion(page)
        .first()
        .getByText(new RegExp(escapeRegex(firstMatch.productNameKo), 'i'))
        .first(),
    ).toBeVisible();
  });

  test('T2-F3-4: All catalog vehicles return non-empty R3 rankings with valid 0..100 share and 0..5 avgRating', async ({
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    expect(catalog.vehicles.length).toBeGreaterThanOrEqual(115);

    const batchSize = 10;
    for (let i = 0; i < catalog.vehicles.length; i += batchSize) {
      const batch = catalog.vehicles.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (vehicle) => {
          const data = await fetchRankings(request, vehicle.id);
          const entries = data.entries.map(extractRankedEntry);
          expect(
            entries.length,
            `Vehicle ${vehicle.id} must have >= 1 ranking entry`,
          ).toBeGreaterThanOrEqual(1);
          for (const entry of entries) {
            expect(entry.usageSharePercent).toBeGreaterThanOrEqual(0);
            expect(entry.usageSharePercent).toBeLessThanOrEqual(100);
            expect(entry.avgRating).toBeGreaterThanOrEqual(0);
            expect(entry.avgRating).toBeLessThanOrEqual(5);
            expect(entry.mentionCount).toBeGreaterThanOrEqual(1);
          }
        }),
      );
    }
  });

  test('T2-F3-5: R3 ranking research source links all expose valid https:// href attributes', async ({
    page,
    request,
  }) => {
    const rankings = await fetchRankings(request, 'hyundai-ioniq-5');
    const entries = rankings.entries.map(extractRankedEntry);
    for (const entry of entries) {
      for (const src of entry.sources) {
        expect(src.url.startsWith('https://')).toBe(true);
      }
    }

    await gotoWorkspace(page, { vehicle: 'hyundai-ioniq-5' });
    await expectValidExternalSources(getRankingsRegion(page).first());
  });

  // ==========================================================================
  // F4: API 400/404 Validation & Error Envelope Contracts
  // ==========================================================================

  test('T2-F4-1: GET /api/recommendations missing vehicleId or materialId returns 400 error envelope', async ({
    request,
  }) => {
    const missingBoth = await request.get('/api/recommendations');
    expect(missingBoth.status()).toBe(400);
    await parseJsonResponse(missingBoth, isApiErrorBody, 'missing both params');

    const missingMaterial = await request.get('/api/recommendations?vehicleId=hyundai-ioniq-5');
    expect(missingMaterial.status()).toBe(400);
    await parseJsonResponse(missingMaterial, isApiErrorBody, 'missing materialId');

    const missingVehicle = await request.get('/api/recommendations?materialId=gloss-paint');
    expect(missingVehicle.status()).toBe(400);
    await parseJsonResponse(missingVehicle, isApiErrorBody, 'missing vehicleId');
  });

  test('T2-F4-2: GET /api/recommendations invalid materialId or invalid category (including category=all) returns 400', async ({
    request,
  }) => {
    const badMat = await request.get(
      '/api/recommendations?vehicleId=hyundai-ioniq-5&materialId=carbon-fiber',
    );
    expect(badMat.status()).toBe(400);
    await parseJsonResponse(badMat, isApiErrorBody, 'invalid materialId');

    const badCat = await request.get(
      '/api/recommendations?vehicleId=hyundai-ioniq-5&materialId=gloss-paint&category=wax_invalid',
    );
    expect(badCat.status()).toBe(400);
    await parseJsonResponse(badCat, isApiErrorBody, 'invalid category');

    const allCat = await request.get(
      '/api/recommendations?vehicleId=hyundai-ioniq-5&materialId=gloss-paint&category=all',
    );
    expect(allCat.status()).toBe(400);
    await parseJsonResponse(allCat, isApiErrorBody, 'recommendations category=all');
  });

  test('T2-F4-3: GET /api/recommendations unknown vehicleId returns 404 error envelope', async ({
    request,
  }) => {
    const res = await request.get(
      '/api/recommendations?vehicleId=unknown-car-999&materialId=gloss-paint',
    );
    expect(res.status()).toBe(404);
    await parseJsonResponse(res, isApiErrorBody, 'unknown vehicleId');
  });

  test('T2-F4-4: GET /api/products/unknown-product-999 returns 404 error envelope', async ({
    request,
  }) => {
    const res = await request.get('/api/products/unknown-product-999');
    expect(res.status()).toBe(404);
    await parseJsonResponse(res, isApiErrorBody, 'unknown productId');
  });

  test('T2-F4-5: GET /api/rankings returns 400 for missing vehicleId/invalid category/category=all and 404 for unknown vehicleId', async ({
    request,
  }) => {
    const missingVehicle = await request.get('/api/rankings');
    expect(missingVehicle.status()).toBe(400);
    await parseJsonResponse(missingVehicle, isApiErrorBody, 'rankings missing vehicleId');

    const badCategory = await request.get('/api/rankings?vehicleId=bmw-5-series&category=bad_cat');
    expect(badCategory.status()).toBe(400);
    await parseJsonResponse(badCategory, isApiErrorBody, 'rankings invalid category');

    const allCategory = await request.get('/api/rankings?vehicleId=bmw-5-series&category=all');
    expect(allCategory.status()).toBe(400);
    await parseJsonResponse(allCategory, isApiErrorBody, 'rankings category=all');

    const unknownVehicle = await request.get('/api/rankings?vehicleId=nonexistent-car-999');
    expect(unknownVehicle.status()).toBe(404);
    await parseJsonResponse(unknownVehicle, isApiErrorBody, 'rankings unknown vehicleId');
  });

  // ==========================================================================
  // F5: URL Recovery, Race Conditions, History Nav, Link & Mobile Clipping
  // ==========================================================================

  test('T2-F5-1: Invalid URL search params on / recover gracefully with zero console/page/500 errors', async ({
    page,
  }) => {
    await gotoWorkspace(page, {
      vehicle: 'bad-car-999',
      material: 'bad-mat-999',
      category: 'bad-cat',
    });
    await expect(page.locator('main')).toBeVisible();
    await expect(page.getByRole('heading').first()).toBeVisible();
  });

  test('T2-F5-2: Rapid vehicle and material switching leaves final UI and URL params consistent', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const ioniq5 = catalog.vehicles.find((v) => v.id === 'hyundai-ioniq-5');
    const modelY = catalog.vehicles.find((v) => v.id === 'tesla-model-y');
    const bmw5 = catalog.vehicles.find((v) => v.id === 'bmw-5-series');
    const matte = catalog.materials.find((m) => m.id === 'matte-paint');
    const wheels = catalog.materials.find((m) => m.id === 'wheels-tires');
    expect(ioniq5 && modelY && bmw5 && matte && wheels).toBeTruthy();
    if (!ioniq5 || !modelY || !bmw5 || !matte || !wheels) return;

    const finalRecs = await fetchRecommendations(request, bmw5.id, wheels.id);
    const finalFirst = extractRecommendedProduct(
      mustFirst(finalRecs.allRecommended, 'final wheel product'),
    );

    await gotoWorkspace(page);
    await selectVehicle(page, ioniq5);
    await selectMaterial(page, matte);
    await selectVehicle(page, modelY);
    await selectVehicle(page, bmw5);
    await selectMaterial(page, wheels);

    await expect(page).toHaveURL(/vehicle=bmw-5-series/);
    await expect(page).toHaveURL(/material=wheels-tires/);
    await expect(
      getRecommendationsRegion(page)
        .first()
        .getByText(new RegExp(escapeRegex(finalFirst.nameKo), 'i'))
        .first(),
    ).toBeVisible();
  });

  test('T2-F5-3: Browser Back and Forward navigation restores prior vehicle/material URL state', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const ioniq5 = catalog.vehicles.find((v) => v.id === 'hyundai-ioniq-5');
    const bmw5 = catalog.vehicles.find((v) => v.id === 'bmw-5-series');
    expect(ioniq5 && bmw5).toBeTruthy();
    if (!ioniq5 || !bmw5) return;

    await gotoWorkspace(page, { vehicle: ioniq5.id, material: 'gloss-paint' });
    await expect(page).toHaveURL(/vehicle=hyundai-ioniq-5/);

    await selectVehicle(page, bmw5);
    await expect(page).toHaveURL(/vehicle=bmw-5-series/);

    await page.goBack();
    await expect(page).toHaveURL(/vehicle=hyundai-ioniq-5/);

    await page.goForward();
    await expect(page).toHaveURL(/vehicle=bmw-5-series/);
  });

  test('T2-F5-4: All external research source links on / and /products/[id] have valid https:// URLs', async ({
    page,
    request,
  }) => {
    const recs = await fetchRecommendations(request, 'hyundai-ioniq-5', 'matte-paint');
    const first = extractRecommendedProduct(mustFirst(recs.allRecommended, 'first product'));

    await gotoWorkspace(page, { vehicle: 'hyundai-ioniq-5', material: 'matte-paint' });
    await expectValidExternalSources(page);

    await page.goto(`/products/${encodeURIComponent(first.id)}`, {
      waitUntil: 'domcontentloaded',
    });
    await expectValidExternalSources(page);
  });

  test('T2-F5-5: Mobile (375x812) has no broken images and no clipped interactive buttons', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await gotoWorkspace(page, { vehicle: 'hyundai-ioniq-5', material: 'matte-paint' });

    // Force lazy-loaded Next/Image elements to load eagerly so we verify every <img> resolves cleanly
    const brokenImages = await page.evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll('img'));
      for (const img of imgs) {
        if (!img.complete || img.naturalWidth === 0) {
          img.loading = 'eager';
          img.scrollIntoView({ behavior: 'instant', block: 'center' });
          await new Promise<void>((resolve) => {
            if (img.complete && img.naturalWidth > 0) {
              resolve();
              return;
            }
            const timer = window.setTimeout(resolve, 3000);
            img.addEventListener(
              'load',
              () => {
                window.clearTimeout(timer);
                resolve();
              },
              { once: true },
            );
            img.addEventListener(
              'error',
              () => {
                window.clearTimeout(timer);
                resolve();
              },
              { once: true },
            );
          });
        }
      }
      window.scrollTo(0, 0);
      return imgs
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.src);
    });
    expect(brokenImages).toEqual([]);

    await expectNoHorizontalOverflow(page);
    await expectButtonsNotClipped(page);
  });
});
