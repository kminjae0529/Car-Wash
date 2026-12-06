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
  'kg mobility': '쌍용 (KGM)',
  kgm: '쌍용 (KGM)',
  'renault korea': '르노코리아',
  'renault samsung': '르노코리아',
  renault: '르노코리아',
  chevrolet: '쉐보레',
  'mercedes-amg': '메르세데스-벤츠',
  'mercedes-maybach': '메르세데스-벤츠',
  'mercedes-benz': '메르세데스-벤츠',
  mercedes: '메르세데스-벤츠',
  bmw: 'BMW',
  audi: '아우디',
  tesla: '테슬라',
  volvo: '볼보',
  porsche: '포르쉐',
};

const BRAND_PREFIX_RE =
  /^(?:hyundai|kia|genesis|bmw|mercedes[\s-]benz|mercedes[\s-]amg|mercedes[\s-]maybach|mercedes|audi|tesla|volvo|porsche|chevrolet|renault(?:\s+korea|\s+samsung)?|ssangyong|kg\s*mobility|kgm)\s+/i;

const GENERATION_SUFFIX_RE =
  /\s*(?:\([^)]*\)|\b(?:cn7|dn8|nx4|gn7|mx5|mq4|ka4|dl3|nq5|sg2|pe|lf|yf|ig|hg|tm|dm|tl|ix|md|ad|jf|tf|vg|yg|um|ql|yp|r|w212|w213|w214|w204|w205|w206|w222|w223|f10|g30|g60|f30|e90|g20|c7|c8|b8|b9|b10|f5|dh|bh|premier|the\s+edge|the\s+new|all\s+new)\b)+$/i;

const DERIVATIVE_TOKENS = [
  'n',
  'gt',
  'rs',
  'ev',
  'electric',
  'cargo',
  'magma',
  'amg',
  'maybach',
  'shooting',
  'brake',
] as const;

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9가-힣]/g, '');
}

function tokenizeWords(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[()]/g, ' ')
    .split(/[\s\-_/]+/)
    .filter((t) => t.length > 0);
}

