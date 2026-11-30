import type { SurfaceMaterial } from '@/types/wash';

export const SURFACE_MATERIALS: SurfaceMaterial[] = [
  {
    id: 'gloss-paint',
    nameKo: '유광 도장 (클리어코트)',
    nameEn: 'Gloss Paint (Clear Coat)',
    isCoreMaterial: true,
    description:
      '베이스코트 위에 빛을 정반사하도록 매끈하게 형성된 투명 클리어코트 도장면입니다. 대부분의 일반 승용차·SUV 외장에 적용되며 광택 유지와 스월마크 예방이 핵심입니다.',
    keyRuleSummary:
      'pH 중성(6.0~7.5) 또는 코팅 안전 약산성 카샴푸와 투버킷 그릿가드 세차법으로 스월마크를 예방하고, 물왁스·SiO2 실런트로 발수·광택을 보호합니다.',
    recommendedPhRange: 'pH 6.0 ~ 7.5 (중성 / 코팅 안전 약산성)',
    avoidIngredients: [
      '강산성·강알칼리 원액',
      '건식 먼지 닦기',
      '일상 세차용 연마 컴파운드',
    ],
    criticalWarnings: [
      '직사광선 및 고온 도장면에서 케미컬 건조 절대 금지(워터스팟·얼룩 유발)',
      '마른 상태에서 먼지 닦기 금지(스월마크 원인)',
      '투버킷 그릿가드와 고윤활 중성 샴푸로 미세 스크래치 예방',
    ],
    sources: [
      {
        id: 'src-mat-gloss-1',
        title: 'CarPro Reset Intensive Car Shampoo Official Specification',
        sourceType: 'manufacturer_spec',
        publisher: 'CarPro Global',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGc-xg5e00xlIlu0f3AE2j4TZ8hs8FqntEzqsrqE0WKWM97-ue6BthFgNKkRhnXMsRXeuzItL_f38iFPiQpm0MAX5Twfjxs7sGbZu3e_sUSAdg8P0pskG61uBs=',
        verifiedAt: '2026-11-30',
        excerpt:
          '유광 클리어코트 및 세라믹 코팅 도장면에 잔여물 없이 세정하는 pH 7 중성 카샴푸 기준.',
      },
      {
        id: 'src-mat-gloss-2',
        title: 'Sonax Gloss Shampoo & Clear Coat Maintenance Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'Genesis / Sonax Reference',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGvwaxH_YSYbdRmT4yX_hZ0YE1fmwF9J17_yM8_SkiowqckQxKyXcSoMMqgbMgDEHYk2wyOCHNgnH2Q7uVczCCIeEQndqJ3IaWqwj0_gtju_aD2tc4glZrIV18d8jR44idVkbQ68T7vs4XwqtT7L6pcmJ9jT0WKda98sqU8vHthPtquBMhNnxGsHSzPaLsJ1A==',
        verifiedAt: '2026-11-30',
        excerpt:
          '유광 도장면의 미네랄 오염 제거와 기존 왁스·코팅층 보호를 위한 세차 관리 기준.',
      },
    ],
  },
  {
    id: 'matte-paint',
    nameKo: '무광·새틴 도장',
    nameEn: 'Matte / Satin Paint',
    isCoreMaterial: true,
    description:
      '투명 클리어코트 표면이 미세한 요철(peaks & valleys) 구조로 빛을 난반사해 매트한 질감을 내는 도장입니다. 아이오닉 5, EV6, G80/GV70 등의 순정 무광 옵션에 적용됩니다.',
    keyRuleSummary:
      '반드시 논왁스·논실리콘·무광택 증진제 성분의 pH 중성 무광 전용 또는 순수 중성 샴푸와 전용 매트 실런트만 사용하며, 광택제·왁스·컴파운드·브러시 자동세차를 절대 금지합니다.',
    recommendedPhRange: 'pH 6.0 ~ 7.5 (논왁스·논실리콘 순수 중성)',
    avoidIngredients: [
      '카나우바 왁스·물왁스',
      '실리콘·광택 증진제',
      '컴파운드·폴리셔',
      '강알칼리 세정제',
    ],
    criticalWarnings: [
      '일반 왁스·물왁스·광택제·컴파운드 절대 금지: 미세 요철을 메워 영구 번들거림(부분 광택) 얼룩이 발생하며 폴리싱 복구 불가',
      '자동 브러시 세차 절대 금지(회전 브러시 마찰로 미세 요철 마모 및 영구 광택 손상)',
      '무광 전용 논왁스 샴푸(Dr. Beasley’s, Meticulous Matte 등) 및 전용 매트 실런트(Q2M Cure Matte 등)만 사용',
      '강한 문지름 및 드라잉 블레이드 금지(무광 전용 미트·타월 분리 사용)',
    ],
    sources: [
      {
        id: 'src-mat-matte-1',
        title: 'IONIQ 5 Shooting Star / Gravity Gold Matte Owner Care Discussion',
        sourceType: 'community_forum',
        publisher: 'Reddit r/Ioniq5',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFwHAEEUpzeIxx2wwVRYu_IIcyUnj_2gG9YcE24CefAHhbgU8jjFXg1xZETmOByWQddl04UD5X4YnXZDw5jBVjjLUC-vJQyPkxNpx69NvwST6eVyMKgqn7Mnlj6vqBSZHoD4O0I_35-zaQ0s8TwMw_kSqjav1TodmINetD-Tzk=',
        verifiedAt: '2026-11-30',
        excerpt:
          '순정 무광 도장 오너들의 논왁스 전용 샴푸 사용 및 브러시 자동세차·광택제 금지 사례.',
      },
      {
        id: 'src-mat-matte-2',
        title: 'Genesis Official Matte Paint Maintenance Caution',
        sourceType: 'manufacturer_spec',
        publisher: 'Genesis Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEqCXkLGgODJQnKTSHwVYlFkRH0NGzFk6Gs5PXqSHL7UoNfonQVaOQl71lU5OtfHB9NQIIkAuv_xceNi1Qq3-LY32uCABZJnWTO2mnTl-y9j1Swc4iRJ0F3n9fbGF8rCVuFx-nDrHI-uJn3SdcVijCRzwq1lpDLkvbzwiOgCTycTPOgReqsvgZIfHsD9Xin0geYpK6SCZpQSBn3LFSGqwRvIHfH1GzAt5UVb3B3IOmmSjDTEjHwqXl-tzg-8l8Z4dep8Qgg',
        verifiedAt: '2026-11-30',
        excerpt:
          '제네시스 매트 컬러(마칼루 그레이 매트 등) 차량의 왁스·광택제·자동세차 금지 안내.',
      },
      {
        id: 'src-mat-matte-3',
        title: '현대차 무광 컬러 관리 가이드 (엔공구 참고)',
        sourceType: 'detailing_guide',
        publisher: 'n09.co.kr',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHFrqyvZw8EzFh9hsc-Ifu90TWH59GDVNIsH91WgrPK7mg92Ovf-rXpYTA3-KC_2AgTDuYVrKJj2zi3Y1j_1gSPoeU50J_rTmpgfE_zY5abbyNaaKEk5VemxPQBsCo6IdrVO12oNajBWmG7IF_7kHHOqw==',
        verifiedAt: '2026-11-30',
        excerpt:
          '무광 도장의 부분 번들거림 방지 및 중성 논왁스 케미컬·부드러운 손세차 수칙.',
      },
    ],
  },
  {
    id: 'ppf',
    nameKo: 'PPF 보호필름 (유광/무광)',
    nameEn: 'Paint Protection Film (PPF)',
    isCoreMaterial: true,
    description:
      '우레탄 기반 자가복원 탑코트 필름으로 스톤칩·스크래치로부터 도장을 보호합니다. 유광 PPF와 무광(스텔스) PPF로 구분되며 경화 기간과 고압수 이격 거리 준수가 중요합니다.',
    keyRuleSummary:
      'pH 중성 또는 PPF 전용 샴푸를 사용하며, 시공 후 48시간(컬러 PPF 72시간) 세차 금지, 고압수 1~3피트(30~90cm) 이격, 필름 경계면(엣지) 직사 금지를 반드시 지킵니다.',
    recommendedPhRange: 'pH 6.0 ~ 7.5 (pH 중성 / PPF 안전 약산성)',
    avoidIngredients: [
      '석유계 용제(솔벤트)',
      '강알칼리·강산 원액',
      '연마제(컴파운드)',
      '무광 PPF용 일반 광택 왁스',
    ],
    criticalWarnings: [
      '시공 후 최소 48시간(컬러 PPF는 72시간) 초기 경화 대기 동안 세차 금지',
      '고압수 노즐은 최소 1~3피트(30~90cm) 이상 이격해 광각 분사하고 필름 경계면(엣지/이음매) 직사 절대 금지',
      '자동 브러시 세차 금지 및 무광(스텔스) PPF에는 무광 전용 실런트(Q2M Cure Matte 등)만 사용',
    ],
    sources: [
      {
        id: 'src-mat-ppf-1',
        title: 'XPEL Paint Protection Film Aftercare & Pressure Washing Guidelines',
        sourceType: 'manufacturer_spec',
        publisher: 'XPEL Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGHZ65b-hqBT5SbbKhSoDPCwWUP21mFeJsMObvBsWI_Q6B-WaqXFytXC-Mw7482519IYPS6_DV5xFvVMy0g7FHrrPOifAMH6ox0H1UAON895XEZoPURSig=',
        verifiedAt: '2026-11-30',
        excerpt:
          'PPF 시공 후 48시간 경화 대기, 고압수 노즐 이격 거리 및 필름 엣지 직사 금지 가이드.',
      },
      {
        id: 'src-mat-ppf-2',
        title: 'Gyeon Q2M PPF Wash & Film Maintenance Spec',
        sourceType: 'manufacturer_spec',
        publisher: 'Gyeon Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGKyVjk4e5OBF_bGtS3g3l0uYnBHP4DoacIjktAsupmK1k3laxBLrNhfF0wXYIaPeSzmea9bpOidComy9RttHEZpeTN7kw0m8Te-uXz0YdOAC4XV8YEErSg',
        verifiedAt: '2026-11-30',
        excerpt:
          '유광·무광 PPF 및 랩핑 필름의 철분·오염을 클레이 없이 안전하게 제거하는 전용 케어.',
      },
    ],
  },
  {
    id: 'leather',
    nameKo: '가죽 시트 (천연·나파·비건)',
    nameEn: 'Leather (Nappa & Vegan PU)',
    isCoreMaterial: true,
    description:
      '부드러운 천연·나파 가죽(통풍 타공 포함)과 폴리우레탄 기반 비건 인조가죽(테슬라 화이트 시트, 아티코, 센사핀 등)을 포괄합니다. 유분 번들거림과 청바지 이염 방지가 핵심입니다.',
    keyRuleSummary:
      '저자극 중성·약산성 폼(거품) 타입 클리너로 번들거림 없는 매트 질감을 유지하고, 통풍시트 타공 구멍에 액체를 직접 분사하지 않도록 주의합니다.',
    recommendedPhRange: 'pH 5.5 ~ 7.5 (저자극 중성~약산성)',
    avoidIngredients: [
      '알코올·아세톤·표백제',
      '실리콘·유분기 광택 드레싱',
      '강알칼리 APC 원액',
    ],
    criticalWarnings: [
      '통풍시트 타공 구멍에 액체 클리너 직접 분사 금지 — 반드시 폼(거품) 타입을 브러시·스펀지에 덜어 직선으로 닦기',
      '유분기·실리콘 드레싱 사용 시 번들거림과 먼지 흡착 유발(수성 매트 가죽 코팅 권장)',
      '가죽 보호 코팅제(Leather Shield 등) 도포 후 최소 1시간 경화 및 착석 금지',
    ],
    sources: [
      {
        id: 'src-mat-leather-1',
        title: 'Gyeon Q2M LeatherCleaner Mild Official Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'Gyeon Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQG1n--mlv9T28mXG7VQPuAqO8WDyaSqVWWvHZsLlLTwLoZX4uh0gGFgsriEEbIy08rI8FrExBtc2BHkO08nxEtkTZReZ-FOkh-Rg_2iwQ2gEFV09mhjBmkjX0EkdURZ86upNU3hnOI=',
        verifiedAt: '2026-11-30',
        excerpt:
          '유연제·광택 잔여물 없이 나파·천연 가죽의 매트한 순정 질감을 유지하는 pH 중성 클리너.',
      },
      {
        id: 'src-mat-leather-2',
        title: 'Colourlock Mild Leather Care & Shield Instructions',
        sourceType: 'detailing_guide',
        publisher: 'Carismatix / Colourlock',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGvzny8Rr0pOwJNuQZeUGGSOHn26VfevcBUbHmP9BuwJdREfAifo9wwE7fTmNZPKWqjwkcdfKAS2VeZP0AwargY7ecElaTmDzVFH5NuEFX4O4L1pHKlg6KWEClWFGVmunN-sdlZ5XXj8KKLE_3YhsjIoRpBaMJYZrw-pPz98yS6j-OZe3-RvPI_8CqBWh4Wwg==',
        verifiedAt: '2026-11-30',
        excerpt:
          '폼 디스펜서로 가죽 수분 과포화를 방지하고 마찰·청바지 이염을 예방하는 레더 쉴드 시공법.',
      },
      {
        id: 'src-mat-leather-3',
        title: 'Kia Vegan & Synthetic Leather Interior Care Reference',
        sourceType: 'manufacturer_spec',
        publisher: 'Kia Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEaaR0Agy6ZkVW9FtAO5OuF8cZmb7i1bQ3SwFuIBArfK3QX6KwD5ao-79wWlsD6hptUH5NyRywVEhuQW2kYe88K2n21E28y2gmaCpJ1vVPxk6iJsW_ENzLYkMaikuKW-D95FgEkMf3yW7DSr5H43nNOeEWe99Sa48dLU9Jp8hDSGjrZ3A_YTKICwl8P_A==',
        verifiedAt: '2026-11-30',
        excerpt:
          '비건/인조가죽 시트의 변색·경화 방지를 위한 저자극 세정 및 강알코올 금지 기준.',
      },
    ],
  },
  {
    id: 'alcantara',
    nameKo: '알칸타라 / 스웨이드',
    nameEn: 'Alcantara & Microfiber Suede',
    isCoreMaterial: false,
    description:
      '미세 합성 극세사 파일(nap) 구조로 스티어링 휠, 스포츠 시트(EV6 GT-Line, GV70 스포츠 등), 헤드라이너에 적용됩니다. 수분 과포화와 거친 마찰에 취약합니다.',
    keyRuleSummary:
      '전용 알칸타라 클리너를 타월이나 스펀지에 소량 분사해 가볍게 두드리듯 세정하고, 자연 건조 후 부드러운 솔로 결 브러싱해 파일을 복원합니다.',
    recommendedPhRange: 'pH 6.5 ~ 7.5 (전용 중성 폼/리무버)',
    avoidIngredients: [
      '과도한 액체 직분사(수분 포화)',
      '고압 스팀 직사',
      '염색된 컬러 타월',
      '강한 용제',
    ],
    criticalWarnings: [
      '표면에 액체를 직접 과다 분사(수분 포화)하거나 세게 문지르기 금지(섬유 눕힘·보풀 손상)',
      '반드시 흰색 타월/스펀지에 분사해 가볍게 두드리듯 닦고 자연 건조 후 부드러운 솔로 결 브러싱 복원',
    ],
    sources: [
      {
        id: 'src-mat-alcantara-1',
        title: 'Alcantara S.p.A. Official Cleaning & Maintenance Manual',
        sourceType: 'manufacturer_spec',
        publisher: 'Alcantara Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEGGLYeWwSuYICCeksLtsE35877rJ8w9TuIAiZmez9AWAFwu2ZjQUatMrWZQU0ZT2JFC8kwZAj1nWC8mUJl63QqscUyMjQIVWaVNzNFvFMEDNzwJ7ppq2nFsBxeqpLFMQe4nBxu_b0EtzMyLnJPwCAMCABsLIjK3fpQYHep5tfLRO7Ob_o9',
        verifiedAt: '2026-11-30',
        excerpt:
          '수분 과포화 및 강한 마찰 금지, 꽉 짠 흰색 천 세정 및 건조 후 부드러운 결 브러싱 원칙.',
      },
      {
        id: 'src-mat-alcantara-2',
        title: 'Sonax Xtreme Upholstery & Alcantara Cleaner Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'Sonax UK',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHsJhIsekigwyHBZYa96hm_W77m3Fh9ScJMyeWBNUCnpnAfOGsRy_NUCHqE3Hu7YCgW9QAnSgzXBAIY3OhH54d_D66wawjZ4eAT1IfV17tTCT_GyY-eFNuhbR1Plse_vU770r1RqCfvE5XGBs5xuP7y0WwPQOwPnmT49vG45EmeMHMawQ==',
        verifiedAt: '2026-11-30',
        excerpt:
          '알칸타라·스웨이드 섬유를 딱딱하게 뭉개지 않고 피지·얼룩을 제거하는 전용 케어 방법.',
      },
    ],
  },
  {
    id: 'trim-plastic',
    nameKo: '블랙 하이그로시 & 무광 트림',
    nameEn: 'Piano Black & Matte Plastic Trim',
    isCoreMaterial: false,
    description:
      'B/C필러·센터콘솔의 스크래치 취약 피아노 블랙 하이그로시와 SUV 휠아치·범퍼 하단의 무광 플라스틱 클래딩 가니쉬를 포함합니다.',
    keyRuleSummary:
      '피아노 블랙 하이그로시는 초극세사 습식/디테일러로 스월마크를 방지하고, 무광 가니쉬는 매직블록·일반 왁스 접촉(백화 유발)을 피하며 수성 트림 드레싱으로 보호합니다.',
    recommendedPhRange: 'pH 7.0 (중성 / 수성 드레싱)',
    avoidIngredients: [
      '매직블록(멜라민 스펀지)',
      '도장용 왁스·컴파운드',
      '유성 실리콘 드레싱',
    ],
    criticalWarnings: [
      '무광 플라스틱 가니쉬에 매직블록(멜라민 스펀지) 문지름 절대 금지(엠보싱 마모로 영구 번들거림 흉터)',
      '무광 트림에 일반 왁스·컴파운드 묻으면 하얀 백화 얼룩 발생 — 수성 트림 드레싱(CarPro Perl 등)으로 보호',
      '피아노 블랙 하이그로시 패널에 마른 타월 문지름 금지(즉시 스월마크 발생)',
    ],
    sources: [
      {
        id: 'src-mat-trim-1',
        title: '싼타페 MX5 하이그로시·무광 가니쉬 관리 사례',
        sourceType: 'community_forum',
        publisher: 'Tistory',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHq7ZMRpvNrgVwzkV4tu5gPtRnQcQaR38OiGKP0U8hIdrqJXF3297wDamR9pyRSJQ4ZGJdXK-9Ym54FvF4uqfGtv6wuLo2JHbZvMfV1EvWXakjqJws=',
        verifiedAt: '2026-11-30',
        excerpt:
          '넓은 하이그로시 B/C필러 스월마크 방지 및 하단 무광 플라스틱 클래딩 백화 예방.',
      },
      {
        id: 'src-mat-trim-2',
        title: 'SUV 무광 플라스틱 트림 백화 및 매직블록 주의 가이드',
        sourceType: 'detailing_guide',
        publisher: 'Blogspot',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEd8bvyMmL7skBuCQbsm5i5MMxhXmdE5RKwpsL3_nsE8NsthgD9fg9N2u51gyHlWYaAH65MXE6J2qVEHAQRJ0VPcIvckugXGg3RlwncJC49HD2P699yOe3oKS_SuGlR962kGCs=',
        verifiedAt: '2026-11-30',
        excerpt:
          '무광 플라스틱 가니쉬에 멜라민 스펀지 사용 금지 및 수성 드레싱 관리 팁.',
      },
    ],
  },
  {
    id: 'wheels-tires',
    nameKo: '휠 & 타이어 / 브레이크 분진',
    nameEn: 'Wheels, Tires & Brake Dust',
    isCoreMaterial: false,
    description:
      '다이아몬드 컷팅, 도장, 블랙·무광 알로이 휠 및 고무 타이어 사이드월입니다. BMW·벤츠 등 고성능 브레이크 분진이 많은 차량은 비산성 철분 반응 클리너가 필수입니다.',
    keyRuleSummary:
      '반드시 휠과 브레이크를 완전히 식힌 뒤 그늘에서 비산성 철분 반응형 또는 비산성 약알칼리 휠 클리너를 사용하고, 3~5분 이내 건조 전 고압수로 완전 헹굼합니다.',
    recommendedPhRange: 'pH 5.0 ~ 7.6 (비산성 철분 반응) / 비산성 약알칼리',
    avoidIngredients: ['강산성 휠 클리너', '고온 표면 방치'],
    criticalWarnings: [
      '주행 직후 뜨거운 휠·브레이크에 분사 절대 금지 — 반드시 완전히 식힌 뒤 그늘에서 작업',
      '비산성 철분 반응형 휠 클리너 사용 시 3~5분 이내 반응 후 표면에 건조되기 전 고압수로 완전 헹굼',
      '무광·아노다이징·특수 캘리퍼는 사전 국소 테스트 및 반응 시간 단축 필수',
    ],
    sources: [
      {
        id: 'src-mat-wheel-1',
        title: 'Sonax Wheel Cleaner Full Effect Acid-Free Specification',
        sourceType: 'manufacturer_spec',
        publisher: 'Sonax USA',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEuNzc5kZDe4s0Nt5RedB5S5ZiqEIUIOsxWvhNLdEgjjcQq_HLeOiHs8ND4ANLgfrBjFmo45lmXd2D1E1Ya-6gS-nxO6BvvjuQI1mEG9JHxKnWdTflScffTH4EanRXhXTy34A==',
        verifiedAt: '2026-11-30',
        excerpt:
          '비산성 pH 중성 철분 반응 포뮬러로 알로이·도장·다이아몬드 컷팅 휠을 안전하게 세정.',
      },
      {
        id: 'src-mat-wheel-2',
        title: 'P&S Brake Buster Non-Acid Wheel & Tire Cleaner Guide',
        sourceType: 'detailing_guide',
        publisher: 'Detailed Image',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHIbQT9AjhRT81yqPD-SgOntMI82GmlbB8ASuawdl1FMP09rXuKyLL0eAr5Cr6MNHsht8wAneVkJfkhnjv34vGtKVaLM0Wh1gUugYgE4yPguZ-k-adIJWfzLxm9NIWJ2YccQx4MVjDttbI_43j0qSDvSB757-LamY9sqFmLiWR7HE_AEIjoEvZEV3_3CHHM8V92JqXcpVE=',
        verifiedAt: '2026-11-30',
        excerpt:
          '비산성 부식 억제 포뮬러 기반 휠 분진·타이어 갈변 동시 세정 가이드.',
      },
    ],
  },
  {
    id: 'glass',
    nameKo: '자동차 유리 & 틴팅 글래스',
    nameEn: 'Automotive & Tinted Glass',
    isCoreMaterial: false,
    description:
      '전면·측면·후면 접합/강화유리, 애프터마켓 틴팅(썬팅) 필름, 테슬라 등의 대형 파노라마 글래스 루프입니다. 틴팅 보호와 유막 제거 후 발수 코팅 순서가 중요합니다.',
    keyRuleSummary:
      '실내 틴팅 유리에는 무암모니아(Ammonia-Free) 유리세정제만 사용하고, 발수코팅 전 산화세륨 유막 제거와 시공 후 12시간 건조 경화를 준수합니다.',
    recommendedPhRange: '무암모니아 중성 (Ammonia-Free)',
    avoidIngredients: [
      '암모니아 함유 유리세정제(일반 윈덱스 등)',
      '섬유유연제 세탁 타월',
      '유막 위 발수코팅 직시공',
    ],
    criticalWarnings: [
      '실내 틴팅(썬팅) 유리에 암모니아 성분 세정제 사용 절대 금지(필름 기포·변색·박리 유발)',
      '발수코팅(Ultra Glaco 등) 전 반드시 산화세륨 유막 제거를 선행하고 시공 후 최소 12시간 물기 접촉 금지',
      '직사광선·뜨거운 유리에 분사 금지(급속 증발 얼룩 및 전면 유리 도장용 왁스 유입 주의)',
    ],
    sources: [
      {
        id: 'src-mat-glass-1',
        title: 'Gyeon Q2M Glass Tint-Safe Formula',
        sourceType: 'manufacturer_spec',
        publisher: 'Gyeon Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEWVYlidKIBH3jlwQw3ockQSL8LXEodye9okxNBA4QlThN-r_nM1m1-sb0oxynRI0EkglyzeW7aMlwBKVCYD3n5q-uacKsTSWogOPVvwFrgypBOMaHq',
        verifiedAt: '2026-11-30',
        excerpt:
          '암모니아와 잔여물 없이 틴팅 필름·파노라마 글래스·내외장 유리를 투명하게 세정.',
      },
      {
        id: 'src-mat-glass-2',
        title: 'Stoner Invisible Glass Ammonia-Free Spec',
        sourceType: 'manufacturer_spec',
        publisher: 'Stoner Car Care',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHQhNal95RZ_xkkugqOMBO4nfZT3RyJy1_selp3hbKsNa_m2M8x7hX03Fxe_fPlCMy_dcyyHScsahDg-89jJuAP_jL5HO01tONELhE6S6_1044_e9pRDhaM-ReYqpRq3bkTBIJVWg4KQza8eQc3PYSeQZh0cgFTLw==',
        verifiedAt: '2026-11-30',
        excerpt:
          '무암모니아·무비누 포뮬러로 애프터마켓 썬팅 필름 손상 없이 무잔사 세정.',
      },
      {
        id: 'src-mat-glass-3',
        title: 'Soft99 Glaco Compound & Ultra Glaco Official Procedure',
        sourceType: 'manufacturer_spec',
        publisher: 'Soft99 Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFrfV9_yz58lQFiK0Qkyr5NE-3rNjVYNrjD_MOOobVGl5YaOBHSi1UmiDF97uKz4l7V0LdqJXxgZ47RbMgwRXps4bB5grZVddKUbAG1JviAXtWgXsI9p2E1MhiE4e8v-lfHnjsN3MxNLQzPDE0lyA==',
        verifiedAt: '2026-11-30',
        excerpt:
          '유막 제거 후 완전 건조 상태에서 Ultra Glaco 시공 및 12시간 수분 접촉 금지 안내.',
      },
    ],
  },
];
