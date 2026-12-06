import {
  TARGET_6_BRANDS,
  expect,
  fetchCatalog,
  fetchRecommendations,
  installNoPaidApiGuard,
  mustFirst,
  selectVehicleViaQuickJump,
  test,
  waitForStageVisualReady,
  type Target6Brand,
  type VehicleModelDto,
} from './helpers';

interface BrandCoverageExpectation {
  brand: Target6Brand;
  officialNewPattern: RegExp;
  discontinuedOrOldGenPattern: RegExp;
  performancePattern: RegExp;
  commercialPattern?: RegExp;
}

const BRAND_COVERAGE_EXPECTATIONS: readonly BrandCoverageExpectation[] = [
  {
    brand: '현대자동차',
    officialNewPattern: /아이오닉\s*(5|6|9)|그랜저\s*GN7|싼타페\s*MX5|캐스퍼/i,
    discontinuedOrOldGenPattern:
      /스타렉스|벨로스터|i40|아슬란|액센트|에쿠스|베라크루즈|맥스크루즈|그랜저\s*(HG|IG)|쏘나타\s*(YF|LF)|아반떼\s*(MD|AD)|싼타페\s*(DM|TM)|투싼\s*(ix|TL)/i,
    performancePattern:
      /(?:\bN|아반떼\s*N|아이오닉\s*5\s*N|아이오닉\s*6\s*N|코나\s*N|벨로스터\s*N)(?!\s*[-–]?\s*(?:라인|Line))\b/i,
    commercialPattern: /포터|스타리아|쏠라티/i,
  },
  {
    brand: '기아',
    officialNewPattern: /EV[34569]|쏘렌토\s*MQ4|카니발\s*KA4|K8|레이/i,
    discontinuedOrOldGenPattern:
      /스팅어|모하비|쏘울|카렌스|프라이드|포르테|오피러스|K5\s*(JF|TF)|K7|쏘렌토\s*(R|UM)|스포티지\s*(R|QL)|카니발\s*YP/i,
    performancePattern: /\bGT\b|EV6\s*GT|EV9\s*GT|K3\s*GT/i,
    commercialPattern: /봉고|PV5/i,
  },
  {
    brand: '제네시스',
    officialNewPattern: /G70|G80|G90|GV60|GV70|GV80|전동화/i,
    discontinuedOrOldGenPattern: /제네시스\s*(BH|DH)|EQ900|G80\s*1세대|DH\s*PE/i,
    performancePattern: /마그마|Magma|슈팅\s*브레이크|Shooting\s*Brake/i,
  },
  {
    brand: 'BMW',
    officialNewPattern: /5시리즈|3시리즈|7시리즈|X5|i4|i5|i7|iX/i,
    discontinuedOrOldGenPattern: /F10|G30|F30|E90|3시리즈\s*GT|i3|i8|6시리즈/i,
    performancePattern: /\bM[23458]\b|X[56]\s*M|\bXM\b/i,
  },
  {
    brand: '메르세데스-벤츠',
    officialNewPattern: /E클래스|C클래스|S클래스|GLC|GLE|EQE|EQS|마이바흐/i,
    discontinuedOrOldGenPattern: /W212|W213|W204|W205|W222|SLK|SLC|GLK/i,
    performancePattern: /AMG/i,
  },
  {
    brand: '아우디',
    officialNewPattern: /A4|A6|Q5|Q7|Q8|e-tron/i,
    discontinuedOrOldGenPattern: /\bTT\b|\bR8\b|C7|B8|F5/i,
    performancePattern: /\bRS\b|RS\s*[367]|RS\s*Q8|\bSQ[58]\b|e-tron\s*GT/i,
  },
];

function vehicleSearchText(v: VehicleModelDto): string {
  return `${v.modelNameKo} ${v.modelNameEn} ${v.generationOrCode}`;
}