function normalizeVinModelQuery(
  mappedBrand: string | null,
  rawModel: string,
): string {
  let q = rawModel.trim().replace(/\s+/g, ' ');
  q = q.replace(BRAND_PREFIX_RE, '').trim();

  // US-market NHTSA vPIC model name aliases
  const lower = q.toLowerCase();
  if (!mappedBrand || mappedBrand === '현대자동차') {
    if (/^elantra\s+n\b/.test(lower)) {
      q = q.replace(/^elantra\s+n\b/i, 'Avante N');
    } else if (/^elantra\b/.test(lower)) {
      q = q.replace(/^elantra\b/i, 'Avante');
    } else if (/^azera\b/.test(lower)) {
      q = q.replace(/^azera\b/i, 'Grandeur');
    }
  }
  if (!mappedBrand || mappedBrand === '기아') {
    if (/^optima\b/.test(lower)) {
      q = q.replace(/^optima\b/i, 'K5');
    } else if (/^sedona\b/.test(lower)) {
      q = q.replace(/^sedona\b/i, 'Carnival');
    } else if (/^cadenza\b/.test(lower)) {
      q = q.replace(/^cadenza\b/i, 'K7');
    } else if (/^k900\b/.test(lower)) {
      q = q.replace(/^k900\b/i, 'K9');
    }
  }

  // BMW trim number normalization (e.g. 530i -> 5 Series, M340i -> 3 Series)
  if (mappedBrand === 'BMW') {
    const cleaned = q
      .replace(/\b(?:xdrive|sdrive|edrive|m\s*sport|competition)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    const bmwTrim = cleaned.match(/^m?([1-8])\d{2}[a-z]{0,2}(?:\s+(.*))?$/i);
    if (bmwTrim?.[1]) {
      const series = bmwTrim[1];
      const rest = (bmwTrim[2] ?? '').trim();
      if (series === '6' && !rest) {
        q = '6 Series GT';
      } else {
        q = rest ? `${series} Series ${rest}` : `${series} Series`;
      }
    } else {
      q = cleaned;
    }
  }

  // Mercedes-Benz class + displacement normalization
  if (mappedBrand === '메르세데스-벤츠') {
    const cleaned = q
      .replace(/\b(?:4matic\+?|eq\s*power|bluetec|cdi)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    const lc = cleaned.toLowerCase();
    if (/^(?:amg\s+)?a\s*45\b/.test(lc)) {
      q = 'AMG A 45';
    } else if (/^(?:amg\s+)?c\s*63\b/.test(lc)) {
      q = 'AMG C 63';
    } else if (/^(?:amg\s+)?e\s*53\b/.test(lc)) {
      q = 'AMG E 53';
    } else if (/^(?:amg\s+)?cla\s*45\b/.test(lc)) {
      q = 'AMG CLA 45';
    } else if (/^(?:amg\s+)?glc\s*43\b/.test(lc)) {
      q = 'AMG GLC 43';
    } else if (/^(?:amg\s+)?gle\s*53\b/.test(lc)) {
      q = 'AMG GLE 53';
    } else if (/^(?:amg\s+)?g\s*63\b/.test(lc)) {
      q = 'AMG G 63';
    } else if (/^(?:amg\s+)?sl\s*(?:43|55|63)\b/.test(lc)) {
      q = 'AMG SL';
    } else if (/^(?:amg\s+)?gt\s*4/i.test(lc)) {
      q = 'AMG GT 4-Door';
    } else if (/^([abcesg])\s*\d{3}[a-z]*\b/i.test(cleaned)) {
      const cls = cleaned.match(/^([abcesg])\s*\d{3}[a-z]*(?:\s+(.*))?$/i);
      if (cls?.[1]) {
        const rest = (cls[2] ?? '').trim();
        q = rest
          ? `${cls[1].toUpperCase()}-Class ${rest}`
          : `${cls[1].toUpperCase()}-Class`;
      }
    } else if (
      /^(cla|cls|cle|gla|glb|glc|gle|gls|glk|slk|slc|eqa|eqb|eqe|eqs)\s*\d{2,3}[a-z]*\b/i.test(
        cleaned,
      )
    ) {
      q = cleaned.replace(
        /^(cla|cls|cle|gla|glb|glc|gle|gls|glk|slk|slc|eqa|eqb|eqe|eqs)\s*\d{2,3}[a-z]*/i,
        '$1',
      );
    } else {
      q = cleaned;
    }
  }

  // Audi trim noise stripping
  if (mappedBrand === '아우디') {
    q = q
      .replace(/\b(?:tfsi|tdi|quattro|s\s*line|30|35|40|45|50|55|60)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  return q;
}

/**
 * Matches decoded NHTSA make & model strings against the full vehicle catalog.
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

  const normalizedQuery = normalizeVinModelQuery(mappedBrand, model);
  const modelToken = normalizeToken(normalizedQuery);
  if (!modelToken) {
    return null;
  }

  const queryWords = new Set(tokenizeWords(normalizedQuery));

  const candidates = mappedBrand
    ? VEHICLE_MODELS.filter((v) => v.brand === mappedBrand)
    : VEHICLE_MODELS;

  let best: { id: string; label: string; score: number } | null = null;
  for (const v of candidates) {
    const enNoBrand = v.modelNameEn.replace(BRAND_PREFIX_RE, '').trim();
    const baseEn = enNoBrand.replace(GENERATION_SUFFIX_RE, '').trim() || enNoBrand;
    const enToken = normalizeToken(enNoBrand);
    const baseEnToken = normalizeToken(baseEn);
    const idToken = normalizeToken(v.id);
    const koToken = normalizeToken(v.modelNameKo);
    const isDiscontinued = /(단종|구형)/.test(v.modelNameKo);

    const genTokens = tokenizeWords(v.generationOrCode).filter(
      (t) => t.length >= 2 && !/^\d{4}$/.test(t),
    );
    const explicitGenMatch = genTokens.some((gt) => queryWords.has(gt));

    let score = 0;
    if (baseEnToken === modelToken || enToken === modelToken) {
      score = 130;
    } else if (
      baseEnToken.includes(modelToken) ||
      modelToken.includes(baseEnToken)
    ) {
      score = 110 - Math.abs(baseEnToken.length - modelToken.length);
    } else if (enToken.includes(modelToken) || modelToken.includes(enToken)) {
      score = 100 - Math.abs(enToken.length - modelToken.length);
    } else if (idToken.includes(modelToken) || koToken.includes(modelToken)) {
      score = 75;
    } else {
      const parts = tokenizeWords(normalizedQuery).filter((p) => p.length >= 2);
      const hits = parts.filter(
        (p) =>
          v.modelNameEn.toLowerCase().includes(p) ||
          v.id.toLowerCase().includes(p),
      ).length;
      if (hits > 0) {
        score = hits * 30;
      }
    }

    if (score <= 0) {
      continue;
    }

    if (explicitGenMatch) {
      score += 35;
    } else if (isDiscontinued) {
      score -= 50;
    }

    // Prefer canonical base ID (e.g. "kia-k7" over "kia-k7-vg") when no generation was requested
    if (!explicitGenMatch && v.id.endsWith(`-${modelToken}`)) {
      score += 8;
    }

    // Penalize derivative variants (N, GT, RS, EV, Electric, AMG, Maybach, etc.)
    // when the VIN query does not mention that derivative token
    const candidateWords = new Set([
      ...tokenizeWords(enNoBrand),
      ...tokenizeWords(v.id),
    ]);
    for (const deriv of DERIVATIVE_TOKENS) {
      if (candidateWords.has(deriv) && !queryWords.has(deriv)) {
        score -= 22;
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
