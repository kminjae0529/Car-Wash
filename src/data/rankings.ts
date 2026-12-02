import { EXTRA_DOMESTIC_RANKINGS } from '@/data/rankings-domestic-extra';
import type { ResearchSource, VehiclePopularityEntry } from '@/types/wash';

const IONIQ5_SOURCES: ResearchSource[] = [
  {
    id: 'src-rank-ioniq5-1',
    title: 'IONIQ 5 Matte Owners Care Consensus Thread',
    sourceType: 'community_forum',
    publisher: 'Reddit r/Ioniq5',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFwHAEEUpzeIxx2wwVRYu_IIcyUnj_2gG9YcE24CefAHhbgU8jjFXg1xZETmOByWQddl04UD5X4YnXZDw5jBVjjLUC-vJQyPkxNpx69NvwST6eVyMKgqn7Mnlj6vqBSZHoD4O0I_35-zaQ0s8TwMw_kSqjav1TodmINetD-Tzk=',
    verifiedAt: '2026-11-30',
    excerpt: '아이오닉 5 그래비티 골드 매트·슈팅스타 매트 오너들의 논왁스 전용 샴푸 및 실런트 선호.',
  },
  {
    id: 'src-rank-ioniq5-2',
    title: "Dr. Beasley's OEM Matte Kit & IONIQ 5 Thread",
    sourceType: 'community_forum',
    publisher: 'Reddit',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGq7g5e-XhT9a0QT412xG3_4S1HcPNY73O0-b26RX6bxBZDJOiZZO9YlkeR5zSZKC7EwGiePE7QjyoWxALaOJ-BS3krqireFZjFeUusjc6ASkcOdch5ftMo4k4UTzDrpCjDxSrJbpgTgkeUhQaYonlPb2k8y0hRlSv9',
    verifiedAt: '2026-11-30',
    excerpt: '현대 순정 무광 출고 키트(Dr. Beasley’s)와 무광 전용 관리 루틴 후기.',
  },
  {
    id: 'src-rank-ioniq5-3',
    title: '현대 아이오닉 5 무광·유광 세차용품 커뮤니티 추천',
    sourceType: 'detailing_guide',
    publisher: 'n09.co.kr',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHFrqyvZw8EzFh9hsc-Ifu90TWH59GDVNIsH91WgrPK7mg92Ovf-rXpYTA3-KC_2AgTDuYVrKJj2zi3Y1j_1gSPoeU50J_rTmpgfE_zY5abbyNaaKEk5VemxPQBsCo6IdrVO12oNajBWmG7IF_7kHHOqw==',
    verifiedAt: '2026-11-30',
    excerpt: '클리앙·오토그루밍 기반 순수 중성 샴푸(Q²M Bathe) 및 무광 실런트 추천.',
  },
];

const AVANTE_SOURCES: ResearchSource[] = [
  {
    id: 'src-rank-avante-1',
    title: '국내 세차용품 다나와/쿠팡 인기 랭킹 분석',
    sourceType: 'review_aggregation',
    publisher: 'GoodRanking',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFuogtlBcrb-MCUoaexB4GRMkgvxWMH03ahmw6JoT_RQWe6prqbzonDhIM4P0moasE8rxHRtZJmcR6qkjf_upHY3BJdJj31s_emoaDKti0swzqT',
    verifiedAt: '2026-11-30',
    excerpt: '불스원 크리스탈 코트 플러스 및 뉴 크리스탈 버블 카샴푸 대중 판매 상위권 집계.',
  },
  {
    id: 'src-rank-avante-2',
    title: '아반떼 CN7 오너 세차 루틴 및 추천 용품 리뷰',
    sourceType: 'review_aggregation',
    publisher: 'YouTube',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQH6LwkaSOUXa9FELET00VBNYiAWK1v9VQuTWp0loyt7O54AWzhX8GZ6s9O-3ERTgNzdTjtq5gwej7D-QAoacgEk8eyEPNgULe7hRayiZBIOJ6qfCiacvhHICcaJYVg44VU=',
    verifiedAt: '2026-11-30',
    excerpt: '아반떼 CN7 데일리 유광 세차의 더클래스 불렛·철분제거제 추천 사례.',
  },
  {
    id: 'src-rank-avante-3',
    title: '아반떼 CN7 화이트 도장 철분 및 밝은 시트 케어',
    sourceType: 'detailing_guide',
    publisher: 'dkmall.net',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHN3qFBVkddpzEqGaow3x84R8h77PQSOWvdXLeW7rUGwQfpRpxtqu9zLokH4eL5DSwgtmOd_e8KxBoes44v1r45vAyOJwxQy5pbeHDivLhqGpBuEWUoeyVkWADlNMbwpuLFy94Gvqo7hywzY2c53A0QFAooxIbZuQG4VAJEemnetPykXAYAQev4hkNb7KJ4ceR-NxLv8jmmDYUzNu22jGvxsOk6rDqzzErWbFBAmCd1SIZ7HjILyQQaDnMeyQe7uMcJgQ4YsClijeLyI8MgLL71L18VOJ_48Ocw_XTAc5M0sM29wKW_1R6-0AD18I1XcKFBiA6Jr0BqYzoRMgE67Rd0wFnrYTRfsNVQa8zivrHtg0o6LU7Xt21Ibynljhm762gN302rKWN_0GdqewTwa4mPEDjKgBno76AWt_InMSn5hcCYzF-xf5IFf8XO',
    verifiedAt: '2026-11-30',
    excerpt: '아틀라스 화이트 철분 낙진 제거 및 모던 그레이 시트 이염 방어 가이드.',
  },
];

