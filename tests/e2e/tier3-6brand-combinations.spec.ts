import {
  expect,
  expectNoHorizontalOverflow,
  installNoPaidApiGuard,
  mustFirst,
  parseCssRgb,
  readStageVisualSignature,
  rgbDistance,
  test,
  waitForInitialSwatchVisualReady,
  waitForStageVisualReady,
  waitForSwatchChangeSettled,
  type StageVisualSignature,
} from './helpers';

test.describe('Tier 3 — 6-Brand End-to-End Pairwise Flow, Garage Save, Widget Sync & VR360 Retention', () => {
  test('T3-6B-1: Desktop flow Origin -> Brand -> Model -> Year -> Material -> Color -> 360° -> Garage Save -> Toolbar Widget Sync', async ({
    page,
  }) => {
    const guard = installNoPaidApiGuard(page);
    await page.goto('/?tab=home', { waitUntil: 'networkidle' });
    await page.getByTestId('home-toggle-vehicle-picker').click();

    // 1. Origin filter -> Brand -> Model
    await page.getByTestId('origin-filter-import').click();
    await expect(page.getByTestId('origin-filter-import')).toHaveAttribute('aria-pressed', 'true');

    await page.getByTestId('brand-btn-BMW').click();
    await expect(page.getByTestId('brand-btn-BMW')).toHaveAttribute('aria-pressed', 'true');

    const preferredBmw = page.getByTestId('model-btn-bmw-5-series');
    const chosenModelBtn =
      (await preferredBmw.count()) > 0
        ? preferredBmw
        : page.locator('[data-testid="brand-models-group"] [data-testid^="model-btn-"]').first();
    await chosenModelBtn.click();
    await expect(chosenModelBtn).toHaveAttribute('aria-pressed', 'true');
    const selectedModelName = (await chosenModelBtn.locator('span').first().innerText()).trim();

    // 2. Year tab (click secondary if >= 2)
    const yearBtns = page.locator('[data-testid="year-selector-group"] [data-testid^="year-btn-"]');
    if ((await yearBtns.count()) >= 2) {
      await yearBtns.nth(1).click();
      await expect(yearBtns.nth(1)).toHaveAttribute('aria-pressed', 'true');
    }

    // 3. Surface material tab
    const materialTablist = page.getByRole('tablist', { name: '내·외장 재질 선택' });
    const matteOrOtherTab = materialTablist.getByRole('tab', { name: /무광 도장|PPF|유광 도장/ }).first();
    await matteOrOtherTab.click();
    await expect(matteOrOtherTab).toHaveAttribute('aria-selected', 'true');

    // 4. Open editor & select non-default OEM color swatch
    await page.getByTestId('toggle-car-editor-btn').click();
    const editorPanel = page.getByTestId('car-state-editor-panel');
    await expect(editorPanel).toBeVisible();

    const unselectedSwatch = editorPanel
      .locator('[data-testid^="color-swatch-"][aria-pressed="false"]')
      .first();
    const chosenSwatchTestId = await unselectedSwatch.getAttribute('data-testid');
    expect(chosenSwatchTestId).toBeTruthy();
    const chosenColorName = (await unselectedSwatch.locator('span').nth(1).innerText()).trim();
    await unselectedSwatch.click();
    if (chosenSwatchTestId) {
      await expect(page.getByTestId(chosenSwatchTestId)).toHaveAttribute('aria-pressed', 'true');
    }
    await waitForStageVisualReady(page);

    // 5. Spin 360° (scrubber if vr360, plus angle-btn-right)
    const scrubber = page.getByTestId('car-360-scrubber');
    if ((await scrubber.count()) > 0) {
      const maxVal = Number((await scrubber.getAttribute('max')) ?? '1');
      await scrubber.fill(String(Math.max(1, Math.floor(maxVal / 3))));
    }
    await page.getByTestId('angle-btn-right').click();
    await expect(page.getByTestId('car-360-stage')).toHaveAttribute('data-active-angle', 'right');
    await waitForStageVisualReady(page);

    // 6. Save My Garage -> "내 차고 저장됨"
    await page.getByTestId('save-my-garage-btn').click();
    await expect(page.getByTestId('wash-log-panel')).toContainText('내 차고 저장됨');

    // 7. Verify Main Header Vehicle Selector & Separated Screen/Lock-Screen Widget sync
    const headerTrigger = page.getByTestId('header-vehicle-trigger');
    await expect(headerTrigger).toBeVisible();
    await expect(headerTrigger).toContainText(selectedModelName);

    await page.getByTestId('mobile-lockscreen-widget-btn').click();
    const widgetModal = page.getByTestId('widget-setup-modal');
    await expect(widgetModal).toBeVisible();
    await expect(widgetModal).toContainText(selectedModelName);
    if (chosenColorName) {
      await expect(widgetModal).toContainText(chosenColorName);
    }
    await widgetModal.getByRole('button', { name: '위젯 설정 닫기' }).click();
    await expect(widgetModal).toHaveCount(0);

    guard.assertClean();
  });

  test('T3-6B-2: Mobile (375x812) Brand -> Color -> Dirt syncs with mobile-floating-car-widget without horizontal overflow', async ({
    page,
  }) => {
    const guard = installNoPaidApiGuard(page);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/?tab=home', { waitUntil: 'domcontentloaded' });

    await page.getByTestId('home-toggle-vehicle-picker').click();
    await page.getByTestId('origin-filter-domestic').click();
    await page.getByTestId('brand-btn-현대자동차').click();

    const firstModelBtn = page
      .locator('[data-testid="brand-models-group"] [data-testid^="model-btn-"]')
      .first();
    await firstModelBtn.click();
    const modelName = (await firstModelBtn.locator('span').first().innerText()).trim();

    await page.getByTestId('toggle-car-editor-btn').click();
    const editorPanel = page.getByTestId('car-state-editor-panel');
    const unselectedSwatch = editorPanel
      .locator('[data-testid^="color-swatch-"][aria-pressed="false"]')
      .first();
    const swatchTestId = await unselectedSwatch.getAttribute('data-testid');
    await unselectedSwatch.click();
    if (swatchTestId) {
      await expect(page.getByTestId(swatchTestId)).toHaveAttribute('aria-pressed', 'true');
    }

    await page.getByTestId('dirt-overall-number-input').fill('55');
    await expect(page.getByTestId('car-360-stage')).toHaveAttribute('data-dirt-score', '55');

    const mobileWidget = page.getByTestId('mobile-floating-car-widget');
    await expect(mobileWidget).toBeVisible();
    await expect(mobileWidget).toContainText(modelName);
    await expect(mobileWidget).toContainText('55%');
    await waitForStageVisualReady(
      page,
      'car-360-stage-compact',
      15_000,
      'mobile-floating-car-widget',
    );

    await mobileWidget.getByRole('button', { name: '위젯 확대' }).click();
    await expect(mobileWidget.getByRole('button', { name: '위젯 축소' })).toBeVisible();
    await waitForStageVisualReady(
      page,
      'car-360-stage-compact',
      15_000,
      'mobile-floating-car-widget',
    );
    await expectNoHorizontalOverflow(page);

    guard.assertClean();
  });

  test('T3-6B-3: VR360 recolor retains selected OEM color across all 4 angles and scrubber positions with zero 404s', async ({
    page,
  }) => {
    const guard = installNoPaidApiGuard(page);
    await page.goto('/?tab=home', { waitUntil: 'networkidle' });
    await page.getByTestId('home-toggle-vehicle-picker').click();

    // Find a vr360 vehicle dynamically
    const brandButtons = page.locator(
      '[data-testid="brand-selector-group"] [data-testid^="brand-btn-"]',
    );
    const brandCount = await brandButtons.count();
    let foundVr360 = false;
    for (let i = 0; i < brandCount; i += 1) {
      await brandButtons.nth(i).click();
      const vrBtn = page
        .locator('[data-testid="brand-models-group"] [data-testid^="model-btn-"]')
        .filter({ hasText: '360°' })
        .first();
      if ((await vrBtn.count()) > 0) {
        await vrBtn.click();
        foundVr360 = true;
        break;
      }
    }
    expect(foundVr360).toBe(true);

    await page.getByTestId('toggle-car-editor-btn').click();
    const editorPanel = page.getByTestId('car-state-editor-panel');
    await expect(editorPanel).toBeVisible();

    const defaultSwatch = editorPanel
      .locator('[data-testid^="color-swatch-"][aria-pressed="true"]')
      .first();
    const defaultCssBg = await defaultSwatch
      .locator('span')
      .first()
      .evaluate((el) => window.getComputedStyle(el).backgroundColor);
    const baseCssRgb = parseCssRgb(defaultCssBg);
    const baseIsMatte = (await defaultSwatch.innerText()).includes('무광');
    const baseSnap = await waitForInitialSwatchVisualReady(page, {
      swatchCssRgb: baseCssRgb,
      isMatte: baseIsMatte,
    });
    expect(baseSnap.ready && baseSnap.nonTransparentCount > 0).toBe(true);

    const stage = page.getByTestId('car-360-stage');
    const scrubber = page.getByTestId('car-360-scrubber');
    await expect(scrubber).toBeVisible();
    const maxVal = Number((await scrubber.getAttribute('max')) ?? '1');
    const scrubTargets = [0, Math.max(1, Math.floor(maxVal / 2)), maxVal];

    // Capture baseline (default swatch) RGB signatures at each angle and scrubber position
    // Iterate ['right', 'rear', 'left', 'front'] with explicit transition so prevActiveAngle !== activeAngle always triggers (identical calibrated 'front' frame)
    const baseAngleRgb = new Map<'front' | 'right' | 'rear' | 'left', readonly [number, number, number]>();
    for (const angle of ['right', 'rear', 'left', 'front'] as const) {
      if ((await stage.getAttribute('data-active-angle')) === angle) {
        const resetAngle = angle === 'front' ? 'right' : 'front';
        await page.getByTestId(`angle-btn-${resetAngle}`).click();
        await expect(stage).toHaveAttribute('data-active-angle', resetAngle);
      }
      await page.getByTestId(`angle-btn-${angle}`).click();
      await expect(stage).toHaveAttribute('data-active-angle', angle);
      let angleBaseSig: StageVisualSignature = baseSnap;
      await expect
        .poll(
          async () => {
            angleBaseSig = await readStageVisualSignature(page);
            return angleBaseSig.ready && angleBaseSig.nonTransparentCount > 0;
          },
          { timeout: 15_000 },
        )
        .toBe(true);
      baseAngleRgb.set(angle, [angleBaseSig.avgR, angleBaseSig.avgG, angleBaseSig.avgB]);
    }

    const baseScrubRgb = new Map<number, readonly [number, number, number]>();
    for (const frameIdx of scrubTargets) {
      await scrubber.fill(String(frameIdx));
      let scrubBaseSig: StageVisualSignature = baseSnap;
      await expect
        .poll(
          async () => {
            scrubBaseSig = await readStageVisualSignature(page);
            return scrubBaseSig.ready && scrubBaseSig.nonTransparentCount > 0;
          },
          { timeout: 15_000 },
        )
        .toBe(true);
      baseScrubRgb.set(frameIdx, [scrubBaseSig.avgR, scrubBaseSig.avgG, scrubBaseSig.avgB]);
    }

    // Pick the most contrasting unselected swatch so RGB shift is decisive
    const unselectedSwatches = editorPanel.locator(
      '[data-testid^="color-swatch-"][aria-pressed="false"]',
    );
    const unselectedCount = await unselectedSwatches.count();
    expect(unselectedCount).toBeGreaterThanOrEqual(1);

    let chosenIdx = 0;
    let chosenCssRgb: readonly [number, number, number] | null = null;
    let chosenIsMatte = false;
    let maxCssDist = -1;
    for (let i = 0; i < unselectedCount; i += 1) {
      const candidate = unselectedSwatches.nth(i);
      const cssBg = await candidate
        .locator('span')
        .first()
        .evaluate((el) => window.getComputedStyle(el).backgroundColor);
      const rgb = parseCssRgb(cssBg);
      const dist = baseCssRgb && rgb ? rgbDistance(baseCssRgb, rgb) : 0;
      if (dist > maxCssDist) {
        maxCssDist = dist;
        chosenIdx = i;
        chosenCssRgb = rgb;
        chosenIsMatte = (await candidate.innerText()).includes('무광');
      }
    }

    const chosenSwatch = unselectedSwatches.nth(chosenIdx);
    const chosenSwatchTestId = await chosenSwatch.getAttribute('data-testid');
    expect(chosenSwatchTestId).toBeTruthy();
    const targetSwatchLocator = chosenSwatchTestId
      ? page.getByTestId(chosenSwatchTestId)
      : mustFirst([chosenSwatch], 'chosen swatch');

    const beforeSwitchSnap = await readStageVisualSignature(page);
    await chosenSwatch.click();
    await expect(targetSwatchLocator).toHaveAttribute('aria-pressed', 'true');

    const recoloredSnap = await waitForSwatchChangeSettled(page, beforeSwitchSnap, {
      prevCssRgb: baseCssRgb,
      curCssRgb: chosenCssRgb,
      prevIsMatte: baseIsMatte,
      curIsMatte: chosenIsMatte,
    });
    expect(recoloredSnap.ready && recoloredSnap.nonTransparentCount > 0).toBe(true);

    const beforeSwitchRgb: readonly [number, number, number] = [
      beforeSwitchSnap.avgR,
      beforeSwitchSnap.avgG,
      beforeSwitchSnap.avgB,
    ];
    const recoloredRgb: readonly [number, number, number] = [
      recoloredSnap.avgR,
      recoloredSnap.avgG,
      recoloredSnap.avgB,
    ];
    const recolorShift = rgbDistance(beforeSwitchRgb, recoloredRgb);
    const hasDataUrlChange =
      recoloredSnap.mode === 'img' &&
      Boolean(recoloredSnap.imgSrc?.startsWith('data:image/'));
    expect(
      recolorShift > 4 || hasDataUrlChange,
      `Contrasting swatch ${chosenSwatchTestId} must alter stage output (shift=${recolorShift.toFixed(2)}, dataUrl=${String(hasDataUrlChange)})`,
    ).toBe(true);

    for (const angle of ['right', 'rear', 'left', 'front'] as const) {
      if ((await stage.getAttribute('data-active-angle')) === angle) {
        const resetAngle = angle === 'front' ? 'right' : 'front';
        await page.getByTestId(`angle-btn-${resetAngle}`).click();
        await expect(stage).toHaveAttribute('data-active-angle', resetAngle);
      }
      await page.getByTestId(`angle-btn-${angle}`).click();
      await expect(stage).toHaveAttribute('data-active-angle', angle);
      let angleSig: StageVisualSignature = recoloredSnap;
      await expect
        .poll(
          async () => {
            angleSig = await readStageVisualSignature(page);
            return angleSig.ready && angleSig.nonTransparentCount > 0;
          },
          { timeout: 15_000 },
        )
        .toBe(true);
      expect(angleSig.nonTransparentCount).toBeGreaterThan(0);
      await expect(targetSwatchLocator).toHaveAttribute('aria-pressed', 'true');

      const baseRgbAtAngle = baseAngleRgb.get(angle);
      expect(baseRgbAtAngle).toBeDefined();
      if (baseRgbAtAngle) {
        const angleDist = rgbDistance(
          [angleSig.avgR, angleSig.avgG, angleSig.avgB],
          baseRgbAtAngle,
        );
        expect(
          angleDist > 4 || Boolean(angleSig.imgSrc?.startsWith('data:image/')),
          `Angle "${angle}" failed to retain recolored paint vs base swatch (dist=${angleDist.toFixed(2)})`,
        ).toBe(true);
      }
    }

    let prevDeg: string | null = null;
    let sawDegChange = false;
    for (const frameIdx of scrubTargets) {
      await scrubber.fill(String(frameIdx));
      let scrubSig: StageVisualSignature = recoloredSnap;
      await expect
        .poll(
          async () => {
            scrubSig = await readStageVisualSignature(page);
            return scrubSig.ready && scrubSig.nonTransparentCount > 0;
          },
          { timeout: 15_000 },
        )
        .toBe(true);
      expect(scrubSig.nonTransparentCount).toBeGreaterThan(0);
      const deg = await stage.getAttribute('data-turntable-degree');
      if (prevDeg !== null && deg !== prevDeg) {
        sawDegChange = true;
      }
      prevDeg = deg;
      await expect(targetSwatchLocator).toHaveAttribute('aria-pressed', 'true');

      const baseRgbAtFrame = baseScrubRgb.get(frameIdx);
      expect(baseRgbAtFrame).toBeDefined();
      if (baseRgbAtFrame) {
        const scrubDist = rgbDistance(
          [scrubSig.avgR, scrubSig.avgG, scrubSig.avgB],
          baseRgbAtFrame,
        );
        expect(
          scrubDist > 4 || Boolean(scrubSig.imgSrc?.startsWith('data:image/')),
          `Scrubber frame ${frameIdx} failed to retain recolored paint vs base swatch (dist=${scrubDist.toFixed(2)})`,
        ).toBe(true);
      }
    }
    expect(sawDegChange).toBe(true);
    guard.assertClean();
  });
});
