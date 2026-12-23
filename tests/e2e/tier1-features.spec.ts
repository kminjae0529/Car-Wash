import {
  ALL_MATERIAL_IDS,
  CORE_MATERIAL_IDS,
  CORE_VEHICLE_IDS,
  TARGET_6_BRANDS,
  categoryLabelRegexFor,
  dilutionOutputRegex,
  ensureDilutionRatioSelected,
  escapeRegex,
  expect,
  expectNoHorizontalOverflow,
  expectValidExternalSources,
  extractExcludedNotice,
  extractRankedEntry,
  extractRecommendedProduct,
  fetchCatalog,
  fetchHealth,
  fetchProduct,
  fetchRankings,
  fetchRecommendations,
  filterRankingCategory,
  getGuideRegion,
  getRankingsRegion,
  getRecommendationsRegion,
  getWaterVolumeInput,
  gotoProductDetail,
  gotoWorkspace,
  mustAt,
  mustFirst,
  pickNonCollidingWaterVolumes,
  pickRatioProductAndOption,
  selectMaterial,
  selectVehicle,
  switchGuideTab,
  test,
  type WashProductDto,
} from './helpers';

test.describe('Tier 1 — Core Feature Contracts (F1–F5)', () => {
  // ==========================================================================
  // F1: R1 Vehicle & Material Selection, Primary Recommendations & Sources
  // ==========================================================================

  test('T1-F1-1: Default workspace displays vehicle selector, 4 core materials, recommendations, and zero errors', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    await gotoWorkspace(page);

    for (const coreId of CORE_MATERIAL_IDS) {
      const mat = catalog.materials.find((m) => m.id === coreId);
      expect(mat, `Core material ${coreId} missing from catalog`).toBeDefined();
      if (mat) {
        await expect(
          page.getByText(new RegExp(escapeRegex(mat.nameKo.split(' ')[0] ?? mat.nameKo), 'i')).first(),
        ).toBeVisible();
      }
    }

    const recsRegion = getRecommendationsRegion(page).first();
    await expect(recsRegion).toBeVisible();
    await expectValidExternalSources(page);
  });

  test('T1-F1-2: Selecting hyundai-ioniq-5 + matte-paint updates URL and shows matte-safe primary shampoo', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const ioniq5 = catalog.vehicles.find((v) => v.id === 'hyundai-ioniq-5');
    const matte = catalog.materials.find((m) => m.id === 'matte-paint');
    expect(ioniq5).toBeDefined();
    expect(matte).toBeDefined();
    if (!ioniq5 || !matte) return;

    const recs = await fetchRecommendations(request, ioniq5.id, matte.id);
    const primaryProducts = recs.primaryShampoosOrCleaners.map(extractRecommendedProduct);
    expect(primaryProducts.length).toBeGreaterThanOrEqual(1);
    const firstPrimary = mustFirst(primaryProducts, 'matte primary shampoo');

    await gotoWorkspace(page);
    await selectVehicle(page, ioniq5);
    await selectMaterial(page, matte);

    await expect(page).toHaveURL(/vehicle=hyundai-ioniq-5/);
    await expect(page).toHaveURL(/material=matte-paint/);
    const recsRegion = getRecommendationsRegion(page).first();
    await expect(
      recsRegion.getByText(new RegExp(escapeRegex(firstPrimary.nameKo), 'i')).first(),
    ).toBeVisible();
  });

  test('T1-F1-3: Selecting hyundai-avante-cn7 + gloss-paint recommends gloss car shampoo and complementary care', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const avante = catalog.vehicles.find((v) => v.id === 'hyundai-avante-cn7');
    const gloss = catalog.materials.find((m) => m.id === 'gloss-paint');
    expect(avante).toBeDefined();
    expect(gloss).toBeDefined();
    if (!avante || !gloss) return;

    const recs = await fetchRecommendations(request, avante.id, gloss.id);
    const primary = recs.primaryShampoosOrCleaners.map(extractRecommendedProduct);
    const all = recs.allRecommended.map(extractRecommendedProduct);
    expect(primary.length).toBeGreaterThanOrEqual(1);
    expect(all.some((p) => p.category === 'car_shampoo')).toBe(true);

    const firstPrimary = mustFirst(primary, 'gloss primary shampoo');

    await gotoWorkspace(page);
    await selectVehicle(page, avante);
    await selectMaterial(page, gloss);

    await expect(page).toHaveURL(/vehicle=hyundai-avante-cn7/);
    await expect(page).toHaveURL(/material=gloss-paint/);
    const recsRegion = getRecommendationsRegion(page).first();
    await expect(
      recsRegion.getByText(new RegExp(escapeRegex(firstPrimary.nameKo), 'i')).first(),
    ).toBeVisible();
  });

  test('T1-F1-4: Selecting tesla-model-y + ppf recommends PPF-safe shampoo and shows cure/pressure precautions', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const modelY = catalog.vehicles.find((v) => v.id === 'tesla-model-y');
    const ppf = catalog.materials.find((m) => m.id === 'ppf');
    expect(modelY).toBeDefined();
    expect(ppf).toBeDefined();
    if (!modelY || !ppf) return;

    const recs = await fetchRecommendations(request, modelY.id, ppf.id);
    const primary = recs.primaryShampoosOrCleaners.map(extractRecommendedProduct);
    expect(primary.length).toBeGreaterThanOrEqual(1);
    const firstPrimary = mustFirst(primary, 'ppf primary shampoo');

    await gotoWorkspace(page);
    await selectVehicle(page, modelY);
    await selectMaterial(page, ppf);

    await expect(page).toHaveURL(/vehicle=tesla-model-y/);
    await expect(page).toHaveURL(/material=ppf/);
    const recsRegion = getRecommendationsRegion(page).first();
    await expect(
      recsRegion.getByText(new RegExp(escapeRegex(firstPrimary.nameKo), 'i')).first(),
    ).toBeVisible();
    await expect(
      recsRegion.getByText(/48시간|72시간|경화|경계면|엣지|이격|30~90|1~3피트/i).first(),
    ).toBeVisible();
  });

  test('T1-F1-5: Selecting hyundai-grandeur-gn7 + leather prioritizes leather care and renders https sources', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const grandeur = catalog.vehicles.find((v) => v.id === 'hyundai-grandeur-gn7');
    const leather = catalog.materials.find((m) => m.id === 'leather');
    expect(grandeur).toBeDefined();
    expect(leather).toBeDefined();
    if (!grandeur || !leather) return;

    const recs = await fetchRecommendations(request, grandeur.id, leather.id);
    const primary = recs.primaryShampoosOrCleaners.map(extractRecommendedProduct);
    expect(primary.length).toBeGreaterThanOrEqual(1);
    expect(primary.every((p) => p.category !== 'car_shampoo')).toBe(true);
    expect(primary.some((p) => p.category === 'leather_interior')).toBe(true);

    const firstLeather = mustFirst(primary, 'leather cleaner');

    await gotoWorkspace(page);
    await selectVehicle(page, grandeur);
    await selectMaterial(page, leather);

    await expect(page).toHaveURL(/vehicle=hyundai-grandeur-gn7/);
    await expect(page).toHaveURL(/material=leather/);
    const recsRegion = getRecommendationsRegion(page).first();
    await expect(
      recsRegion.getByText(new RegExp(escapeRegex(firstLeather.nameKo), 'i')).first(),
    ).toBeVisible();
    await expectValidExternalSources(recsRegion);
  });

  // ==========================================================================
  // F2: R2 Dual-Level Usage Guide (Summary + Detailed), Dilution & /products/[id]
  // ==========================================================================

  test('T1-F2-1: R2 Summary view displays wash sequence order and precautions for active product', async ({
    page,
    request,
  }) => {
    const recs = await fetchRecommendations(request, 'hyundai-ioniq-5', 'gloss-paint');
    const product = extractRecommendedProduct(
      mustFirst(recs.primaryShampoosOrCleaners, 'primary shampoo'),
    );

    await gotoWorkspace(page, {
      vehicle: 'hyundai-ioniq-5',
      material: 'gloss-paint',
      product: product.id,
    });
    await switchGuideTab(page, 'summary');
    const guideRegion = getGuideRegion(page).first();

    await expect(
      guideRegion.getByText(new RegExp(escapeRegex(product.usageSummary.washStage), 'i')).first(),
    ).toBeVisible();
    const firstQuickStep = mustFirst(product.usageSummary.quickSteps, 'quickStep');
    await expect(
      guideRegion.getByText(new RegExp(escapeRegex(firstQuickStep.slice(0, 12)), 'i')).first(),
    ).toBeVisible();
    const firstPrecaution = mustFirst(product.usageSummary.precautions, 'precaution');
    await expect(
      guideRegion.getByText(new RegExp(escapeRegex(firstPrecaution.slice(0, 12)), 'i')).first(),
    ).toBeVisible();
  });

  test('T1-F2-2: R2 Detailed guide displays dilution ratios, tool combos, and numbered step-by-step guide', async ({
    page,
    request,
  }) => {
    const recs = await fetchRecommendations(request, 'hyundai-avante-cn7', 'gloss-paint');
    const product = extractRecommendedProduct(
      mustFirst(recs.primaryShampoosOrCleaners, 'primary shampoo'),
    );

    await gotoWorkspace(page, {
      vehicle: 'hyundai-avante-cn7',
      material: 'gloss-paint',
      product: product.id,
    });
    await switchGuideTab(page, 'detail');
    const guideRegion = getGuideRegion(page).first();

    const firstRatio = mustFirst(product.usageDetail.dilutionRatios, 'dilutionRatio');
    const firstTool = mustFirst(product.usageDetail.toolCombinations, 'toolCombo');
    const firstStep = mustFirst(product.usageDetail.stepByStepGuide, 'stepByStepGuide');

    await expect(
      guideRegion.getByText(new RegExp(escapeRegex(firstRatio.ratioText), 'i')).first(),
    ).toBeVisible();
    await expect(
      guideRegion.getByText(new RegExp(escapeRegex(firstTool.name), 'i')).first(),
    ).toBeVisible();
    await expect(
      guideRegion.getByText(new RegExp(escapeRegex(firstStep.title), 'i')).first(),
    ).toBeVisible();
  });

  test('T1-F2-3: Interactive Dilution Calculator updates product ml proportionally when water volume changes', async ({
    page,
    request,
  }) => {
    const recs = await fetchRecommendations(request, 'hyundai-avante-cn7', 'gloss-paint');
    const allProducts = recs.allRecommended.map(extractRecommendedProduct);
    const selected = pickRatioProductAndOption(allProducts);
    expect(selected, 'Expected at least one 1:N ratio product').toBeDefined();
    if (!selected) return;

    const volumes = pickNonCollidingWaterVolumes(selected.ratio, 2);
    const vol1 = mustAt(volumes, 0, 'first dilution volume');
    const vol2 = mustAt(volumes, 1, 'second dilution volume');

    await gotoWorkspace(page, {
      vehicle: 'hyundai-avante-cn7',
      material: 'gloss-paint',
      product: selected.product.id,
    });
    await switchGuideTab(page, 'detail');

    const guideRegion = getGuideRegion(page).first();
    await ensureDilutionRatioSelected(guideRegion, selected.ratio, selected.isDefaultIndex);

    const volumeInput = getWaterVolumeInput(guideRegion);
    await expect(volumeInput).toBeVisible();

    await volumeInput.fill(String(vol1.waterMl));
    await expect(
      guideRegion.getByText(dilutionOutputRegex(vol1.expectedMl)).first(),
    ).toBeVisible();

    await volumeInput.fill(String(vol2.waterMl));
    await expect(
      guideRegion.getByText(dilutionOutputRegex(vol2.expectedMl)).first(),
    ).toBeVisible();
  });

  test('T1-F2-4: Clicking product detail link navigates to /products/[id] with complete R2 guide & badges', async ({
    page,
    request,
  }) => {
    const recs = await fetchRecommendations(request, 'hyundai-ioniq-5', 'matte-paint');
    const product = extractRecommendedProduct(
      mustFirst(recs.primaryShampoosOrCleaners, 'primary shampoo'),
    );

    await gotoWorkspace(page, {
      vehicle: 'hyundai-ioniq-5',
      material: 'matte-paint',
      product: product.id,
    });

    const guideRegion = getGuideRegion(page).first();
    const detailLink = guideRegion
      .locator(`a[href*="/products/${product.id}"]`)
      .or(guideRegion.getByRole('link', { name: /상세\s*페이지|전체\s*가이드|자세히|제품\s*상세/i }))
      .first();

    await expect(detailLink).toBeVisible();
    await detailLink.click();

    await expect(page).toHaveURL(new RegExp(`/products/${escapeRegex(product.id)}`));
    await expect(
      page.getByRole('heading', { name: new RegExp(escapeRegex(product.nameKo), 'i') }).first(),
    ).toBeVisible();
    await expect(page.getByText(new RegExp(escapeRegex(product.phLevel), 'i')).first()).toBeVisible();
    await expectValidExternalSources(page);
  });

  test('T1-F2-5: Selecting a different product card in R1 updates active R2 Usage Guide content', async ({
    page,
    request,
  }) => {
    const recs = await fetchRecommendations(request, 'hyundai-ioniq-5', 'gloss-paint');
    const products = recs.allRecommended.map(extractRecommendedProduct);
    expect(products.length).toBeGreaterThanOrEqual(2);
    const first = mustAt(products, 0, 'first product');
    const second = mustAt(products, 1, 'second product');

    await gotoWorkspace(page, {
      vehicle: 'hyundai-ioniq-5',
      material: 'gloss-paint',
      product: first.id,
    });

    const recsRegion = getRecommendationsRegion(page).first();
    const secondTrigger = recsRegion
      .getByRole('button', { name: new RegExp(escapeRegex(second.nameKo), 'i') })
      .or(recsRegion.locator(`a[href*="product=${second.id}"]`))
      .first();
    await expect(secondTrigger).toBeVisible();
    await secondTrigger.click();

    const guideRegion = getGuideRegion(page).first();
    const secondStep = mustFirst(second.usageSummary.quickSteps, 'second quick step');
    await expect(
      guideRegion.getByText(new RegExp(escapeRegex(secondStep.slice(0, 14)), 'i')).first(),
    ).toBeVisible();
  });

  // ==========================================================================
  // F3: R3 Same-Vehicle Popularity Rankings, Filtering & Deep Link
  // ==========================================================================

  test('T1-F3-1: Default vehicle workspace displays R3 popularity leaderboard with ranked entries', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const defaultVehicle = mustFirst(catalog.vehicles, 'default vehicle');
    const rankings = await fetchRankings(request, defaultVehicle.id);
    const firstRanked = extractRankedEntry(mustFirst(rankings.entries, 'top ranked entry'));

    await gotoWorkspace(page, { vehicle: defaultVehicle.id });
    const rankingsRegion = getRankingsRegion(page).first();
    await expect(rankingsRegion).toBeVisible();
    await expect(
      rankingsRegion.getByText(new RegExp(escapeRegex(firstRanked.productNameKo), 'i')).first(),
    ).toBeVisible();
    await expect(rankingsRegion.getByText(/1위|#1|TOP\s*1/i).first()).toBeVisible();
  });

  test('T1-F3-2: Switching vehicle updates R3 popularity rankings to vehicle-specific products', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const ioniq5 = catalog.vehicles.find((v) => v.id === 'hyundai-ioniq-5');
    const bmw5 = catalog.vehicles.find((v) => v.id === 'bmw-5-series');
    expect(ioniq5).toBeDefined();
    expect(bmw5).toBeDefined();
    if (!ioniq5 || !bmw5) return;

    const bmwRankings = await fetchRankings(request, bmw5.id);
    const bmwTop = extractRankedEntry(mustFirst(bmwRankings.entries, 'bmw top ranked'));

    await gotoWorkspace(page, { vehicle: ioniq5.id });
    await selectVehicle(page, bmw5);

    await expect(page).toHaveURL(/vehicle=bmw-5-series/);
    const rankingsRegion = getRankingsRegion(page).first();
    await expect(
      rankingsRegion.getByText(new RegExp(escapeRegex(bmwTop.productNameKo), 'i')).first(),
    ).toBeVisible();
  });

  test('T1-F3-3: Each R3 ranking entry displays usage metrics, owner consensus, and research sources', async ({
    page,
    request,
  }) => {
    const rankings = await fetchRankings(request, 'tesla-model-y');
    const top = extractRankedEntry(mustFirst(rankings.entries, 'model y top ranked'));

    await gotoWorkspace(page, { vehicle: 'tesla-model-y' });
    const rankingsRegion = getRankingsRegion(page).first();

    await expect(rankingsRegion.getByText(/%/).first()).toBeVisible();
    await expect(
      rankingsRegion.getByText(new RegExp(escapeRegex(top.ownerConsensus.slice(0, 14)), 'i')).first(),
    ).toBeVisible();
    await expectValidExternalSources(rankingsRegion);
  });

  test('T1-F3-4: Category filter chips filter R3 rankings and sync ?category= URL param; all restores', async ({
    page,
    request,
  }) => {
    const allRankings = await fetchRankings(request, 'bmw-5-series');
    const entries = allRankings.entries.map(extractRankedEntry);
    const targetCategory = mustFirst(entries, 'bmw entry').category;
    expect(targetCategory.length).toBeGreaterThan(0);

    const otherCategoryEntry = entries.find((e) => e.category !== targetCategory);
    expect(
      otherCategoryEntry,
      'Expected bmw-5-series rankings to span at least two categories to verify "all" restore',
    ).toBeDefined();
    if (!otherCategoryEntry) return;

    const filteredRankings = await fetchRankings(request, 'bmw-5-series', targetCategory);
    expect(filteredRankings.totalMatched).toBeGreaterThanOrEqual(1);

    await gotoWorkspace(page, { vehicle: 'bmw-5-series' });
    await filterRankingCategory(page, categoryLabelRegexFor(targetCategory));

    await expect(page).toHaveURL(new RegExp(`category=${escapeRegex(targetCategory)}`));
    const firstFiltered = extractRankedEntry(mustFirst(filteredRankings.entries, 'filtered entry'));
    const rankingsRegion = getRankingsRegion(page).first();
    await expect(
      rankingsRegion.getByText(new RegExp(escapeRegex(firstFiltered.productNameKo), 'i')).first(),
    ).toBeVisible();
    await expect(
      rankingsRegion.getByText(new RegExp(escapeRegex(otherCategoryEntry.productNameKo), 'i')),
    ).toHaveCount(0);

    await filterRankingCategory(page, categoryLabelRegexFor('all'));
    await expect(page).not.toHaveURL(new RegExp(`category=${escapeRegex(targetCategory)}`));
    await expect(
      rankingsRegion.getByText(new RegExp(escapeRegex(otherCategoryEntry.productNameKo), 'i')).first(),
    ).toBeVisible();
  });

  test('T1-F3-5: Clicking an R3 ranked entry guide link opens/navigates to its R2 usage guide', async ({
    page,
    request,
  }) => {
    const rankings = await fetchRankings(request, 'tesla-model-y');
    const top = extractRankedEntry(mustFirst(rankings.entries, 'top entry'));
    const product = await fetchProduct(request, top.productId);

    await gotoWorkspace(page, { vehicle: 'tesla-model-y' });
    const rankingsRegion = getRankingsRegion(page).first();

    const guideTrigger = rankingsRegion
      .locator(`a[href*="/products/${top.productId}"], a[href*="product=${top.productId}"]`)
      .or(
        rankingsRegion
          .locator('article, li, tr, div')
          .filter({ hasText: new RegExp(escapeRegex(top.productNameKo), 'i') })
          .getByRole('button', { name: /사용법|가이드|보기|선택/i }),
      )
      .first();

    await expect(guideTrigger).toBeVisible();
    await guideTrigger.click();
    await expect(
      page
        .getByText(new RegExp(escapeRegex(mustFirst(product.usageSummary.quickSteps).slice(0, 12)), 'i'))
        .first(),
    ).toBeVisible();
  });

  // ==========================================================================
  // F4: Stateless Zod-Validated API Route Contracts
  // ==========================================================================

  test('T1-F4-1: GET /api/health returns 200 with car_wash_guide service envelope', async ({
    request,
  }) => {
    const health = await fetchHealth(request);
    expect(health.ok).toBe(true);
    expect(health.service).toBe('car_wash_guide');
    expect(Date.parse(health.timestamp)).not.toBeNaN();
  });

  test('T1-F4-2: GET /api/catalog returns >= 115 unique vehicles (12 core + all 6 target brands) and 8 materials (4 core)', async ({
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    expect(catalog.vehicles.length).toBeGreaterThanOrEqual(115);
    expect(catalog.materials.length).toBe(8);

    const vehicleIds = new Set(catalog.vehicles.map((v) => v.id));
    expect(vehicleIds.size, 'Catalog vehicle IDs must be unique').toBe(catalog.vehicles.length);
    for (const expectedId of CORE_VEHICLE_IDS) {
      expect(vehicleIds.has(expectedId), `Missing core vehicle ${expectedId}`).toBe(true);
    }

    for (const brand of TARGET_6_BRANDS) {
      const brandCount = catalog.vehicles.filter((v) => v.brand === brand).length;
      expect(brandCount, `Target brand ${brand} must have >= 1 vehicle`).toBeGreaterThanOrEqual(1);
    }

    const materialIds = new Set(catalog.materials.map((m) => m.id));
    for (const expectedMat of ALL_MATERIAL_IDS) {
      expect(materialIds.has(expectedMat), `Missing material ${expectedMat}`).toBe(true);
    }

    const coreCount = catalog.materials.filter((m) => m.isCoreMaterial).length;
    expect(coreCount).toBe(4);
    const coreSet = new Set<string>(CORE_MATERIAL_IDS);
    for (const mat of catalog.materials) {
      expect(mat.isCoreMaterial, `isCoreMaterial mismatch for ${mat.id}`).toBe(coreSet.has(mat.id));
    }

    for (const vehicle of catalog.vehicles) {
      expect(vehicle.availableMaterials).toContain(vehicle.recommendedDefaultMaterial);
    }
  });

  test('T1-F4-3: GET /api/recommendations enforces compatibility and surfaces excludedWarnings on matte-paint', async ({
    request,
  }) => {
    const data = await fetchRecommendations(request, 'hyundai-ioniq-5', 'matte-paint');
    expect(data.vehicle.id).toBe('hyundai-ioniq-5');
    expect(data.material.id).toBe('matte-paint');
    expect(data.primaryShampoosOrCleaners.length).toBeGreaterThanOrEqual(1);
    expect(data.excludedWarnings.length).toBeGreaterThanOrEqual(1);

    const allRecs: WashProductDto[] = data.allRecommended.map(extractRecommendedProduct);
    for (const product of allRecs) {
      expect(product.compatibleMaterials.some((c) => c.materialId === 'matte-paint')).toBe(true);
      expect(product.incompatibleMaterials.some((i) => i.materialId === 'matte-paint')).toBe(false);
    }

    const excluded = data.excludedWarnings.map(extractExcludedNotice);
    expect(excluded.length).toBeGreaterThanOrEqual(1);
  });

  test('T1-F4-4: GET /api/products/[id] returns full R2 summary, detailed guide, and https sources', async ({
    request,
  }) => {
    const recs = await fetchRecommendations(request, 'tesla-model-y', 'ppf');
    const candidate = extractRecommendedProduct(
      mustFirst(recs.primaryShampoosOrCleaners, 'recommended candidate'),
    );
    const product = await fetchProduct(request, candidate.id);

    expect(product.id).toBe(candidate.id);
    expect(product.usageSummary.quickSteps.length).toBeGreaterThanOrEqual(1);
    expect(product.usageSummary.precautions.length).toBeGreaterThanOrEqual(1);
    expect(product.usageDetail.dilutionRatios.length).toBeGreaterThanOrEqual(1);
    expect(product.usageDetail.toolCombinations.length).toBeGreaterThanOrEqual(1);
    expect(product.usageDetail.stepByStepGuide.length).toBeGreaterThanOrEqual(1);
    expect(product.sources.length).toBeGreaterThanOrEqual(1);
  });

  test('T1-F4-5: GET /api/rankings returns sorted entries and re-indexes displayRank 1..N when filtered', async ({
    request,
  }) => {
    const full = await fetchRankings(request, 'tesla-model-y');
    const entries = full.entries.map(extractRankedEntry);
    expect(entries.length).toBeGreaterThanOrEqual(1);
    expect(full.totalMatched).toBe(entries.length);

    for (let i = 1; i < entries.length; i += 1) {
      const prev = mustAt(entries, i - 1);
      const curr = mustAt(entries, i);
      expect(curr.rank).toBeGreaterThanOrEqual(prev.rank);
    }

    const filterCat = mustFirst(entries, 'tesla ranking entry').category;
    const filtered = await fetchRankings(request, 'tesla-model-y', filterCat);
    const filteredEntries = filtered.entries.map(extractRankedEntry);
    expect(filtered.categoryFilter).toBe(filterCat);
    expect(filtered.totalMatched).toBe(filteredEntries.length);

    filteredEntries.forEach((entry, idx) => {
      expect(entry.displayRank).toBe(idx + 1);
    });
  });

  // ==========================================================================
  // F5: Responsive Layout, Semantic Accessibility & Keyboard Navigation
  // ==========================================================================

  test('T1-F5-1: Desktop (1440x900) workspace renders without horizontal overflow or console errors', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoWorkspace(page);
    await expectNoHorizontalOverflow(page);
  });

  test('T1-F5-2: Mobile (375x812) workspace renders without horizontal overflow and controls stay clickable', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await gotoWorkspace(page);
    await expectNoHorizontalOverflow(page);
    await expect(page.getByRole('heading').first()).toBeVisible();
  });

  test('T1-F5-3: Mobile (375x812) /products/[id] renders full R2 guide without horizontal overflow', async ({
    page,
    request,
  }) => {
    const recs = await fetchRecommendations(request, 'hyundai-ioniq-5', 'gloss-paint');
    const first = extractRecommendedProduct(mustFirst(recs.allRecommended, 'recommended product'));

    await page.setViewportSize({ width: 375, height: 812 });
    await gotoProductDetail(page, first.id);
    await expectNoHorizontalOverflow(page);
    await expect(
      page.getByRole('heading', { name: new RegExp(escapeRegex(first.nameKo), 'i') }).first(),
    ).toBeVisible();
  });

  test('T1-F5-4: Semantic landmarks and accessible names exist on / and /products/[id]', async ({
    page,
    request,
  }) => {
    const recs = await fetchRecommendations(request, 'hyundai-avante-cn7', 'gloss-paint');
    const first = extractRecommendedProduct(mustFirst(recs.allRecommended, 'recommended product'));

    await gotoWorkspace(page);
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    await gotoProductDetail(page, first.id);
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('T1-F5-5: Keyboard navigation can focus and activate interactive controls without focus traps', async ({
    page,
  }) => {
    await gotoWorkspace(page, { vehicle: 'hyundai-ioniq-5', material: 'gloss-paint' });
    await page.keyboard.press('Tab');
    const activeTag = await page.evaluate(() => document.activeElement?.tagName ?? '');
    expect(['A', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA']).toContain(activeTag);

    // Activate material button via keyboard Enter and verify URL state transition
    // (OEM color swatches also carry a 무광 badge, so target the material tablist)
    const matteButton = page
      .getByRole('tablist', { name: '내·외장 재질 선택' })
      .getByRole('tab', { name: /무광|Matte/i })
      .first();
    await expect(matteButton).toBeVisible();
    await matteButton.focus();
    await expect(matteButton).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/material=matte-paint/);

    // Activate R2 Detail tab/button via keyboard Enter and verify Detailed guide content renders
    const guideRegion = getGuideRegion(page).first();
    const detailTab = guideRegion
      .getByRole('tab', { name: /상세\s*가이드|상세\s*안내|상세|detail/i })
      .or(guideRegion.getByRole('button', { name: /상세\s*가이드|상세\s*안내|상세|detail/i }))
      .first();
    await expect(detailTab).toBeVisible();
    await detailTab.focus();
    await expect(detailTab).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(
      guideRegion.getByText(/희석\s*비율|도구\s*조합|단계별/i).first(),
    ).toBeVisible();
  });
});
