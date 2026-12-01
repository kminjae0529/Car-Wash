import { expect, test } from './helpers';

test.describe('Tier 5 — My Car 360° Garage Widget, Photo Dirtiness & Nearby Car Wash Finder', () => {
  test('T5-1: Select car color, rotate 360° angles, toggle floating mini widget, and apply dirt + wash complete', async ({
    page,
  }) => {
    await page.goto('/');

    const widget = page.getByTestId('my-car-garage-widget');
    await expect(widget).toBeVisible();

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

    // Apply muddy dirt preset -> car gets dirty on main screen
    await page.getByTestId('dirt-preset-72').click();
    await expect(page.getByTestId('car-360-stage')).toHaveAttribute(
      'data-dirt-score',
      '72',
    );
    await expect(page.getByTestId('car-dirt-badge')).toContainText('오염도 72%');

    // Open floating mini widget
    await page.getByTestId('toggle-floating-widget-btn').click();
    await expect(page.getByTestId('floating-car-widget')).toBeVisible();
    await expect(page.getByTestId('car-dirt-badge-compact')).toContainText(
      '오염도 72%',
    );

    // Wash complete resets dirt back to 0
    await page.getByTestId('wash-complete-btn').click();
    await expect(page.getByTestId('car-360-stage')).toHaveAttribute(
      'data-dirt-score',
      '0',
    );
  });

  test('T5-2: Upload 4-angle photo to 360° widget and analyze uploaded car dirt photo', async ({
    page,
  }) => {
    await page.goto('/');

    // 1x1 brown pixel PNG buffer for synthetic photo upload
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

  test('T5-3: Nearby car wash finder filters hand/automatic wash, sorts by rating, and switches regions', async ({
    page,
  }) => {
    await page.goto('/');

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
