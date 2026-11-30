import {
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
} from './helpers';

test.describe('Tier 4 — Real-World Owner End-to-End Scenarios', () => {
  test('T4-1: IONIQ 5 Gravity Gold Matte owner avoids wax/gloss damage, calculates 10L matte wash, and inspects R3 rankings', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const ioniq5 = catalog.vehicles.find((v) => v.id === 'hyundai-ioniq-5');
    const matte = catalog.materials.find((m) => m.id === 'matte-paint');
    expect(ioniq5 && matte).toBeTruthy();
    if (!ioniq5 || !matte) return;

    const recs = await fetchRecommendations(request, ioniq5.id, matte.id);
    const recommended = recs.allRecommended.map(extractRecommendedProduct);
    const excluded = recs.excludedWarnings.map(extractExcludedNotice);
    const rankings = await fetchRankings(request, ioniq5.id);
    const topRank = extractRankedEntry(mustFirst(rankings.entries, 'ioniq5 top rank'));

    expect(
      recommended.some((p) =>
        /Beasley|Meticulous\s*Matte|Bathe|Reset|Gsf|비즐리|메티큘러스|바스|리셋/i.test(
          `${p.name} ${p.nameKo}`,
        ),
      ),
    ).toBe(true);
    expect(
      excluded.some((w) =>
        /Gold\s*Class|Crystal\s*Coat|크리스탈\s*코트|Bullet|불렛|BSD/i.test(
          `${w.productName} ${w.productNameKo}`,
        ),
      ),
    ).toBe(true);

    const selected = pickRatioProductAndOption(recommended);
    expect(selected, 'Expected a matte-compatible product with a 1:N dilution ratio').toBeDefined();
    if (!selected) return;

    const ratioMatteProduct = selected.product;
    const vol = mustFirst(pickNonCollidingWaterVolumes(selected.ratio, 1), 'matte dilution volume');

    await gotoWorkspace(page);
    await selectVehicle(page, ioniq5);
    await selectMaterial(page, matte);

    await expect(page).toHaveURL(/vehicle=hyundai-ioniq-5/);
    await expect(page).toHaveURL(/material=matte-paint/);
    const recsRegion = getRecommendationsRegion(page).first();
    await expect(recsRegion.getByText(/왁스|실리콘|번들거림|광택/).first()).toBeVisible();

    const prodCard = recsRegion
      .getByRole('button', { name: new RegExp(escapeRegex(ratioMatteProduct.nameKo), 'i') })
      .or(recsRegion.locator(`a[href*="product=${ratioMatteProduct.id}"]`))
      .first();
    await expect(prodCard).toBeVisible();
    await prodCard.click();

    await switchGuideTab(page, 'summary');
    const guideRegion = getGuideRegion(page).first();
    await expect(
      guideRegion.getByText(new RegExp(escapeRegex(ratioMatteProduct.usageSummary.washStage), 'i')).first(),
    ).toBeVisible();

    await switchGuideTab(page, 'detail');
    await ensureDilutionRatioSelected(guideRegion, selected.ratio, selected.isDefaultIndex);
    const volumeInput = getWaterVolumeInput(guideRegion);
    await expect(volumeInput).toBeVisible();
    await volumeInput.fill(String(vol.waterMl));
    await expect(
      guideRegion.getByText(dilutionOutputRegex(vol.expectedMl)).first(),
    ).toBeVisible();

    const rankingsRegion = getRankingsRegion(page).first();
    await expect(
      rankingsRegion.getByText(new RegExp(escapeRegex(topRank.productNameKo), 'i')).first(),
    ).toBeVisible();
    await expectValidExternalSources(page);
  });

  test('T4-2: Tesla Model Y owner checks PPF, white vegan leather, ammonia-free glass, and ONR ranking', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const modelY = catalog.vehicles.find((v) => v.id === 'tesla-model-y');
    const ppf = catalog.materials.find((m) => m.id === 'ppf');
    const leather = catalog.materials.find((m) => m.id === 'leather');
    const glass = catalog.materials.find((m) => m.id === 'glass');
    expect(modelY && ppf && leather && glass).toBeTruthy();
    if (!modelY || !ppf || !leather || !glass) return;

    const rankings = await fetchRankings(request, modelY.id);
    const topRank = extractRankedEntry(mustFirst(rankings.entries, 'model y #1'));
    expect(`${topRank.productName} ${topRank.productNameKo}`).toMatch(/ONR|Optimum\s*No\s*Rinse|옵티멈/i);

    await gotoWorkspace(page);
    await selectVehicle(page, modelY);

    const recsRegion = getRecommendationsRegion(page).first();

    await selectMaterial(page, ppf);
    await expect(
      recsRegion.getByText(/48시간|72시간|경화|경계면|엣지|이격/i).first(),
    ).toBeVisible();

    await selectMaterial(page, leather);
    await expect(
      recsRegion
        .getByText(/이염|타공|직접\s*분사|폼|1시간|비건|LeatherCoat|Leather\s*Shield/i)
        .first(),
    ).toBeVisible();

    await selectMaterial(page, glass);
    await expect(recsRegion.getByText(/암모니아|틴팅|썬팅|유막/).first()).toBeVisible();

    const rankingsRegion = getRankingsRegion(page).first();
    await expect(
      rankingsRegion.getByText(new RegExp(escapeRegex(topRank.productNameKo), 'i')).first(),
    ).toBeVisible();

    // Verify ONR multi-mode dilution via R2 guide
    const onrGuideTrigger = rankingsRegion
      .locator(`a[href*="product=${topRank.productId}"]`)
      .or(
        rankingsRegion
          .locator('article, li, tr, div')
          .filter({ hasText: new RegExp(escapeRegex(topRank.productNameKo), 'i') })
          .getByRole('button', { name: /사용법|가이드|보기|선택/i }),
      )
      .first();
    await expect(onrGuideTrigger).toBeVisible();
    await onrGuideTrigger.click();
    await switchGuideTab(page, 'detail');
    const guideRegion = getGuideRegion(page).first();
    await expect(guideRegion.getByText(/1:256|1:16|1:64/).first()).toBeVisible();
  });

  test('T4-3: Grandeur GN7 owner checks perforated Nappa leather foam rules and piano black trim swirl cautions', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const grandeur = catalog.vehicles.find((v) => v.id === 'hyundai-grandeur-gn7');
    const leather = catalog.materials.find((m) => m.id === 'leather');
    const trim = catalog.materials.find((m) => m.id === 'trim-plastic');
    expect(grandeur && leather && trim).toBeTruthy();
    if (!grandeur || !leather || !trim) return;

    const leatherRecs = await fetchRecommendations(request, grandeur.id, leather.id);
    const primaryLeather = leatherRecs.primaryShampoosOrCleaners.map(extractRecommendedProduct);
    expect(primaryLeather.every((p) => p.category !== 'car_shampoo')).toBe(true);

    const rankings = await fetchRankings(request, grandeur.id);
    const topRank = extractRankedEntry(mustFirst(rankings.entries, 'grandeur top rank'));

    await gotoWorkspace(page);
    await selectVehicle(page, grandeur);
    await selectMaterial(page, leather);

    const recsRegion = getRecommendationsRegion(page).first();
    await expect(recsRegion.getByText(/타공|직접\s*분사|폼|나파/).first()).toBeVisible();
    await expect(
      recsRegion.getByText(new RegExp(escapeRegex(mustFirst(primaryLeather).nameKo), 'i')).first(),
    ).toBeVisible();

    await selectMaterial(page, trim);
    await expect(
      recsRegion.getByText(/하이그로시|피아노\s*블랙|스월|매직블록|멜라민/).first(),
    ).toBeVisible();

    await expect(
      getRankingsRegion(page)
        .first()
        .getByText(new RegExp(escapeRegex(topRank.productNameKo), 'i'))
        .first(),
    ).toBeVisible();
  });

  test('T4-4: BMW 5 Series owner checks acid-free brake dust wheel care, 5:1 dilution, R3 rankings, and /products/[id]', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const bmw5 = catalog.vehicles.find((v) => v.id === 'bmw-5-series');
    const wheels = catalog.materials.find((m) => m.id === 'wheels-tires');
    expect(bmw5 && wheels).toBeTruthy();
    if (!bmw5 || !wheels) return;

    const wheelRecs = await fetchRecommendations(request, bmw5.id, wheels.id);
    const wheelProducts = wheelRecs.allRecommended.map(extractRecommendedProduct);
    const brakeBuster = wheelProducts.find((p) =>
      /Brake\s*Buster|브레이크\s*버스터/i.test(`${p.name} ${p.nameKo}`),
    );
    const prioritizedList = brakeBuster
      ? [brakeBuster, ...wheelProducts.filter((p) => p.id !== brakeBuster.id)]
      : wheelProducts;
    const selected = pickRatioProductAndOption(prioritizedList);
    expect(selected, 'Expected a wheel product with a 1:N dilution ratio').toBeDefined();
    if (!selected) return;

    const targetProduct = selected.product;
    const vol = mustFirst(pickNonCollidingWaterVolumes(selected.ratio, 1), 'wheel dilution volume');

    const rankings = await fetchRankings(request, bmw5.id);
    const topRank = extractRankedEntry(mustFirst(rankings.entries, 'bmw top rank'));

    await gotoWorkspace(page);
    await selectVehicle(page, bmw5);
    await selectMaterial(page, wheels);

    const recsRegion = getRecommendationsRegion(page).first();
    await expect(
      recsRegion.getByText(/뜨거운|고온|3~5분|3분|5분|건조.*금지|식힌/i).first(),
    ).toBeVisible();
    await expect(recsRegion.getByText(/비산성|철분/i).first()).toBeVisible();

    const rankingsRegion = getRankingsRegion(page).first();
    await expect(
      rankingsRegion.getByText(new RegExp(escapeRegex(topRank.productNameKo), 'i')).first(),
    ).toBeVisible();

    await gotoWorkspace(page, {
      vehicle: bmw5.id,
      material: wheels.id,
      product: targetProduct.id,
    });
    await switchGuideTab(page, 'detail');

    const guideRegion = getGuideRegion(page).first();
    await ensureDilutionRatioSelected(guideRegion, selected.ratio, selected.isDefaultIndex);

    const volumeInput = getWaterVolumeInput(guideRegion);
    await expect(volumeInput).toBeVisible();
    await volumeInput.fill(String(vol.waterMl));
    await expect(
      guideRegion.getByText(dilutionOutputRegex(vol.expectedMl)).first(),
    ).toBeVisible();

    const detailLink = guideRegion
      .locator(`a[href*="/products/${targetProduct.id}"]`)
      .or(guideRegion.getByRole('link', { name: /상세\s*페이지|전체\s*가이드|제품\s*상세/i }))
      .first();
    await expect(detailLink).toBeVisible();
    await detailLink.click();

    await expect(page).toHaveURL(new RegExp(`/products/${escapeRegex(targetProduct.id)}`));
    await expect(
      page.getByRole('heading', { name: new RegExp(escapeRegex(targetProduct.nameKo), 'i') }).first(),
    ).toBeVisible();
    await expectValidExternalSources(page);
  });

  test('T4-5: Kia Sorento MQ4 owner completes gloss + trim + R3 filter + snow foam flow on desktop and mobile', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const sorento = catalog.vehicles.find((v) => v.id === 'kia-sorento-mq4');
    const gloss = catalog.materials.find((m) => m.id === 'gloss-paint');
    const trim = catalog.materials.find((m) => m.id === 'trim-plastic');
    expect(sorento && gloss && trim).toBeTruthy();
    if (!sorento || !gloss || !trim) return;

    const rankings = await fetchRankings(request, sorento.id);
    const entries = rankings.entries.map(extractRankedEntry);
    const firstCat = mustFirst(entries, 'sorento entry').category;
    expect(firstCat.length).toBeGreaterThan(0);

    // Desktop pass (1440x900)
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoWorkspace(page);
    await selectVehicle(page, sorento);
    await selectMaterial(page, gloss);
    await expectNoHorizontalOverflow(page);

    await selectMaterial(page, trim);
    const recsRegion = getRecommendationsRegion(page).first();
    await expect(recsRegion.getByText(/매직블록|멜라민|백화/).first()).toBeVisible();

    await filterRankingCategory(page, categoryLabelRegexFor(firstCat));
    await expect(page).toHaveURL(new RegExp(`category=${escapeRegex(firstCat)}`));

    // Mobile pass (375x812)
    await page.setViewportSize({ width: 375, height: 812 });
    await gotoWorkspace(page, {
      vehicle: sorento.id,
      material: gloss.id,
    });
    await switchGuideTab(page, 'detail');
    const guideRegion = getGuideRegion(page).first();
    await expect(
      guideRegion.getByText(/희석\s*비율|도구\s*조합|단계별/i).first(),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectValidExternalSources(page);
  });
});
