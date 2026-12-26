# 단종 차량 이미지 제작 요청서

안티그래비티(나노바나나)에 맡긴 차량 이미지의 목록과 제작 규격입니다. 이미지만 만들어 `vehicle-originals/`에 커밋하면, 배경 제거와 앱 등록은 그다음에 진행합니다. 지금까지 요청한 38종(사진 교체 16종, 새 차종 22종)은 모두 앱에 들어갔습니다.

## 1. 안티그래비티에 붙여 넣을 지시문

```text
docs/VEHICLE_IMAGE_REQUEST.md 의 2-3 표에 있는 차량 이미지를 위에서부터 하나씩 만들어 줘.

1. 차종마다 제조사 보도자료나 공식 카탈로그 사진을 2장 이상 찾아 참고 이미지로 넣는다. 기억만으로 그리지 않는다.
2. 아래 3번의 프롬프트로 이미지를 만들고 vehicle-originals/<파일 이름>.png 로 저장한다.
3. 참고 사진과 그릴, 헤드램프, 창문 모양, 휠을 나란히 비교한다. 다른 세대나 다른 차처럼 보이면 다시 만든다.
4. node scripts/check-vehicle-images.mjs 를 실행해 통과한 파일만 커밋한다.
5. 참고한 사진의 주소를 vehicle-originals/SOURCES.md 에 차종별로 적는다.
6. src 와 public 폴더는 수정하지 않는다.
```

## 2. 만들 차량

### 2-1. 1순위: 앱에 있지만 사진이 잘못된 차 (16종, 완료)

> 2026-12-25에 16종 모두 새 이미지로 교체했습니다. "지금 사진의 문제"는 교체하기 전 사진의 내용입니다.

단종 차량 64종의 사진을 모두 눈으로 확인해 고른 14종과, 이전 점검에서 찾은 판매 중 차량 2종입니다.

| 파일 이름 | 만들 차 | 지금 사진의 문제 |
| :--- | :--- | :--- |
| `chevrolet-malibu` | 쉐보레 더 뉴 말리부 (9세대, 2019~2022년형) | 1960년대 픽업트럭 사진 |
| `chevrolet-camaro` | 쉐보레 카마로 SS (6세대, 2019년형 이후) | 닷지 챌린저로 보이는 사진 |
| `hyundai-maxcruz` | 현대 맥스크루즈 (NC, 2013~2018년) | 싼타페 MX5 사진 |
| `hyundai-tucson-ix` | 현대 투싼 ix (LM, 2009~2015년) | 투싼 NX4 사진 |
| `genesis-eq900` | 제네시스 EQ900 (HI, 2015~2018년) | 이름이 바뀐 뒤의 G90 사진 |
| `hyundai-i30` | 현대 i30 해치백 (PD, 2017~2020년형) | 해치백이 아닌 패스트백 사진 |
| `bmw-3-series-gt` | BMW 3시리즈 그란 투리스모 (F34) | 3시리즈 세단 사진 |
| `bmw-i8` | BMW i8 쿠페 양산형 (I12) | 양산 전 콘셉트카 사진 |
| `audi-a4-b8` | 아우디 A4 세단 (B8) | 왜건형 올로드 사진 |
| `hyundai-kona-n` | 현대 코나 N (OS N, 2021~2023년형) | 문이 열려 있고 안내판에 가려짐 |
| `kia-pride` | 기아 프라이드 해치백 (UB, 2011~2017년) | 차 두 대가 함께 나옴 |
| `benz-slk-slc` | 벤츠 SLC (R172 부분변경) | 차 두 대가 함께 나옴 |
| `bmw-i3` | BMW i3 (I01) | 광고 스티커가 붙어 있음 |
| `kia-carnival-yp` | 기아 올 뉴 카니발 (YP, 2014~2020년) | 지붕에 짐 상자가 달려 있음 |
| `bmw-xm` | BMW XM (G09, 판매 중) | 차가 아니라 엠블럼 사진 |
| `benz-amg-glc43` | 벤츠 AMG GLC 43 (판매 중) | 다른 차와 기둥에 가려짐 |

### 2-2. 2순위: 앱에 없던 국내 단종 차 (22종, 완료)

> 2026-12-26에 차종 정보, 연식, 순정 색상과 함께 앱에 등록했습니다.

