import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const LAP_VIDEO = path.join(process.cwd(), 'tests/fixtures/car-lap.webm');

/** Stores a finished conversion the way the app does, so only one test runs the real one */
async function storeUserTurntable(page: Page, vehicleId: string) {
  await page.evaluate(async (id) => {
    const frames = await Promise.all(
      Array.from({ length: 20 }, async (_, i) => {
        const name = String(i).padStart(2, '0');
        const response = await fetch(`/cars/hyundai-ioniq-5/vr20/${name}.png`);
        return { position: i / 20, image: await response.blob() };
      }),
    );
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('car_wash_user_turntables', 1);
      open.onupgradeneeded = () =>
        open.result.createObjectStore('turntables', { keyPath: 'vehicleId' });
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const tx = open.result.transaction('turntables', 'readwrite');
        tx.objectStore('turntables').put({
          vehicleId: id,
          createdAt: new Date().toISOString(),
          frontPosition: 0.9,
          spinDirection: -1,
          paintHex: '#e8e8ea',
          frames,
        });
        tx.oncomplete = () => {
          open.result.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
    });
  }, vehicleId);
}

test.describe('360° car from the user video', () => {
  test('converts a lap video, registers an unlisted car, and shows it in the wash bay', async ({
    page,
  }) => {
    test.setTimeout(300_000);
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.getByTestId('header-vehicle-trigger').click();
    await page.getByTestId('register-unlisted-vehicle-btn').click();
    const modal = page.getByTestId('video-360-capture-modal');
    await expect(modal).toContainText('목록에 없는 차를 영상으로 등록하기');
    await page.getByTestId('video-rules-agree-checkbox').check();
    await page.getByTestId('video-rules-proceed-btn').click();
    await modal.getByLabel('차량 360도 동영상 파일 선택').setInputFiles(LAP_VIDEO);

    await page.getByTestId('video-turntable-build-btn').click({ timeout: 60_000 });
    await expect(page.getByTestId('video-turntable-progress')).toBeVisible();
    await expect(page.getByTestId('video-turntable-preview')).toBeVisible({
      timeout: 220_000,
    });

    // The background is gone and the car stands on the same floor line in every frame
    const scrub = page.getByTestId('video-turntable-scrub');
    const lastFrame = Number(await scrub.getAttribute('max'));
    expect(lastFrame).toBeGreaterThanOrEqual(17);
    const floors: number[] = [];
    for (const index of [0, 6, 12, 17]) {
      await scrub.fill(String(index));
      const measured = await page
        .getByTestId('video-turntable-frame')
        .evaluate(async (element) => {
          const image = new Image();
          image.src = element.style.backgroundImage.slice(5, -2);
          await image.decode();
          const canvas = document.createElement('canvas');
          canvas.width = image.width;
          canvas.height = image.height;
          const ctx = canvas.getContext('2d')!;
          ctx.drawImage(image, 0, 0);
          const { data } = ctx.getImageData(0, 0, image.width, image.height);
          let solid = 0;
          let floor = 0;
          for (let y = 0; y < image.height; y += 1) {
            let inRow = 0;
            for (let x = 0; x < image.width; x += 1) {
              if ((data[(y * image.width + x) * 4 + 3] ?? 0) > 200) inRow += 1;
            }
            solid += inRow;
            if (inRow > image.width * 0.01) floor = y;
          }
          return {
            coverage: solid / (image.width * image.height),
            corner: data[3],
            floor: floor / image.height,
          };
        });
      expect(measured.corner).toBe(0);
      expect(measured.coverage).toBeGreaterThan(0.08);
      expect(measured.coverage).toBeLessThan(0.65);
      floors.push(measured.floor);
    }
    expect(Math.max(...floors) - Math.min(...floors)).toBeLessThan(0.03);

    // The shown side becomes the front, and the first side has to be named before saving
    const angle = page.getByTestId('video-turntable-angle');
    await scrub.fill('2');
    await page.getByTestId('video-turntable-set-front').click();
    await expect(angle).toContainText('전면 (0°)');
    await expect(scrub).toHaveValue('0');
    await scrub.fill('3');
    await expect(angle).toContainText('옆면');
    const save = page.getByTestId('video-turntable-save-btn');
    await page.getByTestId('unlisted-brand-input').fill('마쓰다');
    await page.getByTestId('unlisted-model-input').fill('RX-7');
    await expect(save).toBeDisabled();
    await page.getByTestId('video-turntable-side-right').click();
    await expect(angle).toContainText('전측면 우');
    await page.getByTestId('video-turntable-side-left').click();
    await expect(angle).toContainText('전측면 좌');
    await save.click();
    await expect(modal).toBeHidden();

    // Same car on the home screen after a reload, rotating by keyboard and drag
    await expect(page).toHaveURL(/vehicle=my-car-/);
    await page.reload({ waitUntil: 'networkidle' });
    const stage = page.getByTestId('car-360-stage');
    await expect(stage).toHaveAttribute('aria-label', /마쓰다 RX-7/);
    await expect(page.getByTestId('home-oem-color-picker')).toHaveCount(0);
    const before = await stage.getAttribute('data-turntable-degree');
    await stage.press('ArrowRight');
    await expect(stage).not.toHaveAttribute('data-turntable-degree', before ?? '');

    await stage.click();
    const bay = page.getByTestId('wash-bay-hud');
    await expect(bay).toContainText('마쓰다 RX-7');
    await expect(page.getByTestId('bay-single-photo-notice')).toHaveCount(0);
    await expect(page.getByTestId('bay-viewpoint-rear')).toBeEnabled();
    await page.getByTestId('wash-bay-cancel-btn').click();

    // Recommendations work through a similar catalog vehicle
    await page.getByTestId('nav-tab-products').click();
    await expect(page.getByTestId('tab-panel-products')).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: '오류' })).toHaveCount(0);

    await page.getByTestId('nav-tab-home').click();
    await page.getByTestId('home-video-turntable-remove').click();
    await page.getByTestId('home-video-turntable-remove-confirm').click();
    await expect(stage).not.toHaveAttribute('aria-label', /마쓰다/);
    await page.getByTestId('header-vehicle-trigger').click();
    await expect(page.getByTestId('brand-btn-마쓰다')).toHaveCount(0);
  });

  test('replaces a one-photo car and goes back to the original photo', async ({
    page,
  }) => {
    await page.goto('/?vehicle=hyundai-avante-ad', { waitUntil: 'networkidle' });
    const section = page.getByTestId('home-video-turntable');
    await expect(section).toContainText('한 각도 사진만');
    await expect(page.getByTestId('home-oem-color-picker')).toBeVisible();

    await storeUserTurntable(page, 'hyundai-avante-ad');
    await page.reload({ waitUntil: 'networkidle' });
    await expect(section).toContainText('직접 올린 영상으로 만든');
    await expect(page.getByTestId('home-oem-color-picker')).toHaveCount(0);

    const stage = page.getByTestId('car-360-stage');
    const degrees = new Set<string | null>();
    for (let i = 0; i < 20; i += 1) {
      degrees.add(await stage.getAttribute('data-turntable-degree'));
      await stage.press('ArrowRight');
    }
    expect(degrees.size).toBe(20);

    // The bay shows the filmed car from every side, without a manufacturer mesh
    await stage.click();
    await page.getByTestId('bay-viewpoint-rear').click();
    await expect(page.getByTestId('bay-viewpoint-rear')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.getByTestId('wash-bay-cancel-btn').click();

    // It can be picked for tuning too, but keeps the paint and wheels of the video
    await page.getByTestId('home-tuning-btn').click();
    await page.getByTestId('tuning-use-my-car').click();
    await expect(page.getByTestId('tuning-photo-note')).toContainText('직접 찍은 영상');
    await expect(page.getByTestId('tuning-studio')).toHaveAttribute('data-load-state', 'ready');
    await expect(page.getByTestId('tuning-tab-paint')).toHaveCount(0);
    await expect(page.getByTestId('tuning-tab-wheel')).toHaveCount(0);
    await expect(page.getByTestId('tuning-tab-light')).toBeVisible();
    await page.keyboard.press('Escape');

    await page.getByTestId('home-video-turntable-remove').click();
    await page.getByTestId('home-video-turntable-remove-confirm').click();
    await expect(section).toContainText('한 각도 사진만');
    await expect(page.getByTestId('home-oem-color-picker')).toBeVisible();
    await page.reload({ waitUntil: 'networkidle' });
    await expect(section).toContainText('한 각도 사진만');
  });

  test('clears the filmed car together with the other local data', async ({
    page,
  }) => {
    await page.goto('/?vehicle=hyundai-avante-ad', { waitUntil: 'networkidle' });
    await storeUserTurntable(page, 'hyundai-avante-ad');
    await page.reload({ waitUntil: 'networkidle' });
    const section = page.getByTestId('home-video-turntable');
    await expect(section).toContainText('직접 올린 영상으로 만든');
    await page.getByTestId('nav-tab-settings').click();
    await page.getByTestId('settings-reset-vehicle-btn').click();
    await expect(page.getByTestId('settings-panel')).toContainText(
      '360° 영상·오염도·별명 데이터가 초기화',
    );
    await page.reload({ waitUntil: 'networkidle' });
    await expect(section).toContainText('한 각도 사진만');
  });

  test('explains a file that is not a playable video', async ({ page }) => {
    await page.goto('/?vehicle=hyundai-avante-ad', { waitUntil: 'networkidle' });
    await page.getByTestId('home-video-turntable-btn').click();
    await page.getByTestId('video-rules-agree-checkbox').check();
    await page.getByTestId('video-rules-proceed-btn').click();
    await page
      .getByTestId('video-360-capture-modal')
      .getByLabel('차량 360도 동영상 파일 선택')
      .setInputFiles({
        name: 'broken.mp4',
        mimeType: 'video/mp4',
        buffer: Buffer.from('not a video'),
      });
    await expect(
      page.getByRole('alert').filter({ hasText: '지원하지 않는 동영상' }),
    ).toBeVisible();
    await expect(page.getByTestId('video-turntable-builder')).toHaveCount(0);
  });
});
