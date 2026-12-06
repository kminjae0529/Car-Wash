import {
  TARGET_6_BRANDS,
  cssLuminance,
  expect,
  fetchCatalog,
  installNoPaidApiGuard,
  isApiErrorBody,
  mustFirst,
  parseCssRgb,
  parseJsonResponse,
  readStageVisualSignature,
  rgbDistance,
  selectVehicleViaQuickJump,
  test,
  waitForInitialSwatchVisualReady,
  waitForStageVisualReady,
  waitForSwatchChangeSettled,
  type StageVisualSignature,
} from './helpers';

test.describe('Tier 2 — Recolor Boundaries, Studio3D/VR360 Switching, Search & API Validation', () => {
  test('T2-RECOLOR-1: Extreme color boundaries (White, Black, Silver/Grey, Matte 무광, Chromatic) render cleanly and shift RGB on contrasting paints', async ({
    page,
  }) => {
    const guard = installNoPaidApiGuard(page);
    await page.goto('/?vehicle=hyundai-ioniq-5&tab=home', { waitUntil: 'domcontentloaded' });
    await page.getByTestId('toggle-car-editor-btn').click();

    const panel = page.getByTestId('car-state-editor-panel');
    await expect(panel).toBeVisible();

    const swatches = panel.locator('[data-testid^="color-swatch-"]');
    const count = await swatches.count();
    expect(count).toBeGreaterThanOrEqual(4);

    // Ensure at least one matte swatch exists on IONIQ 5 (or verify matte badge handling)
    const matteSwatch = swatches.filter({ hasText: '무광' }).first();
    expect(await matteSwatch.count(), 'Expected a 무광 swatch on hyundai-ioniq-5').toBeGreaterThanOrEqual(1);

    let brightWhiteSample: StageVisualSignature | null = null;
    let darkBlackSample: StageVisualSignature | null = null;
    let prevCssRgb: readonly [number, number, number] | null = null;
    let prevIsMatte = false;
    const ioniqSamples: Array<{
      index: number;
      cssRgb: readonly [number, number, number] | null;
      renderedRgb: readonly [number, number, number];
    }> = [];

    for (let i = 0; i < count; i += 1) {
      const swatch = swatches.nth(i);
      const cssBg = await swatch
        .locator('span')
        .first()
        .evaluate((el) => window.getComputedStyle(el).backgroundColor);
      const parsedCss = parseCssRgb(cssBg);
      const curIsMatte = (await swatch.innerText()).includes('무광');
      const wasSelected = (await swatch.getAttribute('aria-pressed')) === 'true';

      let current: StageVisualSignature;
      if (wasSelected) {
        current = await waitForInitialSwatchVisualReady(page, {
          swatchCssRgb: parsedCss,
          isMatte: curIsMatte,
        });
      } else {
        const prevSnap = await readStageVisualSignature(page);
        await swatch.click();
        await expect(swatch).toHaveAttribute('aria-pressed', 'true');
        current = await waitForSwatchChangeSettled(page, prevSnap, {
          prevCssRgb,
          curCssRgb: parsedCss,
          prevIsMatte,
          curIsMatte,
        });
      }

      expect(current.ready).toBe(true);
      expect(current.nonTransparentCount).toBeGreaterThan(0);

      ioniqSamples.push({
        index: i,
        cssRgb: parsedCss,
        renderedRgb: [current.avgR, current.avgG, current.avgB],
      });

      if (parsedCss) {
        const lum = 0.299 * parsedCss[0] + 0.587 * parsedCss[1] + 0.114 * parsedCss[2];
        if (lum >= 200 && !brightWhiteSample) {
          brightWhiteSample = current;
        } else if (lum <= 55 && !darkBlackSample) {
          darkBlackSample = current;
        }
      }

      prevCssRgb = parsedCss;
      prevIsMatte = curIsMatte;
    }

    if (brightWhiteSample && darkBlackSample) {
      const renderedDist = rgbDistance(
        [brightWhiteSample.avgR, brightWhiteSample.avgG, brightWhiteSample.avgB],
        [darkBlackSample.avgR, darkBlackSample.avgG, darkBlackSample.avgB],
      );
      expect(
        renderedDist,
        `Contrasting white vs black swatches must produce distinct rendered RGB (dist=${renderedDist.toFixed(2)})`,
      ).toBeGreaterThan(6);
    }

    const firstIoniq = ioniqSamples[0];
    if (firstIoniq?.cssRgb) {
      for (let k = 1; k < ioniqSamples.length; k += 1) {
        const sk = ioniqSamples[k];
        if (!sk?.cssRgb) continue;
        const cssDist = rgbDistance(firstIoniq.cssRgb, sk.cssRgb);
        const visDist = rgbDistance(firstIoniq.renderedRgb, sk.renderedRgb);
        const maxLum = Math.max(
          cssLuminance(firstIoniq.cssRgb),
          cssLuminance(sk.cssRgb),
        );
        if (cssDist > 150) {
          expect(
            visDist,
            `hyundai-ioniq-5 swatch[${sk.index}] failed to differentiate rendered RGB from swatch[0] (visDist=${visDist.toFixed(2)})`,
          ).toBeGreaterThan(7);
        } else if (cssDist > 125 || (cssDist > 90 && maxLum >= 0.42)) {
          expect(
            visDist,
            `hyundai-ioniq-5 swatch[${sk.index}] failed to differentiate rendered RGB from swatch[0] (visDist=${visDist.toFixed(2)})`,
          ).toBeGreaterThan(5);
        } else if (cssDist > 90) {
          expect(
            visDist,
            `hyundai-ioniq-5 dark-to-dark-grey swatch[${sk.index}] failed to differentiate rendered RGB from swatch[0] (visDist=${visDist.toFixed(2)})`,
          ).toBeGreaterThan(2.2);
        }
      }
    }

    // Also test a silver/grey-base vehicle transition between contrasting paints
    await selectVehicleViaQuickJump(page, 'bmw-5-series');
    await expect(page.locator('select[name="vehicleId"]').first()).toHaveValue('bmw-5-series');
    await expect(panel).toContainText('5시리즈 출시 순정 색상 (');
    const bmwSwatches = panel.locator('[data-testid^="color-swatch-"]');
    const bmwCount = await bmwSwatches.count();
    expect(bmwCount).toBeGreaterThanOrEqual(2);

    let bmwPrevCss: readonly [number, number, number] | null = null;
    let bmwPrevMatte = false;
    const bmwSamples: Array<{
      cssRgb: readonly [number, number, number] | null;
      renderedRgb: readonly [number, number, number];
    }> = [];

    for (let i = 0; i < bmwCount; i += 1) {
      const sw = bmwSwatches.nth(i);
      const cssBg = await sw
        .locator('span')
        .first()
        .evaluate((el) => window.getComputedStyle(el).backgroundColor);
      const curCss = parseCssRgb(cssBg);
      const curMatte = (await sw.innerText()).includes('무광');
      const wasSelected = (await sw.getAttribute('aria-pressed')) === 'true';

      let sig: StageVisualSignature;
      if (wasSelected) {
        sig = await waitForInitialSwatchVisualReady(page, {
          swatchCssRgb: curCss,
          isMatte: curMatte,
        });
      } else {
        const prevSnap = await readStageVisualSignature(page);
        await sw.click();
        await expect(sw).toHaveAttribute('aria-pressed', 'true');
        sig = await waitForSwatchChangeSettled(page, prevSnap, {
          prevCssRgb: bmwPrevCss,
          curCssRgb: curCss,
          prevIsMatte: bmwPrevMatte,
          curIsMatte: curMatte,
        });
      }
      expect(sig.ready && sig.nonTransparentCount > 0).toBe(true);
      bmwSamples.push({
        cssRgb: curCss,
        renderedRgb: [sig.avgR, sig.avgG, sig.avgB],
      });
      bmwPrevCss = curCss;
      bmwPrevMatte = curMatte;
    }

    let bmwHasOver150 = false;
    let bmwMaxOver150 = 0;
    let bmwHasOver120 = false;
    let bmwMaxOver120 = 0;
    let bmwHasBrightOver80 = false;
    let bmwMaxBrightOver80 = 0;
    let bmwHasOver80 = false;
    let bmwMaxOver80 = 0;
    for (let a = 0; a < bmwSamples.length; a += 1) {
      for (let b = a + 1; b < bmwSamples.length; b += 1) {
        const sa = bmwSamples[a];
        const sb = bmwSamples[b];
        if (!sa?.cssRgb || !sb?.cssRgb) continue;
        const cssDist = rgbDistance(sa.cssRgb, sb.cssRgb);
        const d = rgbDistance(sa.renderedRgb, sb.renderedRgb);
        const maxLum = Math.max(
          cssLuminance(sa.cssRgb),
          cssLuminance(sb.cssRgb),
        );
        if (cssDist > 150) {
          bmwHasOver150 = true;
          if (d > bmwMaxOver150) bmwMaxOver150 = d;
        }
        if (cssDist > 120) {
          bmwHasOver120 = true;
          if (d > bmwMaxOver120) bmwMaxOver120 = d;
        }
        if (cssDist > 80) {
          bmwHasOver80 = true;
          if (d > bmwMaxOver80) bmwMaxOver80 = d;
          if (maxLum >= 0.4) {
            bmwHasBrightOver80 = true;
            if (d > bmwMaxBrightOver80) bmwMaxBrightOver80 = d;
          }
        }
      }
    }
    if (bmwHasOver150) {
      expect(
        bmwMaxOver150,
        `bmw-5-series contrasting swatches (cssDist > 150) must differentiate rendered RGB (maxDist=${bmwMaxOver150.toFixed(2)})`,
      ).toBeGreaterThan(7);
    } else if (bmwHasOver120) {
      expect(
        bmwMaxOver120,
        `bmw-5-series contrasting swatches (cssDist > 120) must differentiate rendered RGB (maxDist=${bmwMaxOver120.toFixed(2)})`,
      ).toBeGreaterThan(5.5);
    } else if (bmwHasBrightOver80) {
      expect(
        bmwMaxBrightOver80,
        `bmw-5-series contrasting bright swatches (cssDist > 80) must differentiate rendered RGB (maxDist=${bmwMaxBrightOver80.toFixed(2)})`,
      ).toBeGreaterThan(4);
    } else if (bmwHasOver80) {
      expect(
        bmwMaxOver80,
        `bmw-5-series contrasting dark swatches (cssDist > 80) must differentiate rendered RGB (maxDist=${bmwMaxOver80.toFixed(2)})`,
      ).toBeGreaterThan(2.2);
    }
    const firstBmw = bmwSamples[0];
    if (firstBmw?.cssRgb) {
      for (let k = 1; k < bmwSamples.length; k += 1) {
        const sk = bmwSamples[k];
        if (!sk?.cssRgb) continue;
        const cssDist = rgbDistance(firstBmw.cssRgb, sk.cssRgb);
        const visDist = rgbDistance(firstBmw.renderedRgb, sk.renderedRgb);
        const maxLum = Math.max(
          cssLuminance(firstBmw.cssRgb),
          cssLuminance(sk.cssRgb),
        );
        if (cssDist > 150) {
          expect(
            visDist,
            `bmw-5-series swatch[${k}] (cssDist=${cssDist.toFixed(1)} from swatch[0]) failed to differentiate rendered RGB (visDist=${visDist.toFixed(2)})`,
          ).toBeGreaterThan(7);
        } else if (cssDist > 125 || (cssDist > 90 && maxLum >= 0.42)) {
          expect(
            visDist,
            `bmw-5-series swatch[${k}] (cssDist=${cssDist.toFixed(1)} from swatch[0]) failed to differentiate rendered RGB (visDist=${visDist.toFixed(2)})`,
          ).toBeGreaterThan(5);
        } else if (cssDist > 90) {
          expect(
            visDist,
            `bmw-5-series dark-to-dark-grey swatch[${k}] (cssDist=${cssDist.toFixed(1)} from swatch[0]) failed to differentiate rendered RGB (visDist=${visDist.toFixed(2)})`,
          ).toBeGreaterThan(2.2);
        }
      }
    }

    guard.assertClean();
  });

  test('T2-RECOLOR-2: Switching between vr360 and studio3d mounts/unmounts scrubber cleanly, plus renault-qm6 year override switching', async ({
    page,
    request,
  }) => {
    installNoPaidApiGuard(page);
    const catalog = await fetchCatalog(request);

    await page.goto('/?tab=home', { waitUntil: 'domcontentloaded' });
    await page.getByTestId('home-toggle-vehicle-picker').click();

    const brandButtons = page.locator(
      '[data-testid="brand-selector-group"] [data-testid^="brand-btn-"]',
    );
    const brandCount = await brandButtons.count();

    let vrVehicleId: string | null = null;
    let studioVehicleId: string | null = null;
    for (let i = 0; i < brandCount; i += 1) {
      await brandButtons.nth(i).click();
      if (!vrVehicleId) {
        const vrBtn = page
          .locator('[data-testid="brand-models-group"] [data-testid^="model-btn-"]')
          .filter({ hasText: '360°' })
          .first();
        if ((await vrBtn.count()) > 0) {
          const testId = await vrBtn.getAttribute('data-testid');
          vrVehicleId = testId ? testId.replace('model-btn-', '') : null;
        }
      }
      if (!studioVehicleId) {
        const stBtn = page
          .locator('[data-testid="brand-models-group"] [data-testid^="model-btn-"]')
          .filter({ hasNotText: '360°' })
          .first();
        if ((await stBtn.count()) > 0) {
          const testId = await stBtn.getAttribute('data-testid');
          studioVehicleId = testId ? testId.replace('model-btn-', '') : null;
        }
      }
      if (vrVehicleId && studioVehicleId) break;
    }

    expect(vrVehicleId && studioVehicleId).toBeTruthy();
    if (!vrVehicleId || !studioVehicleId) return;

    const scrubber = page.getByTestId('car-360-scrubber');

    await selectVehicleViaQuickJump(page, vrVehicleId);
    await expect(scrubber).toBeVisible();
    await waitForStageVisualReady(page);

    await selectVehicleViaQuickJump(page, studioVehicleId);
    await expect(scrubber).toHaveCount(0);
    await waitForStageVisualReady(page);

    await selectVehicleViaQuickJump(page, vrVehicleId);
    await expect(scrubber).toBeVisible();
    await waitForStageVisualReady(page);

    // Year override boundary on renault-qm6 (if present in catalog)
    const hasQm6 = catalog.vehicles.some((v) => v.id === 'renault-qm6');
    if (hasQm6) {
      await selectVehicleViaQuickJump(page, 'renault-qm6');
      await expect(page.locator('select[name="vehicleId"]').first()).toHaveValue('renault-qm6');
      await expect(scrubber).toBeVisible();
      await waitForStageVisualReady(page);

      const stage = page.getByTestId('car-360-stage');
      const stageImg = page.locator('[data-testid="car-360-stage"] img').first();
      const hasBackingImg = (await stageImg.count()) > 0;
      const beforeOverrideSrc = hasBackingImg ? await stageImg.getAttribute('src') : null;
      const beforeOverrideSig = await readStageVisualSignature(page);

      const yearBtns = page.locator(
        '[data-testid="year-selector-group"] [data-testid^="year-btn-"]',
      );
      expect(await yearBtns.count()).toBeGreaterThanOrEqual(2);

      const qm6OverrideBtn = page.getByTestId('year-btn-2020-2023');
      const overrideYearBtn =
        (await qm6OverrideBtn.count()) > 0 ? qm6OverrideBtn : yearBtns.nth(1);
      await overrideYearBtn.click();
      await expect(overrideYearBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(scrubber).toHaveCount(0);
      await expect(stage).toContainText('연식 스튜디오 뷰');
      if (hasBackingImg) {
        await expect(stageImg).not.toHaveAttribute('src', beforeOverrideSrc ?? '');
      }
      const overrideVisual = await waitForStageVisualReady(page);
      expect(overrideVisual.nonTransparentCount).toBeGreaterThan(0);
      const overridePixelDist = rgbDistance(
        [beforeOverrideSig.avgR, beforeOverrideSig.avgG, beforeOverrideSig.avgB],
        [overrideVisual.avgR, overrideVisual.avgG, overrideVisual.avgB],
      );
      expect(
        overridePixelDist > 1 ||
          overrideVisual.nonTransparentCount !== beforeOverrideSig.nonTransparentCount,
        'Year override 2020-2023 must update stage visual output',
      ).toBe(true);

      const qm6DefaultBtn = page.getByTestId('year-btn-2024-2026');
      const defaultYearBtn =
        (await qm6DefaultBtn.count()) > 0 ? qm6DefaultBtn : yearBtns.nth(0);
      const afterOverrideSrc = hasBackingImg ? await stageImg.getAttribute('src') : null;
      await defaultYearBtn.click();
      await expect(defaultYearBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(scrubber).toBeVisible();
      await expect(stage).not.toContainText('연식 스튜디오 뷰');
      if (hasBackingImg) {
        await expect(stageImg).not.toHaveAttribute('src', afterOverrideSrc ?? '');
      }
      const restoredVisual = await waitForStageVisualReady(page);
      expect(restoredVisual.nonTransparentCount).toBeGreaterThan(0);
    }
  });

  test('T2-RECOLOR-3: Rapid model switching across all 6 brands and rapid OEM swatch clicking settle cleanly on final state', async ({
    page,
    request,
  }) => {
    const guard = installNoPaidApiGuard(page);
    const catalog = await fetchCatalog(request);
    const pickedModels = TARGET_6_BRANDS.map((brand) =>
      mustFirst(
        catalog.vehicles.filter((v) => v.brand === brand),
        `${brand} model`,
      ),
    );

    await page.goto('/?tab=home', { waitUntil: 'domcontentloaded' });
    await page.getByTestId('home-toggle-vehicle-picker').click();
    await page.getByTestId('toggle-car-editor-btn').click();

    const quickJump = page.locator('select[name="vehicleId"]').first();
    for (const model of pickedModels) {
      await quickJump.selectOption(model.id);
    }

    const finalModel = pickedModels[pickedModels.length - 1];
    expect(finalModel).toBeDefined();
    if (!finalModel) return;

    await expect(quickJump).toHaveValue(finalModel.id);
    await expect(page.getByTestId('my-car-garage-widget').locator('h2')).toContainText(
      `${finalModel.brand} ${finalModel.modelNameKo} (`,
    );
    await expect(page.getByTestId('car-state-editor-panel')).toContainText(
      `${finalModel.modelNameKo} 출시 순정 색상 (`,
    );

    const swatches = page
      .getByTestId('car-state-editor-panel')
      .locator('[data-testid^="color-swatch-"]');
    const swatchCount = await swatches.count();
    expect(swatchCount).toBeGreaterThanOrEqual(2);

    const rapidCount = Math.min(swatchCount, 4);
    let lastSwatchId: string | null = null;
    for (let i = 0; i < rapidCount; i += 1) {
      const sw = swatches.nth(i);
      lastSwatchId = await sw.getAttribute('data-testid');
      await sw.click();
    }

    expect(lastSwatchId).toBeTruthy();
    if (lastSwatchId) {
      await expect(page.getByTestId(lastSwatchId)).toHaveAttribute('aria-pressed', 'true');
    }
    const finalVisual = await waitForStageVisualReady(page);
    expect(finalVisual.nonTransparentCount).toBeGreaterThan(0);
    guard.assertClean();
  });

  test('T2-RECOLOR-4: Origin filters (domestic/import/all) and vehicle-search-input boundaries behave cleanly', async ({
    page,
  }) => {
    const guard = installNoPaidApiGuard(page);
    await page.goto('/?tab=home', { waitUntil: 'domcontentloaded' });
    await page.getByTestId('home-toggle-vehicle-picker').click();

    const domesticBtn = page.getByTestId('origin-filter-domestic');
    const importBtn = page.getByTestId('origin-filter-import');
    const allBtn = page.getByTestId('origin-filter-all');
    const brandGroup = page.getByTestId('brand-selector-group');
    const modelsGroup = page.getByTestId('brand-models-group');
    const searchInput = page.getByTestId('vehicle-search-input');

    await domesticBtn.click();
    await expect(domesticBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(brandGroup.getByTestId('brand-btn-현대자동차')).toBeVisible();
    await expect(brandGroup.getByTestId('brand-btn-기아')).toBeVisible();
    await expect(brandGroup.getByTestId('brand-btn-제네시스')).toBeVisible();
    await expect(brandGroup.getByTestId('brand-btn-BMW')).toHaveCount(0);

    await importBtn.click();
    await expect(importBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(brandGroup.getByTestId('brand-btn-BMW')).toBeVisible();
    await expect(brandGroup.getByTestId('brand-btn-메르세데스-벤츠')).toBeVisible();
    await expect(brandGroup.getByTestId('brand-btn-아우디')).toBeVisible();
    await expect(brandGroup.getByTestId('brand-btn-현대자동차')).toHaveCount(0);

    await allBtn.click();
    await expect(allBtn).toHaveAttribute('aria-pressed', 'true');

    await searchInput.fill('N');
    const actualNModelBtn = modelsGroup
      .locator('[data-testid^="model-btn-"]')
      .filter({ hasText: /(?:아이오닉\s*[56]\s*N|아반떼\s*N|벨로스터\s*N|코나\s*N)/i })
      .first();
    await expect(
      actualNModelBtn,
      'Search query "N" must include an actual Hyundai N performance model',
    ).toBeVisible();

    for (const [query, pattern] of [
      ['아반떼 N', /아반떼\s*N/i],
      ['AMG', /AMG/i],
      ['포터', /포터/i],
      ['봉고', /봉고/i],
    ] as const) {
      await searchInput.fill(query);
      const matched = modelsGroup
        .locator('[data-testid^="model-btn-"]')
        .filter({ hasText: pattern });
      expect(
        await matched.count(),
        `Search query "${query}" must match >= 1 vehicle matching ${pattern}`,
      ).toBeGreaterThanOrEqual(1);
    }

    await searchInput.fill('zzzz-no-such-car');
    await expect(modelsGroup.locator('[data-testid^="model-btn-"]')).toHaveCount(0);
    await expect(modelsGroup).toContainText('일치하는 차종이 없습니다');
    guard.assertClean();
  });

  test('T2-RECOLOR-5: All API endpoints return clean error JSON on invalid inputs and /api/recommendations returns 200 across 100% of catalog vehicles', async ({
    request,
  }) => {
    // 1. Invalid inputs across all API endpoints
    const badEndpoints: Array<{ url: string; expectedStatus: number }> = [
      { url: '/api/recommendations', expectedStatus: 400 },
      { url: '/api/recommendations?vehicleId=hyundai-ioniq-5&materialId=invalid-mat', expectedStatus: 400 },
      { url: '/api/recommendations?vehicleId=nonexistent-car-xyz&materialId=gloss-paint', expectedStatus: 404 },
      { url: '/api/rankings', expectedStatus: 400 },
      { url: '/api/rankings?vehicleId=hyundai-ioniq-5&category=invalid-cat', expectedStatus: 400 },
      { url: '/api/rankings?vehicleId=nonexistent-car-xyz', expectedStatus: 404 },
      { url: '/api/products/%20%20%20', expectedStatus: 400 },
      { url: '/api/products/nonexistent-product-999', expectedStatus: 404 },
      { url: '/api/vin-decode', expectedStatus: 400 },
      { url: '/api/vin-decode?vin=INVALID', expectedStatus: 400 },
      { url: '/api/car-washes', expectedStatus: 400 },
      { url: '/api/car-washes?lat=999&lng=127', expectedStatus: 400 },
      { url: '/api/car-washes?lat=37.5&lng=127&washType=laser', expectedStatus: 400 },
      { url: '/api/wash-weather?lat=999&lng=127', expectedStatus: 400 },
      { url: '/api/wash-weather?lat=abc&lng=127', expectedStatus: 400 },
    ];

    for (const item of badEndpoints) {
      const res = await request.get(item.url);
      expect(res.status(), `Expected HTTP ${item.expectedStatus} for ${item.url}`).toBe(
        item.expectedStatus,
      );
      const errBody = await parseJsonResponse(res, isApiErrorBody, item.url);
      expect(errBody.ok).toBe(false);
      expect(errBody.error.code.length).toBeGreaterThan(0);
      expect(errBody.error.message.length).toBeGreaterThan(0);
    }

    // 2. Full-catalog recommendations parity (batched in chunks of 10)
    const catalog = await fetchCatalog(request);
    expect(catalog.vehicles.length).toBeGreaterThanOrEqual(115);

    const batchSize = 10;
    for (let i = 0; i < catalog.vehicles.length; i += batchSize) {
      const batch = catalog.vehicles.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (vehicle) => {
          const params = new URLSearchParams({
            vehicleId: vehicle.id,
            materialId: vehicle.recommendedDefaultMaterial,
          });
          const res = await request.get(`/api/recommendations?${params.toString()}`);
          expect(
            res.status(),
            `Expected 200 for /api/recommendations on ${vehicle.id}`,
          ).toBe(200);
        }),
      );
    }
  });
});
