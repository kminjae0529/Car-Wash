import {
  categoryLabelRegexFor,
  dilutionOutputRegex,
  ensureDilutionRatioSelected,
  escapeRegex,
  expect,
  expectNoHorizontalOverflow,
  expectValidExternalSources,
  extractRankedEntry,
  extractRecommendedProduct,
  fetchCatalog,
  fetchProduct,
  fetchRankings,
  fetchRecommendations,
  filterRankingCategory,
  getGuideRegion,
  getRankingsRegion,
  getRecommendationsRegion,
  getWaterVolumeInput,
  gotoWorkspace,
  mustFirst,
  pickNonCollidingWaterVolumes,
  pickRatioProductAndOption,
  selectMaterial,
  selectVehicle,
  switchGuideTab,
  test,
  type NormalizedRankedEntry,
  type WashProductDto,
} from './helpers';

test.describe('Tier 3 — Cross-Feature Pairwise Combinations', () => {
  test('T3-1 (F1 x F3): Vehicle and material switch simultaneously updates R1, warnings, R3 rankings, and URL', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const ioniq5 = catalog.vehicles.find((v) => v.id === 'hyundai-ioniq-5');
    const bmw5 = catalog.vehicles.find((v) => v.id === 'bmw-5-series');
    const matte = catalog.materials.find((m) => m.id === 'matte-paint');
    const wheels = catalog.materials.find((m) => m.id === 'wheels-tires');
    expect(ioniq5 && bmw5 && matte && wheels).toBeTruthy();
    if (!ioniq5 || !bmw5 || !matte || !wheels) return;

    const ioniqRecs = await fetchRecommendations(request, ioniq5.id, matte.id);
    const ioniqTopRank = extractRankedEntry(
      mustFirst((await fetchRankings(request, ioniq5.id)).entries, 'ioniq5 top rank'),
    );
    const bmwRecs = await fetchRecommendations(request, bmw5.id, wheels.id);
    const bmwPrimary = extractRecommendedProduct(
      mustFirst(bmwRecs.primaryShampoosOrCleaners, 'bmw wheel primary'),
    );
    const bmwTopRank = extractRankedEntry(
      mustFirst((await fetchRankings(request, bmw5.id)).entries, 'bmw top rank'),
    );

    await gotoWorkspace(page, { vehicle: ioniq5.id, material: matte.id });
    const ioniqPrimary = extractRecommendedProduct(
      mustFirst(ioniqRecs.primaryShampoosOrCleaners, 'ioniq primary'),
    );
    const recsRegion = getRecommendationsRegion(page).first();
    await expect(
      recsRegion.getByText(new RegExp(escapeRegex(ioniqPrimary.nameKo), 'i')).first(),
    ).toBeVisible();
    await expect(
      getRankingsRegion(page)
        .first()
        .getByText(new RegExp(escapeRegex(ioniqTopRank.productNameKo), 'i'))
        .first(),
    ).toBeVisible();

    await selectVehicle(page, bmw5);
    await selectMaterial(page, wheels);

    await expect(page).toHaveURL(/vehicle=bmw-5-series/);
    await expect(page).toHaveURL(/material=wheels-tires/);
    await expect(
      recsRegion.getByText(new RegExp(escapeRegex(bmwPrimary.nameKo), 'i')).first(),
    ).toBeVisible();
    await expect(
      recsRegion.getByText(/뜨거운|고온|3~5분|3분|5분|건조.*금지|식힌/i).first(),
    ).toBeVisible();
    await expect(recsRegion.getByText(/비산성|철분/i).first()).toBeVisible();
    await expect(
      getRankingsRegion(page)
        .first()
        .getByText(new RegExp(escapeRegex(bmwTopRank.productNameKo), 'i'))
        .first(),
    ).toBeVisible();
  });

  test('T3-2 (F3 x F2): R3 filter -> select ranked product -> R2 Detailed dilution -> /products/[id] parity', async ({
    page,
    request,
  }) => {
    const rankings = await fetchRankings(request, 'kia-sorento-mq4');
    const entries = rankings.entries.map(extractRankedEntry);
    expect(entries.length).toBeGreaterThanOrEqual(1);

    const entryByProductId = new Map<string, NormalizedRankedEntry>();
    const rankedProducts: WashProductDto[] = [];
    for (const entry of entries) {
      const prod = await fetchProduct(request, entry.productId);
      rankedProducts.push(prod);
      entryByProductId.set(prod.id, entry);
    }

    const selected = pickRatioProductAndOption(rankedProducts);
    expect(selected, 'Expected a ranked Sorento product with a 1:N dilution ratio').toBeDefined();
    if (!selected) return;

    const chosenProduct = selected.product;
    const chosenEntry = entryByProductId.get(chosenProduct.id);
    expect(chosenEntry).toBeDefined();
    if (!chosenEntry) return;
    expect(chosenEntry.category.length).toBeGreaterThan(0);

    const vol = mustFirst(pickNonCollidingWaterVolumes(selected.ratio, 1), 'non-colliding volume');

    await gotoWorkspace(page, { vehicle: 'kia-sorento-mq4' });
    await filterRankingCategory(page, categoryLabelRegexFor(chosenEntry.category));
    await expect(page).toHaveURL(new RegExp(`category=${escapeRegex(chosenEntry.category)}`));

    const rankingsRegion = getRankingsRegion(page).first();
    const guideTrigger = rankingsRegion
      .locator(`a[href*="product=${chosenProduct.id}"]`)
      .or(
        rankingsRegion
          .locator('article, li, tr, div')
          .filter({ hasText: new RegExp(escapeRegex(chosenProduct.nameKo), 'i') })
          .getByRole('button', { name: /사용법|가이드|보기|선택/i }),
      )
      .first();

    await expect(
      guideTrigger,
      `Expected R3 guide trigger for ${chosenProduct.nameKo} to be visible`,
    ).toBeVisible();
    await guideTrigger.click();

    await switchGuideTab(page, 'detail');
    const guideRegion = getGuideRegion(page).first();
    await ensureDilutionRatioSelected(guideRegion, selected.ratio, selected.isDefaultIndex);

    const input = getWaterVolumeInput(guideRegion);
    await expect(input).toBeVisible();
    await input.fill(String(vol.waterMl));
    await expect(
      guideRegion.getByText(dilutionOutputRegex(vol.expectedMl)).first(),
    ).toBeVisible();

    const detailLink = guideRegion
      .locator(`a[href*="/products/${chosenProduct.id}"]`)
      .or(guideRegion.getByRole('link', { name: /상세\s*페이지|전체\s*가이드|제품\s*상세/i }))
      .first();
    await expect(detailLink).toBeVisible();
    await detailLink.click();

    await expect(page).toHaveURL(new RegExp(`/products/${escapeRegex(chosenProduct.id)}`));
    await expect(
      page.getByRole('heading', { name: new RegExp(escapeRegex(chosenProduct.nameKo), 'i') }).first(),
    ).toBeVisible();
    const stepOne = mustFirst(chosenProduct.usageDetail.stepByStepGuide, 'step 1');
    await expect(
      page.getByText(new RegExp(escapeRegex(stepOne.title), 'i')).first(),
    ).toBeVisible();
  });

  test('T3-3 (F1 x F2): Switching gloss-paint to matte-paint on genesis-gv70 updates R1 products and R2 precautions', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const gloss = catalog.materials.find((m) => m.id === 'gloss-paint');
    const matte = catalog.materials.find((m) => m.id === 'matte-paint');
    expect(gloss && matte).toBeTruthy();
    if (!gloss || !matte) return;

    const matteRecs = await fetchRecommendations(request, 'genesis-gv70', 'matte-paint');
    const mattePrimary = extractRecommendedProduct(
      mustFirst(matteRecs.primaryShampoosOrCleaners, 'gv70 matte primary'),
    );

    await gotoWorkspace(page, { vehicle: 'genesis-gv70', material: 'gloss-paint' });
    await selectMaterial(page, matte);

    await expect(page).toHaveURL(/material=matte-paint/);
    const recsRegion = getRecommendationsRegion(page).first();
    await expect(
      recsRegion.getByText(new RegExp(escapeRegex(mattePrimary.nameKo), 'i')).first(),
    ).toBeVisible();

    await switchGuideTab(page, 'summary');
    const guideRegion = getGuideRegion(page).first();
    const firstPrecaution = mustFirst(mattePrimary.usageSummary.precautions, 'matte precaution');
    await expect(
      guideRegion.getByText(new RegExp(escapeRegex(firstPrecaution.slice(0, 12)), 'i')).first(),
    ).toBeVisible();
  });

  test('T3-4 (F4 x UI Parity): API payloads for tesla-model-y + ppf match rendered R1, R2, and R3 UI', async ({
    page,
    request,
  }) => {
    const recs = await fetchRecommendations(request, 'tesla-model-y', 'ppf');
    const rankings = await fetchRankings(request, 'tesla-model-y');
    const primary = extractRecommendedProduct(
      mustFirst(recs.primaryShampoosOrCleaners, 'model y ppf primary'),
    );
    const productDetail = await fetchProduct(request, primary.id);
    const topRanked = extractRankedEntry(mustFirst(rankings.entries, 'model y top ranked'));

    await gotoWorkspace(page, {
      vehicle: 'tesla-model-y',
      material: 'ppf',
      product: primary.id,
    });

    const recsRegion = getRecommendationsRegion(page).first();
    await expect(
      recsRegion.getByText(new RegExp(escapeRegex(primary.nameKo), 'i')).first(),
    ).toBeVisible();

    const guideRegion = getGuideRegion(page).first();
    await expect(
      guideRegion.getByText(new RegExp(escapeRegex(productDetail.usageSummary.washStage), 'i')).first(),
    ).toBeVisible();

    await switchGuideTab(page, 'detail');
    const firstTool = mustFirst(productDetail.usageDetail.toolCombinations, 'tool');
    await expect(
      guideRegion.getByText(new RegExp(escapeRegex(firstTool.name), 'i')).first(),
    ).toBeVisible();

    const rankingsRegion = getRankingsRegion(page).first();
    await expect(
      rankingsRegion.getByText(new RegExp(escapeRegex(topRanked.productNameKo), 'i')).first(),
    ).toBeVisible();
    await expect(
      rankingsRegion.getByText(new RegExp(`${topRanked.usageSharePercent}`)).first(),
    ).toBeVisible();
  });

  test('T3-5 (F5 x F1/F2/F3): Mobile 375x812 pairwise flow on kia-ev6 + alcantara with zero overflow', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    const catalog = await fetchCatalog(request);
    const ev6 = catalog.vehicles.find((v) => v.id === 'kia-ev6');
    const alcantara = catalog.materials.find((m) => m.id === 'alcantara');
    expect(ev6 && alcantara).toBeTruthy();
    if (!ev6 || !alcantara) return;

    const recs = await fetchRecommendations(request, ev6.id, alcantara.id);
    const primary = extractRecommendedProduct(
      mustFirst(recs.primaryShampoosOrCleaners, 'ev6 alcantara primary'),
    );

    await gotoWorkspace(page);
    await selectVehicle(page, ev6);
    await selectMaterial(page, alcantara);

    await expect(page).toHaveURL(/vehicle=kia-ev6/);
    await expect(page).toHaveURL(/material=alcantara/);
    const recsRegion = getRecommendationsRegion(page).first();
    await expect(recsRegion.getByText(/포화|직분사|브러싱|결/).first()).toBeVisible();
    await expect(
      recsRegion.getByText(new RegExp(escapeRegex(primary.nameKo), 'i')).first(),
    ).toBeVisible();

    await switchGuideTab(page, 'detail');
    const guideRegion = getGuideRegion(page).first();
    const firstTool = mustFirst(primary.usageDetail.toolCombinations, 'alcantara tool');
    await expect(
      guideRegion.getByText(new RegExp(escapeRegex(firstTool.name), 'i')).first(),
    ).toBeVisible();
    await expectValidExternalSources(page);
    await filterRankingCategory(page, categoryLabelRegexFor('all'));
    await expectNoHorizontalOverflow(page);
  });
});
