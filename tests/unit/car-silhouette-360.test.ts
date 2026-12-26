import { existsSync, readdirSync } from 'node:fs';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  buildRenderStateKey,
  canReuseRenderedBuffer,
  CarSilhouette360,
  resolveCanonicalProfileKey,
  resolveEffectiveVr360,
  resolvePrewarmDecision,
  resolveStageContainerClass,
  selectCanonicalReferenceFrame,
  type CarSilhouette360Props,
} from '@/components/features/CarSilhouette360';
import {
  MyCarMiniWidget,
  MyCarToolbarWidget,
} from '@/components/features/MyCarMiniWidget';
import { getVehicleColorPresets } from '@/data/vehicle-colors';
import { getVehicleTurntableData, isGeneratedVehicleImage } from '@/data/vehicle-photos';
import { VEHICLE_MODELS } from '@/data/vehicles';
import { describeDirtStatus } from '@/lib/dirt-analyzer';

function createDefaultViewerProps(
  overrides: Partial<CarSilhouette360Props> = {},
): CarSilhouette360Props {
  const colors = getVehicleColorPresets('hyundai-ioniq-5');
  const firstColor = colors[0] ?? {
    id: 'atlas-white',
    nameKo: '아틀라스 화이트',
    hex: '#f1f5f9',
    accentHex: '#cbd5e1',
  };
  return {
    vehicleId: 'hyundai-ioniq-5',
    vehicleName: '현대자동차 아이오닉 5',
    segment: 'ev',
    color: firstColor,
    materialId: 'gloss-paint',
    activeAngle: 'front',
    onAngleChange: () => {},
    viewMode: 'model',
    photos: {},
    dirt: {
      dustLevel: 40,
      mudLevel: 35,
      waterSpotLevel: 25,
      bugLevel: 30,
      wheelDustLevel: 45,
      overallDirtScore: 40,
      cleanlinessScore: 60,
      analyzedAt: '2026-12-04T00:00:00Z',
      ...describeDirtStatus(40),
    },
    ...overrides,
  };
}

describe('CarSilhouette360: Pure State & Render-Key Helpers', () => {
  it('prevents stale-angle and OEM-flash reuse when vehicleId or rawImageSrc changes', () => {
    const meta = {
      vehicleId: 'hyundai-ioniq-5',
      rawImageSrc: '/cars/hyundai-ioniq-5/vr20/00.png',
    };

    // Same vehicle + same angle frame (e.g., color or matte change) -> safe to reuse until Pass 3 finishes
    expect(
      canReuseRenderedBuffer(
        meta,
        'hyundai-ioniq-5',
        '/cars/hyundai-ioniq-5/vr20/00.png',
      ),
    ).toBe(true);

    // Same vehicle + DIFFERENT angle frame -> MUST return false (no stale-angle image!)
    expect(
      canReuseRenderedBuffer(
        meta,
        'hyundai-ioniq-5',
        '/cars/hyundai-ioniq-5/vr20/05.png',
      ),
    ).toBe(false);

    // Different vehicle -> MUST return false (no OEM flash or cross-vehicle stale frame!)
    expect(
      canReuseRenderedBuffer(
        meta,
        'genesis-g90',
        '/cars/genesis-g90/vr18/00.png',
      ),
    ).toBe(false);

    expect(canReuseRenderedBuffer(null, 'hyundai-ioniq-5', '/cars/hyundai-ioniq-5/vr20/00.png')).toBe(
      false,
    );
  });

  it('keys render state across vehicleId, rawImageSrc, colorId, targetHex, accentHex, and isMatte', () => {
    const base = {
      vehicleId: 'hyundai-ioniq-5',
      rawImageSrc: '/cars/hyundai-ioniq-5/vr20/00.png',
      colorId: 'abyss-black',
      targetHex: '#1c222a',
      accentHex: '#0e1217',
      isMatte: false,
      maxDimension: 1280,
    };
    const kBase = buildRenderStateKey(base);
    expect(buildRenderStateKey({ ...base, isMatte: true })).not.toBe(kBase);
    expect(buildRenderStateKey({ ...base, accentHex: '#20262f' })).not.toBe(kBase);
    expect(buildRenderStateKey({ ...base, rawImageSrc: '/cars/hyundai-ioniq-5/vr20/01.png' })).not.toBe(kBase);
    expect(buildRenderStateKey({ ...base, vehicleId: 'hyundai-ioniq-6' })).not.toBe(kBase);
  });

  it('disables VR360 when overridePhotoSrc is active and selects side/3-quarter canonical reference frames', () => {
    const vrTurntable = getVehicleTurntableData('renault-qm6');
    expect(resolveEffectiveVr360(vrTurntable)).toBe(true);
    expect(
      resolveEffectiveVr360(vrTurntable, '/cars/naver/renault-qm6-2021.png'),
    ).toBe(false);

    const studioTurntable = getVehicleTurntableData('audi-a6');
    expect(resolveEffectiveVr360(studioTurntable)).toBe(false);

    // kia-sorento-mq4 defaults to a front 10° frame with large grille; canonical reference must pick side/3-quarter
    const sorentoTurntable = getVehicleTurntableData('kia-sorento-mq4');
    const refFrame = selectCanonicalReferenceFrame(sorentoTurntable);
    expect(refFrame).not.toBeNull();
    const deg = refFrame?.degree ?? 0;
    const inSideBand = (deg >= 60 && deg <= 110) || (deg >= 250 && deg <= 300);
    expect(inSideBand).toBe(true);

    expect(resolveCanonicalProfileKey('renault-qm6')).toBe('renault-qm6');
    expect(
      resolveCanonicalProfileKey('renault-qm6', '/cars/naver/renault-qm6-2021.png'),
    ).toBe('renault-qm6:override:/cars/naver/renault-qm6-2021.png');
  });

  it('drives prewarm decisions via needsRecolor/isMatte without atlas-white hardcoding', () => {
    expect(
      resolvePrewarmDecision({
        isCutoutMode: true,
        isVr360: true,
        isMatte: true,
        needsRecolor: false,
      }),
    ).toBe(true);

    expect(
      resolvePrewarmDecision({
        isCutoutMode: true,
        isVr360: true,
        isMatte: false,
        needsRecolor: true,
      }),
    ).toBe(true);

    expect(
      resolvePrewarmDecision({
        isCutoutMode: true,
        isVr360: true,
        isMatte: false,
        needsRecolor: false,
      }),
    ).toBe(false);

    expect(
      resolvePrewarmDecision({
        isCutoutMode: true,
        isVr360: false,
        isMatte: true,
        needsRecolor: true,
      }),
    ).toBe(false);
  });

  it('merges custom stage className cleanly via tailwind-merge so h-full overrides h-24', () => {
    const compactDefault = resolveStageContainerClass({
      isCutoutMode: true,
      isDragging: false,
      compact: true,
    });
    expect(compactDefault).toContain('h-24');

    const toolbarThumb = resolveStageContainerClass({
      isCutoutMode: true,
      isDragging: false,
      compact: true,
      className: 'h-full w-full rounded-none border-0',
    });
    expect(toolbarThumb).toContain('h-full');
    expect(toolbarThumb).not.toContain('h-24');
    expect(toolbarThumb).toContain('rounded-none');
    expect(toolbarThumb).not.toContain('rounded-2xl');
    expect(toolbarThumb).toContain('border-0');
  });
});

