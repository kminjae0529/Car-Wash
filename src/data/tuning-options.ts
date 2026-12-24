import { TunedCarSchema, type TunedCar } from '@/types/wash';

export type TuningBaseId = TunedCar['baseId'];

export const DEFAULT_TUNED_CAR: TunedCar = Object.freeze({
  vehicleId: null,
  baseId: 'suv',
  name: '나만의 자동차',
  paintHex: '#c2410c',
  finish: 'gloss',
  roof: 'body',
  decal: 'none',
  wheelDesign: 'stock',
  wheelHex: '#c9ccd0',
  caliperHex: '#d1202f',
  tint: 'light',
  rideHeight: 'stock',
  spoiler: 'none',
  glowHex: null,
  lights: 'off',
});

export interface TuningOption {
  value: string | null;
  labelKo: string;
  /** Shown as a color swatch */
  hex?: string;
}

export interface TuningGroup {
  field: keyof TunedCar;
  labelKo: string;
  options: readonly TuningOption[];
}

export type TuningView = 'whole' | 'side' | 'wheel' | 'rear' | 'roof';

export interface TuningCategory {
  id: string;
  labelKo: string;
  /** Where the camera goes to show this part */
  view: TuningView;
  groups: readonly TuningGroup[];
}

export const TUNING_CATEGORIES: readonly TuningCategory[] = [
  {
    id: 'base',
    labelKo: '차체',
    view: 'whole',
    groups: [
      {
        field: 'baseId',
        labelKo: '기본 차체',
        options: [
          { value: 'suv', labelKo: '준중형 SUV' },
          { value: 'large-suv', labelKo: '대형 SUV' },
          { value: 'wagon', labelKo: '왜건' },
          { value: 'sports', labelKo: '콘셉트 스포츠카' },
        ],
      },
    ],
  },
  {
    id: 'paint',
    labelKo: '도색',
    view: 'whole',
    groups: [
      {
        field: 'paintHex',
        labelKo: '색상',
        options: [
          { value: '#c2410c', labelKo: '선셋 오렌지', hex: '#c2410c' },
          { value: '#8f0f1a', labelKo: '캔디 레드', hex: '#8f0f1a' },
          { value: '#e3a008', labelKo: '스피드 옐로', hex: '#e3a008' },
          { value: '#12402c', labelKo: '브리티시 그린', hex: '#12402c' },
          { value: '#123a7a', labelKo: '딥 블루', hex: '#123a7a' },
          { value: '#5f7f95', labelKo: '아이스 블루', hex: '#5f7f95' },
          { value: '#35234f', labelKo: '미드나잇 퍼플', hex: '#35234f' },
          { value: '#d6a2b2', labelKo: '체리블로섬 핑크', hex: '#d6a2b2' },
          { value: '#eceeec', labelKo: '펄 화이트', hex: '#eceeec' },
          { value: '#a9adb1', labelKo: '실버', hex: '#a9adb1' },
          { value: '#5b6066', labelKo: '티타늄 그레이', hex: '#5b6066' },
          { value: '#0c0d0f', labelKo: '제트 블랙', hex: '#0c0d0f' },
        ],
      },
      {
        field: 'finish',
        labelKo: '마감',
        options: [
          { value: 'gloss', labelKo: '유광' },
          { value: 'metallic', labelKo: '메탈릭' },
          { value: 'matte', labelKo: '무광' },
        ],
      },
    ],
  },
  {
    id: 'wrap',
    labelKo: '랩핑',
    view: 'roof',
    groups: [
      {
        field: 'decal',
        labelKo: '데칼',
        options: [
          { value: 'none', labelKo: '없음' },
          { value: 'twin', labelKo: '듀얼 스트라이프' },
          { value: 'side', labelKo: '사이드 라인' },
        ],
      },
      {
        field: 'roof',
        labelKo: '지붕',
        options: [
          { value: 'body', labelKo: '차체 색' },
          { value: 'black', labelKo: '블랙' },
          { value: 'white', labelKo: '화이트' },
        ],
      },
    ],
  },
  {
    id: 'wheel',
    labelKo: '휠',
    view: 'wheel',
    groups: [
      {
        field: 'wheelDesign',
        labelKo: '디자인',
        options: [
          { value: 'stock', labelKo: '순정' },
          { value: 'five', labelKo: '5스포크' },
          { value: 'multi', labelKo: '멀티 스포크' },
          { value: 'mesh', labelKo: '메시' },
          { value: 'turbine', labelKo: '터빈' },
          { value: 'disc', labelKo: '에어로 디스크' },
        ],
      },
      {
        field: 'wheelHex',
        labelKo: '휠 색',
        options: [
          { value: '#c9ccd0', labelKo: '실버', hex: '#c9ccd0' },
          { value: '#53575d', labelKo: '건메탈', hex: '#53575d' },
          { value: '#141518', labelKo: '블랙', hex: '#141518' },
          { value: '#8c6239', labelKo: '브론즈', hex: '#8c6239' },
          { value: '#c79a3e', labelKo: '골드', hex: '#c79a3e' },
          { value: '#eceef0', labelKo: '화이트', hex: '#eceef0' },
        ],
      },
    ],
  },
  {
    id: 'brake',
    labelKo: '브레이크',
    view: 'wheel',
    groups: [
      {
        field: 'caliperHex',
        labelKo: '캘리퍼 색',
        options: [
          { value: '#d1202f', labelKo: '레드', hex: '#d1202f' },
          { value: '#f2b705', labelKo: '옐로', hex: '#f2b705' },
          { value: '#1a56c4', labelKo: '블루', hex: '#1a56c4' },
          { value: '#3ba55d', labelKo: '그린', hex: '#3ba55d' },
          { value: '#e8590c', labelKo: '오렌지', hex: '#e8590c' },
          { value: '#2a2d33', labelKo: '블랙', hex: '#2a2d33' },
        ],
      },
    ],
  },
  {
    id: 'ride',
    labelKo: '차고',
    view: 'side',
    groups: [
      {
        field: 'rideHeight',
        labelKo: '차고 높이',
        options: [
          { value: 'low', labelKo: '에어 서스펜션' },
          { value: 'sport', labelKo: '로우다운' },
          { value: 'stock', labelKo: '순정' },
          { value: 'lift', labelKo: '리프트업' },
        ],
      },
    ],
  },
  {
    id: 'spoiler',
    labelKo: '스포일러',
    view: 'rear',
    groups: [
      {
        field: 'spoiler',
        labelKo: '스포일러',
        options: [
          { value: 'none', labelKo: '없음' },
          { value: 'lip', labelKo: '립 스포일러' },
          { value: 'wing', labelKo: 'GT 윙' },
        ],
      },
    ],
  },
  {
    id: 'tint',
    labelKo: '틴팅',
    view: 'side',
    groups: [
      {
        field: 'tint',
        labelKo: '유리 농도',
        options: [
          { value: 'clear', labelKo: '투명' },
          { value: 'light', labelKo: '연하게' },
          { value: 'medium', labelKo: '중간' },
          { value: 'dark', labelKo: '진하게' },
        ],
      },
    ],
  },
  {
    id: 'light',
    labelKo: '조명',
    view: 'side',
    groups: [
      {
        field: 'glowHex',
        labelKo: '언더글로',
        options: [
          { value: null, labelKo: '끄기' },
          { value: '#22b8ff', labelKo: '블루', hex: '#22b8ff' },
          { value: '#9b4dff', labelKo: '퍼플', hex: '#9b4dff' },
          { value: '#ff2e63', labelKo: '핑크', hex: '#ff2e63' },
          { value: '#2ee59d', labelKo: '민트', hex: '#2ee59d' },
          { value: '#ffffff', labelKo: '화이트', hex: '#ffffff' },
        ],
      },
      {
        field: 'lights',
        labelKo: '헤드라이트',
        options: [
          { value: 'off', labelKo: '끄기' },
          { value: 'on', labelKo: '켜기' },
        ],
      },
    ],
  },
];

/** Returns the same car when the value does not fit the field */
export function applyTuningOption(
  car: TunedCar,
  field: keyof TunedCar,
  value: string | null,
): TunedCar {
  const parsed = TunedCarSchema.safeParse({ ...car, [field]: value });
  return parsed.success ? parsed.data : car;
}

/** Picks one option per part. The body and the name stay */
export function randomizeTuning(
  car: TunedCar,
  random: () => number = Math.random,
  categories: readonly TuningCategory[] = TUNING_CATEGORIES,
): TunedCar {
  return categories.flatMap(({ groups }) => groups)
    .filter(({ field }) => field !== 'baseId')
    .reduce((next, { field, options }) => {
      const pick =
        options[Math.min(options.length - 1, Math.floor(random() * options.length))];
      return pick ? applyTuningOption(next, field, pick.value) : next;
    }, car);
}
