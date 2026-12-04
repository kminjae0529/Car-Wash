import { VEHICLE_MODELS } from '@/data/vehicles';

export interface VinDecodeResult {
  vin: string;
  make: string;
  model: string;
  modelYear: string;
  bodyClass: string;
  fuelType: string;
  driveType: string;
  matchedVehicleId: string | null;
  matchedVehicleLabel: string | null;
  source: 'nhtsa_vpic_live';
}

const NHTSA_VPIC_BASE =
  'https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValuesExtended';

const BRAND_ALIAS_MAP: Readonly<Record<string, string>> = {
  hyundai: '현대자동차',
  kia: '기아',
  genesis: '제네시스',
  ssangyong: '쌍용 (KGM)',
  kgm: '쌍용 (KGM)',
  renault: '르노코리아',
  chevrolet: '쉐보레',
  'mercedes-benz': '메르세데스-벤츠',
  mercedes: '메르세데스-벤츠',
  bmw: 'BMW',
  audi: '아우디',
  tesla: '테슬라',
  volvo: '볼보',
  porsche: '포르쉐',
};

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9가-힣]/g, '');
}

/**
 * Matches decoded NHTSA make & model strings against our 115-vehicle catalog.
 */
export function matchCatalogVehicleByVin(
  make: string,
  model: string,
): { id: string; label: string } | null {
  const makeNorm = make.trim().toLowerCase();
  const mappedBrand =
    Object.entries(BRAND_ALIAS_MAP).find(([alias]) =>
      makeNorm.includes(alias),
    )?.[1] ?? null;

  const modelToken = normalizeToken(model);
  if (!modelToken) {
    return null;
  }

  const candidates = mappedBrand
    ? VEHICLE_MODELS.filter((v) => v.brand === mappedBrand)
    : VEHICLE_MODELS;

  let best: { id: string; label: string; score: number } | null = null;
  for (const v of candidates) {
    const enToken = normalizeToken(v.modelNameEn);
    const idToken = normalizeToken(v.id);
    const koToken = normalizeToken(v.modelNameKo);

    let score = 0;
    if (enToken.includes(modelToken) || modelToken.includes(enToken)) {
      score = 100 - Math.abs(enToken.length - modelToken.length);
    } else if (idToken.includes(modelToken) || koToken.includes(modelToken)) {
      score = 75;
    } else {
      // Token-level overlap (e.g. "IONIQ 5" vs "Hyundai IONIQ 5")
      const parts = model
        .toLowerCase()
        .split(/[\s\-_/]+/)
        .filter((p) => p.length >= 2);
      const hits = parts.filter(
        (p) =>
          v.modelNameEn.toLowerCase().includes(p) ||
          v.id.toLowerCase().includes(p),
      ).length;
      if (hits > 0) {
        score = hits * 30;
      }
    }

    if (score > 0 && (!best || score > best.score)) {
      best = {
        id: v.id,
        label: `${v.brand} ${v.modelNameKo}`,
        score,
      };
    }
  }

  return best ? { id: best.id, label: best.label } : null;
}

interface NhtsaVpicRow {
  Make?: string;
  Model?: string;
  ModelYear?: string;
  BodyClass?: string;
  FuelTypePrimary?: string;
  DriveType?: string;
  ErrorCode?: string;
}

interface NhtsaVpicResponse {
  Results?: NhtsaVpicRow[];
}

export async function decodeVehicleVin(vin: string): Promise<VinDecodeResult> {
  const cleanVin = vin.trim().toUpperCase();
  const url = `${NHTSA_VPIC_BASE}/${encodeURIComponent(cleanVin)}?format=json`;

  const response = await fetch(url, {
    signal: AbortSignal.timeout(5000),
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`NHTSA vPIC HTTP ${response.status}`);
  }

  const payload = (await response.json()) as NhtsaVpicResponse;
  const row = payload.Results?.[0];
  if (!row || (!row.Make && !row.Model)) {
    throw new Error('차대번호(VIN)에 해당하는 차량 정보를 찾을 수 없습니다.');
  }

  const make = (row.Make ?? '').trim();
  const model = (row.Model ?? '').trim();
  const matched = matchCatalogVehicleByVin(make, model);

  return {
    vin: cleanVin,
    make: make || '알 수 없음',
    model: model || '알 수 없음',
    modelYear: (row.ModelYear ?? '').trim() || '-',
    bodyClass: (row.BodyClass ?? '').trim() || '-',
    fuelType: (row.FuelTypePrimary ?? '').trim() || '-',
    driveType: (row.DriveType ?? '').trim() || '-',
    matchedVehicleId: matched?.id ?? null,
    matchedVehicleLabel: matched?.label ?? null,
    source: 'nhtsa_vpic_live',
  };
}