describe('CarSilhouette360 & MyCarMiniWidget: SSR Rendering, Matte, Zero Paid API & Clipping', () => {
  it('renders canvas + hidden img in model mode and removes global CSS matte filter', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        CarSilhouette360,
        createDefaultViewerProps({ materialId: 'matte-paint' }),
      ),
    );
    expect(html).toContain('data-testid="car-360-canvas"');
    expect(html).toContain('<img');
    expect(html).toContain('opacity-0');
    expect(html).not.toContain('contrast(0.94)');
    expect(html).not.toContain('saturate(0.88)');
  });

  it('disables 360° scrubber and displays year-variant label when overridePhotoSrc is active', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        CarSilhouette360,
        createDefaultViewerProps({
          vehicleId: 'renault-qm6',
          vehicleName: '르노코리아 QM6',
          overridePhotoSrc: '/cars/naver/renault-qm6-2021.png',
        }),
      ),
    );
    expect(html).not.toContain('data-testid="car-360-scrubber"');
    expect(html).toContain('연식 스튜디오 뷰');
    expect(html).toContain('/cars/naver/renault-qm6-2021.png');
  });

  it('never emits paid cdn.imagin.studio URLs', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        CarSilhouette360,
        createDefaultViewerProps({
          vehicleId: 'audi-a6',
          vehicleName: '아우디 A6',
          segment: 'sedan',
        }),
      ),
    );
    expect(html).not.toContain('cdn.imagin.studio');
  });

  it('renders MyCarToolbarWidget with h-full thumbnail and a single car-dirt-badge-compact, while MyCarMiniWidget keeps h-24', () => {
    const vehicle =
      VEHICLE_MODELS.find((v) => v.id === 'hyundai-ioniq-5') ?? VEHICLE_MODELS[0];
    expect(vehicle).toBeDefined();
    if (!vehicle) return;

    const toolbarHtml = renderToStaticMarkup(
      React.createElement(MyCarToolbarWidget, {
        vehicle,
        materialId: 'gloss-paint',
        onEditMyCar: () => {},
      }),
    );

    expect(toolbarHtml).toContain('h-full');
    expect(toolbarHtml).not.toContain('h-24');
    // Decorative thumbnail inside toolbar <button> must not embed nested interactive semantics
    expect(toolbarHtml).not.toContain('role="region"');
    expect(toolbarHtml).not.toContain('tabindex="0"');
    const badgeMatches = toolbarHtml.match(/data-testid="car-dirt-badge-compact"/g) ?? [];
    expect(badgeMatches).toHaveLength(1);

    const mobileHtml = renderToStaticMarkup(
      React.createElement(MyCarMiniWidget, {
        vehicle,
        materialId: 'gloss-paint',
        isOpen: true,
        onClose: () => {},
        onOpen: () => {},
        onEditMyCar: () => {},
      }),
    );
    expect(mobileHtml).toContain('h-24');
    const mobileBadges = mobileHtml.match(/data-testid="car-dirt-badge-compact"/g) ?? [];
    expect(mobileBadges).toHaveLength(1);
  });

  it('verifies autoSpin useEffect has an explicit dependency array', () => {
    const source = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/features/CarSilhouette360.tsx'),
      'utf8',
    );
    expect(source).toContain('}, [autoSpin, viewMode, isVr360]);');
  });
});

describe('generated vehicle images', () => {
  it('has a cut-out image file for every generated car and says that it is not a photo', () => {
    const ids = readdirSync('vehicle-originals')
      .filter((name) => name.endsWith('.png'))
      .map((name) => name.slice(0, -'.png'.length));
    for (const id of ids.filter(isGeneratedVehicleImage)) {
      const src = getVehicleTurntableData(id).frames[0]?.src.split('?')[0];
      expect(src).toBe(`/cars/${id}/studio.png`);
      expect(existsSync(`public${src}`)).toBe(true);
    }
    expect(ids.filter(isGeneratedVehicleImage).length).toBeGreaterThanOrEqual(38);
    expect(isGeneratedVehicleImage('hyundai-ioniq-5')).toBe(false);
  });
});
