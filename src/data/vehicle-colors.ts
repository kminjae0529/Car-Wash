import type { CarColorPreset } from '@/lib/car-garage-storage';
import { VEHICLE_PHOTO_PAINT } from '@/data/vehicle-photo-paint';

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
  celadonGreyMatte: { id: 'celadon-grey-matte', nameKo: '셀라돈 그레이 매트', hex: '#7a8480', accentHex: '#525b57', isMatteDefault: true },
  ionosphereGreen: { id: 'ionosphere-green', nameKo: '이오노스피어 그린 펄', hex: '#283e39', accentHex: '#182824' },
  sunsetBrown: { id: 'sunset-brown', nameKo: '선셋 브라운 펄', hex: '#5e463b', accentHex: '#3e2d25' },
  buttercreamYellow: { id: 'buttercream-yellow', nameKo: '버터크림 옐로우 펄', hex: '#e4d59b', accentHex: '#b3a36a' },
  siennaOrange: { id: 'sienna-orange', nameKo: '시에나 오렌지 메탈릭', hex: '#b85a2d', accentHex: '#7f3a1a' },
  aeroSilverMatte: { id: 'aero-silver-matte', nameKo: '에어로 실버 매트', hex: '#b2b8c0', accentHex: '#848b94', isMatteDefault: true },
  duskBlueMatte: { id: 'dusk-blue-matte', nameKo: '더스크 블루 매트', hex: '#435870', accentHex: '#2a394b', isMatteDefault: true },
  sonicBlue: { id: 'sonic-blue', nameKo: '소닉 블루', hex: '#2c5e8a', accentHex: '#1b3d5c' },
  igniteFlame: { id: 'ignite-flame', nameKo: '이그나이트 플레임', hex: '#b8292b', accentHex: '#7e191b' },
  shootingStarGreyMatte: { id: 'shooting-star-grey-matte', nameKo: '슈팅스타 그레이 매트', hex: '#60666e', accentHex: '#3e434a', isMatteDefault: true },
  organicBronzeMatte: { id: 'organic-bronze-matte', nameKo: '유기 브론즈 매트', hex: '#6f6253', accentHex: '#4a4035', isMatteDefault: true },
  whiteCream: { id: 'white-cream', nameKo: '화이트 크림', hex: '#f3f1ea', accentHex: '#d3cfc3' },
  polarWhiteHy: { id: 'polar-white-hy', nameKo: '폴라 화이트', hex: '#f4f6f8', accentHex: '#d1d7df' },
  phantomBlackHy: { id: 'phantom-black', nameKo: '팬텀 블랙', hex: '#1a1e24', accentHex: '#0c0f14' },
  ironGrey: { id: 'iron-grey', nameKo: '아이언 그레이', hex: '#5b616a', accentHex: '#3b4048' },
  sleekSilver: { id: 'sleek-silver', nameKo: '슬릭 실버', hex: '#b9c0c8', accentHex: '#8b929b' },
  oxfordBlue: { id: 'oxford-blue', nameKo: '옥스포드 블루', hex: '#1e3252', accentHex: '#111e33' },
  fieryRed: { id: 'fiery-red', nameKo: '파이어리 레드', hex: '#992229', accentHex: '#631218' },
  marinaBlue: { id: 'marina-blue', nameKo: '마리나 블루', hex: '#285282', accentHex: '#173457' },
  magneticForce: { id: 'magnetic-force', nameKo: '마그네틱 포스', hex: '#596068', accentHex: '#3a3f46' },
  taigaBrown: { id: 'taiga-brown', nameKo: '타이가 브라운', hex: '#54463b', accentHex: '#362c24' },
  rainForest: { id: 'rain-forest', nameKo: '레인 포레스트', hex: '#2c4239', accentHex: '#1a2923' },
  ecruBeige: { id: 'ecru-beige', nameKo: '에크루 베이지', hex: '#cfc5b2', accentHex: '#9e9481' },
  darkMocha: { id: 'dark-mocha', nameKo: '다크 모카', hex: '#3d332d', accentHex: '#261f1b' },

  // Kia
  snowWhite: { id: 'snow-white', nameKo: '스노우 화이트 펄', hex: '#f3f5f8', accentHex: '#cfd6df' },
  auroraBlack: { id: 'aurora-black', nameKo: '오로라 블랙 펄', hex: '#1b2028', accentHex: '#0d1015' },
  interstellarGrey: { id: 'interstellar-grey', nameKo: '인터스텔라 그레이', hex: '#4a5059', accentHex: '#2e333b' },
  steelGrey: { id: 'steel-grey', nameKo: '스틸 그레이', hex: '#7a828c', accentHex: '#525861' },
  gravityBlue: { id: 'gravity-blue', nameKo: '그래비티 블루', hex: '#223654', accentHex: '#142238' },
  yachtBlue: { id: 'yacht-blue', nameKo: '요트 블루', hex: '#1f497d', accentHex: '#132f54' },
  runwayRed: { id: 'runway-red', nameKo: '런웨이 레드', hex: '#8f1f2b', accentHex: '#5d1119' },
  moonscapeMatte: { id: 'moonscape-matte', nameKo: '문스케이프 매트 그레이', hex: '#5e646e', accentHex: '#3f444c', isMatteDefault: true },
  ivorySilver: { id: 'ivory-silver', nameKo: '아이보리 실버', hex: '#d3d0c8', accentHex: '#a9a59b' },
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
  clearWhiteKia: { id: 'clear-white', nameKo: '클리어 화이트', hex: '#f5f7fa', accentHex: '#d2d8e0' },
  icebergGreen: { id: 'iceberg-green', nameKo: '아이스버그 그린', hex: '#637970', accentHex: '#42534c' },
  frostBlue: { id: 'frost-blue', nameKo: '프로스트 블루', hex: '#8ba4ba', accentHex: '#5e768c' },
  yachtMatteBlue: { id: 'yacht-matte-blue', nameKo: '요트 매트 블루', hex: '#274d7a', accentHex: '#183252', isMatteDefault: true },
  pantheraMetalMatte: { id: 'panthera-metal-matte', nameKo: '판테라 매트 메탈', hex: '#4b5058', accentHex: '#2f3339', isMatteDefault: true },
  flareRed: { id: 'flare-red', nameKo: '플레어 레드', hex: '#a62129', accentHex: '#6c1218' },
  orangeDelight: { id: 'orange-delight', nameKo: '오렌지 딜라이트', hex: '#d45c24', accentHex: '#943c14' },
  mineralBlue: { id: 'mineral-blue', nameKo: '미네랄 블루', hex: '#29547d', accentHex: '#183552' },
  smokyBlue: { id: 'smoky-blue', nameKo: '스모키 블루', hex: '#4e6880', accentHex: '#334657' },
  adventurousGreen: { id: 'adventurous-green', nameKo: '어드벤쳐러스 그린', hex: '#3f5946', accentHex: '#27392c' },
  astroGrey: { id: 'astro-grey', nameKo: '아스트로 그레이', hex: '#5f656e', accentHex: '#3e434a' },
  lakehouseGrey: { id: 'lakehouse-grey', nameKo: '레이크하우스 그레이', hex: '#767d85', accentHex: '#50565d' },
  softMint: { id: 'soft-mint', nameKo: '소프트 민트', hex: '#98bfb7', accentHex: '#6a9189' },
  kiaPureBeige: { id: 'pure-beige', nameKo: '퓨어 베이지', hex: '#dfd6c4', accentHex: '#b3a996' },
  kiaNavyBlue: { id: 'navy-blue', nameKo: '진감청', hex: '#1c2f4d', accentHex: '#101d32' },
  platinumGraphite: { id: 'platinum-graphite', nameKo: '플라티늄 그라파이트', hex: '#4e545c', accentHex: '#32363d' },
  satinMetal: { id: 'satin-metal', nameKo: '새틴 메탈', hex: '#8f969e', accentHex: '#626870' },
  silkySilver: { id: 'silky-silver', nameKo: '실키 실버', hex: '#c0c6ce', accentHex: '#9198a1' },
  signalRed: { id: 'signal-red', nameKo: '시그널 레드', hex: '#a82228', accentHex: '#6e1317' },
  neptuneBlue: { id: 'neptune-blue', nameKo: '넵튠 블루', hex: '#214b7a', accentHex: '#132f50' },

  // Genesis
  uyuniWhite: { id: 'uyuni-white', nameKo: '우유니 화이트', hex: '#f4f6f9', accentHex: '#d2d8e1' },
  vikBlack: { id: 'vik-black', nameKo: '비크 블랙', hex: '#191d24', accentHex: '#0c0f14' },
  makaluGrey: { id: 'makalu-grey', nameKo: '마칼루 그레이', hex: '#565c66', accentHex: '#383d45' },
  makaluGreyMatte: { id: 'makalu-grey-matte', nameKo: '마칼루 그레이 매트', hex: '#5a606a', accentHex: '#3b4048', isMatteDefault: true },
  savileSilver: { id: 'savile-silver', nameKo: '세빌 실버', hex: '#b7bec6', accentHex: '#8a929b' },
  tasmanBlue: { id: 'tasman-blue', nameKo: '태즈먼 블루', hex: '#29496b', accentHex: '#19304a' },
  maunaRed: { id: 'mauna-red', nameKo: '마우나 레드', hex: '#7d2029', accentHex: '#501218' },
  storrGreen: { id: 'storr-green', nameKo: '스토르 그린', hex: '#2d443c', accentHex: '#1c2c26' },
  storrGreenMatte: { id: 'storr-green-matte', nameKo: '스토르 그린 (매트)', hex: '#30473f', accentHex: '#1e2f29', isMatteDefault: true },
  matterhornWhiteMatte: { id: 'matterhorn-white-matte', nameKo: '마테호른 화이트 (매트)', hex: '#eef0f3', accentHex: '#c8cdd4', isMatteDefault: true },
  bondSilverMatte: { id: 'bond-silver-matte', nameKo: '본드 실버 매트', hex: '#a8b0b8', accentHex: '#7d858e', isMatteDefault: true },
  beringBlue: { id: 'bering-blue', nameKo: '베링 블루', hex: '#3b5d82', accentHex: '#243e5c' },
  hanaumaMint: { id: 'hanauma-mint', nameKo: '하나우마 민트', hex: '#88b3aa', accentHex: '#5d867e' },
  magmaOrange: { id: 'magma-orange', nameKo: '마그마 오렌지', hex: '#d9531e', accentHex: '#96340e' },
  ceresBlue: { id: 'ceres-blue', nameKo: '세레스 블루', hex: '#3a5d80', accentHex: '#233c55' },
  ceresBlueMatte: { id: 'ceres-blue-matte', nameKo: '세레스 블루 매트', hex: '#3e6082', accentHex: '#263e57', isMatteDefault: true },
  tromsoGreen: { id: 'tromso-green', nameKo: '트롬소 그린', hex: '#2c463d', accentHex: '#1b2d27' },
  vatnaGrey: { id: 'vatna-grey', nameKo: '바트나 그레이', hex: '#7c828a', accentHex: '#53585f' },
  cavendishRed: { id: 'cavendish-red', nameKo: '캐번디시 레드', hex: '#8c222a', accentHex: '#591218' },
  hallasanGreen: { id: 'hallasan-green', nameKo: '한라산 그린', hex: '#2b473a', accentHex: '#1a2e25' },
  marbleWhite: { id: 'marble-white', nameKo: '마블 화이트', hex: '#f3f4f6', accentHex: '#cfd4dc' },
  carbonMetal: { id: 'carbon-metal', nameKo: '카본 메탈', hex: '#4c525a', accentHex: '#30343b' },
  royalBrown: { id: 'royal-brown', nameKo: '로얄 브라운', hex: '#4f3a31', accentHex: '#33241e' },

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
  patagoniaRed: { id: 'patagonia-red', nameKo: '마누팍투어 파타고니아 레드', hex: '#941f29', accentHex: '#5e1118' },
  spectralBlue: { id: 'spectral-blue', nameKo: '스펙트럴 블루', hex: '#234b7a', accentHex: '#142f50' },
  alpineGrey: { id: 'alpine-grey', nameKo: '마누팍투어 알파인 그레이', hex: '#9fa6ae', accentHex: '#717880' },
  opaliteWhite: { id: 'opalite-white', nameKo: '마누팍투어 오팔라이트 화이트', hex: '#f3f5f8', accentHex: '#cfd6df' },
  opaliteWhiteMagno: { id: 'opalite-white-magno', nameKo: '마누팍투어 오팔라이트 화이트 마그노', hex: '#edf0f4', accentHex: '#c6ccd4', isMatteDefault: true },
  nightBlackMagno: { id: 'night-black-magno', nameKo: '마누팍투어 나이트 블랙 마그노', hex: '#20242b', accentHex: '#101318', isMatteDefault: true },
  monzaGreyMagno: { id: 'monza-grey-magno', nameKo: '마누팍투어 몬자 그레이 마그노', hex: '#5b616a', accentHex: '#3c4047', isMatteDefault: true },
  sunYellow: { id: 'sun-yellow', nameKo: '선 옐로우', hex: '#d8ad26', accentHex: '#9e7a14' },
  emeraldGreen: { id: 'emerald-green', nameKo: '에메랄드 그린', hex: '#213f36', accentHex: '#132721' },
  iridiumSilver: { id: 'iridium-silver', nameKo: '이리듐 실버', hex: '#b8bfc7', accentHex: '#8a929b' },
  tenoriteGrey: { id: 'tenorite-grey', nameKo: '테노라이트 그레이', hex: '#525861', accentHex: '#353a42' },
  kalahariGold: { id: 'kalahari-gold', nameKo: '칼라하리 골드', hex: '#a4937c', accentHex: '#756754' },

  // BMW
  alpineWhite: { id: 'alpine-white', nameKo: '알파인 화이트', hex: '#f4f6f8', accentHex: '#d2d8e0' },
  blackSapphire: { id: 'black-sapphire', nameKo: '블랙 사파이어', hex: '#1a1f26', accentHex: '#0c0f14' },
  brooklynGrey: { id: 'brooklyn-grey', nameKo: '브루클린 그레이', hex: '#949ca6', accentHex: '#68707a' },
  oxideGrey: { id: 'oxide-grey', nameKo: '옥사이드 그레이', hex: '#7a7772', accentHex: '#54514d' },
  tanzaniteBlue: { id: 'tanzanite-blue', nameKo: '탄자나이트 블루', hex: '#1e3559', accentHex: '#11213a' },
  fireRed: { id: 'fire-red', nameKo: '파이어 레드', hex: '#9c202a', accentHex: '#671219' },
  isleOfManGreen: { id: 'isle-of-man-green', nameKo: '아일 오브 맨 그린', hex: '#1f5946', accentHex: '#123a2d' },
  frozenPureGrey: { id: 'frozen-pure-grey', nameKo: '프로즌 퓨어 그레이', hex: '#78808a', accentHex: '#525962', isMatteDefault: true },
  frozenDeepGrey: { id: 'frozen-deep-grey', nameKo: '프로즌 딥 그레이', hex: '#494f57', accentHex: '#2e3339', isMatteDefault: true },
  mineralWhite: { id: 'mineral-white', nameKo: '미네랄 화이트 메탈릭', hex: '#f2f4f7', accentHex: '#ced5de' },
  skyscraperGrey: { id: 'skyscraper-grey', nameKo: '스카이스크래퍼 그레이', hex: '#88909a', accentHex: '#5d656e' },
  portimaoBlue: { id: 'portimao-blue', nameKo: '포르티마오 블루', hex: '#1d4c8a', accentHex: '#112f59' },
  frozenPortimaoBlue: { id: 'frozen-portimao-blue', nameKo: '프로즌 포르티마오 블루', hex: '#285896', accentHex: '#193a66', isMatteDefault: true },
  frozenBlack: { id: 'frozen-black', nameKo: '프로즌 블랙', hex: '#21252b', accentHex: '#111418', isMatteDefault: true },
  sanRemoGreen: { id: 'san-remo-green', nameKo: '산레모 그린', hex: '#254a3d', accentHex: '#152e25' },
  torontoRed: { id: 'toronto-red', nameKo: '토론토 레드', hex: '#a62624', accentHex: '#6e1615' },
  thundernight: { id: 'thundernight', nameKo: '썬더나이트 메탈릭', hex: '#432d5e', accentHex: '#291a3d' },
  zandvoortBlue: { id: 'zandvoort-blue', nameKo: '잔드보르트 블루', hex: '#75a3c7', accentHex: '#4e799c' },
  saoPauloYellow: { id: 'sao-paulo-yellow', nameKo: '상파울루 옐로우', hex: '#c7cf2f', accentHex: '#8d941b' },
  capeYorkGreen: { id: 'cape-york-green', nameKo: '케이프 요크 그린', hex: '#637568', accentHex: '#425046' },
  stormBay: { id: 'storm-bay', nameKo: '스톰 베이', hex: '#7f8994', accentHex: '#57606a' },
  sophistoGrey: { id: 'sophisto-grey', nameKo: '소피스토 그레이', hex: '#4a5058', accentHex: '#2f343a' },
  estorilBlue: { id: 'estoril-blue', nameKo: '에스토릴 블루', hex: '#21548e', accentHex: '#13355e' },
  glacierSilver: { id: 'glacier-silver', nameKo: '글레이셔 실버', hex: '#bfc5cd', accentHex: '#9097a1' },
  ionicSilver: { id: 'ionic-silver', nameKo: '아이오닉 실버', hex: '#c5cbd3', accentHex: '#949ba4' },

  // Audi
  glacierWhite: { id: 'glacier-white', nameKo: '글레이셔 화이트', hex: '#f2f5f8', accentHex: '#cfd6de' },
  mythosBlack: { id: 'mythos-black', nameKo: '미토스 블랙', hex: '#1a1e24', accentHex: '#0c0f13' },
  daytonaGrey: { id: 'daytona-grey', nameKo: '데이토나 그레이 펄', hex: '#4f555e', accentHex: '#333840' },
  navarraBlue: { id: 'navarra-blue', nameKo: '나바라 블루', hex: '#1d3c6b', accentHex: '#112647' },
  chronosGrey: { id: 'chronos-grey', nameKo: '크로노스 그레이', hex: '#6f736d', accentHex: '#4b4e49' },
  floretSilver: { id: 'floret-silver', nameKo: '플로렛 실버 메탈릭', hex: '#b8bfc7', accentHex: '#8a929b' },
  tangoRed: { id: 'tango-red', nameKo: '탱고 레드 메탈릭', hex: '#941e27', accentHex: '#601117' },
  progressiveRed: { id: 'progressive-red', nameKo: '프로그레시브 레드 메탈릭', hex: '#8b212a', accentHex: '#591319' },
  firmamentBlue: { id: 'firmament-blue', nameKo: '피르마멘트 블루 메탈릭', hex: '#1c2b45', accentHex: '#101a2c' },
  districtGreen: { id: 'district-green', nameKo: '디스트릭트 그린 메탈릭', hex: '#394a42', accentHex: '#232f29' },
  pulseOrange: { id: 'pulse-orange', nameKo: '펄스 오렌지', hex: '#c85828', accentHex: '#8f3a17' },
  pebbleGrey: { id: 'pebble-grey', nameKo: '페블 그레이', hex: '#888f96', accentHex: '#5e646b' },
  auroraViolet: { id: 'aurora-violet', nameKo: '오로라 바이올렛 메탈릭', hex: '#3e2d4d', accentHex: '#271b32' },
  sakhirGold: { id: 'sakhir-gold', nameKo: '사키르 골드 메탈릭', hex: '#a88c5a', accentHex: '#78623b' },
  waitomoBlue: { id: 'waitomo-blue', nameKo: '와이토모 블루 메탈릭', hex: '#284569', accentHex: '#182c46' },
  chiliRed: { id: 'chili-red', nameKo: '칠리 레드 메탈릭', hex: '#8f2228', accentHex: '#5c1317' },
  nardoGrey: { id: 'nardo-grey', nameKo: '나르도 그레이', hex: '#767d85', accentHex: '#50565d' },
  ascariBlue: { id: 'ascari-blue', nameKo: '아스카리 블루 메탈릭', hex: '#1c4682', accentHex: '#102b54' },
  kemoraGrey: { id: 'kemora-grey', nameKo: '케모라 그레이 메탈릭', hex: '#6f7d8c', accentHex: '#4b5663' },
  kyalamiGreen: { id: 'kyalami-green', nameKo: '키알라미 그린', hex: '#348c45', accentHex: '#1f5c2b' },
  sonomaGreen: { id: 'sonoma-green', nameKo: '소노마 그린 메탈릭', hex: '#235943', accentHex: '#14382a' },
  vegasYellow: { id: 'vegas-yellow', nameKo: '베가스 옐로우', hex: '#d9b126', accentHex: '#9e7e14' },
  daytonaGreyMatte: { id: 'daytona-grey-matte', nameKo: '데이토나 그레이 매트 이펙트', hex: '#545a63', accentHex: '#363b42', isMatteDefault: true },
  kemoraGreyMatte: { id: 'kemora-grey-matte', nameKo: '케모라 그레이 매트', hex: '#72808e', accentHex: '#4e5965', isMatteDefault: true },
  floretSilverMatte: { id: 'floret-silver-matte', nameKo: '플로렛 실버 매트', hex: '#b4bbc3', accentHex: '#868d96', isMatteDefault: true },
  ibisWhite: { id: 'ibis-white', nameKo: '이비스 화이트', hex: '#f4f6f8', accentHex: '#d3d9e1' },
  monsoonGrey: { id: 'monsoon-grey', nameKo: '몬순 그레이 메탈릭', hex: '#686e75', accentHex: '#454a50' },
  plasmaBlue: { id: 'plasma-blue', nameKo: '플라즈마 블루 메탈릭', hex: '#2c5a8a', accentHex: '#1b3a5c' },
  magnetGrey: { id: 'magnet-grey', nameKo: '마그넷 그레이', hex: '#4c535c', accentHex: '#30353c' },

  // Tesla
  pearlWhiteMulti: { id: 'pearl-white-multi', nameKo: '펄 화이트 멀티코트', hex: '#f4f6f8', accentHex: '#d0d6de' },
  solidBlack: { id: 'solid-black', nameKo: '솔리드 블랙', hex: '#181c22', accentHex: '#0a0d11' },
  stealthGrey: { id: 'stealth-grey', nameKo: '스텔스 그레이', hex: '#4a5059', accentHex: '#2f343c' },
  quicksilver: { id: 'quicksilver', nameKo: '퀵실버', hex: '#a9b1ba', accentHex: '#7c848e' },
  teslaDeepBlue: { id: 'tesla-deep-blue', nameKo: '딥 블루 메탈릭', hex: '#203b66', accentHex: '#132645' },
  ultraRed: { id: 'ultra-red', nameKo: '울트라 레드', hex: '#8e1b24', accentHex: '#5c1016' },
  stainlessSteelMatte: { id: 'stainless-steel-matte', nameKo: '스테인리스 스틸 (무광)', hex: '#a8afb8', accentHex: '#7b838d', isMatteDefault: true },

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

