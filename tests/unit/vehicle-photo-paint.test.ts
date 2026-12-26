import { existsSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getVehicleColorPresets,
  isLowFidelityRepaint,
  PHOTO_ORIGINAL_COLOR_ID,
  VEHICLE_OEM_COLORS,
} from '@/data/vehicle-colors';
import { VEHICLE_PHOTO_PAINT } from '@/data/vehicle-photo-paint';
import { getVehicleTurntableData } from '@/data/vehicle-photos';
import { VEHICLE_MODELS } from '@/data/vehicles';
import { isPhotoShownAsIs } from '@/lib/car-frame-renderer';
import { loadVehicleGarageState } from '@/lib/car-garage-storage';
import {
  clearRecolorCaches,
  getCanonicalBaseProfile,
  setCanonicalBaseProfile,
} from '@/lib/car-paint-recolor';

const STORAGE_KEY = 'car_wash_garage_v1:benz-e-class';

function stubStorage(entries: Record<string, string>) {
  vi.stubGlobal('window', {
    localStorage: { getItem: (key: string) => entries[key] ?? null },
  });
}

describe('source photo paint', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('puts exactly one photo-native color first for every vehicle that has a photo', () => {
    for (const { id } of VEHICLE_MODELS) {
      if (getVehicleTurntableData(id).frames.length === 0) continue;
      const presets = getVehicleColorPresets(id);
      const paint = VEHICLE_PHOTO_PAINT[id];
      expect(paint, id).toBeDefined();
      expect(presets[0]?.id, id).toBe(paint?.colorId ?? PHOTO_ORIGINAL_COLOR_ID);
      expect(presets.filter((c) => c.isPhotoNative), id).toHaveLength(1);
      for (const oem of VEHICLE_OEM_COLORS[id] ?? []) {
        expect(presets.some((c) => c.id === oem.id), `${id}:${oem.id}`).toBe(true);
      }
    }
  });

  it('has every referenced photo file on disk', () => {
    for (const { id } of VEHICLE_MODELS) {
      for (const { src } of getVehicleTurntableData(id).frames) {
        expect(existsSync(path.join(process.cwd(), 'public', src.split('?')[0]!)), src).toBe(true);
      }
    }
  });

  it('shows the native color untouched except in another finish or a year-specific photo', () => {
    const [native, other] = getVehicleColorPresets('benz-e-class');
    if (!native || !other) throw new Error('missing presets');
    expect(isPhotoShownAsIs(native, false, 'benz-e-class')).toBe(true);
    expect(isPhotoShownAsIs(native, true, 'benz-e-class')).toBe(false);
    expect(isPhotoShownAsIs(other, false, 'benz-e-class')).toBe(false);
    expect(isPhotoShownAsIs(native, false, 'benz-e-class:override:/a.webp')).toBe(false);
  });

  it('flags light repaints of dark photos only', () => {
    const color = (id: string, colorId: string) => {
      const preset = getVehicleColorPresets(id).find((c) => c.id === colorId);
      if (!preset) throw new Error(`${id}:${colorId}`);
      return isLowFidelityRepaint(id, preset);
    };
    expect(color('benz-e-class', 'polar-white')).toBe(true);
    expect(color('benz-e-class', 'nautic-blue')).toBe(false);
    expect(color('hyundai-ioniq-5', 'lucid-blue')).toBe(false);
    // Dark as well, but this image knows where its paint is
    expect(color('renault-sm7', 'white-pearl')).toBe(false);
  });

  it('uses the measured paint when a colored body was detected as neutral', () => {
    const neutral = {
      type: 'dark-black',
      subType: 'dark-grey',
      medianBodyLum: 0.3,
      p15BodyLum: 0.1,
      p85BodyLum: 0.5,
      dominantHueDeg: null,
      dominantSat: 0.1,
    } as const;
    clearRecolorCaches();
    setCanonicalBaseProfile('kia-ev9-gt', neutral);
    setCanonicalBaseProfile('benz-e-class', neutral);
    const blue = getCanonicalBaseProfile('kia-ev9-gt');
    expect(blue?.type).toBe('chromatic');
    expect(blue?.dominantHueDeg).toBeGreaterThan(180);
    expect(blue?.dominantHueDeg).toBeLessThan(220);
    expect(getCanonicalBaseProfile('benz-e-class')?.type).toBe('dark-black');
    clearRecolorCaches();
  });

  it('moves an automatic legacy default to the photo color but keeps a chosen one', () => {
    stubStorage({});
    expect(loadVehicleGarageState('benz-e-class').colorId).toBe('obsidian-black');

    stubStorage({ [STORAGE_KEY]: JSON.stringify({ colorId: 'polar-white' }) });
    expect(loadVehicleGarageState('benz-e-class').colorId).toBe('obsidian-black');

    stubStorage({
      [STORAGE_KEY]: JSON.stringify({ colorId: 'polar-white', isColorChosen: true }),
    });
    expect(loadVehicleGarageState('benz-e-class')).toMatchObject({
      colorId: 'polar-white',
      isColorChosen: true,
    });

    stubStorage({ [STORAGE_KEY]: JSON.stringify({ colorId: 'nautic-blue' }) });
    expect(loadVehicleGarageState('benz-e-class').colorId).toBe('nautic-blue');
  });
});
