import { expect, test } from './helpers';

test.describe('Tier 6: Coating D-14 Wash Log, Nickname, Reactive Widget, Video Guide & Mobile Sheet', () => {
  test('T6-1: coating D-14 auto-schedule, non-coating inheritance, custom date override & saved modal', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await page.getByTestId('nav-tab-washlog').click();
    const washPanel = page.getByTestId('wash-log-panel');
    await washPanel.scrollIntoViewIfNeeded();
    await expect(washPanel).toBeVisible();

    // 1) Open form and record wash WITH coating (Gyeon WetCoat 90d -> D-14)
    await page.getByTestId('toggle-wash-log-form-btn').click();
    await expect(page.getByTestId('wash-log-form')).toBeVisible();

    await page.getByTestId('coating-applied-yes').click();
    await page
      .getByTestId('coating-product-select')
      .selectOption('gyeon-q2m-wetcoat');
    await expect(page.getByTestId('coating-duration-input')).toHaveValue('90');
    await expect(page.getByTestId('wash-schedule-preview')).toContainText(
      '종료일 기준 D-14',
    );

    await page.getByTestId('submit-wash-log-btn').click();

    // Completion confirmation dialog appears
    const dialog = page.getByTestId('wash-log-saved-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('세차일지 작성이 완료되었습니다.');
    await page.getByTestId('wash-log-confirm-go-btn').click();
    await expect(dialog).toBeHidden();

    // Summary shows active coating + D-14 rule
    await expect(washPanel).toContainText('기온쿼츠 Q²M 웻코트 (90일)');
    await expect(washPanel).toContainText('코팅 종료일 기준 D-14');

    // 2) Record 2nd wash WITHOUT coating -> must inherit previous wash/coating schedule
    await page.getByTestId('toggle-wash-log-form-btn').click();
    await page.getByTestId('coating-applied-no').click();
    await expect(page.getByTestId('wash-schedule-preview')).toContainText(
      '이전 세차 기준 추천일',
    );
    await page.getByTestId('submit-wash-log-btn').click();
    await expect(page.getByTestId('wash-log-saved-dialog')).toBeVisible();
    await page.getByTestId('wash-log-confirm-go-btn').click();

    await expect(washPanel).toContainText('코팅 미시공 · 이전 기준 유지');
    await expect(washPanel).toContainText('2회');

    // 3) Record 3rd wash with custom user-entered date
    await page.getByTestId('toggle-wash-log-form-btn').click();
    await page.getByTestId('custom-next-wash-date').fill('2027-05-01');
    await expect(page.getByTestId('wash-schedule-preview')).toContainText(
      '2027.05.01',
    );
    await page.getByTestId('submit-wash-log-btn').click();
    await expect(page.getByTestId('wash-log-saved-dialog')).toBeVisible();
    await page.getByTestId('wash-log-confirm-go-btn').click();

    await expect(washPanel).toContainText('2027.05.01');
    await expect(washPanel).toContainText('사용자 직접 지정');
  });

  test('T6-2: custom vehicle nickname edit/reset & reactive hover mood particles', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await page.getByTestId('nav-tab-settings').click();
    const displayName = page.getByTestId('widget-display-car-name');
    const originalName = (await displayName.textContent()) ?? '';
    expect(originalName.trim().length).toBeGreaterThan(0);

    // Edit nickname
    await page.getByTestId('edit-custom-car-name-btn').click();
    await page.getByTestId('custom-car-name-input').fill('나의 흰둥이');
    await page.getByTestId('save-custom-car-name-btn').click();
    await expect(displayName).toContainText('나의 흰둥이');

    // Hover widget mood preview to trigger reactive flower/sparkle particles
    const moodPreview = page.getByTestId('widget-mood-preview');
    await moodPreview.hover();
    await expect(page.getByTestId('widget-bloom-particles')).toBeVisible();

    // Reset nickname back to manufacturer name
    await page.getByTestId('edit-custom-car-name-btn').click();
    await page.getByTestId('reset-custom-car-name-btn').click();
    await expect(displayName).toContainText(originalName.trim());
  });

  test('T6-3: 360 video capture guide rules gate & sample quality analysis report', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await page.getByTestId('nav-tab-settings').click();
    await page.getByTestId('open-video-360-capture-btn').click();
    const modal = page.getByTestId('video-360-capture-modal');
    await expect(modal).toBeVisible();

    // Proceed button stays disabled until pre-capture rules are acknowledged
    const proceedBtn = page.getByTestId('video-rules-proceed-btn');
    await expect(proceedBtn).toBeDisabled();

    await page.getByTestId('video-rules-agree-checkbox').check();
    await expect(proceedBtn).toBeEnabled();
    await proceedBtn.click();

    await expect(page.getByTestId('video-upload-trigger-btn')).toBeVisible();
    await page.getByTestId('video-sample-demo-btn').click();
    await expect(page.getByTestId('video-analysis-report')).toBeVisible();
    await expect(page.getByTestId('video-analysis-report')).toContainText('밝기');
    await expect(page.getByTestId('video-analysis-report')).toContainText('채도');
  });

  test('T6-4: mobile 375px header vehicle selector bottom sheet renders unclipped', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/', { waitUntil: 'networkidle' });

    const trigger = page.getByTestId('header-vehicle-trigger');
    await expect(trigger).toBeVisible();
    await trigger.click();

    const sheet = page.getByTestId('header-vehicle-popover');
    await expect(sheet).toBeVisible();

    const box = await sheet.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(376);
      expect(box.height).toBeGreaterThan(200);
      expect(box.y + box.height).toBeLessThanOrEqual(813);
    }
  });

  test('T6-5: modal dialogs dismiss cleanly via Escape key and form inputs have accessible names', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await page.getByTestId('nav-tab-settings').click();
    // 1) Video 360 modal closes on Escape
    await page.getByTestId('open-video-360-capture-btn').click();
    await expect(page.getByTestId('video-360-capture-modal')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('video-360-capture-modal')).toBeHidden();

    // 2) Widget setup modal closes on Escape
    await page.getByTestId('mobile-lockscreen-widget-btn').click();
    await expect(page.getByTestId('widget-setup-modal')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('widget-setup-modal')).toBeHidden();

    // 3) Wash log form inputs have accessible names (no orphaned inputs)
    await page.getByTestId('nav-tab-washlog').click();
    await page.getByTestId('toggle-wash-log-form-btn').click();
    await expect(page.getByLabel('세차 일지 메모')).toBeVisible();
  });

  test('T6-6: paint weather condition strip, care planner (kit + coating check), cap hint & carwash safe filters', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    // 1) Weather tab: paint weather condition strip (clean streak + dust + coating work)
    await page.getByTestId('nav-tab-washlog').click();
    await expect(page.getByTestId('paint-weather-condition-strip')).toBeVisible();

    // 2) Products tab: starter kit builder, coating self-check, and dilution cap hint
    await page.getByTestId('nav-tab-products').click();
    const planner = page.getByTestId('car-care-planner-card');
    await expect(planner).toBeVisible();
    await page.getByTestId('kit-tier-thorough').click();
    await expect(page.getByTestId('starter-kit-panel')).toContainText('예상 준비 범위');

    await page.getByTestId('planner-tab-coating').click();
    await expect(page.getByTestId('coating-self-check-result')).toContainText('도장 보호력');
    await page.getByRole('tab', { name: /상세/ }).first().click();
    await expect(page.getByTestId('dilution-cap-hint')).toContainText('뚜껑');

    // 3) Carwashes tab: interactive OSM map, 10-min green filter, paint-safe chip, price sort & area search
    await page.getByTestId('nav-tab-carwashes').click();
    await expect(page.getByTestId('car-wash-interactive-map')).toBeVisible();
    await expect(page.getByTestId('map-color-legend')).toContainText('10분 이내');
    await page.getByTestId('drive-time-filter-under10').click();
    await page.getByTestId('drive-time-filter-all').click();
    await expect(page.getByTestId('carwash-filter-paint-safe')).toBeVisible();
    await page.getByTestId('carwash-filter-paint-safe').click();
    await page.getByTestId('wash-sort-price').click();
    await page.getByTestId('carwash-area-search').fill('강남');
    await expect(page.getByTestId('car-wash-results-grid')).toBeVisible();
  });
});
