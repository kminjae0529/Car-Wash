import type {
  ProductCategory,
  SourceType,
  SurfaceMaterialId,
  VehicleSegment,
} from '@/types/wash';

export const PRODUCT_CATEGORY_LABELS: Readonly<Record<ProductCategory, string>> = {
  car_shampoo: '카샴푸',
  prewash: '프리워시',
  rinseless: '린스리스',
  decontamination: '철분·타르',
  sealant_qd: '물왁스·실런트',
  leather_interior: '가죽·실내',
  wheel_tire: '휠·타이어',
  glass_care: '유리 관리',
};

export const SURFACE_MATERIAL_LABELS: Readonly<Record<SurfaceMaterialId, string>> = {
  'gloss-paint': '유광 도장',
  'matte-paint': '무광 도장',
  ppf: 'PPF 보호필름',
  leather: '천연·인조 가죽',
  alcantara: '알칸타라',
  'trim-plastic': '플라스틱 트림',
  'wheels-tires': '휠·타이어',
  glass: '유리·발수',
};

export const VEHICLE_SEGMENT_LABELS: Readonly<Record<VehicleSegment, string>> = {
  sedan: '세단',
  suv: 'SUV',
  ev: '전기차(EV)',
  rv: 'RV·패밀리카',
  luxury: '럭셔리',
};

export const SOURCE_TYPE_LABELS: Readonly<Record<SourceType, string>> = {
  manufacturer_spec: '제조사 공식 스펙',
  community_forum: '오너 커뮤니티',
  detailing_guide: '디테일링 가이드',
  review_aggregation: '사용자 리뷰 집계',
};
