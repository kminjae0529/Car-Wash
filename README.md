# 🚗 Car Wash Guide (카워시 가이드)

> **내 차 360° VR 가라지(출시 순정 색상 · 3D 회전 연동 오염 시뮬레이션 · 60fps 자동세차 애니메이션), 도장면·재질별 안전한 시판 세차용품 사진 추천, 실시간 희석 비율 계산기, 동일 차종 오너 인기 순위, 위치 기반 주변 세차장 찾기**를 하나로 통합한 Full-Stack Next.js 서버리스 웹 애플리케이션입니다.

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript_Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=flat-square&logo=zod&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white)

---

## 🎬 데모 영상 (Live Demo)

> 홈 360° VR 회전 → 차량 터치(`내 차 상태 수정`) → 출시 순정 외장 색상 변경 → 7개 부위별 오염도 적용 & 3D 회전 동기화 → **`세차 완료` 60fps 물줄기·스노우폼·별빛 광택 애니메이션** → 2단 카테고리 차량 선택기(115종) → 도장면 맞춤 세차용품 사진 추천 & 희석 계산기 → 오너 인기 순위 → 주변 세차장 찾기

![Car Wash Guide Full Demo](docs/media/demo.gif)

- 📹 **고화질 전체 녹화 영상 (1280×800 WebM)**: [`docs/media/demo.webm`](docs/media/demo.webm)

---

## 🖼️ 각 기능별 화면 (Feature Showcase)

### 1. 홈 · 내 차 360° VR 쇼룸 & PC 상단 툴바 위젯
- 메인 진입 시 본인 차량의 360° 어라운드 뷰 쇼룸이 중앙에 표시되며, **노트북/데스크탑**에서는 상단 툴바(`<header>`) 안에 본인 차량 모형 썸네일과 청결도 배지가 상시 표시됩니다.
- 차량을 직접 터치하면 우측에 `내 차 상태 수정` 패널이 열리고, 드래그·하단 `0°~360°` 슬라이더·자동회전으로 자유롭게 돌려볼 수 있습니다.

![홈 360 VR 쇼룸 및 상단 툴바 위젯](docs/media/01-home-360-hero.png)

### 2. 출시 순정 외장 색상 변경 & 7개 부위별 3D 회전 연동 오염도 시뮬레이터
- **12개 제조사 · 115개 차종별로 실제 출시/판매된 순정 외장 컬러만** 팔레트에 제공됩니다.
- **본닛, 휠, 타이어, 도어, 유리, 전면 범퍼·그릴, 루프·트렁크** 7개 부위의 오염도를 개별 설정할 수 있으며, 차량을 360° 회전하면 3D 로컬 좌표 투영으로 오염 패턴과 부위 마커가 차량 각도에 맞춰 함께 회전합니다.

![출시 순정 색상 및 부위별 오염도 시뮬레이션](docs/media/02-color-and-part-dirt.png)

### 3. `세차 완료` 60fps Canvas 물줄기 · 스노우폼 · 광택 애니메이션
- `세차 완료 (깨끗하게)` 버튼 클릭 시 상단에서 78가닥의 고압 물줄기와 출렁이는 물결 파동, 입체 스노우폼 거품 방울, 포물선 물방울 스플래시가 쏟아지며 위에서부터 오염이 씻겨 내려가고 다이아몬드 별빛 광택으로 마무리됩니다.

![세차 완료 60fps 물줄기 스노우폼 애니메이션](docs/media/03-carwash-animation.png)

### 4. 2단 카테고리형 제조사 · 차종 선택기 (12개 제조사 · 115개 차종)
- `전체 / 국산 / 수입` 필터와 차종·브랜드 실시간 검색창, 좌측 제조사 리스트 / 우측 2열 차종 카드(`360°` 지원 배지), 연식/세대 선택을 깔끔한 마스터-디테일 UI로 제공합니다.

![2단 카테고리형 제조사 차종 선택기](docs/media/04-vehicle-category-selector.png)

### 5. 도장면 맞춤 시판 세차용품 사진 추천 (34종) & 실시간 희석 비율 계산기
- 실제 시판 세차용품 34종의 제품 사진 카드와 8개 내·외장 재질(**유광, 무광, PPF, 가죽, 알칸타라, 트림, 휠·타이어, 유리**)별 비추천 안전 경고, 물 용량 입력 시 원액 ml를 자동 계산하는 **실시간 희석 비율 계산기**를 제공합니다.

![시판 세차용품 사진 추천 및 희석 비율 계산기](docs/media/05-products-and-dilution.png)

### 6. 동일 차량 오너 인기 용품 순위 TOP 5
- 115개 차종별 오너 인기 세차용품 TOP 5(총 575건)를 사용 비중(%), 언급 수, 평균 평점, 카테고리별 필터링과 함께 제공하며 클릭 시 해당 제품의 활용법 가이드로 바로 연결됩니다.

![동일 차량 오너 인기 순위](docs/media/06-owner-rankings.png)

