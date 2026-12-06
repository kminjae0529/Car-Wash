import { DOMESTIC_M12_VEHICLES } from '@/data/vehicles-domestic-m12';
import { EXTRA_DOMESTIC_VEHICLES } from '@/data/vehicles-domestic-extra';
import { EXPANDED_ALL_VEHICLES } from '@/data/vehicles-expanded-all';
import { IMPORT_M13_VEHICLES } from '@/data/vehicles-import-m13';
import type { VehicleModel } from '@/types/wash';

const CORE_VEHICLE_MODELS: VehicleModel[] = [
  {
    id: 'hyundai-ioniq-5',
    brand: '현대자동차',
    modelNameKo: '아이오닉 5',
    modelNameEn: 'Hyundai IONIQ 5',
    generationOrCode: 'NE1',
    segment: 'ev',
    availableMaterials: [
      'gloss-paint',
      'matte-paint',
      'ppf',
      'leather',
      'trim-plastic',
      'wheels-tires',
      'glass',
    ],
    recommendedDefaultMaterial: 'gloss-paint',
    surfaceProfile: {
      paintSummary:
        '일반 유광 클리어코트(아틀라스 화이트, 사이버 그레이 등) 및 순정 무광 옵션(그래비티 골드 매트 / 슈팅스타 그레이 매트) 공존',
      trimSummary:
        '픽셀 라이트 아크릴/하이그로시 가니쉬, 무광/유광 하단 클래딩, 오토플러시 도어 핸들',
      interiorSummary:
        '친환경 가공 천연/인조 가죽 시트(밝은 그레이/다크 톤) 및 재활용 소재 대시보드·도어트림',
      wheelSummary: '공력(Aero) 디자인 다이아몬드 컷팅 알로이 휠 (19~20인치)',
    },
    vehicleCareNotes: [
      '그래비티 골드 매트 등 순정 무광 컬러 오너는 자동세차(브러시) 및 일반 왁스/물왁스를 절대 금지하고 Dr. Beasley’s·Meticulous Matte 등 무광 전용 논왁스 샴푸와 Q2M Cure Matte를 사용해야 합니다.',
      '픽셀 아크릴·하이그로시 가니쉬의 미세 스크래치와 밝은 그레이 실내 가죽의 청바지/의류 이염 예방 관리가 중요합니다.',
      '무광 도장 스톤칩·관리 스트레스 경감을 위해 출고 직후 스텔스(무광) PPF 시공 사례도 많습니다.',
    ],
    sources: [
      {
        id: 'src-veh-ioniq5-1',
        title: 'IONIQ 5 Matte Paint Care & OEM Kit Community Thread',
        sourceType: 'community_forum',
        publisher: 'Reddit r/Ioniq5',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFwHAEEUpzeIxx2wwVRYu_IIcyUnj_2gG9YcE24CefAHhbgU8jjFXg1xZETmOByWQddl04UD5X4YnXZDw5jBVjjLUC-vJQyPkxNpx69NvwST6eVyMKgqn7Mnlj6vqBSZHoD4O0I_35-zaQ0s8TwMw_kSqjav1TodmINetD-Tzk=',
        verifiedAt: '2026-11-30',
        excerpt:
          '아이오닉 5 무광 컬러의 Dr. Beasley’s OEM 케어 키트 활용 및 논왁스 손세차 논의.',
      },
      {
        id: 'src-veh-ioniq5-2',
        title: '현대 아이오닉 5 무광 컬러 및 실내 가죽 세차 관리 가이드',
        sourceType: 'detailing_guide',
        publisher: 'n09.co.kr',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHFrqyvZw8EzFh9hsc-Ifu90TWH59GDVNIsH91WgrPK7mg92Ovf-rXpYTA3-KC_2AgTDuYVrKJj2zi3Y1j_1gSPoeU50J_rTmpgfE_zY5abbyNaaKEk5VemxPQBsCo6IdrVO12oNajBWmG7IF_7kHHOqw==',
        verifiedAt: '2026-11-30',
        excerpt:
          '무광 도장 자동세차·왁스 금지 원칙과 순정 가죽·픽셀 가니쉬 관리 요령.',
      },
    ],
  },
  {
    id: 'hyundai-avante-cn7',
    brand: '현대자동차',
    modelNameKo: '아반떼 CN7',
    modelNameEn: 'Hyundai Avante CN7',
    generationOrCode: 'CN7',
    segment: 'sedan',
    availableMaterials: [
      'gloss-paint',
      'ppf',
      'leather',
      'trim-plastic',
      'wheels-tires',
      'glass',
    ],
    recommendedDefaultMaterial: 'gloss-paint',
    surfaceProfile: {
      paintSummary:
        '유광 클리어코트(아틀라스 화이트, 인텐스 블루, 사이버 그레이 등; 비교적 무르고 얇은 도장 특성)',
      trimSummary:
        '파라메트릭 다이나믹스 전면 그릴(하이그로시/무광) 및 하단 범퍼 무광 플라스틱 가니쉬',
      interiorSummary:
        '인조·천연 가죽 시트(모던 그레이·베이지 등 밝은 컬러 옵션 포함)와 센터콘솔·디스플레이 주변 피아노 블랙 하이그로시',
      wheelSummary: '알로이 / 다이아몬드 컷팅 휠',
    },
    vehicleCareNotes: [
      '아틀라스 화이트 등 밝은 도장면에서는 철분 낙진 점이 도드라지므로 주기적인 철분제거제(글로스브로 블러드아이언, CarPro IronX 등) 사용이 권장됩니다.',
      '실내 피아노 블랙 하이그로시 베젤과 센터콘솔은 먼지·지문·미세 스월마크가 쉽게 생겨 디테일링 붓과 초극세사·실내 디테일러로 관리합니다.',
      '모던 그레이·베이지 시트는 청바지 이염 방지를 위해 매트 가죽 코팅을 적용하면 관리가 수월합니다.',
    ],
    sources: [
      {
        id: 'src-veh-avante-1',
        title: '아반떼 CN7 외장 화이트 철분·실내 하이그로시 관리 정보',
        sourceType: 'detailing_guide',
        publisher: 'dkmall.net',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHN3qFBVkddpzEqGaow3x84R8h77PQSOWvdXLeW7rUGwQfpRpxtqu9zLokH4eL5DSwgtmOd_e8KxBoes44v1r45vAyOJwxQy5pbeHDivLhqGpBuEWUoeyVkWADlNMbwpuLFy94Gvqo7hywzY2c53A0QFAooxIbZuQG4VAJEemnetPykXAYAQev4hkNb7KJ4ceR-NxLv8jmmDYUzNu22jGvxsOk6rDqzzErWbFBAmCd1SIZ7HjILyQQaDnMeyQe7uMcJgQ4YsClijeLyI8MgLL71L18VOJ_48Ocw_XTAc5M0sM29wKW_1R6-0AD18I1XcKFBiA6Jr0BqYzoRMgE67Rd0wFnrYTRfsNVQa8zivrHtg0o6LU7Xt21Ibynljhm762gN302rKWN_0GdqewTwa4mPEDjKgBno76AWt_InMSn5hcCYzF-xf5IFf8XO',
        verifiedAt: '2026-11-30',
        excerpt:
          '아반떼 CN7의 도장 철분 낙진 관리, 밝은 시트 이염 및 하이그로시 케어 포인트.',
      },
      {
        id: 'src-veh-avante-2',
        title: '아반떼 CN7 세차 루틴 및 추천 용품 리뷰',
        sourceType: 'review_aggregation',
        publisher: 'YouTube',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQF9EZ6qS4XWtjoOr8gRDClr71_dkJtca1FRhkIc2UNs4x178d8ATxFSOGXncfvHxNWh02MkG1_-ehvDplnKAHs8NMvqn2ZI2Jd6__7QzacfdWciHW9P4SboDHAxT2PvZfw=',
        verifiedAt: '2026-11-30',
        excerpt:
          '아반떼 CN7 오너들의 가성비 카샴푸·물왁스·실내 관리 실사용 루틴.',
      },
    ],
  },
  {
    id: 'hyundai-grandeur-gn7',
    brand: '현대자동차',
    modelNameKo: '그랜저 GN7',
    modelNameEn: 'Hyundai Grandeur GN7',
    generationOrCode: 'GN7',
    segment: 'sedan',
    availableMaterials: [
      'gloss-paint',
      'matte-paint',
      'ppf',
      'leather',
      'trim-plastic',
      'wheels-tires',
      'glass',
    ],
    recommendedDefaultMaterial: 'gloss-paint',
    surfaceProfile: {
      paintSummary:
        '유광 클리어코트 (어비스 블랙 펄, 세레니티 화이트 펄, 유기 브론즈 메탈릭 등) 및 순정 무광 옵션(녹턴 그레이 매트·유기 브론즈 매트)',
      trimSummary:
        '전면 파라메트릭 패턴 그릴 및 프레임리스 도어 주변 대형 하이그로시 B/C필러',
      interiorSummary:
        '나파가죽 시트(통풍 타공 포함, 인디고·브라운·베이지 등 고급 컬러)와 광범위한 피아노 블랙 하이그로시 센터콘솔·공조 터치 패널',
      wheelSummary: '대구경 멀티스포크 / 캘리그래피 전용 알로이 휠',
    },
    vehicleCareNotes: [
      '녹턴 그레이 매트·유기 브론즈 매트 등 순정 무광 컬러 차량은 자동세차·일반 왁스·부분 폴리싱을 금지하고 무광 전용 논왁스 샴푸와 무광 실런트로 관리해야 합니다.',
      '부드러운 통풍 타공 나파가죽은 유분 번들거림과 청바지 이염에 취약하며, 타공 구멍으로 액체가 스며들지 않도록 폼 타입 가죽 클리너를 브러시에 덜어 직선으로 닦아야 합니다.',
      '센터콘솔·공조 패널·도어 B/C필러 등 광범위한 피아노 블랙 하이그로시는 마른 극세사 접촉을 피하고 실내 디테일러와 초극세사 타월(또는 실내 PPF)로 보호하는 것이 좋습니다.',
    ],
    sources: [
      {
        id: 'src-veh-gn7-1',
        title: '그랜저 GN7 나파가죽 & 하이그로시 실내 관리 오너 리포트',
        sourceType: 'community_forum',
        publisher: 'Tistory',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGYpdtwXX5FvG1iHROR9go1GWuS761L9UCVMqX8nwibMJwW1jKWUnDXLB0tR5iBGhCejxRYlp0K_-wIRBUYLBRL_8TaUQfs-p1YJ8GMAPu0lgjye1f3DpXnEI0z1GReXJKLF3Qox-C4-nhOheIJxg_CtJYgutouLoHLNEPUMdZfsIRZB-cIqpF1zOJ-Y1iBpyHxg21U24oFeJFfaNK-Lnze_R-HYsUDWSujOZH7m7j8nTi8vNae0K8=',
        verifiedAt: '2026-11-30',
        excerpt:
          '그랜저 GN7 통풍 나파가죽 매트 질감 유지법과 피아노 블랙 하이그로시 스크래치 방지 팁.',
      },
    ],
  },
  {
    id: 'hyundai-santafe-mx5',
    brand: '현대자동차',
    modelNameKo: '싼타페 MX5',
    modelNameEn: 'Hyundai Santa Fe MX5',
    generationOrCode: 'MX5',
    segment: 'suv',
    availableMaterials: [
      'gloss-paint',
      'matte-paint',
      'ppf',
      'leather',
      'trim-plastic',
      'wheels-tires',
      'glass',
    ],
    recommendedDefaultMaterial: 'gloss-paint',
    surfaceProfile: {
      paintSummary:
        '유광 클리어코트 및 일부 트림/컬러 순정 무광 옵션(얼씨 브라스 매트 등) 적용',
      trimSummary:
        '전·측·후면 광범위한 블랙 하이그로시 B/C필러 및 무광 플라스틱 휠 아치 클래딩·하단 가니쉬',
      interiorSummary: '천연/나파가죽 또는 인조가죽 2·3열 대형 패밀리 시트',
      wheelSummary: '각진 디자인의 20~21인치 알로이/블랙 휠',
    },
    vehicleCareNotes: [
      '넓고 평평한 박스형 도장 면적과 높은 루프 구조 때문에 워터스팟 방지를 위한 대형 트위스트 드라잉 타월과 작업성 빠른 스프레이/습식 실런트 활용도가 높습니다.',
      '하단 무광 플라스틱 휠 아치 클래딩에 일반 도장용 왁스나 유분이 묻으면 하얀 백화 얼룩이 발생하며, 매직블록(멜라민 스펀지) 사용은 절대 금지입니다.',
      '얼씨 브라스 매트 등 무광 옵션 차량은 무광 전용 논왁스 샴푸·실런트를 엄격히 구분해 사용해야 합니다.',
    ],
    sources: [
      {
        id: 'src-veh-mx5-1',
        title: '싼타페 MX5 블랙 하이그로시 필러 & 클래딩 세차 관리',
        sourceType: 'community_forum',
        publisher: 'Tistory',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHq7ZMRpvNrgVwzkV4tu5gPtRnQcQaR38OiGKP0U8hIdrqJXF3297wDamR9pyRSJQ4ZGJdXK-9Ym54FvF4uqfGtv6wuLo2JHbZvMfV1EvWXakjqJws=',
        verifiedAt: '2026-11-30',
        excerpt:
          '싼타페 MX5의 넓은 하이그로시 B/C필러 및 루프 드라잉, 클래딩 보호 사례.',
      },
      {
        id: 'src-veh-mx5-2',
        title: 'SUV 무광 플라스틱 가니쉬 백화 예방 및 드레싱 가이드',
        sourceType: 'detailing_guide',
        publisher: 'Blogspot',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEd8bvyMmL7skBuCQbsm5i5MMxhXmdE5RKwpsL3_nsE8NsthgD9fg9N2u51gyHlWYaAH65MXE6J2qVEHAQRJ0VPcIvckugXGg3RlwncJC49HD2P699yOe3oKS_SuGlR962kGCs=',
        verifiedAt: '2026-11-30',
        excerpt:
          '무광 플라스틱 클래딩의 백화 원인과 수성 드레싱(CarPro Perl 등) 관리법.',
      },
    ],
  },
  {
    id: 'kia-sorento-mq4',
    brand: '기아',
    modelNameKo: '쏘렌토 MQ4',
    modelNameEn: 'Kia Sorento MQ4',
    generationOrCode: 'MQ4',
    segment: 'suv',
    availableMaterials: [
      'gloss-paint',
      'ppf',
      'leather',
      'trim-plastic',
      'wheels-tires',
      'glass',
    ],
    recommendedDefaultMaterial: 'gloss-paint',
    surfaceProfile: {
      paintSummary:
        '유광 클리어코트 (스노우 화이트 펄, 인터스텔라 그레이, 오로라 블랙 펄 등)',
      trimSummary:
        '전면 호랑이코 라디에이터 그릴, 블랙 하이그로시 B/C필러, 하단 무광 플라스틱 가니쉬',
      interiorSummary:
        '퀼팅 나파가죽·천연/인조 가죽(새들 브라운, 올리브 브라운 등) 및 센터콘솔 하이그로시',
      wheelSummary: '18~20인치 다이아몬드 컷팅 알로이 휠',
    },
    vehicleCareNotes: [
      'SUV 특성상 하부 로드 필름과 벌레 사체 부착량이 많아 본세차 전 스노우폼 프리워시(Gsf 또는 Touch-Less)로 오염을 충분히 불려내는 과정이 중요합니다.',
      '도장 면적이 넓어 고체왁스보다 작업 속도가 빠른 스프레이 물왁스(더클래스 불렛)나 습식 코팅제(Q2M WetCoat) 선호도가 높습니다.',
      '하단 무광 플라스틱 가니쉬 백화 방지와 블랙 하이그로시 스크래치 예방에 유의해야 합니다.',
    ],
    sources: [
      {
        id: 'src-veh-mq4-1',
        title: 'SUV/쏘렌토 프리워시 및 무광 가니쉬 드레싱 가이드',
        sourceType: 'detailing_guide',
        publisher: 'CarPro Korea',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGfQvp_jR3ZCwEn9Or8TNmD_trXswMzQHWditZJ7qfZm43FrHxC4LiqMVhCU3BO-wl7jA5BOtYFAhNr4vX43AaZf11GxKO_tJwRRrHi2BWaJZR8BPQF75iQzM7ILhzxgvec5RsjA1xQEmBE8SGDpXdsexre8GbD1JLJKo2-rYTxjFHBoUqKNg==',
        verifiedAt: '2026-11-30',
        excerpt:
          '쏘렌토 등 패밀리 SUV의 로드 필름 프리워시와 외장 플라스틱 트림 보호 요령.',
      },
      {
        id: 'src-veh-mq4-2',
        title: '패밀리 SUV/RV 인기 물왁스·세차 용품 비교',
        sourceType: 'review_aggregation',
        publisher: 'horsecar.co.kr',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGFqwpGrsZArp7RAuf70-WvyWxVMz5jNhRT3mT-wci06Bpq9m7ceD-bEznD4fHxGn7i2u-tSwh-eH5HEi_7Ru1l54DDu-d39ctUJQSmTOzm9crPZnmwTZ99YsyWXOdFEXtGmTCVfZaobcGM2C7QhOoPERup2cKS',
        verifiedAt: '2026-11-30',
        excerpt:
          '넓은 차체의 작업성을 고려한 스프레이 물왁스·대형 드라잉 타월 선호 분석.',
      },
    ],
  },
  {
    id: 'kia-ev6',
    brand: '기아',
    modelNameKo: 'EV6',
    modelNameEn: 'Kia EV6',
    generationOrCode: 'CV',
    segment: 'ev',
    availableMaterials: [
      'gloss-paint',
      'matte-paint',
      'ppf',
      'leather',
      'alcantara',
      'trim-plastic',
      'wheels-tires',
      'glass',
    ],
    recommendedDefaultMaterial: 'gloss-paint',
    surfaceProfile: {
      paintSummary:
        '일반 유광 클리어코트 및 문스케이프 매트 그레이(Moonscape Matte Gray) 순정 무광 옵션',
      trimSummary:
        '블랙 하이그로시 사이드 미러·로커 패널·필러 및 일체형 LED 리어 램프 클러스터',
      interiorSummary:
        '비건(합성 폴리우레탄) 가죽 볼스터와 마이크로파이버 스웨이드(알칸타라 유사) 시트 인서트(GT-Line 등)',
      wheelSummary: '19~21인치 공력/GT 다이아몬드 컷팅 휠',
    },
    vehicleCareNotes: [
      '문스케이프 매트 그레이 무광 옵션 차량은 일반 왁스·물왁스·글로스 샴푸 사용 시 영구적인 광택 얼룩이 남으므로 무광 전용 샴푸와 Q2M Cure Matte만 사용해야 합니다.',
      'GT-Line 등의 스웨이드(알칸타라) 인서트는 액체를 직접 뿌리거나 거칠게 문지르면 털이 눕고 얼룩이 남으므로, 전용 클리너를 타월에 묻혀 두드리듯 닦은 뒤 건조 후 결을 빗어주어야 합니다.',
      '비건 가죽 볼스터는 선크림·화장품·알코올에 변색되기 쉬워 순한 실내 클리너로 자주 닦아줍니다.',
    ],
    sources: [
      {
        id: 'src-veh-ev6-1',
        title: 'Kia EV6 Moonscape Matte Finish & Interior Official Care Manual',
        sourceType: 'manufacturer_spec',
        publisher: 'Kia Canada',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGhP9nG6mhV5ipObJzKqoMYRayb_kfQJFCr-8fVy54Yj92IOOBk4kXuqOZvVUp5YpWXvcLDztsKgBffDbloqyFhIV71ad0CBI7juUdD-UJZMG2ivJ-MZ1HzBiAg9u2JxeMt7l-gBLAKuoMK2Uog3a7guOUWodw4roJtiNM1ag8JLsg8MZLXEOdSgWWAUkgbtcWsvmFAiz0VywnECLZyeT7O7rsEAAfeZsQK4LRSBpuN4vDAkVJTrIrOwXrgVFvbs8VDKissactA_0vzgxDSZyg=',
        verifiedAt: '2026-11-30',
        excerpt:
          '기아 EV6 무광 도장 전용 세차 수칙과 자동 브러시 세차·왁스 금지 안내.',
      },
      {
        id: 'src-veh-ev6-2',
        title: 'Kia Vegan Leather & Suede Seat Maintenance Notice',
        sourceType: 'manufacturer_spec',
        publisher: 'Kia Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEaaR0Agy6ZkVW9FtAO5OuF8cZmb7i1bQ3SwFuIBArfK3QX6KwD5ao-79wWlsD6hptUH5NyRywVEhuQW2kYe88K2n21E28y2gmaCpJ1vVPxk6iJsW_ENzLYkMaikuKW-D95FgEkMf3yW7DSr5H43nNOeEWe99Sa48dLU9Jp8hDSGjrZ3A_YTKICwl8P_A==',
        verifiedAt: '2026-11-30',
        excerpt:
          '기아 비건 가죽과 스웨이드 인서트의 선크림·알코올 변색 주의 및 저자극 세정 가이드.',
      },
    ],
  },
  {
    id: 'kia-carnival-ka4',
    brand: '기아',
    modelNameKo: '카니발 KA4',
    modelNameEn: 'Kia Carnival KA4',
    generationOrCode: 'KA4',
    segment: 'rv',
    availableMaterials: [
      'gloss-paint',
      'ppf',
      'leather',
      'trim-plastic',
      'wheels-tires',
      'glass',
    ],
    recommendedDefaultMaterial: 'gloss-paint',
    surfaceProfile: {
      paintSummary:
        '유광 클리어코트 (스노우 화이트 펄, 오로라 블랙 펄 등 대형 패널)',
      trimSummary:
        '넓은 C필러/D필러 장식 가니쉬, 블랙 하이그로시 몰딩 및 하단 무광 플라스틱 트림',
      interiorSummary:
        '천연·인조 가죽 7~9인승 다인승 시트(베이지·토프·새들 브라운 등) 및 가족 탑승에 따른 카페트·도어트림 잦은 오염',
      wheelSummary: '18~19인치 알로이 휠',
    },
    vehicleCareNotes: [
      '세단 대비 압도적으로 넓은 도장 면적과 높은 루프 때문에 습식 코팅제(Q2M WetCoat)나 작업성 좋은 스프레이 물왁스(더클래스 불렛), 대형 트위스트 드라잉 타월이 시간 단축의 핵심입니다.',
      '가족·어린이 탑승 빈도가 높아 2·3열 시트 음식물·음료·스커프 오염을 수시로 닦아낼 수 있는 P&S Xpress 같은 전천후 실내 클리너 활용이 높습니다.',
    ],
    sources: [
      {
        id: 'src-veh-ka4-1',
        title: '카니발 KA4 등 대형 RV 물왁스·드라잉 효율 비교',
        sourceType: 'review_aggregation',
        publisher: 'horsecar.co.kr',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGFqwpGrsZArp7RAuf70-WvyWxVMz5jNhRT3mT-wci06Bpq9m7ceD-bEznD4fHxGn7i2u-tSwh-eH5HEi_7Ru1l54DDu-d39ctUJQSmTOzm9crPZnmwTZ99YsyWXOdFEXtGmTCVfZaobcGM2C7QhOoPERup2cKS',
        verifiedAt: '2026-11-30',
        excerpt:
          '대형 RV 오너들의 스프레이 코팅제 및 대형 드라잉 타월 선호도 정리.',
      },
      {
        id: 'src-veh-ka4-2',
        title: '패밀리카 카니발 실내·외장 세차용품 추천 목록',
        sourceType: 'community_forum',
        publisher: 'saealnam.com',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHDsuMbsaQmO08HRC2AFh-2Fh0kTSbrQUf9n58wIDH-PKhJMZCeDPno1xgnpN2bPCdH9dsux1TlQYYhPvv_Se9oPaHhVYx-IwLW0CAvvPdUDZob2U9Gi1x9m4bxFydwBu8B4A0SewVdQY4OPY9GK7MhFM41K6XBHxzlb-JBx676EvekXogP4MkcoAJNKWIvL8c=',
        verifiedAt: '2026-11-30',
        excerpt:
          '넓은 차체를 위한 스노우폼 프리워시, 고윤활 샴푸 및 패밀리 실내 세정 관리 팁.',
      },
    ],
  },
  {
    id: 'genesis-g80',
    brand: '제네시스',
    modelNameKo: 'G80',
    modelNameEn: 'Genesis G80',
    generationOrCode: 'RG3',
    segment: 'luxury',
    availableMaterials: [
      'gloss-paint',
      'matte-paint',
      'ppf',
      'leather',
      'alcantara',
      'trim-plastic',
      'wheels-tires',
      'glass',
    ],
    recommendedDefaultMaterial: 'gloss-paint',
    surfaceProfile: {
      paintSummary:
        '고급 유광 클리어코트 및 순정 무광 옵션(마칼루 그레이 매트, 마테호른 화이트, 베르비에 화이트 등)',
      trimSummary:
        '지-매트릭스 대형 크롬/다크 크롬 그릴 및 하이그로시 윈도우 몰딩',
      interiorSummary:
        '프라임 나파가죽(바닐라 베이지·하바나 브라운 등 밝은 컬러 비중 높음), 스웨이드/알칸타라 헤드라이너, 피아노 블랙 및 오픈포어 리얼우드 트림',
      wheelSummary: '19~20인치 스퍼터링 / 다이아몬드 컷팅 휠',
    },
    vehicleCareNotes: [
      '무광 옵션 차량은 자동세차·일반 왁스·부분 폴리싱이 절대 금지되며, 스톤칩 보수 난이도 때문에 출고 직후 무광(스텔스) PPF나 무광 전용 세라믹 코팅 시공 사례가 매우 많습니다.',
      '바닐라 베이지 등 밝은 나파가죽은 청바지 이염·주름 오염 관리가 필수이며, 통풍 타공 구멍에 액체가 들어가지 않도록 폼 타입 가죽 클리너와 레더코트/쉴드를 권장합니다.',
    ],
    sources: [
      {
        id: 'src-veh-g80-1',
        title: 'Genesis Official Matte & Prime Nappa Leather Care Guide',
        sourceType: 'manufacturer_spec',
        publisher: 'Genesis Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEqCXkLGgODJQnKTSHwVYlFkRH0NGzFk6Gs5PXqSHL7UoNfonQVaOQl71lU5OtfHB9NQIIkAuv_xceNi1Qq3-LY32uCABZJnWTO2mnTl-y9j1Swc4iRJ0F3n9fbGF8rCVuFx-nDrHI-uJn3SdcVijCRzwq1lpDLkvbzwiOgCTycTPOgReqsvgZIfHsD9Xin0geYpK6SCZpQSBn3LFSGqwRvIHfH1GzAt5UVb3B3IOmmSjDTEjHwqXl-tzg-8l8Z4dep8Qgg',
        verifiedAt: '2026-11-30',
        excerpt:
          '제네시스 G80 무광 도장 전용 세차 수칙과 나파가죽·리얼우드 실내 관리 지침.',
      },
      {
        id: 'src-veh-g80-2',
        title: 'Genesis G80 Matte Paint & Beige Interior Community Discussion',
        sourceType: 'community_forum',
        publisher: 'Reddit r/GenesisMotors',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGuHmWQ2GJe57cWjUnV06guK8kXR99U8QA8Py9_-P6A1JG1P7IoaWGZC9qIQrBPrNPM4Fvcr8MVaOyN0sH0T3TKvpIN-qo1X-qeM85oTgxqBGE2PHrDxW-4ICG0GSu7DsKgafSU2sChhs8WzJpHORnHU4nOXeYoj_7xBJiXuvGqZYeq8pg7-MA36ykXxRN1qlbYiXdkMlOwy18w',
        verifiedAt: '2026-11-30',
        excerpt:
          'G80 오너들의 스텔스 PPF·무광 전용 샴푸 선택 및 밝은 나파가죽 이염 방어 경험.',
      },
    ],
  },
  {
    id: 'genesis-gv70',
    brand: '제네시스',
    modelNameKo: 'GV70',
    modelNameEn: 'Genesis GV70',
    generationOrCode: 'JK1',
    segment: 'luxury',
    availableMaterials: [
      'gloss-paint',
      'matte-paint',
      'ppf',
      'leather',
      'alcantara',
      'trim-plastic',
      'wheels-tires',
      'glass',
    ],
    recommendedDefaultMaterial: 'gloss-paint',
    surfaceProfile: {
      paintSummary:
        '유광 클리어코트 및 순정 무광 옵션(마칼루 그레이 매트, 마테호른 화이트 등)',
      trimSummary: '지-매트릭스 그릴, 하이그로시 B/C필러 및 윈도우 라인',
      interiorSummary:
        '나파가죽 / 스웨이드 콤비 시트(스포츠 패키지 알칸타라·스웨이드 포함) 및 타원형 하이그로시 공조/기어 패널',
      wheelSummary: '19~21인치 5-스포크 / 지-매트릭스 다이아몬드 컷팅 휠',
    },
    vehicleCareNotes: [
      '무광 외장 옵션 선택 시 Dr. Beasley’s Matte Body Wash나 Q2M Cure Matte 등 논왁스 전용 케미컬 및 스텔스 PPF 관리가 필수입니다.',
      '스포츠 패키지의 스웨이드/알칸타라 볼스터는 땀·유분 뭉침을 방지하기 위해 전용 클리너로 가볍게 세정하고 건조 후 결을 살려야 합니다.',
      '타원형 하이그로시 패널과 밝은 나파가죽은 지문·스크래치·이염 방지를 위해 실내 디테일러와 매트 가죽 코팅 조합이 인기입니다.',
    ],
    sources: [
      {
        id: 'src-veh-gv70-1',
        title: 'Genesis GV70 Matte & Sport Suede Owner Maintenance Thread',
        sourceType: 'community_forum',
        publisher: 'Reddit r/GenesisMotors',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHWzvYJTO_WKo2bZD5JT-s_DmPt6aAg6sjwktMy4eVwSZWLG0pqZieD6saYMUZzJhqMMUQYv3prlEwj_antXyvZjJrWXgsTcGxl-hbQJx23VEvdZGNbebcC7rMbjP_A3DSCjQKpBgdZ1QFHEPPntG786I19UXh5PKP-ybEIr2m_Ua_rEQo7w38F4vwq-A8080scQw==',
        verifiedAt: '2026-11-30',
        excerpt:
          'GV70 무광 모델 및 나파/스웨이드 콤비 시트 오너들의 추천 세차용품 사례.',
      },
      {
        id: 'src-veh-gv70-2',
        title: 'Genesis GV70 Exterior & Interior Surface Care Specification',
        sourceType: 'manufacturer_spec',
        publisher: 'Genesis Official',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFptcUcTyCEk085JiecXmQ3aZDweXcC8H1TkKsI48u-uOWkb3jtMyZqNyYKrBQs2-YRw4SWh3uPSJlHGO_sn4g-Mz0_jhSkVcEbuAJNh_xxmHtZmKxOOyCf5KMLlMlOWaNn4eHVMWe7gfnC2ljDapdO2Ru4EslpNRyjQ0TuZNG_nUSB2Ou-6WsXLpsn4df_',
        verifiedAt: '2026-11-30',
        excerpt:
          '제네시스 GV70 도장·가죽·알칸타라·하이그로시 트림 취급 주의사항.',
      },
    ],
  },
  {
    id: 'tesla-model-y',
    brand: '테슬라',
    modelNameKo: '모델 Y',
    modelNameEn: 'Tesla Model Y',
    generationOrCode: 'Model Y / 3',
    segment: 'ev',
    availableMaterials: [
      'gloss-paint',
      'ppf',
      'leather',
      'alcantara',
      'trim-plastic',
      'wheels-tires',
      'glass',
    ],
    recommendedDefaultMaterial: 'gloss-paint',
    surfaceProfile: {
      paintSummary:
        '유광 수성 도장(펄 화이트 멀티코트, 솔리드 블랙 등; 도막이 얇고 무른 편으로 전체·프론트 PPF 시공률 매우 높음)',
      trimSummary:
        '무광 블랙 몰딩(리프레시 이후) 또는 크롬/하이그로시 트림, 대형 파노라마 글래스 루프 및 프레임리스 도어 유리',
      interiorSummary:
        '비건(합성 우레탄) 가죽 시트(화이트 시트 옵션 비중 높음), 스웨이드 도어트림(일부 트림), 미니멀 센터 스크린',
      wheelSummary: '제미니 / 인덕션 / 노바 휠 (에어로 커버 탈착 내부 오염 관리 필요)',
    },
    vehicleCareNotes: [
      '화이트 비건 가죽 시트는 청바지 이염과 선크림 얼룩에 민감해 출고 직후 Gyeon Q2 LeatherCoat 등으로 보호 코팅을 시공하고, 강알코올·아세톤 사용을 피해야 합니다.',
      '대형 파노라마 글래스 루프와 프레임리스 도어 유리는 틴팅 필름 보호를 위해 반드시 무암모니아 유리세정제(Gyeon Q2M Glass, Stoner Invisible Glass)를 사용합니다.',
      '도막이 얇아 스월마크 방지를 위한 고윤활 샴푸, PPF 전용 샴푸, 아파트 지하주차장용 린스리스 워시(ONR) 수요가 매우 높으며 자동세차 시 세차 모드 설정이 필수입니다.',
    ],
    sources: [
      {
        id: 'src-veh-modely-1',
        title: 'Tesla Model Y White Vegan Seat & ONR Wash Consensus',
        sourceType: 'community_forum',
        publisher: 'Reddit r/TeslaModelY',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGvWYhK07Y07v3OG6xN4GZSehzfBgNDlhvBpx5JrTMy0vX7Kps4IWvYWKLZlVRbESkeezL_MbTQgveVyoBQZROOZ0bha4oMP8pMjP_m7LQgiEaYjcgR_-u6lXuXzjxCY1ewykygFW9-_RgGGbRV0AdK8BPAOD0FddYcMbCfHzHwnH91xotpeyJSi7tzXxpYTaBELmOS',
        verifiedAt: '2026-11-30',
        excerpt:
          '테슬라 모델 Y 오너들의 ONR 린스리스 워시, 화이트 비건 시트 보호 및 PPF 세차 팁.',
      },
      {
        id: 'src-veh-modely-2',
        title: 'Tesla Paint Thickness, PPF & Panorama Glass Care Thread',
        sourceType: 'community_forum',
        publisher: 'Reddit',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHjFY1VrBwm4u7dA8abarWvWnG-3isxgEnC6SJGOdU9p2bhFqfer2HAf2d-1tNn42ieLEl8vGhrwUEJasKXO_oAvBPmbWdNWj8n9hxz7sBeNFUvC7UgOFkLPFTf9Dae8EDtmUzglbDx4z-XO3qQL_AizOWkSeH1eH-0svm2PJZj01Tw3QfUsaLA3tmb6MNkaCVzNjqYEvAOAM8=',
        verifiedAt: '2026-11-30',
        excerpt:
          '얇은 수성 도장과 파노라마 글래스 루프·비건 인테리어의 안전한 케미컬 선택 가이드.',
      },
    ],
  },
  {
    id: 'bmw-5-series',
    brand: 'BMW',
    modelNameKo: '5시리즈',
    modelNameEn: 'BMW 5 Series',
    generationOrCode: 'G60',
    segment: 'luxury',
    availableMaterials: [
      'gloss-paint',
      'matte-paint',
      'ppf',
      'leather',
      'alcantara',
      'trim-plastic',
      'wheels-tires',
      'glass',
    ],
    recommendedDefaultMaterial: 'gloss-paint',
    surfaceProfile: {
      paintSummary:
        '고경도 유럽식 유광 클리어코트 (알파인 화이트, 블랙 사파이어, 브루클린 그레이 등; 프로즌/매트 인디비주얼 옵션 포함)',
      trimSummary:
        'M 스포츠 섀도우라인 블랙 하이그로시 윈도우 몰딩 및 키드니 그릴 서라운드',
      interiorSummary:
        '센사핀(비건) / 베르나스카 / 메리노 천연가죽, 일부 M 스포츠/인디비주얼 알칸타라 트림, 커브드 디스플레이·크리스탈/하이그로시 트림',
      wheelSummary:
        '다량의 브레이크 분진이 발생하는 M 스포츠 다이아몬드 컷팅 / 블랙 알로이 휠',
    },
    vehicleCareNotes: [
      '독일차 특유의 고성능 브레이크 패드로 인한 다량의 철분 분진 고착이 1순위 고민이므로, 반드시 휠을 식힌 뒤 비산성 철분 반응형 휠 클리너(Sonax Wheel Cleaner Full Effect, P&S Brake Buster)와 휠 브러시로 세정합니다.',
      'M 스포츠 섀도우라인 블랙 하이그로시 몰딩의 워터스팟과 미세 스월 방지를 위해 pH 중성 샴푸와 부드러운 버핑이 필요합니다.',
      '밝은 시트(시에나 브라운·모카·스모크 화이트 등)는 Colourlock 또는 Gyeon 가죽 케어 세트로 매트한 질감과 이염 방지를 유지합니다.',
    ],
    sources: [
      {
        id: 'src-veh-bmw5-1',
        title: 'BMW 5시리즈 / 독일차 브레이크 분진 및 휠·가죽 관리 가이드',
        sourceType: 'detailing_guide',
        publisher: 'Tistory',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQH7Gxalp-Jc5R5Zzh5lV1jLjPuEwaS8LmXE6MQzwE3qCb41vOz1IE_TngP8nnsnp01IRj5jYgmEbfUanIVPkcoM1FCLc_5rzcjeOh5_kiL9SuH-D_AzNN92BbWR2Rehfm5ROmEnfctdmrBoChiZrdaCcg1vkk1ePuJxHsliUWxN7KvNpgSVBkPH3ci6ee14-Rj9uKBfJh81FX3OhnMWrKplSlzN1-yhJhkL7-F8LhA781qpYqdDFPKv8MFvOQl0kTYoU_JyvT9gBpvcaRBzk27IsjREMPWbWtv9NfVhDy-ZqL_4ULlyyrCAAMWTOyNy6FgIfKQvnDn8o0yf0Dzd7C8fI1e-k-Wu1cD4WzMIBgvN42_VHAFbzmEFSA9trjY0-H1WBv8i8su1BczQ2t-1Gu4R5ZY3y02qdYHG6L4rpMt4l8jg7-QV20hEFLXQgZdfeshvy4f33GbSWFFQw2VutEJer2yH-Dyn1-cjOWkDphdKkU4Mrf_6aQDvDBuNJOXfFYvRqwMXK3VbAP8Rrd6i-GmJttI0gD3vccFKmnPL8A==',
        verifiedAt: '2026-11-30',
        excerpt:
          'BMW·벤츠 차량의 브레이크 철분 분진 제거 및 섀도우라인·가죽 시트 세정 기준.',
      },
      {
        id: 'src-veh-bmw5-2',
        title: 'BMW 5시리즈 세차 루틴 및 브레이크 분진 제거 리뷰',
        sourceType: 'review_aggregation',
        publisher: 'YouTube',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFcrlA9AA4KEZgHE3nSDMVj8UxBF5RgFtk0i7kIAedckXE0a5e7-y87u--NoyufcgsymJwpL9_68_HWW2tsuYhrsFblosIzQLJsaykZmFavHFcV7iEYZsQlnSy7MwfcWP1h',
        verifiedAt: '2026-11-30',
        excerpt:
          'M 스포츠 휠 분진 세정과 고경도 유럽식 클리어코트 세차 실전 가이드.',
      },
    ],
  },
  {
    id: 'benz-e-class',
    brand: '메르세데스-벤츠',
    modelNameKo: 'E클래스',
    modelNameEn: 'Mercedes-Benz E-Class',
    generationOrCode: 'W214',
    segment: 'luxury',
    availableMaterials: [
      'gloss-paint',
      'ppf',
      'leather',
      'trim-plastic',
      'wheels-tires',
      'glass',
    ],
    recommendedDefaultMaterial: 'gloss-paint',
    surfaceProfile: {
      paintSummary:
        '유럽식 고경도 유광 클리어코트 (폴라 화이트, 옵시디언 블랙 등)',
      trimSummary:
        '크롬/블랙 하이그로시 윈도우 트림 및 전방 대형 라디에이터 그릴',
      interiorSummary:
        '아티코(ARTICO) 인조가죽 또는 나파가죽(베이지·브라운·블랙), 대시보드·센터콘솔 광범위 피아노 블랙 하이그로시 및 엠비언트 라이트 아크릴 트림',
      wheelSummary:
        '멀티스포크 / AMG 라인 다이아몬드 컷팅 휠 (브레이크 분진 다량 발생)',
    },
    vehicleCareNotes: [
      '멀티스포크 휠 틈새에 고착되는 브레이크 철분 분진 관리를 위해 비산성 철분 반응 휠 클리너(Sonax Wheel Cleaner Full Effect)와 배럴 브러시·디테일링 붓 조합이 필수입니다.',
      '실내 대형 피아노 블랙 하이그로시 패널과 엠비언트 아크릴 트림은 알코올 과다·건식 마찰에 민감하므로 부드러운 극세사 타월과 실내 디테일러로 관리합니다.',
      '밝은 아티코/나파 가죽은 폼 타입 클리너로 매트한 순정 질감을 유지하고 이염 방지 코팅을 적용합니다.',
    ],
    sources: [
      {
        id: 'src-veh-eclass-1',
        title: '벤츠 E클래스 휠 분진·아티코/나파 가죽·하이그로시 케어 가이드',
        sourceType: 'detailing_guide',
        publisher: 'Tistory',
        url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQH7Gxalp-Jc5R5Zzh5lV1jLjPuEwaS8LmXE6MQzwE3qCb41vOz1IE_TngP8nnsnp01IRj5jYgmEbfUanIVPkcoM1FCLc_5rzcjeOh5_kiL9SuH-D_AzNN92BbWR2Rehfm5ROmEnfctdmrBoChiZrdaCcg1vkk1ePuJxHsliUWxN7KvNpgSVBkPH3ci6ee14-Rj9uKBfJh81FX3OhnMWrKplSlzN1-yhJhkL7-F8LhA781qpYqdDFPKv8MFvOQl0kTYoU_JyvT9gBpvcaRBzk27IsjREMPWbWtv9NfVhDy-ZqL_4ULlyyrCAAMWTOyNy6FgIfKQvnDn8o0yf0Dzd7C8fI1e-k-Wu1cD4WzMIBgvN42_VHAFbzmEFSA9trjY0-H1WBv8i8su1BczQ2t-1Gu4R5ZY3y02qdYHG6L4rpMt4l8jg7-QV20hEFLXQgZdfeshvy4f33GbSWFFQw2VutEJer2yH-Dyn1-cjOWkDphdKkU4Mrf_6aQDvDBuNJOXfFYvRqwMXK3VbAP8Rrd6i-GmJttI0gD3vccFKmnPL8A==',
        verifiedAt: '2026-11-30',
        excerpt:
          '독일 프리미엄 세단의 멀티스포크 휠 철분 세정, 아티코·나파 가죽 보습 및 하이그로시 보호 방법.',
      },
    ],
  },
  {
    id: 'kgm-torres-evx',
    brand: '쌍용 (KGM)',
    modelNameKo: '토레스 EVX',
    modelNameEn: 'KGM Torres EVX',
    generationOrCode: 'U100',
    segment: 'ev',
    availableMaterials: [
      'gloss-paint',
      'ppf',
      'leather',
      'trim-plastic',
      'wheels-tires',
      'glass',
    ],
    recommendedDefaultMaterial: 'gloss-paint',
    surfaceProfile: {
      paintSummary:
        '유광 클리어코트(그랜드 화이트, 아이언 메탈, 플래티넘 그레이 등) 및 오프로드 감성 투톤 루프 옵션',
      trimSummary:
        '넓은 하단 무광 블랙 플라스틱 클래딩·휠아치 몰딩 및 전면 키네틱 라이팅 블록 아크릴',
      interiorSummary:
        '인조·천연 가죽 시트(그레이 투톤·블랙) 및 파노라마 와이드 디스플레이·하이그로시 트림',
      wheelSummary: '에어로 다이아몬드 컷팅 알로이 휠 (18~20인치)',
    },
    vehicleCareNotes: [
      'SUV 특성상 하단 무광 블랙 플라스틱 클래딩과 휠아치 면적이 넓어 세차 후 백화 예방용 전용 트림 드레싱 관리가 중요합니다.',
      '차체가 높고 각진 SUV이므로 고압수 프리워시와 폼건으로 루프·하단 진흙을 충분히 불린 뒤 중성 2버킷 세차를 권장합니다.',
      '전면 키네틱 LED 라이팅 아크릴 부위는 스톤칩·벌레자국이 쌓이기 쉬워 PPF 보호 및 버그 클리너 조기 세척이 유리합니다.',
    ],
    sources: [
      {
        id: 'src-veh-kgm-torres-1',
        title: 'KGM 토레스 EVX 공식 제품 소개 및 외장 관리 참고',
        sourceType: 'manufacturer_spec',
        publisher: 'KG Mobility',
        url: 'https://www.kg-mobility.com/kr/product/torres-evx/index.html',
        verifiedAt: '2026-12-01',
        excerpt:
          'KGM 토레스 EVX 외장 클래딩·전기차 차체 구조 및 도장·실내 관리 특성.',
      },
    ],
  },
];

export const VEHICLE_MODELS: VehicleModel[] = [
  ...CORE_VEHICLE_MODELS,
  ...EXTRA_DOMESTIC_VEHICLES,
  ...EXPANDED_ALL_VEHICLES,
  ...DOMESTIC_M12_VEHICLES,
  ...IMPORT_M13_VEHICLES,
];
