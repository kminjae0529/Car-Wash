import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { matchCatalogVehicleByVin } from '@/server/vin-service';
import {
  buildImaginStudioUrl,
  buildImaginTurntableData,
  getClientImaginCustomerKey,
  resolveImaginVehicleQuery,
} from '@/lib/imagin-studio';

function collectSourceFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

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

  it('prioritizes current non-discontinued base models over older generations and derivatives', () => {
    expect(matchCatalogVehicleByVin('HYUNDAI', 'Avante')?.id).toBe(
      'hyundai-avante-cn7',
    );
    expect(matchCatalogVehicleByVin('HYUNDAI', 'Sonata')?.id).toBe(
      'hyundai-sonata',
    );
    expect(matchCatalogVehicleByVin('HYUNDAI', 'Santa Fe')?.id).toBe(
      'hyundai-santafe-mx5',
    );
    expect(matchCatalogVehicleByVin('HYUNDAI', 'Tucson')?.id).toBe(
      'hyundai-tucson',
    );
    expect(matchCatalogVehicleByVin('HYUNDAI', 'Grandeur')?.id).toBe(
      'hyundai-grandeur-gn7',
    );
    expect(matchCatalogVehicleByVin('HYUNDAI', 'Kona')?.id).toBe(
      'hyundai-kona',
    );
    expect(matchCatalogVehicleByVin('KIA', 'Niro')?.id).toBe('kia-niro');
    expect(matchCatalogVehicleByVin('KIA', 'K5')?.id).toBe('kia-k5');
    expect(matchCatalogVehicleByVin('KIA', 'K7')?.id).toBe('kia-k7');
    expect(matchCatalogVehicleByVin('KIA', 'Sorento')?.id).toBe(
      'kia-sorento-mq4',
    );
    expect(matchCatalogVehicleByVin('KIA', 'Sportage')?.id).toBe(
      'kia-sportage',
    );
    expect(matchCatalogVehicleByVin('KIA', 'Carnival')?.id).toBe(
      'kia-carnival-ka4',
    );
  });

  it('preserves explicit generation, performance, EV, US-alias, and BMW/Benz/Audi trim queries', () => {
    // Explicit variants & older generations
    expect(matchCatalogVehicleByVin('HYUNDAI', 'Avante N')?.id).toBe(
      'hyundai-avante-n',
    );
    expect(matchCatalogVehicleByVin('HYUNDAI', 'Sonata LF')?.id).toBe(
      'hyundai-sonata-lf',
    );
    expect(matchCatalogVehicleByVin('KIA', 'Niro EV')?.id).toBe('kia-niro-ev');
    expect(matchCatalogVehicleByVin('BMW', '5 Series G30')?.id).toBe(
      'bmw-5-series-g30',
    );

    // US-market NHTSA aliases
    expect(matchCatalogVehicleByVin('HYUNDAI', 'Elantra')?.id).toBe(
      'hyundai-avante-cn7',
    );
    expect(matchCatalogVehicleByVin('HYUNDAI', 'Elantra N')?.id).toBe(
      'hyundai-avante-n',
    );
    expect(matchCatalogVehicleByVin('HYUNDAI', 'Azera')?.id).toBe(
      'hyundai-grandeur-gn7',
    );
    expect(matchCatalogVehicleByVin('KIA', 'Optima')?.id).toBe('kia-k5');
    expect(matchCatalogVehicleByVin('KIA', 'Sedona')?.id).toBe(
      'kia-carnival-ka4',
    );

    // BMW trim tokens (without conflating M340i/M550i with M3/M5)
    expect(matchCatalogVehicleByVin('BMW', '530i')?.id).toBe('bmw-5-series');
    expect(matchCatalogVehicleByVin('BMW', '520i')?.id).toBe('bmw-5-series');
    expect(matchCatalogVehicleByVin('BMW', 'M550i')?.id).toBe('bmw-5-series');
    expect(matchCatalogVehicleByVin('BMW', '320i')?.id).toBe('bmw-3-series');
    expect(matchCatalogVehicleByVin('BMW', 'M340i')?.id).toBe('bmw-3-series');
    expect(matchCatalogVehicleByVin('BMW', '740i')?.id).toBe('bmw-7-series');

    // Mercedes-Benz class & AMG trim tokens
    expect(matchCatalogVehicleByVin('MERCEDES-BENZ', 'E300')?.id).toBe(
      'benz-e-class',
    );
    expect(matchCatalogVehicleByVin('MERCEDES-BENZ', 'C200')?.id).toBe(
      'benz-c-class',
    );
    expect(matchCatalogVehicleByVin('MERCEDES-BENZ', 'S580')?.id).toBe(
      'benz-s-class',
    );
    expect(matchCatalogVehicleByVin('MERCEDES-BENZ', 'GLC300')?.id).toBe(
      'benz-glc',
    );
    expect(matchCatalogVehicleByVin('MERCEDES-BENZ', 'GLE350')?.id).toBe(
      'benz-gle',
    );
    expect(matchCatalogVehicleByVin('MERCEDES-AMG', 'G63')?.id).toBe(
      'benz-amg-g63',
    );

    // Audi trim tokens
    expect(matchCatalogVehicleByVin('AUDI', 'A6 45 TFSI quattro')?.id).toBe(
      'audi-a6',
    );
  });

  it('enforces F15 zero paid APIs: imagin-studio is disabled and never imported in src/', () => {
    expect(getClientImaginCustomerKey()).toBeUndefined();
    const srcRoot = path.resolve(process.cwd(), 'src');
    const files = collectSourceFiles(srcRoot);
    const imaginFile = path.resolve(srcRoot, 'lib/imagin-studio.ts');
    const offenders = files
      .filter((f) => path.resolve(f) !== imaginFile)
      .filter((f) => {
        const content = fs.readFileSync(f, 'utf8');
        return (
          content.includes('imagin-studio') ||
          content.includes('cdn.imagin.studio') ||
          content.includes('IMAGIN_CDN_URL')
        );
      });
    expect(offenders).toEqual([]);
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
