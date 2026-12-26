import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  RANKINGS_BY_VEHICLE_ID,
  SURFACE_MATERIALS,
  SURFACE_MATERIAL_BY_ID,
  VEHICLE_MODELS,
  VEHICLE_MODEL_BY_ID,
  VEHICLE_POPULARITY_RANKINGS,
  WASH_PRODUCTS,
  WASH_PRODUCT_BY_ID,
} from '@/data';
import {
  VEHICLE_OEM_COLORS,
  getVehicleColorPresets,
} from '@/data/vehicle-colors';
import { getVehicleTurntableData } from '@/data/vehicle-photos';
import { getVehicleYearVariants } from '@/data/vehicle-years';
import {
  CORE_MATERIAL_IDS,
  PRODUCT_CATEGORIES,
  SURFACE_MATERIAL_IDS,
  SurfaceMaterialSchema,
  VEHICLE_SEGMENTS,
  VehicleModelSchema,
  VehiclePopularityEntrySchema,
  WashProductSchema,
  type ResearchSource,
  type SurfaceMaterialId,
} from '@/types/wash';

const MATTE_CRITICAL_EXCLUDED_IDS = [
  'gyeon-q2m-bathe-plus',
  'sonax-gloss-shampoo',
  'meguiars-gold-class',
  'bullsone-new-crystal-bubble',
  'xpel-ceramic-boost',
  'optimum-no-rinse',
  'bullsone-crystal-coat-plus',
  'the-class-bullet',
  'sonax-bsd',
  'gyeon-q2m-wetcoat',
  'turtle-wax-ceramic-spray',
] as const;

const MATTE_CAUTION_EXCLUDED_IDS = [
  'glossbro-bubble-bomb',
  'bilt-hamber-touch-less',
  'fireball-snow-foam',
  'carpro-ironx',
  'glossbro-blood-iron',
] as const;

const FACTORY_MATTE_VEHICLE_IDS = [
  'hyundai-ioniq-5',
  'hyundai-santafe-mx5',
  'kia-ev6',
  'genesis-g80',
  'genesis-gv70',
  'bmw-5-series',
] as const;

const ALCANTARA_VEHICLE_IDS = [
  'kia-ev6',
  'genesis-g80',
  'genesis-gv70',
  'tesla-model-y',
  'bmw-5-series',
] as const;

