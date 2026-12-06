import {
  TARGET_6_BRANDS,
  cssLuminance,
  expect,
  fetchCatalog,
  installNoPaidApiGuard,
  parseCssRgb,
  rgbDistance,
  selectVehicleViaQuickJump,
  test,
  waitForInitialSwatchVisualReady,
  waitForSwatchChangeSettled,
  readStageVisualSignature,
  type StageVisualSignature,
} from './helpers';

test.describe('Tier 4 — Full 6-Brand x All Models x All OEM Colors Rendering Matrix', () => {
  for (const brand of TARGET_6_BRANDS) {
    test(`T4-6B-MATRIX [${brand}]: Every registered model x every OEM swatch renders cleanly without 404, Canvas errors, or paid APIs`, async ({
      page,
      request,
    }) => {
      test.setTimeout(480_000);
      const guard = installNoPaidApiGuard(page);

      const catalog = await fetchCatalog(request);
      const brandVehicles = catalog.vehicles.filter((v) => v.brand === brand);
      expect(
        brandVehicles.length,
        `Expected >= 1 registered vehicle for brand ${brand}`,
      ).toBeGreaterThanOrEqual(1);

      await page.goto('/?tab=home', { waitUntil: 'domcontentloaded' });
      await page.getByTestId('home-toggle-vehicle-picker').click();
      await page.getByTestId('toggle-car-editor-btn').click();

      const quickJump = page.locator('select[name="vehicleId"]').first();
      const garageHeading = page.getByTestId('my-car-garage-widget').locator('h2');
      const editorPanel = page.getByTestId('car-state-editor-panel');
      await expect(editorPanel).toBeVisible();

      for (const vehicle of brandVehicles) {
        await selectVehicleViaQuickJump(page, vehicle.id);
        await expect(quickJump).toHaveValue(vehicle.id);
        await expect(garageHeading).toContainText(
          `${vehicle.brand} ${vehicle.modelNameKo} (`,
        );
        await expect(editorPanel).toContainText(
          `${vehicle.modelNameKo} 출시 순정 색상 (`,
        );

        const swatches = editorPanel.locator('[data-testid^="color-swatch-"]');
        const swatchCount = await swatches.count();
        expect(
          swatchCount,
          `${vehicle.id} (${vehicle.modelNameKo}) must have >= 1 OEM color swatch`,
        ).toBeGreaterThanOrEqual(1);

        const swatchSamples: Array<{
          index: number;
          cssRgb: readonly [number, number, number] | null;
          renderedRgb: readonly [number, number, number];
        }> = [];

        let prevCssRgb: readonly [number, number, number] | null = null;
        let prevIsMatte = false;

        for (let i = 0; i < swatchCount; i += 1) {
          const swatch = swatches.nth(i);
          const cssBg = await swatch
            .locator('span')
            .first()
            .evaluate((el) => window.getComputedStyle(el).backgroundColor);
          const curCssRgb = parseCssRgb(cssBg);
          const curIsMatte = (await swatch.innerText()).includes('무광');
          const wasSelected = (await swatch.getAttribute('aria-pressed')) === 'true';

          let sig: StageVisualSignature;
          if (wasSelected) {
            sig = await waitForInitialSwatchVisualReady(page, {
              swatchCssRgb: curCssRgb,
              isMatte: curIsMatte,
            });
          } else {
            const prevSnap = await readStageVisualSignature(page);
            await swatch.click();
            await expect(swatch).toHaveAttribute('aria-pressed', 'true');
            sig = await waitForSwatchChangeSettled(page, prevSnap, {
              prevCssRgb,
              curCssRgb,
              prevIsMatte,
              curIsMatte,
            });
          }

          expect(
            sig.ready && sig.nonTransparentCount > 0,
            `${vehicle.id} swatch[${i}] rendered empty/broken visual`,
          ).toBe(true);

          swatchSamples.push({
            index: i,
            cssRgb: curCssRgb,
            renderedRgb: [sig.avgR, sig.avgG, sig.avgB],
          });

          prevCssRgb = curCssRgb;
          prevIsMatte = curIsMatte;
        }

        // Verify every contrasting swatch from swatch[0] differentiates rendered pixels (luminance-aware thresholds)
        const firstSample = swatchSamples[0];
        if (firstSample?.cssRgb) {
          for (let k = 1; k < swatchSamples.length; k += 1) {
            const sk = swatchSamples[k];
            if (!sk?.cssRgb) continue;
            const cssDistFromFirst = rgbDistance(firstSample.cssRgb, sk.cssRgb);
            const visDist = rgbDistance(firstSample.renderedRgb, sk.renderedRgb);
            const maxLum = Math.max(
              cssLuminance(firstSample.cssRgb),
              cssLuminance(sk.cssRgb),
            );
            if (cssDistFromFirst > 150) {
              expect(
                visDist,
                `${vehicle.id} (${vehicle.modelNameKo}) swatch[${sk.index}] (cssDist=${cssDistFromFirst.toFixed(1)} from swatch[0]) failed to differentiate rendered pixels (visDist=${visDist.toFixed(2)})`,
              ).toBeGreaterThan(7);
            } else if (
              cssDistFromFirst > 125 ||
              (cssDistFromFirst > 90 && maxLum >= 0.42)
            ) {
              expect(
                visDist,
                `${vehicle.id} (${vehicle.modelNameKo}) swatch[${sk.index}] (cssDist=${cssDistFromFirst.toFixed(1)} from swatch[0], maxLum=${maxLum.toFixed(2)}) failed to differentiate rendered pixels (visDist=${visDist.toFixed(2)})`,
              ).toBeGreaterThan(5);
            } else if (cssDistFromFirst > 90) {
              expect(
                visDist,
                `${vehicle.id} (${vehicle.modelNameKo}) dark-to-dark-grey swatch[${sk.index}] (cssDist=${cssDistFromFirst.toFixed(1)} from swatch[0], maxLum=${maxLum.toFixed(2)}) failed to differentiate rendered pixels (visDist=${visDist.toFixed(2)})`,
              ).toBeGreaterThan(2.2);
            }
          }
        }

        // Also check max rendered differentiation across all contrasting pairs (luminance-aware)
        let hasPairsOver150 = false;
        let maxRenderedDistOver150 = 0;
        let hasPairsOver120 = false;
        let maxRenderedDistOver120 = 0;
        let hasBrightPairsOver80 = false;
        let maxRenderedDistBrightOver80 = 0;
        let hasPairsOver80 = false;
        let maxRenderedDistOver80 = 0;
        let hasBrightPairsOver60 = false;
        let maxRenderedDistBrightOver60 = 0;
        let hasPairsOver60 = false;
        let maxRenderedDistOver60 = 0;
        for (let a = 0; a < swatchSamples.length; a += 1) {
          for (let b = a + 1; b < swatchSamples.length; b += 1) {
            const sa = swatchSamples[a];
            const sb = swatchSamples[b];
            if (!sa?.cssRgb || !sb?.cssRgb) continue;
            const cssDist = rgbDistance(sa.cssRgb, sb.cssRgb);
            const visDist = rgbDistance(sa.renderedRgb, sb.renderedRgb);
            const maxLum = Math.max(
              cssLuminance(sa.cssRgb),
              cssLuminance(sb.cssRgb),
            );
            if (cssDist > 150) {
              hasPairsOver150 = true;
              if (visDist > maxRenderedDistOver150) {
                maxRenderedDistOver150 = visDist;
              }
            }
            if (cssDist > 120) {
              hasPairsOver120 = true;
              if (visDist > maxRenderedDistOver120) {
                maxRenderedDistOver120 = visDist;
              }
            }
            if (cssDist > 80) {
              hasPairsOver80 = true;
              if (visDist > maxRenderedDistOver80) {
                maxRenderedDistOver80 = visDist;
              }
              if (maxLum >= 0.4) {
                hasBrightPairsOver80 = true;
                if (visDist > maxRenderedDistBrightOver80) {
                  maxRenderedDistBrightOver80 = visDist;
                }
              }
            }
            if (cssDist > 60) {
              hasPairsOver60 = true;
              if (visDist > maxRenderedDistOver60) {
                maxRenderedDistOver60 = visDist;
              }
              if (maxLum >= 0.4) {
                hasBrightPairsOver60 = true;
                if (visDist > maxRenderedDistBrightOver60) {
                  maxRenderedDistBrightOver60 = visDist;
                }
              }
            }
          }
        }

        if (hasPairsOver150) {
          expect(
            maxRenderedDistOver150,
            `${vehicle.id} (${vehicle.modelNameKo}) strongly contrasting OEM swatches (cssDist > 150) failed to differentiate rendered pixels (maxDist=${maxRenderedDistOver150.toFixed(2)})`,
          ).toBeGreaterThan(7);
        } else if (hasPairsOver120) {
          expect(
            maxRenderedDistOver120,
            `${vehicle.id} (${vehicle.modelNameKo}) contrasting OEM swatches (cssDist > 120) failed to differentiate rendered pixels (maxDist=${maxRenderedDistOver120.toFixed(2)})`,
          ).toBeGreaterThan(5.5);
        } else if (hasBrightPairsOver80) {
          expect(
            maxRenderedDistBrightOver80,
            `${vehicle.id} (${vehicle.modelNameKo}) contrasting bright OEM swatches (cssDist > 80, maxLum >= 0.40) failed to differentiate rendered pixels (maxDist=${maxRenderedDistBrightOver80.toFixed(2)})`,
          ).toBeGreaterThan(4);
        } else if (hasPairsOver80) {
          expect(
            maxRenderedDistOver80,
            `${vehicle.id} (${vehicle.modelNameKo}) contrasting dark OEM swatches (cssDist > 80) failed to differentiate rendered pixels (maxDist=${maxRenderedDistOver80.toFixed(2)})`,
          ).toBeGreaterThan(2.2);
        } else if (hasBrightPairsOver60) {
          expect(
            maxRenderedDistBrightOver60,
            `${vehicle.id} (${vehicle.modelNameKo}) moderately contrasting bright OEM swatches (cssDist > 60) failed to differentiate rendered pixels (maxDist=${maxRenderedDistBrightOver60.toFixed(2)})`,
          ).toBeGreaterThan(4);
        } else if (hasPairsOver60) {
          expect(
            maxRenderedDistOver60,
            `${vehicle.id} (${vehicle.modelNameKo}) moderately contrasting dark OEM swatches (cssDist > 60) failed to differentiate rendered pixels (maxDist=${maxRenderedDistOver60.toFixed(2)})`,
          ).toBeGreaterThan(2.0);
        }
      }

      guard.assertClean();
    });
  }
});
