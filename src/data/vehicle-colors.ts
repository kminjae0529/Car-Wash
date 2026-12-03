import type { CarColorPreset } from '@/lib/car-garage-storage';

/**
 * OEM Factory Exterior Paint Colors per Vehicle Model.
 * Only colors that were actually offered for each vehicle at release/sale are listed.
 */

const C = {
  // Hyundai
  atlasWhite: { id: 'atlas-white', nameKo: '아틀라스 화이트', hex: '#f1f5f9', accentHex: '#cbd5e1' },
  serenityWhite: { id: 'serenity-white', nameKo: '세레니티 화이트 펄', hex: '#f4f6f8', accentHex: '#d4dae2' },
  creamyWhite: { id: 'creamy-white', nameKo: '크리미 화이트 펄', hex: '#f3f1ea', accentHex: '#d5d0c3' },
  abyssBlack: { id: 'abyss-black', nameKo: '어비스 블랙 펄', hex: '#1c222a', accentHex: '#0e1217' },
  cyberGrey: { id: 'cyber-grey', nameKo: '사이버 그레이 메탈릭', hex: '#a4adb8', accentHex: '#737d89' },
  ecotronicGrey: { id: 'ecotronic-grey', nameKo: '에코트로닉 그레이 펄', hex: '#545b63', accentHex: '#353b42' },
  nocturneGrey: { id: 'nocturne-grey', nameKo: '녹턴 그레이 메탈릭', hex: '#434a54', accentHex: '#282d35' },
  nocturneGreyMatte: { id: 'nocturne-grey-matte', nameKo: '녹턴 그레이 매트', hex: '#4b525c', accentHex: '#2e343c', isMatteDefault: true },
  gravityGoldMatte: { id: 'gravity-gold-matte', nameKo: '그래비티 골드 매트', hex: '#a89b86', accentHex: '#7c705e', isMatteDefault: true },
  earthyBrassMatte: { id: 'earthy-brass-matte', nameKo: '얼씨 브래스 매트', hex: '#948269', accentHex: '#6b5c47', isMatteDefault: true },
  lucidBlue: { id: 'lucid-blue', nameKo: '루시드 블루 펄', hex: '#28456c', accentHex: '#182b47' },
  digitalTeal: { id: 'digital-teal', nameKo: '디지털 틸 그린 펄', hex: '#2f5855', accentHex: '#1d3a38' },
  perfBlueMatte: { id: 'perf-blue-matte', nameKo: '퍼포먼스 블루 매트', hex: '#6c9ec4', accentHex: '#487699', isMatteDefault: true },
  perfBlue: { id: 'perf-blue', nameKo: '퍼포먼스 블루', hex: '#72a4cb', accentHex: '#4b7aa0' },
  soultronicOrange: { id: 'soultronic-orange', nameKo: '소울트로닉 오렌지 펄', hex: '#c8552d', accentHex: '#8d3619' },
  ultimateRed: { id: 'ultimate-red', nameKo: '얼티메이트 레드 메탈릭', hex: '#8f222b', accentHex: '#5c1218' },
  amazonGrey: { id: 'amazon-grey', nameKo: '아마존 그레이 메탈릭', hex: '#5f6660', accentHex: '#3f4540' },
  metaBlue: { id: 'meta-blue', nameKo: '메타 블루 펄', hex: '#26446b', accentHex: '#162b46' },
  biophilicBlue: { id: 'biophilic-blue', nameKo: '바이오필릭 블루 펄', hex: '#212f48', accentHex: '#131c2e' },
  bambooGreen: { id: 'bamboo-green', nameKo: '밤부 차콜 그린 펄', hex: '#34453d', accentHex: '#202b26' },
  curatedSilver: { id: 'curated-silver', nameKo: '큐레이티드 실버', hex: '#b8bfc7', accentHex: '#8b939c' },
  mirageGreen: { id: 'mirage-green', nameKo: '미라지 그린', hex: '#5b7268', accentHex: '#3c4e46' },
  pineGreenMatte: { id: 'pine-green-matte', nameKo: '파인 그린 매트', hex: '#3b4f44', accentHex: '#25332b', isMatteDefault: true },
  ocadoGreen: { id: 'ocado-green', nameKo: '오카도 그린 펄', hex: '#2d473d', accentHex: '#1b2e27' },
  terracottaOrange: { id: 'terracotta-orange', nameKo: '테라코타 오렌지', hex: '#a65434', accentHex: '#73361e' },
  moonlightCloud: { id: 'moonlight-cloud', nameKo: '문라이트 클라우드', hex: '#23324a', accentHex: '#141e30' },
  tomboyKhaki: { id: 'tomboy-khaki', nameKo: '톰보이 카키', hex: '#6f735e', accentHex: '#4c503f' },
  unbleachedIvory: { id: 'unbleached-ivory', nameKo: '언블리치드 아이보리', hex: '#e5dfd0', accentHex: '#c0b8a4' },
  bijarimKhakiMatte: { id: 'bijarim-khaki-matte', nameKo: '비자림 카키 매트', hex: '#545d4a', accentHex: '#373e30', isMatteDefault: true },
  denimBlue: { id: 'denim-blue', nameKo: '데님 블루', hex: '#3a5574', accentHex: '#243850' },
  titaniumGreyMatte: { id: 'titanium-grey-matte', nameKo: '티타늄 그레이 매트', hex: '#6a7078', accentHex: '#484d54', isMatteDefault: true },
  dynamicYellow: { id: 'dynamic-yellow', nameKo: '다이나믹 옐로우', hex: '#d4a62a', accentHex: '#9c7615' },

  // Kia
  snowWhite: { id: 'snow-white', nameKo: '스노우 화이트 펄', hex: '#f3f5f8', accentHex: '#cfd6df' },
  auroraBlack: { id: 'aurora-black', nameKo: '오로라 블랙 펄', hex: '#1b2028', accentHex: '#0d1015' },
  interstellarGrey: { id: 'interstellar-grey', nameKo: '인터스텔라 그레이', hex: '#4a5059', accentHex: '#2e333b' },
  steelGrey: { id: 'steel-grey', nameKo: '스틸 그레이', hex: '#7a828c', accentHex: '#525861' },
  gravityBlue: { id: 'gravity-blue', nameKo: '그래비티 블루', hex: '#223654', accentHex: '#142238' },
  yachtBlue: { id: 'yacht-blue', nameKo: '요트 블루', hex: '#1f497d', accentHex: '#132f54' },
  runwayRed: { id: 'runway-red', nameKo: '런웨이 레드', hex: '#8f1f2b', accentHex: '#5d1119' },
  moonscapeMatte: { id: 'moonscape-matte', nameKo: '문스케이프 매트 그레이', hex: '#5e646e', accentHex: '#3f444c', isMatteDefault: true },
  ivorySilverMatte: { id: 'ivory-silver-matte', nameKo: '아이보리 매트 실버', hex: '#d3d0c8', accentHex: '#a9a59b', isMatteDefault: true },
  cityscapeGreen: { id: 'cityscape-green', nameKo: '시티스케이프 그린', hex: '#455952', accentHex: '#2c3a35' },
  volcanicSand: { id: 'volcanic-sand', nameKo: '볼캐닉 샌드 브라운', hex: '#635347', accentHex: '#42362d' },
  wolfGrey: { id: 'wolf-grey', nameKo: '울프 그레이', hex: '#8c949e', accentHex: '#606770' },
  pantheraMetal: { id: 'panthera-metal', nameKo: '판테라 메탈', hex: '#474b52', accentHex: '#2c2f36' },
  hichromaRed: { id: 'hichroma-red', nameKo: '하이크로마 레드', hex: '#941c24', accentHex: '#611015' },
  microBlue: { id: 'micro-blue', nameKo: '마이크로 블루', hex: '#1e4e8c', accentHex: '#123360' },
  ascotGreen: { id: 'ascot-green', nameKo: '애스코트 그린', hex: '#2d4739', accentHex: '#1b2d24' },
  milkyBeige: { id: 'milky-beige', nameKo: '밀키 베이지', hex: '#e3dac8', accentHex: '#bfb5a1' },
  aquaMint: { id: 'aqua-mint', nameKo: '아쿠아 민트', hex: '#7fb5b0', accentHex: '#568783' },
  aventurineGreen: { id: 'aventurine-green', nameKo: '어벤추린 그린', hex: '#586d64', accentHex: '#3a4a43' },
  tanBeige: { id: 'tan-beige', nameKo: '탠 베이지', hex: '#b6a389', accentHex: '#87765f' },

  // Genesis
  uyuniWhite: { id: 'uyuni-white', nameKo: '우유니 화이트', hex: '#f4f6f9', accentHex: '#d2d8e1' },
  vikBlack: { id: 'vik-black', nameKo: '비크 블랙', hex: '#191d24', accentHex: '#0c0f14' },
  makaluGrey: { id: 'makalu-grey', nameKo: '마칼루 그레이', hex: '#565c66', accentHex: '#383d45' },
  makaluGreyMatte: { id: 'makalu-grey-matte', nameKo: '마칼루 그레이 매트', hex: '#5a606a', accentHex: '#3b4048', isMatteDefault: true },
  savileSilver: { id: 'savile-silver', nameKo: '세빌 실버', hex: '#b7bec6', accentHex: '#8a929b' },
  tasmanBlue: { id: 'tasman-blue', nameKo: '태즈먼 블루', hex: '#29496b', accentHex: '#19304a' },
  maunaRed: { id: 'mauna-red', nameKo: '마우나 레드', hex: '#7d2029', accentHex: '#501218' },
  storrGreen: { id: 'storr-green', nameKo: '스토르 그린', hex: '#2d443c', accentHex: '#1c2c26' },
  hanaumaMint: { id: 'hanauma-mint', nameKo: '하나우마 민트', hex: '#88b3aa', accentHex: '#5d867e' },

  // KGM (SsangYong)
  grandWhite: { id: 'grand-white', nameKo: '그랜드 화이트', hex: '#f2f4f7', accentHex: '#cdd3dc' },
  spaceBlack: { id: 'space-black', nameKo: '스페이스 블랙', hex: '#1d2128', accentHex: '#0f1217' },
  ironMetal: { id: 'iron-metal', nameKo: '아이언 메탈', hex: '#636a73', accentHex: '#41474f' },
  forestGreen: { id: 'forest-green', nameKo: '포레스트 그린', hex: '#2f4a3f', accentHex: '#1e322a' },
  dandyBlue: { id: 'dandy-blue', nameKo: '댄디 블루', hex: '#26446b', accentHex: '#172c47' },
  latteGreige: { id: 'latte-greige', nameKo: '라떼 그레이지', hex: '#a99f91', accentHex: '#7d7467' },
  platinumGrey: { id: 'platinum-grey', nameKo: '플래티넘 그레이', hex: '#8c939c', accentHex: '#616870' },

  // Renault Korea
  cloudPearl: { id: 'cloud-pearl', nameKo: '클라우드 펄', hex: '#f2f4f6', accentHex: '#cfd4da' },
  metallicBlack: { id: 'metallic-black', nameKo: '메탈릭 블랙', hex: '#1d2128', accentHex: '#0e1116' },
  urbanGrey: { id: 'urban-grey', nameKo: '어반 그레이', hex: '#7c848d', accentHex: '#545b63' },
  satinUrbanGrey: { id: 'satin-urban-grey', nameKo: '새틴 어반 그레이 (무광)', hex: '#7f8790', accentHex: '#575e66', isMatteDefault: true },
  mineralCopper: { id: 'mineral-copper', nameKo: '미네랄 코퍼', hex: '#8c5a44', accentHex: '#5f3b2b' },
  waveBlue: { id: 'wave-blue', nameKo: '웨이브 블루', hex: '#254a75', accentHex: '#163050' },

  // Chevrolet
  pureWhite: { id: 'pure-white', nameKo: '퓨어 화이트', hex: '#f3f5f8', accentHex: '#d0d5dd' },
  modernBlack: { id: 'modern-black', nameKo: '모던 블랙', hex: '#1c2026', accentHex: '#0d1014' },
  sterlingGrey: { id: 'sterling-grey', nameKo: '스털링 그레이', hex: '#68707a', accentHex: '#444b54' },
  pistachioKhaki: { id: 'pistachio-khaki', nameKo: '피스타치오 카키', hex: '#7d8a74', accentHex: '#56614f' },
  milanoRed: { id: 'milano-red', nameKo: '밀라노 레드', hex: '#942129', accentHex: '#611218' },
  riversideBlue: { id: 'riverside-blue', nameKo: '리버사이드 블루', hex: '#224a7d', accentHex: '#143054' },
  shockYellow: { id: 'shock-yellow', nameKo: '쇼크 옐로우', hex: '#d4b429', accentHex: '#9b8116' },

  // Mercedes-Benz
  polarWhite: { id: 'polar-white', nameKo: '폴라 화이트', hex: '#f4f6f8', accentHex: '#d1d7df' },
  obsidianBlack: { id: 'obsidian-black', nameKo: '옵시디언 블랙', hex: '#191d23', accentHex: '#0b0e12' },
  graphiteGrey: { id: 'graphite-grey', nameKo: '그라파이트 그레이', hex: '#484e57', accentHex: '#2d3239' },
  hightechSilver: { id: 'hightech-silver', nameKo: '하이테크 실버', hex: '#bcc3cb', accentHex: '#8d959e' },
  nauticBlue: { id: 'nautic-blue', nameKo: '노틱 블루', hex: '#1f3759', accentHex: '#12233b' },
  seleniteMagno: { id: 'selenite-magno', nameKo: '셀레나이트 그레이 마그노', hex: '#636a74', accentHex: '#424850', isMatteDefault: true },
  verdeSilver: { id: 'verde-silver', nameKo: '베르데 실버', hex: '#97a49e', accentHex: '#6c7872' },

  // BMW
  alpineWhite: { id: 'alpine-white', nameKo: '알파인 화이트', hex: '#f4f6f8', accentHex: '#d2d8e0' },
  blackSapphire: { id: 'black-sapphire', nameKo: '블랙 사파이어', hex: '#1a1f26', accentHex: '#0c0f14' },
  brooklynGrey: { id: 'brooklyn-grey', nameKo: '브루클린 그레이', hex: '#949ca6', accentHex: '#68707a' },
  oxideGrey: { id: 'oxide-grey', nameKo: '옥사이드 그레이', hex: '#7a7772', accentHex: '#54514d' },
  tanzaniteBlue: { id: 'tanzanite-blue', nameKo: '탄자나이트 블루', hex: '#1e3559', accentHex: '#11213a' },
  fireRed: { id: 'fire-red', nameKo: '파이어 레드', hex: '#9c202a', accentHex: '#671219' },
  isleOfManGreen: { id: 'isle-of-man-green', nameKo: '아일 오브 맨 그린', hex: '#1f5946', accentHex: '#123a2d' },
  frozenPureGrey: { id: 'frozen-pure-grey', nameKo: '프로즌 퓨어 그레이', hex: '#78808a', accentHex: '#525962', isMatteDefault: true },

  // Audi
  glacierWhite: { id: 'glacier-white', nameKo: '글레이셔 화이트', hex: '#f2f5f8', accentHex: '#cfd6de' },
  mythosBlack: { id: 'mythos-black', nameKo: '미토스 블랙', hex: '#1a1e24', accentHex: '#0c0f13' },
  daytonaGrey: { id: 'daytona-grey', nameKo: '데이토나 그레이 펄', hex: '#4f555e', accentHex: '#333840' },
  navarraBlue: { id: 'navarra-blue', nameKo: '나바라 블루', hex: '#1d3c6b', accentHex: '#112647' },
  chronosGrey: { id: 'chronos-grey', nameKo: '크로노스 그레이', hex: '#6f736d', accentHex: '#4b4e49' },

  // Tesla
  pearlWhiteMulti: { id: 'pearl-white-multi', nameKo: '펄 화이트 멀티코트', hex: '#f4f6f8', accentHex: '#d0d6de' },
  solidBlack: { id: 'solid-black', nameKo: '솔리드 블랙', hex: '#181c22', accentHex: '#0a0d11' },
  stealthGrey: { id: 'stealth-grey', nameKo: '스텔스 그레이', hex: '#4a5059', accentHex: '#2f343c' },
  quicksilver: { id: 'quicksilver', nameKo: '퀵실버', hex: '#a9b1ba', accentHex: '#7c848e' },
  teslaDeepBlue: { id: 'tesla-deep-blue', nameKo: '딥 블루 메탈릭', hex: '#203b66', accentHex: '#132645' },
  ultraRed: { id: 'ultra-red', nameKo: '울트라 레드', hex: '#8e1b24', accentHex: '#5c1016' },

  // Volvo
  crystalWhite: { id: 'crystal-white', nameKo: '크리스탈 화이트 펄', hex: '#f3f5f7', accentHex: '#d0d6dc' },
  onyxBlack: { id: 'onyx-black', nameKo: '오닉스 블랙', hex: '#1c2026', accentHex: '#0d1014' },
  vapourGrey: { id: 'vapour-grey', nameKo: '베이퍼 그레이', hex: '#8f969e', accentHex: '#636a72' },
  volvoDenimBlue: { id: 'volvo-denim-blue', nameKo: '데님 블루', hex: '#2d455e', accentHex: '#1c2d40' },
  brightDusk: { id: 'bright-dusk', nameKo: '브라이트 더스크', hex: '#b6a89c', accentHex: '#887b70' },
  volvoSageGreen: { id: 'volvo-sage-green', nameKo: '세이지 그린', hex: '#6e7f74', accentHex: '#4b5950' },

  // Porsche
  carraraWhite: { id: 'carrara-white', nameKo: '카라라 화이트 메탈릭', hex: '#f3f5f8', accentHex: '#cfd5dd' },
  jetBlack: { id: 'jet-black', nameKo: '제트 블랙 메탈릭', hex: '#191d24', accentHex: '#0b0e13' },
  crayon: { id: 'crayon', nameKo: '크레용 (초크)', hex: '#cfd1ce', accentHex: '#a3a6a2' },
  gentianBlue: { id: 'gentian-blue', nameKo: '젠션 블루 메탈릭', hex: '#1d3c73', accentHex: '#11264d' },
  guardsRed: { id: 'guards-red', nameKo: '가드 레드', hex: '#b32026', accentHex: '#7a1216' },
  dolomiteSilver: { id: 'dolomite-silver', nameKo: '돌로마이트 실버', hex: '#b5bcc4', accentHex: '#889099' },
  frozenBlue: { id: 'frozen-blue', nameKo: '프로즌 블루 메탈릭', hex: '#8da9c4', accentHex: '#617d99' },
} as const satisfies Record<string, CarColorPreset>;