describe('1. Schema Validation & Cardinality', () => {
  it('validates all 8 SurfaceMaterial records and core material flags', () => {
    expect(SURFACE_MATERIALS).toHaveLength(8);
    const ids = new Set(SURFACE_MATERIALS.map((m) => m.id));
    for (const expectedId of SURFACE_MATERIAL_IDS) {
      expect(ids.has(expectedId)).toBe(true);
    }

    for (const material of SURFACE_MATERIALS) {
      const parsed = SurfaceMaterialSchema.parse(material);
      const isCore = (CORE_MATERIAL_IDS as readonly string[]).includes(parsed.id);
      expect(parsed.isCoreMaterial).toBe(isCore);
    }
  });

  it('validates domain-specific warning keywords on all 8 materials', () => {
    const materialText = (id: SurfaceMaterialId): string => {
      const mat = SURFACE_MATERIAL_BY_ID.get(id);
      expect(mat).toBeDefined();
      if (!mat) {
        return '';
      }
      return [
        mat.keyRuleSummary,
        ...mat.avoidIngredients,
        ...mat.criticalWarnings,
      ].join(' ');
    };

    expect(materialText('matte-paint')).toMatch(/왁스|실리콘|광택|번들거림|금지/);
    expect(materialText('leather')).toMatch(/타공|직접\s*분사|폼/);
    expect(materialText('ppf')).toMatch(/48|72/);
    expect(materialText('ppf')).toMatch(/경계면|엣지|이격|30|90|1~3피트/);
    expect(materialText('alcantara')).toMatch(/포화|직분사|브러싱|결/);
    expect(materialText('trim-plastic')).toMatch(/매직블록|멜라민|백화|스월/);
    expect(materialText('wheels-tires')).toMatch(/뜨거운|고온|3~5분|3분|5분|건조.*금지|식힌/i);
    expect(materialText('wheels-tires')).toMatch(/비산성|철분/i);
    expect(materialText('glass')).toMatch(/암모니아|틴팅|썬팅|유막|12시간/);
  });

  it('validates all VehicleModel records (>= 115), segment coverage, and matte/alcantara options', () => {
    expect(VEHICLE_MODELS.length).toBeGreaterThanOrEqual(115);

    const coveredSegments = new Set<string>();
    for (const vehicle of VEHICLE_MODELS) {
      const parsed = VehicleModelSchema.parse(vehicle);
      coveredSegments.add(parsed.segment);
      expect(parsed.availableMaterials).toContain('gloss-paint');
      expect(parsed.availableMaterials).toContain('ppf');
      expect(parsed.availableMaterials).toContain('leather');
      expect(parsed.availableMaterials).toContain('trim-plastic');
      expect(parsed.availableMaterials).toContain('wheels-tires');
      expect(parsed.availableMaterials).toContain('glass');
    }

    for (const seg of VEHICLE_SEGMENTS) {
      expect(coveredSegments.has(seg)).toBe(true);
    }

    for (const matteVehicleId of FACTORY_MATTE_VEHICLE_IDS) {
      const vehicle = VEHICLE_MODEL_BY_ID.get(matteVehicleId);
      expect(vehicle).toBeDefined();
      expect(vehicle?.availableMaterials).toContain('matte-paint');
    }

    for (const alcantaraVehicleId of ALCANTARA_VEHICLE_IDS) {
      const vehicle = VEHICLE_MODEL_BY_ID.get(alcantaraVehicleId);
      expect(vehicle).toBeDefined();
      expect(vehicle?.availableMaterials).toContain('alcantara');
    }
  });

  it('validates all 34 WashProduct records and full 8-category coverage', () => {
    expect(WASH_PRODUCTS.length).toBeGreaterThanOrEqual(31);
    expect(WASH_PRODUCTS).toHaveLength(34);

    const coveredCategories = new Set<string>();
    for (const product of WASH_PRODUCTS) {
      const parsed = WashProductSchema.parse(product);
      coveredCategories.add(parsed.category);
    }

    for (const category of PRODUCT_CATEGORIES) {
      expect(coveredCategories.has(category)).toBe(true);
    }
  });

  it('validates all VehiclePopularityEntry records (5 per vehicle)', () => {
    expect(VEHICLE_POPULARITY_RANKINGS.length).toBeGreaterThanOrEqual(60);
    expect(VEHICLE_POPULARITY_RANKINGS).toHaveLength(VEHICLE_MODELS.length * 5);

    for (const entry of VEHICLE_POPULARITY_RANKINGS) {
      VehiclePopularityEntrySchema.parse(entry);
    }
  });
});