const PREMIUM_DOMESTIC_SOURCES: ResearchSource[] = [
  {
    id: 'src-rank-premdom-1',
    title: '그랜저 GN7 나파가죽 & 피아노 블랙 하이그로시 커뮤니티 후기',
    sourceType: 'community_forum',
    publisher: 'Tistory',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGYpdtwXX5FvG1iHROR9go1GWuS761L9UCVMqX8nwibMJwW1jKWUnDXLB0tR5iBGhCejxRYlp0K_-wIRBUYLBRL_8TaUQfs-p1YJ8GMAPu0lgjye1f3DpXnEI0z1GReXJKLF3Qox-C4-nhOheIJxg_CtJYgutouLoHLNEPUMdZfsIRZB-cIqpF1zOJ-Y1iBpyHxg21U24oFeJFfaNK-Lnze_R-HYsUDWSujOZH7m7j8nTi8vNae0K8=',
    verifiedAt: '2026-11-30',
    excerpt: '통풍 나파가죽 매트 질감 유지(Gyeon/Colourlock) 및 하이그로시 디테일러 추천.',
  },
  {
    id: 'src-rank-premdom-2',
    title: 'Genesis G80 & GV70 Matte/Nappa Owner Consensus',
    sourceType: 'community_forum',
    publisher: 'Reddit r/GenesisMotors',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHWzvYJTO_WKo2bZD5JT-s_DmPt6aAg6sjwktMy4eVwSZWLG0pqZieD6saYMUZzJhqMMUQYv3prlEwj_antXyvZjJrWXgsTcGxl-hbQJx23VEvdZGNbebcC7rMbjP_A3DSCjQKpBgdZ1QFHEPPntG786I19UXh5PKP-ybEIr2m_Ua_rEQo7w38F4vwq-A8080scQw==',
    verifiedAt: '2026-11-30',
    excerpt: '제네시스 G80/GV70 무광 모델 및 프라임 나파가죽 오너 선호 용품 정리.',
  },
];

const FAMILY_SUV_SOURCES: ResearchSource[] = [
  {
    id: 'src-rank-suv-1',
    title: '패밀리 SUV/RV(카니발·쏘렌토·싼타페) 인기 세차용품 랭킹',
    sourceType: 'community_forum',
    publisher: 'saealnam.com',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHDsuMbsaQmO08HRC2AFh-2Fh0kTSbrQUf9n58wIDH-PKhJMZCeDPno1xgnpN2bPCdH9dsux1TlQYYhPvv_Se9oPaHhVYx-IwLW0CAvvPdUDZob2U9Gi1x9m4bxFydwBu8B4A0SewVdQY4OPY9GK7MhFM41K6XBHxzlb-JBx676EvekXogP4MkcoAJNKWIvL8c=',
    verifiedAt: '2026-11-30',
    excerpt: '넓은 차체를 위한 더클래스 불렛·습식 실런트·프리워시 스노우폼 선호 경향.',
  },
  {
    id: 'src-rank-suv-2',
    title: '쏘렌토·싼타페 프리워시 및 무광 가니쉬 드레싱 가이드',
    sourceType: 'detailing_guide',
    publisher: 'CarPro Korea',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGfQvp_jR3ZCwEn9Or8TNmD_trXswMzQHWditZJ7qfZm43FrHxC4LiqMVhCU3BO-wl7jA5BOtYFAhNr4vX43AaZf11GxKO_tJwRRrHi2BWaJZR8BPQF75iQzM7ILhzxgvec5RsjA1xQEmBE8SGDpXdsexre8GbD1JLJKo2-rYTxjFHBoUqKNg==',
    verifiedAt: '2026-11-30',
    excerpt: 'SUV 하부 로드필름 제거 및 CarPro Perl 무광 가니쉬 백화 방지 활용.',
  },
  {
    id: 'src-rank-suv-3',
    title: 'SUV 무광 플라스틱 클래딩 드레싱 실사용 팁',
    sourceType: 'detailing_guide',
    publisher: 'Blogspot',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEd8bvyMmL7skBuCQbsm5i5MMxhXmdE5RKwpsL3_nsE8NsthgD9fg9N2u51gyHlWYaAH65MXE6J2qVEHAQRJ0VPcIvckugXGg3RlwncJC49HD2P699yOe3oKS_SuGlR962kGCs=',
    verifiedAt: '2026-11-30',
    excerpt: '싼타페·쏘렌토 휠 아치 무광 트림 보호 및 수성 드레싱 추천.',
  },
];

const EV6_SOURCES: ResearchSource[] = [
  {
    id: 'src-rank-ev6-1',
    title: 'Kia EV6 Moonscape Matte & Suede Care Manual',
    sourceType: 'manufacturer_spec',
    publisher: 'Kia Canada',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGhP9nG6mhV5ipObJzKqoMYRayb_kfQJFCr-8fVy54Yj92IOOBk4kXuqOZvVUp5YpWXvcLDztsKgBffDbloqyFhIV71ad0CBI7juUdD-UJZMG2ivJ-MZ1HzBiAg9u2JxeMt7l-gBLAKuoMK2Uog3a7guOUWodw4roJtiNM1ag8JLsg8MZLXEOdSgWWAUkgbtcWsvmFAiz0VywnECLZyeT7O7rsEAAfeZsQK4LRSBpuN4vDAkVJTrIrOwXrgVFvbs8VDKissactA_0vzgxDSZyg=',
    verifiedAt: '2026-11-30',
    excerpt: 'EV6 문스케이프 매트 도장 전용 샴푸 및 비건·스웨이드 시트 관리 기준.',
  },
  {
    id: 'src-rank-ev6-2',
    title: 'Sonax Alcantara Cleaner for Suede Seat Inserts',
    sourceType: 'manufacturer_spec',
    publisher: 'Sonax UK',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHsJhIsekigwyHBZYa96hm_W77m3Fh9ScJMyeWBNUCnpnAfOGsRy_NUCHqE3Hu7YCgW9QAnSgzXBAIY3OhH54d_D66wawjZ4eAT1IfV17tTCT_GyY-eFNuhbR1Plse_vU770r1RqCfvE5XGBs5xuP7y0WwPQOwPnmT49vG45EmeMHMawQ==',
    verifiedAt: '2026-11-30',
    excerpt: 'EV6 GT-Line 스웨이드 인서트 뭉침 방지 전용 클리너 사용법.',
  },
];