test.describe('Tier 1 — 6-Brand Catalog Completeness, OEM Swatches & 360° Viewer Contracts', () => {
  test('T1-6B-1: All 6 target brands expose complete KR/discontinued/performance/commercial lineups in /api/catalog and UI brand-model picker', async ({
    page,
    request,
  }) => {
    installNoPaidApiGuard(page);
    const catalog = await fetchCatalog(request);

    for (const spec of BRAND_COVERAGE_EXPECTATIONS) {
      const brandVehicles = catalog.vehicles.filter((v) => v.brand === spec.brand);
      expect(
        brandVehicles.length,
        `Expected >= 5 vehicles for ${spec.brand}`,
      ).toBeGreaterThanOrEqual(5);

      const hasOfficialNew = brandVehicles.some((v) =>
        spec.officialNewPattern.test(vehicleSearchText(v)),
      );
      expect(
        hasOfficialNew,
        `${spec.brand} must include official KR new/EV/flagship models`,
      ).toBe(true);

      const hasOldGen = brandVehicles.some((v) =>
        spec.discontinuedOrOldGenPattern.test(vehicleSearchText(v)),
      );
      expect(
        hasOldGen,
        `${spec.brand} must include discontinued/older-generation models`,
      ).toBe(true);

      const hasPerf = brandVehicles.some((v) =>
        spec.performancePattern.test(vehicleSearchText(v)),
      );
      expect(
        hasPerf,
        `${spec.brand} must include high-performance derivative models (N/M/AMG/RS/GT/Magma)`,
      ).toBe(true);

      if (spec.commercialPattern) {
        const pattern = spec.commercialPattern;
        const hasCommercial = brandVehicles.some((v) =>
          pattern.test(vehicleSearchText(v)),
        );
        expect(
          hasCommercial,
          `${spec.brand} must include commercial models (포터/봉고/스타리아/쏠라티/PV5)`,
        ).toBe(true);
      }
    }

    await page.goto('/?tab=home', { waitUntil: 'networkidle' });
    await page.getByTestId('home-toggle-vehicle-picker').click();

    const brandGroup = page.getByTestId('brand-selector-group');
    await expect(brandGroup).toBeVisible();

    for (const brand of TARGET_6_BRANDS) {
      const expectedCount = catalog.vehicles.filter((v) => v.brand === brand).length;
      const brandBtn = page.getByTestId(`brand-btn-${brand}`);
      await expect(brandBtn, `Missing UI brand button for ${brand}`).toBeVisible();
      await expect(brandBtn).toContainText(String(expectedCount));

      await brandBtn.click();
      await expect(brandBtn).toHaveAttribute('aria-pressed', 'true');
      const modelButtons = page.locator(
        '[data-testid="brand-models-group"] [data-testid^="model-btn-"]',
      );
      await expect(modelButtons).toHaveCount(expectedCount);
    }
  });

  test('T1-6B-2: Sampled models across all 6 brands expose >= 3 OEM swatches, switch aria-pressed, and render valid non-transparent visuals', async ({
    page,
    request,
  }) => {
    const guard = installNoPaidApiGuard(page);
    const catalog = await fetchCatalog(request);

    await page.goto('/?tab=home', { waitUntil: 'networkidle' });
    await page.getByTestId('toggle-car-editor-btn').click();
    await expect(page.getByTestId('car-state-editor-panel')).toBeVisible();

    for (const brand of TARGET_6_BRANDS) {
      const brandVehicle = mustFirst(
        catalog.vehicles.filter((v) => v.brand === brand),
        `${brand} vehicle`,
      );
      await selectVehicleViaQuickJump(page, brandVehicle.id);
      await expect(page.locator('select[name="vehicleId"]').first()).toHaveValue(
        brandVehicle.id,
      );
      await expect(page.getByTestId('my-car-garage-widget').locator('h2')).toContainText(
        `${brandVehicle.brand} ${brandVehicle.modelNameKo} (`,
      );
      await expect(page.getByTestId('car-state-editor-panel')).toContainText(
        `${brandVehicle.modelNameKo} 출시 순정 색상 (`,
      );

      const swatches = page
        .getByTestId('car-state-editor-panel')
        .locator('[data-testid^="color-swatch-"]');
      const swatchCount = await swatches.count();
      expect(
        swatchCount,
        `${brandVehicle.id} must offer >= 3 OEM color swatches`,
      ).toBeGreaterThanOrEqual(3);

      const firstSample = await waitForStageVisualReady(page);
      expect(firstSample.nonTransparentCount).toBeGreaterThan(0);

      const unselected = page
        .getByTestId('car-state-editor-panel')
        .locator('[data-testid^="color-swatch-"][aria-pressed="false"]')
        .first();
      const targetTestId = await unselected.getAttribute('data-testid');
      expect(targetTestId).toBeTruthy();
      await unselected.click();
      if (targetTestId) {
        await expect(page.getByTestId(targetTestId)).toHaveAttribute('aria-pressed', 'true');
      }

      const secondSample = await waitForStageVisualReady(page);
      expect(secondSample.ready).toBe(true);
      expect(secondSample.nonTransparentCount).toBeGreaterThan(0);
    }

    guard.assertClean();
  });

  test('T1-6B-3: Both vr360 (scrubber + drag + ArrowRight) and studio3d (angle buttons + drag without scrubber) operate cleanly', async ({
    page,
  }) => {
    installNoPaidApiGuard(page);
    await page.goto('/?tab=home', { waitUntil: 'networkidle' });
    await page.getByTestId('home-toggle-vehicle-picker').click();

    // 1. Dynamically discover a vr360 model via the 360° badge in brand-models-group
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
    expect(foundVr360, 'Expected at least one vr360 model with 360° badge').toBe(true);

    const scrubber = page.getByTestId('car-360-scrubber');
    await expect(scrubber).toBeVisible();
    await waitForStageVisualReady(page);

    const stage = page.getByTestId('car-360-stage');
    const initialDeg = await stage.getAttribute('data-turntable-degree');

    // Scrubber interaction
    const maxAttr = await scrubber.getAttribute('max');
    const maxVal = Number(maxAttr ?? '1');
    const currentIdx = Number(await scrubber.inputValue());
    const offset = maxVal >= 3 ? 3 : 1;
    const targetFrame = (currentIdx + offset) % (maxVal + 1);
    await scrubber.fill(String(targetFrame));
    await expect(stage).not.toHaveAttribute('data-turntable-degree', initialDeg ?? '');
    await waitForStageVisualReady(page);

    // Pointer drag across car-360-stage (fixed 60px in 4 steps — never wraps modulo 18 or 20)
    await stage.scrollIntoViewIfNeeded();
    const degAfterScrub = await stage.getAttribute('data-turntable-degree');
    const box = await stage.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      const startX = box.x + box.width * 0.25;
      const y = box.y + box.height * 0.28;
      await page.mouse.move(startX, y);
      await page.mouse.down();
      await page.mouse.move(startX + 60, y, {
        steps: 4,
      });
      await page.mouse.up();
    }
    await expect(stage).not.toHaveAttribute('data-turntable-degree', degAfterScrub ?? '');

    // Keyboard ArrowRight
    const degAfterDrag = await stage.getAttribute('data-turntable-degree');
    await stage.focus();
    await page.keyboard.press('ArrowRight');
    await expect(stage).not.toHaveAttribute('data-turntable-degree', degAfterDrag ?? '');
    await waitForStageVisualReady(page);

    // 2. Dynamically discover a studio3d single-frame model (no 360° badge)
    let foundStudio3d = false;
    for (let i = 0; i < brandCount; i += 1) {
      await brandButtons.nth(i).click();
      const studioBtn = page
        .locator('[data-testid="brand-models-group"] [data-testid^="model-btn-"]')
        .filter({ hasNotText: '360°' })
        .first();
      if ((await studioBtn.count()) > 0) {
        await studioBtn.click();
        foundStudio3d = true;
        break;
      }
    }
    expect(foundStudio3d, 'Expected at least one studio3d model without 360° badge').toBe(true);

    await expect(scrubber).toHaveCount(0);
    await expect(stage.getByText('좌우 드래그 3D 각도 보기')).toBeVisible();
    await waitForStageVisualReady(page);

    await page.getByTestId('angle-btn-right').click();
    await expect(stage).toHaveAttribute('data-active-angle', 'right');
    const studioInner = stage.locator('div[style*="rotateY"]').first();
    await expect(studioInner).toBeVisible();
    const styleBeforeDrag = await studioInner.getAttribute('style');
    const matchBefore = /rotateY\((-?[\d.]+)deg\)/.exec(styleBeforeDrag ?? '');

    const studioBox = await stage.boundingBox();
    expect(studioBox).not.toBeNull();
    if (studioBox) {
      const startX = studioBox.x + studioBox.width * 0.55;
      const y = studioBox.y + studioBox.height * 0.5;
      await page.mouse.move(startX, y);
      await page.mouse.down();
      await page.mouse.move(startX - 60, y, {
        steps: 4,
      });
      await page.mouse.up();
    }
    await expect(studioInner).not.toHaveAttribute('style', styleBeforeDrag ?? '');
    const styleAfterDrag = await studioInner.getAttribute('style');
    const matchAfter = /rotateY\((-?[\d.]+)deg\)/.exec(styleAfterDrag ?? '');
    expect(matchBefore?.[1]).toBeTruthy();
    expect(matchAfter?.[1]).toBeTruthy();
    expect(matchAfter?.[1]).not.toBe(matchBefore?.[1]);
    await waitForStageVisualReady(page);
  });

  test('T1-6B-4: /api/catalog and /api/recommendations return valid DTOs across all 6 target brands and multiple materials', async ({
    request,
  }) => {
    const catalog = await fetchCatalog(request);

    for (const brand of TARGET_6_BRANDS) {
      const vehicles = catalog.vehicles.filter((v) => v.brand === brand);
      expect(vehicles.length).toBeGreaterThanOrEqual(1);

      const sampleVehicle = mustFirst(vehicles, `${brand} sample vehicle`);
      const materialSample = sampleVehicle.availableMaterials.slice(0, 2);
      expect(materialSample.length).toBeGreaterThanOrEqual(1);

      for (const materialId of materialSample) {
        const recs = await fetchRecommendations(request, sampleVehicle.id, materialId);
        expect(recs.vehicle.id).toBe(sampleVehicle.id);
        expect(recs.vehicle.brand).toBe(brand);
        expect(recs.material.id).toBe(materialId);
        expect(recs.allRecommended.length).toBeGreaterThanOrEqual(1);
      }
    }
  });
});