describe('2. Unique IDs, Map Indexes & 100% FK Integrity', () => {
  it('ensures zero duplicate IDs and matching ReadonlyMap lookup indexes', () => {
    expect(SURFACE_MATERIAL_BY_ID.size).toBe(SURFACE_MATERIALS.length);
    expect(VEHICLE_MODEL_BY_ID.size).toBe(VEHICLE_MODELS.length);
    expect(WASH_PRODUCT_BY_ID.size).toBe(WASH_PRODUCTS.length);

    for (const mat of SURFACE_MATERIALS) {
      expect(SURFACE_MATERIAL_BY_ID.get(mat.id)).toEqual(mat);
    }
    for (const veh of VEHICLE_MODELS) {
      expect(VEHICLE_MODEL_BY_ID.get(veh.id)).toEqual(veh);
    }
    for (const prod of WASH_PRODUCTS) {
      expect(WASH_PRODUCT_BY_ID.get(prod.id)).toEqual(prod);
    }
  });

  it('enforces valid FKs, unique sequential ranks 1..5, and compatible highlightMaterial per vehicle', () => {
    expect(RANKINGS_BY_VEHICLE_ID.size).toBe(VEHICLE_MODELS.length);

    for (const vehicle of VEHICLE_MODELS) {
      const entries = RANKINGS_BY_VEHICLE_ID.get(vehicle.id);
      expect(entries).toBeDefined();
      if (!entries) {
        continue;
      }
      expect(entries).toHaveLength(5);

      const seenProducts = new Set<string>();
      const ranks = entries.map((e) => e.rank).sort((a, b) => a - b);
      expect(ranks).toEqual([1, 2, 3, 4, 5]);

      for (const entry of entries) {
        expect(entry.vehicleId).toBe(vehicle.id);
        expect(seenProducts.has(entry.productId)).toBe(false);
        seenProducts.add(entry.productId);

        const product = WASH_PRODUCT_BY_ID.get(entry.productId);
        expect(product).toBeDefined();
        expect(vehicle.availableMaterials).toContain(entry.highlightMaterial);

        const isCompatibleWithHighlight = product?.compatibleMaterials.some(
          (cm) => cm.materialId === entry.highlightMaterial
        );
        expect(isCompatibleWithHighlight).toBe(true);
      }
    }
  });
});

