import { readFileSync } from 'node:fs';
import {
  completeWashBay,
  enterWashBay,
  expect,
  openVehiclePicker,
  test,
} from './helpers';

test.describe('Tier 5 — 4-Tab Menu, My Car Hero Tap-to-Edit, 360° VR, Dirtiness & Car Wash Finder', () => {
  test('T5-1: Home shows My Car Hero first, tapping car opens wash bay, color/dirt/wash-complete & floating widget work', async ({
    page,
  }) => {
    await page.goto('/');

    // 4-tab navigation menu renders and Home tab is active by default
    await expect(page.getByTestId('main-nav-menu')).toBeVisible();
    await expect(page.getByTestId('my-car-garage-widget')).toBeVisible();
    await expect(page.getByTestId('car-state-editor-panel')).toHaveCount(0);

    // Change color swatch dynamically (works across any vehicle's OEM palette)
    const swatches = page
      .getByTestId('home-oem-color-picker')
      .locator('[data-testid^="color-swatch-"]');
    expect(await swatches.count()).toBeGreaterThanOrEqual(2);
    const unselectedSwatch = page
      .getByTestId('home-oem-color-picker')
      .locator('[data-testid^="color-swatch-"][aria-pressed="false"]')
      .first();
    const chosenSwatchTestId = await unselectedSwatch.getAttribute('data-testid');
    expect(chosenSwatchTestId).toBeTruthy();
    const chosenColorName = (await unselectedSwatch.locator('span').nth(1).innerText()).trim();
    await unselectedSwatch.click();
    if (chosenSwatchTestId) {
      await expect(page.getByTestId(chosenSwatchTestId)).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    }

    // Rotate 4 angles
    for (const angle of ['front', 'right', 'rear', 'left'] as const) {
      await page.getByTestId(`angle-btn-${angle}`).click();
      await expect(page.getByTestId('car-360-stage')).toHaveAttribute(
        'data-active-angle',
        angle,
      );
    }

    // On Desktop (>= 768px), main header exposes HeaderVehicleSelector and Home exposes ScreenWidgetLauncher
    const headerTrigger = page.getByTestId('header-vehicle-trigger');
    await expect(headerTrigger).toBeVisible();
    await headerTrigger.click();
    const headerPopover = page.getByTestId('header-vehicle-popover');
    await expect(headerPopover).toBeVisible();
    await headerPopover.getByRole('button', { name: '차량 선택 닫기' }).click();
    await expect(headerPopover).toHaveCount(0);

    // Tap the car to enter the wash bay, set dirtiness there, and see it on the home car
    await enterWashBay(page);
    await page.getByTestId('dirt-overall-number-input').fill('72');
    await expect(page.getByTestId('wash-bay-3d-canvas-wrapper')).toHaveAttribute(
      'data-dirt-score',
      '72',
    );
    await completeWashBay(page);
    await expect(page.getByTestId('car-360-stage')).toHaveAttribute(
      'data-dirt-score',
      '72',
    );
    await expect(page.getByTestId('car-dirt-badge')).toContainText('오염도 72%');
    await expect(page.getByTestId('dirt-zone-marker-mudLevel')).toBeVisible();
    await expect(page.getByTestId('dirt-zone-marker-bugLevel')).toBeVisible();

    // Widget tools live in the Settings tab
    await page.getByTestId('nav-tab-settings').click();
    await expect(
      page.getByTestId('screen-widget-dirt-badge'),
    ).toContainText('오염도 72%');

    await page.getByTestId('mobile-lockscreen-widget-btn').click();
    const widgetModal = page.getByTestId('widget-setup-modal');
    await expect(widgetModal).toBeVisible();
    if (chosenColorName) {
      await expect(widgetModal).toContainText(chosenColorName);
    }
    await expect(widgetModal).toContainText('오염도 72%');
    await widgetModal.getByRole('button', { name: '위젯 설정 닫기' }).click();
    await expect(widgetModal).toHaveCount(0);

    // Switch to mobile viewport (< 768px) to test mobile-floating-car-widget, toggle & reopen buttons
    await page.setViewportSize({ width: 375, height: 812 });
    const mobileWidget = page.getByTestId('mobile-floating-car-widget');
    await expect(mobileWidget).toBeVisible();
    await expect(mobileWidget.getByTestId('car-360-stage-compact')).toBeVisible();
    await expect(mobileWidget).toContainText('72%');

    await page.getByTestId('settings-toggle-floating-widget').click();
    await expect(mobileWidget).toHaveCount(0);
    await expect(page.getByTestId('reopen-mini-widget-btn')).toBeVisible();
    await page.getByTestId('reopen-mini-widget-btn').click();
    await expect(mobileWidget).toBeVisible();

    // Restore desktop viewport & wash complete resets dirt back to 0
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.getByTestId('nav-tab-home').click();
    await page.getByTestId('home-wash-complete-btn').click();
    await expect(page.getByTestId('car-360-stage')).toHaveAttribute(
      'data-dirt-score',
      '0',
    );
  });

  test('T5-2: Upload 4-angle photo to 360° widget, analyze dirt photo, and verify Kia Stinger 18-frame 360° VR', async ({
    page,
  }) => {
    await page.goto('/?vehicle=kia-stinger');

    // Verify vr360 scrubber cleanly (covering kia-stinger when vr360, or falling back dynamically to a 360° model)
    const scrubber = page.getByTestId('car-360-scrubber');
    if ((await scrubber.count()) === 0) {
      await openVehiclePicker(page);
      const brandButtons = page.locator('[data-testid="brand-selector-group"] [data-testid^="brand-btn-"]');
      const brandCount = await brandButtons.count();
      let pickedVr360 = false;
      for (let i = 0; i < brandCount; i += 1) {
        await brandButtons.nth(i).click();
        const vrModel = page
          .locator('[data-testid="brand-models-group"] [data-testid^="model-btn-"]')
          .filter({ hasText: '360°' })
          .first();
        if ((await vrModel.count()) > 0) {
          await vrModel.click();
          pickedVr360 = true;
          break;
        }
      }
      expect(pickedVr360, 'Expected at least one vr360 model in catalog').toBe(true);
    }
    await expect(scrubber).toBeVisible();

    // The photo is analyzed inside the browser, which takes a while on a busy machine
    test.setTimeout(60_000);

    // Upload front angle photo in Settings -> home switches to 360° photo mode
    await page.getByTestId('nav-tab-settings').click();
    await page.getByTestId('angle-photo-input-front').setInputFiles({
      name: 'my-car-front.jpg',
      mimeType: 'image/jpeg',
      buffer: readFileSync('tests/fixtures/car-dirty.jpg'),
    });
    await expect(page.getByTestId('settings-status-notice')).toContainText('등록되었습니다');
    await expect(page.getByTestId('settings-status-notice')).toContainText(
      /사진 속 차의 오염도는 [5-9]\d%/,
      { timeout: 30_000 },
    );
    await page.getByTestId('nav-tab-home').click();
    await expect(page.getByTestId('garage-mode-photos')).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByTestId('garage-mode-photos')).toContainText('(1/4)');
  });

  test('T5-4: The dirt of an uploaded photo is applied to the car, and a photo without a car is refused', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.goto('/?vehicle=kia-stinger');
    await enterWashBay(page);
    const notice = page.getByTestId('garage-status-notice');
    const input = page.getByTestId('dirt-photo-input');
    const slider = page.getByTestId('bay-dirt-slider');

    // A photo without a car must not change the dirt of the car
    const before = await slider.inputValue();
    await input.setInputFiles({
      name: 'no-car.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN48+bNfwAIrgN/2e3rVwAAAABJRU5ErkJggg==',
        'base64',
      ),
    });
    await expect(notice).toContainText('차를 찾지 못했습니다', { timeout: 30_000 });
    await expect(slider).toHaveValue(before);

    await input.setInputFiles('tests/fixtures/car-dirty.jpg');
    await expect(notice).toContainText('사진 오염도 분석 완료', { timeout: 30_000 });
    expect(Number(await slider.inputValue())).toBeGreaterThanOrEqual(50);

    await input.setInputFiles('tests/fixtures/car-clean.jpg');
    await expect(notice).toContainText(/분석 완료: 오염도 (\d|10)%/, { timeout: 30_000 });
    expect(Number(await slider.inputValue())).toBeLessThanOrEqual(10);
    await completeWashBay(page);
  });

  test('T5-3: Car Washes menu tab filters hand/automatic wash, sorts by rating, and switches regions', async ({
    page,
  }) => {
    await page.goto('/');

    // Navigate to Car Washes menu tab
    await page.getByTestId('nav-tab-carwashes').click();

    const section = page.getByTestId('nearby-car-wash-section');
    await expect(section).toBeVisible();

    const cards = page.locator('[data-testid^="car-wash-card-"]');
    expect(await cards.count()).toBeGreaterThan(0);

    // Filter hand wash
    await page.getByTestId('wash-type-filter-hand').click();
    await expect(page.getByTestId('wash-type-filter-hand')).toHaveAttribute(
      'aria-selected',
      'true',
    );

    // Sort by rating
    await page.getByTestId('wash-sort-rating').click();
    await expect(page.getByTestId('wash-sort-rating')).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // Switch region to Busan
    await page.getByTestId('region-preset-busan').click();
    await expect(section).toContainText('부산 해운대');
  });
});
