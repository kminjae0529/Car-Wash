import { expect, test, type Page } from '@playwright/test';

const READY = { timeout: 45_000 };

async function waitForStudio(page: Page) {
  const studio = page.getByTestId('tuning-studio');
  await expect(studio).toHaveAttribute('data-load-state', 'ready', READY);
  await expect(studio).toHaveAttribute('data-busy', 'false', READY);
}

const readSnapshot = (page: Page) =>
  page.evaluate(
    () =>
      (JSON.parse(localStorage.getItem('car_wash_tuned_car_v1') ?? '{}') as {
        snapshot?: string;
      }).snapshot ?? '',
  );

test.describe('my own tuned car', () => {
  test('tunes parts inside the widget window and keeps them after a reload', async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 400, height: 560 });
    await page.goto('/widget?mode=tuning');
    await waitForStudio(page);
    await expect.poll(() => readSnapshot(page), READY).toContain('data:image/png');
    const before = await readSnapshot(page);

    await page.getByTestId('tuning-tab-wheel').click();
    await page.getByTestId('tuning-wheelDesign-five').click();
    await expect(page.getByTestId('tuning-studio')).toHaveAttribute('data-busy', 'true');
    await page.getByTestId('tuning-tab-spoiler').click();
    await page.getByTestId('tuning-spoiler-wing').click();
    await waitForStudio(page);
    await expect.poll(() => readSnapshot(page), READY).not.toBe(before);

    await page.getByTestId('tuning-name-input').fill('번개호');
    await page.getByTestId('tuning-name-input').press('Enter');
    await page.reload();
    await waitForStudio(page);
    await expect(page.getByTestId('tuning-name-input')).toHaveValue('번개호');
    await page.getByTestId('tuning-tab-spoiler').click();
    await expect(page.getByTestId('tuning-spoiler-wing')).toHaveAttribute('aria-pressed', 'true');
    // The widget fills its window without scrolling
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });

  test('opens from the home screen and becomes the car of the phone and menu bar widget', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/?vehicle=hyundai-ioniq-5', { waitUntil: 'networkidle' });
    await page.getByTestId('home-tuning-btn').click();
    await waitForStudio(page);
    await page.getByTestId('tuning-tab-paint').click();
    await page.getByTestId('tuning-paintHex-e3a008').click();
    await waitForStudio(page);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('tuning-modal')).toHaveCount(0);

    await page.getByTestId('nav-tab-settings').click();
    await page.getByTestId('mobile-lockscreen-widget-btn').click();
    const modal = page.getByTestId('widget-setup-modal');
    await expect(modal).toContainText('아이오닉 5 · ');
    await page.getByTestId('widget-subject-tuned').click();
    await expect(modal).toContainText('튜닝 완료 · 스피드 옐로');
  });
});

test.describe('tuning a real vehicle', () => {
  test('tunes the car of the home screen and any other vehicle of the list', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/?vehicle=hyundai-ioniq-5', { waitUntil: 'networkidle' });
    await page.getByTestId('home-tuning-btn').click();
    await waitForStudio(page);
    const stage = page.getByTestId('tuning-stage');
    await expect(stage).toHaveAttribute('data-vehicle', 'suv');
    await page.getByTestId('tuning-use-my-car').click();
    await expect(stage).toHaveAttribute('data-vehicle', 'hyundai-ioniq-5');
    await waitForStudio(page);
    const stock = await readSnapshot(page);

    // A photo has no separate spoiler or suspension
    await expect(page.getByTestId('tuning-tab-spoiler')).toHaveCount(0);
    await page.getByTestId('tuning-tab-wheel').click();
    await page.getByTestId('tuning-wheelDesign-mesh').click();
    await expect(page.getByTestId('tuning-studio')).toHaveAttribute('data-busy', 'true');
    await waitForStudio(page);
    await page.getByTestId('tuning-tab-paint').click();
    await page.getByTestId('tuning-paintHex-123a7a').click();
    await waitForStudio(page);
    await expect.poll(() => readSnapshot(page), READY).not.toBe(stock);

    await page.getByTestId('tuning-tab-base').click();
    await page.getByTestId('tuning-maker-select').selectOption('BMW');
    await page.getByTestId('tuning-vehicle-select').selectOption('bmw-x1');
    await expect(stage).toHaveAttribute('data-vehicle', 'bmw-x1');
    await waitForStudio(page);
    // A new car starts in the color and on the wheels of its photo
    await page.getByTestId('tuning-tab-wheel').click();
    await expect(page.getByTestId('tuning-wheelDesign-stock')).toHaveAttribute('aria-pressed', 'true');

    await page.reload({ waitUntil: 'networkidle' });
    await page.getByTestId('home-tuning-btn').click();
    await waitForStudio(page);
    await expect(stage).toHaveAttribute('data-vehicle', 'bmw-x1');
    await page.getByTestId('tuning-use-3d').click();
    await expect(stage).toHaveAttribute('data-vehicle', 'suv');
    await waitForStudio(page);
    await expect(page.getByTestId('tuning-tab-spoiler')).toBeVisible();
  });
});

test.describe('wash animation', () => {
  test('washes the car in stages and can be skipped', async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto('/?vehicle=hyundai-ioniq-5', { waitUntil: 'networkidle' });
    await page.getByTestId('home-wash-complete-btn').click();
    const label = page.getByTestId('wash-stage-label');
    await expect(label).toHaveAttribute('data-stage', 'prerinse');
    await expect(label).toHaveAttribute('data-stage', 'foam', { timeout: 8000 });
    await page.getByTestId('wash-skip-btn').click();
    await expect(page.getByTestId('car-wash-animation-overlay')).toHaveCount(0);
    await expect(page.getByTestId('home-wash-complete-btn')).toBeEnabled();

    // Left alone, it ends by itself
    await page.getByTestId('home-wash-complete-btn').click();
    await expect(page.getByTestId('car-wash-animation-overlay')).toBeVisible();
    await expect(page.getByTestId('car-wash-animation-overlay')).toHaveCount(0, { timeout: 15_000 });
  });

  test('skips the show for people who prefer reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?vehicle=hyundai-ioniq-5', { waitUntil: 'networkidle' });
    await page.getByTestId('home-wash-complete-btn').click();
    await expect(page.getByTestId('car-wash-animation-overlay')).toHaveCount(0);
    await expect(page.getByTestId('car-360-stage')).toHaveAttribute('data-dirt-score', '0');
  });
});
