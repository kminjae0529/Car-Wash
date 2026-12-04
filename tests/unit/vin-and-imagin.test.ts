import { describe, expect, it } from 'vitest';
import { matchCatalogVehicleByVin } from '@/server/vin-service';
import {
  buildImaginStudioUrl,
  buildImaginTurntableData,
  resolveImaginVehicleQuery,
} from '@/lib/imagin-studio';

describe('NHTSA VIN matcher & IMAGIN.studio 360 CDN builder', () => {
  it('matches Hyundai IONIQ 5, Tesla Model Y, and Genesis G80 to catalog IDs', () => {
    expect(matchCatalogVehicleByVin('HYUNDAI', 'IONIQ 5')?.id).toBe(
      'hyundai-ioniq-5',
    );
    expect(matchCatalogVehicleByVin('TESLA', 'Model Y')?.id).toBe(
      'tesla-model-y',
    );
    expect(matchCatalogVehicleByVin('GENESIS', 'G80')?.id).toBe('genesis-g80');
  });

  it('builds valid IMAGIN.studio 18-frame 360° turntable URLs when customer key is provided', () => {
    const q = resolveImaginVehicleQuery('porsche-911');
    expect(q).toEqual({ make: 'porsche', modelFamily: '911', modelYear: '2025' });

    const url = buildImaginStudioUrl({
      customerKey: 'demo-key',
      make: 'porsche',
      modelFamily: '911',
      modelYear: '2025',
      paintDescription: 'guards-red',
      angle: '200',
    });
    expect(url).toContain('https://cdn.imagin.studio/getimage?');
    expect(url).toContain('make=porsche');
    expect(url).toContain('modelFamily=911');
    expect(url).toContain('paintDescription=guards-red');

    const turntable = buildImaginTurntableData(
      'porsche-911',
      'guards-red',
      'demo-key',
    );
    expect(turntable?.mode).toBe('vr360');
    expect(turntable?.frames).toHaveLength(18);
  });
});
