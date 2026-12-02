import type { WashProduct } from '@/types/wash';

export const WASH_PRODUCTS: WashProduct[] = [
  // 1. CarPro Reset
  {
    id: 'carpro-reset',
    name: 'CarPro Reset',
    nameKo: '카프로 리셋 카샴푸',
    brand: 'CarPro',
    category: 'car_shampoo',
    categoryLabelKo: '카샴푸 (본세차)',
    phLevel: 'pH 7 (희석 시 중성)',
    keyFeatures: [
      '지능형 pH 계면활성제로 알칼리급 세정력과 중성 안전성 동시 확보',
      '왁스·광택증진제 무첨가로 코팅층·무광 도장·PPF 모두 안전',
      '1:500 고농축 희석비와 깔끔한 헹굼력',
    ],
    priceRangeKrw: '25,000원 ~ 35,000원 (500ml)',
    imageUrl: '/products/carpro-reset.png',
    paintToneFit: ['all', 'dark', 'light', 'matte', 'coated'],
    paintMatchReason: '유리막·세라믹 코팅층 및 유광(블랙·화이트)·무광·PPF 전 색상에 잔여물 없이 안전하게 유지세정합니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '유광 클리어코트 및 유리막/세라믹 코팅 차량의 유지관리 표준 카샴푸',
      },
      {
        materialId: 'matte-paint',
        suitability: 'safe',
        note: '왁스·실리콘·광택 증진제 무첨가 순수 중성 샴푸로 무광 도장 안전',
      },
      {
        materialId: 'ppf',
        suitability: 'safe',
        note: '잔여물이 남지 않아 유광/무광 PPF 탑코트 손상 없이 세정',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '실내 가죽 시트용 제품이 아닌 외장 도장 전용 카샴푸입니다.',
      },
      {
        materialId: 'alcantara',
        severity: 'critical',
        reason: '실내 알칸타라/스웨이드 섬유에는 전용 클리너만 사용해야 합니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '본세차 (Contact Wash)',
      sequenceOrder: 3,
      quickSteps: [
        '고압수로 차량의 굵은 모래와 먼지를 먼저 씻어내는 프리워시 진행',
        '물 20L 기준 40mL(10L 기준 20mL, 1:500) 비율로 버킷에 희석',
        '루프에서 하단 순으로 미트질 후 마르기 전 고압수로 철저히 헹굼 및 드라잉',
      ],
      precautions: [
        '광택 코팅층이 없는 순수 세정 샴푸이므로 필요 시 유광 QD 또는 매트 전용 실런트로 마무리',
        '직사광선 아래 및 뜨거운 도장면에서 거품 건조 절대 금지',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '버킷 본세차 (표준 1:500)',
          ratioText: '1:500 (물 20L당 40mL / 10L당 20mL)',
          type: 'ratio',
          ratioDenominator: 500,
          defaultWaterMl: 10000,
          defaultProductMl: 20,
          note: '공식 미터법 1:500(US 5갤런당 1.35 fl oz). 과다 투입 없이도 충분한 윤활을 제공합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '그릿가드 투버킷 (워시버킷 + 린스버킷)',
          role: '모래 재유입 차단 및 미트 세척',
          reasonForMaterial: '도장면 스월마크(미세 스크래치) 원인을 원천 분리',
        },
        {
          name: '극세사 또는 울 워시미트',
          role: '본세차 도장면 접촉 세정',
          reasonForMaterial: '고윤활 샴푸와 결합해 클리어코트 마찰 최소화',
        },
        {
          name: '트위스트 대형 드라잉 타월',
          role: '세차 후 잔수 즉시 흡수 건조',
          reasonForMaterial: '한 번의 견인으로 워터스팟 발생 차단',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '서늘한 그늘 확보 및 고압수 프리워시',
          instruction:
            '도장면이 식은 상태에서 고압수로 차량 상단부터 하단의 굵은 모래와 먼지를 먼저 씻어냅니다.',
          caution: '햇볕이 강한 야외에서는 도장 온도를 충분히 낮춘 뒤 작업하세요.',
        },
        {
          stepNumber: 2,
          title: '1:500 버킷 희석액 제조',
          instruction:
            '20L 버킷에 물과 리셋 40mL(10L 기준 20mL)를 넣고 고압수 수압으로 풍성한 거품을 만듭니다.',
          tip: '린스 버킷에도 맑은 물을 채워 그릿가드를 장착해 두세요.',
        },
        {
          stepNumber: 3,
          title: '상단에서 하단 직선 왕복 미트질',
          instruction:
            '미트에 거품을 충분히 머금고 루프→보닛→측면 상단→하단 순으로 직선 왕복 세척합니다. 한 판넬마다 린스 버킷에 미트를 헹굽니다.',
        },
        {
          stepNumber: 4,
          title: '고압수 완전 헹굼 및 드라잉',
          instruction:
            '거품이 도장면에 마르기 전 위에서 아래로 고압수 헹굼을 마친 뒤 드라잉 타월로 물기를 제거합니다.',
        },
      ],
      estimatedMinutes: 25,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-reset-1',
        title: 'CarPro Reset Intensive Car Shampoo Product Page',
        sourceType: 'manufacturer_spec',
        publisher: 'CarPro Global',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGc-xg5e00xlIlu0f3AE2j4TZ8hs8FqntEzqsrqE0WKWM97-ue6BthFgNKkRhnXMsRXeuzItL_f38iFPiQpm0MAX5Twfjxs7sGbZu3e_sUSAdg8P0pskG61uBs=',
        verifiedAt: '2026-11-30',
        excerpt: '1:500 dilution ratio, pH 7 neutral surfactant without gloss enhancers.',
      },
      {
        id: 'src-prod-reset-2',
        title: 'CarPro Reset Intensive Car Shampoo US Specification',
        sourceType: 'manufacturer_spec',
        publisher: 'CarPro US',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFfuujsXwGgXMPqSPhN6S3LRyEWvNrkIAegdCXwNSCV_gwFq8OhZRiIAEKE2WvhAVQexyVt-Mfwi9QQJ2Xa9CIHPliiOOVDA6fKrvSWgg1WTTwYqBiZyN7-BtLmnyZFKgH9gLGHOrvmEhC7tmavt6THPijuyMS7tQ==',
        verifiedAt: '2026-11-30',
        excerpt: 'Safe for ceramic coatings, matte finishes, and PPF with zero residue.',
      },
    ],
  },

  // 2. Gyeon Q²M Bathe
  {
    id: 'gyeon-q2m-bathe',
    name: 'Gyeon Q²M Bathe',
    nameKo: '기온쿼츠 Q²M 바스',
    brand: 'Gyeon',
    category: 'car_shampoo',
    categoryLabelKo: '카샴푸 (본세차)',
    phLevel: 'pH 6 (순수 중성)',
    keyFeatures: [
      '광택증진제·헤비 왁스 무첨가 순수 중성 젤 타입 카샴푸',
      '소량(15~20mL)으로도 뛰어난 미트 슬릭감과 거품 윤활성',
      '무광 도장·유광 도장·PPF 모두 제조사 공식 안전 인증',
    ],
    priceRangeKrw: '22,000원 ~ 30,000원 (500ml)',
    imageUrl: '/products/gyeon-q2m-bathe.webp',
    paintToneFit: ['all', 'dark', 'light', 'matte', 'coated'],
    paintMatchReason: '고윤활 젤 포뮬러가 스월마크가 도드라지는 다크 도장부터 무광·화이트 도장까지 스크래치 없이 세정합니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '유광 도장 및 코팅 차량의 데일리 메인터넌스에 적합한 순수 중성 샴푸',
      },
      {
        materialId: 'matte-paint',
        suitability: 'safe',
        note: '왁스·광택제 무첨가로 무광 도장의 매트한 질감을 해치지 않음',
      },
      {
        materialId: 'ppf',
        suitability: 'safe',
        note: '유광·무광 PPF 필름 표면에 잔여물 없이 안전하게 세정',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 도장 전용 카샴푸로 가죽 시트에 사용할 수 없습니다.',
      },
      {
        materialId: 'alcantara',
        severity: 'critical',
        reason: '실내 알칸타라/스웨이드에는 전용 세정제를 사용해야 합니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '본세차 (Contact Wash)',
      sequenceOrder: 3,
      quickSteps: [
        '고압수로 차량 표면 모래·먼지 1차 헹굼',
        '물 10~15L 버킷에 15~20mL(1:500) 희석해 거품 생성',
        '상부부터 하부로 압력 없이 미트질 후 깨끗이 헹굼 및 드라잉',
      ],
      precautions: [
        '소량(15~20mL)으로도 윤활력이 충분하므로 과다 투입 불필요',
        '직사광선 및 고온 도장면에서 거품이 마르기 전 즉시 헹굼 필수',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '버킷 본세차 (표준 1:500)',
          ratioText: '1:500 (차량 1대 버킷 10L당 15~20mL)',
          type: 'ratio',
          ratioDenominator: 500,
          defaultWaterMl: 10000,
          defaultProductMl: 20,
          note: '젤 타입 고농축 포뮬러로 10~15L 버킷에 15~20mL면 충분합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '투버킷 그릿가드 세트',
          role: '오염물 분리 세차',
          reasonForMaterial: '무광·얇은 수성 도장(테슬라 등)의 스크래치 최소화',
        },
        {
          name: '기온 스무디 / 극세사 워시미트',
          role: '부드러운 도장면 접촉 세정',
          reasonForMaterial: '높은 윤활성을 유지하며 이물질 포집',
        },
        {
          name: '기온 실크 드라이어 타월',
          role: '물기 잔사 없는 드라잉',
          reasonForMaterial: '고밀도 파일로 마찰을 줄여 드라잉',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '차량 냉각 및 프리워시 헹굼',
          instruction: '서늘한 그늘에서 고압수로 차량의 큰 먼지와 모래를 씻어냅니다.',
        },
        {
          stepNumber: 2,
          title: '버킷 희석 (1:500)',
          instruction:
            '10~15L 버킷에 Q²M Bathe 15~20mL를 넣고 수압으로 거품을 생성합니다.',
        },
        {
          stepNumber: 3,
          title: '무압력 상하단 미트질',
          instruction:
            '상부 루프부터 하단까지 힘을 주지 않고 부드럽게 미트질합니다.',
          tip: '하단 로커 패널 전용 미트를 따로 쓰면 모래 유입을 더 줄일 수 있습니다.',
        },
        {
          stepNumber: 4,
          title: '완전 헹굼 및 드라잉',
          instruction:
            '거품 잔사가 남지 않도록 고압수로 충분히 헹구고 실크 드라이어 타월로 물기를 제거합니다.',
        },
      ],
      estimatedMinutes: 20,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-bathe-1',
        title: 'Gyeon Q²M Bathe Official Product Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'Gyeon Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQG7KH1tLX1WzCxUcWa5dCP4Bn3mOaTHGFVsWqsw82T2Fk3CUXRmi9rqGkbyWGpf_9hLV0VxvkQUHnv1ehzLluNdBiyqWqpaTE_Mmu0AQdQu-wP2bhZHMJE=',
        verifiedAt: '2026-11-30',
        excerpt: 'pH 6 neutral shampoo free from gloss enhancers, safe on matte paint and PPF.',
      },
      {
        id: 'src-prod-bathe-2',
        title: 'Gyeon Q²M Bathe Dilution & Usage Review',
        sourceType: 'detailing_guide',
        publisher: 'CA Detailing UK',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFcbPi9b8K7ISQLATzlqD_lcbVG8HiFA84wetJQLKfu66EOZKpCl-PonQRLr18x1EsDSwHP9mOMMDcjB6mbWI1jokSCQjOBfcCSxlRrQApOZVe_xp2ijHjhHFwXq7PGoMzzOIfsPEQhMgNN3YrXvHNdAnRn',
        verifiedAt: '2026-11-30',
        excerpt: '15-20ml per wash bucket (1:500) provides high slickness and safe rinsing.',
      },
    ],
  },

  // 3. Gyeon Q²M Bathe+
  {
    id: 'gyeon-q2m-bathe-plus',
    name: 'Gyeon Q²M Bathe+',
    nameKo: '기온쿼츠 Q²M 바스 플러스',
    brand: 'Gyeon',
    category: 'car_shampoo',
    categoryLabelKo: '발수 코팅 카샴푸',
    phLevel: 'pH 6 (중성 · SiO2 함유)',
    keyFeatures: [
      '세정과 동시에 즉각적인 SiO2 발수 비딩 및 광택·슬릭감 부여',
      '기존 유리막·세라믹 코팅층 발수력 부스트 및 단독 단기 보호',
      '버킷 희석(1:500) 또는 미트 소량 직투 사용 가능',
    ],
    priceRangeKrw: '28,000원 ~ 38,000원 (500ml)',
    imageUrl: '/products/gyeon-q2m-bathe-plus.webp',
    paintToneFit: ['light', 'dark', 'coated'],
    paintMatchReason: '유광 도장·유리막 코팅 발수 부스트에 적합하며, 어두운 유광 도장은 SiO2 얼룩 방지를 위해 한 판넬씩 즉시 헹굼이 필요합니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '유광 도장 세차와 동시에 강력한 SiO2 발수·광택 코팅 효과를 부여',
      },
      {
        materialId: 'ppf',
        suitability: 'safe',
        note: '일반 유광 PPF 필름 위에 발수·방오층을 안전하게 보충',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason:
          'SiO2 발수·광택 코팅 성분이 포함되어 건조 시 워터스팟 및 부분 광택 변화 위험이 크므로 무광 도장에는 순수 Q²M Bathe를 사용해야 합니다.',
      },
      {
        materialId: 'glass',
        severity: 'caution',
        reason:
          '전면 유리에 미트 직투 등 과도한 SiO2 성분이 잔류하면 와이퍼 떨림(채터링)이 발생할 수 있습니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 전용 SiO2 코팅 샴푸로 실내 가죽에 사용할 수 없습니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '본세차 + 습식 발수 코팅',
      sequenceOrder: 3,
      quickSteps: [
        '고압수 프리워시 후 서늘한 그늘 상태 확인',
        '버킷 1:500 희석 미트질(또는 젖은 미트에 소량 직투해 부스트)',
        '일반 샴푸보다 훨씬 빠르게 한 판넬씩 즉시 고압수 헹굼 및 드라잉',
      ],
      precautions: [
        '절대 직사광선 아래 사용 및 건조 금지(SiO2 얼룩 고착 위험)',
        '미트 직투 방식 사용 시 반드시 한 판넬 닦고 즉시 헹궈야 함',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '버킷 세차 (표준 1:500)',
          ratioText: '1:500 (물 10~12L당 15~20mL)',
          type: 'ratio',
          ratioDenominator: 500,
          defaultWaterMl: 10000,
          defaultProductMl: 20,
          note: '일상적인 유광 도장 세정 겸 발수 유지에 적합한 희석비입니다.',
        },
        {
          method: '미트 직투 발수 부스트 (원액 소량)',
          ratioText: '원액 사용 (젖은 미트에 2~3방울)',
          type: 'rtu',
          defaultWaterMl: 500,
          defaultProductMl: 5,
          note: '1차 세차 후 깨끗한 젖은 미트에 소량만 덜어 판넬별로 바르고 즉시 헹굽니다.',
        },
      ],
      toolCombinations: [
        {
          name: '투버킷 그릿가드',
          role: '오염물 분리 및 샴푸 희석',
          reasonForMaterial: 'SiO2 코팅 전 도장 스크래치 방지',
        },
        {
          name: '극세사 워시미트 (전용 분리)',
          role: '발수 샴푸 도포',
          reasonForMaterial: 'SiO2 성분 잔류 가능성이 있어 일반 미트와 분리 권장',
        },
        {
          name: '고압수기 & 드라잉 타월',
          role: '즉시 헹굼 및 잔수 제거',
          reasonForMaterial: '잔여 SiO2 얼룩 방지를 위한 빠른 헹굼 필수',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '프리워시 및 도장 냉각',
          instruction:
            '도장면의 모래를 1차 프리워시로 제거하고 그늘에서 표면을 완전히 식힙니다.',
        },
        {
          stepNumber: 2,
          title: '버킷 1:500 희석 (또는 미트 직투)',
          instruction:
            '물 10~12L에 15~20mL를 희석하거나, 강한 발수가 필요할 때는 젖은 미트에 몇 방울만 직접 떨어뜨립니다.',
        },
        {
          stepNumber: 3,
          title: '판넬별 빠른 미트질 & 즉시 헹굼',
          instruction:
            '상부부터 한 판넬씩 빠르게 미트질하고 마르기 전에 곧바로 고압수로 꼼꼼히 헹굽니다.',
          caution: '차량 전체에 거품을 묻혀놓고 방치하면 SiO2 얼룩이 고착됩니다.',
        },
        {
          stepNumber: 4,
          title: '드라잉 타월로 물기 완전 제거',
          instruction: '비딩된 물방울을 드라잉 타월로 깨끗하게 닦아내어 마무리합니다.',
        },
      ],
      estimatedMinutes: 25,
      difficulty: '중급',
    },
    sources: [
      {
        id: 'src-prod-batheplus-1',
        title: 'Gyeon Q²M Bathe+ Official Specification',
        sourceType: 'manufacturer_spec',
        publisher: 'Gyeon Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFrxVV-8cL7FYVte7T9XNu9wATAetuqP5iO4po8GnV6N0cMhdGbw0sCmwfSyuOiWVZZNnwbPY6MevP8q4w42Pf1uAA1-9FpKkTcJC2mz0An9P6WSUeaZfI=',
        verifiedAt: '2026-11-30',
        excerpt: 'pH 6 SiO2 infused hydrophobic shampoo requiring prompt rinsing before drying.',
      },
      {
        id: 'src-prod-batheplus-2',
        title: 'Gyeon Q²M Bathe+ Application & Precaution Guide',
        sourceType: 'detailing_guide',
        publisher: 'We Tint Windows AU',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEvsrmjpnPQ0AdIc2cXdrhcnbmT8YvSrHfAF7XBDZPBOCL885DD9xaUOH12yt2g58MiXMf5fZHN_zpw9mHBMLXpzd5sS8vEC3xjSZ0_oZ3sM4zvZRCbKIMBxNqufNKxeU1gWiuZpHffP2XK',
        verifiedAt: '2026-11-30',
        excerpt: 'Warning against drying in direct sun or over-applying on windshields.',
      },
    ],
  },

  // 4. Sonax Gloss Shampoo Concentrate
  {
    id: 'sonax-gloss-shampoo',
    name: 'Sonax Gloss Shampoo Concentrate',
    nameKo: '소낙스 글로스 세차 샴푸',
    brand: 'Sonax',
    category: 'car_shampoo',
    categoryLabelKo: '유광 카샴푸',
    phLevel: '약산성 (인산염 무첨가)',
    keyFeatures: [
      '국내·글로벌 스테디셀러 유광 도장 전용 세차 샴푸',
      '약산성 포뮬러로 가벼운 물때·미네랄 오염 분해에 도움',
      '기존 왁스 및 코팅층을 벗겨내지 않고 선명한 유광 마감',
    ],
    priceRangeKrw: '10,000원 ~ 16,000원 (1L)',
    imageUrl: '/products/sonax-gloss-shampoo.webp',
    paintToneFit: ['light', 'dark'],
    paintMatchReason: '약산성 세정력으로 화이트·실버 등 밝은 유광 도장의 미네랄 물때와 일상 오염 제거에 강점이 있습니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '유광 클리어코트 도장의 일상 오염과 미네랄 얼룩을 효과적으로 세정',
      },
      {
        materialId: 'ppf',
        suitability: 'safe',
        note: '일반 유광 PPF에 사용 가능하나 약산성 성분이 장시간 마르지 않게 즉시 헹굼',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason:
          '유광 광택 지향 포뮬러로 무광 도장의 미세 요철 질감을 저해하고 광택 얼룩을 유발할 수 있어 절대 금지합니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 도장 전용 카샴푸로 가죽 시트에 사용할 수 없습니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '본세차 (Contact Wash)',
      sequenceOrder: 3,
      quickSteps: [
        '고압수로 도장면의 모래와 큰 이물질 사전 헹굼',
        '물 10L에 소낙스 글로스 샴푸 50mL(1:200, 약 2뚜껑) 희석',
        '위에서 아래로 스펀지/미트질 후 거품 잔사 없이 헹굼 및 드라잉',
      ],
      precautions: [
        '무광 도장 및 무광 PPF 차량에는 사용 금지',
        '직사광선·뜨거운 도장면 작업 및 용액 건조 금지',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '버킷 세차 (표준 1:200)',
          ratioText: '1:200 (물 10L당 50mL / 약 2뚜껑)',
          type: 'ratio',
          ratioDenominator: 200,
          defaultWaterMl: 10000,
          defaultProductMl: 50,
          note: '미온수 10L에 50mL를 희석하면 풍성한 거품이 생성됩니다.',
        },
        {
          method: '경오염 버킷 세차 (1:400)',
          ratioText: '1:400 (물 10L당 25mL / 약 1뚜껑)',
          type: 'ratio',
          ratioDenominator: 400,
          defaultWaterMl: 10000,
          defaultProductMl: 25,
          note: '가벼운 먼지 위주의 일상 세차 시 사용합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '10L 이상 세차 버킷',
          role: '샴푸 희석 및 거품 생성',
          reasonForMaterial: '권장 1:200 농도를 정확히 맞추기 용이',
        },
        {
          name: '소낙스 멀티 스펀지 또는 극세사 워시미트',
          role: '유광 도장면 세척',
          reasonForMaterial: '약산성 거품을 머금고 부드럽게 오염물 제거',
        },
        {
          name: '극세사 드라잉 타월',
          role: '세차 후 즉시 물기 제거',
          reasonForMaterial: '유광 클리어코트 물자국(워터스팟) 방지',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '고압수 1차 세척',
          instruction: '고압수로 차량 전체의 모래와 큰 오염물을 먼저 씻어냅니다.',
        },
        {
          stepNumber: 2,
          title: '물 10L당 50mL 희석',
          instruction:
            '버킷에 소낙스 글로스 샴푸 50mL(약 2뚜껑)와 미온수 10L를 섞어 풍성한 거품을 만듭니다.',
        },
        {
          stepNumber: 3,
          title: '위에서 아래로 미트질',
          instruction: '루프부터 하단 순으로 부드럽게 세척합니다.',
          caution: '용액이 도장면에 마르기 전에 구역별로 헹궈주세요.',
        },
        {
          stepNumber: 4,
          title: '깨끗한 헹굼 및 드라잉',
          instruction:
            '깨끗한 물로 거품 잔사 없이 헹군 뒤 극세사 드라잉 타월로 즉시 물기를 제거합니다.',
        },
      ],
      estimatedMinutes: 20,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-sonaxgloss-1',
        title: 'Sonax Gloss Shampoo Concentrate Reference',
        sourceType: 'manufacturer_spec',
        publisher: 'Genesis / Sonax Reference',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGvwaxH_YSYbdRmT4yX_hZ0YE1fmwF9J17_yM8_SkiowqckQxKyXcSoMMqgbMgDEHYk2wyOCHNgnH2Q7uVczCCIeEQndqJ3IaWqwj0_gtju_aD2tc4glZrIV18d8jR44idVkbQ68T7vs4XwqtT7L6pcmJ9jT0WKda98sqU8vHthPtquBMhNnxGsHSzPaLsJ1A==',
        verifiedAt: '2026-11-30',
        excerpt: 'Phosphate-free gloss shampoo preserving existing wax and clear coat shine.',
      },
      {
        id: 'src-prod-sonaxgloss-2',
        title: 'Sonax Gloss Shampoo 1:200 Dilution Guide',
        sourceType: 'detailing_guide',
        publisher: 'Override LB',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFZtYzzVbMQ4uLTMdgaVotrpMAUC5t0tzqfgEhyfqlOKEE67xpw8yQRxaemVF1KxmXxkvLZLv3dSPQG-Kpq0c518JK2fXpLlY7hy6PYMx2YRziKVjbIeMkhfKuB2aZN690Pm14xJWveXanKG2UuX6-BKoBuN0FyIxs=',
        verifiedAt: '2026-11-30',
        excerpt: '50ml per 10L water standard dilution for gloss car surfaces.',
      },
    ],
  },

  // 5. Meguiar's Gold Class Car Wash Shampoo & Conditioner
  {
    id: 'meguiars-gold-class',
    name: "Meguiar's Gold Class Car Wash Shampoo & Conditioner",
    nameKo: '맥과이어스 골드 클래스 카샴푸',
    brand: "Meguiar's",
    category: 'car_shampoo',
    categoryLabelKo: '광택 카샴푸',
    phLevel: 'pH 밸런스드 (광택 컨디셔너 함유)',
    keyFeatures: [
      '광택 증진 컨디셔너(Gloss-enhancing conditioners) 함유로 깊은 색감 연출',
      '풍성하고 크리미한 거품으로 짙은 색상 유광 도장에서 윤기 극대화',
      '버킷 세차(128:1) 및 폼캐논(5:1) 모두 지원',
    ],
    priceRangeKrw: '18,000원 ~ 28,000원 (1.89L)',
    imageUrl: '/products/meguiars-gold-class.webp',
    paintToneFit: ['dark', 'all'],
    paintMatchReason: '광택 컨디셔너가 어비스 블랙·딥블루·버건디 같은 어두운 유광 도장의 리플렉션과 깊은 색감을 살려줍니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '어두운 색상을 포함한 유광 클리어코트 도장에 깊은 색감과 윤기를 부여',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason:
          '광택 증진 컨디셔너 성분이 무광 도장의 미세 요철을 메워 영구적인 반짝임·얼룩을 유발하므로 무광 차량에 절대 사용 금지입니다.',
      },
      {
        materialId: 'ppf',
        severity: 'caution',
        reason:
          '스텔스(무광) PPF에는 광택 변질 위험으로 절대 사용 금지이며, 유광 PPF도 잔여 컨디셔너 축적 주의가 필요합니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 유광 도장 전용 카샴푸로 가죽 시트에 사용할 수 없습니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '본세차 (광택 케어 포함)',
      sequenceOrder: 3,
      quickSteps: [
        '그늘에서 고압수로 큰 흙먼지 1차 헹굼',
        '버킷 128:1(물 3.78L당 약 30mL) 또는 폼캐논 5:1 희석',
        '상단에서 하단으로 미트질 후 컨디셔너 잔사 마르기 전 헹굼 및 드라잉',
      ],
      precautions: [
        '무광 도장 및 무광(스텔스) PPF/랩핑 차량에는 절대 사용 금지',
        '컨디셔너 성분이 마르면 얼룩이 남을 수 있으므로 그늘에서 빠르게 헹굼',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '버킷 세차 (128:1 / 1갤런당 1oz)',
          ratioText: '1:128 (물 3.78L당 30mL, 약 4뚜껑)',
          type: 'ratio',
          ratioDenominator: 128,
          defaultWaterMl: 3780,
          defaultProductMl: 30,
          note: '4갤런(15L) 기준 약 120mL 희석 시 풍부한 거품과 컨디셔닝 효과를 얻습니다.',
        },
        {
          method: '폼캐논 (5:1)',
          ratioText: '5:1 (물 5 : 샴푸 1)',
          type: 'ratio',
          ratioDenominator: 5,
          defaultWaterMl: 500,
          defaultProductMl: 100,
          note: '폼캐논 보틀에 물 500mL + 샴푸 100mL 비율로 혼합해 분사합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '투버킷 그릿가드',
          role: '유광 도장 스월 방지 세차',
          reasonForMaterial: '광택 도장의 미세 스크래치를 막아 선명한 리플렉션 유지',
        },
        {
          name: '극세사 워시미트 + 폼캐논(선택)',
          role: '크리미한 거품 도포 및 접촉 세정',
          reasonForMaterial: '광택 컨디셔너와 함께 높은 슬릭감 전달',
        },
        {
          name: '플러시 극세사 드라잉 타월',
          role: '물기 흡수 및 광택 마무리',
          reasonForMaterial: '도장면 마찰 없이 컨디셔닝 광택을 살림',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '그늘 확보 및 사전 헹굼',
          instruction: '서늘한 그늘에서 고압수로 모래와 큰 오염물을 씻어냅니다.',
        },
        {
          stepNumber: 2,
          title: '128:1 버킷 또는 5:1 폼캐논 희석',
          instruction:
            '버킷에는 물 3.78L당 30mL(1:128), 폼캐논에는 물 5 : 샴푸 1(5:1) 비율로 혼합합니다.',
        },
        {
          stepNumber: 3,
          title: '상부에서 하부 부드러운 미트질',
          instruction: '루프부터 하단 순으로 거품을 충분히 묻혀 세척합니다.',
        },
        {
          stepNumber: 4,
          title: '철저한 헹굼 및 플러시 드라잉',
          instruction:
            '컨디셔너 잔사가 마르기 전에 물로 충분히 헹구고 플러시 드라잉 타월로 물기를 제거합니다.',
        },
      ],
      estimatedMinutes: 25,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-goldclass-1',
        title: "Meguiar's Gold Class Car Wash Official Page",
        sourceType: 'manufacturer_spec',
        publisher: "Meguiar's LV",
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHT1hBrc-KyhZ3wChWE3Eh-iqQRj8T8QYbmN9S5wdq5gnYyIEH0PCKY4uoUuMZYVOWYLLdFkgN62I3fObIB5ojYrI3YCmlpvpUMaEQoUhu7iUd2iZaOgJixGzPSVEB9JbLe9xXATj33PTmqsYA5vLP5bcYJuQBu7IaptNFzx0cgwqk_IUtlSFyGdCRH8mxpP5QgvmEQefCBCzsvv94MLCZid-mPNQ1Wmg==',
        verifiedAt: '2026-11-30',
        excerpt: 'Gloss-enhancing conditioners for deep rich paint reflection; 128:1 dilution.',
      },
      {
        id: 'src-prod-goldclass-2',
        title: "Meguiar's Gold Class Foam Cannon 5:1 Dilution Reference",
        sourceType: 'detailing_guide',
        publisher: 'Detailing Gear HQ',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFJvB0OV6e_ACc_Rh0BHaxq5qquAVse-f0yjvJmyKa7WYcjazMP8s6KelPxnVCjbYjMIDlJ-laxP4qaZsOOAmJhsirrTd6Qr1c9bKy2t0ey_OW_GFsJ2namPHQgHEFOMCPDejSepPxhZq9P927Rd752gJ8=',
        verifiedAt: '2026-11-30',
        excerpt: '5:1 foam cannon mixing ratio and matte finish exclusion warning.',
      },
    ],
  },

  // 6. Bullsone New Crystal Bubble Car Shampoo
  {
    id: 'bullsone-new-crystal-bubble',
    name: 'Bullsone New Crystal Bubble Car Shampoo',
    nameKo: '불스원 뉴 크리스탈 버블 카샴푸',
    brand: 'Bullsone',
    category: 'car_shampoo',
    categoryLabelKo: '카샴푸 (본세차)',
    phLevel: 'pH 중성',
    keyFeatures: [
      '국내 쿠팡·다나와 대중 판매 최상위권 고농축 중성 데일리 카샴푸',
      '비이온·양쪽성 계면활성제 기반으로 기존 왁스·유리막 코팅층 안전',
      '부담 없는 가격과 풍성한 거품으로 입문자·세단 오너에게 높은 인기',
    ],
    priceRangeKrw: '8,000원 ~ 13,000원 (1L)',
    imageUrl: '/products/bullsone-new-crystal-bubble.jpg',
    paintToneFit: ['all', 'light', 'dark'],
    paintMatchReason: '부드러운 중성 거품으로 유광 데일리 차량의 가벼운 먼지를 부담 없이 세정하며 기존 왁스·코팅층을 보호합니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '유광 도장 차량의 데일리 손세차에 적합한 pH 중성 카샴푸',
      },
      {
        materialId: 'ppf',
        suitability: 'safe',
        note: '유광 PPF 차량의 일반 세정 시 기존 코팅층 손상 없이 사용 가능',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason:
          '유광 크리스탈 라인업 기반 카샴푸로 무광 도장 전용 논왁스·논실리콘 인증이 없으므로 무광 차량에는 전용 매트 샴푸를 사용해야 합니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 도장 전용 세차 샴푸로 실내 가죽 시트에 사용할 수 없습니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '본세차 (Contact Wash)',
      sequenceOrder: 3,
      quickSteps: [
        '고압수로 도장면 굵은 모래와 먼지 프리워시',
        '물 6L당 30mL(1:200, 뚜껑 1컵) 비율로 버킷에 거품 생성',
        '위에서 아래로 미트질 후 마르기 전 고압수 헹굼 및 드라잉',
      ],
      precautions: [
        '직사광선에서 거품이 마르면 얼룩이 생기므로 그늘에서 도장면을 식힌 후 사용',
        '무광 도장 차량은 무광 전용 논왁스 샴푸 사용 필수',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '버킷 본세차 (1:200)',
          ratioText: '1:200 (물 6L당 30mL, 약 1뚜껑)',
          type: 'ratio',
          ratioDenominator: 200,
          defaultWaterMl: 6000,
          defaultProductMl: 30,
          note: '물 10L 기준으로는 약 50mL를 희석해 사용합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '6~10L 세차 버킷',
          role: '샴푸 희석 및 거품 생성',
          reasonForMaterial: '1:200 표준 희석 계량 편리',
        },
        {
          name: '극세사 워시미트 / 부드러운 스펀지',
          role: '도장면 거품 세척',
          reasonForMaterial: '풍성한 거품을 유지하며 데일리 오염 제거',
        },
        {
          name: '고압수기 & 드라잉 타월',
          role: '헹굼 및 물기 건조',
          reasonForMaterial: '유광 도장 얼룩 없이 깔끔한 마무리',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '고압수 1차 먼지 제거',
          instruction: '고압수로 차량 전체의 흙먼지와 모래를 먼저 씻어냅니다.',
        },
        {
          stepNumber: 2,
          title: '물 6L당 30mL 희석 (1:200)',
          instruction:
            '버킷에 물 6L를 채운 후 샴푸 30mL(약 1뚜껑)를 넣고 수압으로 거품을 일으킵니다.',
        },
        {
          stepNumber: 3,
          title: '상하단 부드러운 미트질',
          instruction: '위에서 아래 순서로 힘을 빼고 부드럽게 세척합니다.',
        },
        {
          stepNumber: 4,
          title: '고압수 헹굼 및 드라잉',
          instruction:
            '거품이 마르기 전 고압수로 말끔히 헹구고 드라잉 타월로 물기를 닦아냅니다.',
        },
      ],
      estimatedMinutes: 20,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-crystalbubble-1',
        title: '불스원 뉴 크리스탈 버블 카샴푸 공식 안내',
        sourceType: 'manufacturer_spec',
        publisher: 'Bullsone',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFToAcjHy3Ve_eBVN44Fu2avbn28oTZLWuzv4ZZZAKYVTJ7SL_0-WGnqZ7eelVCRBxT2Q2RHvLjd3TzKWr2dWlvmqmtMXQ-D5NdqgLk8Zt7vbDhcjU=',
        verifiedAt: '2026-11-30',
        excerpt: '중성 카샴푸 포뮬러로 기존 왁스·코팅층을 보호하며 풍성한 거품 형성.',
      },
      {
        id: 'src-prod-crystalbubble-2',
        title: '불스원 뉴 크리스탈 버블 카샴푸 1:200 희석 가이드',
        sourceType: 'manufacturer_spec',
        publisher: 'Bullsone',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGn3ymbDo1V-Lt-HmWee9-AKnSIoop9YfG1syVef7ROguZQWjTz1wScL92QokVYrsnJVWwhRrJae4aW966Z9cks9IXKwnqMRWviwR35Jc2x4NpCSeEeaqvo1tCwCi2d_4NOF4OtToknLH_8mA==',
        verifiedAt: '2026-11-30',
        excerpt: '물 6L당 30mL(1:200) 표준 희석비 및 사용 주의사항.',
      },
    ],
  },

  // 7. Glossbro Bubble Bomb
  {
    id: 'glossbro-bubble-bomb',
    name: 'Glossbro Bubble Bomb',
    nameKo: '글로스브로 버블밤 카샴푸',
    brand: 'Glossbro',
    category: 'car_shampoo',
    categoryLabelKo: '고농축 카샴푸',
    phLevel: 'pH 7~8 (중성)',
    keyFeatures: [
      '버킷 1:2000 초고농축 희석비로 뛰어난 경제성과 고윤활 성능',
      '높은 거품 밀도로 PA 폼랜스(1:35) 및 버킷 본세차 겸용 가능',
      '기존 왁스 및 유리막 코팅층을 해치지 않는 중성 세정력',
    ],
    priceRangeKrw: '16,000원 ~ 22,000원 (500ml)',
    imageUrl: '/products/glossbro-bubble-bomb.jpg',
    paintToneFit: ['dark', 'light', 'coated'],
    paintMatchReason: '고밀도 쿠션 거품이 미트 마찰을 줄여 블랙·메탈릭 유광 도장의 미세 스월마크를 억제합니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '넓은 차체의 SUV/RV도 5mL 소량으로 풍성한 거품과 고윤활 세차 가능',
      },
      {
        materialId: 'ppf',
        suitability: 'safe',
        note: '중성 고윤활 거품으로 PPF 표면에 마찰 없이 안전하게 세정',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'caution',
        reason:
          '유광 도장 중심의 범용 고농축 카샴푸로, 순정 무광 도장은 무광 전용 인증 샴푸(Dr. Beasley’s·Meticulous Matte 등)와 교차 확인 후 사용하는 것이 안전합니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 도장 전용 카샴푸로 가죽 시트에 사용할 수 없습니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '본세차 / 폼랜스 겸용',
      sequenceOrder: 3,
      quickSteps: [
        '버킷에 물을 80% 먼저 채운 뒤 1:2000(10L당 5mL) 원액 투입 후 수압 발포',
        'PA 폼랜스 사용 시 1:35 내외로 희석 분사 가능',
        '상단에서 하단 미트질 후 고압수 완전 헹굼 및 드라잉',
      ],
      precautions: [
        '초고농축 제품이므로 과다 투입 시 헹굼 시간이 길어질 수 있음',
        '물보다 원액을 먼저 넣으면 과발포가 심하므로 물 80% 채운 뒤 원액 투입 권장',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '버킷 본세차 (초고농축 1:2000)',
          ratioText: '1:2000 (물 10L당 약 5mL)',
          type: 'ratio',
          ratioDenominator: 2000,
          defaultWaterMl: 10000,
          defaultProductMl: 5,
          note: '소량으로도 윤활력이 매우 우수합니다.',
        },
        {
          method: 'PA 폼랜스 (1:35)',
          ratioText: '1:35 (보틀 물 1L 기준 약 28~30mL)',
          type: 'ratio',
          ratioDenominator: 35,
          defaultWaterMl: 1000,
          defaultProductMl: 29,
          note: '폼랜스 보틀 기준 30~50mL 투입 후 물 보충으로 조밀한 거품 형성.',
        },
      ],
      toolCombinations: [
        {
          name: 'PA 폼랜스 (선택) + 투버킷 그릿가드',
          role: '쫀쫀한 거품 생성 및 모래 분리',
          reasonForMaterial: '대형 SUV·RV의 스월마크 방지 윤활 세정',
        },
        {
          name: '극세사 워시미트',
          role: '도장면 부드러운 세척',
          reasonForMaterial: '풍부한 버블층을 유지해 마찰 최소화',
        },
        {
          name: '대형 드라잉 타월',
          role: '넓은 차체 빠른 물기 제거',
          reasonForMaterial: '워터스팟 발생 전 1회 견인 건조',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '고압수 프리워시',
          instruction: '고압수로 차량의 큰 모래와 오염물을 1차 제거합니다.',
        },
        {
          stepNumber: 2,
          title: '물 80% 채운 뒤 1:2000 희석',
          instruction:
            '버킷에 물을 80% 먼저 채운 후 10L 기준 5mL를 넣고 수압으로 거품을 생성합니다.',
        },
        {
          stepNumber: 3,
          title: '상단에서 하단 미트질',
          instruction:
            '미트로 위에서 아래로 부드럽게 세척하며 오염이 많은 하단은 별도 면으로 닦습니다.',
        },
        {
          stepNumber: 4,
          title: '고압수 헹굼 및 드라잉',
          instruction: '거품 잔사 없이 고압수로 헹군 뒤 대형 드라잉 타월로 마무리합니다.',
        },
      ],
      estimatedMinutes: 20,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-bubblebomb-1',
        title: '글로스브로 버블밤 초고농축 카샴푸 공식 제품 안내',
        sourceType: 'manufacturer_spec',
        publisher: 'Glossbro',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFzJd7xMR02xy2Xn8u8Dw_J4-rbEkPrN5mtzkAQuU_TsC-h1l07TkHuugK5_kWnSbDH6Tkcwr9aMvxAnlH2cKihX0ZzFrqCaRLBzazomzP6hLpUiRVrkWAa270arCAkZpJDoAC0z6XH7Y5msLWN01q_JlTxsaiDLzchGLpSyHoo6ozAtRZ2xYY0_1RR9MBrHSz1tV0D2s6_jkURG_-KVr8XKSPl12kQ6k6r7Styy3RIrnhVipaARqscIUg6F2Z0tgvcXwu4ng5rKFrA9Fv8duiP9gYbbBhYI_sVfkBU8zqnVAOWlfKY5KiOxagN51vRvSPCU1T0AKs=',
        verifiedAt: '2026-11-30',
        excerpt: 'pH 7~8 중성 초고농축 1:2000 버킷 희석 및 PA 폼랜스 지원 카샴푸.',
      },
      {
        id: 'src-prod-bubblebomb-2',
        title: '글로스브로 버블밤 희석 및 거품 실사용 리뷰',
        sourceType: 'detailing_guide',
        publisher: 'Tistory',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEbK2NQwprcyL5jhS9IQGRSj30qTFK8frGQRAdRA607MyYAZrxjqpsLKTRMNrePN1xU9VK39Jh76AQvnUXLBQVO95m3EKS9Y9TU2nsggciTXCtSFF0gGw==',
        verifiedAt: '2026-11-30',
        excerpt: '버킷 1:2000 / 폼랜스 1:35 실사용 거품 밀도 및 헹굼력 평가.',
      },
    ],
  },

  // 8. Chemical Guys Meticulous Matte Auto Wash
  {
    id: 'chemical-guys-meticulous-matte',
    name: 'Chemical Guys Meticulous Matte Auto Wash',
    nameKo: '케미컬가이 메티큘러스 매트 오토 워시',
    brand: 'Chemical Guys',
    category: 'car_shampoo',
    categoryLabelKo: '무광 전용 카샴푸',
    phLevel: 'pH 중성 (논왁스·논실리콘)',
    keyFeatures: [
      '무광·새틴 도장 및 무광 랩/스텔스 PPF 전용 포뮬러',
      '왁스·광택증진제·실리콘 전혀 무첨가로 본래의 매트한 질감 보호',
      '풍부한 거품 윤활력으로 무광 표면의 스크래치 예방',
    ],
    priceRangeKrw: '22,000원 ~ 30,000원 (473ml)',
    imageUrl: '/products/chemical-guys-meticulous-matte.jpg',
    paintToneFit: ['matte'],
    paintMatchReason: '광택제·왁스·실리콘을 배제해 그래비티 골드 매트 등 순정 무광 도장과 스텔스 PPF의 무광 질감을 그대로 유지합니다.',
    compatibleMaterials: [
      {
        materialId: 'matte-paint',
        suitability: 'recommended',
        note: '논왁스·논실리콘 포뮬러로 순정 무광·새틴 도장의 난반사 질감을 완벽히 유지',
      },
      {
        materialId: 'ppf',
        suitability: 'safe',
        note: '무광(스텔스) PPF 및 일반 유광 PPF 모두 안전하게 세정',
      },
      {
        materialId: 'gloss-paint',
        suitability: 'safe',
        note: '광택 추가 없이 순수 세정용으로 유광 도장에도 안전하게 사용 가능',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 무광/도장 전용 카샴푸로 실내 가죽 시트에 사용할 수 없습니다.',
      },
      {
        materialId: 'alcantara',
        severity: 'critical',
        reason: '실내 알칸타라/스웨이드 소재에 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '무광 전용 본세차',
      sequenceOrder: 3,
      quickSteps: [
        '충분한 고압수 헹굼으로 모래·먼지 완전 제거',
        '버킷(1:500, 15~19L당 30mL) 또는 폼캐논(1:20) 희석',
        '압력 없이 부드럽게 미트질 후 헹굼 및 극세사 블로팅 건조',
      ],
      precautions: [
        '무광 도장은 스크래치를 폴리싱으로 지울 수 없으므로 절대 세게 문지르지 말 것',
        '미트와 타월은 유광용 왁스 잔사가 묻지 않은 무광 전용으로 분리 사용',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '버킷 세차 (1:500 / 4~5갤런당 1oz)',
          ratioText: '1:500 (물 15L당 30mL)',
          type: 'ratio',
          ratioDenominator: 500,
          defaultWaterMl: 15000,
          defaultProductMl: 30,
          note: '물 10L 기준으로는 20mL를 희석합니다.',
        },
        {
          method: '폼캐논 / 폼건 (1:20)',
          ratioText: '1:20 (물 900mL당 45mL / 1~2oz)',
          type: 'ratio',
          ratioDenominator: 20,
          defaultWaterMl: 900,
          defaultProductMl: 45,
          note: '부드러운 프리워시 거품층을 형성해 무광 접촉 마찰을 줄입니다.',
        },
      ],
      toolCombinations: [
        {
          name: '무광 전용 극세사 워시미트',
          role: '논왁스 전용 접촉 세정',
          reasonForMaterial: '유광용 왁스/실런트 잔사가 무광에 옮겨붙는 교차 오염 차단',
        },
        {
          name: '투버킷 그릿가드 + 폼캐논',
          role: '고윤활 스노우폼 및 모래 분리',
          reasonForMaterial: '폴리싱 불가한 무광 도장의 미세 스크래치 예방',
        },
        {
          name: '무광 전용 플러시 드라잉 타월',
          role: '문지름 없는 물기 흡수',
          reasonForMaterial: '타월을 올려놓고 흡수(블로팅)해 마찰 훼손 방지',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '그늘 확보 및 철저한 고압수 헹굼',
          instruction:
            '서늘한 그늘에서 고압수로 무광 도장의 모래·먼지를 완전히 씻어냅니다.',
        },
        {
          stepNumber: 2,
          title: '버킷(1:500) 또는 폼캐논(1:20) 희석',
          instruction:
            '버킷 물 15L당 30mL(1oz) 또는 폼캐논에 45mL를 희석해 풍성한 거품을 생성합니다.',
        },
        {
          stepNumber: 3,
          title: '무압력 상하단 미트질',
          instruction:
            '위에서 아래로 손에 힘을 완전히 빼고 가볍게 미트질합니다. 절대 원을 그리며 문지르지 마세요.',
        },
        {
          stepNumber: 4,
          title: '헹굼 및 즉시 흡수 건조',
          instruction:
            '거품 잔사 없이 헹군 뒤 워터스팟이 생기기 전에 깨끗한 극세사 타월로 물기를 흡수 건조합니다.',
        },
      ],
      estimatedMinutes: 25,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-meticulous-1',
        title: 'Chemical Guys Meticulous Matte Auto Wash Official Spec',
        sourceType: 'manufacturer_spec',
        publisher: 'Streit Imports / Chemical Guys',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEIEN6tFgtdeLYAPPvkyXRv8G1wrwldFDjtismT7uv7TfHoWMqI29hrVK2WY8sEGQfzWjqao1DO-TQqXwR2XUHL7fUPDJxT4nfoTWWbcK39i4BFzNuJdlq7M9im5y_v8ud3BdAwXy1mnmk0bbCb1a9jtN9EJLmZl2fO',
        verifiedAt: '2026-11-30',
        excerpt: 'Dedicated matte paint and satin wrap wash with zero wax, silicone, or gloss enhancers.',
      },
      {
        id: 'src-prod-meticulous-2',
        title: 'Meticulous Matte Dilution & Foam Cannon Guide',
        sourceType: 'detailing_guide',
        publisher: 'Autopia',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFbCz10LTwaAZDcnm9zZpJSXrkDDytNiaSxaHM0tadYamrsToCZLM3PlAMtEHx0gBUOldF_ReczkLsIL5duKYT6e-v9KmZ1t80p4W9U2syMEvFHKaMTrvY8xooQN_Or5gSMsUWBYJg-grVpmHPAjcRz-DzAIgJpN6rDfdCZGmFrUDU=',
        verifiedAt: '2026-11-30',
        excerpt: '1oz per 4-5 gallons bucket dilution and 1-2oz foam cannon use.',
      },
    ],
  },

  // 9. Dr. Beasley's Matte Body Wash
  {
    id: 'dr-beasleys-matte-body-wash',
    name: "Dr. Beasley's Matte Body Wash",
    nameKo: '닥터 비즐리스 매트 바디 워시',
    brand: "Dr. Beasley's",
    category: 'car_shampoo',
    categoryLabelKo: '무광 전용 카샴푸',
    phLevel: 'pH 밸런스드 중성 (논왁스·논실리콘)',
    keyFeatures: [
      '현대(아이오닉 5)·제네시스(G80/GV70) OEM 무광 케어 키트 채택 프리미엄 브랜드',
      '광택제·왁스·실리콘·필러 제로로 순정 무광 세라믹 코팅층 안전 보호',
      '온수 혼합 폼캐논 및 버킷 세차 모두 탁월한 세정력',
    ],
    priceRangeKrw: '35,000원 ~ 48,000원 (355ml)',
    imageUrl: '/products/dr-beasleys-matte-body-wash.webp',
    paintToneFit: ['matte'],
    paintMatchReason: '순정 무광·새틴 도장 및 무광 랩핑 전용 pH 균형 워시로 얼룩이나 번들거림 없이 세정합니다.',
    compatibleMaterials: [
      {
        materialId: 'matte-paint',
        suitability: 'recommended',
        note: '아이오닉 5·EV6·G80/GV70 등 순정 무광 컬러 오너를 위한 최우선 표준 샴푸',
      },
      {
        materialId: 'ppf',
        suitability: 'safe',
        note: '무광(스텔스) PPF 및 일반 PPF 표면을 광택 변화 없이 안전하게 세척',
      },
      {
        materialId: 'gloss-paint',
        suitability: 'safe',
        note: '광택 첨가물 없는 순수 중성 세정으로 유광 도장에도 안전',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 무광 도장 전용 카샴푸로 가죽 시트에 사용할 수 없습니다.',
      },
      {
        materialId: 'alcantara',
        severity: 'critical',
        reason: '실내 알칸타라/스웨이드에는 전용 클리너만 사용해야 합니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '무광 OEM 표준 본세차',
      sequenceOrder: 3,
      quickSteps: [
        '고압수로 느슨한 먼지·모래 1차 헹굼',
        '빈 버킷에 샴푸(1갤런당 2캡/30mL, 1:128) 먼저 넣고 물을 부어 거품 형성',
        '무광 전용 미트로 판넬별 가볍게 세척 후 철저히 헹굼 및 드라잉',
      ],
      precautions: [
        '무광 전용 미트/타월을 유광용과 반드시 분리 사용',
        '강한 압력으로 문지르지 말고 자연 건조(워터스팟) 방지를 위해 즉시 드라잉',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '버킷 세차 (1:128 / 1갤런당 2캡)',
          ratioText: '1:128 (물 3.78L당 30mL / 2캡)',
          type: 'ratio',
          ratioDenominator: 128,
          defaultWaterMl: 3780,
          defaultProductMl: 30,
          note: '3갤런(약 11.4L) 버킷 기준 약 90mL(3oz) 투입합니다.',
        },
        {
          method: '폼캐논 온수 혼합 (1:16)',
          ratioText: '1:16 (온수 480mL당 30mL / 1~2oz)',
          type: 'ratio',
          ratioDenominator: 16,
          defaultWaterMl: 480,
          defaultProductMl: 30,
          note: '온수와 혼합하면 더욱 조밀한 무광 안전 스노우폼이 생성됩니다.',
        },
      ],
      toolCombinations: [
        {
          name: '무광 전용 극세사 워시패드 / 미트',
          role: '무광 도장 부드러운 접촉 세정',
          reasonForMaterial: '광택제 오염 없이 무광 요철 사이 오염만 제거',
        },
        {
          name: '투버킷 그릿가드 + 폼캐논',
          role: '오염물 분리 및 온수 발포',
          reasonForMaterial: '모래 입자에 의한 무광 스크래치 예방',
        },
        {
          name: '플러시 극세사 드라잉 타월',
          role: '워터스팟 방지 신속 건조',
          reasonForMaterial: '무광 표면에 물얼룩이 마르기 전 깨끗하게 흡수',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '고압수 1차 세척',
          instruction: '고압수로 무광 도장의 먼지와 모래를 먼저 충분히 씻어냅니다.',
        },
        {
          stepNumber: 2,
          title: '버킷 정량 희석 (1:128) 또는 온수 폼캐논',
          instruction:
            '빈 버킷에 샴푸를 먼저 넣은 뒤 물 1갤런당 2캡(30mL) 비율로 물을 채워 거품을 만듭니다.',
        },
        {
          stepNumber: 3,
          title: '구역별 부드러운 세척 & 수시 헹굼',
          instruction:
            '위에서 아래로 가볍게 세척하며 린스 버킷에 미트를 수시로 헹궈 모래를 제거합니다.',
        },
        {
          stepNumber: 4,
          title: '완전 헹굼 및 타월 건조',
          instruction:
            '거품과 잔사가 남지 않도록 충분히 헹군 뒤 부드러운 극세사 타월로 닦아 건조합니다.',
        },
      ],
      estimatedMinutes: 25,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-beasleys-1',
        title: "Dr. Beasley's Matte Body Wash Official Instructions",
        sourceType: 'manufacturer_spec',
        publisher: "Dr. Beasley's",
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFu4dONXJAPK5UhfN70NtS3Edg-DJhkvm8oSxzcdbiHU0DOklzc681Cu7H23OUg6RBj5szSocKjdbXHoCdL_B0-uoOTXF9B6XaujmBAOIGBFua1L4jVZNYVPADx72wHSGUeG3H2rpqDjCbUEZRs4TCo07H1ZEUNA5y8uQCckEQZJdJu3X9IBD4yrQ9_n_-EmKAQRKCA0tFcRztk1w==',
        verifiedAt: '2026-11-30',
        excerpt: '2 capfuls (1oz) per gallon bucket dilution; warm water foam cannon guidance.',
      },
      {
        id: 'src-prod-beasleys-2',
        title: "Dr. Beasley's Matte Body Wash Care & OEM Context",
        sourceType: 'detailing_guide',
        publisher: 'CarPro US',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQF3IuAhpW4CovcowKb14hBEHNXWHMl9wSYnLFji3b30GuOEUyDgy_J7zlKVm_3V6NXvYYV2Gev6CvGUD6nkeazum9Okx9tU5IPMY9qwJ62cA1Q913FMLIb2WKSWKOudX2-mCssa0fk-KCEha2oU23qAr_Js019x',
        verifiedAt: '2026-11-30',
        excerpt: 'Zero wax/gloss formulation preserving OEM matte finishes.',
      },
    ],
  },

  // 10. Gyeon Q²M PPF Wash
  {
    id: 'gyeon-q2m-ppf-wash',
    name: 'Gyeon Q²M PPF Wash',
    nameKo: '기온쿼츠 Q²M PPF 워시',
    brand: 'Gyeon',
    category: 'car_shampoo',
    categoryLabelKo: 'PPF 전용 3-in-1 샴푸',
    phLevel: 'pH 6 (약산성 · 경미한 철분 제거)',
    keyFeatures: [
      'PPF·비닐 랩 전용 3-in-1(세정 + 경미한 철분 용해 + 매끄러운 마감) 샴푸',
      '클레이바 없이도 PPF 필름 위 금속성 철분 오염을 안전하게 제거',
      '유광 PPF와 무광(스텔스) PPF 및 기존 세라믹 코팅 모두 안전',
    ],
    priceRangeKrw: '32,000원 ~ 42,000원 (500ml)',
    imageUrl: '/products/gyeon-q2m-ppf-wash.webp',
    paintToneFit: ['light', 'matte', 'coated', 'all'],
    paintMatchReason: '유광·무광 PPF 필름과 화이트·밝은 도장의 철분 오염 및 황변 예방을 동시에 돕는 3-in-1 전용 워시입니다.',
    compatibleMaterials: [
      {
        materialId: 'ppf',
        suitability: 'recommended',
        note: '유광·무광 PPF 보호필름의 세정과 경미한 철분 오염 제거를 동시에 수행',
      },
      {
        materialId: 'gloss-paint',
        suitability: 'safe',
        note: '일반 유광 클리어코트 도장면에도 안전하게 사용 가능',
      },
      {
        materialId: 'matte-paint',
        suitability: 'safe',
        note: '일반적인 무광 도장에 안전하나 특수 애프터마켓 필름은 사전 확인 권장',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '철분 반응 성분이 포함된 외장 PPF 전용 샴푸로 실내 가죽에 사용 금지입니다.',
      },
      {
        materialId: 'alcantara',
        severity: 'critical',
        reason: '실내 알칸타라/스웨이드 소재에 절대 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: 'PPF 전용 본세차 + 경미한 디컨',
      sequenceOrder: 3,
      quickSteps: [
        '시공 후 48~72시간 경과한 PPF 차량을 그늘에서 고압수(3ft 이격) 헹굼',
        '버킷 1:500(20~30mL) 또는 폼캐논 1:5 희석',
        '부드럽게 미트질 후 약제가 마르기 전 틈새까지 철저히 헹굼 및 드라잉',
      ],
      precautions: [
        '철분 제거 기능 포함 제품이므로 그늘에서 작업하고 표면에서 절대 마르지 않게 주의',
        '고압수 노즐은 필름 경계면(엣지)에 직사하지 말고 최소 30~90cm 이격',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '버킷 본세차 (1:500)',
          ratioText: '1:500 (물 10~15L당 20~30mL)',
          type: 'ratio',
          ratioDenominator: 500,
          defaultWaterMl: 10000,
          defaultProductMl: 20,
          note: 'PPF 필름 정기 세차 및 가벼운 철분 관리용 희석비입니다.',
        },
        {
          method: '폼캐논 / 폼건 (1:5)',
          ratioText: '1:5 (물 5 : 제품 1)',
          type: 'ratio',
          ratioDenominator: 5,
          defaultWaterMl: 500,
          defaultProductMl: 100,
          note: '폼으로 분사해 철분 오염을 불려낸 뒤 헹구거나 미트질합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '광각 노즐 고압수기',
          role: '이격 세척 및 필름 엣지 보호',
          reasonForMaterial: '1~3ft(30~90cm) 거리 유지로 PPF 끝단 들뜸 방지',
        },
        {
          name: '폼캐논 또는 투버킷 그릿가드 + 부드러운 워시미트',
          role: 'PPF 무스크래치 세정',
          reasonForMaterial: '우레탄 탑코트 자가복원층 손상 방지',
        },
        {
          name: '극세사 드라잉 타월 / 에어 블로어',
          role: '틈새 물기 제거',
          reasonForMaterial: '필름 경계면 잔여 약제·물기 완전 제거',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '경화 확인 및 고압수 이격 헹굼',
          instruction:
            'PPF 시공 후 48~72시간 이상 완전 경화된 차량을 그늘에서 고압수(광각, 최소 30~90cm 이격)로 헹굽니다.',
          caution: '필름 경계면(엣지)에 고압수를 가까이 직사하면 들뜸이 생깁니다.',
        },
        {
          stepNumber: 2,
          title: '버킷(1:500) 또는 폼캐논(1:5) 희석',
          instruction:
            '버킷에는 20~30mL(1:500), 폼캐논에는 물 5 : 제품 1(1:5) 비율로 희석합니다.',
        },
        {
          stepNumber: 3,
          title: '부드러운 상하단 미트질',
          instruction: '위에서 아래로 부드럽게 미트질해 오염과 철분을 녹여냅니다.',
        },
        {
          stepNumber: 4,
          title: '즉시 완전 헹굼 및 건조',
          instruction:
            '약제가 마르기 전 필름 틈새까지 깨끗이 헹구고 드라잉 타월 또는 에어로 건조합니다.',
        },
      ],
      estimatedMinutes: 25,
      difficulty: '중급',
    },
    sources: [
      {
        id: 'src-prod-ppfwash-1',
        title: 'Gyeon Q²M PPF Wash Official Specification',
        sourceType: 'manufacturer_spec',
        publisher: 'Gyeon Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGKyVjk4e5OBF_bGtS3g3l0uYnBHP4DoacIjktAsupmK1k3laxBLrNhfF0wXYIaPeSzmea9bpOidComy9RttHEZpeTN7kw0m8Te-uXz0YdOAC4XV8YEErSg',
        verifiedAt: '2026-11-30',
        excerpt: '3-in-1 PPF shampoo dissolving light iron deposits without claying.',
      },
      {
        id: 'src-prod-ppfwash-2',
        title: 'Gyeon Q²M PPF Wash Dilution Ratios (1:500 & 1:5)',
        sourceType: 'detailing_guide',
        publisher: 'Polished Bliss',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGFkwPH_1Q6ZEwtDLUn4kMb6VhQ_ovAlOqYRSgP_IiT2RjkFyPWGLpceXGGLFf6iRG_S6aYekrsmbvfJj5KHyLtpmAw4SkmFsE4-9R4TROe6REMi-hCQfG9rOgZZn32Z1sWd2NvkYZxLb9AiAPehJnANw==',
        verifiedAt: '2026-11-30',
        excerpt: 'Bucket 20-30ml or foam lance 1:5 dilution with shade rinsing advice.',
      },
    ],
  },

  // 11. Gyeon Q²M Cure Matte
  {
    id: 'gyeon-q2m-cure-matte',
    name: 'Gyeon Q²M Cure Matte',
    nameKo: '기온쿼츠 Q²M 큐어 매트',
    brand: 'Gyeon',
    category: 'sealant_qd',
    categoryLabelKo: '무광 전용 실런트 / QD',
    phLevel: '중성 (SiO2 무광 전용)',
    keyFeatures: [
      '광택을 더하지 않고 무광 고유의 평탄한 색감을 유지하는 SiO2 실런트',
      '최대 6주 지속력의 방오·발수 보호막 형성 및 워터스팟 예방',
      '무광 도장(아이오닉 5·EV6·G80/GV70)과 스텔스 PPF 모두 최적',
    ],
    priceRangeKrw: '28,000원 ~ 36,000원 (400ml)',
    imageUrl: '/products/gyeon-q2m-cure-matte.webp',
    paintToneFit: ['matte'],
    paintMatchReason: '번들거림이나 얼룩 없이 무광 도장과 무광 PPF 표면에 순정 질감 그대로 발수·방오 보호막을 형성합니다.',
    compatibleMaterials: [
      {
        materialId: 'matte-paint',
        suitability: 'recommended',
        note: '광택 증가 없이 무광 도장에 방오·발수 보호막을 입히는 무광 전용 실런트',
      },
      {
        materialId: 'ppf',
        suitability: 'recommended',
        note: '무광/스텔스 PPF의 새틴 질감을 그대로 유지하면서 오염을 방지',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'gloss-paint',
        severity: 'caution',
        reason: '유광 도장에는 유광 전용 Gyeon Q²M Cure 사용을 권장합니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 무광 도장·PPF용 실런트로 실내 가죽에 사용할 수 없습니다.',
      },
      {
        materialId: 'glass',
        severity: 'caution',
        reason: '전면 유리에 사용 시 와이퍼 떨림이나 얼룩 원인이 될 수 있습니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '무광 세차 후 보호 코팅 (QD)',
      sequenceOrder: 5,
      quickSteps: [
        '무광 세차 및 물기 완전 건조 후 용기 충분히 흔들기',
        '타월 또는 판넬에 소량만 분사해 한 판넬씩 얇게 펴 바르기',
        '즉시 새 마른 극세사 타월로 잔여물 없이 부드럽게 버핑',
      ],
      precautions: [
        '과다 분사 시 무광 표면에 얼룩이 생길 수 있으므로 소량씩 작업',
        '얼룩 발생 시 즉시 재버핑하거나 세정 후 소량 재도포',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '원액 도포 (RTU)',
          ratioText: '원액 사용 (희석 불필요)',
          type: 'rtu',
          defaultWaterMl: 500,
          defaultProductMl: 500,
          note: '별도 희석 없이 타월에 극소량 분사해 얇게 도포합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '단모/중모 극세사 버핑 타월 2장',
          role: '1차 도포용 + 2차 마무리 버핑용',
          reasonForMaterial: '무광 표면에 잔사 없이 균일하고 얇은 피막 형성',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '무광 도장 건조 및 제품 흔들기',
          instruction:
            '무광 차량 세차 후 물기를 완전히 제거하고 서늘한 그늘에서 병을 잘 흔듭니다.',
        },
        {
          stepNumber: 2,
          title: '타월에 소량 분사 및 얇은 도포',
          instruction:
            '깨끗한 극세사 타월에 제품을 소량만 분사한 뒤 한 판넬씩 고르게 펴 바릅니다.',
          caution: '한 번에 너무 많이 뿌리면 무광 얼룩이 생깁니다.',
        },
        {
          stepNumber: 3,
          title: '즉시 마른 타월 버핑 마무리',
          instruction:
            '별도의 깨끗하고 마른 극세사 타월로 잔여물이 남지 않도록 부드럽게 닦아 마무리합니다.',
        },
      ],
      estimatedMinutes: 15,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-curematte-1',
        title: 'Gyeon Q²M Cure Matte Official Specification',
        sourceType: 'manufacturer_spec',
        publisher: 'Gyeon Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEJmN9z6vjgj-uUZA0VJkIGOdcXasRyXptiC7OjFq7YCfWToe1_sX7VdVjYZQTX6HMYaNy51RejgNGbUktwIC0a4YHbzSfPEbexCPlrwK2gTlwOXq6oiC0z2UhYff7FACefNAus',
        verifiedAt: '2026-11-30',
        excerpt: 'SiO2 matte sealant preserving flat factory finish for up to 6 weeks.',
      },
      {
        id: 'src-prod-curematte-2',
        title: 'Gyeon Q²M Cure Matte Application Instructions',
        sourceType: 'manufacturer_spec',
        publisher: 'Gyeon BE',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEtQUVpNt9bwzVwRCmaL0ZKAPmOuo3X8U3wzO5JtgC1oPOOFDVjoeqkWI2DuXb_I_QOLRQQ4Gywir0yu8Qdlj-z3aUBGZf13gUyN4tPueGcvOG2R_VkbC-WyPxU3SlUhATEV4Nwqsk7a-ZZ',
        verifiedAt: '2026-11-30',
        excerpt: 'Apply sparingly onto microfiber towel and buff immediately without adding gloss.',
      },
    ],
  },

  // 12. XPEL Ceramic Boost
  {
    id: 'xpel-ceramic-boost',
    name: 'XPEL Ceramic Boost',
    nameKo: '엑스펠 세라믹 부스트',
    brand: 'XPEL',
    category: 'sealant_qd',
    categoryLabelKo: '유광 PPF·도장 실런트',
    phLevel: '중성 (SiO2 세라믹)',
    keyFeatures: [
      '유광 PPF(XPEL Ultimate Plus 등) 및 유광 도장 전용 세라믹 스프레이 실런트',
      '발수력·슬릭감·광택 증진 및 PPF 표면 오염 방지(3~6개월 주기)',
      '간편한 스프레이 후 십자 교차 도포 및 즉시 버핑 방식',
    ],
    priceRangeKrw: '38,000원 ~ 52,000원 (473ml)',
    imageUrl: '/products/xpel-ceramic-boost.webp',
    paintToneFit: ['coated', 'light', 'dark'],
    paintMatchReason: '유광 PPF 탑코트와 세라믹 코팅 도장의 발수력·슬릭감을 보강해 오염 고착과 황변을 지연시킵니다.',
    compatibleMaterials: [
      {
        materialId: 'ppf',
        suitability: 'recommended',
        note: '유광 PPF 필름의 자가복원 탑코트를 보호하고 발수·방오력을 유지',
      },
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '유광 도장면에도 높은 슬릭감과 세라믹 보호층 제공',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason:
          '광택 및 슬릭감 부여 성분으로 인해 순정 무광 도장 및 스텔스 PPF의 새틴 톤이 반유광처럼 얼룩져 변질될 수 있습니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 PPF·유광 도장 전용 세라믹 실런트로 가죽에 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '유광 PPF/도장 세차 후 보호 코팅',
      sequenceOrder: 5,
      quickSteps: [
        '세차·건조 후 서늘한 그늘에서 표면 온도 냉각 확인',
        '타월 또는 판넬에 원액 소량 분사 후 가로·세로 십자 교차 도포',
        '마르기 전에 별도의 마른 극세사 타월로 즉시 버핑 완료',
      ],
      precautions: [
        '무광 도장 및 스텔스(무광) PPF에는 광택 변질 위험으로 절대 사용 금지',
        '직사광선·고온 도장면 분사 금지',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '원액 도포 (RTU)',
          ratioText: '원액 사용 (희석 불필요)',
          type: 'rtu',
          defaultWaterMl: 500,
          defaultProductMl: 500,
          note: '구역별 소량 분사 후 십자 교차 패턴으로 얇게 펴 바릅니다.',
        },
      ],
      toolCombinations: [
        {
          name: '극세사 도포 타월 + 마른 버핑 타월',
          role: '도포 및 잔사 없는 버핑 분리',
          reasonForMaterial: 'PPF 탑코트에 잔여 얼룩 없이 균일한 세라믹 피막 형성',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '세정·건조 및 냉각 확인',
          instruction: '세차 후 물기를 완전히 건조시키고 그늘에서 도장/PPF 온도를 낮춥니다.',
        },
        {
          stepNumber: 2,
          title: '구역별 소량 분사 및 십자 교차 도포',
          instruction:
            '도포용 타월 또는 판넬에 소량 분사해 가로·세로 십자 교차(cross-hatch) 패턴으로 고르게 펴 바릅니다.',
        },
        {
          stepNumber: 3,
          title: '즉시 마른 타월 버핑',
          instruction:
            '제품이 마르기 전에 별도의 마른 극세사 타월로 투명해질 때까지 즉시 버핑해 마무리합니다.',
        },
      ],
      estimatedMinutes: 15,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-xpelboost-1',
        title: 'XPEL Ceramic Boost Official Product Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'XPEL Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQH1udvb0pphIR4Nku9b5XJ37ztkbgdLV0_D6jIm-827tegAAZ9bLFjSTOH4lv_gxjCyjWuR98kTlbwArD4Zk__ZMjIuRSZynX1HOTgFmPil7XoENGUbZmsyeWSR74VGCdHdIk00hObcn2koX48ayW8oQhofk_GW',
        verifiedAt: '2026-11-30',
        excerpt: 'SiO2 boost for gloss PPF and clear coat surfaces; cross-hatch application.',
      },
      {
        id: 'src-prod-xpelboost-2',
        title: 'XPEL Ceramic Boost & Stealth PPF Caution Reference',
        sourceType: 'detailing_guide',
        publisher: 'Kickin Customs',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEzG3ukIpZQms2d4CRkcoYDHnsLiZLCzWfelDE3BAeAyAOvasWWXNnsqP2Dooe8e080KKMSKdZmrlmv24uS9lh7416AnS4x7WCdfaoOH8RbxEOqmivM30aeF8vs1aVfxpG8uQTOs8cXp03Sy7yai5vaP2ts8fT-',
        verifiedAt: '2026-11-30',
        excerpt: 'Warning on sheen change when applied to matte/stealth films.',
      },
    ],
  },

  // 13. Koch-Chemie Gentle Snow Foam (Gsf)
  {
    id: 'koch-chemie-gsf',
    name: 'Koch-Chemie Gentle Snow Foam (Gsf)',
    nameKo: '코흐케미 젠틀 스노우폼 (Gsf)',
    brand: 'Koch-Chemie',
    category: 'prewash',
    categoryLabelKo: '프리워시 스노우폼',
    phLevel: 'pH 7.5 (완전 중성)',
    keyFeatures: [
      'pH 7.5 완전 중성으로 왁스·실런트·세라믹 코팅 및 무광 도장에 안전',
      '폼랜스(1:50) 프리워시와 버킷(1:200) 본세차 모두 겸용 가능',
      '심한 오염 시 Green Star를 소량 혼합해 알칼리 액티브폼 확장 가능',
    ],
    priceRangeKrw: '24,000원 ~ 32,000원 (1L)',
    imageUrl: '/products/koch-chemie-gsf.webp',
    paintToneFit: ['all', 'dark', 'light', 'matte', 'coated'],
    paintMatchReason: 'pH 중성 스노우폼으로 유광·무광·코팅 전 도장의 굵은 먼지를 비접촉 불림 세정해 스월 발생을 줄입니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '기존 코팅층을 유지하며 모래·먼지를 불려내는 중성 스노우폼',
      },
      {
        materialId: 'matte-paint',
        suitability: 'safe',
        note: 'pH 7.5 완전 중성·논왁스 포뮬러로 무광 도장 프리워시에 안전',
      },
      {
        materialId: 'ppf',
        suitability: 'safe',
        note: '유광·무광 PPF 필름 보호층에 자극 없이 오염물 불림 가능',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 스노우폼 프리워시로 실내 가죽에 사용할 수 없습니다.',
      },
      {
        materialId: 'alcantara',
        severity: 'critical',
        reason: '실내 알칸타라/스웨이드 소재에 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '프리워시 (Pre-Wash 스노우폼)',
      sequenceOrder: 2,
      quickSteps: [
        '폼랜스 1:50(물 1L당 20mL) 희석 후 건조 차량 하부→상부 도포',
        '오염물이 불어 흘러내리도록 3~5분 대기(절대 건조 금지)',
        '고압수로 깨끗이 헹궈낸 뒤 본세차 진행(버킷 1:200 겸용 가능)',
      ],
      precautions: [
        '도장면 위에서 거품이 마르기 전에 반드시 고압수로 헹굼',
        '알칼리 부스트(Green Star 10~30mL 혼합) 시에는 무광·코팅층 방치 건조 엄금',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '폼랜스 / 압축분무기 스노우폼 (1:50)',
          ratioText: '1:50 (물 1L당 20~50mL)',
          type: 'ratio',
          ratioDenominator: 50,
          defaultWaterMl: 1000,
          defaultProductMl: 20,
          note: '거품 두께 취향에 따라 1L당 20~50mL 범위로 조절하세요.',
        },
        {
          method: '버킷 손세차 겸용 (1:200)',
          ratioText: '1:200 (물 10L당 50mL)',
          type: 'ratio',
          ratioDenominator: 200,
          defaultWaterMl: 10000,
          defaultProductMl: 50,
          note: '본세차 카샴푸로도 사용 가능한 중성 포뮬러입니다.',
        },
      ],
      toolCombinations: [
        {
          name: 'PA 폼랜스 또는 압축 폼분무기',
          role: '차량 전체 조밀한 스노우폼 도포',
          reasonForMaterial: '비접촉 상태에서 모래·벌레 오염을 먼저 불려 스월 예방',
        },
        {
          name: '고압수기',
          role: '불린 오염물 및 폼 비접촉 제거',
          reasonForMaterial: '미트질 전 모래 입자 80% 이상 선제거',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '폼랜스 1:50 희석',
          instruction:
            '폼랜스 보틀에 물 1L 기준 Gsf 20mL(진한 거품 원할 시 최대 50mL)를 넣고 찬물로 섞습니다.',
        },
        {
          stepNumber: 2,
          title: '하부에서 상부로 촘촘히 폼 도포',
          instruction:
            '차량이 식은 건조 상태에서 하부부터 상부 순으로 거품을 빈틈없이 분사합니다.',
        },
        {
          stepNumber: 3,
          title: '3~5분 오염물 불림 대기',
          instruction:
            '거품이 오염을 머금고 흘러내리도록 3~5분간 기다립니다.',
          caution: '직사광선에서 거품이 절대 마르지 않도록 주의하세요.',
        },
        {
          stepNumber: 4,
          title: '고압수 완전 헹굼',
          instruction:
            '고압수로 잔여 거품 없이 철저히 헹군 뒤 필요 시 버킷(1:200)으로 본세차를 진행합니다.',
        },
      ],
      estimatedMinutes: 15,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-gsf-1',
        title: 'Koch-Chemie Gentle Snow Foam (Gsf) Official TDS',
        sourceType: 'manufacturer_spec',
        publisher: 'Koch-Chemie',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEAQMsamntLHeAYfinoaBWuZp7l1thSS82eDUHDCfDHNXmOIGBqxk9dEorxSfEK0lBZPeZSSyDh6awmQ73PIrQeso9jmlkABKjK02vn6FCwq0UyNPxOUAcVZ239xKxiZOGCkfXiPIKgAsNYlp3vnqF0ms0UTUzmOw==',
        verifiedAt: '2026-11-30',
        excerpt: 'pH 7.5 neutral snow foam; 20ml/L foam lance and 50ml/10L bucket wash.',
      },
      {
        id: 'src-prod-gsf-2',
        title: 'Koch-Chemie Gsf Usage & Active Foam Guide',
        sourceType: 'detailing_guide',
        publisher: 'CA Detailing UK',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFJcWXi1JiQNZN-NU907SLZBluZ-GIJl6bBtjGNPX8Q1ZbrIaYsakRekm1tIxf_GKITF-a5VrI3rxIlQ_VRhYja8AM4J8zjZxudogzB4eEr_YTUb4XZz8eF2yv5YCe_BIjwuwAF5wZ7EJDMG73iHL6qtqMxbtANiWLoaEbgItWEUGMgHADJuJp-e1LRfvoN74xa6Rk=',
        verifiedAt: '2026-11-30',
        excerpt: 'Safe for waxed, coated, and matte surfaces at neutral dilution.',
      },
    ],
  },

  // 14. Bilt Hamber Touch-Less
  {
    id: 'bilt-hamber-touch-less',
    name: 'Bilt Hamber Touch-Less',
    nameKo: '빌트햄버 터치리스 프리워시',
    brand: 'Bilt Hamber',
    category: 'prewash',
    categoryLabelKo: '알칼리 프리워시 스노우폼',
    phLevel: 'pH ~10.5 (원액 기준 약알칼리)',
    keyFeatures: [
      '인산염·용제·NTA·가성소다 무첨가이면서 최상급 비접촉 로드필름·벌레 세정력',
      '장비 토출량 기반 PIR(Panel Impact Ratio 0.5%~2%) 보정 희석 방식',
      'SUV·RV·겨울철 염화칼슘 및 하부 흙탕물 프리워시에 탁월',
    ],
    priceRangeKrw: '29,000원 ~ 38,000원 (1L)',
    imageUrl: '/products/bilt-hamber-touch-less.webp',
    paintToneFit: ['light', 'dark', 'coated'],
    paintMatchReason: '강력한 생분해 프리워시로 야외 주행 후 진흙·도로 유막·벌레 사체를 미트 접촉 전에 불려냅니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '유광 도장의 로드필름과 벌레 사체를 비접촉으로 강력하게 불려 제거',
      },
      {
        materialId: 'ppf',
        suitability: 'safe',
        note: '0.5% PIR 유지 관리 농도 범위에서 1~5분 내 헹굼 시 유광 PPF에 안전',
      },
      {
        materialId: 'wheels-tires',
        suitability: 'safe',
        note: '하부 휠·타이어의 진흙과 기름때 1차 불림에 우수',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'caution',
        reason:
          '원액 약알칼리(pH ~10.5) 성분이 무광 도장에 마르면 얼룩 위험이 있어 0.5% PIR 이하·즉시 헹굼이 아니면 무광은 중성 Gsf 권장입니다.',
      },
      {
        materialId: 'trim-plastic',
        severity: 'caution',
        reason:
          '무광 플라스틱 트림 위에서 마르면 백화/얼룩이 남을 수 있으므로 반드시 1~5분 내 고압수로 완전 헹굼해야 합니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 알칼리 프리워시로 실내 가죽에 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '고성능 프리워시 (PIR 보정 스노우폼)',
      sequenceOrder: 2,
      quickSteps: [
        '폼랜스 총 토출량 측정 후 0.5%~2% PIR(패널 분사 비율)로 원액 계량',
        '건조 상태 차량에 도포 후 1~5분간 오염 불림(절대 건조 금지)',
        '고압수로 트림·틈새까지 철저히 헹군 뒤 본세차 진행',
      ],
      precautions: [
        '단순 고정 비율(1:10 등)이 아니라 장비 토출량 대비 PIR(0.5~2%) 보정 필수',
        '약알칼리 제품이므로 도장면·트림에 마르기 전 1~5분 내 완전 헹굼',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '폼랜스 PIR 보정 (0.5% ~ 2% PIR)',
          ratioText: '0.5% ~ 2% PIR (정기 0.5% / 심오염 최대 2%)',
          type: 'pir_percent',
          pirMinPercent: 0.5,
          pirMaxPercent: 2,
          defaultWaterMl: 1000,
          defaultProductMl: 20,
          note: '폼랜스 1통이 물 10,000mL를 토출할 때 0.5% PIR=50mL, 2% PIR=200mL 원액을 넣고 찬물로 보충합니다.',
        },
      ],
      toolCombinations: [
        {
          name: 'PA 폼랜스 + 계량컵/테스트 버킷',
          role: '장비 1회 총 토출량 캘리브레이션 및 분사',
          reasonForMaterial: '정확한 PIR(0.5~2%) 농도 제어로 코팅 손상 없이 최대 세정력 발휘',
        },
        {
          name: '고압수기',
          role: '1~5분 불림 후 비접촉 헹굼',
          reasonForMaterial: '알칼리 잔사 남기지 않고 로드필름 일괄 제거',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '1회 폼랜스 토출량 캘리브레이션',
          instruction:
            '폼랜스 병에 맹물 1L를 채우고 다이얼 최대로 빈 버킷에 1통이 빌 때까지 분사해 총 토출량(예: 10,000mL)을 측정합니다.',
        },
        {
          stepNumber: 2,
          title: 'PIR 비율 원액 계량 및 혼합',
          instruction:
            '총 토출량 × 0.005(0.5% PIR) 또는 × 0.02(2% PIR)만큼 원액을 계량해 폼랜스 병에 넣고 찬물로 채웁니다.',
          tip: '유리막 코팅 유지 및 일상 세차는 0.5~1% PIR로도 충분합니다.',
        },
        {
          stepNumber: 3,
          title: '차량 도포 및 1~5분 대기',
          instruction: '서늘한 그늘의 건조 차량에 고르게 분사하고 1~5분간 불립니다.',
          caution: '표면에서 절대 마르지 않도록 5분을 넘기지 마세요.',
        },
        {
          stepNumber: 4,
          title: '고압수 완전 헹굼',
          instruction:
            '하부 클래딩·틈새·도장면 전체를 고압수로 철저히 헹궈 잔여 약제를 제거합니다.',
        },
      ],
      estimatedMinutes: 15,
      difficulty: '중급',
    },
    sources: [
      {
        id: 'src-prod-touchless-1',
        title: 'Bilt Hamber Touch-Less Official PIR Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'Bilt Hamber',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEUw21xGgAA7mTn3lWftMFcal_Iny8__bQ7-EWSUqJiVfnRnMS73d32IU7BzV89neM1uJmABDj-3BReBvruiVefQR8w9qTYkI0Mk6zoTWLcGSuXSRx3HsDJWisctqALAog=',
        verifiedAt: '2026-11-30',
        excerpt: '0.5% to 2% Panel Impact Ratio (PIR) pre-wash specification without caustic soda.',
      },
      {
        id: 'src-prod-touchless-2',
        title: 'Bilt Hamber Touch-Less Calibration Walkthrough',
        sourceType: 'detailing_guide',
        publisher: 'WashMe IE',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQENfTtTpZgmNT69bX34trba54LOg48sdCeqM5OOxZ2I2xnMKWov4i4Ye-svzx9oOrdoHLs6PE72MvgW03BGCD4f-1By8s9Hfk3dKd9BE6EEAdyZLjRchQMbPTiezs6EzL6ElPwYI4pBmYc=',
        verifiedAt: '2026-11-30',
        excerpt: 'Measuring total lance output to calculate 0.5%-2% PIR dilution and 1-5 min dwell.',
      },
    ],
  },

  // 15. Fireball Snow Foam
  {
    id: 'fireball-snow-foam',
    name: 'Fireball Snow Foam',
    nameKo: '파이어볼 액티브 스노우폼',
    brand: 'Fireball',
    category: 'prewash',
    categoryLabelKo: '고발포 프리워시 스노우폼',
    phLevel: 'pH 중성~약산성 (도장 안전)',
    keyFeatures: [
      '조밀하고 쫀득한 거품이 차체에 오래 머무는 국산 대표 스노우폼',
      '달콤한 향과 우수한 오염물 불림 성능',
      '폼랜스(1:8~1:20) 및 일반 카샴푸 겸용 활용 가능',
    ],
    priceRangeKrw: '18,000원 ~ 25,000원 (500ml)',
    imageUrl: '/products/fireball-snow-foam.png',
    paintToneFit: ['all', 'dark', 'light', 'coated'],
    paintMatchReason: '쫀쫀한 중성 스노우폼이 도장면에 오래 머물러 블랙·유광 도장의 본세차 전 모래 입자를 안전하게 분리합니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '유광 도장 본세차 전 먼지·모래를 쫀쫀한 거품으로 안전하게 불림',
      },
      {
        materialId: 'ppf',
        suitability: 'safe',
        note: 'PPF 보호필름 위 오염 불림용 프리워시로 안전 사용 가능',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'caution',
        reason:
          '무광 도장 전용 검증 제품이 아니므로 무광 차량은 pH 7.5 중성 Koch-Chemie Gsf 등 검증된 폼을 우선 권장합니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 프리워시 스노우폼으로 실내 가죽에 사용할 수 없습니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '프리워시 (Pre-Wash 스노우폼)',
      sequenceOrder: 2,
      quickSteps: [
        '폼랜스 보틀에 1:20(진한 거품 1:10) 비율로 희석',
        '하부→상부 도포 후 수 분간 오염물 불리기',
        '거품이 마르기 전 고압수로 철저히 헹굼',
      ],
      precautions: [
        '쫀쫀한 거품 유지를 위해 1:8~1:10 희석 시에도 도장면 건조 절대 금지',
        '햇볕 아래 고온 패널 분사 피할 것',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '폼랜스 표준 (1:20)',
          ratioText: '1:20 (물 1L당 50mL)',
          type: 'ratio',
          ratioDenominator: 20,
          defaultWaterMl: 1000,
          defaultProductMl: 50,
          note: '일상 프리워시 표준 희석비입니다.',
        },
        {
          method: '진한 쫀득 거품 모드 (1:10)',
          ratioText: '1:10 (물 1L당 100mL)',
          type: 'ratio',
          ratioDenominator: 10,
          defaultWaterMl: 1000,
          defaultProductMl: 100,
          note: '거품 체류 시간을 늘리고 싶을 때 1:8~1:10 비율로 사용합니다.',
        },
      ],
      toolCombinations: [
        {
          name: 'PA 폼랜스 또는 압축분무기',
          role: '고발포 스노우폼 분사',
          reasonForMaterial: '조밀한 거품으로 표면 오염을 씻어내어 스크래치 방지',
        },
        {
          name: '고압수기',
          role: '폼 및 불린 이물질 세척',
          reasonForMaterial: '접촉 세차 전 물리적 오염 제거',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '폼랜스 희석 (1:10 ~ 1:20)',
          instruction:
            '폼랜스 보틀에 표준 1:20(진한 거품 1:10) 비율로 제품과 물을 혼합합니다.',
        },
        {
          stepNumber: 2,
          title: '하부에서 상부로 폼 분사',
          instruction:
            '차가 식은 상태에서 하부부터 상부 순으로 고르게 거품을 덮습니다.',
        },
        {
          stepNumber: 3,
          title: '불림 대기 및 고압수 완전 헹굼',
          instruction:
            '3~5분간 오염을 불린 뒤 거품이 마르기 전에 고압수로 깨끗이 헹궈냅니다.',
        },
      ],
      estimatedMinutes: 15,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-fireball-1',
        title: 'Fireball Active Snow Foam Official Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'Fireball Shop',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEpLhAjpC6WLt2EHwO3a2QdkmdwtCKB9F5fAPkvDzCzkpaF9iI1Nwgac7TnT9A6LHat64RCmDRms9dFfpRZjUjIHxfhPIONHXl2ajMQpJVROBuaIIoYSV9XF0DlBEinjClNpgbdfGjrJkS7eI-TRr5WA8boZ9H1jgAxk_E1Qflp-Ioz7jle3lRUBElXfHW50NMxgQ==',
        verifiedAt: '2026-11-30',
        excerpt: 'High-foaming snow foam pre-wash at 1:8 to 1:20 lance dilution.',
      },
      {
        id: 'src-prod-fireball-2',
        title: '파이어볼 액티브 스노우폼 발포력 및 희석비 리뷰',
        sourceType: 'detailing_guide',
        publisher: 'Tistory',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEgCGw4Wn2HtPzoLXbl5qc0co2fSyUZzldjQX-SDE7p4BJMuZ9qENp_rH9-kxEZnaFaqh_Th37CjQWazqq3MsIt-xShXnhbZ5__crWDtc4ktIyYYoA5U-I=',
        verifiedAt: '2026-11-30',
        excerpt: '1:10~1:20 폼랜스 세팅 및 프리워시 활용 후기.',
      },
    ],
  },

  // 16. Optimum No Rinse Wash & Shine (ONR)
  {
    id: 'optimum-no-rinse',
    name: 'Optimum No Rinse Wash & Shine (ONR)',
    nameKo: '옵티멈 노 린스 (ONR)',
    brand: 'Optimum',
    category: 'rinseless',
    categoryLabelKo: '린스리스 / 멀티 워시',
    phLevel: 'pH 7.0 (폴리머 캡슐화 중성)',
    keyFeatures: [
      '물 헹굼이 필요 없는 린스리스 워시로 아파트 지하주차장·테슬라 오너 압도적 1위',
      '오염 입자를 폴리머로 감싸(encapsulate) 스월마크 없이 안전하게 닦아냄',
      '희석비에 따라 린스리스(1:256), 퀵디테일러/워터리스(1:16), 클레이루브(1:64) 3가지 활용',
    ],
    priceRangeKrw: '25,000원 ~ 35,000원 (946ml)',
    imageUrl: '/products/optimum-no-rinse.webp',
    paintToneFit: ['all', 'dark', 'light', 'coated'],
    paintMatchReason: '폴리머 캡슐화 기술로 고압수 없이도 유광·코팅 도장과 유리를 스크래치 위험 낮게 린스리스 세정합니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '수돗물 헹굼 없이도 폴리머 캡슐화로 유광 도장을 안전하게 세정 및 광택 부여',
      },
      {
        materialId: 'ppf',
        suitability: 'safe',
        note: '고압수 사용이 어려운 실내 주차장에서 유광 PPF 표면 안전 세정',
      },
      {
        materialId: 'glass',
        suitability: 'safe',
        note: '세정 시 유리 표면에 얼룩 없이 깨끗한 투명도와 발수감 유지',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason:
          '제품명 "Wash & Shine"에 광택 증진 폴리머가 포함되어 있어 무광 도장 전체 세차 시 광택 변화 위험이 있으므로 무광은 전용 매트 샴푸/Cure Matte를 사용해야 합니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 도장·유리용 린스리스 폴리머 워시로 가죽 시트에 사용할 수 없습니다.',
      },
      {
        materialId: 'alcantara',
        severity: 'critical',
        reason: '실내 알칸타라/스웨이드 소재에 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '린스리스 본세차 (물 헹굼 불필요)',
      sequenceOrder: 3,
      quickSteps: [
        '버킷에 1:256(물 7.6L당 30mL) 희석, 분무기에 1:16 프리스프레이 준비',
        '프리스프레이 분사 후 적신 스펀지/타월로 위에서 아래로 압력 없이 1회 닦기',
        '물 헹굼 없이 즉시 마른 드라잉 타월로 판넬별 건조',
      ],
      precautions: [
        '진흙이나 모래가 심하게 낀 차량은 고압수 사전 세척 없이 ONR 단독 사용 금지',
        '분무기 희석 시 물얼룩 방지를 위해 증류수/정제수 사용 권장',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '린스리스 워시 (표준 1:256)',
          ratioText: '1:256 (물 2갤런/7.68L당 30mL)',
          type: 'ratio',
          ratioDenominator: 256,
          defaultWaterMl: 7680,
          defaultProductMl: 30,
          note: '4갤런 버킷 기준으로는 60mL(2oz)를 희석합니다.',
        },
        {
          method: '퀵디테일러 / 워터리스 / 드라잉 에이드 (1:16)',
          ratioText: '1:16 (물 480mL당 30mL)',
          type: 'ratio',
          ratioDenominator: 16,
          defaultWaterMl: 480,
          defaultProductMl: 30,
          note: '판넬 프리스프레이 또는 새똥 등 즉각 스팟 클리닝 용도입니다.',
        },
        {
          method: '클레이 루브 (윤활제 1:64)',
          ratioText: '1:64 (물 1.92L당 30mL)',
          type: 'ratio',
          ratioDenominator: 64,
          defaultWaterMl: 1920,
          defaultProductMl: 30,
          note: '철분·타르 제거 후 클레이 작업 시 윤활제로 사용합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '그릿가드 버킷 + 빅 레드 스펀지 (또는 극세사 타월 6~8장)',
          role: '오염물 캡슐화 및 1면 1판넬 세척',
          reasonForMaterial: '타월 면을 자주 교체해 얇은 테슬라 도장 스월마크 방지',
        },
        {
          name: '정제수 분무기 (1:16 프리스프레이)',
          role: '오염 사전 연화',
          reasonForMaterial: '건조 먼지를 먼저 불려 접촉 마찰 최소화',
        },
        {
          name: '트위스트 드라잉 타월',
          role: '판넬별 즉시 건조',
          reasonForMaterial: '물 헹굼 과정 없이 곧바로 광택 마감',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '버킷(1:256) & 프리스프레이(1:16) 준비',
          instruction:
            '버킷에 1:256으로 희석하고 분무기에 정제수와 1:16으로 희석한 프리스프레이를 준비합니다.',
        },
        {
          stepNumber: 2,
          title: '판넬 프리스프레이 분사',
          instruction:
            '세차할 한 판넬에 1:16 희석액을 가볍게 분사해 먼지를 불립니다.',
        },
        {
          stepNumber: 3,
          title: '무압력 접촉 닦기',
          instruction:
            '1:256 용액을 충분히 머금은 스펀지나 극세사 타월(면 교체)로 위에서 아래로 압력 없이 1회씩 닦아냅니다.',
        },
        {
          stepNumber: 4,
          title: '헹굼 없이 즉시 드라잉',
          instruction:
            '물 헹굼 없이 바로 마른 드라잉 타월로 판넬별 물기를 닦아내며 마무리합니다.',
          tip: '드라잉 직전 1:16을 한 번 가볍게 뿌리면 슬릭감이 더욱 올라갑니다.',
        },
      ],
      estimatedMinutes: 20,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-onr-1',
        title: 'Optimum No Rinse Wash & Shine Official Dilution Ratios',
        sourceType: 'manufacturer_spec',
        publisher: 'Opti-Coat / Optimum',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFvxrXeotrHvZ2X08u9bmC9QskjdYaYiJj4aSUmuinj_RmrS7IKmShGl9nUvEsnrAqA-J0qCeNqz7XB2iqLRpyLHYNeibe2N_T8wsvI53kmNM-yPbXDHiy7deDmWdwBivyIW0DQ84ymxYmUDc7xd8_QtY6Bsr7T',
        verifiedAt: '2026-11-30',
        excerpt: '1:256 rinseless wash, 1:16 quick detailer, and 1:64 clay lube official ratios.',
      },
      {
        id: 'src-prod-onr-2',
        title: 'ONR Polymer Encapsulation & Garage Wash Guide',
        sourceType: 'detailing_guide',
        publisher: 'Detailed Image',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEezzuDsK6IUEfZEEJWNXd4qSGdP9ow5WWFeRcCvEr-222pKat-lI49nXGLAGgsGpXs9N8cnsKk0sVmpk-w7htEDpqWxzu6_-yaDqbgTPZ_roeo1XF-hvwvL-2pIE9kXB36sDkVEgWjeQJ-QRA4ZHzgdtvnIGuB5ZJowuLHim3mQlv2jcbxhj5ns8zjT6bdTA==',
        verifiedAt: '2026-11-30',
        excerpt: 'Safe rinseless wash technique and shine-enhancing polymer behavior.',
      },
    ],
  },

  // 17. CarPro IronX
  {
    id: 'carpro-ironx',
    name: 'CarPro IronX',
    nameKo: '카프로 아이언X 철분제거제',
    brand: 'CarPro',
    category: 'decontamination',
    categoryLabelKo: '철분제거제 (디컨)',
    phLevel: 'pH 7.0 (pH 중성 철분 반응)',
    keyFeatures: [
      'pH 7.0 중성 포뮬러로 도장·휠에 박힌 철분 낙진과 보라색 반응 용해',
      '브레이크 분진 고착이 심한 독일차 휠 및 화이트 차량 도장 낙진 필수 디컨 케미컬',
      'PPF 위 박힌 경미한 철분도 안전하게 분해 가능(단, 건조 엄금)',
    ],
    priceRangeKrw: '25,000원 ~ 34,000원 (500ml)',
    imageUrl: '/products/carpro-ironx.png',
    paintToneFit: ['light', 'all', 'coated'],
    paintMatchReason: '화이트·실버 밝은 도장에서 특히 눈에 띄는 브레이크 철분(녹 점)을 중성 보라색 반응으로 안전하게 녹여냅니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '아틀라스 화이트 등 유광 도장에 박힌 철분 낙진 점을 보라색 반응으로 제거',
      },
      {
        materialId: 'wheels-tires',
        suitability: 'recommended',
        note: '알로이·도장 휠에 고착된 브레이크 철분 분진을 효과적으로 용해',
      },
      {
        materialId: 'ppf',
        suitability: 'safe',
        note: '그늘·냉각 상태에서 3~4분 내 헹굼 시 유광 PPF 위 철분 제거 가능',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'caution',
        reason:
          '무광 도장의 미세 요철 사이에서 약제가 마르면 영구 얼룩 위험이 매우 높으므로 일상 사용을 피하고 국소 테스트 후 3분 내 즉시 헹궈야 합니다.',
      },
      {
        materialId: 'trim-plastic',
        severity: 'caution',
        reason:
          '무광 플라스틱 트림 및 아노다이징 캘리퍼 위에서 건조되면 얼룩이 남을 수 있어 즉시 헹굼이 필요합니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '강한 유황계 반응 성분이 포함된 외장 철분제거제로 가죽에 절대 사용 금지입니다.',
      },
      {
        materialId: 'alcantara',
        severity: 'critical',
        reason: '실내 알칸타라/스웨이드 소재에 절대 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '디컨 (철분 제거)',
      sequenceOrder: 4,
      quickSteps: [
        '도장·휠·브레이크가 완전히 식었는지 확인하고 그늘 확보',
        '건조 또는 물기 닦인 표면에 원액 분사 후 3~4분(최대 5분) 반응 대기',
        '보라색 반응이 올라오면 마르기 전 고압수로 틈새까지 완전 헹굼',
      ],
      precautions: [
        '직사광선·뜨거운 표면 사용 및 5분 이상 방치 건조 절대 금지(영구 얼룩 발생)',
        '특유의 유황/황화물 냄새가 강하므로 야외/환기 공간에서 마스크·장갑 착용 권장',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '원액 분사 (RTU)',
          ratioText: '원액 사용 (희석 불필요)',
          type: 'rtu',
          defaultWaterMl: 500,
          defaultProductMl: 500,
          note: '기본 철분 제거 시 원액을 그대로 분사합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '내화학성 트리거 분무기',
          role: '약제 누수 없는 균일 분사',
          reasonForMaterial: '강한 철분 반응 약제에 의해 일반 스프레이가 고장나는 것 방지',
        },
        {
          name: '휠 브러시 / 디테일링 붓',
          role: '휠 볼트·스포크 교반',
          reasonForMaterial: '고착된 브레이크 분진을 빠르게 분리',
        },
        {
          name: '고압수기 & 보호 장갑/마스크',
          role: '완전 헹굼 및 작업자 보호',
          reasonForMaterial: '틈새 약제 잔류 방지 및 강한 유황 냄새 차단',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '그늘 및 표면 냉각 확인',
          instruction:
            '차량 도장면과 휠·브레이크 로터가 손으로 만져도 차가울 정도로 완전히 식었는지 확인합니다.',
          caution: '뜨거운 휠/로터에 뿌리면 즉시 증발해 얼룩이 고착됩니다.',
        },
        {
          stepNumber: 2,
          title: '원액 고르게 분사',
          instruction:
            '물기를 닦아낸(또는 건조된) 도장면·휠에 IronX 원액을 고르게 분사합니다.',
        },
        {
          stepNumber: 3,
          title: '3~4분(최대 5분) 반응 대기',
          instruction:
            '철분과 반응해 보라색으로 변하며 흘러내릴 때까지 3~4분 기다립니다. 휠은 브러시로 가볍게 교반합니다.',
        },
        {
          stepNumber: 4,
          title: '고압수 틈새까지 완전 헹굼',
          instruction:
            '표면에서 약제가 마르기 전에 고압수로 엠블럼·몰딩·볼트 틈새까지 철저히 헹궈냅니다.',
        },
      ],
      estimatedMinutes: 15,
      difficulty: '중급',
    },
    sources: [
      {
        id: 'src-prod-ironx-1',
        title: 'CarPro IronX pH-Neutral Iron Remover Official Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'CarPro US',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE9PEZnXzQ4CdveG7JRC9TLCqAzbgxPpCMt_sE6p8FkXoRzVu0lACffv7oaNYO69XXwXQWX9XqPetMTYByjRaaDVRVRZaszQKaBCJqxwiXZly2PiDaZYeygpul51HbhrhU04GrBONVlwHR7WLwVEZkY9-UR24J75FfIdg==',
        verifiedAt: '2026-11-30',
        excerpt: 'pH 7.0 neutral RTU iron remover dissolving embedded metallic particles.',
      },
      {
        id: 'src-prod-ironx-2',
        title: 'CarPro IronX Dwell Time & Cool Surface Precautions',
        sourceType: 'manufacturer_spec',
        publisher: 'CarPro US',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGuGCbPNgAG3XGNs9Cf38E5DrkS8FeOJRl0JH0uJcgtlfgPzI0WcmsbtgaRctA5uvK6Iud85X7vWqpbTrMDuu-Zi4rPAQXwpfHU8nBY95fAU-YBuI4hvgTwhBWE0pVf1j5aij7EJJwCv0vW2xIlSNU=',
        verifiedAt: '2026-11-30',
        excerpt: 'Do not allow IronX to dry on surface; rinse thoroughly within 3-5 minutes.',
      },
    ],
  },

  // 18. Sonax Wheel Cleaner Full Effect
  {
    id: 'sonax-wheel-cleaner-full-effect',
    name: 'Sonax Wheel Cleaner Full Effect',
    nameKo: '소낙스 익스트림 휠 클리너 플러스',
    brand: 'Sonax',
    category: 'wheel_tire',
    categoryLabelKo: '비산성 철분 반응 휠 클리너',
    phLevel: 'pH 5.0 ~ 7.6 (비산성 중성)',
    keyFeatures: [
      'BMW·벤츠 동호회 1순위 국민 비산성 철분 반응형 휠 클리너',
      '형광 그린 분사 후 철분 분진과 반응하면 진한 레드/퍼플로 변색',
      '알로이·도장·다이아몬드 컷팅·크롬·아노다이징 휠 및 볼트 부식 안전',
    ],
    priceRangeKrw: '16,000원 ~ 23,000원 (500ml)',
    imageUrl: '/products/sonax-wheel-cleaner-full-effect.webp',
    paintToneFit: ['all'],
    paintMatchReason: '무산성 철분 반응 포뮬러로 도장 인접 휠·캘리퍼 주변의 고착된 브레이크 분진을 안전하게 분해합니다.',
    compatibleMaterials: [
      {
        materialId: 'wheels-tires',
        suitability: 'recommended',
        note: '독일차의 막대한 브레이크 철분 분진을 비산성 중성 포뮬러로 안전하게 용해',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'gloss-paint',
        severity: 'caution',
        reason: '휠 전용 고반응 포뮬러이므로 차체 유광 도장에 오래 방치하지 말고 즉시 헹궈야 합니다.',
      },
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason:
          '휠 전용 철분 클리너가 차체 무광 도장에 비산해 마르면 영구 얼룩이 생길 수 있으므로 차체 도장에 분사 금지입니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 휠 전용 클리너로 실내 가죽에 절대 사용 금지입니다.',
      },
      {
        materialId: 'alcantara',
        severity: 'critical',
        reason: '실내 알칸타라/스웨이드 소재에 절대 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '휠 & 브레이크 세정 (1단계)',
      sequenceOrder: 1,
      quickSteps: [
        '주행 직후 뜨거운 휠을 완전히 식히고 그늘 확보',
        '마른 휠 표면에 원액 분사 후 3~5분 반응(붉은 변색) 관찰',
        '필요 시 브러시 교반 후 약제가 마르기 전 고압수로 완전 헹굼',
      ],
      precautions: [
        '뜨거운 휠/브레이크에 분사 및 직사광선 아래 건조 절대 금지',
        '반응 중 마르려 하면 즉시 물을 뿌리거나 가볍게 재분사 후 바로 헹굴 것',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '원액 분사 (RTU)',
          ratioText: '원액 사용 (희석 불필요)',
          type: 'rtu',
          defaultWaterMl: 500,
          defaultProductMl: 500,
          note: '마른 휠에 원액 그대로 고르게 분사합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '휠 배럴 브러시 (울리 / EZ 디테일 브러시)',
          role: '휠 안쪽 배럴 깊이 세정',
          reasonForMaterial: '멀티스포크·M 스포츠 휠 내부 분진까지 스크래치 없이 제거',
        },
        {
          name: '모가 부드러운 디테일링 붓',
          role: '휠 볼트·캘리퍼·스포크 틈새 세정',
          reasonForMaterial: '다이아몬드 컷팅 및 블랙 휠 기스 예방',
        },
        {
          name: '고압수기',
          role: '반응 약제 및 분진 완전 세척',
          reasonForMaterial: '브레이크 캘리퍼 틈새 잔여물 완벽 제거',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '휠 완전 냉각 및 건조 상태 확인',
          instruction:
            '주행 후 휠과 브레이크가 완전히 식을 때까지 기다린 뒤 그늘에서 작업합니다.',
        },
        {
          stepNumber: 2,
          title: '원액 넉넉히 분사',
          instruction:
            '휠 페이스, 배럴 안쪽, 스포크 틈새에 원액을 골고루 분사합니다.',
        },
        {
          stepNumber: 3,
          title: '3~5분 반응 대기 (최대 10분)',
          instruction:
            '형광 그린 용액이 철분과 반응해 진한 붉은색으로 변할 때까지 3~5분 기다립니다. 고착 분진은 붓/브러시로 문지릅니다.',
          caution: '표면에서 마르기 시작하면 즉시 헹궈 얼룩을 방지하세요.',
        },
        {
          stepNumber: 4,
          title: '강한 고압수 완전 헹굼',
          instruction:
            '약제 잔여물이 남지 않도록 휠과 캘리퍼 주변을 고압수로 깨끗이 헹굽니다.',
        },
      ],
      estimatedMinutes: 15,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-sonaxwheel-1',
        title: 'Sonax Wheel Cleaner Full Effect Acid-Free Official Page',
        sourceType: 'manufacturer_spec',
        publisher: 'Sonax USA',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEuNzc5kZDe4s0Nt5RedB5S5ZiqEIUIOsxWvhNLdEgjjcQq_HLeOiHs8ND4ANLgfrBjFmo45lmXd2D1E1Ya-6gS-nxO6BvvjuQI1mEG9JHxKnWdTflScffTH4EanRXhXTy34A==',
        verifiedAt: '2026-11-30',
        excerpt: 'Acid-free pH 5.0-7.6 color-changing wheel cleaner safe for alloy and painted rims.',
      },
      {
        id: 'src-prod-sonaxwheel-2',
        title: 'Sonax Wheel Cleaner Full Effect Instructions',
        sourceType: 'detailing_guide',
        publisher: 'Autoality',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHQLxhmNLVzZFCNGjnc4ZV22ZXUipnOgqV9p96VLxold6c5Eqv7yWL9Rmxs_e3mc_wKmtykJi-SnJsXQ70VAP8mBjY_bVn0qkIQTFKb52cUoHv9Vfla79xuJGIbyQIXvOQxhhEgch4QliWxV0yiH_y49f7roRHYwfmEeh7rvkoCqokvRmcRwVdU',
        verifiedAt: '2026-11-30',
        excerpt: '3-5 minute dwell time on cool dry wheels; never allow to dry.',
      },
    ],
  },

  // 19. P&S Brake Buster
  {
    id: 'ps-brake-buster',
    name: 'P&S Brake Buster',
    nameKo: '피앤에스 브레이크 버스터',
    brand: 'P&S',
    category: 'wheel_tire',
    categoryLabelKo: '비산성 휠·타이어 클리너',
    phLevel: '비산성 약알칼리 (부식 억제제 포함)',
    keyFeatures: [
      '휠 분진과 타이어 갈변(고무 산화 오염)을 한 번에 해결하는 비산성 휠·타이어 클리너',
      '폼 분무기와 5:1 희석 조합 시 풍성한 거품으로 경제적 세정 가능',
      '브레이크 로터 녹 방지용 부식 억제제 함유',
    ],
    priceRangeKrw: '19,000원 ~ 28,000원 (946ml)',
    imageUrl: '/products/ps-brake-buster.webp',
    paintToneFit: ['all'],
    paintMatchReason: '풍성한 폼으로 휠 분진과 타이어 갈변을 동시에 세정하며 부식 억제제가 포함되어 휠 표면을 보호합니다.',
    compatibleMaterials: [
      {
        materialId: 'wheels-tires',
        suitability: 'recommended',
        note: '알로이 휠 일상 세정과 타이어 사이드월 갈변 제거를 동시에 수행',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason:
          '약알칼리 휠·타이어 전용 클리너이므로 차체 무광 도장에 비산되거나 건조되면 얼룩 손상을 유발할 수 있습니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 휠·타이어 전용 클리너로 실내 가죽에 사용 금지입니다.',
      },
      {
        materialId: 'alcantara',
        severity: 'critical',
        reason: '실내 알칸타라/스웨이드 소재에 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '휠 & 타이어 갈변 세정 (1단계)',
      sequenceOrder: 1,
      quickSteps: [
        '폼 분무기에 5:1(물 5 : 원액 1) 또는 중오염 타이어용 원액(RTU) 준비',
        '식은 휠과 타이어 측면에 풍성하게 분사 후 1~2분 불림',
        '타이어·휠 브러시로 문지른 뒤 마르기 전 고압수로 완전 헹굼',
      ],
      precautions: [
        '뜨거운 휠에 분사 및 표면 건조 방치 금지',
        '고착된 독일차 철분 입자 제거는 Sonax/IronX와 병행 시 시너지 극대화',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '폼 분무기 표준 희석 (5:1)',
          ratioText: '5:1 (물 5 : 원액 1)',
          type: 'ratio',
          ratioDenominator: 5,
          defaultWaterMl: 500,
          defaultProductMl: 100,
          note: '전문가 표준 스윗스팟 5:1(4:1~7:1) 비율로 IK Foam Pro 등에 넣어 사용합니다.',
        },
        {
          method: '중오염 타이어 갈변 (원액 RTU)',
          ratioText: '원액 사용 (RTU) 또는 1:1',
          type: 'rtu',
          defaultWaterMl: 500,
          defaultProductMl: 500,
          note: '오래된 타이어 갈변이나 극심한 오염 시 원액 또는 1:1을 사용합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '압축 폼 분무기 (IK Foam Pro 등)',
          role: '5:1 희석액 발포 분사',
          reasonForMaterial: '거품이 휠·타이어 측면에 오래 붙어 갈변을 효과적으로 분해',
        },
        {
          name: '타이어 전용 강모 브러시 + 휠 브러시',
          role: '타이어 갈변 및 휠 스포크 분리 세정',
          reasonForMaterial: '고무 갈변에는 강모, 휠 도장에는 부드러운 브러시를 구분 사용',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '5:1 폼 분무기 희석',
          instruction:
            '압축 폼 분무기에 물 5 : 원액 1(5:1, 예: 물 500mL + 원액 100mL) 비율로 혼합합니다.',
        },
        {
          stepNumber: 2,
          title: '식은 휠·타이어에 폼 분사',
          instruction:
            '식힌 휠 페이스·배럴과 타이어 사이드월에 거품을 풍성하게 분사합니다.',
        },
        {
          stepNumber: 3,
          title: '1~2분 불림 및 브러시 세정',
          instruction:
            '1~2분 불린 뒤(건조 금지) 타이어 브러시로 갈변을 문지르고, 휠 브러시·붓으로 스포크와 볼트를 세정합니다.',
        },
        {
          stepNumber: 4,
          title: '고압수 완전 헹굼',
          instruction: '거품과 갈변 오염물이 남지 않도록 고압수로 깔끔히 헹굽니다.',
        },
      ],
      estimatedMinutes: 15,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-brakebuster-1',
        title: 'P&S Brake Buster 5:1 Foam Sprayer Official Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'The Rag Company EU',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQECRlkTkUGrtYTgbRvrVzlXOS7hMmzcmvlPDPlX6qyDN8WbfFrlctMeorJOvB0ZT1mV2OqrUU8wbL4I7bNu1CXL5luQKmKnNz-pZ7phllDUnk9EUtc3FJhLy8Jh6U29T6_VWn7JuaVheMgTMLNznn52_sPKCYQrI6cN-g40uqUGtSlnSR-cKCzmXA==',
        verifiedAt: '2026-11-30',
        excerpt: 'Non-acid wheel and tire cleaner with corrosion inhibitors; 5:1 foamer ratio.',
      },
      {
        id: 'src-prod-brakebuster-2',
        title: 'P&S Brake Buster Dilution & Tire Browning Guide',
        sourceType: 'detailing_guide',
        publisher: 'Detailed Image',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHIbQT9AjhRT81yqPD-SgOntMI82GmlbB8ASuawdl1FMP09rXuKyLL0eAr5Cr6MNHsht8wAneVkJfkhnjv34vGtKVaLM0Wh1gUugYgE4yPguZ-k-adIJWfzLxm9NIWJ2YccQx4MVjDttbI_43j0qSDvSB757-LamY9sqFmLiWR7HE_AEIjoEvZEV3_3CHHM8V92JqXcpVE=',
        verifiedAt: '2026-11-30',
        excerpt: 'RTU or 1:1 for heavy tire blooming; 5:1 sweet spot for maintenance foaming.',
      },
    ],
  },

  // 20. Glossbro Blood Iron
  {
    id: 'glossbro-blood-iron',
    name: 'Glossbro Blood Iron',
    nameKo: '글로스브로 블러드아이언',
    brand: 'Glossbro',
    category: 'decontamination',
    categoryLabelKo: '철분제거제 (도장·휠 겸용)',
    phLevel: '중성 철분 반응형',
    keyFeatures: [
      '아틀라스 화이트 등 밝은 유광 도장 낙진 및 휠 철분 분진 제거에 인기 높은 국산 디컨 케미컬',
      '고반응성 보라색 철분 용해 반응으로 시각적 확인이 직관적',
      '원액 그대로 바로 분사하는 간편한 사용성',
    ],
    priceRangeKrw: '14,000원 ~ 20,000원 (500ml)',
    imageUrl: '/products/glossbro-blood-iron.jpg',
    paintToneFit: ['light', 'all', 'coated'],
    paintMatchReason: '도장면과 휠에 박힌 철분 입자를 중성 반응으로 제거해 밝은 도장 톤을 깨끗하게 회복시켜 줍니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '화이트·실버 등 밝은 유광 도장면의 철분 낙진 점 제거에 효과적',
      },
      {
        materialId: 'wheels-tires',
        suitability: 'recommended',
        note: '휠에 고착된 브레이크 철분 분진을 보라색 반응으로 용해',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'caution',
        reason:
          '특수 무광 도장·캘리퍼는 표면 건조 시 얼룩 위험이 있으므로 사전 국소 테스트 및 3분 내 즉시 헹굼이 아니면 사용을 피해야 합니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 도장·휠 전용 철분제거제로 가죽 시트에 절대 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '디컨 (철분 제거)',
      sequenceOrder: 4,
      quickSteps: [
        '그늘에서 휠·도장면이 완전히 식었는지 확인',
        '원액 분사 후 3~5분 이내 보라색 철분 반응 확인',
        '휠은 브러싱 후 마르기 전 고압수로 틈새까지 완전 헹굼',
      ],
      precautions: [
        '뜨거운 휠·도장면 및 직사광선 아래 사용 절대 금지',
        '약제가 마르면 얼룩이 고착되므로 3~5분 이내 반드시 철저히 헹굼',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '원액 분사 (RTU)',
          ratioText: '원액 사용 (희석 불필요)',
          type: 'rtu',
          defaultWaterMl: 500,
          defaultProductMl: 500,
          note: '오염된 도장면과 휠에 희석 없이 분사합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '전용 트리거 분무기',
          role: '원액 고압 미스트 분사',
          reasonForMaterial: '넓은 도장면과 휠 스포크에 고르게 도포',
        },
        {
          name: '디테일링 브러시 (휠 사용 시)',
          role: '철분 분진 교반',
          reasonForMaterial: '볼트 홀과 스포크 안쪽 고착 분진 분리',
        },
        {
          name: '고압수기',
          role: '3~5분 내 완전 세척',
          reasonForMaterial: '틈새 약제 잔여물 및 얼룩 예방',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '그늘 확보 및 열 식힘 확인',
          instruction: '그늘에서 도장면과 휠의 열기가 완전히 식었는지 확인합니다.',
        },
        {
          stepNumber: 2,
          title: '원액 분사',
          instruction: '휠 또는 철분 낙진이 있는 유광 도장면에 원액을 고르게 분사합니다.',
        },
        {
          stepNumber: 3,
          title: '3~5분 반응 및 휠 브러싱',
          instruction:
            '3~5분 이내 보라색 철분 반응을 확인하고 휠은 브러시로 가볍게 교반합니다.',
          caution: '5분을 초과해 마르지 않도록 주의하세요.',
        },
        {
          stepNumber: 4,
          title: '고압수 철저 헹굼',
          instruction: '약제가 마르기 전 고압수로 틈새까지 깨끗하게 씻어냅니다.',
        },
      ],
      estimatedMinutes: 15,
      difficulty: '중급',
    },
    sources: [
      {
        id: 'src-prod-bloodiron-1',
        title: '글로스브로 블러드아이언 공식 제품 스펙',
        sourceType: 'manufacturer_spec',
        publisher: 'Korea Car Care',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFioIhdL6CvvqctQm4SqFz-DAgpodQ_msJ8_BlFIxNbSS1bmT3gGX5e_3jNEnTfmmGrkZtA0e3fKlXlHMAtDftvTR4cDoeEFveCLGBKeqjF0opESVYrHtox0rdoeKwaePsC90FoYMuQEwXy70CI5h6WD-PY_DKflu1_PQnZ',
        verifiedAt: '2026-11-30',
        excerpt: '도장 및 휠 겸용 고반응성 철분제거제 사용법 및 3~5분 내 헹굼 안내.',
      },
      {
        id: 'src-prod-bloodiron-2',
        title: '글로스브로 블러드아이언 실사용 철분 제거 리뷰',
        sourceType: 'review_aggregation',
        publisher: 'YouTube',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFcYtywW56bNGhUrlBfkQuZnwSytAqzrkawNskKuBqLUnqZ-axlFNc3j2fkrPHUhFiuNaGvSG2-P7vn_jn7YhWPT8CJjpliQ9jQANbhWICjOLarpWuCD7tzknz1EFtbDSoy',
        verifiedAt: '2026-11-30',
        excerpt: '화이트 도장 낙진 및 휠 분진 제거 성능 검증 리뷰.',
      },
    ],
  },

  // 21. Bullsone Crystal Coat Plus
  {
    id: 'bullsone-crystal-coat-plus',
    name: 'Bullsone Crystal Coat Plus',
    nameKo: '불스원 크리스탈 코트 플러스',
    brand: 'Bullsone',
    category: 'sealant_qd',
    categoryLabelKo: '유광 물왁스 / 퀵디테일러',
    phLevel: '중성 (유리계 폴리머)',
    keyFeatures: [
      '국내 대중 판매량 1위권 유리계 폴리머 물왁스',
      '초보자도 잔사 없이 닦이는 최상급 작업성과 약 2~4주 지속력',
      '도장면 슬릭감과 유리막 레이어링 광택 부여',
    ],
    priceRangeKrw: '13,000원 ~ 19,000원 (500ml)',
    imageUrl: '/products/bullsone-crystal-coat-plus.jpg',
    paintToneFit: ['light', 'dark', 'coated'],
    paintMatchReason: '세차 후 간편 분사만으로 유광 도장에 유리막 광택과 발수 피막을 더해 일상 오염 고착을 줄입니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '세차 후 물기 제거 상태에서 가장 간편하게 유광 광택·슬릭감을 올리는 데일리 물왁스',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason:
          '유리계 광택 폴리머 성분이 무광 도장·스텔스 PPF의 미세 요철을 메워 영구 번들거림 얼룩을 유발하므로 절대 사용 금지입니다.',
      },
      {
        materialId: 'trim-plastic',
        severity: 'caution',
        reason: '무광 플라스틱 가니쉬에 묻은 채 마르면 백화 얼룩이 생길 수 있으니 즉시 닦아내세요.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 유광 도장 전용 물왁스로 실내 가죽에 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '세차 후 광택·발수 코팅 (건식 QD)',
      sequenceOrder: 5,
      quickSteps: [
        '세차 후 드라잉 타월로 물기 완전 제거 및 용기 흔들기',
        '그늘에서 반 판넬씩 1~2회 분사 후 1차 극세사 타월로 펴 바르기',
        '2차 마른 극세사 타월로 잔사 없이 깨끗하게 버핑 마무리',
      ],
      precautions: [
        '넓은 면적을 한 번에 뿌리지 말고 반 판넬씩 분할 작업',
        '무광 도장 및 직사광선·고온 도장면 분사 절대 금지',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '원액 도포 (RTU)',
          ratioText: '원액 사용 (희석 불필요)',
          type: 'rtu',
          defaultWaterMl: 500,
          defaultProductMl: 500,
          note: '보닛 절반 등 반 판넬당 1~2회 분사가 적량입니다.',
        },
      ],
      toolCombinations: [
        {
          name: '부드러운 극세사 버핑 타월 2장',
          role: '1차 도포 + 2차 마무리 버핑 분리',
          reasonForMaterial: '광택 폴리머 잔사 없이 맑은 클리어코트 반사광 연출',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '완전 건조 및 용기 흔들기',
          instruction: '세차 후 물기를 완전히 제거한 뒤 그늘에서 제품 용기를 잘 흔듭니다.',
        },
        {
          stepNumber: 2,
          title: '반 판넬당 1~2회 분사 및 펴 바르기',
          instruction:
            '도장면(예: 보닛 절반)당 1~2회만 분사하고 1차 극세사 타월로 고르게 펴 바릅니다.',
        },
        {
          stepNumber: 3,
          title: '2차 마른 타월 버핑 마무리',
          instruction:
            '새 마른 극세사 타월(또는 타월 반대면)로 얼룩 없이 투명하게 버핑해 마무리합니다.',
        },
      ],
      estimatedMinutes: 15,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-crystalcoat-1',
        title: '불스원 크리스탈 코트 플러스 공식 사용법',
        sourceType: 'manufacturer_spec',
        publisher: 'Bullsone',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEYc7ctuWPkmhv3ClhNr0iCAsyXtjYZ9QUpIoXVhKgwx1Na3hoOwQDPqY_AVLQe-YuekXXJLw9SF9PomWjJhAsgVmfgQoaKcsGBkAW-KccgCfoGhxE=',
        verifiedAt: '2026-11-30',
        excerpt: '유리계 폴리머 물왁스 건식 도포 및 초보자 잔사 최소화 가이드.',
      },
      {
        id: 'src-prod-crystalcoat-2',
        title: '불스원 크리스탈 코트 플러스 작업성 및 지속력 Q&A',
        sourceType: 'community_forum',
        publisher: 'A-ha.io',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEa-wpBKjbngl9MTZo6VZiWSIJgshmv-H3xD7LUZWCplUimOZ_0TtKS3XJQngkuf-je83DJU09N7Yv0-eyf_EBeEOD-dT_SoiLwOIEI0KOnZH10u5KO0MHuXPp2T4pQ16WlbK4U91Bd9-zeJEIymk4pMLaICA==',
        verifiedAt: '2026-11-30',
        excerpt: '2~4주 지속력과 무광 도장·직사광선 사용 주의 안내.',
      },
    ],
  },

  // 22. The Class Bullet
  {
    id: 'the-class-bullet',
    name: 'The Class Bullet',
    nameKo: '더클래스 불렛',
    brand: 'The Class',
    category: 'sealant_qd',
    categoryLabelKo: '고광택 코팅 물왁스 / QD',
    phLevel: '중성 (SiO2/폴리머 하이브리드)',
    keyFeatures: [
      '국내 SUV·세단 동호회 인기 최상위권 초고속 코팅 물왁스',
      '묵직한 피막감·깊은 광택·높은 슬릭감·약 30~60일(1~2개월) 지속력',
      '건식 도포 및 습식(불렛 타이거 등 지원 라인업 1:1 희석) 작업 대응',
    ],
    priceRangeKrw: '19,000원 ~ 26,000원 (500ml)',
    imageUrl: '/products/the-class-bullet.jpg',
    paintToneFit: ['dark', 'coated'],
    paintMatchReason: '어비스 블랙·딥블루 등 어두운 유광 도장에서 젖은 듯한 딥 글로스(Wet Look)와 높은 슬릭감을 극대화합니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '쏘렌토·싼타페·아반떼 등 유광 도장 오너들이 선호하는 고슬릭·고광택 코팅 물왁스',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason:
          '고광택 코팅 피막을 형성하는 제품으로 무광 도장 및 스텔스 PPF의 무광 톤을 영구 훼손하므로 절대 사용 금지입니다.',
      },
      {
        materialId: 'glass',
        severity: 'caution',
        reason: '전면 유리에 과다 도포 시 유막 번짐 및 와이퍼 채터링이 발생할 수 있습니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 유광 도장 전용 물왁스로 실내 가죽에 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '세차 후 고광택 피막 코팅',
      sequenceOrder: 5,
      quickSteps: [
        '건식 작업: 물기 완전 제거 후 그늘에서 타월/판넬에 극소량 분사',
        '얇게 펴 바른 뒤 반드시 2차 마른 버핑 타월로 두 번 닦아 잔사 제거',
        '습식 작업(지원 모델): 젖은 도장에 분사(또는 1:1 희석) 후 드라잉 타월로 동시 건조',
      ],
      precautions: [
        '피막감이 묵직해 과다 분사 시 얼룩(잔사)이 생기므로 "아주 적게 얇게" 도포 필수',
        '무광 도장 및 전면 유리 직접 다량 분사 금지',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '원액 도포 (건식 표준 RTU)',
          ratioText: '원액 사용 (판넬당 극소량)',
          type: 'rtu',
          defaultWaterMl: 500,
          defaultProductMl: 500,
          note: '가장 깊은 광택과 1~2개월 지속력을 얻는 표준 건식 사용법입니다.',
        },
        {
          method: '습식 작업용 1:1 희석 (지원 모델)',
          ratioText: '1:1 (물 1 : 원액 1)',
          type: 'ratio',
          ratioDenominator: 1,
          defaultWaterMl: 250,
          defaultProductMl: 250,
          note: '불렛 타이거 등 습식 지원 라인업을 넓은 SUV/RV에 젖은 상태로 빠르게 작업할 때 활용합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '1차 도포용 극세사 타월 + 2차 마무리 버핑 타월',
          role: '묵직한 코팅 피막 2단계 균일 버핑',
          reasonForMaterial: '잔사 없는 유리 같은 유광 피막 완성',
        },
        {
          name: '대형 드라잉 타월 (습식 작업 시)',
          role: '물기와 코팅 동시 정리',
          reasonForMaterial: '넓은 RV/SUV의 작업 시간 대폭 단축',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '그늘에서 도장면 냉각 및 건조 확인',
          instruction:
            '건식 작업 시 세차 후 물기를 완전히 제거하고 서늘한 그늘 상태를 확인합니다.',
        },
        {
          stepNumber: 2,
          title: '극소량 분사 및 얇게 펴 바르기',
          instruction:
            '1차 타월 또는 판넬에 극소량만 분사한 뒤 한 판넬씩 얇고 고르게 펴 바릅니다.',
          caution: '과다 도포하면 버핑이 뻑뻑해지고 얼룩이 남습니다.',
        },
        {
          stepNumber: 3,
          title: '2차 마른 타월로 즉시 2회 버핑',
          instruction:
            '새 마른 극세사 타월로 즉시 두 번 이상 닦아내어 잔사를 완전히 제거하고 고광택으로 마무리합니다.',
        },
      ],
      estimatedMinutes: 20,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-bullet-1',
        title: '더클래스 불렛 공식 제품 설명 및 건식 사용 가이드',
        sourceType: 'manufacturer_spec',
        publisher: 'The Class Korea',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGZChTge22YArBIkQpP5CbrwhxLVW90pk1EE23MUyIzIa0rmtbm3KXDlQUALaCtwAiiJaDSdplxgCmS85ZF8dJbbIa0bydxbi0rEbmnVMKL42erFg3qN-2ZTRnOASHD_HMajIoZ8Q==',
        verifiedAt: '2026-11-30',
        excerpt: '30~60일 지속력, 얇은 소량 도포 및 2차 버핑 타월 마감 안내.',
      },
      {
        id: 'src-prod-bullet-2',
        title: '더클래스 불렛 습식 1:1 희석 활용 가이드',
        sourceType: 'manufacturer_spec',
        publisher: 'The Class Korea',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEMKQTYiJMtzooLrhprEIelpiL4-EW4JokwtsSF0jsDhLwXE8CyGQUJJdrDH8wVgtR5y087mE0XPeBAx9pCH9oYfifDQGozmHwIgkB55vfHcK2XDOdfT0V-T54yXbgeSVkYrTgpTQ==',
        verifiedAt: '2026-11-30',
        excerpt: '습식 작업 시 1:1 희석 응용 및 드라잉 동시 시공 팁.',
      },
    ],
  },

  // 23. Sonax BSD (Brilliant Shine Detailer)
  {
    id: 'sonax-bsd',
    name: 'Sonax Xtreme Brilliant Shine Detailer (BSD)',
    nameKo: '소낙스 익스트림 BSD',
    brand: 'Sonax',
    category: 'sealant_qd',
    categoryLabelKo: '고발수 폴리머 퀵디테일러',
    phLevel: '중성 (고발수 폴리머)',
    keyFeatures: [
      '디테일링 마니아층 최상위권의 극강 비딩(물방울) 및 방오·지속력',
      '습식(드라잉 에이드) 방식으로 사용 시 초보자도 쉽게 높은 발수 구현',
      '유광 도장 및 유광 PPF 위에 견고한 폴리머 보호막 형성',
    ],
    priceRangeKrw: '15,000원 ~ 22,000원 (750ml)',
    imageUrl: '/products/sonax-bsd.jpg',
    paintToneFit: ['light', 'dark', 'coated'],
    paintMatchReason: '강력한 초발수 비딩과 방오 지속력으로 야외 주차 화이트·유광 차량의 빗물 얼룩과 먼지 안착을 줄입니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '강력한 물방울 비딩과 오염 방지력이 필요한 유광 도장 차량에 최적',
      },
      {
        materialId: 'ppf',
        suitability: 'safe',
        note: '유광 PPF 필름 위에 발수·방오층을 부여할 때 안전하게 사용 가능',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason:
          '고광택 폴리머 피막을 형성해 무광 도장·스텔스 PPF에 얼룩과 반유광 변질을 일으키므로 절대 사용 금지입니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 도장 전용 폴리머 디테일러로 실내 가죽에 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '세차 후 습식/건식 고발수 코팅',
      sequenceOrder: 5,
      quickSteps: [
        '습식(추천): 세차 후 젖은 도장에 판넬당 1~2회 분사 후 드라잉 타월로 물기와 함께 닦기',
        '건식: 건조된 판넬당 1~2회 분사 → 1차 펴바름 → 즉시 마른 타월 버핑',
        '사용한 타월은 발수성으로 뻣뻣해지므로 타월 단독 분리 세탁',
      ],
      precautions: [
        '제형이 묵직해 건식 과다 분사 및 고온 작업 시 강한 얼룩이 남으므로 습식 사용 권장',
        '무광 도장 및 무광 PPF 사용 절대 금지',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '원액 분사 (습식 드라잉 에이드 / 건식 RTU)',
          ratioText: '원액 사용 (습식 시 잔류 물기가 자연 희석)',
          type: 'rtu',
          defaultWaterMl: 750,
          defaultProductMl: 750,
          note: '판넬 1개당 1~2회 미스트 분사로 충분합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '드라잉 타월 (습식) 또는 플러시 버핑 타월 2장 (건식)',
          role: '물기 흡수 및 폴리머 균일 도포',
          reasonForMaterial: '습식 병행 시 뻑뻑함 없이 맑고 강한 발수층 형성',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '습식 방법(추천): 젖은 도장에 소량 분사',
          instruction:
            '세차 헹굼 직후 물기가 남아 있는 젖은 판넬에 1~2회 가볍게 미스트 분사(또는 젖은 드라잉 타월에 분사)합니다.',
          tip: '건식 작업이 뻑뻑하게 느껴진다면 항상 습식 드라잉 에이드 방식을 사용하세요.',
        },
        {
          stepNumber: 2,
          title: '드라잉 타월로 동시 건조 및 코팅',
          instruction:
            '물기를 닦아내면서 자연스럽게 코팅층을 펴 발라 얼룩 없이 건조합니다.',
        },
        {
          stepNumber: 3,
          title: '건식 작업 시 즉시 2차 버핑',
          instruction:
            '건식 도포 시에는 1차 타월로 빠르게 펴 바른 직후 마른 2차 타월로 투명해질 때까지 버핑합니다.',
        },
      ],
      estimatedMinutes: 15,
      difficulty: '중급',
    },
    sources: [
      {
        id: 'src-prod-bsd-1',
        title: 'Sonax Xtreme Brilliant Shine Detailer Official Spec',
        sourceType: 'manufacturer_spec',
        publisher: 'Sonax',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEJhfLbOE2m0aXeaxDzNW_J91YIVQYUq75rPCWADNn0yJEp338nIpJKm-9OMv2lWnr23GTzeqyYiiFg-pHPaoU2SbNLJb0_0dWXUe8dev8IvBq-I8j8c2R9azT5DXUU3F7peWZbIKDvv_qcl9R38xVYivOM7cP6Erg2J4M3_r0b-eIJ',
        verifiedAt: '2026-11-30',
        excerpt: 'High-beading polymer quick detailer for glossy paintwork.',
      },
      {
        id: 'src-prod-bsd-2',
        title: 'Sonax BSD Wet Drying-Aid Technique Guide',
        sourceType: 'detailing_guide',
        publisher: 'Detailed Image',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGD7EUZUX5jO0QhZ6i7Sn3WTlZkKhOxRg-fRZVBBdsxM5njz72mWJGMQL1tknfne-ey1xGMJSsf868of2KO_oOx6JgsWUGpwps9REp3yoGY6CRKdZNtKsq1qHsQI3nQxVcfsqMN2i3q2BjWyxorEvyazy1OTZ1Kx741E-OfOMNrydjXJGUqXrwydpYG-A==',
        verifiedAt: '2026-11-30',
        excerpt: 'Applying sparingly on wet panels avoids streaking and stiff towels.',
      },
    ],
  },

  // 24. Gyeon Q²M WetCoat
  {
    id: 'gyeon-q2m-wetcoat',
    name: 'Gyeon Q²M WetCoat',
    nameKo: '기온쿼츠 Q²M 웻코트',
    brand: 'Gyeon',
    category: 'sealant_qd',
    categoryLabelKo: '습식 분사·헹굼 SiO2 실런트',
    phLevel: '중성 (SiO2 습식 실런트)',
    keyFeatures: [
      '타월로 문지르지 않고 젖은 차에 뿌리고 고압수로 헹구면 코팅 끝나는 초간편 SiO2 실런트',
      '카니발·쏘렌토·싼타페 같은 대형 SUV/RV 및 테슬라 오너 시간 단축 최애템',
      '도장·유광 PPF·휠까지 동시에 즉각적인 발수 비딩과 광택 부여',
    ],
    priceRangeKrw: '24,000원 ~ 34,000원 (500ml)',
    imageUrl: '/products/gyeon-q2m-wetcoat.webp',
    paintToneFit: ['light', 'dark', 'coated'],
    paintMatchReason: '젖은 유광 도장·PPF·휠에 분사 후 고압수 헹굼만으로 즉시 SiO2 발수 코팅층을 형성합니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '넓은 차체의 유광 도장을 타월 버핑 없이 고압수만으로 즉각 발수 코팅',
      },
      {
        materialId: 'ppf',
        suitability: 'safe',
        note: '유광 PPF 표면에 안전하게 SiO2 발수·방오막 형성',
      },
      {
        materialId: 'wheels-tires',
        suitability: 'safe',
        note: '세정 직후 젖은 알로이 휠에 뿌리고 헹구면 분진 고착 억제에 우수',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason:
          'SiO2 광택·발수 성분이 건조 시 얼룩 및 반짝임을 유발할 수 있으므로 무광 도장과 스텔스 PPF에는 전용 Q²M Cure Matte만 사용해야 합니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 고압수 헹굼형 SiO2 실런트로 실내 가죽에 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '세차 직후 습식 분사·헹굼 코팅',
      sequenceOrder: 5,
      quickSteps: [
        '세차 후 물기가 있는 젖은 상태 유지 및 서늘한 그늘 확인',
        '한 판넬(도어 1장)당 1~2회만 분사 후 대기 없이 즉시 강한 고압수 헹굼',
        '차량 전체 판넬별 반복 완료 후 대형 드라잉 타월로 물기 제거',
      ],
      precautions: [
        '차량 전체에 한꺼번에 뿌리고 방치하면 고착 얼룩 발생(반드시 1판넬씩 즉시 헹굼)',
        '직사광선·뜨거운 도장면 작업 절대 금지',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '원액 분사 (RTU · 1판넬씩 즉시 헹굼)',
          ratioText: '원액 사용 (판넬당 1~2회 분사)',
          type: 'rtu',
          defaultWaterMl: 500,
          defaultProductMl: 500,
          note: '일반 Q²M WetCoat는 희석 없이 원액 사용(농축형 WetCoat Essence만 1:5~1:15 희석).',
        },
      ],
      toolCombinations: [
        {
          name: '고압수기 (필수)',
          role: 'SiO2 반응 확산 및 잔여물 제거',
          reasonForMaterial: '강한 수압으로 씻어내야 얼룩 없이 고른 코팅막 형성',
        },
        {
          name: '대형 트위스트 드라잉 타월',
          role: '비딩된 물방울 신속 건조',
          reasonForMaterial: '대형 SUV·RV 코팅 후 워터스팟 예방',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '젖은 상태 및 그늘 확인',
          instruction:
            '본세차 헹굼 직후 물기가 묻은 젖은 상태에서 그늘과 냉각된 도장면을 확인합니다.',
        },
        {
          stepNumber: 2,
          title: '1판넬당 1~2회만 소량 분사',
          instruction:
            '도어 1장 또는 보닛 절반 단위로 1~2회만 고르게 분사합니다.',
          caution: '절대 차 전체에 미리 뿌려두지 마세요.',
        },
        {
          stepNumber: 3,
          title: '대기 시간 없이 즉시 강한 고압수 헹굼',
          instruction:
            '분사 직후 바로 강한 고압수로 헹구어 SiO2 성분을 도장면에 안착시키고 잔여물을 제거합니다.',
        },
        {
          stepNumber: 4,
          title: '판넬별 반복 후 드라잉',
          instruction:
            '나머지 판넬과 휠에도 동일하게 반복한 뒤 드라잉 타월로 물기를 제거합니다.',
        },
      ],
      estimatedMinutes: 10,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-wetcoat-1',
        title: 'Gyeon Q²M WetCoat Official Product Specification',
        sourceType: 'manufacturer_spec',
        publisher: 'Gyeon Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHRYR_5FDikTuGGOdUiPr9uTRLjB-2T3UnMiH06MRR-ElLFmmKlapyDRtBNmrb7GaE40yPhhuYVYRKLHpGHbSxWiyrT1YiFak5TauZ2ygnWMWiQGe9XVw==',
        verifiedAt: '2026-11-30',
        excerpt: 'Spray-on rinse-off SiO2 sealant for gloss paint, PPF, and wheels.',
      },
      {
        id: 'src-prod-wetcoat-2',
        title: 'Gyeon Q²M WetCoat Panel-by-Panel Instructions',
        sourceType: 'manufacturer_spec',
        publisher: 'Gyeon Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHq6NU7MvJxWz6NmsqhnycwqvR2TItUJ7pKwxNBgQ2TQLCvFQbBNetj9j97HZs3WOf86OX21CazhFvq9yTPG4D5s1SgbLWt8G-mX7Wq-f4IJMsGwdyiTg==',
        verifiedAt: '2026-11-30',
        excerpt: 'Apply 1-2 sprays per wet panel and rinse immediately with strong pressure.',
      },
    ],
  },

  // 25. Turtle Wax Hybrid Solutions Ceramic Spray Coating
  {
    id: 'turtle-wax-ceramic-spray',
    name: 'Turtle Wax Hybrid Solutions Ceramic Spray Coating',
    nameKo: '터틀왁스 하이브리드 세라믹 스프레이 코팅',
    brand: 'Turtle Wax',
    category: 'sealant_qd',
    categoryLabelKo: '합성 왁스 + SiO2 스프레이 코팅',
    phLevel: '중성 (합성 왁스 + SiO2 폴리머)',
    keyFeatures: [
      '고농축 SiO2와 합성 왁스 폴리머 결합으로 극강의 발수력과 장기 지속력',
      '극소량 도포("Less is more") 후 24시간 경화 시 수개월 단위 방오 성능',
      '유광 도장, 휠, 차체 하단 유광 플라스틱 트림에 폭넓게 활용 가능',
    ],
    priceRangeKrw: '18,000원 ~ 26,000원 (473ml)',
    imageUrl: '/products/turtle-wax-ceramic-spray.webp',
    paintToneFit: ['dark', 'light', 'coated'],
    paintMatchReason: '고내구 SiO2 하이브리드 폴리머가 유광 도장의 워터스팟·자외선 변색을 예방하고 선명한 광택을 유지합니다.',
    compatibleMaterials: [
      {
        materialId: 'gloss-paint',
        suitability: 'recommended',
        note: '깊은 색감과 강력한 SiO2 발수 지속력이 필요한 유광 도장에 최적',
      },
      {
        materialId: 'wheels-tires',
        suitability: 'safe',
        note: '세정·건조된 유광/도장 휠에 발수 코팅해 브레이크 분진 고착 감소',
      },
      {
        materialId: 'trim-plastic',
        suitability: 'safe',
        note: '유광 차체 하단 플라스틱 트림에 적용 가능(무광 가니쉬는 얇게 즉시 버핑)',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason:
          '색 깊이감과 광택을 극대화하는 합성 왁스·SiO2 성분으로 무광 도장면이 얼룩덜룩한 유광으로 변질되므로 절대 사용 금지입니다.',
      },
      {
        materialId: 'glass',
        severity: 'caution',
        reason: '전면 유리에 과다 도포 시 와이퍼 떨림 및 유막 번짐 원인이 될 수 있습니다.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '외장 전용 세라믹 스프레이 코팅제로 실내 가죽에 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '세차 후 장기 보호 세라믹 코팅',
      sequenceOrder: 5,
      quickSteps: [
        '세차·건조 후 제품 흔들기 및 그늘에서 판넬당 1~2회 극소량 분사',
        '1차 극세사 타월로 펴 바른 뒤 2차 마른 타월로 잔사 없이 버핑',
        '완전 경화를 위해 시공 후 최소 24시간 동안 물기·비 접촉 회피',
      ],
      precautions: [
        '"적게 바르는 것(Less is more)"이 핵심 — 과다 도포 시 심한 잔사(하이 스팟) 발생',
        '무광 도장 및 스텔스 PPF 사용 절대 금지',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '원액 도포 (RTU · 24시간 경화)',
          ratioText: '원액 사용 (판넬당 1~2회 극소량)',
          type: 'rtu',
          defaultWaterMl: 473,
          defaultProductMl: 473,
          note: '2회 레이어링 시 24시간 경화 후 추가 도포하면 지속력이 극대화됩니다.',
        },
      ],
      toolCombinations: [
        {
          name: '깨끗한 극세사 타월 2장',
          role: '1차 도포용 + 2차 마무리 버핑용',
          reasonForMaterial: '고농축 SiO2 잔사를 남기지 않고 맑게 버핑',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '물기 완전 건조 및 제품 흔들기',
          instruction:
            '차량 세차 후 물기를 완전히 건조시키고 그늘에서 제품 용기를 충분히 흔듭니다.',
        },
        {
          stepNumber: 2,
          title: '판넬당 1~2회 극소량 분사 & 펴 바름',
          instruction:
            '판넬 1개당 1~2회만 소량 분사한 뒤 1차 극세사 타월로 얇고 고르게 펴 바릅니다.',
          caution: '과다 분사하면 뭉침 얼룩이 남습니다.',
        },
        {
          stepNumber: 3,
          title: '2차 마른 타월 버핑 & 24시간 경화',
          instruction:
            '2차 마른 극세사 타월로 잔사 없이 깨끗이 버핑하고, 완전 경화를 위해 최소 24시간 비·물기 접촉을 피합니다.',
        },
      ],
      estimatedMinutes: 20,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-turtleceramic-1',
        title: 'Turtle Wax Hybrid Solutions Ceramic Spray Coating Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'Menards / Turtle Wax',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGKIODAgiJInEK8ppg3dflbPSBg58C3lxaX7reRLbFxcHBnMe8K1xMvKgIGksxdehGQJ_ilDoagl3caXwH3TeMOjYyfCWKIMMZMbdFfonoOkAAE4rH289n0s2Y42IV7C5GmtFZSLAFchuXlr4szNXw_DyW2nV1u6-W8LjD56dkNf0f0H6OHiCSypwUz5nUWibYU0aYck4tu26ZHwQAvPWWkR0_72QdX6RhKx10tTGj_PdJF7Nzyi7LiN-kFc6VgGKL39Pjbp-sJchFWFxvoQCoBGrI-XVgvFbZm_HT74GmR_dLKvcbVvrk_o3xnb7Pp3A==',
        verifiedAt: '2026-11-30',
        excerpt: '1-2 sprays per panel, 24-hour cure time for hydrophobic ceramic protection.',
      },
      {
        id: 'src-prod-turtleceramic-2',
        title: 'Turtle Wax Ceramic Spray Coating Usage Precautions',
        sourceType: 'detailing_guide',
        publisher: 'AutoZone',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHAZ_bp3XBOAK9Wn-icdBbRhgHTW956iZSJHSU068O8SmoM8myCwLreimJuromCWJCD8xg80yPvoFW3aFTA83vQY60wv_VMXS_8oZKBeMu7KlflTNCAixPYfJS8-DOP4r_g9niPaXUbLrixJ64=',
        verifiedAt: '2026-11-30',
        excerpt: 'Synthetic wax + SiO2 high gloss coating; avoid matte surfaces and over-application.',
      },
    ],
  },

  // 26. Gyeon Q²M LeatherCleaner Mild & Q² LeatherCoat Set
  {
    id: 'gyeon-leather-cleaner-coat-set',
    name: 'Gyeon Q²M LeatherCleaner Mild & Q² LeatherCoat',
    nameKo: '기온쿼츠 레더클리너 마일드 & 레더코트 세트',
    brand: 'Gyeon',
    category: 'leather_interior',
    categoryLabelKo: '가죽 세정·매트 코팅 세트',
    phLevel: 'pH 7 (중성 · 유연제 무첨가)',
    keyFeatures: [
      '유연제·광택 잔여물 없이 나파·천연·비건 가죽의 순정 매트 질감 완벽 복원',
      'Q² LeatherCoat로 땀·수분·UV 및 청바지 이염 최대 3개월 방어',
      '그랜저 GN7/G80/GV70 나파가죽 및 테슬라 화이트 비건 시트 동호회 추천 최상위권',
    ],
    priceRangeKrw: '42,000원 ~ 58,000원 (세트)',
    imageUrl: '/products/gyeon-leather-cleaner-coat-set.webp',
    paintToneFit: ['matte', 'all'],
    paintMatchReason: '번들거림 없이 순정 가죽 본연의 매트한 질감을 복원하고 데일리 이염 방지 코팅을 제공합니다.',
    compatibleMaterials: [
      {
        materialId: 'leather',
        suitability: 'recommended',
        note: '통풍 타공 나파가죽부터 테슬라 화이트 비건 시트까지 번들거림 없이 세정 및 이염 방지',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'gloss-paint',
        severity: 'critical',
        reason: '실내 가죽 전용 세정·코팅 세트로 외장 유광 도장에 사용할 수 없습니다.',
      },
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason: '실내 가죽 전용 제품으로 외장 무광 도장에 절대 사용 금지입니다.',
      },
      {
        materialId: 'glass',
        severity: 'critical',
        reason: '유리에 사용 시 유막 및 시야 방해를 유발하므로 가죽에만 사용하세요.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '실내 가죽 세정 + 이염 방지 코팅',
      sequenceOrder: 6,
      quickSteps: [
        '진공청소 후 브러시/패드에 LeatherCleaner Mild를 덜어 거품 세정',
        '3타월(오염 닦기·젖은 헹굼·건조)로 원형이 아닌 직선 방향으로 닦아 완전 건조',
        '어플리케이터로 Q² LeatherCoat 소량 도포 후 과잉 잔여물만 가볍게 버핑',
      ],
      precautions: [
        '통풍시트 타공 구멍에 액체를 직접 대량 분사하지 말고 브러시/패드에 덜어 사용',
        '레더코트 시공 전 가죽을 완전히 건조시키고 직선 방향으로 부드럽게 닦기',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '원액 사용 (RTU · 2단계 세트)',
          ratioText: '원액 사용 (클리너 거품 시 브러시에 물 소량 병행 가능)',
          type: 'rtu',
          defaultWaterMl: 500,
          defaultProductMl: 500,
          note: '1단계 마일드 클리너로 세정·완전 건조 후 2단계 레더코트를 도포합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '기온 레더브러시(말털) 또는 스크럽패드',
          role: '모공·주름 사이 거품 세정',
          reasonForMaterial: '타공 가죽에 액체가 스며들지 않도록 거품으로만 표면 세정',
        },
        {
          name: '극세사 타월 3장 (오염·젖은 헹굼·건조)',
          role: '잔여 세정제 완벽 제거 및 건조',
          reasonForMaterial: '레더코트 밀착력을 높이고 잔류 계면활성제 차단',
        },
        {
          name: '극세사 어플리케이터',
          role: 'Q² LeatherCoat 균일 도포',
          reasonForMaterial: '청바지 이염 방어막을 얇고 고르게 형성',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '시트 틈새 먼지 진공 청소',
          instruction:
            '브러싱 시 모래·먼지가 가죽을 긁지 않도록 시트 주름과 틈새를 먼저 진공 청소합니다.',
        },
        {
          stepNumber: 2,
          title: '브러시 거품 세정 (타공 직분사 금지)',
          instruction:
            '말털 브러시나 패드에 LeatherCleaner Mild를 덜어(필요 시 물 몇 방울 추가) 구역별로 부드럽게 거품을 내어 세정합니다.',
          caution: '통풍 타공 구멍에 액체를 직접 뿌리지 마세요.',
        },
        {
          stepNumber: 3,
          title: '3타월 직선 닦기 및 완전 건조',
          instruction:
            '1차 타월로 오염 직선 제거 → 2차 약간 젖은 타월로 비누기 제거 → 3차 마른 타월로 물기를 완전히 건조시킵니다.',
        },
        {
          stepNumber: 4,
          title: 'Q² LeatherCoat 도포 및 가벼운 버핑',
          instruction:
            '가죽이 완전히 마른 뒤 어플리케이터에 Q² LeatherCoat 소량을 덜어 고르게 바르고, 잠시 흡수 대기 후 과잉 잔여물만 가볍게 버핑합니다.',
        },
      ],
      estimatedMinutes: 30,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-gyeonleather-1',
        title: 'Gyeon Q²M LeatherCleaner Mild Official Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'Gyeon Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQG1n--mlv9T28mXG7VQPuAqO8WDyaSqVWWvHZsLlLTwLoZX4uh0gGFgsriEEbIy08rI8FrExBtc2BHkO08nxEtkTZReZ-FOkh-Rg_2iwQ2gEFV09mhjBmkjX0EkdURZ86upNU3hnOI=',
        verifiedAt: '2026-11-30',
        excerpt: 'pH 7 gentle leather cleaner leaving a completely matte OEM finish.',
      },
      {
        id: 'src-prod-gyeonleather-2',
        title: 'Gyeon Q² LeatherCoat Protection Specification',
        sourceType: 'manufacturer_spec',
        publisher: 'Gyeon Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHDNW4P2cIj4B2YtQX00oIsB0HZ8vfSscSbfEa3ILNro9qvYOjPxg-mYeZ2fVdH8gxr8mYc8LIU5ukoSTDwjAI6Yf7rEA2S5UpOK8KMXN3w8gWev1Hd9WS3SDqBAnrePbgQvEVs9A==',
        verifiedAt: '2026-11-30',
        excerpt: 'Protects against dye transfer, UV, and moisture for up to 3 months.',
      },
    ],
  },

  // 27. Colourlock Mild Leather Cleaner & Leather Shield
  {
    id: 'colourlock-leather-care-set',
    name: 'Colourlock Mild Leather Cleaner & Leather Shield',
    nameKo: '컬러락 마일드 가죽 클리너 & 레더 쉴드',
    brand: 'Colourlock',
    category: 'leather_interior',
    categoryLabelKo: '폼 가죽 클리너·마찰 방지 쉴드',
    phLevel: '저자극 중성 (폼 디스펜서)',
    keyFeatures: [
      '전용 폼 디스펜서로 거품만 도포해 가죽 수분 과포화(경화·갈라짐) 원천 방지',
      'Leather Shield로 신차·고마찰 부위(볼스터·스티어링) 스크래치 및 청바지 이염 방어',
      'BMW·벤츠·제네시스 나파/베르나스카/아티코 가죽 오너들의 정석 프리미엄 세트',
    ],
    priceRangeKrw: '55,000원 ~ 75,000원 (세트)',
    imageUrl: '/products/colourlock-leather-care-set.jpg',
    paintToneFit: ['light', 'matte', 'all'],
    paintMatchReason: '화이트·베이지·나파 가죽 시트의 청바지 이염과 마찰 마모를 예방하는 프리미엄 가죽 케어 세트입니다.',
    compatibleMaterials: [
      {
        materialId: 'leather',
        suitability: 'recommended',
        note: '고급 나파·베르나스카·아티코 가죽의 번들거림 제거 및 마찰 마모·이염 방어 정석',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'gloss-paint',
        severity: 'critical',
        reason: '실내 가죽 전용 제품으로 외장 유광 도장에 사용할 수 없습니다.',
      },
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason: '실내 가죽 전용 제품으로 외장 무광 도장에 절대 사용 금지입니다.',
      },
      {
        materialId: 'glass',
        severity: 'critical',
        reason: '유리에 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '프리미엄 가죽 폼 세정 + 쉴드 보호',
      sequenceOrder: 6,
      quickSteps: [
        '보이지 않는 부위 사전 색상 테스트 후 스펀지/브러시에 클리너 폼 펌핑',
        '봉제선(seam-to-seam) 기준 원형 세정 → 젖은 천 닦기 & 완전 건조',
        '보풀 없는 천으로 Leather Shield 얇게 도포 후 최소 1시간 착석 금지 경화',
      ],
      precautions: [
        '가죽 표면에 폼을 직접 펌핑하지 말고 반드시 스펀지/브러시에 덜어 사용',
        'Leather Shield 도포 후 최소 1시간 동안 착석 금지(고마찰 볼스터는 3개월마다 재시공)',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '원액 사용 (RTU · 전용 폼 펌프)',
          ratioText: '원액 사용 (거품 펌프 디스펜서)',
          type: 'rtu',
          defaultWaterMl: 150,
          defaultProductMl: 150,
          note: '폼 펌프에서 나오는 거품만 스펀지/브러시에 덜어 사용합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '컬러락 스펀지 또는 부드러운 가죽 브러시',
          role: '거품 전달 및 주름·모공 세정',
          reasonForMaterial: '가죽 표면에 과도한 물기가 스며드는 것을 방지',
        },
        {
          name: '약간 젖은 깨끗한 천 + 보풀 없는 부드러운 천',
          role: '잔여 폼 닦기 및 Leather Shield 도포',
          reasonForMaterial: '나파가죽 표면 손상 없이 얇은 마찰 보호막 형성',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '사전 변색 테스트 및 스펀지 폼 펌핑',
          instruction:
            '시트 하단 등 보이지 않는 부위에 변색 테스트 후, 스펀지나 브러시에 마일드 클리너 폼을 펌핑합니다.',
          caution: '가죽 표면에 직접 폼을 펌핑하지 마세요.',
        },
        {
          stepNumber: 2,
          title: '봉제선 단위 세정 및 건조',
          instruction:
            '봉제선에서 봉제선까지 부드러운 원형 동작으로 세정(주름·모공은 브러시)한 뒤 약간 젖은 천으로 거품을 닦고 완전 건조합니다.',
        },
        {
          stepNumber: 3,
          title: 'Leather Shield 얇게 도포',
          instruction:
            '보풀 없는 부드러운 천에 Leather Shield를 소량 적셔 볼스터·스티어링·암레스트·시트 전체에 얇고 고르게 펴 바릅니다.',
        },
        {
          stepNumber: 4,
          title: '자연 건조 및 1시간 착석 금지',
          instruction:
            '자연 건조시키며 완전 경화를 위해 최소 1시간 이상 시트에 앉지 마세요.',
        },
      ],
      estimatedMinutes: 35,
      difficulty: '중급',
    },
    sources: [
      {
        id: 'src-prod-colourlock-1',
        title: 'Colourlock Mild Leather Cleaner & Shield Official Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'Colourlock AE',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGuEiGAKI-fEZRZaSx9EwAGfUT_QcByw5sZ_mHNuQ1dIGfhAgcMbUArI_wUrKBQBQmFkCr19mL1x61coFIoS59or_Ci3dr39gGefqVuF2-quniY5VoGGGbD45KBdtUyDC-qnY7mXR46XvDiJ8UPBTgplKWfavEMwRhXOXTa5xSGxJuaABjohw==',
        verifiedAt: '2026-11-30',
        excerpt: 'Foam application on sponge/brush; seam-to-seam cleaning and 1-hour cure for Shield.',
      },
      {
        id: 'src-prod-colourlock-2',
        title: 'Colourlock Leather Care Reapplication Interval Reference',
        sourceType: 'detailing_guide',
        publisher: 'Carismatix IT',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGvzny8Rr0pOwJNuQZeUGGSOHn26VfevcBUbHmP9BuwJdREfAifo9wwE7fTmNZPKWqjwkcdfKAS2VeZP0AwargY7ecElaTmDzVFH5NuEFX4O4L1pHKlg6KWEClWFGVmunN-sdlZ5XXj8KKLE_3YhsjIoRpBaMJYZrw-pPz98yS6j-OZe3-RvPI_8CqBWh4Wwg==',
        verifiedAt: '2026-11-30',
        excerpt: 'Reapply Leather Shield every 3 months on high-wear bolsters and 6-12 months elsewhere.',
      },
    ],
  },

  // 28. Sonax Leather Foam & Sonax Xtreme Upholstery + Alcantara Cleaner
  {
    id: 'sonax-leather-alcantara-care',
    name: 'Sonax Leather Foam & Xtreme Alcantara Cleaner',
    nameKo: '소낙스 레더폼 & 알칸타라 클리너',
    brand: 'Sonax',
    category: 'leather_interior',
    categoryLabelKo: '알칸타라·가죽 전용 클리너',
    phLevel: '약산성~중성 (폼 타입 완제품)',
    keyFeatures: [
      '알칸타라·스웨이드 섬유를 딱딱하게 하거나 뭉개지 않고 피지·얼룩 제거',
      'EV6 GT-Line·GV70 스포츠 등 알칸타라+가죽 콤비 시트에 최적화된 듀오 구성',
      '부드러운 폼 완제품으로 수분 과포화 방지',
    ],
    priceRangeKrw: '18,000원 ~ 26,000원 (400ml)',
    imageUrl: '/products/sonax-leather-alcantara-care.webp',
    paintToneFit: ['matte', 'all'],
    paintMatchReason: '흘러내리지 않는 폼 타입으로 타공 통풍시트와 알칸타라 스티어링·내장재의 땀·유분을 안전하게 세정합니다.',
    compatibleMaterials: [
      {
        materialId: 'alcantara',
        suitability: 'recommended',
        note: '알칸타라·스웨이드 시트와 스티어링 휠의 손때·유분을 파일 손상 없이 세정',
      },
      {
        materialId: 'leather',
        suitability: 'safe',
        note: '콤비 시트의 가죽 볼스터 부위 세정 및 가벼운 보호에 안전',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'gloss-paint',
        severity: 'critical',
        reason: '실내 알칸타라·가죽 전용 클리너로 외장 도장에 사용하지 마세요.',
      },
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason: '외장 무광 도장에 절대 사용 금지입니다.',
      },
      {
        materialId: 'glass',
        severity: 'critical',
        reason: '유리에 사용 시 잔사와 시야 번짐을 유발합니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '실내 알칸타라·가죽 세정',
      sequenceOrder: 6,
      quickSteps: [
        '시트 먼지 진공 청소 후 용기 흔들기 및 스펀지/타월에 폼 도포',
        '알칸타라는 1~2분 대기 후 가볍게 교반, 흰색 마른 타월로 눌러 추출 닦기',
        '자연 건조 후 반드시 부드러운 솔로 알칸타라 결 브러싱 복원',
      ],
      precautions: [
        '알칸타라 표면에 액체를 과도하게 적시거나(수분 포화) 세게 문지르기 금지',
        '이염 방지를 위해 반드시 흰색 깨끗한 극세사 타월 사용',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '원액 분사 (RTU · 폼 캔/스프레이)',
          ratioText: '원액 사용 (희석 불필요)',
          type: 'rtu',
          defaultWaterMl: 400,
          defaultProductMl: 400,
          note: '용기를 충분히 흔든 뒤 스펀지나 브러시에 적당량 분사해 사용합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '인테리어 스펀지 / 부드러운 브러시',
          role: '수분 포화 없는 가벼운 교반',
          reasonForMaterial: '알칸타라 파일이 눕거나 보풀이 일지 않게 부드럽게 오염 분리',
        },
        {
          name: '흰색 마른 극세사 타월',
          role: '폼과 오염물 눌러 추출',
          reasonForMaterial: '염색 타월의 색소 이염을 막고 오염 제거 정도 확인',
        },
        {
          name: '부드러운 알칸타라 결 브러시',
          role: '건조 후 파일(nap) 복원',
          reasonForMaterial: '순정의 보송한 스웨이드 촉감과 결 살리기',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '진공 흡입 및 용기 흔들기',
          instruction: '시트와 틈새의 먼지를 진공 청소기로 제거하고 제품을 충분히 흔듭니다.',
        },
        {
          stepNumber: 2,
          title: '스펀지/브러시에 도포 및 1~2분 대기',
          instruction:
            '스펀지나 브러시에 폼을 덜어 표면에 가볍게 바른 뒤 1~2분간 오염이 불기를 기다립니다.',
          caution: '알칸타라가 흠뻑 젖을 정도로 과다 직분사하지 마세요.',
        },
        {
          stepNumber: 3,
          title: '흰색 마른 타월로 추출 닦기',
          instruction:
            '가벼운 원형 동작 후 깨끗한 흰색 마른 극세사 타월로 폼과 오염을 눌러 닦아냅니다.',
        },
        {
          stepNumber: 4,
          title: '자연 건조 후 결 브러싱',
          instruction:
            '완전히 자연 건조한 뒤 부드러운 솔로 알칸타라 결을 한 방향으로 빗어 복원합니다.',
        },
      ],
      estimatedMinutes: 25,
      difficulty: '중급',
    },
    sources: [
      {
        id: 'src-prod-sonaxalcantara-1',
        title: 'Sonax Xtreme Upholstery & Alcantara Cleaner Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'Sonax UK',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHsJhIsekigwyHBZYa96hm_W77m3Fh9ScJMyeWBNUCnpnAfOGsRy_NUCHqE3Hu7YCgW9QAnSgzXBAIY3OhH54d_D66wawjZ4eAT1IfV17tTCT_GyY-eFNuhbR1Plse_vU770r1RqCfvE5XGBs5xuP7y0WwPQOwPnmT49vG45EmeMHMawQ==',
        verifiedAt: '2026-11-30',
        excerpt: 'Gentle foam cleaning for Alcantara without matting fibers; brush nap after drying.',
      },
      {
        id: 'src-prod-sonaxalcantara-2',
        title: 'Alcantara S.p.A. Official Cleaning Reference',
        sourceType: 'manufacturer_spec',
        publisher: 'Alcantara Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEGGLYeWwSuYICCeksLtsE35877rJ8w9TuIAiZmez9AWAFwu2ZjQUatMrWZQU0ZT2JFC8kwZAj1nWC8mUJl63QqscUyMjQIVWaVNzNFvFMEDNzwJ7ppq2nFsBxeqpLFMQe4nBxu_b0EtzMyLnJPwCAMCABsLIjK3fpQYHep5tfLRO7Ob_o9',
        verifiedAt: '2026-11-30',
        excerpt: 'Avoid oversaturation and vigorous rubbing; blot with white cloth and dry naturally.',
      },
    ],
  },

  // 29a. CarPro Inside
  {
    id: 'carpro-inside',
    name: 'CarPro Inside',
    nameKo: '카프로 인사이드 실내 딥클렌저',
    brand: 'CarPro',
    category: 'leather_interior',
    categoryLabelKo: '실내 다목적 딥클렌저',
    phLevel: '약알칼리성',
    keyFeatures: [
      '가죽의 깊은 유분 번들거림, 찌든 때, 플라스틱·비닐 스커프 오염 강력한 세정',
      '오염도에 따라 1:1~1:10으로 폭넓게 희석해 사용하는 고농축 포뮬러',
      '부드러운 브러시로 거품을 내어 닦는 딥클렌징 전용',
    ],
    priceRangeKrw: '22,000원 ~ 30,000원 (500ml)',
    imageUrl: '/products/carpro-inside.png',
    paintToneFit: ['all'],
    paintMatchReason: '실내 가죽·알칸타라·도어 트림의 묵은 손때와 유분을 순하게 분해해 쾌적한 실내 컨디션을 유지합니다.',
    compatibleMaterials: [
      {
        materialId: 'leather',
        suitability: 'safe',
        note: '1:5~1:10 희석 시 번들거리는 가죽 시트의 유분과 청바지 오염 딥클렌징에 효과적',
      },
      {
        materialId: 'trim-plastic',
        suitability: 'safe',
        note: '도어 하단 스커프 자국 및 플라스틱 내장재의 찌든 오염 세정',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'gloss-paint',
        severity: 'critical',
        reason: '실내 딥클렌징 전용 약알칼리 제품으로 외장 도장에 사용하지 마세요.',
      },
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason: '약알칼리 실내 클리너로 외장 무광 도장에 절대 사용 금지입니다.',
      },
      {
        materialId: 'alcantara',
        severity: 'caution',
        reason: '알칸타라에는 약알칼리 딥클렌저 대신 전용 알칸타라 클리너를 권장합니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '실내 찌든 때·가죽 유분 딥클렌징',
      sequenceOrder: 6,
      quickSteps: [
        '가죽·일반 실내 1:5~1:10(찌든 플라스틱 1:1~1:3)으로 정제수 희석',
        '브러시나 디테일링 붓에 덜어 거품으로 부드럽게 교반',
        '깨끗한 마른 또는 살짝 젖은 극세사 타월로 즉시 닦아내기',
      ],
      precautions: [
        '가죽에는 원액이나 고농도(1:1) 사용을 피하고 1:5~1:10 희석 준수',
        '표면에 마르기 전에 젖은/마른 타월로 잔여 세정제를 깨끗이 닦아낼 것',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '가죽 & 일반 실내 세정 (1:5 ~ 1:10)',
          ratioText: '1:5 ~ 1:10 (물 500mL당 50~100mL)',
          type: 'ratio',
          ratioDenominator: 5,
          defaultWaterMl: 500,
          defaultProductMl: 100,
          note: '가죽 및 일상 실내 딥클렌징 표준 농도입니다.',
        },
        {
          method: '심한 오염 / 플라스틱·매트 (1:3)',
          ratioText: '1:1 ~ 1:3 (물 300mL당 100mL)',
          type: 'ratio',
          ratioDenominator: 3,
          defaultWaterMl: 300,
          defaultProductMl: 100,
          note: '도어 하단 발자국이나 심한 플라스틱 오염에 사용합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '거품 펌프 보틀 또는 내화학성 분무기',
          role: '1:5~1:10 희석 및 거품 생성',
          reasonForMaterial: '액체 침투를 줄여 타공 가죽 시트 보호',
        },
        {
          name: '부드러운 레더 브러시 / 디테일링 붓',
          role: '주름·엠보싱 틈새 교반',
          reasonForMaterial: '가죽 질감을 손상시키지 않고 찌든 유분 분리',
        },
        {
          name: '살짝 젖은 극세사 타월 + 마른 타월',
          role: '약제 잔사 중화 및 건조',
          reasonForMaterial: '약알칼리 잔여물 없이 매트한 마감 유지',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '오염도에 맞춰 정제수 희석',
          instruction:
            '가죽 및 일반 실내는 1:5~1:10, 도어 하단 플라스틱 등 심한 오염은 1:1~1:3으로 희석합니다.',
        },
        {
          stepNumber: 2,
          title: '브러시·붓으로 거품 교반',
          instruction:
            '브러시에 용액을 묻혀 구역별로 가볍게 거품을 내며 오염물을 떼어냅니다.',
        },
        {
          stepNumber: 3,
          title: '젖은 타월 닦기 및 마른 타월 건조',
          instruction:
            '오염과 거품이 마르기 전에 젖은 극세사 타월로 닦고 마른 타월로 깔끔히 건조합니다.',
        },
      ],
      estimatedMinutes: 25,
      difficulty: '중급',
    },
    sources: [
      {
        id: 'src-prod-inside-1',
        title: 'CarPro Inside Official Dilution & Interior Care Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'CarPro Korea',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGrmdPunaWWAIprCxUKal9Vk86e66JAoE8k5QIedJXcPnTqzQvXBVKo5q3GyiEQf4h88AE48QyEroeeaYRPurRhD1hDJOrlQ1AREXgyEupsN4SnW46DkhUpc8KiUhRIMvoJcLq4TeAgjNOptiMrZ8apn24WhQ8IDt4Au0-ZTgT1TkTP6TAcB3ue7mfO5GCgKEq1BwgTC0DWCDbh85kD',
        verifiedAt: '2026-11-30',
        excerpt: '1:5-1:10 for leather/light duty and 1:1-1:3 for heavy interior grime.',
      },
    ],
  },

  // 29b. CarPro Perl
  {
    id: 'carpro-perl',
    name: 'CarPro Perl',
    nameKo: '카프로 펄 수성 드레싱 코팅제',
    brand: 'CarPro',
    category: 'leather_interior',
    categoryLabelKo: '수성 트림·타이어·가죽 드레싱',
    phLevel: 'pH 중성 (수성 무실리콘 유분 방지)',
    keyFeatures: [
      '타이어·고무·외장 무광 플라스틱 가니쉬·실내 트림까지 용도별 희석 올인원 드레싱',
      '싼타페 MX5·쏘렌토 MQ4 등 SUV 무광 클래딩 백화 방지 및 매트 블랙 복원 최애템',
      '수성 SiO2 베이스로 기름진 번들거림이나 먼지 흡착이 적은 순정 새틴/매트 마감',
    ],
    priceRangeKrw: '22,000원 ~ 30,000원 (500ml)',
    imageUrl: '/products/carpro-perl.png',
    paintToneFit: ['matte', 'dark', 'all'],
    paintMatchReason: '무광 외장 플라스틱 가니쉬와 타이어 사이드월을 번들거림 없이 진한 블랙 새틴 톤으로 복원·자외선 차단합니다.',
    compatibleMaterials: [
      {
        materialId: 'wheels-tires',
        suitability: 'recommended',
        note: '1:1~1:3 희석으로 타이어 사이드월을 깔끔한 새틴 블랙으로 보호 및 갈변 예방',
      },
      {
        materialId: 'trim-plastic',
        suitability: 'recommended',
        note: '1:3~1:5 희석으로 SUV 무광 플라스틱 클래딩·가니쉬 백화 예방 및 UV 차단',
      },
      {
        materialId: 'leather',
        suitability: 'safe',
        note: '1:5~1:10 고희석 시 실내 대시보드·가죽 트림에 번들거림 없는 매트 보호 제공',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason: '트림·고무·타이어 드레싱 코팅제이므로 외장 무광 도장면에 도포하지 마세요.',
      },
      {
        materialId: 'glass',
        severity: 'critical',
        reason: '유리에 묻으면 심한 유막과 시야 방해를 유발합니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '세차 마무리 트림·타이어 드레싱',
      sequenceOrder: 7,
      quickSteps: [
        '적용 부위(타이어/트림/실내)를 먼저 세정하고 물기 완전 건조',
        '타이어 1:1~1:3, 외장 무광 트림 1:3~1:5, 실내 1:5~1:10 정제수 희석',
        '어플리케이터에 덜어 얇게 펴 바른 뒤 수 분 건조 후 과잉 잔여물 가볍게 버핑',
      ],
      precautions: [
        '도포 전 표면에 물기가 남아 있으면 얼룩지거나 지속력이 급감함',
        '실내 가죽·대시보드 사용 시 반드시 1:5~1:10 이상 묽게 희석해 번들거림 방지',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '외장 무광 플라스틱 트림 / 가니쉬 (1:3 ~ 1:5)',
          ratioText: '1:4 (물 400mL당 100mL, 1:3~1:5 범위)',
          type: 'ratio',
          ratioDenominator: 4,
          defaultWaterMl: 400,
          defaultProductMl: 100,
          note: 'SUV 휠 아치 클래딩과 하단 무광 가니쉬의 백화를 막고 UV를 차단합니다.',
        },
        {
          method: '타이어 / 외장 고무 (1:1 ~ 1:3)',
          ratioText: '1:2 (물 200mL당 100mL, 1:1~1:3 범위)',
          type: 'ratio',
          ratioDenominator: 2,
          defaultWaterMl: 200,
          defaultProductMl: 100,
          note: '1:1은 진한 새틴 광택, 1:3은 순정 같은 차분한 매트 마감입니다.',
        },
        {
          method: '실내 가죽 / 대시보드 (1:5 ~ 1:10)',
          ratioText: '1:5 (물 500mL당 100mL)',
          type: 'ratio',
          ratioDenominator: 5,
          defaultWaterMl: 500,
          defaultProductMl: 100,
          note: '실내 트림·가죽 보호 시 번들거림 없는 매트 질감을 유지합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '스펀지 어플리케이터 (타이어용 / 트림용 분리)',
          role: '희석액 균일 도포',
          reasonForMaterial: '무광 엠보싱 틈새까지 뭉침 없이 얇게 도포',
        },
        {
          name: '극세사 타월',
          role: '과잉 잔여물 가벼운 버핑',
          reasonForMaterial: '광도를 낮추고 순정 매트 톤으로 정리',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '대상 표면 세정 및 완전 건조',
          instruction:
            '타이어 갈변이나 무광 가니쉬 먼지를 세정하고 물기를 완전히 말립니다.',
        },
        {
          stepNumber: 2,
          title: '용도별 정제수 희석',
          instruction:
            '타이어 1:1~1:3, 무광 가니쉬 1:3~1:5, 실내 가죽·트림 1:5~1:10 비율로 분무기에 희석합니다.',
        },
        {
          stepNumber: 3,
          title: '어플리케이터로 얇고 고르게 도포',
          instruction:
            '어플리케이터에 희석액을 덜어 엠보싱과 타이어 사이드월에 골고루 펴 바릅니다.',
        },
        {
          stepNumber: 4,
          title: '수 분 건조 후 마른 타월 가볍게 정리',
          instruction:
            '몇 분 건조시킨 뒤 뭉치거나 과잉 도포된 부분만 마른 극세사 타월로 가볍게 닦아냅니다.',
        },
      ],
      estimatedMinutes: 15,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-perl-1',
        title: 'CarPro Perl Official Water-Based Dressing Dilutions',
        sourceType: 'manufacturer_spec',
        publisher: 'CarPro Korea',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGumWWVwC3f0TsXn3oY8gKhl4bG75beqWYAP1Gy1G5pd8pTvIp0PTJrKKuEi_vTyoH6uUUXPGigwfkHitRAu2nbVt5ytcLJXzozUUMYM_TQpEpCs42bLCyZqHPTo7oe1vd3SLDLG5zWMhdODJ8BWmctCmFgV6fUIgCrB7JNF3C90IKv5Wfy7e892Pv4fIuuFWddqCGVEw==',
        verifiedAt: '2026-11-30',
        excerpt: '1:1-1:3 tires, 1:3-1:5 exterior matte trim, 1:5-1:10 interior leather/plastic.',
      },
      {
        id: 'src-prod-perl-2',
        title: 'CarPro Perl Matte Trim & Tire Satin Finish Consensus',
        sourceType: 'community_forum',
        publisher: 'Reddit',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHMucJLsR3E9Bp5wHGpW2YZaDdOZAEztDI2eyNVPEwcsnms8uCk5mlRXG6zthx7rXxxBCS6UsD4se9SuKjbFEbtWNN9_wsXtu2qEXvRoRoN2LAQkY6DwQodklIld2fJnlsWZiAdjXTeIrlOPLYTwMDoBGgb5aPuaDnuHlOtFVLaATioX16nOZpLi0jhY8wRtbLz_2tb-PnWbfTSeRzBLLxp',
        verifiedAt: '2026-11-30',
        excerpt: 'Non-greasy water-based satin finish preventing SUV cladding fading.',
      },
    ],
  },

  // 29c. Gyeon Q²M InteriorDetailer
  {
    id: 'gyeon-q2m-interior-detailer',
    name: 'Gyeon Q²M InteriorDetailer',
    nameKo: '기온쿼츠 Q²M 인테리어 디테일러',
    brand: 'Gyeon',
    category: 'leather_interior',
    categoryLabelKo: '실내 데일리 클리너 / 하이그로시 케어',
    phLevel: '60% 알코올 기반 빠른 증발 항균 클리너',
    keyFeatures: [
      '그랜저 GN7·G80·GV70 피아노 블랙 하이그로시·센터 스크린 지문 무잔사 제거',
      '빠른 증발 건조로 끈적임 없이 순정 매트 질감 유지 및 항균 효과',
      '대시보드·스티어링 휠·가죽·알칸타라(타월 분사) 가벼운 데일리 관리 올인원',
    ],
    priceRangeKrw: '20,000원 ~ 28,000원 (500ml)',
    imageUrl: '/products/gyeon-q2m-interior-detailer.webp',
    paintToneFit: ['all'],
    paintMatchReason: '실내 피아노 블랙 하이그로시·디스플레이·트림의 지문과 먼지를 자국 없이 위생적으로 데일리 케어합니다.',
    compatibleMaterials: [
      {
        materialId: 'trim-plastic',
        suitability: 'recommended',
        note: '피아노 블랙 하이그로시와 무광 대시보드·LCD 스크린의 지문과 먼지를 잔사 없이 제거',
      },
      {
        materialId: 'leather',
        suitability: 'safe',
        note: '가벼운 손때·지문·먼지 일상 관리 시 타월에 분사해 가볍게 닦아 사용',
      },
      {
        materialId: 'alcantara',
        suitability: 'safe',
        note: '반드시 타월에 소량 분사한 뒤 가볍게 닦아 스웨이드 표면의 가벼운 오염 관리',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'gloss-paint',
        severity: 'critical',
        reason: '60% 알코올 기반 실내 디테일러이므로 외장 도장에 사용하지 마세요.',
      },
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason: '외장 무광 도장에 절대 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '실내 데일리 지문·먼지 케어',
      sequenceOrder: 6,
      quickSteps: [
        'LCD 화면·스위치·가죽에 직접 뿌리지 말고 초극세사 타월에 분사',
        '피아노 블랙 하이그로시·핸들·기어봉·대시보드를 힘 빼고 가볍게 닦기',
        '빠르게 자연 증발 건조시켜 무잔사 순정 마감 확인',
      ],
      precautions: [
        'LCD 디스플레이·계기판·공조 터치패널에 직접 분사 절대 금지(반드시 타월에 분사)',
        '심한 찌든 때나 깊은 청바지 이염은 전용 가죽 클리너(LeatherCleaner Mild 등) 사용 필요',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '원액 분사 (RTU · 타월 분사 원칙)',
          ratioText: '원액 사용 (타월에 2~3회 분사)',
          type: 'rtu',
          defaultWaterMl: 500,
          defaultProductMl: 500,
          note: '스크린이나 스위치 유입 방지를 위해 항상 타월에 먼저 분사하세요.',
        },
      ],
      toolCombinations: [
        {
          name: '울트라 소프트 단모 극세사 타월',
          role: '피아노 블랙 하이그로시·스크린 무스크래치 닦기',
          reasonForMaterial: '스크래치에 극도로 취약한 하이그로시 패널 스월마크 예방',
        },
        {
          name: '디테일링 붓 (먼지 선제거용)',
          role: '스위치 틈새 및 먼지 털기',
          reasonForMaterial: '모래·먼지가 하이그로시 위에서 끌리는 것 방지',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '먼지 가볍게 털어내기',
          instruction:
            '피아노 블랙 하이그로시 위 굵은 먼지를 부드러운 디테일링 붓으로 먼저 가볍게 털어냅니다.',
        },
        {
          stepNumber: 2,
          title: '극세사 타월에 소량 분사',
          instruction:
            '울트라 소프트 극세사 타월에 Q²M InteriorDetailer를 2~3회 분사합니다.',
          caution: 'LCD 화면이나 전자 버튼에 직접 분사하지 마세요.',
        },
        {
          stepNumber: 3,
          title: '무압력 가벼운 닦기 및 자연 건조',
          instruction:
            '핸들, 기어 패널, 하이그로시, 스크린 순으로 힘 없이 부드럽게 닦으면 빠르게 자연 증발해 잔사 없이 마감됩니다.',
        },
      ],
      estimatedMinutes: 10,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-interiordetailer-1',
        title: 'Gyeon Q²M InteriorDetailer Official Specification',
        sourceType: 'manufacturer_spec',
        publisher: 'Gyeon Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGsn6Eif-9KIVFyz9CvWRbD8BCuC7yUKYFxvu6IcpWwUlf7g30YWfETL5xjy-I3a8Qhw63C_-09yCPI5ekYQindv7RaZPSy69pPcCrej4Km0bQN8ktIV9JC_yzCd6MgTO0=',
        verifiedAt: '2026-11-30',
        excerpt: '60% alcohol-based daily hygienic interior detailer safe on piano black, screens, and leather.',
      },
    ],
  },

  // 29d. P&S Xpress Interior Cleaner
  {
    id: 'ps-xpress-interior-cleaner',
    name: 'P&S Xpress Interior Cleaner',
    nameKo: '피앤에스 익스프레스 인테리어 클리너',
    brand: 'P&S',
    category: 'leather_interior',
    categoryLabelKo: '실내 전천후 가죽·트림 클리너',
    phLevel: 'pH ~8.5 (저자극 약알칼리)',
    keyFeatures: [
      '가죽·비건 시트·플라스틱·비닐·고무를 번들거림 없이 안전하게 세정하는 전천후 클리너',
      '비건 가죽의 선크림·화장품·음식물 오염을 빠르게 거품으로 분해',
      '원액(RTU)부터 1:1, 데일리 2:1/3:1 희석까지 뛰어난 가성비와 거품 세정력',
    ],
    priceRangeKrw: '19,000원 ~ 28,000원 (946ml)',
    imageUrl: '/products/ps-xpress-interior-cleaner.webp',
    paintToneFit: ['all'],
    paintMatchReason: '실내 전 부위에 잔여물과 끈적임 없이 가볍고 빠르게 오염을 제거하는 범용 인테리어 클리너입니다.',
    compatibleMaterials: [
      {
        materialId: 'leather',
        suitability: 'recommended',
        note: 'EV6·테슬라 비건 가죽 및 카니발 패밀리카 시트의 선크림·음료 오염 세정에 우수',
      },
      {
        materialId: 'trim-plastic',
        suitability: 'safe',
        note: '도어트림·대시보드·플라스틱 패널에 잔여 얼룩 없이 깔끔한 순정 매트 마감',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'gloss-paint',
        severity: 'critical',
        reason: '실내 내장재 전용 클리너로 외장 도장에 사용하지 마세요.',
      },
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason: '외장 무광 도장에 절대 사용 금지입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '실내 전천후 세정',
      sequenceOrder: 6,
      quickSteps: [
        '공식 권장 1:1(데일리 2:1~3:1) 또는 원액으로 폼/트리거 준비',
        '브러시나 타월에 분사해 부드럽게 거품 교반',
        '마르기 전에 깨끗한 마른 극세사 타월로 즉시 닦아내어 마무리',
      ],
      precautions: [
        '통풍 타공 시트에는 액체를 직접 붓지 말고 브러시/폼 보틀 활용',
        '세정제가 표면에서 마르기 전에 마른 타월로 닦아낼 것',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '공식 권장 희석 (1:1)',
          ratioText: '1:1 (물 1 : 원액 1)',
          type: 'ratio',
          ratioDenominator: 1,
          defaultWaterMl: 500,
          defaultProductMl: 500,
          note: '가죽·비닐·플라스틱 일상 및 중등도 오염에 최적화된 가성비 비율입니다.',
        },
        {
          method: '데일리 가벼운 유지관리 (3:1)',
          ratioText: '3:1 (물 3 : 원액 1)',
          type: 'ratio',
          ratioDenominator: 3,
          defaultWaterMl: 300,
          defaultProductMl: 100,
          note: '가벼운 먼지·손때 데일리 닦기용으로 2:1~3:1 희석도 널리 쓰입니다.',
        },
        {
          method: '강력 오염 원액 (RTU)',
          ratioText: '원액 사용 (RTU)',
          type: 'rtu',
          defaultWaterMl: 500,
          defaultProductMl: 500,
          note: '선크림 자국이나 심한 스커프 제거 시 원액 그대로 사용합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '인테리어 스크럽 닌자 패드 또는 부드러운 붓',
          role: '가벼운 거품 교반',
          reasonForMaterial: '가죽 주름과 플라스틱 엠보싱 속 오염을 빠르게 부유시킴',
        },
        {
          name: '깨끗한 극세사 타월 2장',
          role: '거품 및 오염물 즉시 닦기',
          reasonForMaterial: '잔여 계면활성제 없이 산뜻한 매트 마감 유지',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '용도별 희석 (1:1 / 3:1 / 원액)',
          instruction:
            '정제수를 사용해 1:1(데일리 3:1)로 희석하거나 심한 오염에는 원액을 준비합니다.',
        },
        {
          stepNumber: 2,
          title: '브러시·타월 분사 후 거품 교반',
          instruction:
            '브러시나 스크럽 패드에 분사한 뒤 시트·도어트림 표면을 부드럽게 문질러 거품을 냅니다.',
        },
        {
          stepNumber: 3,
          title: '마르기 전 마른 타월로 깔끔히 닦아내기',
          instruction:
            '거품이 마르기 전에 깨끗한 마른 극세사 타월로 오염과 함께 닦아내어 마무리합니다.',
        },
      ],
      estimatedMinutes: 20,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-xpress-1',
        title: 'P&S Xpress Interior Cleaner Official Specification',
        sourceType: 'manufacturer_spec',
        publisher: 'SharpTruck / P&S',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGDhNJD929Z7mR4H1M6I0ZLhmcsfcsDzbJwkK5_qV7zHo3MrnXxzqX-gf6Mb20Ld9C79QmPbkvwpwbFaKybKPWmZMZDrh-rn_brusy8vrCmLyNTRvnDctVf9CtCUbWXKgESRQrGFNu5Sgk_1C-hCltcnT-V6p7WodlinYbmvPxtOEROg9ZBgLI=',
        verifiedAt: '2026-11-30',
        excerpt: 'Safe on leather, vinyl, and plastic without greasy residue; RTU or 1:1 dilution.',
      },
      {
        id: 'src-prod-xpress-2',
        title: 'P&S Xpress Interior Cleaner Maintenance Dilution Thread',
        sourceType: 'community_forum',
        publisher: 'Reddit',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGivnv_cGrbbGdSkvt0D8mRJrdMQlqPm3pH2wcfft2NWbxe47FMo_ialdDNr1nrOBOJd1U8Pfdkl011K03n4N-dgoP5pn5xOd5M6CdQfkW93lxfUySXA4ouq17FEjcG2ziVB5Zqe_lGWPQoAD_8Acux0xyxx5Bhy3fWyxy-j_PNLvPkZ1Ra0pRsXs7JM1nBAXvpHIc=',
        verifiedAt: '2026-11-30',
        excerpt: 'Community consensus on 1:1 to 3:1 dilution with microfiber scrubber for vegan leather.',
      },
    ],
  },

  // 30. Soft99 Glaco Glass Compound Roll On & Ultra Glaco
  {
    id: 'soft99-glaco-compound-ultra-set',
    name: 'Soft99 Glaco Glass Compound Roll On & Ultra Glaco',
    nameKo: '소프트99 글라코 유막제거제 & 울트라 글라코 세트',
    brand: 'Soft99',
    category: 'glass_care',
    categoryLabelKo: '유막제거 & 초장기 발수코팅 세트',
    phLevel: '산화세륨 연마(유막제거) + 불소계(발수코팅)',
    keyFeatures: [
      '우천 시 고속 주행 시야 확보를 위한 국민 유막제거 + 12개월 초장기 발수코팅 조합',
      '1단계 컴파운드 롤온으로 묵은 유막·기존 코팅을 완전 제거해 와이퍼 떨림 예방',
      '2단계 불소계 Ultra Glaco 일체형 펠트로 빈틈없는 고내구 발수층 형성',
    ],
    priceRangeKrw: '24,000원 ~ 34,000원 (세트)',
    imageUrl: '/products/soft99-glaco-compound-ultra-set.jpg',
    paintToneFit: ['all'],
    paintMatchReason: '전면·측면 유리의 묵은 유막을 말끔히 벗겨낸 뒤 불소계 초발수 코팅으로 우천 시 시야를 확보합니다.',
    compatibleMaterials: [
      {
        materialId: 'glass',
        suitability: 'recommended',
        note: '전면·측면·후면·파노라마 외부 유리의 유막 제거와 12개월 발수 코팅에 최적',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'gloss-paint',
        severity: 'critical',
        reason: '산화세륨 연마제 및 불소 코팅제가 도장면에 닿으면 스크래치·얼룩을 유발하므로 외부 유리에만 시공하세요.',
      },
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason: '유리 연마제·발수제가 무광 도장에 닿으면 영구 광택 손상이 발생하므로 절대 접촉 금지입니다.',
      },
      {
        materialId: 'ppf',
        severity: 'critical',
        reason: '우레탄 PPF 필름이나 틴팅 필름(실내) 표면에 연마제·발수제를 절대 사용하지 마세요.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '실외 유리 전용 유막제거·발수코팅 제품입니다.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '유리 유막제거 + 불소 발수코팅 (2단계)',
      sequenceOrder: 7,
      quickSteps: [
        '1단계: 유리 세차 후 컴파운드 롤온으로 물이 평평(친수)해질 때까지 문지른 뒤 완전 헹굼·건조',
        '2단계: 물기 제로 상태에서 Ultra Glaco를 50×50cm씩 겹쳐 도포 후 5~10분 건조',
        '하얗게 마르면 마른 극세사 타월로 투명하게 버핑 후 최소 12시간 물기 접촉 금지',
      ],
      precautions: [
        '유막 제거(Glaco Compound) 없이 Ultra Glaco만 바르면 와이퍼 떨림 및 지속력 급락',
        'Ultra Glaco 시공 전 반드시 물기 제로 상태 유지 및 시공 후 12시간 물기 접촉 금지',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '원액 시공 (RTU · 일체형 펠트 어플리케이터)',
          ratioText: '원액 사용 (2단계 순차 시공)',
          type: 'rtu',
          defaultWaterMl: 100,
          defaultProductMl: 100,
          note: '1단계 컴파운드 롤온은 젖은/습한 유리, 2단계 울트라 글라코는 완전 건조 유리에 시공합니다.',
        },
      ],
      toolCombinations: [
        {
          name: '글라코 컴파운드 롤온 (1단계) + 울트라 글라코 (2단계)',
          role: '일체형 펠트 어플리케이터 시공',
          reasonForMaterial: '손에 약제를 묻히지 않고 유리 전체에 균일한 압력으로 유막 제거 및 코팅',
        },
        {
          name: '깨끗한 마른 극세사 타월 2장 이상',
          role: '건조 및 5~10분 후 하얀 잔사 버핑',
          reasonForMaterial: '선명한 전면 유리 시야 확보 및 줄무늬 방지',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: 'Phase 1: 유리 모래 세척 및 컴파운드 롤온 유막제거',
          instruction:
            '유리의 모래·먼지를 카샴푸로 씻은 뒤, 젖거나 약간 습한 유리에 Glaco Compound를 잘 흔들어 원형/왕복으로 문지릅니다. 물이 맺히지 않고 쫙 펴지는 친수 상태가 될 때까지 작업하세요.',
        },
        {
          stepNumber: 2,
          title: '유막제거제 완벽 헹굼 및 완전 건조',
          instruction:
            '고무 몰딩에 하얀 약제가 남지 않도록 물로 꼼꼼히 헹구고 물기 제로 상태까지 완전히 건조시킵니다.',
          caution: '물기가 조금이라도 남아 있으면 2단계 발수코팅이 하얗게 뭉칩니다.',
        },
        {
          stepNumber: 3,
          title: 'Phase 2: Ultra Glaco 빈틈없이 도포',
          instruction:
            '그늘·건조 환경에서 Ultra Glaco를 마른 유리에 50×50cm 구역별 겹치듯 빈틈없이 바릅니다.',
        },
        {
          stepNumber: 4,
          title: '5~10분 건조 → 버핑 → 12시간 경화',
          instruction:
            '5~10분 건조해 표면이 하얗게 마르면 마른 극세사 타월로 투명해질 때까지 닦아내고, 최소 12시간 동안 비·물기 접촉을 피합니다.',
        },
      ],
      estimatedMinutes: 35,
      difficulty: '중급',
    },
    sources: [
      {
        id: 'src-prod-glaco-1',
        title: 'Soft99 Ultra Glaco Official Application & 12h Cure Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'Soft99 Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFrfV9_yz58lQFiK0Qkyr5NE-3rNjVYNrjD_MOOobVGl5YaOBHSi1UmiDF97uKz4l7V0LdqJXxgZ47RbMgwRXps4bB5grZVddKUbAG1JviAXtWgXsI9p2E1MhiE4e8v-lfHnjsN3MxNLQzPDE0lyA==',
        verifiedAt: '2026-11-30',
        excerpt: '5-10 min dry time before buffing and 12 hours water-free curing requirement.',
      },
      {
        id: 'src-prod-glaco-2',
        title: 'Soft99 Glaco Glass Compound Roll On Prep Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'Soft99 Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHhuZqWP3PmCqfiTD15h9GtZ2yrGcEyo72ax8mpIxqJGBRINkZWtuqaLkosb22pmWQqWe7RbtcTDD13pFDPol39YeRmQhyI7NbYrg8KEbv9ijHvDhe2QHLIA3fX3BelSjxoCIIJUXf0NbzqZwK3iQ==',
        verifiedAt: '2026-11-30',
        excerpt: 'Polish until water stops beading (hydrophilic state) before rinsing.',
      },
      {
        id: 'src-prod-glaco-3',
        title: 'Glaco Compound & Ultra Glaco Step-by-Step Video Reference',
        sourceType: 'detailing_guide',
        publisher: 'YouTube',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGCQITWowN53HcYLKnmG7CeRzCHbbUDFMkwivPzlm27yTYfRIPvGMTTkv99-Kvo0XzjYCZzMJ484Di0EqM4PN5lKRq84DcnJDafIaYF4WX9hsGUl7PeEeKcEAa-JIGJ8tES',
        verifiedAt: '2026-11-30',
        excerpt: 'Visual demonstration of hydrophilic oil-film removal and streak-free buffing.',
      },
    ],
  },

  // 31. Gyeon Q²M Glass & Stoner Invisible Glass
  {
    id: 'gyeon-glass-stoner-invisible',
    name: 'Gyeon Q²M Glass & Stoner Invisible Glass',
    nameKo: '기온쿼츠 Q²M 글래스 & 스토너 인비저블 글래스',
    brand: 'Gyeon / Stoner',
    category: 'glass_care',
    categoryLabelKo: '무암모니아 틴팅 안전 유리 세정제',
    phLevel: '무암모니아 중성 (Ammonia-Free)',
    keyFeatures: [
      '암모니아·염료·비누 잔여물 무첨가로 실내 애프터마켓 틴팅(썬팅) 필름 100% 안전',
      '테슬라 대형 파노라마 글래스 루프 및 프레임리스 도어 유리의 무잔사 투명 세정',
      '빠른 증발력으로 한 번의 2타월 버핑만으로 맑은 시야 확보',
    ],
    priceRangeKrw: '14,000원 ~ 22,000원 (500ml)',
    imageUrl: '/products/gyeon-glass-stoner-invisible.png',
    paintToneFit: ['all'],
    paintMatchReason: '무암모니아 포뮬러로 전면 썬팅(틴팅) 필름 손상이나 보라색 변색 없이 맑고 투명한 유리 시야를 유지합니다.',
    compatibleMaterials: [
      {
        materialId: 'glass',
        suitability: 'recommended',
        note: '실내 썬팅 유리, 파노라마 글래스, 전면·측면 유리의 지문·유분·먼지를 잔사 없이 세정',
      },
    ],
    incompatibleMaterials: [
      {
        materialId: 'matte-paint',
        severity: 'critical',
        reason: '유리 전용 세정제이므로 외장 무광 도장에 분사하지 마세요.',
      },
      {
        materialId: 'leather',
        severity: 'critical',
        reason: '실내 유리 닦기 시 가죽 시트·대시보드에 비산되지 않도록 반드시 타월에 분사해 사용하세요.',
      },
    ],
    suitableVehicleSegments: ['sedan', 'suv', 'ev', 'rv', 'luxury'],
    usageSummary: {
      washStage: '실내·외 유리 무잔사 세정',
      sequenceOrder: 7,
      quickSteps: [
        '그늘에서 유리 표면 냉각 확인 및 섬유유연제 미사용 유리 타월 2장 준비',
        '1차 유리 타월에 제품 분사(실내는 직접 분사 금지) 후 오염·지문 닦아내기',
        '즉시 마른 2차 유리 타월로 잔여 습기 완벽 버핑',
      ],
      precautions: [
        '섬유유연제로 세탁한 타월 사용 금지(유리 표면에 뿌연 잔사 유발)',
        '직사광선·뜨거운 유리 시공 금지 및 실내는 대시보드 비산 방지를 위해 타월에 분사',
      ],
    },
    usageDetail: {
      dilutionRatios: [
        {
          method: '원액 분사 (RTU · 2타월 공법)',
          ratioText: '원액 사용 (희석 불필요)',
          type: 'rtu',
          defaultWaterMl: 500,
          defaultProductMl: 500,
          note: '실내 틴팅 유리는 반드시 타월에 분사해 닦습니다.',
        },
      ],
      toolCombinations: [
        {
          name: '유리 전용 와플/글래스 극세사 타월 2장',
          role: '1차 세정용 + 2차 마른 버핑용 분리',
          reasonForMaterial: '보풀과 물얼룩 없는 완벽한 유리 투명도 구현',
        },
      ],
      stepByStepGuide: [
        {
          stepNumber: 1,
          title: '그늘에서 유리 표면 온도 낮추기',
          instruction:
            '유리가 뜨거우면 세정제가 순식간에 증발해 얼룩이 남으므로 그늘에서 식힌 뒤 작업합니다.',
        },
        {
          stepNumber: 2,
          title: '1차 유리 타월에 분사 후 세정',
          instruction:
            '실내는 대시보드·가죽 비산을 막기 위해 1차 타월에 분사(실외는 직접 분사 가능)한 뒤 지문과 유막을 닦아냅니다.',
          caution: '섬유유연제 세탁 타월은 절대 사용하지 마세요.',
        },
        {
          stepNumber: 3,
          title: '2차 마른 유리 타월로 즉시 버핑',
          instruction:
            '세정제가 마르기 직전 깨끗하고 마른 2차 유리 타월로 잔여 습기를 완전히 닦아 투명하게 마무리합니다.',
        },
      ],
      estimatedMinutes: 10,
      difficulty: '초급',
    },
    sources: [
      {
        id: 'src-prod-glasscleaner-1',
        title: 'Gyeon Q²M Glass Official Tint-Safe Specification',
        sourceType: 'manufacturer_spec',
        publisher: 'Gyeon Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEWVYlidKIBH3jlwQw3ockQSL8LXEodye9okxNBA4QlThN-r_nM1m1-sb0oxynRI0EkglyzeW7aMlwBKVCYD3n5q-uacKsTSWogOPVvwFrgypBOMaHq',
        verifiedAt: '2026-11-30',
        excerpt: 'Ammonia-free streak-free cleaner safe for tinted windows and interior glass.',
      },
      {
        id: 'src-prod-glasscleaner-2',
        title: 'Stoner Invisible Glass Official Ammonia-Free Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'Stoner Car Care',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHQhNal95RZ_xkkugqOMBO4nfZT3RyJy1_selp3hbKsNa_m2M8x7hX03Fxe_fPlCMy_dcyyHScsahDg-89jJuAP_jL5HO01tONELhE6S6_1044_e9pRDhaM-ReYqpRq3bkTBIJVWg4KQza8eQc3PYSeQZh0cgFTLw==',
        verifiedAt: '2026-11-30',
        excerpt: 'Zero soaps, scents, or dyes; safe on aftermarket window tint and panoramic roofs.',
      },
    ],
  },
];