const VEHICLE_OEM_COLORS: Readonly<Record<string, readonly CarColorPreset[]>> = {
  // 현대자동차 (18)
  'hyundai-ioniq-5': [C.atlasWhite, C.abyssBlack, C.cyberGrey, C.gravityGoldMatte, C.lucidBlue, C.digitalTeal, C.ecotronicGrey],
  'hyundai-ioniq-5-n': [C.perfBlueMatte, C.atlasWhite, C.abyssBlack, C.soultronicOrange, C.ecotronicGrey],
  'hyundai-ioniq-6': [C.serenityWhite, C.abyssBlack, C.biophilicBlue, C.gravityGoldMatte, C.nocturneGrey, C.digitalTeal],
  'hyundai-ioniq-9': [C.serenityWhite, C.abyssBlack, C.curatedSilver, C.biophilicBlue, C.ocadoGreen, C.nocturneGrey],
  'hyundai-avante-cn7': [C.atlasWhite, C.abyssBlack, C.cyberGrey, C.ecotronicGrey, C.metaBlue, C.ultimateRed, C.amazonGrey],
  'hyundai-sonata': [C.serenityWhite, C.abyssBlack, C.nocturneGrey, C.curatedSilver, C.biophilicBlue, C.ultimateRed],
  'hyundai-grandeur-gn7': [C.serenityWhite, C.abyssBlack, C.nocturneGrey, C.nocturneGreyMatte, C.curatedSilver, C.bambooGreen, C.biophilicBlue],
  'hyundai-kona': [C.atlasWhite, C.abyssBlack, C.cyberGrey, C.mirageGreen, C.metaBlue, C.ultimateRed],
  'hyundai-tucson': [C.creamyWhite, C.abyssBlack, C.amazonGrey, C.pineGreenMatte, C.ultimateRed, C.nocturneGrey],
  'hyundai-santafe-mx5': [C.creamyWhite, C.abyssBlack, C.earthyBrassMatte, C.nocturneGrey, C.terracottaOrange, C.ocadoGreen],
  'hyundai-palisade': [C.creamyWhite, C.abyssBlack, C.nocturneGrey, C.moonlightCloud, C.ocadoGreen, C.curatedSilver],
  'hyundai-casper': [C.atlasWhite, C.tomboyKhaki, C.unbleachedIvory, C.soultronicOrange, C.bijarimKhakiMatte, C.abyssBlack],
  'hyundai-venue': [C.atlasWhite, C.abyssBlack, C.denimBlue, C.cyberGrey, C.ultimateRed],
  'hyundai-staria': [C.creamyWhite, C.abyssBlack, C.curatedSilver, C.nocturneGrey, C.moonlightCloud, C.dynamicYellow],
  'hyundai-nexo': [C.creamyWhite, C.titaniumGreyMatte, C.moonlightCloud, C.abyssBlack],
  'hyundai-veloster-n': [C.perfBlue, C.atlasWhite, C.abyssBlack, C.ultimateRed, C.nocturneGreyMatte],
  'hyundai-genesis-coupe': [C.atlasWhite, C.abyssBlack, C.ultimateRed, C.dynamicYellow, C.lucidBlue],
  'hyundai-i30': [C.atlasWhite, C.abyssBlack, C.ultimateRed, C.lucidBlue, C.curatedSilver],
  'hyundai-porter2': [C.creamyWhite, C.curatedSilver, C.denimBlue],

  // 기아 (19)
  'kia-morning': [C.snowWhite, C.auroraBlack, C.milkyBeige, C.aquaMint, C.steelGrey, C.aventurineGreen],
  'kia-ray': [C.snowWhite, C.auroraBlack, C.milkyBeige, C.aquaMint, C.steelGrey],
  'kia-k5': [C.snowWhite, C.auroraBlack, C.interstellarGrey, C.wolfGrey, C.yachtBlue, C.runwayRed],
  'kia-k8': [C.snowWhite, C.auroraBlack, C.interstellarGrey, C.steelGrey, C.gravityBlue, C.moonscapeMatte],
  'kia-k9': [C.snowWhite, C.auroraBlack, C.pantheraMetal, C.gravityBlue, C.volcanicSand],
  'kia-seltos': [C.snowWhite, C.auroraBlack, C.gravityBlue, C.steelGrey, C.milkyBeige],
  'kia-niro': [C.snowWhite, C.auroraBlack, C.cityscapeGreen, C.interstellarGrey, C.steelGrey],
  'kia-sportage': [C.snowWhite, C.auroraBlack, C.wolfGrey, C.gravityBlue, C.cityscapeGreen, C.steelGrey],
  'kia-sorento-mq4': [C.snowWhite, C.auroraBlack, C.interstellarGrey, C.gravityBlue, C.volcanicSand, C.cityscapeGreen],
  'kia-carnival-ka4': [C.snowWhite, C.auroraBlack, C.pantheraMetal, C.ivorySilverMatte, C.gravityBlue],
  'kia-ev3': [C.snowWhite, C.auroraBlack, C.ivorySilverMatte, C.aventurineGreen, C.steelGrey],
  'kia-ev4': [C.snowWhite, C.auroraBlack, C.ivorySilverMatte, C.wolfGrey, C.yachtBlue, C.aventurineGreen],
  'kia-ev6': [C.snowWhite, C.auroraBlack, C.moonscapeMatte, C.runwayRed, C.yachtBlue, C.wolfGrey],
  'kia-ev9': [C.snowWhite, C.auroraBlack, C.ivorySilverMatte, C.pantheraMetal, C.gravityBlue, C.aventurineGreen],
  'kia-tasman': [C.snowWhite, C.auroraBlack, C.tanBeige, C.interstellarGrey, C.cityscapeGreen, C.runwayRed],
  'kia-stinger': [C.snowWhite, C.auroraBlack, C.pantheraMetal, C.hichromaRed, C.microBlue, C.ascotGreen],
  'kia-mohave': [C.snowWhite, C.auroraBlack, C.steelGrey, C.gravityBlue, C.volcanicSand],
  'kia-k7': [C.snowWhite, C.auroraBlack, C.steelGrey, C.gravityBlue, C.pantheraMetal],
  'kia-k3': [C.snowWhite, C.auroraBlack, C.steelGrey, C.runwayRed, C.gravityBlue],

  // 제네시스 (7) — 360° VR 원본이 비크 블랙이므로 기본 색상을 비크 블랙으로 매칭
  'genesis-g70': [C.vikBlack, C.uyuniWhite, C.makaluGrey, C.tasmanBlue, C.maunaRed, C.savileSilver],
  'genesis-g80': [C.vikBlack, C.uyuniWhite, C.makaluGrey, C.makaluGreyMatte, C.savileSilver, C.tasmanBlue, C.storrGreen],
  'genesis-g90': [C.vikBlack, C.uyuniWhite, C.makaluGrey, C.savileSilver, C.tasmanBlue, C.storrGreen],
  'genesis-gv60': [C.vikBlack, C.uyuniWhite, C.hanaumaMint, C.savileSilver, C.makaluGreyMatte, C.maunaRed],
  'genesis-gv70': [C.vikBlack, C.uyuniWhite, C.makaluGrey, C.makaluGreyMatte, C.savileSilver, C.storrGreen, C.maunaRed],
  'genesis-gv80': [C.vikBlack, C.uyuniWhite, C.makaluGrey, C.makaluGreyMatte, C.storrGreen, C.savileSilver, C.tasmanBlue],
  'genesis-gv80-coupe': [C.uyuniWhite, C.vikBlack, C.makaluGreyMatte, C.tasmanBlue, C.maunaRed, C.storrGreen],

  // 쌍용 (KGM) (8)
  'kgm-torres': [C.grandWhite, C.spaceBlack, C.ironMetal, C.forestGreen, C.dandyBlue, C.latteGreige],
  'kgm-torres-evx': [C.grandWhite, C.spaceBlack, C.latteGreige, C.ironMetal, C.forestGreen, C.platinumGrey],
  'kgm-tivoli': [C.grandWhite, C.spaceBlack, C.ironMetal, C.dandyBlue, C.platinumGrey],
  'kgm-actyon': [C.grandWhite, C.spaceBlack, C.dandyBlue, C.forestGreen, C.ironMetal, C.latteGreige],
  'kgm-musso': [C.grandWhite, C.spaceBlack, C.ironMetal, C.dandyBlue, C.platinumGrey],
  'kgm-musso-ev': [C.grandWhite, C.spaceBlack, C.ironMetal, C.forestGreen, C.latteGreige],
  'kgm-korando': [C.grandWhite, C.spaceBlack, C.ironMetal, C.dandyBlue, C.platinumGrey],
  'kgm-rexton': [C.grandWhite, C.spaceBlack, C.ironMetal, C.forestGreen, C.platinumGrey],

  // 르노코리아 (5)
  'renault-grand-koleos': [C.cloudPearl, C.metallicBlack, C.urbanGrey, C.satinUrbanGrey, C.mineralCopper],
  'renault-qm6': [C.cloudPearl, C.metallicBlack, C.urbanGrey, C.waveBlue],
  'renault-arkana': [C.cloudPearl, C.metallicBlack, C.urbanGrey, C.waveBlue, C.mineralCopper],
  'renault-sm6': [C.cloudPearl, C.metallicBlack, C.urbanGrey, C.waveBlue],
  'renault-sm5': [C.cloudPearl, C.metallicBlack, C.urbanGrey],

  // 쉐보레 (8)
  'chevrolet-trax': [C.pureWhite, C.modernBlack, C.sterlingGrey, C.pistachioKhaki, C.milanoRed],
  'chevrolet-trailblazer': [C.pureWhite, C.modernBlack, C.sterlingGrey, C.pistachioKhaki, C.riversideBlue],
  'chevrolet-colorado': [C.pureWhite, C.modernBlack, C.sterlingGrey, C.milanoRed, C.riversideBlue],
  'chevrolet-traverse': [C.pureWhite, C.modernBlack, C.sterlingGrey, C.milanoRed],
  'chevrolet-tahoe': [C.pureWhite, C.modernBlack, C.sterlingGrey],
  'chevrolet-malibu': [C.pureWhite, C.modernBlack, C.sterlingGrey, C.riversideBlue],
  'chevrolet-spark': [C.pureWhite, C.modernBlack, C.milanoRed, C.riversideBlue, C.pistachioKhaki],
  'chevrolet-camaro': [C.pureWhite, C.modernBlack, C.milanoRed, C.riversideBlue, C.shockYellow],

  // 메르세데스-벤츠 (11)
  'benz-a-class': [C.polarWhite, C.obsidianBlack, C.graphiteGrey, C.hightechSilver, C.nauticBlue],
  'benz-cla': [C.polarWhite, C.obsidianBlack, C.graphiteGrey, C.hightechSilver, C.nauticBlue],
  'benz-c-class': [C.polarWhite, C.obsidianBlack, C.graphiteGrey, C.hightechSilver, C.nauticBlue],
  'benz-e-class': [C.polarWhite, C.obsidianBlack, C.graphiteGrey, C.hightechSilver, C.nauticBlue, C.verdeSilver],
  'benz-s-class': [C.polarWhite, C.obsidianBlack, C.graphiteGrey, C.hightechSilver, C.nauticBlue, C.seleniteMagno],
  'benz-glc': [C.polarWhite, C.obsidianBlack, C.graphiteGrey, C.hightechSilver, C.nauticBlue],
  'benz-gle': [C.polarWhite, C.obsidianBlack, C.graphiteGrey, C.hightechSilver, C.seleniteMagno],
  'benz-gls': [C.obsidianBlack, C.polarWhite, C.graphiteGrey, C.hightechSilver, C.seleniteMagno],
  'benz-g-class': [C.obsidianBlack, C.polarWhite, C.seleniteMagno, C.graphiteGrey, C.nauticBlue],
  'benz-eqe': [C.obsidianBlack, C.polarWhite, C.hightechSilver, C.seleniteMagno, C.nauticBlue],
  'benz-cls': [C.polarWhite, C.obsidianBlack, C.graphiteGrey, C.hightechSilver, C.seleniteMagno],

  // BMW (11)
  'bmw-3-series': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.tanzaniteBlue, C.fireRed],
  'bmw-4-series': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.tanzaniteBlue, C.fireRed],
  'bmw-5-series': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.oxideGrey, C.tanzaniteBlue, C.frozenPureGrey],
  'bmw-7-series': [C.blackSapphire, C.alpineWhite, C.oxideGrey, C.tanzaniteBlue, C.frozenPureGrey],
  'bmw-x1': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.tanzaniteBlue],
  'bmw-x3': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.tanzaniteBlue, C.oxideGrey],
  'bmw-x5': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.tanzaniteBlue, C.frozenPureGrey],
  'bmw-x6': [C.blackSapphire, C.alpineWhite, C.brooklynGrey, C.frozenPureGrey, C.tanzaniteBlue],
  'bmw-x7': [C.blackSapphire, C.alpineWhite, C.oxideGrey, C.tanzaniteBlue, C.frozenPureGrey],
  'bmw-i5': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.fireRed, C.tanzaniteBlue],
  'bmw-m3': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.isleOfManGreen, C.fireRed, C.frozenPureGrey],

  // 아우디 (9)
  'audi-a4': [C.glacierWhite, C.mythosBlack, C.daytonaGrey, C.navarraBlue, C.chronosGrey],
  'audi-a6': [C.glacierWhite, C.mythosBlack, C.daytonaGrey, C.navarraBlue, C.chronosGrey],
  'audi-a7': [C.glacierWhite, C.mythosBlack, C.daytonaGrey, C.navarraBlue, C.chronosGrey],
  'audi-a8': [C.mythosBlack, C.glacierWhite, C.daytonaGrey, C.navarraBlue],
  'audi-q3': [C.glacierWhite, C.mythosBlack, C.chronosGrey, C.daytonaGrey, C.navarraBlue],
  'audi-q4-etron': [C.glacierWhite, C.mythosBlack, C.daytonaGrey, C.navarraBlue],
  'audi-q5': [C.glacierWhite, C.mythosBlack, C.daytonaGrey, C.navarraBlue, C.chronosGrey],
  'audi-q7': [C.mythosBlack, C.glacierWhite, C.daytonaGrey, C.navarraBlue],
  'audi-q8': [C.daytonaGrey, C.mythosBlack, C.glacierWhite, C.navarraBlue],

  // 테슬라 (5)
  'tesla-model-3': [C.pearlWhiteMulti, C.solidBlack, C.stealthGrey, C.quicksilver, C.teslaDeepBlue, C.ultraRed],
  'tesla-model-y': [C.pearlWhiteMulti, C.solidBlack, C.stealthGrey, C.quicksilver, C.teslaDeepBlue, C.ultraRed],
  'tesla-model-s': [C.pearlWhiteMulti, C.solidBlack, C.stealthGrey, C.teslaDeepBlue, C.ultraRed],
  'tesla-model-x': [C.pearlWhiteMulti, C.solidBlack, C.stealthGrey, C.teslaDeepBlue, C.ultraRed],
  'tesla-cybertruck': [C.quicksilver, C.solidBlack, C.stealthGrey],

  // 볼보 (7)
  'volvo-xc40': [C.crystalWhite, C.onyxBlack, C.vapourGrey, C.volvoSageGreen, C.volvoDenimBlue],
  'volvo-ex30': [C.crystalWhite, C.onyxBlack, C.vapourGrey, C.volvoDenimBlue],
  'volvo-xc60': [C.crystalWhite, C.onyxBlack, C.vapourGrey, C.volvoDenimBlue, C.brightDusk, C.volvoSageGreen],
  'volvo-xc90': [C.crystalWhite, C.onyxBlack, C.vapourGrey, C.volvoDenimBlue, C.brightDusk],
  'volvo-s60': [C.crystalWhite, C.onyxBlack, C.volvoDenimBlue, C.brightDusk, C.vapourGrey],
  'volvo-s90': [C.crystalWhite, C.onyxBlack, C.volvoDenimBlue, C.vapourGrey, C.brightDusk],
  'volvo-v60': [C.crystalWhite, C.onyxBlack, C.volvoDenimBlue, C.vapourGrey, C.brightDusk],

  // 포르쉐 (6)
  'porsche-911': [C.carraraWhite, C.jetBlack, C.guardsRed, C.crayon, C.gentianBlue, C.dolomiteSilver],
  'porsche-panamera': [C.carraraWhite, C.jetBlack, C.crayon, C.gentianBlue, C.dolomiteSilver],
  'porsche-macan': [C.carraraWhite, C.jetBlack, C.crayon, C.gentianBlue, C.dolomiteSilver],
  'porsche-718': [C.guardsRed, C.carraraWhite, C.jetBlack, C.crayon, C.gentianBlue],
  'porsche-cayenne': [C.carraraWhite, C.jetBlack, C.crayon, C.gentianBlue, C.dolomiteSilver],
  'porsche-taycan': [C.carraraWhite, C.jetBlack, C.crayon, C.gentianBlue, C.guardsRed, C.frozenBlue],
};

const DEFAULT_FALLBACK_COLORS: readonly CarColorPreset[] = [
  C.atlasWhite,
  C.abyssBlack,
  C.cyberGrey,
  C.nocturneGrey,
  C.lucidBlue,
];

/**
 * Returns the OEM exterior paint colors actually offered for the given vehicle.
 */
export function getVehicleColorPresets(
  vehicleId: string,
): readonly CarColorPreset[] {
  return VEHICLE_OEM_COLORS[vehicleId] ?? DEFAULT_FALLBACK_COLORS;
}

/**
 * Resolves a stored colorId against the vehicle's actual OEM color palette,
 * falling back cleanly to the vehicle's primary release color if not available.
 */
export function resolveVehicleColorPreset(
  vehicleId: string,
  colorId: string,
): CarColorPreset {
  const presets = getVehicleColorPresets(vehicleId);
  return presets.find((c) => c.id === colorId) ?? presets[0]!;
}
