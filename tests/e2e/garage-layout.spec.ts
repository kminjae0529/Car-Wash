import {
  completeWashBay,
  enterWashBay,
  expect,
  expectNoHorizontalOverflow,
  openVehiclePicker,
  test,
} from './helpers';

test('차량 선택과 인기 순위 필터는 입력 처리가 준비되면 활성화된다', async ({ page }) => {
  let resume: () => void = () => {};
  const ready = new Promise<void>((resolve) => {
    resume = resolve;
  });
  await page.route('**/_next/static/chunks/*.js*', async (route) => {
    await ready;
    await route.continue();
  });
  await page.goto('/?tab=all', { waitUntil: 'domcontentloaded' });
  const jump = page.locator('select[name="vehicleId"]').first();
  const settingsTab = page.getByTestId('nav-tab-settings');
  const filter = page.getByRole('group', { name: '인기 순위 카테고리 필터' }).getByRole('button').first();
  const matte = page.getByRole('tab', { name: /무광/ }).first();
  try {
    await expect(jump).toBeDisabled();
    await expect(settingsTab).toBeDisabled();
    await expect(filter).toBeDisabled();
    await matte.focus();
    await expect(matte).toBeFocused();
  } finally {
    resume();
  }
  await expect(jump).toBeEnabled();
  await expect(settingsTab).toBeEnabled();
  await expect(filter).toBeEnabled();
  await expect(matte).toBeFocused();
  await jump.selectOption('hyundai-avante-cn7');
  await expect(page).toHaveURL(/vehicle=hyundai-avante-cn7/);
  await expect(page.getByTestId('my-car-garage-widget').locator('h2')).toContainText('아반떼 CN7');
});

for (const width of [390, 1440]) {
  test(`Garage controls and original vehicle viewer at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto('/?vehicle=hyundai-ioniq-5');
    const viewer = page.getByTestId('car-360-stage');
    await expect(viewer).toBeInViewport({ ratio: 0.9 });
    await expect(page.getByTestId('car-360-scrubber')).toBeInViewport();
    await expectNoHorizontalOverflow(page);

    const controls = page.getByRole('group', { name: '차량 보기 설정' });
    await controls.getByTestId('angle-btn-right').click();
    await expect(viewer).toHaveAttribute('data-active-angle', 'right');
    await controls.getByTestId('toggle-dirt-markers-btn').click();
    await expect(controls.getByTestId('toggle-dirt-markers-btn')).toHaveAttribute('aria-pressed', 'false');
    await enterWashBay(page);
    await expectNoHorizontalOverflow(page);
    await completeWashBay(page);
    await page.getByTestId('nav-tab-settings').click();
    await page.getByTestId('open-video-360-capture-btn').click();
    await expect(page.getByTestId('video-360-capture-modal')).toBeVisible();
    await page.keyboard.press('Escape');
    await expectNoHorizontalOverflow(page);
  });
}

test('설정에서 연 차량 선택 패널은 닫기 버튼으로 접힌다', async ({ page }) => {
  await page.goto('/');
  await openVehiclePicker(page);
  await page.getByTestId('home-toggle-vehicle-picker').click();
  await expect(page.getByTestId('brand-selector-group')).toHaveCount(0);
});