### 7. 위치 기반 주변 세차장 찾기 (손세차 · 자동세차 · 셀프)
- GPS 현재 위치 및 전국 주요 지역 프리셋, **손세차 / 자동세차 / 셀프세차** 필터, 거리순/평점순 정렬, 무광·PPF 안전 여부 배지, 네이버지도·카카오맵 바로가기를 지원합니다.

![위치 기반 주변 세차장 찾기](docs/media/07-nearby-carwashes.png)

### 8. 모바일 전용 상시 플로팅 내 차 위젯
- 휴대폰(`md` 미만) 환경에서는 화면 우측 하단에 내 차 미니 위젯이 상시 떠 있으며, 드래그 360° 회전·확대·출시 색상 변경·접기/열기를 지원합니다.

<img src="docs/media/08-mobile-floating-widget.png" alt="모바일 상시 플로팅 위젯" width="360" />

---

## 🏗️ 시스템 아키텍처 (Architecture)

```mermaid
flowchart LR
    User["사용자 (Desktop / Mobile)"] --> UI["Next.js App Router (RSC + Client Workspace)"]
    UI --> API["Serverless Route Handlers (/api/*)"]
    UI --> Canvas["Client Canvas Engines"]

    subgraph Canvas["Client Canvas Engines (60fps)"]
        Recolor["car-paint-recolor.ts\n원색 판별 도장 리컬러"]
        Dirt3D["car-dirt-renderer.ts\n3D 로컬 좌표 오염 투영"]
        WashFX["CarWashEffectCanvas.tsx\n물줄기·거품·스파클 파티클"]
    end

    subgraph API["Stateless Serverless API (Zod Validated)"]
        Catalog["/api/catalog\n115 차종 · 8 재질"]
        Recs["/api/recommendations\n재질 안전 필터링 & 경고"]
        Rank["/api/rankings\n차종별 TOP 5 인기 순위"]
        Wash["/api/car-washes\nGPS/지역별 세차장 평점"]
    end

    API --> Domain["Stateless Domain Services (src/server/*)"]
    Domain --> Data["Structured Research Catalog (src/data/*)"]
```

---

## ⚡ 핵심 기술 구현 포인트

1. **원색 자동 판별 도장면 전용 Canvas 리컬러 ([`car-paint-recolor.ts`](src/lib/car-paint-recolor.ts))**
   - 입력 차량 이미지의 휘도 분포(`medianBodyLum`, `p75BodyLum`)와 채도를 분석해 `white-silver` / `dark-black` / `chromatic` 원색 프로파일을 자동 판별합니다.
   - 전면 그릴 크롬 메쉬, 유리창, 램프, 알로이 휠, 고무 타이어는 보호 마스크로 제외하고 도장면만 클리어코트 톤 매핑하며, 원본과 일치하는 순정 컬러 선택 시 리컬러를 생략해 무손실 선명도를 유지합니다.
2. **차량 회전 연동 3D 로컬 오염 렌더링 ([`car-dirt-renderer.ts`](src/lib/car-dirt-renderer.ts))**
   - 7개 차량 부위의 3D 로컬 좌표 `(u, v, w)`를 현재 턴테이블 각도(`0°~360°`)에 따라 화면 좌표로 투영하고, 후면 가림(back-face occlusion)과 실루엣 알파 클리핑을 적용해 회전 시 오염과 부위 마커가 차체에 밀착해 함께 회전합니다.
3. **60fps Canvas 자동세차 파티클 엔진 ([`CarWashEffectCanvas.tsx`](src/components/features/CarWashEffectCanvas.tsx))**
   - `requestAnimationFrame` 기반으로 다중 물줄기, 출렁이는 사인파 물결 경계, 하이라이트 스노우폼 거품, 중력 가속 포물선 물방울 스플래시, 다이아몬드 별빛 광택을 렌더링하며 `clip-path` 와이프로 직전 오염 캔버스를 위에서 아래로 씻어냅니다.
4. **무상태(Stateless) 서버리스 설계 & Zod 입출력 검증**
   - 모든 Route Handler(`/api/*`)에 Zod 스키마 검증과 표준 에러 응답 포맷을 적용하고, Vitest(76 tests) + Playwright E2E(63 tests) 결정론적 검증 파이프라인을 구축했습니다.

---

## 🚘 지원 제조사 및 360° 어라운드 뷰 현황 (12개 제조사 · 115개 차종)

