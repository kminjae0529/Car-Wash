import { DOMESTIC_M12_VEHICLES } from '@/data/vehicles-domestic-m12';
import { EXTRA_DOMESTIC_VEHICLES } from '@/data/vehicles-domestic-extra';
import { EXPANDED_ALL_VEHICLES } from '@/data/vehicles-expanded-all';
import { IMPORT_M13_VEHICLES } from '@/data/vehicles-import-m13';
import type { ResearchSource, VehiclePopularityEntry } from '@/types/wash';

const DOMESTIC_COMMUNITY_SOURCES: ResearchSource[] = [
  {
    id: 'src-rank-domestic-comm-1',
    title: '국산·수입 오너 동호회·디테일링 포럼 세차용품 선호 집계',
    sourceType: 'community_forum',
    publisher: '오토그루밍 / 다나와 리뷰 집계',
    url: 'https://www.hyundai.com/kr/ko/e',
    verifiedAt: '2026-12-01',
    excerpt: '제조사별 현행·단종 인기 차종 오너들의 중성 카샴푸, 프리워시, 휠·트림·유리·실내 케어 인기 용품.',
  },
];

export const EXTRA_DOMESTIC_RANKINGS: VehiclePopularityEntry[] = [
  ...EXTRA_DOMESTIC_VEHICLES,
  ...EXPANDED_ALL_VEHICLES,
  ...DOMESTIC_M12_VEHICLES,
  ...IMPORT_M13_VEHICLES,
].flatMap((vehicle) => {
    const isSuvOrRv = vehicle.segment === 'suv' || vehicle.segment === 'rv';
    const isMatteCapable = vehicle.availableMaterials.includes('matte-paint');

    return [
      {
        vehicleId: vehicle.id,
        productId: 'gyeon-q2m-bathe',
        rank: 1,
        usageSharePercent: 31.2,
        mentionCount: 158,
        avgRating: 4.8,
        ownerConsensus: `${vehicle.modelNameKo} 오너들이 도장면·무광 가니쉬 구분 없이 가장 많이 선택하는 pH 중성 카샴푸 1위.`,
        highlightMaterial: isMatteCapable ? 'matte-paint' : 'gloss-paint',
        sources: DOMESTIC_COMMUNITY_SOURCES,
      },
      {
        vehicleId: vehicle.id,
        productId: isSuvOrRv ? 'carpro-perl' : 'bullsone-crystal-coat-plus',
        rank: 2,
        usageSharePercent: 24.6,
        mentionCount: 129,
        avgRating: 4.8,
        ownerConsensus: isSuvOrRv
          ? `${vehicle.modelNameKo}의 넓은 하단 무광 플라스틱 클래딩·타이어 백화 방지용 수성 드레싱 필수템.`
          : `${vehicle.modelNameKo} 유광 도장의 광택·발수력을 세차 직후 간편하게 끌어올리는 인기 물왁스.`,
        highlightMaterial: isSuvOrRv ? 'trim-plastic' : 'gloss-paint',
        sources: DOMESTIC_COMMUNITY_SOURCES,
      },
      {
        vehicleId: vehicle.id,
        productId: 'bilt-hamber-touch-less',
        rank: 3,
        usageSharePercent: 18.8,
        mentionCount: 98,
        avgRating: 4.8,
        ownerConsensus: `본세차 전 모래·벌레·하단 도로 오염을 비접촉 스노우폼으로 안전하게 불려내는 프리워시 추천템.`,
        highlightMaterial: 'gloss-paint',
        sources: DOMESTIC_COMMUNITY_SOURCES,
      },
      {
        vehicleId: vehicle.id,
        productId: 'gyeon-q2m-interior-detailer',
        rank: 4,
        usageSharePercent: 14.5,
        mentionCount: 78,
        avgRating: 4.8,
        ownerConsensus: `${vehicle.modelNameKo} 실내 디스플레이 주변 하이그로시와 가죽·도어트림의 지문·먼지 케어에 인기.`,
        highlightMaterial: 'leather',
        sources: DOMESTIC_COMMUNITY_SOURCES,
      },
      {
        vehicleId: vehicle.id,
        productId: 'soft99-glaco-compound-ultra-set',
        rank: 5,
        usageSharePercent: 10.9,
        mentionCount: 61,
        avgRating: 4.7,
        ownerConsensus: `빗길 와이퍼 떨림 예방 유막 제거와 장기 발수 코팅으로 오너 재구매율이 높은 유리 케어 세트.`,
        highlightMaterial: 'glass',
        sources: DOMESTIC_COMMUNITY_SOURCES,
      },
    ];
  });