export const VEHICLE_OEM_COLORS: Readonly<Record<string, readonly CarColorPreset[]>> = {
  // 현대자동차 (43)
  'hyundai-ioniq-5': [C.atlasWhite, C.abyssBlack, C.cyberGrey, C.gravityGoldMatte, C.lucidBlue, C.digitalTeal, C.ecotronicGrey],
  'hyundai-ioniq-5-n': [C.perfBlueMatte, C.atlasWhite, C.abyssBlack, C.soultronicOrange, C.ecotronicGrey],
  'hyundai-ioniq-6': [C.serenityWhite, C.abyssBlack, C.biophilicBlue, C.gravityGoldMatte, C.nocturneGrey, C.digitalTeal],
  'hyundai-ioniq-6-n': [C.perfBlue, C.perfBlueMatte, C.serenityWhite, C.abyssBlack, C.nocturneGrey, C.nocturneGreyMatte, C.gravityGoldMatte],
  'hyundai-ioniq-9': [C.serenityWhite, C.abyssBlack, C.curatedSilver, C.biophilicBlue, C.ocadoGreen, C.nocturneGrey, C.celadonGreyMatte, C.nocturneGreyMatte, C.gravityGoldMatte, C.ionosphereGreen, C.sunsetBrown],
  'hyundai-avante-cn7': [C.atlasWhite, C.abyssBlack, C.cyberGrey, C.ecotronicGrey, C.metaBlue, C.ultimateRed, C.amazonGrey],
  'hyundai-avante-n': [C.perfBlue, C.atlasWhite, C.abyssBlack, C.cyberGrey, C.ecotronicGrey, C.metaBlue, C.ultimateRed],
  'hyundai-avante-ad': [C.polarWhiteHy, C.phantomBlackHy, C.ironGrey, C.sleekSilver, C.marinaBlue, C.fieryRed, C.siennaOrange],
  'hyundai-avante-md': [C.creamyWhite, C.phantomBlackHy, C.sleekSilver, C.ironGrey, C.marinaBlue, C.fieryRed],
  'hyundai-sonata': [C.serenityWhite, C.abyssBlack, C.nocturneGrey, C.curatedSilver, C.biophilicBlue, C.ultimateRed],
  'hyundai-sonata-lf': [C.polarWhiteHy, C.phantomBlackHy, C.ironGrey, C.sleekSilver, C.marinaBlue, C.fieryRed],
  'hyundai-sonata-yf': [C.whiteCream, C.phantomBlackHy, C.sleekSilver, C.ironGrey, C.marinaBlue, C.fieryRed],
  'hyundai-grandeur-gn7': [C.serenityWhite, C.abyssBlack, C.nocturneGrey, C.nocturneGreyMatte, C.organicBronzeMatte, C.curatedSilver, C.bambooGreen, C.biophilicBlue],
  'hyundai-grandeur-ig': [C.whiteCream, C.phantomBlackHy, C.ironGrey, C.sleekSilver, C.oxfordBlue, C.darkMocha],
  'hyundai-grandeur-hg': [C.whiteCream, C.phantomBlackHy, C.sleekSilver, C.ironGrey, C.darkMocha],
  'hyundai-kona': [C.atlasWhite, C.abyssBlack, C.cyberGrey, C.mirageGreen, C.metaBlue, C.ultimateRed],
  'hyundai-kona-n': [C.sonicBlue, C.perfBlue, C.atlasWhite, C.abyssBlack, C.cyberGrey, C.igniteFlame, C.gravityGoldMatte, C.shootingStarGreyMatte],
  'hyundai-tucson': [C.creamyWhite, C.abyssBlack, C.amazonGrey, C.pineGreenMatte, C.ultimateRed, C.nocturneGrey],
  'hyundai-tucson-tl': [C.polarWhiteHy, C.phantomBlackHy, C.ironGrey, C.sleekSilver, C.marinaBlue, C.fieryRed],
  'hyundai-tucson-ix': [C.creamyWhite, C.phantomBlackHy, C.sleekSilver, C.ironGrey, C.marinaBlue, C.darkMocha],
  'hyundai-santafe-mx5': [C.creamyWhite, C.abyssBlack, C.earthyBrassMatte, C.nocturneGrey, C.terracottaOrange, C.ocadoGreen],
  'hyundai-santafe-tm': [C.whiteCream, C.phantomBlackHy, C.magneticForce, C.sleekSilver, C.taigaBrown, C.rainForest, C.marinaBlue],
  'hyundai-santafe-dm': [C.creamyWhite, C.phantomBlackHy, C.sleekSilver, C.ironGrey, C.marinaBlue, C.darkMocha],
  'hyundai-palisade': [C.creamyWhite, C.abyssBlack, C.nocturneGrey, C.moonlightCloud, C.ocadoGreen, C.curatedSilver],
  'hyundai-veracruz': [C.whiteCream, C.phantomBlackHy, C.sleekSilver, C.darkMocha, C.oxfordBlue],
  'hyundai-maxcruz': [C.creamyWhite, C.phantomBlackHy, C.sleekSilver, C.ironGrey, C.darkMocha, C.oxfordBlue],
  'hyundai-casper': [C.atlasWhite, C.tomboyKhaki, C.unbleachedIvory, C.soultronicOrange, C.bijarimKhakiMatte, C.abyssBlack],
  'hyundai-casper-electric': [C.buttercreamYellow, C.atlasWhite, C.unbleachedIvory, C.abyssBlack, C.siennaOrange, C.tomboyKhaki, C.aeroSilverMatte, C.bijarimKhakiMatte, C.duskBlueMatte],
  'hyundai-venue': [C.atlasWhite, C.abyssBlack, C.denimBlue, C.cyberGrey, C.ultimateRed],
  'hyundai-staria': [C.creamyWhite, C.abyssBlack, C.curatedSilver, C.nocturneGrey, C.moonlightCloud, C.dynamicYellow],
  'hyundai-staria-cargo': [C.creamyWhite, C.curatedSilver, C.nocturneGrey, C.abyssBlack, C.moonlightCloud],
  'hyundai-solati': [C.creamyWhite, C.ecruBeige, C.abyssBlack, C.dynamicYellow],
  'hyundai-grand-starex': [C.creamyWhite, C.sleekSilver, C.ironGrey, C.phantomBlackHy, C.dynamicYellow],
  'hyundai-nexo': [C.creamyWhite, C.titaniumGreyMatte, C.moonlightCloud, C.abyssBlack],
  'hyundai-veloster-n': [C.perfBlue, C.atlasWhite, C.abyssBlack, C.igniteFlame, C.shootingStarGreyMatte],
  'hyundai-genesis-coupe': [C.atlasWhite, C.abyssBlack, C.ultimateRed, C.dynamicYellow, C.lucidBlue],
  'hyundai-i30': [C.atlasWhite, C.abyssBlack, C.ultimateRed, C.lucidBlue, C.curatedSilver],
  'hyundai-i40': [C.whiteCream, C.phantomBlackHy, C.sleekSilver, C.ironGrey, C.fieryRed, C.oxfordBlue],
  'hyundai-aslan': [C.whiteCream, C.phantomBlackHy, C.sleekSilver, C.ironGrey, C.darkMocha],
  'hyundai-accent': [C.creamyWhite, C.phantomBlackHy, C.sleekSilver, C.ironGrey, C.fieryRed, C.marinaBlue],
  'hyundai-equus': [C.phantomBlackHy, C.whiteCream, C.sleekSilver, C.ironGrey, C.darkMocha],
  'hyundai-porter2': [C.creamyWhite, C.curatedSilver, C.denimBlue],
  'hyundai-porter2-electric': [C.creamyWhite, C.unbleachedIvory, C.curatedSilver, C.denimBlue],

  // 기아 (42)
  'kia-morning': [C.snowWhite, C.auroraBlack, C.milkyBeige, C.aquaMint, C.steelGrey, C.aventurineGreen],
  'kia-ray': [C.snowWhite, C.auroraBlack, C.milkyBeige, C.aquaMint, C.steelGrey],
  'kia-ray-ev': [C.clearWhiteKia, C.auroraBlack, C.smokyBlue, C.adventurousGreen, C.milkyBeige, C.astroGrey],
  'kia-k5': [C.snowWhite, C.auroraBlack, C.interstellarGrey, C.wolfGrey, C.yachtBlue, C.runwayRed],
  'kia-k5-jf': [C.snowWhite, C.auroraBlack, C.platinumGraphite, C.steelGrey, C.gravityBlue, C.runwayRed],
  'kia-k5-tf': [C.snowWhite, C.auroraBlack, C.satinMetal, C.silkySilver, C.signalRed, C.gravityBlue],
  'kia-k8': [C.snowWhite, C.auroraBlack, C.interstellarGrey, C.steelGrey, C.gravityBlue, C.moonscapeMatte],
  'kia-k9': [C.snowWhite, C.auroraBlack, C.pantheraMetal, C.gravityBlue, C.volcanicSand],
  'kia-seltos': [C.snowWhite, C.auroraBlack, C.gravityBlue, C.steelGrey, C.milkyBeige],
  'kia-niro': [C.snowWhite, C.auroraBlack, C.cityscapeGreen, C.interstellarGrey, C.steelGrey],
  'kia-niro-ev': [C.snowWhite, C.auroraBlack, C.cityscapeGreen, C.interstellarGrey, C.steelGrey, C.mineralBlue, C.runwayRed],
  'kia-sportage': [C.snowWhite, C.auroraBlack, C.wolfGrey, C.gravityBlue, C.cityscapeGreen, C.steelGrey],
  'kia-sportage-ql': [C.snowWhite, C.clearWhiteKia, C.auroraBlack, C.satinMetal, C.silkySilver, C.mineralBlue, C.runwayRed],
  'kia-sportage-r': [C.snowWhite, C.auroraBlack, C.silkySilver, C.satinMetal, C.signalRed, C.neptuneBlue],
  'kia-sorento-mq4': [C.snowWhite, C.auroraBlack, C.interstellarGrey, C.gravityBlue, C.volcanicSand, C.cityscapeGreen],
  'kia-sorento-um': [C.snowWhite, C.auroraBlack, C.platinumGraphite, C.satinMetal, C.mineralBlue, C.volcanicSand],
  'kia-sorento-r': [C.snowWhite, C.auroraBlack, C.silkySilver, C.satinMetal, C.volcanicSand],
  'kia-carnival-ka4': [C.snowWhite, C.auroraBlack, C.pantheraMetal, C.ivorySilver, C.gravityBlue],
  'kia-carnival-yp': [C.snowWhite, C.auroraBlack, C.pantheraMetal, C.silkySilver, C.platinumGraphite],
  'kia-ev3': [C.snowWhite, C.auroraBlack, C.ivorySilverMatte, C.aventurineGreen, C.steelGrey],
  'kia-ev4': [C.snowWhite, C.auroraBlack, C.ivorySilverMatte, C.wolfGrey, C.yachtBlue, C.aventurineGreen],
  'kia-ev5': [C.snowWhite, C.auroraBlack, C.ivorySilver, C.ivorySilverMatte, C.icebergGreen, C.frostBlue, C.interstellarGrey],
  'kia-ev6': [C.snowWhite, C.auroraBlack, C.moonscapeMatte, C.runwayRed, C.yachtBlue, C.wolfGrey],
  'kia-ev6-gt': [C.yachtMatteBlue, C.wolfGrey, C.snowWhite, C.auroraBlack, C.interstellarGrey, C.moonscapeMatte, C.runwayRed],
  'kia-ev9': [C.snowWhite, C.auroraBlack, C.ivorySilverMatte, C.pantheraMetal, C.gravityBlue, C.aventurineGreen],
  'kia-ev9-gt': [C.pantheraMetalMatte, C.pantheraMetal, C.snowWhite, C.auroraBlack, C.ivorySilverMatte, C.flareRed],
  'kia-pv5': [C.clearWhiteKia, C.auroraBlack, C.steelGrey, C.lakehouseGrey, C.frostBlue, C.cityscapeGreen, C.softMint],
  'kia-tasman': [C.snowWhite, C.auroraBlack, C.tanBeige, C.interstellarGrey, C.cityscapeGreen, C.runwayRed],
  'kia-stinger': [C.snowWhite, C.auroraBlack, C.pantheraMetal, C.hichromaRed, C.microBlue, C.ascotGreen],
  'kia-mohave': [C.snowWhite, C.auroraBlack, C.steelGrey, C.gravityBlue, C.volcanicSand],
  'kia-k7': [C.snowWhite, C.auroraBlack, C.steelGrey, C.gravityBlue, C.pantheraMetal],
  'kia-k7-vg': [C.snowWhite, C.auroraBlack, C.satinMetal, C.silkySilver, C.volcanicSand],
  'kia-k7-yg': [C.snowWhite, C.auroraBlack, C.platinumGraphite, C.satinMetal, C.gravityBlue, C.volcanicSand],
  'kia-k3': [C.snowWhite, C.auroraBlack, C.steelGrey, C.runwayRed, C.gravityBlue],
  'kia-k3-gt': [C.orangeDelight, C.runwayRed, C.snowWhite, C.auroraBlack, C.steelGrey, C.platinumGraphite, C.gravityBlue],
  'kia-soul': [C.snowWhite, C.auroraBlack, C.silkySilver, C.signalRed, C.neptuneBlue, C.milkyBeige],
  'kia-carens': [C.clearWhiteKia, C.snowWhite, C.auroraBlack, C.satinMetal, C.silkySilver, C.mineralBlue],
  'kia-pride': [C.clearWhiteKia, C.snowWhite, C.auroraBlack, C.silkySilver, C.signalRed, C.neptuneBlue],
  'kia-forte': [C.snowWhite, C.auroraBlack, C.satinMetal, C.silkySilver, C.signalRed, C.neptuneBlue],
  'kia-opirus': [C.auroraBlack, C.snowWhite, C.silkySilver, C.satinMetal, C.kiaNavyBlue],
  'kia-bongo3': [C.clearWhiteKia, C.kiaPureBeige, C.kiaNavyBlue, C.silkySilver],
  'kia-bongo3-ev': [C.clearWhiteKia, C.kiaPureBeige, C.kiaNavyBlue, C.silkySilver],

  // 제네시스 (15) — 360° VR 원본이 비크 블랙이므로 현행 VR 차량 기본 색상을 비크 블랙으로 매칭
  'genesis-g70': [C.vikBlack, C.uyuniWhite, C.makaluGrey, C.tasmanBlue, C.maunaRed, C.savileSilver, C.bondSilverMatte, C.makaluGreyMatte],
  'genesis-g70-shooting-brake': [C.uyuniWhite, C.vikBlack, C.vatnaGrey, C.savileSilver, C.bondSilverMatte, C.makaluGreyMatte, C.tasmanBlue, C.cavendishRed, C.hallasanGreen],
  'genesis-g80': [C.vikBlack, C.uyuniWhite, C.makaluGrey, C.makaluGreyMatte, C.savileSilver, C.tasmanBlue, C.storrGreen],
  'genesis-g80-ev': [C.uyuniWhite, C.vikBlack, C.savileSilver, C.makaluGrey, C.makaluGreyMatte, C.matterhornWhiteMatte, C.tasmanBlue, C.storrGreen],
  'genesis-g80-dh': [C.marbleWhite, C.vikBlack, C.carbonMetal, C.savileSilver, C.tasmanBlue, C.royalBrown],
  'genesis-g90': [C.vikBlack, C.uyuniWhite, C.makaluGrey, C.savileSilver, C.tasmanBlue, C.storrGreen, C.makaluGreyMatte, C.matterhornWhiteMatte],
  'genesis-gv60': [C.vikBlack, C.uyuniWhite, C.hanaumaMint, C.savileSilver, C.makaluGreyMatte, C.maunaRed],
  'genesis-gv60-magma': [C.magmaOrange, C.uyuniWhite, C.vikBlack, C.savileSilver, C.makaluGrey, C.makaluGreyMatte, C.matterhornWhiteMatte, C.ceresBlue, C.tromsoGreen],
  'genesis-gv70': [C.vikBlack, C.uyuniWhite, C.makaluGrey, C.makaluGreyMatte, C.savileSilver, C.storrGreen, C.maunaRed],
  'genesis-gv70-ev': [C.uyuniWhite, C.vikBlack, C.savileSilver, C.makaluGrey, C.makaluGreyMatte, C.matterhornWhiteMatte, C.ceresBlue, C.ceresBlueMatte, C.tromsoGreen],
  'genesis-gv80': [C.vikBlack, C.uyuniWhite, C.makaluGrey, C.makaluGreyMatte, C.matterhornWhiteMatte, C.storrGreen, C.storrGreenMatte, C.savileSilver, C.tasmanBlue],
  'genesis-gv80-coupe': [C.uyuniWhite, C.vikBlack, C.makaluGreyMatte, C.matterhornWhiteMatte, C.storrGreenMatte, C.beringBlue, C.tasmanBlue, C.maunaRed, C.storrGreen],
  'genesis-bh': [C.marbleWhite, C.vikBlack, C.savileSilver, C.carbonMetal, C.cavendishRed, C.tasmanBlue],
  'genesis-dh': [C.marbleWhite, C.vikBlack, C.carbonMetal, C.savileSilver, C.tasmanBlue, C.royalBrown],
  'genesis-eq900': [C.vikBlack, C.marbleWhite, C.carbonMetal, C.savileSilver, C.royalBrown],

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

  // 메르세데스-벤츠 (39)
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
  'benz-gla': [C.polarWhite, C.obsidianBlack, C.graphiteGrey, C.hightechSilver, C.spectralBlue, C.patagoniaRed],
  'benz-glb': [C.polarWhite, C.obsidianBlack, C.graphiteGrey, C.hightechSilver, C.spectralBlue],
  'benz-cle': [C.polarWhite, C.obsidianBlack, C.graphiteGrey, C.spectralBlue, C.patagoniaRed, C.alpineGrey, C.opaliteWhiteMagno],
  'benz-b-class': [C.polarWhite, C.obsidianBlack, C.hightechSilver, C.graphiteGrey, C.nauticBlue],
  'benz-eqa': [C.polarWhite, C.obsidianBlack, C.hightechSilver, C.graphiteGrey, C.spectralBlue],
  'benz-eqb': [C.polarWhite, C.obsidianBlack, C.hightechSilver, C.graphiteGrey, C.spectralBlue],
  'benz-eqe-suv': [C.obsidianBlack, C.polarWhite, C.hightechSilver, C.emeraldGreen, C.alpineGrey, C.seleniteMagno],
  'benz-eqs': [C.obsidianBlack, C.opaliteWhite, C.hightechSilver, C.nauticBlue, C.emeraldGreen, C.seleniteMagno],
  'benz-eqs-suv': [C.obsidianBlack, C.opaliteWhite, C.hightechSilver, C.emeraldGreen, C.nauticBlue, C.seleniteMagno],
  'benz-maybach-s-class': [C.obsidianBlack, C.opaliteWhite, C.nauticBlue, C.emeraldGreen, C.kalahariGold, C.opaliteWhiteMagno],
  'benz-maybach-gls': [C.obsidianBlack, C.opaliteWhite, C.emeraldGreen, C.kalahariGold, C.hightechSilver, C.nightBlackMagno],
  'benz-amg-gt': [C.sunYellow, C.obsidianBlack, C.opaliteWhite, C.patagoniaRed, C.alpineGrey, C.monzaGreyMagno, C.nightBlackMagno],
  'benz-amg-gt-4door': [C.graphiteGrey, C.obsidianBlack, C.opaliteWhite, C.spectralBlue, C.seleniteMagno, C.opaliteWhiteMagno],
  'benz-amg-sl': [C.patagoniaRed, C.obsidianBlack, C.opaliteWhite, C.spectralBlue, C.alpineGrey, C.monzaGreyMagno],
  'benz-amg-g63': [C.nightBlackMagno, C.obsidianBlack, C.opaliteWhite, C.emeraldGreen, C.monzaGreyMagno, C.opaliteWhiteMagno],
  'benz-amg-c63': [C.alpineGrey, C.polarWhite, C.obsidianBlack, C.patagoniaRed, C.spectralBlue, C.seleniteMagno],
  'benz-amg-e53': [C.alpineGrey, C.polarWhite, C.obsidianBlack, C.graphiteGrey, C.nauticBlue, C.opaliteWhiteMagno],
  'benz-amg-cla45': [C.sunYellow, C.polarWhite, C.obsidianBlack, C.patagoniaRed, C.alpineGrey, C.monzaGreyMagno],
  'benz-amg-a45': [C.sunYellow, C.polarWhite, C.obsidianBlack, C.patagoniaRed, C.alpineGrey, C.monzaGreyMagno],
  'benz-amg-glc43': [C.polarWhite, C.obsidianBlack, C.graphiteGrey, C.alpineGrey, C.patagoniaRed, C.seleniteMagno],
  'benz-amg-gle53': [C.obsidianBlack, C.polarWhite, C.alpineGrey, C.emeraldGreen, C.seleniteMagno, C.nightBlackMagno],
  'benz-e-class-w213': [C.polarWhite, C.obsidianBlack, C.iridiumSilver, C.graphiteGrey, C.nauticBlue, C.seleniteMagno],
  'benz-e-class-w212': [C.polarWhite, C.obsidianBlack, C.iridiumSilver, C.tenoriteGrey, C.nauticBlue],
  'benz-c-class-w205': [C.polarWhite, C.obsidianBlack, C.iridiumSilver, C.tenoriteGrey, C.nauticBlue],
  'benz-c-class-w204': [C.polarWhite, C.obsidianBlack, C.iridiumSilver, C.tenoriteGrey, C.nauticBlue],
  'benz-s-class-w222': [C.obsidianBlack, C.polarWhite, C.iridiumSilver, C.emeraldGreen, C.nauticBlue],
  'benz-slk-slc': [C.polarWhite, C.obsidianBlack, C.iridiumSilver, C.patagoniaRed, C.tenoriteGrey],
  'benz-glk': [C.polarWhite, C.obsidianBlack, C.iridiumSilver, C.tenoriteGrey, C.nauticBlue],

  // BMW (40)
  'bmw-3-series': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.tanzaniteBlue, C.fireRed],
  'bmw-4-series': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.tanzaniteBlue, C.fireRed, C.frozenPureGrey, C.frozenDeepGrey],
  'bmw-5-series': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.oxideGrey, C.tanzaniteBlue, C.frozenPureGrey],
  'bmw-7-series': [C.blackSapphire, C.alpineWhite, C.oxideGrey, C.tanzaniteBlue, C.frozenPureGrey],
  'bmw-x1': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.tanzaniteBlue],
  'bmw-x3': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.tanzaniteBlue, C.oxideGrey],
  'bmw-x5': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.tanzaniteBlue, C.frozenPureGrey],
  'bmw-x6': [C.blackSapphire, C.alpineWhite, C.brooklynGrey, C.frozenPureGrey, C.tanzaniteBlue],
  'bmw-x7': [C.blackSapphire, C.alpineWhite, C.oxideGrey, C.tanzaniteBlue, C.frozenPureGrey],
  'bmw-i5': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.fireRed, C.tanzaniteBlue, C.frozenPureGrey, C.frozenDeepGrey],
  'bmw-m3': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.isleOfManGreen, C.fireRed, C.frozenPureGrey],
  'bmw-1-series': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.portimaoBlue, C.fireRed, C.stormBay],
  'bmw-2-series-coupe': [C.alpineWhite, C.blackSapphire, C.thundernight, C.brooklynGrey, C.portimaoBlue, C.fireRed],
  'bmw-2-series-gran-coupe': [C.alpineWhite, C.blackSapphire, C.skyscraperGrey, C.portimaoBlue, C.fireRed],
  'bmw-2-series-active-tourer': [C.alpineWhite, C.blackSapphire, C.skyscraperGrey, C.sanRemoGreen, C.tanzaniteBlue],
  'bmw-6-series-gt': [C.mineralWhite, C.blackSapphire, C.sophistoGrey, C.skyscraperGrey, C.tanzaniteBlue],
  'bmw-8-series': [C.blackSapphire, C.mineralWhite, C.tanzaniteBlue, C.skyscraperGrey, C.frozenPureGrey, C.frozenBlack],
  'bmw-x2': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.capeYorkGreen, C.fireRed, C.portimaoBlue],
  'bmw-x4': [C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.sophistoGrey, C.tanzaniteBlue],
  'bmw-z4': [C.alpineWhite, C.blackSapphire, C.thundernight, C.sanRemoGreen, C.portimaoBlue, C.frozenPureGrey],
  'bmw-i4': [C.mineralWhite, C.blackSapphire, C.brooklynGrey, C.portimaoBlue, C.sanRemoGreen, C.frozenPortimaoBlue],
  'bmw-i7': [C.blackSapphire, C.mineralWhite, C.oxideGrey, C.tanzaniteBlue, C.frozenDeepGrey, C.frozenBlack],
  'bmw-ix': [C.mineralWhite, C.blackSapphire, C.sophistoGrey, C.stormBay, C.oxideGrey, C.frozenPureGrey],
  'bmw-ix1': [C.alpineWhite, C.blackSapphire, C.capeYorkGreen, C.stormBay, C.portimaoBlue],
  'bmw-ix2': [C.alpineWhite, C.blackSapphire, C.capeYorkGreen, C.brooklynGrey, C.fireRed],
  'bmw-ix3': [C.mineralWhite, C.blackSapphire, C.sophistoGrey, C.tanzaniteBlue, C.skyscraperGrey],
  'bmw-m2': [C.zandvoortBlue, C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.torontoRed, C.frozenPureGrey, C.frozenPortimaoBlue],
  'bmw-m4': [C.isleOfManGreen, C.saoPauloYellow, C.alpineWhite, C.blackSapphire, C.brooklynGrey, C.torontoRed, C.frozenPortimaoBlue],
  'bmw-m5': [C.isleOfManGreen, C.blackSapphire, C.alpineWhite, C.brooklynGrey, C.fireRed, C.frozenDeepGrey, C.frozenBlack],
  'bmw-m8': [C.blackSapphire, C.alpineWhite, C.isleOfManGreen, C.tanzaniteBlue, C.frozenPureGrey, C.frozenBlack],
  'bmw-x5-m': [C.blackSapphire, C.mineralWhite, C.brooklynGrey, C.isleOfManGreen, C.torontoRed, C.frozenPureGrey],
  'bmw-x6-m': [C.blackSapphire, C.mineralWhite, C.brooklynGrey, C.torontoRed, C.frozenBlack, C.frozenPureGrey],
  'bmw-xm': [C.capeYorkGreen, C.blackSapphire, C.mineralWhite, C.torontoRed, C.frozenDeepGrey, C.frozenBlack],
  'bmw-5-series-g30': [C.alpineWhite, C.blackSapphire, C.sophistoGrey, C.glacierSilver, C.tanzaniteBlue, C.frozenPureGrey],
  'bmw-5-series-f10': [C.alpineWhite, C.blackSapphire, C.sophistoGrey, C.glacierSilver, C.tanzaniteBlue],
  'bmw-3-series-f30': [C.alpineWhite, C.blackSapphire, C.glacierSilver, C.estorilBlue, C.sophistoGrey],
  'bmw-3-series-e90': [C.alpineWhite, C.blackSapphire, C.glacierSilver, C.sophistoGrey, C.estorilBlue],
  'bmw-3-series-gt': [C.alpineWhite, C.blackSapphire, C.glacierSilver, C.estorilBlue, C.sophistoGrey],
  'bmw-i3': [C.mineralWhite, C.blackSapphire, C.ionicSilver, C.estorilBlue, C.sophistoGrey],
  'bmw-i8': [C.ionicSilver, C.mineralWhite, C.blackSapphire, C.sophistoGrey, C.estorilBlue],

  // 아우디 (28)
  'audi-a4': [C.glacierWhite, C.mythosBlack, C.daytonaGrey, C.navarraBlue, C.chronosGrey, C.floretSilver, C.tangoRed, C.districtGreen],
  'audi-a6': [C.glacierWhite, C.mythosBlack, C.daytonaGrey, C.navarraBlue, C.chronosGrey, C.floretSilver, C.firmamentBlue, C.tangoRed],
  'audi-a7': [C.glacierWhite, C.mythosBlack, C.daytonaGrey, C.navarraBlue, C.chronosGrey, C.firmamentBlue, C.floretSilver, C.tangoRed],
  'audi-a8': [C.mythosBlack, C.glacierWhite, C.daytonaGrey, C.navarraBlue, C.floretSilver, C.firmamentBlue, C.districtGreen],
  'audi-q3': [C.glacierWhite, C.mythosBlack, C.chronosGrey, C.daytonaGrey, C.navarraBlue, C.pulseOrange, C.progressiveRed],
  'audi-q4-etron': [C.glacierWhite, C.mythosBlack, C.daytonaGrey, C.navarraBlue, C.pebbleGrey, C.auroraViolet],
  'audi-q5': [C.glacierWhite, C.mythosBlack, C.daytonaGrey, C.navarraBlue, C.chronosGrey, C.floretSilver, C.districtGreen, C.progressiveRed],
  'audi-q7': [C.mythosBlack, C.glacierWhite, C.daytonaGrey, C.navarraBlue, C.sakhirGold, C.waitomoBlue, C.floretSilver],
  'audi-q8': [C.daytonaGrey, C.mythosBlack, C.glacierWhite, C.navarraBlue, C.chiliRed, C.sakhirGold, C.waitomoBlue, C.floretSilver],
  'audi-a3': [C.glacierWhite, C.mythosBlack, C.daytonaGrey, C.navarraBlue, C.progressiveRed, C.districtGreen],
  'audi-a5': [C.glacierWhite, C.mythosBlack, C.daytonaGrey, C.ascariBlue, C.progressiveRed, C.firmamentBlue],
  'audi-a5-f5': [C.glacierWhite, C.mythosBlack, C.daytonaGrey, C.navarraBlue, C.tangoRed, C.sonomaGreen],
  'audi-q2': [C.glacierWhite, C.mythosBlack, C.floretSilver, C.navarraBlue, C.pulseOrange],
  'audi-q6-etron': [C.glacierWhite, C.mythosBlack, C.magnetGrey, C.plasmaBlue, C.ascariBlue, C.daytonaGrey],
  'audi-a6-etron': [C.glacierWhite, C.mythosBlack, C.magnetGrey, C.plasmaBlue, C.daytonaGrey, C.sakhirGold, C.floretSilver],
  'audi-q8-etron': [C.glacierWhite, C.mythosBlack, C.magnetGrey, C.plasmaBlue, C.sakhirGold, C.chronosGrey],
  'audi-etron-gt': [C.kemoraGrey, C.glacierWhite, C.mythosBlack, C.daytonaGrey, C.ascariBlue, C.tangoRed, C.kemoraGreyMatte],
  'audi-rs-etron-gt': [C.kemoraGreyMatte, C.daytonaGreyMatte, C.mythosBlack, C.glacierWhite, C.ascariBlue, C.tangoRed],
  'audi-rs3': [C.kyalamiGreen, C.nardoGrey, C.glacierWhite, C.mythosBlack, C.kemoraGrey, C.daytonaGreyMatte],
  'audi-rs6-avant': [C.nardoGrey, C.daytonaGreyMatte, C.mythosBlack, C.glacierWhite, C.ascariBlue, C.sonomaGreen, C.tangoRed],
  'audi-rs7': [C.nardoGrey, C.daytonaGreyMatte, C.floretSilverMatte, C.mythosBlack, C.glacierWhite, C.ascariBlue],
  'audi-rs-q8': [C.nardoGrey, C.daytonaGreyMatte, C.mythosBlack, C.glacierWhite, C.chiliRed, C.sakhirGold],
  'audi-sq5': [C.daytonaGrey, C.glacierWhite, C.mythosBlack, C.navarraBlue, C.districtGreen, C.progressiveRed],
  'audi-sq8': [C.daytonaGrey, C.mythosBlack, C.glacierWhite, C.waitomoBlue, C.chiliRed, C.floretSilver],
  'audi-tt': [C.glacierWhite, C.mythosBlack, C.nardoGrey, C.vegasYellow, C.tangoRed, C.navarraBlue],
  'audi-r8': [C.vegasYellow, C.nardoGrey, C.kemoraGrey, C.tangoRed, C.mythosBlack, C.daytonaGreyMatte, C.floretSilverMatte],
  'audi-a6-c7': [C.ibisWhite, C.mythosBlack, C.monsoonGrey, C.floretSilver, C.firmamentBlue],
  'audi-a4-b8': [C.ibisWhite, C.mythosBlack, C.monsoonGrey, C.floretSilver, C.tangoRed],

  // 테슬라 (5)
  'tesla-model-3': [C.pearlWhiteMulti, C.solidBlack, C.stealthGrey, C.quicksilver, C.teslaDeepBlue, C.ultraRed],
  'tesla-model-y': [C.pearlWhiteMulti, C.solidBlack, C.stealthGrey, C.quicksilver, C.teslaDeepBlue, C.ultraRed],
  'tesla-model-s': [C.pearlWhiteMulti, C.solidBlack, C.stealthGrey, C.teslaDeepBlue, C.ultraRed],
  'tesla-model-x': [C.pearlWhiteMulti, C.solidBlack, C.stealthGrey, C.teslaDeepBlue, C.ultraRed],
  'tesla-cybertruck': [C.quicksilver, C.solidBlack, C.stealthGrey, C.stainlessSteelMatte],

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

