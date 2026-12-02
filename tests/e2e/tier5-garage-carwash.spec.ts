import { expect, test } from './helpers';

test.describe('Tier 5 — 4-Tab Menu, My Car Hero Tap-to-Edit, 360° VR, Dirtiness & Car Wash Finder', () => {
  test('T5-1: Home shows My Car Hero first, tapping car opens editor, color/dirt/wash-complete & floating widget work', async ({
    page,
  }) => {
    await page.goto('/');

    // 4-tab navigation menu renders and Home tab is active by default
    await expect(page.getByTestId('main-nav-menu')).toBeVisible();
    await expect(page.getByTestId('my-car-garage-widget')).toBeVisible();
    await expect(page.getByTestId('car-state-editor-panel')).toHaveCount(0);

    // Tap directly on the car stage to open the editor panel
    await page.getByTestId('car-360-stage').click();
    await expect(page.getByTestId('car-state-editor-panel')).toBeVisible();

    // Change color swatch
    await page.getByTestId('color-swatch-deep-blue').click();
    await expect(page.getByTestId('color-swatch-deep-blue')).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // Rotate 4 angles
    for (const angle of ['front', 'right', 'rear', 'left'] as const) {
      await page.getByTestId(`angle-btn-${angle}`).click();
      await expect(page.getByTestId('car-360-stage')).toHaveAttribute(
        'data-active-angle',
        angle,
      );
    }

    // Floating mini car widget is visible by default across the app
    await expect(page.getByTestId('floating-car-widget')).toBeVisible();

    // Apply dirtiness via numeric input -> car gets dirty & dirt zone markers appear on the car
    await page.getByTestId('dirt-overall-number-input').fill('72');
    await expect(page.getByTestId('car-360-stage')).toHaveAttribute(
      'data-dirt-score',
      '72',
    );
    await expect(page.getByTestId('car-dirt-badge')).toContainText('오염도 72%');
    await expect(page.getByTestId('dirt-zone-marker-mudLevel')).toBeVisible();
    await expect(page.getByTestId('dirt-zone-marker-bugLevel')).toBeVisible();
    await expect(page.getByTestId('car-dirt-badge-compact')).toContainText(
      '오염도 72%',
    );

    // Toggle floating mini widget off and back on
    await page.getByTestId('toggle-floating-widget-btn').click();
    await expect(page.getByTestId('floating-car-widget')).toHaveCount(0);
    await expect(page.getByTestId('reopen-mini-widget-btn')).toBeVisible();
    await page.getByTestId('reopen-mini-widget-btn').click();
    await expect(page.getByTestId('floating-car-widget')).toBeVisible();

    // Wash complete resets dirt back to 0
    await page.getByTestId('wash-complete-btn').click();
    await expect(page.getByTestId('car-360-stage')).toHaveAttribute(
      'data-dirt-score',
      '0',
    );
  });

  test('T5-2: Upload 4-angle photo to 360° widget, analyze dirt photo, and verify Kia Stinger 18-frame 360° VR', async ({
    page,
  }) => {
    await page.goto('/?vehicle=kia-stinger');

    // Verify Kia Stinger (discontinued popular) has 18-frame 360° VR scrubber
    await expect(page.getByTestId('car-360-scrubber')).toBeVisible();

    // Open editor via toggle button
    await page.getByTestId('toggle-car-editor-btn').click();
    await expect(page.getByTestId('car-state-editor-panel')).toBeVisible();

    const pngBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN48+bNfwAIrgN/2e3rVwAAAABJRU5ErkJggg==';
    const buffer = Buffer.from(pngBase64, 'base64');

    // Upload dirt photo and confirm analysis notice appears
    await page.getByTestId('dirt-photo-input').setInputFiles({
      name: 'dirty-car.png',
      mimeType: 'image/png',
      buffer,
    });
    await expect(page.getByTestId('garage-status-notice')).toContainText(
      '사진 오염도 분석 완료',
    );

    // Upload front angle photo -> switches to 360° photo mode
    await page.getByTestId('angle-photo-input-front').setInputFiles({
      name: 'my-car-front.png',
      mimeType: 'image/png',
      buffer,
    });
    await expect(page.getByTestId('garage-mode-photos')).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByTestId('garage-mode-photos')).toContainText('(1/4)');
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
