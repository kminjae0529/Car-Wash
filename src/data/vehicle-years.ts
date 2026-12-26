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

/** The first entry is the default: list the year shown in the vehicle's image first. */
const CUSTOM_YEAR_VARIANTS: Readonly<Record<string, readonly VehicleYearVariant[]>> = {
  'hyundai-ioniq-5': [
    { id: '2025-2026', yearLabel: '2025~2026년형 (더 뉴)', generationNote: 'NE1 PE · 360° VR', naverQuery: '2025 현대 아이오닉5' },
    { id: '2021-2024', yearLabel: '2021~2024년형 (초기형)', generationNote: 'NE1', naverQuery: '2022 현대 아이오닉5' },
  ],
  'hyundai-avante-cn7': [
    { id: '2024-2026', yearLabel: '2024~2026년형 (더 뉴)', generationNote: 'CN7 PE · 360° VR', naverQuery: '2025 현대 아반떼' },
    { id: '2020-2023', yearLabel: '2020~2023년형 (올 뉴)', generationNote: 'CN7', naverQuery: '2021 현대 아반떼' },
  ],
  'hyundai-grandeur-gn7': [
    { id: '2025-2026', yearLabel: '2025~2026년형 (디 올 뉴)', generationNote: 'GN7 · 360° VR', naverQuery: '2025 현대 그랜저' },
    { id: '2023-2024', yearLabel: '2023~2024년형 (초기형)', generationNote: 'GN7', naverQuery: '2023 현대 그랜저' },
  ],
  'hyundai-sonata': [
    { id: '2024-2026', yearLabel: '2024~2026년형 (디 엣지)', generationNote: 'DN8 PE · 360° VR', naverQuery: '2025 현대 쏘나타' },
    { id: '2020-2023', yearLabel: '2020~2023년형 (DN8)', generationNote: 'DN8', naverQuery: '2021 현대 쏘나타' },
  ],
  'hyundai-santafe-mx5': [
    { id: '2025-2026', yearLabel: '2025~2026년형 (디 올 뉴)', generationNote: 'MX5 · 360° VR', naverQuery: '2025 현대 싼타페' },
    { id: '2024', yearLabel: '2024년형 (초기형)', generationNote: 'MX5', naverQuery: '2024 현대 싼타페' },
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
      generationNote: '360° VR (18프레임)',
      naverQuery: '2025 르노 QM6',
    },
    {
      id: '2020-2023',
      yearLabel: '2020~2023년형 (뉴 QM6)',
      generationNote: '네이버 연식별 PNG',
      overridePhotoSrc: '/cars/naver/renault-qm6-2021.webp',
      naverQuery: '2021 르노삼성 QM6',
    },
  ],
  'benz-e-class': [
    { id: '2024-2026', yearLabel: '2024~2026년형 (W214)', generationNote: '11세대 · 360° VR', naverQuery: '2025 벤츠 E클래스' },
  ],
  'bmw-5-series': [
    { id: '2024-2026', yearLabel: '2024~2026년형 (G60)', generationNote: '8세대', naverQuery: '2025 BMW 5시리즈' },
  ],
  'bmw-x3': [
    { id: '2025-2026', yearLabel: '2025~2026년형 (G45)', generationNote: '4세대 신형', naverQuery: '2025 BMW X3' },
    { id: '2018-2024', yearLabel: '2018~2024년형 (G01)', generationNote: '3세대', naverQuery: '2023 BMW X3' },
  ],
  'benz-cls': [
    { id: '2021-2023', yearLabel: '2021~2023년형 (C257 페이스리프트)', generationNote: '3세대 LCI (단종)', naverQuery: '2023 벤츠 CLS' },
    { id: '2018-2020', yearLabel: '2018~2020년형 (C257 초기형)', generationNote: '3세대 (단종)', naverQuery: '2020 벤츠 CLS' },
  ],
  'audi-a4': [
    { id: '2020-2025', yearLabel: '2020~2025년형 (B9 PA)', generationNote: '5세대 부분변경', naverQuery: '2024 아우디 A4' },
    { id: '2016-2019', yearLabel: '2016~2019년형 (B9 초기형)', generationNote: '5세대', naverQuery: '2018 아우디 A4' },
  ],
  'audi-q8-etron': [
    { id: '2023-2025', yearLabel: '2023~2025년형 (Q8 e-tron)', generationNote: 'GE 페이스리프트', naverQuery: '2024 아우디 Q8 e-tron' },
    { id: '2020-2022', yearLabel: '2020~2022년형 (e-tron)', generationNote: '초기형', naverQuery: '2022 아우디 e-tron' },
  ],

  // Existing Discontinued Domestic Models
  'hyundai-veloster-n': [
    { id: '2018-2022', yearLabel: '2018~2022년형 (단종)', generationNote: 'JS N', naverQuery: '2021 현대 벨로스터 N' },
  ],
  'hyundai-genesis-coupe': [
    { id: '2012-2016', yearLabel: '2012~2016년형 (더 뉴)', generationNote: 'BK PE', naverQuery: '2015 현대 제네시스 쿠페' },
    { id: '2008-2011', yearLabel: '2008~2011년형 (초기형)', generationNote: 'BK', naverQuery: '2010 현대 제네시스 쿠페' },
  ],
  'hyundai-i30': [
    { id: '2017-2020', yearLabel: '2017~2020년형 (i30 PD)', generationNote: 'PD', naverQuery: '2019 현대 i30' },
    { id: '2011-2016', yearLabel: '2011~2016년형 (더 뉴 i30)', generationNote: 'GD', naverQuery: '2015 현대 i30' },
  ],
  'kia-stinger': [
    { id: '2021-2023', yearLabel: '2021~2023년형 (마이스터)', generationNote: 'CK PE', naverQuery: '2022 기아 스팅어' },
    { id: '2017-2020', yearLabel: '2017~2020년형 (초기형)', generationNote: 'CK', naverQuery: '2018 기아 스팅어' },
  ],
  'kia-mohave': [
    { id: '2020-2024', yearLabel: '2020~2024년형 (더 마스터)', generationNote: 'HM PE2', naverQuery: '2023 기아 모하비' },
    { id: '2016-2019', yearLabel: '2016~2019년형 (더 뉴)', generationNote: 'HM PE', naverQuery: '2018 기아 모하비' },
  ],
  'kia-k7': [
    { id: '2019-2021', yearLabel: '2019~2021년형 (프리미어)', generationNote: 'YG PE', naverQuery: '2020 기아 K7 프리미어' },
  ],
  'kia-k3': [
    { id: '2021-2024', yearLabel: '2021~2024년형 (더 뉴 K3)', generationNote: 'BD PE', naverQuery: '2023 기아 K3' },
    { id: '2018-2021', yearLabel: '2018~2021년형 (올 뉴 K3)', generationNote: 'BD', naverQuery: '2019 기아 K3' },
  ],
  'renault-sm5': [
    { id: '2015-2019', yearLabel: '2015~2019년형 (SM5 노바)', generationNote: 'L43 PE2 (단종)', naverQuery: '2018 르노삼성 SM5' },
    { id: '2010-2014', yearLabel: '2010~2014년형 (뉴 SM5 플래티넘)', generationNote: 'L43 (단종)', naverQuery: '2013 르노삼성 SM5' },
  ],
  'renault-sm3': [
    { id: '2014-2019', yearLabel: '2014~2019년형 (SM3 네오)', generationNote: 'L38 PE2 (단종)', naverQuery: '2016 르노삼성 SM3 네오' },
    { id: '2012-2014', yearLabel: '2012~2014년형 (뉴 SM3)', generationNote: 'L38 PE (단종)', naverQuery: '2013 르노삼성 뉴 SM3' },
    { id: '2009-2012', yearLabel: '2009~2012년형 (2세대 초기형)', generationNote: 'L38 (단종)', naverQuery: '2010 르노삼성 SM3' },
  ],
  'renault-sm7': [
    { id: '2014-2019', yearLabel: '2014~2019년형 (SM7 노바)', generationNote: 'L47 PE (단종)', naverQuery: '2016 르노삼성 SM7 노바' },
    { id: '2011-2014', yearLabel: '2011~2014년형 (올 뉴 SM7)', generationNote: 'L47 (단종)', naverQuery: '2012 르노삼성 올 뉴 SM7' },
  ],
  'renault-qm3': [
    { id: '2013-2017', yearLabel: '2013~2017년형 (초기형)', generationNote: 'J87 (단종)', naverQuery: '2015 르노삼성 QM3' },
    { id: '2017-2020', yearLabel: '2017~2020년형 (뉴 QM3)', generationNote: 'J87 PE (단종)', naverQuery: '2018 르노삼성 뉴 QM3' },
  ],
  'renault-qm5': [
    { id: '2014-2016', yearLabel: '2014~2016년형 (QM5 네오)', generationNote: 'H45 PE2 (단종)', naverQuery: '2015 르노삼성 QM5 네오' },
    { id: '2011-2013', yearLabel: '2011~2013년형 (뉴 QM5)', generationNote: 'H45 PE (단종)', naverQuery: '2012 르노삼성 뉴 QM5' },
    { id: '2007-2011', yearLabel: '2007~2011년형 (초기형)', generationNote: 'H45 (단종)', naverQuery: '2009 르노삼성 QM5' },
  ],
  'chevrolet-malibu': [
    { id: '2019-2022', yearLabel: '2019~2022년형 (더 뉴 말리부)', generationNote: '9세대 PE (단종)', naverQuery: '2021 쉐보레 말리부' },
    { id: '2016-2018', yearLabel: '2016~2018년형 (올 뉴 말리부)', generationNote: '9세대 (단종)', naverQuery: '2017 쉐보레 말리부' },
  ],
  'chevrolet-cruze': [
    { id: '2017-2018', yearLabel: '2017~2018년형 (올 뉴 크루즈)', generationNote: '2세대 J400 (단종)', naverQuery: '2017 쉐보레 올 뉴 크루즈' },
  ],
  'chevrolet-spark': [
    { id: '2018-2022', yearLabel: '2018~2022년형 (더 뉴 스파크)', generationNote: 'M400 PE (단종)', naverQuery: '2021 쉐보레 스파크' },
    { id: '2015-2018', yearLabel: '2015~2018년형 (더 넥스트 스파크)', generationNote: 'M400 (단종)', naverQuery: '2017 쉐보레 스파크' },
  ],
  'chevrolet-camaro': [
    { id: '2019-2021', yearLabel: '2019~2021년형 (더 뉴 카마로 SS)', generationNote: '6세대 PE (단종)', naverQuery: '2020 쉐보레 카마로 SS' },
    { id: '2016-2018', yearLabel: '2016~2018년형 (카마로 SS)', generationNote: '6세대 (단종)', naverQuery: '2017 쉐보레 카마로 SS' },
  ],
  'chevrolet-orlando': [
    { id: '2011-2018', yearLabel: '2011~2018년형 (올란도)', generationNote: 'J309 (단종)', naverQuery: '2015 쉐보레 올란도' },
  ],
  'chevrolet-trax-1st': [
    { id: '2016-2022', yearLabel: '2016~2022년형 (더 뉴 트랙스)', generationNote: '1세대 PE (단종)', naverQuery: '2018 쉐보레 더 뉴 트랙스' },
    { id: '2013-2016', yearLabel: '2013~2016년형 (초기형)', generationNote: '1세대 (단종)', naverQuery: '2014 쉐보레 트랙스' },
  ],
  'chevrolet-captiva': [
    { id: '2011-2015', yearLabel: '2011~2015년형 (초기형)', generationNote: 'C140 (단종)', naverQuery: '2013 쉐보레 캡티바' },
    { id: '2016-2018', yearLabel: '2016~2018년형 (부분변경)', generationNote: 'C140 PE (단종)', naverQuery: '2017 쉐보레 캡티바' },
  ],
  'chevrolet-equinox': [
    { id: '2018-2021', yearLabel: '2018~2021년형 (초기형)', generationNote: '3세대 (단종)', naverQuery: '2018 쉐보레 이쿼녹스' },
    { id: '2022-2025', yearLabel: '2022~2025년형 (부분변경)', generationNote: '3세대 PE (단종)', naverQuery: '2022 쉐보레 이쿼녹스' },
  ],
  'chevrolet-impala': [
    { id: '2015-2020', yearLabel: '2015~2020년형 (임팔라)', generationNote: '10세대 (단종)', naverQuery: '2016 쉐보레 임팔라' },
  ],

  // 쌍용 (KGM) 단종 모델
  'kgm-korando-c': [
    { id: '2017-2019', yearLabel: '2017~2019년형 (뉴 스타일 코란도 C)', generationNote: 'C200 PE2 (단종)', naverQuery: '2018 쌍용 뉴 스타일 코란도 C' },
    { id: '2013-2016', yearLabel: '2013~2016년형 (뉴 코란도 C)', generationNote: 'C200 PE (단종)', naverQuery: '2015 쌍용 뉴 코란도 C' },
    { id: '2011-2013', yearLabel: '2011~2013년형 (초기형)', generationNote: 'C200 (단종)', naverQuery: '2012 쌍용 코란도 C' },
  ],
  'kgm-korando-sports': [
    { id: '2016-2017', yearLabel: '2016~2017년형 (더 뉴 코란도 스포츠 2.2)', generationNote: 'Q150 PE (단종)', naverQuery: '2017 쌍용 코란도 스포츠' },
    { id: '2012-2016', yearLabel: '2012~2016년형 (초기형)', generationNote: 'Q150 (단종)', naverQuery: '2014 쌍용 코란도 스포츠' },
  ],
  'kgm-korando-turismo': [
    { id: '2013-2017', yearLabel: '2013~2017년형 (초기형)', generationNote: 'A150 (단종)', naverQuery: '2015 쌍용 코란도 투리스모' },
    { id: '2018-2019', yearLabel: '2018~2019년형 (부분변경)', generationNote: 'A150 PE (단종)', naverQuery: '2018 쌍용 코란도 투리스모' },
  ],
  'kgm-rexton-w': [
    { id: '2015-2017', yearLabel: '2015~2017년형 (세로 그릴)', generationNote: 'Y290 PE (단종)', naverQuery: '2016 쌍용 렉스턴 W' },
    { id: '2012-2014', yearLabel: '2012~2014년형 (초기형)', generationNote: 'Y290 (단종)', naverQuery: '2013 쌍용 렉스턴 W' },
  ],
  'kgm-chairman-w': [
    { id: '2011-2016', yearLabel: '2011~2016년형 (뉴 체어맨 W)', generationNote: 'W200 PE (단종)', naverQuery: '2013 쌍용 뉴 체어맨 W' },
    { id: '2016-2017', yearLabel: '2016~2017년형 (체어맨 W 카이저)', generationNote: 'W200 PE2 (단종)', naverQuery: '2016 쌍용 체어맨 W 카이저' },
    { id: '2008-2011', yearLabel: '2008~2011년형 (초기형)', generationNote: 'W200 (단종)', naverQuery: '2009 쌍용 체어맨 W' },
  ],

  // M1.2 Hyundai Discontinued / Old-Gen Models
  'hyundai-kona-n': [
    { id: '2021-2023', yearLabel: '2021~2023년형 (단종)', generationNote: 'OS N', naverQuery: '2022 현대 코나 N' },
  ],
  'hyundai-grand-starex': [
    { id: '2018-2021', yearLabel: '2018~2021년형 (더 뉴 그랜드 스타렉스)', generationNote: 'TQ PE', naverQuery: '2020 현대 그랜드 스타렉스' },
    { id: '2007-2017', yearLabel: '2007~2017년형 (초기형)', generationNote: 'TQ', naverQuery: '2015 현대 그랜드 스타렉스' },
  ],
  'hyundai-grandeur-ig': [
    { id: '2020-2022', yearLabel: '2020~2022년형 (더 뉴 그랜저 IG)', generationNote: 'IG PE', naverQuery: '2021 현대 그랜저 IG' },
    { id: '2017-2019', yearLabel: '2017~2019년형 (초기형)', generationNote: 'IG', naverQuery: '2018 현대 그랜저 IG' },
  ],
  'hyundai-grandeur-hg': [
    { id: '2015-2016', yearLabel: '2015~2016년형 (HG 후기형)', generationNote: 'HG PE', naverQuery: '2016 현대 그랜저 HG' },
    { id: '2011-2014', yearLabel: '2011~2014년형 (5G 그랜저)', generationNote: 'HG', naverQuery: '2013 현대 그랜저 HG' },
  ],
  'hyundai-grandeur-tg': [
    { id: '2005-2009', yearLabel: '2005~2009년형 (초기형)', generationNote: 'TG', naverQuery: '2008 현대 그랜저 TG' },
    { id: '2009-2011', yearLabel: '2009~2011년형 (더 럭셔리 그랜저)', generationNote: 'TG PE', naverQuery: '2010 현대 더 럭셔리 그랜저' },
  ],
  'hyundai-sonata-lf': [
    { id: '2017-2019', yearLabel: '2017~2019년형 (뉴 라이즈)', generationNote: 'LF PE', naverQuery: '2018 현대 쏘나타 뉴 라이즈' },
    { id: '2014-2017', yearLabel: '2014~2017년형 (LF 초기형)', generationNote: 'LF', naverQuery: '2015 현대 쏘나타 LF' },
  ],
  'hyundai-sonata-yf': [
    { id: '2012-2014', yearLabel: '2012~2014년형 (더 브릴리언트)', generationNote: 'YF PE', naverQuery: '2013 현대 쏘나타 YF' },
    { id: '2009-2012', yearLabel: '2009~2012년형 (YF 초기형)', generationNote: 'YF', naverQuery: '2011 현대 쏘나타 YF' },
  ],
  'hyundai-sonata-nf': [
    { id: '2007-2009', yearLabel: '2007~2009년형 (쏘나타 트랜스폼)', generationNote: 'NF PE', naverQuery: '2008 현대 쏘나타 트랜스폼' },
    { id: '2004-2007', yearLabel: '2004~2007년형 (초기형)', generationNote: 'NF', naverQuery: '2006 현대 NF 쏘나타' },
  ],
  'hyundai-avante-ad': [
    { id: '2018-2020', yearLabel: '2018~2020년형 (더 뉴 아반떼 AD)', generationNote: 'AD PE', naverQuery: '2019 현대 아반떼 AD' },
    { id: '2015-2018', yearLabel: '2015~2018년형 (아반떼 AD)', generationNote: 'AD', naverQuery: '2017 현대 아반떼 AD' },
  ],
  'hyundai-avante-md': [
    { id: '2013-2015', yearLabel: '2013~2015년형 (더 뉴 아반떼)', generationNote: 'MD PE', naverQuery: '2014 현대 아반떼 MD' },
    { id: '2010-2013', yearLabel: '2010~2013년형 (아반떼 MD)', generationNote: 'MD', naverQuery: '2012 현대 아반떼 MD' },
  ],
  'hyundai-avante-hd': [
    { id: '2006-2009', yearLabel: '2006~2009년형 (초기형)', generationNote: 'HD', naverQuery: '2008 현대 아반떼 HD' },
    { id: '2009-2010', yearLabel: '2009~2010년형 (2010 아반떼)', generationNote: 'HD PE', naverQuery: '2010 현대 아반떼 HD' },
  ],
  'hyundai-santafe-tm': [
    { id: '2020-2023', yearLabel: '2020~2023년형 (더 뉴 싼타페)', generationNote: 'TM PE', naverQuery: '2022 현대 싼타페 TM' },
    { id: '2018-2020', yearLabel: '2018~2020년형 (싼타페 TM)', generationNote: 'TM', naverQuery: '2019 현대 싼타페 TM' },
  ],
  'hyundai-santafe-dm': [
    { id: '2015-2018', yearLabel: '2015~2018년형 (더 프라임)', generationNote: 'DM PE', naverQuery: '2017 현대 싼타페 더 프라임' },
    { id: '2012-2015', yearLabel: '2012~2015년형 (싼타페 DM)', generationNote: 'DM', naverQuery: '2014 현대 싼타페 DM' },
  ],
  'hyundai-santafe-cm': [
    { id: '2009-2012', yearLabel: '2009~2012년형 (싼타페 더 스타일)', generationNote: 'CM PE', naverQuery: '2010 현대 싼타페 더 스타일' },
    { id: '2005-2009', yearLabel: '2005~2009년형 (초기형)', generationNote: 'CM', naverQuery: '2007 현대 싼타페 CM' },
  ],
  'hyundai-tucson-tl': [
    { id: '2018-2020', yearLabel: '2018~2020년형 (페이스리프트)', generationNote: 'TL PE', naverQuery: '2019 현대 올 뉴 투싼' },
    { id: '2015-2018', yearLabel: '2015~2018년형 (올 뉴 투싼)', generationNote: 'TL', naverQuery: '2016 현대 올 뉴 투싼' },
  ],
  'hyundai-tucson-ix': [
    { id: '2009-2013', yearLabel: '2009~2013년형 (투싼 ix)', generationNote: 'LM', naverQuery: '2011 현대 투싼 ix' },
    { id: '2013-2015', yearLabel: '2013~2015년형 (뉴 투싼 ix)', generationNote: 'LM PE', naverQuery: '2014 현대 뉴 투싼 ix' },
  ],
  'hyundai-veracruz': [
    { id: '2012-2015', yearLabel: '2012~2015년형 (더 스타일)', generationNote: 'EN PE', naverQuery: '2014 현대 베라크루즈' },
    { id: '2006-2011', yearLabel: '2006~2011년형 (초기형)', generationNote: 'EN', naverQuery: '2010 현대 베라크루즈' },
  ],
  'hyundai-maxcruz': [
    { id: '2015-2018', yearLabel: '2015~2018년형 (더 뉴 맥스크루즈)', generationNote: 'NC PE', naverQuery: '2017 현대 맥스크루즈' },
    { id: '2013-2015', yearLabel: '2013~2015년형 (초기형)', generationNote: 'NC', naverQuery: '2014 현대 맥스크루즈' },
  ],
  'hyundai-i40': [
    { id: '2015-2019', yearLabel: '2015~2019년형 (더 뉴 i40)', generationNote: 'VF PE', naverQuery: '2017 현대 i40' },
    { id: '2011-2015', yearLabel: '2011~2015년형 (초기형)', generationNote: 'VF', naverQuery: '2013 현대 i40' },
  ],
  'hyundai-aslan': [
    { id: '2014-2018', yearLabel: '2014~2018년형 (단종)', generationNote: 'AG', naverQuery: '2017 현대 아슬란' },
  ],
  'hyundai-accent': [
    { id: '2014-2019', yearLabel: '2014~2019년형 (신형 엑센트)', generationNote: 'RB PE', naverQuery: '2018 현대 엑센트' },
    { id: '2010-2014', yearLabel: '2010~2014년형 (초기형)', generationNote: 'RB', naverQuery: '2012 현대 엑센트' },
  ],
  'hyundai-equus': [
    { id: '2013-2015', yearLabel: '2013~2015년형 (페이스리프트)', generationNote: 'VI PE', naverQuery: '2014 현대 에쿠스' },
    { id: '2009-2012', yearLabel: '2009~2012년형 (신형 에쿠스)', generationNote: 'VI', naverQuery: '2011 현대 에쿠스' },
  ],

  // M1.2 Kia Discontinued / Old-Gen Models
  'kia-k3-gt': [
    { id: '2021-2024', yearLabel: '2021~2024년형 (더 뉴 K3 GT)', generationNote: 'BD PE GT', naverQuery: '2023 기아 K3 GT' },
    { id: '2018-2021', yearLabel: '2018~2021년형 (올 뉴 K3 GT)', generationNote: 'BD GT', naverQuery: '2019 기아 K3 GT' },
  ],
  'kia-k3-yd': [
    { id: '2012-2015', yearLabel: '2012~2015년형 (초기형)', generationNote: 'YD', naverQuery: '2014 기아 K3' },
    { id: '2015-2018', yearLabel: '2015~2018년형 (더 뉴 K3)', generationNote: 'YD PE', naverQuery: '2016 기아 더 뉴 K3' },
  ],
  'kia-stonic': [
    { id: '2017-2020', yearLabel: '2017~2020년형', generationNote: 'YB (단종)', naverQuery: '2018 기아 스토닉' },
  ],
  'kia-soul': [
    { id: '2019-2021', yearLabel: '2019~2021년형 (쏘울 부스터)', generationNote: 'SK3', naverQuery: '2020 기아 쏘울 부스터' },
    { id: '2014-2018', yearLabel: '2014~2018년형 (올 뉴 쏘울)', generationNote: 'PS', naverQuery: '2016 기아 올 뉴 쏘울' },
  ],
  'kia-carens': [
    { id: '2016-2018', yearLabel: '2016~2018년형 (더 뉴 카렌스)', generationNote: 'RP PE', naverQuery: '2017 기아 더 뉴 카렌스' },
    { id: '2013-2016', yearLabel: '2013~2016년형 (올 뉴 카렌스)', generationNote: 'RP', naverQuery: '2014 기아 올 뉴 카렌스' },
  ],
  'kia-pride': [
    { id: '2011-2015', yearLabel: '2011~2015년형 (올 뉴 프라이드)', generationNote: 'UB', naverQuery: '2013 기아 프라이드' },
    { id: '2015-2017', yearLabel: '2015~2017년형 (더 뉴 프라이드)', generationNote: 'UB PE', naverQuery: '2016 기아 더 뉴 프라이드' },
  ],
  'kia-forte': [
    { id: '2008-2012', yearLabel: '2008~2012년형 (단종)', generationNote: 'TD', naverQuery: '2011 기아 포르테' },
  ],
  'kia-opirus': [
    { id: '2009-2011', yearLabel: '2009~2011년형 (오피러스 프리미엄)', generationNote: 'GH PE', naverQuery: '2010 기아 오피러스 프리미엄' },
    { id: '2006-2009', yearLabel: '2006~2009년형 (뉴 오피러스)', generationNote: 'GH', naverQuery: '2008 기아 뉴 오피러스' },
  ],
  'kia-k5-jf': [
    { id: '2018-2019', yearLabel: '2018~2019년형 (더 뉴 K5)', generationNote: 'JF PE', naverQuery: '2019 기아 더 뉴 K5' },
    { id: '2015-2018', yearLabel: '2015~2018년형 (2세대 K5)', generationNote: 'JF', naverQuery: '2016 기아 K5 JF' },
  ],
  'kia-k5-tf': [
    { id: '2013-2015', yearLabel: '2013~2015년형 (더 뉴 K5)', generationNote: 'TF PE', naverQuery: '2014 기아 더 뉴 K5' },
    { id: '2010-2013', yearLabel: '2010~2013년형 (1세대 K5)', generationNote: 'TF', naverQuery: '2012 기아 K5' },
  ],
  'kia-k7-vg': [
    { id: '2013-2016', yearLabel: '2013~2016년형 (더 뉴 K7)', generationNote: 'VG PE', naverQuery: '2014 기아 더 뉴 K7' },
    { id: '2009-2012', yearLabel: '2009~2012년형 (1세대 K7)', generationNote: 'VG', naverQuery: '2011 기아 K7' },
  ],
  'kia-k7-yg': [
    { id: '2016-2019', yearLabel: '2016~2019년형 (올 뉴 K7)', generationNote: 'YG', naverQuery: '2018 기아 올 뉴 K7' },
  ],
  'kia-sorento-um': [
    { id: '2017-2020', yearLabel: '2017~2020년형 (더 뉴 쏘렌토)', generationNote: 'UM PE', naverQuery: '2019 기아 더 뉴 쏘렌토' },
    { id: '2014-2017', yearLabel: '2014~2017년형 (올 뉴 쏘렌토)', generationNote: 'UM', naverQuery: '2016 기아 올 뉴 쏘렌토' },
  ],
  'kia-sorento-r': [
    { id: '2012-2014', yearLabel: '2012~2014년형 (뉴 쏘렌토 R)', generationNote: 'XM PE', naverQuery: '2013 기아 뉴 쏘렌토 R' },
    { id: '2009-2012', yearLabel: '2009~2012년형 (쏘렌토 R)', generationNote: 'XM', naverQuery: '2011 기아 쏘렌토 R' },
  ],
  'kia-sportage-ql': [
    { id: '2018-2021', yearLabel: '2018~2021년형 (스포티지 더 볼드)', generationNote: 'QL PE', naverQuery: '2020 기아 스포티지 더 볼드' },
    { id: '2015-2018', yearLabel: '2015~2018년형 (스포티지 4세대)', generationNote: 'QL', naverQuery: '2017 기아 스포티지' },
  ],
  'kia-sportage-r': [
    { id: '2013-2015', yearLabel: '2013~2015년형 (더 뉴 스포티지 R)', generationNote: 'SL PE', naverQuery: '2014 기아 더 뉴 스포티지 R' },
    { id: '2010-2013', yearLabel: '2010~2013년형 (스포티지 R)', generationNote: 'SL', naverQuery: '2012 기아 스포티지 R' },
  ],
  'kia-carnival-yp': [
    { id: '2014-2018', yearLabel: '2014~2018년형 (올 뉴 카니발)', generationNote: 'YP', naverQuery: '2016 기아 올 뉴 카니발' },
    { id: '2018-2020', yearLabel: '2018~2020년형 (더 뉴 카니발)', generationNote: 'YP PE', naverQuery: '2019 기아 더 뉴 카니발' },
  ],
  'kia-carnival-vq': [
    { id: '2005-2009', yearLabel: '2005~2009년형 (그랜드 카니발)', generationNote: 'VQ', naverQuery: '2008 기아 그랜드 카니발' },
    { id: '2010-2014', yearLabel: '2010~2014년형 (카니발 R)', generationNote: 'VQ PE', naverQuery: '2012 기아 카니발 R' },
  ],

  // M1.2 Genesis Discontinued / Old-Gen Models
  'genesis-bh': [
    { id: '2011-2013', yearLabel: '2011~2013년형 (더 뉴 제네시스 BH)', generationNote: 'BH PE', naverQuery: '2012 현대 제네시스 BH' },
    { id: '2008-2011', yearLabel: '2008~2011년형 (초기형 BH)', generationNote: 'BH', naverQuery: '2010 현대 제네시스 BH' },
  ],
  'genesis-dh': [
    { id: '2013-2016', yearLabel: '2013~2016년형 (제네시스 DH)', generationNote: 'DH', naverQuery: '2015 현대 제네시스 DH' },
  ],
  'genesis-g80-dh': [
    { id: '2016-2020', yearLabel: '2016~2020년형 (G80 1세대)', generationNote: 'DH PE', naverQuery: '2018 제네시스 G80' },
  ],
  'genesis-eq900': [
    { id: '2015-2018', yearLabel: '2015~2018년형 (EQ900)', generationNote: 'HI', naverQuery: '2017 제네시스 EQ900' },
  ],

  // M1.3 BMW Discontinued / Old-Gen Models (8)
  'bmw-6-series-gt': [
    { id: '2020-2024', yearLabel: '2020~2024년형 (G32 LCI)', generationNote: 'LCI (단종)', naverQuery: '2023 BMW 6시리즈 GT' },
    { id: '2017-2020', yearLabel: '2017~2020년형 (G32 초기형)', generationNote: 'G32 (단종)', naverQuery: '2019 BMW 6시리즈 GT' },
  ],
  'bmw-5-series-g30': [
    { id: '2020-2023', yearLabel: '2020~2023년형 (G30 LCI)', generationNote: '7세대 후기형', naverQuery: '2022 BMW 5시리즈' },
    { id: '2017-2020', yearLabel: '2017~2020년형 (G30 초기형)', generationNote: '7세대', naverQuery: '2019 BMW 5시리즈' },
  ],
  'bmw-5-series-f10': [
    { id: '2014-2016', yearLabel: '2014~2016년형 (F10 LCI)', generationNote: '6세대 후기형 (단종)', naverQuery: '2016 BMW 5시리즈' },
    { id: '2010-2013', yearLabel: '2010~2013년형 (F10 초기형)', generationNote: '6세대 (단종)', naverQuery: '2012 BMW 5시리즈' },
  ],
  'bmw-3-series-f30': [
    { id: '2015-2018', yearLabel: '2015~2018년형 (F30 LCI)', generationNote: '6세대 후기형', naverQuery: '2017 BMW 3시리즈' },
    { id: '2012-2015', yearLabel: '2012~2015년형 (F30 초기형)', generationNote: '6세대', naverQuery: '2014 BMW 3시리즈' },
  ],
  'bmw-3-series-e90': [
    { id: '2009-2012', yearLabel: '2009~2012년형 (E90 LCI)', generationNote: '5세대 후기형 (단종)', naverQuery: '2011 BMW 3시리즈' },
    { id: '2005-2008', yearLabel: '2005~2008년형 (E90 초기형)', generationNote: '5세대 (단종)', naverQuery: '2007 BMW 3시리즈' },
  ],
  'bmw-3-series-gt': [
    { id: '2016-2020', yearLabel: '2016~2020년형 (F34 LCI)', generationNote: 'LCI (단종)', naverQuery: '2019 BMW 3시리즈 GT' },
    { id: '2013-2016', yearLabel: '2013~2016년형 (F34 초기형)', generationNote: 'F34 (단종)', naverQuery: '2015 BMW 3시리즈 GT' },
  ],
  'bmw-i3': [
    { id: '2018-2022', yearLabel: '2018~2022년형 (i3 120Ah / LCI)', generationNote: 'I01 LCI (단종)', naverQuery: '2021 BMW i3' },
    { id: '2014-2017', yearLabel: '2014~2017년형 (i3 초기형)', generationNote: 'I01 (단종)', naverQuery: '2016 BMW i3' },
  ],
  'bmw-i8': [
    { id: '2018-2020', yearLabel: '2018~2020년형 (i8 로드스터/LCI)', generationNote: 'I12/I15 (단종)', naverQuery: '2019 BMW i8' },
    { id: '2014-2017', yearLabel: '2014~2017년형 (i8 쿠페 초기형)', generationNote: 'I12 (단종)', naverQuery: '2016 BMW i8' },
  ],

  // M1.3 Mercedes-Benz Discontinued / Old-Gen Models (7)
  'benz-e-class-w213': [
    { id: '2020-2023', yearLabel: '2020~2023년형 (W213 페이스리프트)', generationNote: '10세대 후기형', naverQuery: '2022 벤츠 E클래스' },
    { id: '2016-2020', yearLabel: '2016~2020년형 (W213 초기형)', generationNote: '10세대', naverQuery: '2018 벤츠 E클래스' },
  ],
  'benz-e-class-w212': [
    { id: '2013-2016', yearLabel: '2013~2016년형 (W212 페이스리프트)', generationNote: '9세대 후기형 (단종)', naverQuery: '2015 벤츠 E클래스' },
    { id: '2009-2013', yearLabel: '2009~2013년형 (W212 초기형)', generationNote: '9세대 (단종)', naverQuery: '2012 벤츠 E클래스' },
  ],
  'benz-c-class-w205': [
    { id: '2018-2021', yearLabel: '2018~2021년형 (W205 페이스리프트)', generationNote: '4세대 후기형', naverQuery: '2020 벤츠 C클래스' },
    { id: '2014-2018', yearLabel: '2014~2018년형 (W205 초기형)', generationNote: '4세대', naverQuery: '2016 벤츠 C클래스' },
  ],
  'benz-c-class-w204': [
    { id: '2011-2014', yearLabel: '2011~2014년형 (W204 페이스리프트)', generationNote: '3세대 후기형 (단종)', naverQuery: '2013 벤츠 C클래스' },
    { id: '2007-2011', yearLabel: '2007~2011년형 (W204 초기형)', generationNote: '3세대 (단종)', naverQuery: '2010 벤츠 C클래스' },
  ],
  'benz-s-class-w222': [
    { id: '2017-2020', yearLabel: '2017~2020년형 (W222 페이스리프트)', generationNote: '6세대 후기형 (단종)', naverQuery: '2019 벤츠 S클래스' },
    { id: '2013-2017', yearLabel: '2013~2017년형 (W222 초기형)', generationNote: '6세대 (단종)', naverQuery: '2016 벤츠 S클래스' },
  ],
  'benz-slk-slc': [
    { id: '2016-2020', yearLabel: '2016~2020년형 (SLC)', generationNote: 'R172 후기형 (단종)', naverQuery: '2018 벤츠 SLC' },
    { id: '2011-2016', yearLabel: '2011~2016년형 (SLK 3세대)', generationNote: 'R172 (단종)', naverQuery: '2014 벤츠 SLK' },
  ],
  'benz-glk': [
    { id: '2012-2015', yearLabel: '2012~2015년형 (GLK 페이스리프트)', generationNote: 'X204 후기형 (단종)', naverQuery: '2014 벤츠 GLK' },
    { id: '2009-2012', yearLabel: '2009~2012년형 (GLK 초기형)', generationNote: 'X204 (단종)', naverQuery: '2011 벤츠 GLK' },
  ],

  // M1.3 Audi Discontinued / Old-Gen Models (6)
  'audi-a5-f5': [
    { id: '2020-2024', yearLabel: '2020~2024년형 (F5 PA)', generationNote: '2세대 후기형', naverQuery: '2023 아우디 A5' },
    { id: '2017-2019', yearLabel: '2017~2019년형 (F5 초기형)', generationNote: '2세대', naverQuery: '2019 아우디 A5' },
  ],
  'audi-q2': [
    { id: '2020-2024', yearLabel: '2020~2024년형 (GA 페이스리프트)', generationNote: 'GA (단종)', naverQuery: '2023 아우디 Q2' },
  ],
  'audi-tt': [
    { id: '2015-2023', yearLabel: '2015~2023년형 (3세대 TT)', generationNote: '8S (단종)', naverQuery: '2020 아우디 TT' },
    { id: '2007-2014', yearLabel: '2007~2014년형 (2세대 TT)', generationNote: '8J (단종)', naverQuery: '2012 아우디 TT' },
  ],
  'audi-r8': [
    { id: '2016-2024', yearLabel: '2016~2024년형 (2세대 R8 V10)', generationNote: '4S (단종)', naverQuery: '2022 아우디 R8' },
    { id: '2007-2015', yearLabel: '2007~2015년형 (1세대 R8)', generationNote: '42 (단종)', naverQuery: '2013 아우디 R8' },
  ],
  'audi-a6-c7': [
    { id: '2015-2018', yearLabel: '2015~2018년형 (C7 페이스리프트)', generationNote: '7세대 후기형', naverQuery: '2017 아우디 A6' },
    { id: '2011-2015', yearLabel: '2011~2015년형 (C7 초기형)', generationNote: '7세대', naverQuery: '2014 아우디 A6' },
  ],
  'audi-a4-b8': [
    { id: '2008-2012', yearLabel: '2008~2012년형 (B8 초기형)', generationNote: '4세대 (단종)', naverQuery: '2011 아우디 A4' },
    { id: '2012-2016', yearLabel: '2012~2016년형 (B8 페이스리프트)', generationNote: '4세대 후기형 (단종)', naverQuery: '2015 아우디 A4' },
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