| 파일 이름 | 등록한 차 | 국내 판매 기간 | 기간 출처 |
| :--- | :--- | :--- | :--- |
| `renault-sm3` | 르노삼성 SM3 네오 (2세대) | 2009~2019년 | [엔카](https://www.encar.com/mocha/history.do?mnfccd=005&mdlcd=062) · [뉴스1](https://v.daum.net/v/20251207071629821) |
| `renault-sm7` | 르노삼성 SM7 노바 (2세대) | 2011~2019년 | [엔카](https://www.encar.com/mocha/history.do?mdlcd=057&mnfccd=005) |
| `renault-qm3` | 르노삼성 QM3 | 2013~2020년 | [더위키](https://thewiki.kr/w/QM3) |
| `renault-qm5` | 르노삼성 QM5 네오 | 2007~2016년 | [아주경제](https://www.ajunews.com/view/20140122105832530) |
| `chevrolet-cruze` | 쉐보레 올 뉴 크루즈 (2세대) | 2017~2018년 | [데일리안](https://www.dailian.co.kr/news/view/730161/) |
| `kia-stonic` | 기아 스토닉 | 2017~2020년 | [이코노미스트](https://economist.co.kr/article/view/ecn202211290077) |
| `kia-k3-yd` | 기아 K3 (1세대, YD) | 2012~2018년 | [ZDNet](https://zdnet.co.kr/view/?no=20151127092753) |
| `kia-carnival-vq` | 기아 그랜드 카니발 (VQ) | 2005~2014년 | [엔카](https://www.encar.com/mocha/history.do?mnfccd=002&mdlcd=075) |
| `hyundai-santafe-cm` | 현대 싼타페 CM (더 스타일) | 2005~2012년 | [헤이딜러](https://www.heydealer.com/blog/hyundai-santafe-cm) |
| `hyundai-sonata-nf` | 현대 쏘나타 트랜스폼 (NF) | 2004~2009년 | [엔카](https://www.encar.com/mocha/history.do?mnfccd=001&mdlcd=098) |
| `chevrolet-orlando` | 쉐보레 올란도 | 2011~2018년 | [뉴시스](https://mobile.newsis.com/view/NISX20180531_0000323742) · [The Truth About Cars](https://www.thetruthaboutcars.com/2018/02/gm-closes-korean-plant-amid-overseas-troubles-chevrolet-orlando-dies/?print=1) |
| `chevrolet-trax-1st` | 쉐보레 더 뉴 트랙스 (1세대) | 2013~2022년 | [시대](https://www.sidae.com/article/2016101712398081331) · [뉴데일리](https://biz.newdaily.co.kr/site/data/html/2022/11/25/2022112500144.amp.html) |
| `chevrolet-captiva` | 쉐보레 캡티바 | 2011~2018년 | [엔카](https://www.encar.com/mocha/history.do?mdlcd=077&mnfccd=003) · [데일리안](https://www.dailian.co.kr/news/view/730161/) |
| `chevrolet-equinox` | 쉐보레 이쿼녹스 (3세대) | 2018~2025년 | [뉴데일리](https://biz.newdaily.co.kr/site/data/html/2018/06/07/2018060700103.html) · [위드뉴스](https://car.withnews.kr/newcar/gm-cvt-replacement-in-korea-market) |
| `chevrolet-impala` | 쉐보레 임팔라 (10세대) | 2015~2020년 | [ZDNet](https://zdnet.co.kr/view/?no=20150810195939) · [다음 뉴스](https://v.daum.net/v/Q5E1OH2XCd) |
| `hyundai-grandeur-tg` | 현대 그랜저 TG | 2005~2011년 | [이투데이](https://www.etoday.co.kr/news/view/275032) · [카이즈유](https://m.carisyou.com/car/3779/Spec/44510) |
| `hyundai-avante-hd` | 현대 아반떼 HD | 2006~2010년 | [헤이딜러](https://www.heydealer.com/blog/hyundai-avante-hd) |
| `kgm-korando-c` | 쌍용 뉴 스타일 코란도 C | 2011~2019년 | [엔카](https://www.encar.com/mocha/history.do?mdlcd=099&mnfccd=004) · [한국경제](https://www.hankyung.com/amp/201701046981g) |
| `kgm-korando-sports` | 쌍용 더 뉴 코란도 스포츠 | 2012~2017년 | [오토뷰](https://www.autoview.co.kr/ko-kr/articles/43818) · [경기일보](https://kyeonggi.com/article/201607040863345) |
| `kgm-korando-turismo` | 쌍용 코란도 투리스모 | 2013~2019년 | [오토뷰](https://www.autoview.co.kr/ko-kr/articles/47201) · [카이즈유](https://m.carisyou.com/car/5640/Spec/54269) |
| `kgm-rexton-w` | 쌍용 렉스턴 W | 2012~2017년 | [엔카](https://www.encar.com/mocha/history.do?mdlcd=103&mnfccd=004) · [시대](https://www.sidae.com/article/2017042510018054810) |
| `kgm-chairman-w` | 쌍용 뉴 체어맨 W | 2008~2017년 | [엔카](https://www.encar.com/mocha/history.do?mdlcd=022&mnfccd=004) · [뉴스와이어](https://www.newswire.co.kr/newsRead.php?no=556434) |

기간은 검색으로 찾은 기사와 자료를 바탕으로 적었습니다. 다음 내용은 확실하지 않으니, 정확한 자료를 찾으면 고칩니다.

- **SM3**: 단종 시점이 자료마다 다릅니다(2019년 생산 중단, 2020년 단종 보도). 앱에는 2019년형까지 넣었습니다.
- **트랙스**: 끝난 때(2022년)는 확인했지만, 시작한 해(2013년)는 자료로 확인하지 못했습니다.
- **이쿼녹스**: 2025년에 판매 목록에서 빠졌다는 보도만 있고, 제조사의 단종 발표는 찾지 못했습니다.
- **임팔라**: 5년 만에 단종됐다는 보도를 따랐으며, 정확한 날짜는 확인하지 못했습니다.

### 2-3. 다음에 만들 차

지금은 남은 차가 없습니다. 차가 더 필요하면 아래 형식으로 줄을 추가하고 1번 지시문을 보냅니다.

| 파일 이름 | 만들 차 | 국내 판매 기간 |
| :--- | :--- | :--- |
| `제조사-모델` | 제조사 모델 이름 (세대) | 시작~끝 |

## 3. 프롬프트

`{차 이름}`에 2-3 표의 "만들 차"를 넣고, 참고 사진과 함께 보냅니다.

```text
Photorealistic studio photograph of one {차 이름}, exactly matching the attached reference photos:
same generation, grille, headlights, window line, body proportions, wheels and badges.
Korean market version, left-hand drive, no amber side reflectors in the headlights or bumper.

View: front three-quarter view. The front of the car points to the LEFT of the image and the
driver's side is visible. Camera at headlight height, 70 mm lens, about 35 degrees from the front.
Car: medium silver metallic paint, clean, doors and windows closed, no driver, blank white license
plate, no stickers, no roof box, original factory wheels, front wheels straight.
Framing: landscape 16:9, the whole car in frame, filling about 80% of the width, nothing cut off.
Light: soft even studio light, windows dark and neutral, no trees or buildings reflected.
Background: pure white (#FFFFFF) everywhere, no floor line, no text, no watermark, no other objects.
```

은색으로 만드는 이유는 앱에서 순정 색상을 가장 자연스럽게 입힐 수 있는 색이기 때문입니다.

## 4. 파일 규격

| 항목 | 기준 |
| :--- | :--- |
| 위치 | `vehicle-originals/<파일 이름>.png` |
| 크기 | 가로 1600px 이상, 가로형(16:9 권장) |
| 배경 | 순백색 또는 투명 |
| 구도 | 차 한 대, 잘린 곳 없음, 화면 폭의 60~95% |

```bash
node scripts/check-vehicle-images.mjs
```

이 스크립트는 규격만 검사합니다. 실제 차와 모양이 같은지는 사람이 참고 사진과 비교해야 합니다.

360° 회전용 이미지는 요청하지 않습니다. 생성 이미지는 각도마다 휠과 램프 모양이 조금씩 달라져, 이어 붙이면 회전할 때 차가 일그러집니다. 회전이 필요한 차는 앱의 "영상으로 360° 만들기"를 씁니다.

## 5. 오염 분석 점검용 실제 사진

지금까지의 점검은 앱이 만든 오염을 사진에 합성해서 했습니다. 실제로 더러운 차에서도 맞는지 보려면 직접 찍은 자료가 필요하며, 생성 이미지로는 대신할 수 없습니다.

| 파일 | 내용 |
| :--- | :--- |
| `<색>-before.jpg`, `<색>-after.jpg` | 같은 차를 세차 전과 후에 같은 자리, 같은 각도로 찍은 사진. 흰색, 검은색, 은색, 유채색 차 중 가능한 만큼 |
| `<색>-sunset.jpg`, `<색>-indoor.jpg` | 노을이 질 때와 실내 주차장에서 찍은 사진 |
| `<색>-walk.mp4` | 더러운 차를 한 바퀴 돌며 찍은 15초 안팎의 영상 |

`vehicle-originals/dirt-samples/`에 넣어 주세요. 이 저장소는 공개되어 있으므로 번호판과 얼굴을 가리고, 사진에 저장된 위치 정보를 지운 뒤 커밋해야 합니다.

## 6. 그 밖의 조사 출처

- 르노코리아 SM5, SM6과 말리부, K3, 체어맨: <https://v.daum.net/v/20251207071629821>
- 스토닉: <https://car.withnews.kr/newcar/kia-unveils-new-stonic-compact-suv>
- 크루즈, 엑센트, 스타렉스: <https://www.ceoscoredaily.com/page/view/2022102618355952003>
- 트랙스: <https://biz.newdaily.co.kr/site/data/html/2022/10/26/2022102600118.amp.html>
- 코란도 C: <https://wiki.onul.works/w/%EC%8C%8D%EC%9A%A9_%EC%BD%94%EB%9E%80%EB%8F%84_C>
- 코란도 스포츠, 코란도 투리스모: <https://www.autoview.co.kr/ko-kr/articles/63367>

SM6는 2025년 12월에 판매가 끝났다는 보도가 있어 단종 표기를 검토해야 합니다. QM6는 보도가 엇갈려 추가 확인이 필요합니다.
