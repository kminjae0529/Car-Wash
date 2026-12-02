/**
 * Encar-style Model Year / Generation catalog per vehicle.
 * Links each model year to either the official 360° VR set or a year-specific
 * Naver Car transparent studio PNG, plus a direct Naver Car lookup URL.
 */

export interface VehicleYearVariant {
  id: string;
  yearLabel: string;
  generationNote: string;
  /** Optional override image path (e.g. Naver year-specific transparent PNG) */
  overridePhotoSrc?: string;
  naverQuery: string;
}

const CUSTOM_YEAR_VARIANTS: Readonly<Record<string, readonly VehicleYearVariant[]>> = {
  'hyundai-ioniq-5': [
    { id: '2025-2026', yearLabel: '2025~2026년형 (더 뉴)', generationNote: 'NE1 PE · 360° VR', naverQuery: '2025 현대 아이오닉5' },
    { id: '2021-2024', yearLabel: '2021~2024년형 (초기형)', generationNote: 'NE1', naverQuery: '2022 현대 아이오닉5' },
  ],
  'hyundai-avante-cn7': [
    { id: '2024-2026', yearLabel: '2024~2026년형 (더 뉴)', generationNote: 'CN7 PE · 360° VR', naverQuery: '2025 현대 아반떼' },
    { id: '2020-2023', yearLabel: '2020~2023년형 (올 뉴)', generationNote: 'CN7', naverQuery: '2021 현대 아반떼' },
    { id: '2016-2019', yearLabel: '2016~2019년형 (AD)', generationNote: 'AD', naverQuery: '2018 현대 아반떼' },
  ],
  'hyundai-grandeur-gn7': [
    { id: '2023-2026', yearLabel: '2023~2026년형 (디 올 뉴)', generationNote: 'GN7 · 360° VR', naverQuery: '2025 현대 그랜저' },
    { id: '2020-2022', yearLabel: '2020~2022년형 (더 뉴 IG)', generationNote: 'IG PE', naverQuery: '2021 현대 그랜저' },
    { id: '2017-2019', yearLabel: '2017~2019년형 (IG)', generationNote: 'IG', naverQuery: '2018 현대 그랜저' },
  ],
  'hyundai-sonata': [
    { id: '2024-2026', yearLabel: '2024~2026년형 (디 엣지)', generationNote: 'DN8 PE · 360° VR', naverQuery: '2025 현대 쏘나타' },
    { id: '2020-2023', yearLabel: '2020~2023년형 (DN8)', generationNote: 'DN8', naverQuery: '2021 현대 쏘나타' },
    { id: '2017-2019', yearLabel: '2017~2019년형 (뉴 라이즈)', generationNote: 'LF PE', naverQuery: '2018 현대 쏘나타' },
  ],
  'hyundai-santafe-mx5': [
    { id: '2024-2026', yearLabel: '2024~2026년형 (디 올 뉴)', generationNote: 'MX5 · 360° VR', naverQuery: '2025 현대 싼타페' },
    { id: '2019-2023', yearLabel: '2019~2023년형 (TM)', generationNote: 'TM / 더 뉴 TM', naverQuery: '2021 현대 싼타페' },
  ],
  'kia-sorento-mq4': [
    { id: '2024-2026', yearLabel: '2024~2026년형 (더 뉴)', generationNote: 'MQ4 PE · 360° VR', naverQuery: '2025 기아 쏘렌토' },
    { id: '2020-2023', yearLabel: '2020~2023년형 (4세대)', generationNote: 'MQ4', naverQuery: '2021 기아 쏘렌토' },
  ],
  'kia-carnival-ka4': [
    { id: '2024-2026', yearLabel: '2024~2026년형 (더 뉴)', generationNote: 'KA4 PE · 360° VR', naverQuery: '2025 기아 카니발' },
    { id: '2021-2023', yearLabel: '2021~2023년형 (4세대)', generationNote: 'KA4', naverQuery: '2022 기아 카니발' },
  ],
  'kia-k5': [
    { id: '2024-2026', yearLabel: '2024~2026년형 (더 뉴)', generationNote: 'DL3 PE · 360° VR', naverQuery: '2025 기아 K5' },
    { id: '2020-2023', yearLabel: '2020~2023년형 (3세대)', generationNote: 'DL3', naverQuery: '2021 기아 K5' },
  ],
  'renault-qm6': [
    {
      id: '2024-2026',
      yearLabel: '2024~2026년형 (더 뉴)',
      generationNote: '네이버 공식 PNG',
      overridePhotoSrc: '/cars/naver/renault-qm6-2025.png',
      naverQuery: '2025 르노 QM6',
    },
    {
      id: '2020-2023',
      yearLabel: '2020~2023년형 (뉴 QM6)',
      generationNote: '네이버 연식별 PNG',
      overridePhotoSrc: '/cars/naver/renault-qm6-2021.png',
      naverQuery: '2021 르노삼성 QM6',
    },
  ],
  'benz-e-class': [
    { id: '2024-2026', yearLabel: '2024~2026년형 (W214)', generationNote: '11세대 · 360° VR', naverQuery: '2025 벤츠 E클래스' },
    { id: '2020-2023', yearLabel: '2020~2023년형 (W213)', generationNote: '10세대', naverQuery: '2022 벤츠 E클래스' },
  ],
  'bmw-5-series': [
    { id: '2024-2026', yearLabel: '2024~2026년형 (G60)', generationNote: '8세대', naverQuery: '2025 BMW 5시리즈' },
    { id: '2020-2023', yearLabel: '2020~2023년형 (G30)', generationNote: '7세대 LCI', naverQuery: '2022 BMW 5시리즈' },
  ],
};

export function getVehicleYearVariants(
  vehicleId: string,
  brand: string,
  modelNameKo: string,
  generationOrCode: string,
): readonly VehicleYearVariant[] {
  const custom = CUSTOM_YEAR_VARIANTS[vehicleId];
  if (custom) {
    return custom;
  }
  return [
    {
      id: '2025-2026',
      yearLabel: '2025~2026년형 (최신형)',
      generationNote: generationOrCode,
      naverQuery: `2025 ${brand} ${modelNameKo}`,
    },
    {
      id: '2022-2024',
      yearLabel: '2022~2024년형',
      generationNote: generationOrCode,
      naverQuery: `2023 ${brand} ${modelNameKo}`,
    },
  ];
}

export function buildNaverCarSearchUrl(query: string): string {
  return `https://search.naver.com/search.naver?where=nexearch&query=${encodeURIComponent(query)}`;
}