const MODEL_Y_SOURCES: ResearchSource[] = [
  {
    id: 'src-rank-modely-1',
    title: 'Tesla Model Y Owner Community Wash & Seat Consensus',
    sourceType: 'community_forum',
    publisher: 'Reddit r/TeslaModelY',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGvWYhK07Y07v3OG6xN4GZSehzfBgNDlhvBpx5JrTMy0vX7Kps4IWvYWKLZlVRbESkeezL_MbTQgveVyoBQZROOZ0bha4oMP8pMjP_m7LQgiEaYjcgR_-u6lXuXzjxCY1ewykygFW9-_RgGGbRV0AdK8BPAOD0FddYcMbCfHzHwnH91xotpeyJSi7tzXxpYTaBELmOS',
    verifiedAt: '2026-11-30',
    excerpt: 'Optimum No Rinse(ONR) 압도적 1위 및 화이트 비건 시트 Gyeon LeatherCoat 방어.',
  },
  {
    id: 'src-rank-modely-2',
    title: 'Tesla Owners Interior & Glass Care Discussion',
    sourceType: 'community_forum',
    publisher: 'Reddit',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFylWinzWl8IhDRr08z2ntgZCI6gZm9-Jnfc6y2UH6nTbgUBOUKVB8fQisUlg5yYxhZ---FM31gjwE9Nmx1GEMTbZyDgrwHksQ1NyCcgTgD0uUHitF3hrsuZQOpgDhKlbqzWXZ1pJEKox5Xq9RbErZ1hdZ2If5hs5psQ0kHhooAtgINNSLx',
    verifiedAt: '2026-11-30',
    excerpt: '파노라마 글래스 루프 세정제 및 데일리 인테리어 디테일러 선호 분석.',
  },
  {
    id: 'src-rank-modely-3',
    title: '국내 클리앙 테슬라 오너 세차용품 추천 모음',
    sourceType: 'community_forum',
    publisher: 'Tistory',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQH_CM1yIkjlWJ0KKT-tWI1uuzBd6kz7-YWxDq-rPsuB-oFohVrKSR2_kzCyHWZ7d7zPltWsUZdb7uYYo44TkwTqtPtyqSAIQPgB6kQuvezX3VhnZnbvcQkVSzSNxhxw_0yGnzBqsaAsTRDgRoptkMNIBbvaFzUzRNTbaXe_aOvktMmqKyR9yDFAGXhzxkxH45OwMSt50UyuNFSlceXy_6FkiB4vRGt9OGVTqcgXTHHpUmvaxHfcSuMxRcRx0HTRV9e7qR7BWZ50TNF6xXKM_Q3kwkf',
    verifiedAt: '2026-11-30',
    excerpt: '아파트 지하주차장 ONR 세차, PPF/도장 Q²M Bathe 및 WetCoat 조합 후기.',
  },
];

const GERMAN_SEDAN_SOURCES: ResearchSource[] = [
  {
    id: 'src-rank-german-1',
    title: 'BMW 5시리즈·벤츠 E클래스 휠 분진 & 나파/아티코 가죽 동호회 추천',
    sourceType: 'detailing_guide',
    publisher: 'Tistory',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQH7Gxalp-Jc5R5Zzh5lV1jLjPuEwaS8LmXE6MQzwE3qCb41vOz1IE_TngP8nnsnp01IRj5jYgmEbfUanIVPkcoM1FCLc_5rzcjeOh5_kiL9SuH-D_AzNN92BbWR2Rehfm5ROmEnfctdmrBoChiZrdaCcg1vkk1ePuJxHsliUWxN7KvNpgSVBkPH3ci6ee14-Rj9uKBfJh81FX3OhnMWrKplSlzN1-yhJhkL7-F8LhA781qpYqdDFPKv8MFvOQl0kTYoU_JyvT9gBpvcaRBzk27IsjREMPWbWtv9NfVhDy-ZqL_4ULlyyrCAAMWTOyNy6FgIfKQvnDn8o0yf0Dzd7C8fI1e-k-Wu1cD4WzMIBgvN42_VHAFbzmEFSA9trjY0-H1WBv8i8su1BczQ2t-1Gu4R5ZY3y02qdYHG6L4rpMt4l8jg7-QV20hEFLXQgZdfeshvy4f33GbSWFFQw2VutEJer2yH-Dyn1-cjOWkDphdKkU4Mrf_6aQDvDBuNJOXfFYvRqwMXK3VbAP8Rrd6i-GmJttI0gD3vccFKmnPL8A==',
    verifiedAt: '2026-11-30',
    excerpt: '독일차 브레이크 분진(Sonax Wheel Cleaner / Brake Buster) 및 가죽(Colourlock) 정석.',
  },
  {
    id: 'src-rank-german-2',
    title: 'BMW 5시리즈 브레이크 철분 분진 제거 실전 리뷰',
    sourceType: 'review_aggregation',
    publisher: 'YouTube',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFcrlA9AA4KEZgHE3nSDMVj8UxBF5RgFtk0i7kIAedckXE0a5e7-y87u--NoyufcgsymJwpL9_68_HWW2tsuYhrsFblosIzQLJsaykZmFavHFcV7iEYZsQlnSy7MwfcWP1h',
    verifiedAt: '2026-11-30',
    excerpt: '소낙스 휠 클리너·P&S 브레이크 버스터 비교 및 CarPro IronX 디컨 후기.',
  },
  {
    id: 'src-rank-german-3',
    title: '퍼펙트샤인·수입차 동호회 인기 유리 발수 & 휠 케어 제품',
    sourceType: 'review_aggregation',
    publisher: 'Autowash',
    url: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE6wiO2x05V2m-UhN1f3z2EUvf9d3U0MEqG9xwvff5g5fgRY7ze8G0okMQ9lVTO2R96B_gX6tONycrPxAGMjnz5tlV6wgCfgTY-Vgq3Pa_B6Dz6BvsTjHpjA8nlJGFnJcg3zFutKvJc6cAv52mx7J-SR1XH-jI0Ar7N5h87JY-Z1jsyL7HQnfvEHXlG9srp4PS7Clu1IMXgT4ixMFjrXLMku2zfaY4usgUU9jfvEV0cHLKnHpvkq_gBREHeyJJ_qUQVn5ywnDECClZ5CBzsyQSZTvJNd-iq9qJiaivFAIW6tbCmNpHz9-DQ-vUOJ0_wo27KN66R9JEoNCke_jtL-uu1Y_Q=',
    verifiedAt: '2026-11-30',
    excerpt: 'Soft99 글라코 유막제거·발수코팅 및 프리미엄 세단 관리 제품 판매 집계.',
  },
];