describe('3. 8x12 Material-Vehicle Coverage Matrix', () => {
  it('guarantees >= 1 segment-matched compatible product for every (vehicle, availableMaterial) pair', () => {
    for (const vehicle of VEHICLE_MODELS) {
      for (const materialId of vehicle.availableMaterials) {
        const compatibleProducts = WASH_PRODUCTS.filter(
          (product) =>
            product.compatibleMaterials.some((cm) => cm.materialId === materialId) &&
            product.suitableVehicleSegments.includes(vehicle.segment)
        );
        expect(
          compatibleProducts.length,
          `Expected >= 1 segment-matched product for ${vehicle.id} (${vehicle.segment}) + ${materialId}`
        ).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('verifies primary category coverage across exterior and interior materials', () => {
    for (const paintMat of ['gloss-paint', 'matte-paint', 'ppf'] as const) {
      const shampoos = WASH_PRODUCTS.filter(
        (p) =>
          p.category === 'car_shampoo' &&
          p.compatibleMaterials.some((cm) => cm.materialId === paintMat)
      );
      expect(shampoos.length).toBeGreaterThanOrEqual(1);
    }

    const leatherCleaners = WASH_PRODUCTS.filter(
      (p) =>
        p.category === 'leather_interior' &&
        p.compatibleMaterials.some((cm) => cm.materialId === 'leather')
    );
    expect(leatherCleaners.length).toBeGreaterThanOrEqual(1);

    for (const extMat of ['alcantara', 'trim-plastic', 'wheels-tires', 'glass'] as const) {
      const matched = WASH_PRODUCTS.filter((p) =>
        p.compatibleMaterials.some((cm) => cm.materialId === extMat)
      );
      expect(matched.length).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('4. Matte Paint Safety Invariant', () => {
  it('excludes all 11 wax/gloss/SiO2-gloss products from matte-paint with severity critical', () => {
    for (const productId of MATTE_CRITICAL_EXCLUDED_IDS) {
      const product = WASH_PRODUCT_BY_ID.get(productId);
      expect(product, `Missing product ${productId}`).toBeDefined();
      if (!product) {
        continue;
      }

      const inCompatible = product.compatibleMaterials.some(
        (cm) => cm.materialId === 'matte-paint'
      );
      expect(inCompatible).toBe(false);

      const incompatEntry = product.incompatibleMaterials.find(
        (im) => im.materialId === 'matte-paint'
      );
      expect(incompatEntry).toBeDefined();
      expect(incompatEntry?.severity).toBe('critical');
    }
  });

  it('excludes unverified/alkaline/iron products from matte-paint with severity caution', () => {
    for (const productId of MATTE_CAUTION_EXCLUDED_IDS) {
      const product = WASH_PRODUCT_BY_ID.get(productId);
      expect(product, `Missing product ${productId}`).toBeDefined();
      if (!product) {
        continue;
      }

      const inCompatible = product.compatibleMaterials.some(
        (cm) => cm.materialId === 'matte-paint'
      );
      expect(inCompatible).toBe(false);

      const incompatEntry = product.incompatibleMaterials.find(
        (im) => im.materialId === 'matte-paint'
      );
      expect(incompatEntry).toBeDefined();
      expect(incompatEntry?.severity).toBe('caution');
    }
  });

  it('ensures matte-compatible products do not advertise gloss/wax keywords in names', () => {
    const matteCompatible = WASH_PRODUCTS.filter((p) =>
      p.compatibleMaterials.some((cm) => cm.materialId === 'matte-paint')
    );
    expect(matteCompatible.length).toBe(7);

    const glossKeywordPattern = /광택|물왁스|카나우바|Gloss|Wax|Shine|SiO2/i;
    for (const product of matteCompatible) {
      if (product.id === 'gyeon-q2m-cure-matte') {
        continue;
      }
      expect(product.name).not.toMatch(glossKeywordPattern);
      expect(product.nameKo).not.toMatch(glossKeywordPattern);
    }
  });
});

describe('5. R2 Dual-Level Completeness & Dilution Specifications', () => {
  it('ensures every product has complete usageSummary and sequential usageDetail steps', () => {
    for (const product of WASH_PRODUCTS) {
      expect(product.usageSummary.sequenceOrder).toBeGreaterThanOrEqual(1);
      expect(product.usageSummary.quickSteps.length).toBeGreaterThanOrEqual(3);
      expect(product.usageSummary.precautions.length).toBeGreaterThanOrEqual(1);

      expect(product.usageDetail.dilutionRatios.length).toBeGreaterThanOrEqual(1);
      expect(product.usageDetail.toolCombinations.length).toBeGreaterThanOrEqual(1);
      expect(product.usageDetail.estimatedMinutes).toBeGreaterThanOrEqual(1);

      const expectedStepNumbers = product.usageDetail.stepByStepGuide.map(
        (_, idx) => idx + 1
      );
      const actualStepNumbers = product.usageDetail.stepByStepGuide.map(
        (step) => step.stepNumber
      );
      expect(actualStepNumbers).toEqual(expectedStepNumbers);

      for (const ratio of product.usageDetail.dilutionRatios) {
        if (ratio.type === 'ratio') {
          expect(ratio.ratioDenominator).toBeDefined();
          expect(ratio.ratioDenominator).toBeGreaterThan(0);
        }
      }
    }
  });

  it('verifies special researched dilution specs (ONR, Bilt Hamber Touch-Less, P&S Brake Buster)', () => {
    const onr = WASH_PRODUCT_BY_ID.get('optimum-no-rinse');
    expect(onr).toBeDefined();
    const onrDenoms = onr?.usageDetail.dilutionRatios.map((r) => r.ratioDenominator);
    expect(onrDenoms).toEqual(expect.arrayContaining([256, 16, 64]));

    const touchLess = WASH_PRODUCT_BY_ID.get('bilt-hamber-touch-less');
    expect(touchLess).toBeDefined();
    const pirRatio = touchLess?.usageDetail.dilutionRatios.find(
      (r) => r.type === 'pir_percent'
    );
    expect(pirRatio).toBeDefined();
    expect(pirRatio?.pirMinPercent).toBe(0.5);
    expect(pirRatio?.pirMaxPercent).toBe(2);

    const brakeBuster = WASH_PRODUCT_BY_ID.get('ps-brake-buster');
    expect(brakeBuster).toBeDefined();
    const fiveToOne = brakeBuster?.usageDetail.dilutionRatios.find(
      (r) => r.type === 'ratio' && r.ratioDenominator === 5
    );
    const rtuOption = brakeBuster?.usageDetail.dilutionRatios.find(
      (r) => r.type === 'rtu'
    );
    expect(fiveToOne).toBeDefined();
    expect(rtuOption).toBeDefined();
  });
});

describe('6. Verified HTTPS URLs & Zero Placeholders', () => {
  const placeholderRegex =
    /example\.com|placeholder|todo|localhost|dummy|fake|your-domain|test\.com/i;

  function verifySources(entityLabel: string, sources: readonly ResearchSource[]): void {
    expect(sources.length, `${entityLabel} must have >= 1 source`).toBeGreaterThanOrEqual(
      1
    );
    const sourceIds = new Set<string>();
    for (const src of sources) {
      expect(src.url, `${entityLabel} -> ${src.id}`).toMatch(/^https:\/\//i);
      expect(src.url, `${entityLabel} -> ${src.id}`).not.toMatch(placeholderRegex);
      expect(src.verifiedAt).toMatch(/^2026-(11-30|12-(0[1-9]|[12]\d|3[01]))$/);
      expect(sourceIds.has(src.id)).toBe(false);
      sourceIds.add(src.id);
    }
  }

  it('verifies all ResearchSource URLs across materials, vehicles, products, and rankings', () => {
    for (const mat of SURFACE_MATERIALS) {
      verifySources(`material:${mat.id}`, mat.sources);
    }
    for (const veh of VEHICLE_MODELS) {
      verifySources(`vehicle:${veh.id}`, veh.sources);
    }
    for (const prod of WASH_PRODUCTS) {
      verifySources(`product:${prod.id}`, prod.sources);
    }
    for (const rank of VEHICLE_POPULARITY_RANKINGS) {
      verifySources(`ranking:${rank.vehicleId}:${rank.rank}`, rank.sources);
    }
  });
});

describe('7. OEM Color & Local PNG Turntable Integrity', () => {
  const PNG_SIGNATURE = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);

  // Upscaled frames are lossy WebP in the extended (VP8X) container, which stores the alpha flag
  function assertValidTransparentWebp(diskPath: string, src: string): void {
    expect(fs.existsSync(diskPath), `Missing WebP file for ${src}: ${diskPath}`).toBe(
      true
    );
    const buf = fs.readFileSync(diskPath);
    expect(buf.subarray(0, 4).toString('ascii'), src).toBe('RIFF');
    expect(buf.readUInt32LE(4) + 8, `Truncated WebP ${src}`).toBe(buf.length);
    expect(buf.subarray(8, 16).toString('ascii'), src).toBe('WEBPVP8X');
    expect(buf.readUInt8(20) & 0x10, `WebP lacks alpha for ${src}`).toBe(0x10);
    expect(buf.readUIntLE(24, 3) + 1, `WebP not upscaled for ${src}`).toBe(1280);
    expect(buf.readUIntLE(27, 3) + 1, `Invalid WebP height in ${src}`).toBe(600);
  }

  function assertValidTransparentPng(diskPath: string, src: string): void {
    expect(fs.existsSync(diskPath), `Missing PNG file for ${src}: ${diskPath}`).toBe(
      true
    );
    const buf = fs.readFileSync(diskPath);
    expect(buf.length, `PNG too small for ${src}`).toBeGreaterThanOrEqual(45);
    expect(
      buf.subarray(0, 8).equals(PNG_SIGNATURE),
      `Invalid PNG signature for ${src}`
    ).toBe(true);

    let offset = 8;
    let width = 0;
    let height = 0;
    let colorType = -1;
    let hasIHDR = false;
    let hasTRNS = false;
    let hasIDAT = false;
    let hasIEND = false;

    while (offset + 12 <= buf.length) {
      const length = buf.readUInt32BE(offset);
      const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
      const dataStart = offset + 8;
      const dataEnd = dataStart + length;
      expect(
        dataEnd + 4 <= buf.length,
        `Truncated PNG chunk ${type} in ${src}`
      ).toBe(true);

      if (type === 'IHDR') {
        hasIHDR = true;
        expect(length, `Invalid IHDR length in ${src}`).toBe(13);
        width = buf.readUInt32BE(dataStart);
        height = buf.readUInt32BE(dataStart + 4);
        colorType = buf.readUInt8(dataStart + 9);
      } else if (type === 'tRNS') {
        hasTRNS = true;
      } else if (type === 'IDAT') {
        hasIDAT = true;
      } else if (type === 'IEND') {
        hasIEND = true;
        break;
      }

      offset = dataEnd + 4;
    }

    expect(hasIHDR, `Missing IHDR in ${src}`).toBe(true);
    expect(width, `Invalid PNG width in ${src}`).toBeGreaterThan(0);
    expect(height, `Invalid PNG height in ${src}`).toBeGreaterThan(0);
    expect(hasIDAT, `Missing IDAT in ${src}`).toBe(true);
    expect(hasIEND, `Missing IEND in ${src}`).toBe(true);
    expect(
      colorType === 6 || colorType === 4 || (colorType === 3 && hasTRNS),
      `PNG lacks alpha transparency (colorType=${colorType}, hasTRNS=${hasTRNS}) for ${src}`
    ).toBe(true);
  }

  it('requires explicit valid VEHICLE_OEM_COLORS presets for 100% of VEHICLE_MODELS and matte coverage', () => {
    const hexRegex = /^#[0-9a-fA-F]{6}$/;

    for (const vehicle of VEHICLE_MODELS) {
      expect(
        Object.hasOwn(VEHICLE_OEM_COLORS, vehicle.id),
        `Missing explicit VEHICLE_OEM_COLORS entry for ${vehicle.id}`
      ).toBe(true);

      const presets = getVehicleColorPresets(vehicle.id);
      expect(
        presets.length,
        `${vehicle.id} must have >= 1 OEM color preset`
      ).toBeGreaterThanOrEqual(1);

      const seenPresetIds = new Set<string>();
      for (const preset of presets) {
        expect(
          seenPresetIds.has(preset.id),
          `Duplicate color preset id ${preset.id} on ${vehicle.id}`
        ).toBe(false);
        seenPresetIds.add(preset.id);
        expect(
          preset.nameKo.trim().length,
          `Empty nameKo on ${vehicle.id}:${preset.id}`
        ).toBeGreaterThan(0);
        expect(
          preset.hex,
          `Invalid hex on ${vehicle.id}:${preset.id}`
        ).toMatch(hexRegex);
        expect(
          preset.accentHex,
          `Invalid accentHex on ${vehicle.id}:${preset.id}`
        ).toMatch(hexRegex);
      }

      const hasMatteMaterial = vehicle.availableMaterials.includes('matte-paint');
      const hasMatteColor = presets.some((p) => p.isMatteDefault === true);
      expect(
        hasMatteColor,
        `${vehicle.id}: matte-paint in availableMaterials (${String(hasMatteMaterial)}) must match isMatteDefault color preset (${String(hasMatteColor)})`
      ).toBe(hasMatteMaterial);
    }
  });

  it('verifies 100% of VEHICLE_MODELS map to existing transparent PNG/WebP turntable frames on disk', () => {
    const verifiedPaths = new Set<string>();

    for (const vehicle of VEHICLE_MODELS) {
      const turntable = getVehicleTurntableData(vehicle.id);
      expect(
        turntable.frames.length,
        `${vehicle.id} must have >= 1 turntable frame`
      ).toBeGreaterThanOrEqual(1);
      expect(turntable.defaultFrameIndex).toBeGreaterThanOrEqual(0);
      expect(turntable.defaultFrameIndex).toBeLessThan(turntable.frames.length);

      for (const frame of turntable.frames) {
        expect(
          frame.src.startsWith('/cars/'),
          `Unexpected frame src prefix on ${vehicle.id}: ${frame.src}`
        ).toBe(true);

        if (verifiedPaths.has(frame.src)) {
          continue;
        }
        verifiedPaths.add(frame.src);

        const diskPath = path.resolve(
          process.cwd(),
          'public',
          frame.src.replace(/^\/+|\?.*$/g, '')
        );
        if (diskPath.endsWith('.webp')) {
          assertValidTransparentWebp(diskPath, frame.src);
        } else {
          assertValidTransparentPng(diskPath, frame.src);
        }
      }
    }

    expect(verifiedPaths.size).toBeGreaterThan(0);
  });

  it('defaults to the model year shown in the image when that is not the latest one', () => {
    const shownYear: Readonly<Record<string, string>> = {
      'audi-a4-b8': '2008-2012',
      'chevrolet-captiva': '2011-2015',
      'chevrolet-equinox': '2018-2021',
      'hyundai-avante-hd': '2006-2009',
      'hyundai-grandeur-tg': '2005-2009',
      'hyundai-tucson-ix': '2009-2013',
      'kgm-chairman-w': '2011-2016',
      'kgm-korando-turismo': '2013-2017',
      'kia-carnival-vq': '2005-2009',
      'kia-carnival-yp': '2014-2018',
      'kia-k3-yd': '2012-2015',
      'kia-pride': '2011-2015',
      'renault-qm3': '2013-2017',
    };
    for (const [id, year] of Object.entries(shownYear)) {
      expect(getVehicleYearVariants(id, '', '', '')[0]?.id, id).toBe(year);
    }
  });

  it('enforces per-brand unique modelNameKo, historical year variants for discontinued/old-gen models, and 6-brand F15 local compliance', () => {
    const targetBrands = [
      '현대자동차',
      '기아',
      '제네시스',
      'BMW',
      '메르세데스-벤츠',
      '아우디',
    ] as const;

    const countByBrand = new Map<string, number>();
    const seenKoByBrand = new Map<string, Set<string>>();

    for (const vehicle of VEHICLE_MODELS) {
      countByBrand.set(vehicle.brand, (countByBrand.get(vehicle.brand) ?? 0) + 1);

      let brandSet = seenKoByBrand.get(vehicle.brand);
      if (!brandSet) {
        brandSet = new Set<string>();
        seenKoByBrand.set(vehicle.brand, brandSet);
      }
      expect(
        brandSet.has(vehicle.modelNameKo),
        `Duplicate modelNameKo "${vehicle.modelNameKo}" under brand "${vehicle.brand}"`
      ).toBe(false);
      brandSet.add(vehicle.modelNameKo);

      if (/(단종|구형)/.test(vehicle.modelNameKo)) {
        const variants = getVehicleYearVariants(
          vehicle.id,
          vehicle.brand,
          vehicle.modelNameKo,
          vehicle.generationOrCode
        );
        expect(variants.length, `${vehicle.id} missing year variants`).toBeGreaterThanOrEqual(1);
        for (const variant of variants) {
          expect(
            variant.yearLabel,
            `Discontinued/old-gen model ${vehicle.id} must not fall back to generic latest year label`
          ).not.toBe('2025~2026년형 (최신형)');
        }
      }

      const turntable = getVehicleTurntableData(vehicle.id);
      for (const frame of turntable.frames) {
        expect(
          frame.src.startsWith('/cars/'),
          `F15 violation: external/non-local turntable src on ${vehicle.id}: ${frame.src}`
        ).toBe(true);
      }
    }

    for (const brand of targetBrands) {
      expect(
        countByBrand.get(brand) ?? 0,
        `Target brand ${brand} must be populated in VEHICLE_MODELS`
      ).toBeGreaterThanOrEqual(15);
    }
  });
});
