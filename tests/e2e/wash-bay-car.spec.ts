import { completeWashBay, enterWashBay, expect, test } from './helpers';

test('메인 화면의 차량이 같은 각도로 세차장 베이에 들어가고 오염도를 바로 수정할 수 있다', async ({
  page,
}) => {
  test.slow(); // CI renders WebGL in software
  await page.goto('/?vehicle=hyundai-santafe-mx5');
  const stage = page.getByTestId('car-360-stage');
  await expect(stage).toHaveAttribute('data-turntable-degree', '324');
  await page.getByTestId('car-360-canvas').click();

  const bay = page.getByTestId('wash-bay-3d-canvas-wrapper');
  await expect(bay).toHaveAttribute('data-load-state', 'ready', {
    timeout: 20_000,
  });
  await expect(bay).toHaveAttribute('data-car-kind', 'mesh');
  await expect(bay).toHaveAttribute('data-frame-degree', '324');
  await expect(
    bay.getByRole('img', { name: /싼타페 MX5 전측면 좌 \(324°\) 360도 차량 이미지/ }),
  ).toBeVisible();

  await page.getByTestId('bay-dirt-level-75').click();
  await expect(bay).toHaveAttribute('data-dirt-score', '75');
  await page.getByTestId('bay-dirt-target-door').click();
  await page.getByTestId('bay-dirt-level-0').click();
  await expect(page.getByTestId('dirt-part-input-door')).toHaveValue('0');
  await expect(page.getByTestId('dirt-part-input-hood')).not.toHaveValue('0');
  const score = await bay.getAttribute('data-dirt-score');

  await page.getByTestId('wash-bay-complete-btn').click();
  await page.getByTestId('confirm-complete-btn').click();
  await expect(stage).toHaveAttribute('data-dirt-score', score ?? '');
});

test('사진이 한 장인 차종은 회전 범위를 안내하고 시점 버튼을 잠근다', async ({
  page,
}) => {
  test.slow(); // CI renders WebGL in software
  await page.goto('/?vehicle=tesla-model-3');
  await page.getByTestId('car-360-canvas').click();
  await expect(page.getByTestId('wash-bay-3d-canvas-wrapper')).toHaveAttribute(
    'data-load-state',
    'ready',
    { timeout: 20_000 },
  );
  await expect(page.getByTestId('wash-bay-3d-canvas-wrapper')).toHaveAttribute(
    'data-car-kind',
    'photo',
  );
  await expect(page.getByTestId('bay-single-photo-notice')).toBeVisible();
  await expect(page.getByTestId('bay-viewpoint-rear')).toBeDisabled();
});

test('오염 위치 마커가 메인 화면과 베이에 표시되고 버튼과 설정으로 켜고 끌 수 있다', async ({
  page,
}) => {
  test.slow(); // CI renders WebGL in software
  await page.goto('/?vehicle=hyundai-santafe-mx5');
  const homeMarkers = page.locator('[data-testid^="dirt-part-marker-"]');
  const toggle = page.getByTestId('toggle-dirt-markers-btn');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(homeMarkers).toHaveCount(0); // clean car

  await enterWashBay(page);
  const bay = page.getByTestId('wash-bay-3d-canvas-wrapper');
  await expect(bay).toHaveAttribute('data-load-state', 'ready', {
    timeout: 20_000,
  });
  await page.getByTestId('bay-dirt-level-75').click();
  await expect(page.getByTestId('bay-dirt-marker-hood')).toBeVisible();
  await page.getByTestId('bay-viewpoint-rear').click();
  await expect(page.getByTestId('bay-dirt-marker-hood')).toBeHidden();
  await toggle.click();
  await expect(page.getByTestId('bay-dirt-markers-layer')).toHaveCount(0);
  await toggle.click();
  await completeWashBay(page);

  // Marker on the home car opens the bay focused on that part
  await page.getByTestId('dirt-part-marker-door').click();
  await expect(bay).toContainText('도어 포커스');
  await page.getByTestId('wash-bay-resume-continue-btn').click();
  await completeWashBay(page);
  await expect(homeMarkers.first()).toBeVisible();
  await toggle.click();
  await expect(homeMarkers).toHaveCount(0);

  // The Settings switch is the default after a reload
  await page.getByTestId('nav-tab-settings').click();
  await page.getByTestId('settings-toggle-dirt-markers').click();
  await page.reload();
  await expect(page.getByTestId('car-360-stage')).toHaveAttribute('data-dirt-score', /[1-9]/);
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(homeMarkers).toHaveCount(0);
});