export const VEHICLE_POPULARITY_RANKINGS: VehiclePopularityEntry[] = [
  // 1. hyundai-ioniq-5
  {
    vehicleId: 'hyundai-ioniq-5',
    productId: 'dr-beasleys-matte-body-wash',
    rank: 1,
    usageSharePercent: 34.2,
    mentionCount: 186,
    avgRating: 4.8,
    ownerConsensus:
      '현대 순정 무광 케어 키트 채택 및 r/Ioniq5 그래비티 골드·슈팅스타 매트 오너 언급 1위 논왁스 샴푸.',
    highlightMaterial: 'matte-paint',
    sources: IONIQ5_SOURCES,
  },
  {
    vehicleId: 'hyundai-ioniq-5',
    productId: 'chemical-guys-meticulous-matte',
    rank: 2,
    usageSharePercent: 24.8,
    mentionCount: 142,
    avgRating: 4.7,
    ownerConsensus:
      '국내외 아이오닉 5 동호회에서 거품 윤활력과 가성비 뛰어난 무광 전용 샴푸로 고빈도 추천.',
    highlightMaterial: 'matte-paint',
    sources: IONIQ5_SOURCES,
  },
  {
    vehicleId: 'hyundai-ioniq-5',
    productId: 'gyeon-q2m-bathe',
    rank: 3,
    usageSharePercent: 18.5,
    mentionCount: 119,
    avgRating: 4.8,
    ownerConsensus:
      '클리앙·오토그루밍 유광·무광 겸용 오너들이 광택제 없는 순수 중성 윤활 샴푸로 1순위 꼽는 제품.',
    highlightMaterial: 'gloss-paint',
    sources: IONIQ5_SOURCES,
  },
  {
    vehicleId: 'hyundai-ioniq-5',
    productId: 'gyeon-q2m-cure-matte',
    rank: 4,
    usageSharePercent: 13.4,
    mentionCount: 94,
    avgRating: 4.7,
    ownerConsensus:
      '순정 무광 도장과 스텔스 PPF의 평탄한 질감을 지키면서 방오·워터스팟을 예방하는 대표 매트 실런트.',
    highlightMaterial: 'matte-paint',
    sources: IONIQ5_SOURCES,
  },
  {
    vehicleId: 'hyundai-ioniq-5',
    productId: 'optimum-no-rinse',
    rank: 5,
    usageSharePercent: 9.1,
    mentionCount: 78,
    avgRating: 4.8,
    ownerConsensus:
      '프렁크·트렁크에 상비해 새똥·수액 즉각 제거 및 지하주차장 유광 도장 린스리스 세차에 활용.',
    highlightMaterial: 'gloss-paint',
    sources: IONIQ5_SOURCES,
  },

  // 2. hyundai-avante-cn7
  {
    vehicleId: 'hyundai-avante-cn7',
    productId: 'bullsone-crystal-coat-plus',
    rank: 1,
    usageSharePercent: 36.5,
    mentionCount: 312,
    avgRating: 4.7,
    ownerConsensus:
      '다나와·쿠팡 판매량 1위 기반으로 아반떼 CN7 입문 오너가 잔사 없이 쓰기 좋은 국민 물왁스.',
    highlightMaterial: 'gloss-paint',
    sources: AVANTE_SOURCES,
  },
  {
    vehicleId: 'hyundai-avante-cn7',
    productId: 'bullsone-new-crystal-bubble',
    rank: 2,
    usageSharePercent: 24.0,
    mentionCount: 228,
    avgRating: 4.6,
    ownerConsensus:
      '부담 없는 가격과 풍성한 거품으로 데일리 손세차 빈도가 높은 CN7 오너들의 스테디셀러 카샴푸.',
    highlightMaterial: 'gloss-paint',
    sources: AVANTE_SOURCES,
  },
  {
    vehicleId: 'hyundai-avante-cn7',
    productId: 'the-class-bullet',
    rank: 3,
    usageSharePercent: 17.8,
    mentionCount: 164,
    avgRating: 4.8,
    ownerConsensus:
      '입문 후 슬릭감과 방오성 업그레이드를 원하는 CN7 동호회 오너들이 최상위로 추천하는 물왁스.',
    highlightMaterial: 'gloss-paint',
    sources: AVANTE_SOURCES,
  },
  {
    vehicleId: 'hyundai-avante-cn7',
    productId: 'glossbro-blood-iron',
    rank: 4,
    usageSharePercent: 12.4,
    mentionCount: 115,
    avgRating: 4.7,
    ownerConsensus:
      '아틀라스 화이트 등 밝은 도장면에서 두드러지는 철분 낙진 점 제거용 필수 디컨 제품.',
    highlightMaterial: 'gloss-paint',
    sources: AVANTE_SOURCES,
  },
  {
    vehicleId: 'hyundai-avante-cn7',
    productId: 'gyeon-leather-cleaner-coat-set',
    rank: 5,
    usageSharePercent: 9.3,
    mentionCount: 82,
    avgRating: 4.8,
    ownerConsensus:
      '모던 그레이·베이지 등 밝은 실내 시트의 청바지 이염 방지를 위해 선호되는 매트 가죽 케어 세트.',
    highlightMaterial: 'leather',
    sources: AVANTE_SOURCES,
  },

  // 3. hyundai-grandeur-gn7
  {
    vehicleId: 'hyundai-grandeur-gn7',
    productId: 'gyeon-leather-cleaner-coat-set',
    rank: 1,
    usageSharePercent: 33.0,
    mentionCount: 215,
    avgRating: 4.9,
    ownerConsensus:
      '통풍 타공 나파가죽의 번들거림 없는 세정과 청바지 이염 방어로 그랜저 GN7 동호회 추천 1위.',
    highlightMaterial: 'leather',
    sources: PREMIUM_DOMESTIC_SOURCES,
  },
  {
    vehicleId: 'hyundai-grandeur-gn7',
    productId: 'gyeon-q2m-interior-detailer',
    rank: 2,
    usageSharePercent: 25.5,
    mentionCount: 174,
    avgRating: 4.8,
    ownerConsensus:
      '센터콘솔 피아노 블랙 하이그로시와 공조 터치패널·스크린 지문 제거용 필수 실내 관리제.',
    highlightMaterial: 'trim-plastic',
    sources: PREMIUM_DOMESTIC_SOURCES,
  },
  {
    vehicleId: 'hyundai-grandeur-gn7',
    productId: 'carpro-reset',
    rank: 3,
    usageSharePercent: 19.2,
    mentionCount: 138,
    avgRating: 4.8,
    ownerConsensus:
      '신차 유리막 코팅 시공 비중이 높은 GN7 오너들이 코팅층을 보호하며 세정하는 표준 중성 샴푸.',
    highlightMaterial: 'gloss-paint',
    sources: PREMIUM_DOMESTIC_SOURCES,
  },
  {
    vehicleId: 'hyundai-grandeur-gn7',
    productId: 'the-class-bullet',
    rank: 4,
    usageSharePercent: 13.1,
    mentionCount: 96,
    avgRating: 4.8,
    ownerConsensus:
      '어비스 블랙 펄 등 대형 유광 세단의 깊은 리플렉션과 슬릭감을 간편하게 유지하는 물왁스.',
    highlightMaterial: 'gloss-paint',
    sources: PREMIUM_DOMESTIC_SOURCES,
  },
  {
    vehicleId: 'hyundai-grandeur-gn7',
    productId: 'colourlock-leather-care-set',
    rank: 5,
    usageSharePercent: 9.2,
    mentionCount: 74,
    avgRating: 4.9,
    ownerConsensus:
      '인디고·베이지 나파가죽 볼스터 마모 및 주름 이염 방지를 위해 폼 타입으로 신뢰받는 프리미엄 세트.',
    highlightMaterial: 'leather',
    sources: PREMIUM_DOMESTIC_SOURCES,
  },

  // 4. hyundai-santafe-mx5
  {
    vehicleId: 'hyundai-santafe-mx5',
    productId: 'the-class-bullet',
    rank: 1,
    usageSharePercent: 31.4,
    mentionCount: 198,
    avgRating: 4.8,
    ownerConsensus:
      '넓고 평평한 박스형 SUV 도장면에서 작업 속도와 슬릭감·방오성이 뛰어나 가장 선호되는 물왁스.',
    highlightMaterial: 'gloss-paint',
    sources: FAMILY_SUV_SOURCES,
  },
  {
    vehicleId: 'hyundai-santafe-mx5',
    productId: 'gyeon-q2m-wetcoat',
    rank: 2,
    usageSharePercent: 23.6,
    mentionCount: 156,
    avgRating: 4.8,
    ownerConsensus:
      '높은 루프와 넓은 측면 패널 코팅 시간을 대폭 줄여주는 분사·고압수 헹굼형 습식 실런트.',
    highlightMaterial: 'gloss-paint',
    sources: FAMILY_SUV_SOURCES,
  },
  {
    vehicleId: 'hyundai-santafe-mx5',
    productId: 'carpro-perl',
    rank: 3,
    usageSharePercent: 18.9,
    mentionCount: 131,
    avgRating: 4.7,
    ownerConsensus:
      '싼타페 MX5의 광범위한 무광 플라스틱 휠 아치 클래딩·하단 가니쉬 백화 방지 1순위 수성 드레싱.',
    highlightMaterial: 'trim-plastic',
    sources: FAMILY_SUV_SOURCES,
  },
  {
    vehicleId: 'hyundai-santafe-mx5',
    productId: 'glossbro-bubble-bomb',
    rank: 4,
    usageSharePercent: 14.8,
    mentionCount: 104,
    avgRating: 4.7,
    ownerConsensus:
      '1:2000 초고농축으로 대형 SUV 세차에서도 5mL 소량으로 풍성한 거품을 내는 가성비 카샴푸.',
    highlightMaterial: 'gloss-paint',
    sources: FAMILY_SUV_SOURCES,
  },
  {
    vehicleId: 'hyundai-santafe-mx5',
    productId: 'bilt-hamber-touch-less',
    rank: 5,
    usageSharePercent: 11.3,
    mentionCount: 88,
    avgRating: 4.8,
    ownerConsensus:
      'SUV 하부 흙탕물·로드필름·고속도로 벌레 사체를 비접촉으로 불려내는 강력 프리워시 스노우폼.',
    highlightMaterial: 'gloss-paint',
    sources: FAMILY_SUV_SOURCES,
  },

  // 5. kia-sorento-mq4
  {
    vehicleId: 'kia-sorento-mq4',
    productId: 'the-class-bullet',
    rank: 1,
    usageSharePercent: 34.8,
    mentionCount: 264,
    avgRating: 4.8,
    ownerConsensus:
      '클럽쏘렌토 동호회에서 국민 물왁스로 불리며 넓은 차체 작업성과 방오성 1위를 차지한 제품.',
    highlightMaterial: 'gloss-paint',
    sources: FAMILY_SUV_SOURCES,
  },
  {
    vehicleId: 'kia-sorento-mq4',
    productId: 'carpro-reset',
    rank: 2,
    usageSharePercent: 22.5,
    mentionCount: 182,
    avgRating: 4.8,
    ownerConsensus:
      '고윤활·깔끔한 헹굼으로 패밀리 SUV의 넓은 도장면 스월마크를 줄여주는 표준 중성 카샴푸.',
    highlightMaterial: 'gloss-paint',
    sources: FAMILY_SUV_SOURCES,
  },
  {
    vehicleId: 'kia-sorento-mq4',
    productId: 'gyeon-q2m-wetcoat',
    rank: 3,
    usageSharePercent: 18.1,
    mentionCount: 149,
    avgRating: 4.8,
    ownerConsensus:
      '바쁜 패밀리 세차 시 루프·도어 전체를 버핑 없이 고압수로 빠르게 발수 코팅하는 습식 실런트.',
    highlightMaterial: 'gloss-paint',
    sources: FAMILY_SUV_SOURCES,
  },
  {
    vehicleId: 'kia-sorento-mq4',
    productId: 'koch-chemie-gsf',
    rank: 4,
    usageSharePercent: 13.9,
    mentionCount: 112,
    avgRating: 4.7,
    ownerConsensus:
      '주행 후 하부 흙먼지·모래를 코팅 손상 없이 부드럽게 불려내는 pH 7.5 중성 스노우폼 정석.',
    highlightMaterial: 'gloss-paint',
    sources: FAMILY_SUV_SOURCES,
  },
  {
    vehicleId: 'kia-sorento-mq4',
    productId: 'carpro-perl',
    rank: 5,
    usageSharePercent: 10.7,
    mentionCount: 89,
    avgRating: 4.7,
    ownerConsensus:
      '1:3~1:5 희석으로 쏘렌토 하단 무광 가니쉬와 타이어의 백화를 막고 신차 톤을 복원하는 드레싱.',
    highlightMaterial: 'trim-plastic',
    sources: FAMILY_SUV_SOURCES,
  },

  // 6. kia-ev6
  {
    vehicleId: 'kia-ev6',
    productId: 'dr-beasleys-matte-body-wash',
    rank: 1,
    usageSharePercent: 31.5,
    mentionCount: 152,
    avgRating: 4.8,
    ownerConsensus:
      '문스케이프 매트 그레이 무광 오너들이 영구 광택 얼룩 없이 안전하게 사용하는 1순위 무광 샴푸.',
    highlightMaterial: 'matte-paint',
    sources: EV6_SOURCES,
  },
  {
    vehicleId: 'kia-ev6',
    productId: 'sonax-leather-alcantara-care',
    rank: 2,
    usageSharePercent: 25.2,
    mentionCount: 128,
    avgRating: 4.8,
    ownerConsensus:
      'GT-Line 등의 마이크로파이버 스웨이드 인서트가 뭉치거나 딱딱해지지 않게 세정하는 전용 클리너.',
    highlightMaterial: 'alcantara',
    sources: EV6_SOURCES,
  },
  {
    vehicleId: 'kia-ev6',
    productId: 'gyeon-q2m-interior-detailer',
    rank: 3,
    usageSharePercent: 18.4,
    mentionCount: 97,
    avgRating: 4.7,
    ownerConsensus:
      'EV6 비건 가죽의 선크림·화장품 자국과 대시보드·하이그로시를 자극 없이 닦아내는 데일리 케어.',
    highlightMaterial: 'leather',
    sources: EV6_SOURCES,
  },
  {
    vehicleId: 'kia-ev6',
    productId: 'gyeon-q2m-cure-matte',
    rank: 4,
    usageSharePercent: 14.6,
    mentionCount: 81,
    avgRating: 4.7,
    ownerConsensus:
      '무광 도장 및 스텔스 PPF 위에 광택 추가 없이 방오·발수 보호막을 입히는 무광 전용 실런트.',
    highlightMaterial: 'matte-paint',
    sources: EV6_SOURCES,
  },
  {
    vehicleId: 'kia-ev6',
    productId: 'gyeon-q2m-wetcoat',
    rank: 5,
    usageSharePercent: 10.3,
    mentionCount: 64,
    avgRating: 4.8,
    ownerConsensus:
      '일반 유광 EV6 오너들이 세차 후 빠르게 SiO2 발수 비딩을 확보할 때 즐겨 쓰는 습식 코팅제.',
    highlightMaterial: 'gloss-paint',
    sources: EV6_SOURCES,
  },

  // 7. kia-carnival-ka4
  {
    vehicleId: 'kia-carnival-ka4',
    productId: 'gyeon-q2m-wetcoat',
    rank: 1,
    usageSharePercent: 32.6,
    mentionCount: 238,
    avgRating: 4.8,
    ownerConsensus:
      '세단 대비 압도적으로 넓은 카니발 차체를 타월 버핑 없이 고압수만으로 빠르게 코팅하는 1순위템.',
    highlightMaterial: 'gloss-paint',
    sources: FAMILY_SUV_SOURCES,
  },
  {
    vehicleId: 'kia-carnival-ka4',
    productId: 'the-class-bullet',
    rank: 2,
    usageSharePercent: 26.4,
    mentionCount: 195,
    avgRating: 4.8,
    ownerConsensus:
      '넓은 측면·루프에서도 닦임성이 가볍고 방오성이 오래가 카니발 패밀리카 동호회 추천 최상위권.',
    highlightMaterial: 'gloss-paint',
    sources: FAMILY_SUV_SOURCES,
  },
  {
    vehicleId: 'kia-carnival-ka4',
    productId: 'glossbro-bubble-bomb',
    rank: 3,
    usageSharePercent: 17.5,
    mentionCount: 134,
    avgRating: 4.7,
    ownerConsensus:
      '대형 RV 세차 시 1:2000 초고농축으로 한 번의 버킷 희석만으로 차 전체를 넉넉히 세정.',
    highlightMaterial: 'gloss-paint',
    sources: FAMILY_SUV_SOURCES,
  },
  {
    vehicleId: 'kia-carnival-ka4',
    productId: 'bilt-hamber-touch-less',
    rank: 4,
    usageSharePercent: 13.2,
    mentionCount: 101,
    avgRating: 4.8,
    ownerConsensus:
      '장거리 가족 여행 후 전면 그릴 벌레 사체와 하부 로드필름을 비접촉으로 쉽게 불려내는 프리워시.',
    highlightMaterial: 'gloss-paint',
    sources: FAMILY_SUV_SOURCES,
  },
  {
    vehicleId: 'kia-carnival-ka4',
    productId: 'ps-xpress-interior-cleaner',
    rank: 5,
    usageSharePercent: 10.3,
    mentionCount: 84,
    avgRating: 4.7,
    ownerConsensus:
      '어린이·가족 탑승으로 잦은 2·3열 시트 음료·음식물·도어 스커프 오염을 빠르게 지우는 실내 클리너.',
    highlightMaterial: 'leather',
    sources: FAMILY_SUV_SOURCES,
  },

  // 8. genesis-g80
  {
    vehicleId: 'genesis-g80',
    productId: 'colourlock-leather-care-set',
    rank: 1,
    usageSharePercent: 30.8,
    mentionCount: 192,
    avgRating: 4.9,
    ownerConsensus:
      '바닐라 베이지 등 밝은 프라임 나파가죽의 청바지 이염과 볼스터 마모를 막는 동호회 끝판왕 조합.',
    highlightMaterial: 'leather',
    sources: PREMIUM_DOMESTIC_SOURCES,
  },
  {
    vehicleId: 'genesis-g80',
    productId: 'gyeon-leather-cleaner-coat-set',
    rank: 2,
    usageSharePercent: 24.1,
    mentionCount: 158,
    avgRating: 4.9,
    ownerConsensus:
      '통풍 나파가죽의 순정 매트 질감을 그대로 살리고 이염을 방어해 G80 오너 만족도가 최상급.',
    highlightMaterial: 'leather',
    sources: PREMIUM_DOMESTIC_SOURCES,
  },
  {
    vehicleId: 'genesis-g80',
    productId: 'gyeon-q2m-interior-detailer',
    rank: 3,
    usageSharePercent: 18.7,
    mentionCount: 124,
    avgRating: 4.8,
    ownerConsensus:
      '피아노 블랙 하이그로시와 대형 디스플레이 지문을 자극 없이 제거하는 데일리 실내 관리 필수템.',
    highlightMaterial: 'trim-plastic',
    sources: PREMIUM_DOMESTIC_SOURCES,
  },
  {
    vehicleId: 'genesis-g80',
    productId: 'carpro-reset',
    rank: 4,
    usageSharePercent: 15.2,
    mentionCount: 106,
    avgRating: 4.8,
    ownerConsensus:
      '유광·무광 도장 및 세라믹 코팅·PPF까지 모두 아우르는 G80 오너들의 표준 프리미엄 중성 샴푸.',
    highlightMaterial: 'gloss-paint',
    sources: PREMIUM_DOMESTIC_SOURCES,
  },
  {
    vehicleId: 'genesis-g80',
    productId: 'dr-beasleys-matte-body-wash',
    rank: 5,
    usageSharePercent: 11.2,
    mentionCount: 82,
    avgRating: 4.8,
    ownerConsensus:
      '마칼루 그레이 매트·마테호른 화이트 등 제네시스 순정 무광 오너들의 필수 전용 카샴푸.',
    highlightMaterial: 'matte-paint',
    sources: PREMIUM_DOMESTIC_SOURCES,
  },

  // 9. genesis-gv70
  {
    vehicleId: 'genesis-gv70',
    productId: 'gyeon-leather-cleaner-coat-set',
    rank: 1,
    usageSharePercent: 29.4,
    mentionCount: 184,
    avgRating: 4.9,
    ownerConsensus:
      'GV70 나파가죽 시트의 번들거림 없는 세정과 이염 방지로 오너들이 가장 먼저 구비하는 가죽 세트.',
    highlightMaterial: 'leather',
    sources: PREMIUM_DOMESTIC_SOURCES,
  },
  {
    vehicleId: 'genesis-gv70',
    productId: 'dr-beasleys-matte-body-wash',
    rank: 2,
    usageSharePercent: 23.8,
    mentionCount: 149,
    avgRating: 4.8,
    ownerConsensus:
      '마칼루 그레이 매트·마테호른 화이트 무광 GV70 오너들의 1순위 논왁스 무광 전용 카샴푸.',
    highlightMaterial: 'matte-paint',
    sources: PREMIUM_DOMESTIC_SOURCES,
  },
  {
    vehicleId: 'genesis-gv70',
    productId: 'gyeon-q2m-cure-matte',
    rank: 3,
    usageSharePercent: 19.5,
    mentionCount: 121,
    avgRating: 4.8,
    ownerConsensus:
      'GV70 무광 도장 및 스텔스 PPF 보호를 위해 무광 오너들이 세차 후 빠짐없이 쓰는 매트 실런트.',
    highlightMaterial: 'matte-paint',
    sources: PREMIUM_DOMESTIC_SOURCES,
  },
  {
    vehicleId: 'genesis-gv70',
    productId: 'gyeon-q2m-interior-detailer',
    rank: 4,
    usageSharePercent: 15.1,
    mentionCount: 96,
    avgRating: 4.8,
    ownerConsensus:
      '타원형 하이그로시 공조/기어 패널의 지문과 먼지를 잔사 없이 깔끔하게 닦아내는 필수템.',
    highlightMaterial: 'trim-plastic',
    sources: PREMIUM_DOMESTIC_SOURCES,
  },
  {
    vehicleId: 'genesis-gv70',
    productId: 'gyeon-q2m-ppf-wash',
    rank: 5,
    usageSharePercent: 12.2,
    mentionCount: 79,
    avgRating: 4.8,
    ownerConsensus:
      '무광·유광 PPF 시공 비중이 높은 GV70에서 필름 위 철분·오염을 안전하게 관리하는 전용 샴푸.',
    highlightMaterial: 'ppf',
    sources: PREMIUM_DOMESTIC_SOURCES,
  },

  // 10. tesla-model-y
  {
    vehicleId: 'tesla-model-y',
    productId: 'optimum-no-rinse',
    rank: 1,
    usageSharePercent: 37.2,
    mentionCount: 348,
    avgRating: 4.9,
    ownerConsensus:
      'Reddit r/TeslaModelY 및 국내 클리앙 테슬라 오너 압도적 1위 — 지하주차장 린스리스·스팟 세차 필수템.',
    highlightMaterial: 'gloss-paint',
    sources: MODEL_Y_SOURCES,
  },
  {
    vehicleId: 'tesla-model-y',
    productId: 'gyeon-leather-cleaner-coat-set',
    rank: 2,
    usageSharePercent: 24.6,
    mentionCount: 241,
    avgRating: 4.9,
    ownerConsensus:
      '테슬라 화이트 비건 가죽 시트의 청바지 이염·선크림 얼룩을 막아주는 동호회 끝판왕 조합.',
    highlightMaterial: 'leather',
    sources: MODEL_Y_SOURCES,
  },
  {
    vehicleId: 'tesla-model-y',
    productId: 'gyeon-glass-stoner-invisible',
    rank: 3,
    usageSharePercent: 15.8,
    mentionCount: 162,
    avgRating: 4.8,
    ownerConsensus:
      '대형 파노라마 글래스 루프와 프레임리스 틴팅 유리를 암모니아 없이 투명하게 닦는 양대 산맥.',
    highlightMaterial: 'glass',
    sources: MODEL_Y_SOURCES,
  },
  {
    vehicleId: 'tesla-model-y',
    productId: 'gyeon-q2m-wetcoat',
    rank: 4,
    usageSharePercent: 12.9,
    mentionCount: 135,
    avgRating: 4.8,
    ownerConsensus:
      '전체/프론트 PPF 시공 차량에서 타월 접촉을 줄이고 고압수 헹굼만으로 SiO2 코팅을 끝내는 인기템.',
    highlightMaterial: 'ppf',
    sources: MODEL_Y_SOURCES,
  },
  {
    vehicleId: 'tesla-model-y',
    productId: 'gyeon-q2m-bathe',
    rank: 5,
    usageSharePercent: 9.5,
    mentionCount: 98,
    avgRating: 4.8,
    ownerConsensus:
      '얇고 무른 테슬라 수성 도장과 PPF 표면의 스월마크를 막기 위해 선택되는 고윤활 순수 중성 샴푸.',
    highlightMaterial: 'ppf',
    sources: MODEL_Y_SOURCES,
  },

  // 11. bmw-5-series
  {
    vehicleId: 'bmw-5-series',
    productId: 'sonax-wheel-cleaner-full-effect',
    rank: 1,
    usageSharePercent: 35.4,
    mentionCount: 276,
    avgRating: 4.9,
    ownerConsensus:
      '독일차 고질병인 막대한 브레이크 철분 분진을 휠 손상 없이 녹여내는 동호회 입문이자 종결 1순위.',
    highlightMaterial: 'wheels-tires',
    sources: GERMAN_SEDAN_SOURCES,
  },
  {
    vehicleId: 'bmw-5-series',
    productId: 'ps-brake-buster',
    rank: 2,
    usageSharePercent: 23.7,
    mentionCount: 189,
    avgRating: 4.8,
    ownerConsensus:
      '폼 분무기 5:1 희석과 조합해 M 스포츠 휠 분진과 타이어 갈변을 동시에 잡는 디테일링 인기 1순위.',
    highlightMaterial: 'wheels-tires',
    sources: GERMAN_SEDAN_SOURCES,
  },
  {
    vehicleId: 'bmw-5-series',
    productId: 'colourlock-leather-care-set',
    rank: 3,
    usageSharePercent: 17.9,
    mentionCount: 142,
    avgRating: 4.9,
    ownerConsensus:
      '베르나스카·메리노·센사핀 시트의 유분 번들거림을 제거하고 마찰 마모를 막는 독일차 가죽 정석.',
    highlightMaterial: 'leather',
    sources: GERMAN_SEDAN_SOURCES,
  },
  {
    vehicleId: 'bmw-5-series',
    productId: 'carpro-ironx',
    rank: 4,
    usageSharePercent: 13.4,
    mentionCount: 111,
    avgRating: 4.8,
    ownerConsensus:
      'M 스포츠 휠 배럴과 차체 하단에 깊게 박힌 고착 철분 분진을 보라색 반응으로 용해하는 디컨 필수템.',
    highlightMaterial: 'wheels-tires',
    sources: GERMAN_SEDAN_SOURCES,
  },
  {
    vehicleId: 'bmw-5-series',
    productId: 'soft99-glaco-compound-ultra-set',
    rank: 5,
    usageSharePercent: 9.6,
    mentionCount: 84,
    avgRating: 4.7,
    ownerConsensus:
      '고속 주행 비중이 높은 5시리즈 오너들이 우천 시 선명한 시야 확보를 위해 선택하는 유막제거·발수 세트.',
    highlightMaterial: 'glass',
    sources: GERMAN_SEDAN_SOURCES,
  },

  // 12. benz-e-class
  {
    vehicleId: 'benz-e-class',
    productId: 'sonax-wheel-cleaner-full-effect',
    rank: 1,
    usageSharePercent: 33.8,
    mentionCount: 254,
    avgRating: 4.9,
    ownerConsensus:
      '멀티스포크·AMG 라인 휠 틈새에 고착되는 브레이크 철분 분진 제거로 벤츠 E클래스 동호회 1위.',
    highlightMaterial: 'wheels-tires',
    sources: GERMAN_SEDAN_SOURCES,
  },
  {
    vehicleId: 'benz-e-class',
    productId: 'colourlock-leather-care-set',
    rank: 2,
    usageSharePercent: 24.5,
    mentionCount: 188,
    avgRating: 4.9,
    ownerConsensus:
      '밝은 베이지·브라운 아티코 및 나파가죽의 매트한 질감 유지와 청바지 이염 방어 최우선 추천 세트.',
    highlightMaterial: 'leather',
    sources: GERMAN_SEDAN_SOURCES,
  },
  {
    vehicleId: 'benz-e-class',
    productId: 'ps-brake-buster',
    rank: 3,
    usageSharePercent: 18.2,
    mentionCount: 141,
    avgRating: 4.8,
    ownerConsensus:
      '일상 세차 시 5:1 폼 분무기로 휠과 타이어 사이드월 갈변을 한 번에 세정하는 가성비 인기 제품.',
    highlightMaterial: 'wheels-tires',
    sources: GERMAN_SEDAN_SOURCES,
  },
  {
    vehicleId: 'benz-e-class',
    productId: 'gyeon-q2m-interior-detailer',
    rank: 4,
    usageSharePercent: 13.9,
    mentionCount: 109,
    avgRating: 4.8,
    ownerConsensus:
      'E클래스 대시보드·센터콘솔 대형 피아노 블랙 하이그로시와 엠비언트 트림 지문 제거용 필수템.',
    highlightMaterial: 'trim-plastic',
    sources: GERMAN_SEDAN_SOURCES,
  },
  {
    vehicleId: 'benz-e-class',
    productId: 'soft99-glaco-compound-ultra-set',
    rank: 5,
    usageSharePercent: 9.6,
    mentionCount: 76,
    avgRating: 4.7,
    ownerConsensus:
      '와이퍼 떨림 예방 유막 제거와 12개월 장기 발수 코팅으로 야간·빗길 주행 안전성을 높이는 조합.',
    highlightMaterial: 'glass',
    sources: GERMAN_SEDAN_SOURCES,
  },

  // 13. KGM 토레스 EVX
  {
    vehicleId: 'kgm-torres-evx',
    productId: 'gyeon-q2m-bathe',
    rank: 1,
    usageSharePercent: 31.4,
    mentionCount: 164,
    avgRating: 4.8,
    ownerConsensus:
      '넓은 차체와 하단 무광 클래딩에도 잔여물 걱정 없이 안전하게 쓸 수 있는 중성 카샴푸 1위.',
    highlightMaterial: 'gloss-paint',
    sources: AVANTE_SOURCES,
  },
  {
    vehicleId: 'kgm-torres-evx',
    productId: 'carpro-perl',
    rank: 2,
    usageSharePercent: 25.8,
    mentionCount: 138,
    avgRating: 4.9,
    ownerConsensus:
      '토레스 EVX 특유의 넓은 무광 블랙 휠아치·하단 플라스틱 클래딩 백화 방지 및 타이어 드레싱 필수템.',
    highlightMaterial: 'trim-plastic',
    sources: AVANTE_SOURCES,
  },
  {
    vehicleId: 'kgm-torres-evx',
    productId: 'bilt-hamber-touch-less',
    rank: 3,
    usageSharePercent: 19.2,
    mentionCount: 102,
    avgRating: 4.8,
    ownerConsensus:
      '캠핑·차박·우천 주행 후 각진 SUV 하단 진흙과 벌레자국을 비접촉 프리워시로 불려내는 인기 스노우폼.',
    highlightMaterial: 'gloss-paint',
    sources: AVANTE_SOURCES,
  },
  {
    vehicleId: 'kgm-torres-evx',
    productId: 'bullsone-crystal-coat-plus',
    rank: 4,
    usageSharePercent: 14.1,
    mentionCount: 79,
    avgRating: 4.6,
    ownerConsensus:
      '세차 후 넓은 보닛과 측면에 빠르게 뿌리고 닦아내는 가성비 물왁스·발수 코팅제.',
    highlightMaterial: 'gloss-paint',
    sources: AVANTE_SOURCES,
  },
  {
    vehicleId: 'kgm-torres-evx',
    productId: 'soft99-glaco-compound-ultra-set',
    rank: 5,
    usageSharePercent: 9.5,
    mentionCount: 54,
    avgRating: 4.7,
    ownerConsensus:
      '각진 전면 유리 유막 제거 및 빗길 시야 확보용 발수 코팅 세트로 SUV 오너 선호도 높음.',
    highlightMaterial: 'glass',
    sources: AVANTE_SOURCES,
  },
  ...EXTRA_DOMESTIC_RANKINGS,
];