export const PHOTO_ORIGINAL_COLOR_ID = 'photo-original';

const orderedPresetCache = new Map<string, readonly CarColorPreset[]>();

function darkenHex(hex: string, factor: number): string {
  const channels = [1, 3, 5].map((start) =>
    Math.round(Number.parseInt(hex.slice(start, start + 2), 16) * factor)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${channels.join('')}`;
}

function buildVehicleColorPresets(vehicleId: string): readonly CarColorPreset[] {
  const oem = VEHICLE_OEM_COLORS[vehicleId] ?? DEFAULT_FALLBACK_COLORS;
  const paint = VEHICLE_PHOTO_PAINT[vehicleId];
  if (!paint) return oem;
  const match = oem.find((preset) => preset.id === paint.colorId);
  const native: CarColorPreset = match
    ? { ...match, isPhotoNative: true }
    : {
        id: PHOTO_ORIGINAL_COLOR_ID,
        nameKo: '사진 원본 색상',
        hex: paint.hex,
        accentHex: darkenHex(paint.hex, 0.65),
        isPhotoNative: true,
      };
  return [native, ...oem.filter((preset) => preset !== match)];
}

/**
 * Returns the OEM exterior paint colors offered for the given vehicle. The color of the
 * car in the source photo always comes first, so it is also the default.
 */
export function getVehicleColorPresets(
  vehicleId: string,
): readonly CarColorPreset[] {
  let presets = orderedPresetCache.get(vehicleId);
  if (!presets) {
    presets = buildVehicleColorPresets(vehicleId);
    orderedPresetCache.set(vehicleId, presets);
  }
  return presets;
}

function hexLuminance(hex: string): number {
  const channel = (start: number) =>
    Number.parseInt(hex.slice(start, start + 2), 16) / 255;
  return 0.299 * channel(1) + 0.587 * channel(3) + 0.114 * channel(5);
}

/** True when the photo is much darker than the requested paint, so repainting looks blotchy */
export function isLowFidelityRepaint(
  vehicleId: string,
  color: Pick<CarColorPreset, 'hex' | 'isPhotoNative'>,
): boolean {
  const paint = VEHICLE_PHOTO_PAINT[vehicleId];
  if (!paint || color.isPhotoNative) return false;
  return hexLuminance(color.hex) - hexLuminance(paint.hex) > 0.3;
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