| 제조사 | 차종 수 | 공식 360° VR | 공식 투명 PNG | 주요 등록 차종 (현행 + 단종 인기 포함) |
| :--- | :---: | :---: | :---: | :--- |
| **현대자동차** | **19종** | **14종** | 5종 | 아이오닉 5/6/9/5 N, 아반떼, 쏘나타, 그랜저, 코나, 투싼, 싼타페, 팰리세이드, 캐스퍼, 베뉴, 스타리아, 넥쏘, 포터2, 벨로스터 N·제네시스 쿠페·i30 (단종) |
| **기아** | **19종** | **15종** | 4종 | 모닝, 레이, K5, K8, K9, 셀토스, 니로, 스포티지, 쏘렌토, 카니발, EV3/4/6/9, 타스만, 스팅어·모하비·K7·K3 (단종) |
| **제네시스** | **7종** | **6종** | 1종 | G70, G80, G90, GV60, GV70, GV80 (전 차종 360° VR) + GV80 쿠페 |
| **쌍용 (KGM)** | **8종** | **7종** | 1종 | 토레스, 토레스 EVX, 액티언, 무쏘, 무쏘 EV, 티볼리, 렉스턴 (360° VR) + 코란도 |
| **르노코리아** | **5종** | **1종** | 4종 | QM6 (360° VR) + 그랑 콜레오스, 아르카나, SM6, SM5 (단종) |
| **쉐보레** | **8종** | 0종 | 8종 | 트랙스, 트레일블레이저, 콜로라도, 트래버스, 타호, 말리부·스파크·카마로 SS (단종) |
| **메르세데스-벤츠** | **11종** | **1종** | 10종 | E클래스 (360° VR) + A/CLA/C/S클래스, GLC/GLE/GLS, G클래스, EQE, CLS (단종) |
| **BMW** | **11종** | 0종 | 11종 | 3/4/5/7시리즈, X1/X3/X5/X6/X7, i5, M3/M4 |
| **아우디** | **9종** | **2종** | 7종 | A4, A7 (360° VR) + A6, A8, Q3, Q4 e-tron, Q5, Q7, Q8 |
| **볼보** | **7종** | 0종 | 7종 | XC40, EX30, XC60, XC90, S60, S90, V60 크로스컨트리 |
| **포르쉐** | **6종** | 0종 | 6종 | 911, 파나메라, 마칸, 718 박스터/카이맨, 카이엔, 타이칸 |
| **테슬라** | **5종** | 0종 | 5종 | 모델 3, 모델 Y, 모델 S, 모델 X, 사이버트럭 |
| **합계** | **115종** | **46종** | **69종** | **115 / 115 전 차종 100% 공식 투명 PNG 완비** |

---

## 🔌 API 엔드포인트 명세

| Method | Endpoint | 설명 |
| :---: | :--- | :--- |
| `GET` | `/api/catalog` | 115개 차종 · 8개 내·외장 재질 카탈로그 조회 |
| `GET` | `/api/recommendations?vehicleId=&materialId=&category=` | 차량·재질별 안전한 세차용품 추천 및 비추천 경고 반환 |
| `GET` | `/api/products/[id]` | 세차용품 상세 정보, 요약/상세 활용법, 희석 비율 규격 반환 |
| `GET` | `/api/rankings?vehicleId=&category=` | 동일 차량 오너 인기 세차용품 TOP 5 조회 |
| `GET` | `/api/car-washes?lat=&lng=&type=&sort=` | 위치 기반 손·자동·셀프 세차장 거리·평점 조회 (카카오 로컬 API 실시간 연동 지원) |
| `GET` | `/api/wash-weather?lat=&lng=` | Open-Meteo 실시간 3일 기상 예보 기반 오늘의 세차 지수(추천/비추) 조회 |
| `GET` | `/api/vin-decode?vin=` | NHTSA vPIC 무료 API 기반 17자리 차대번호(VIN) 자동 인식 및 카탈로그 매칭 |
| `GET` | `/api/health` | 서버리스 헬스체크 |

### 선택적 환경변수 (`.env.local`)
```bash
# 1. 카카오 로컬 API: 설정 시 현재 위치 기준 실제 영업 중인 세차장을 실시간 조회합니다.
#    (미설정 시 OpenStreetMap Overpass 실시간 API + 전국 큐레이션 데이터 자동 폴백)
KAKAO_REST_API_KEY=your_kakao_rest_api_key

# 2. IMAGIN.studio 360° API: 설정 시 로컬 360° VR이 없는 69개 차종(수입·단종차 등)도
#    실시간 18프레임 360° 스튜디오 뷰 + 네이티브 순정 도장색으로 자동 업그레이드됩니다.
NEXT_PUBLIC_IMAGIN_CUSTOMER_KEY=your_imagin_studio_customer_key
```

---

## 🚀 로컬 실행 및 검증 명령어

```bash
# 1. 저장소 클론 및 의존성 설치
git clone https://github.com/minjae0529-blip/Car-Wash.git
cd Car-Wash
npm install

# 2. 개발 서버 실행 (http://localhost:3000)
npm run dev

# 3. 결정론적 하네스 검증 게이트
npm run typecheck     # TypeScript 정적 타입 검증 (tsc --noEmit)
npm run lint          # ESLint 정적 분석 (--max-warnings=0)
npm run test:run      # Vitest 단위/통합 테스트 (76 tests)
npm run build         # Next.js 프로덕션 빌드
npm run test:e2e      # Playwright 브라우저 E2E 테스트
```
