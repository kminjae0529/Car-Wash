# 🚗 카워시 가이드 (Car Wash Guide)

> **12개 제조사 · 246개 전 차종(100% 실사 기반 투명 PNG)** · **360° 어라운드 뷰 & 무료 클라이언트 Canvas 순정 도장 리컬러링** · **부위별 오염도 시뮬레이션 & 60fps 자동 세차 애니메이션** · **맥북 상단 메뉴바 / 독립 화면 / 휴대폰 잠금화면 뷰 전용 실시간 위젯** · **실시간 GPS 세차장 레이더 맵**을 제공하는 풀스택 서버리스 웹 애플리케이션입니다.

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-149ECA?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript_Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Zod](https://img.shields.io/badge/Zod_Validation-3E67B1?style=flat-square&logo=zod&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-112%2F112_PASS-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright_E2E-81%2F81_PASS-2EAD33?style=flat-square&logo=playwright&logoColor=white)

---

## 🎬 라이브 데모 (Demo Walkthrough)

![Car Wash Guide Live Demo](docs/media/demo.gif)

> 🎥 고화질 원본 영상 보기: [`docs/media/demo.webm`](docs/media/demo.webm)  
> 📋 전수 기능 테스트 및 변경 사항 리포트: [`WORK_REPORT.md`](WORK_REPORT.md)

---

## ✨ 핵심 기능 요약

### 1. 12개 제조사 · 246개 차종 100% 실사 카탈로그 & 메인 헤더 통합 선택기
- **전 차종 100% 실사 기반 투명 PNG**: 공식 360° VR(**46종**) + 공식 단일 실사 PNG(**69종**) + **Wikimedia Commons(CC 무료 라이선스) 실제 차량 사진 & macOS Apple Vision(Neural Engine) 로컬 배경 제거 컷아웃(131종)** = 총 **246종** (유료 API 0건 · 404 0건).
- **핵심 6개 제조사 전수 커버리지(207종)**: 현행 신차, 단종/구세대(`그랜저 HG/IG`, `쏘나타 YF/LF`, `BMW F10/E90`, `벤츠 W212/W204` 등), 고성능(`N`/`GT`/`M`/`AMG`/`RS`), 상용(`포터2 EV`, `봉고3`, `PV5`, `스타리아 카고`, `쏠라티`)까지 모두 수록.
- **메인 상단 헤더 통합 차량 선택 (`HeaderVehicleSelector`)**: 어느 메뉴에 있든 상단 고정 헤더에서 즉시 `전체/국산/수입` 필터 · 키워드 검색 · 연식 선택 · **NHTSA vPIC 무료 VIN(차대번호) 자동 인식**으로 차량을 변경할 수 있습니다.

| 제조사 | 등록 차종 | 공식 360° VR | 공식 단일 실사 | Wikimedia CC 실사 컷아웃 |
| :--- | :---: | :---: | :---: | :---: |
| **현대자동차** | 43 | 14 | 5 | 24 |
| **기아** | 42 | 15 | 4 | 23 |
| **제네시스** | 15 | 6 | 1 | 8 |
| **BMW** | 40 | 0 | 11 | 29 |
| **메르세데스-벤츠** | 39 | 1 | 10 | 28 |
| **아우디** | 28 | 2 | 7 | 19 |
| **기타 6사** (`KGM` 8, `쉐보레` 8, `볼보` 7, `포르쉐` 6, `르노` 5, `테슬라` 5) | 39 | 8 | 31 | 0 |
| **합계** | **246종** | **46종** | **69종** | **131종** |

### 2. 100% 무료 클라이언트 Canvas 순정 도장 리컬러링 & 360° 뷰어
- 차종별 실제 출시 **OEM 순정 색상(`VEHICLE_OEM_COLORS`)**만 노출하며, 3-Pass Canvas 엔진(`src/lib/car-paint-recolor.ts`)으로 유리·헤드라이트·크롬·그릴·타이어·클래딩을 정밀 보호하면서 바디 패널만 자연스럽게 리컬러합니다.
- 캐빈 제외 바디 샘플링 및 360° 프레임 간 단일 기준 프로파일 공유로 회전 중 색감 튐·하늘 반사 오판을 제거했습니다.
- **7부위 개별 오염도 시뮬레이션**(본닛·휠·타이어·도어·유리·범퍼·루프) + 60fps Canvas **자동 세차 워터폴·스노우폼·스파클 애니메이션**을 제공합니다.

### 3. 뷰 전용(View-Only) 멀티 플랫폼 실시간 위젯 (메인 화면 색상·오염도 1:1 동기화)
- **위젯은 오로지 뷰(View) 전용**: 모든 차량 상태 수정은 메인 웹/앱 화면에서 진행하고, 위젯은 메인 화면의 **실제 적용된 순정 색상 + 현재 오염도 오버레이**를 그대로 실시간 합성(`128×72` 투명 PNG)해 보여줍니다.
- **맥북 상단 메뉴바 위젯 (날짜·시간 옆)**: 네이티브 Swift(`NSStatusBar`) 동반 앱으로 맥북 우측 상단 메뉴바에 미니 차량 이미지 + `차종 🟢청결 100% / 🔴오염도 %`가 실시간 반영되며, 클릭 시 메인 웹/앱이 바로 열립니다.
- **독립 화면 위젯 (`/widget`)**: Document Picture-in-Picture / 팝업으로 분리 가능하며 창 간 `localStorage` 이벤트로 실시간 동기화됩니다.
- **휴대폰 잠금화면 실시간 위젯**: PWA(`manifest.webmanifest` + `public/sw.js`) 기반 잠금화면 실시간 상태 알림 및 iOS 잠금화면 고정 위젯(`Scriptable`) 원클릭 복사·미리보기를 지원합니다.

### 4. 재질별 맞춤 세차용품 · 희석 계산기 · 날씨 세차 지수 · 실시간 GPS 세차장 레이더
- **카테고리별 깔끔한 탭 구성**: `세차용품 · 활용법` 탭은 불필요한 차량 선택기를 걷어내고 **8대 내·외장 재질 선택 + 도장 톤 맞춤 실사 제품 추천 + 실시간 희석비 계산기**에 집중했습니다.
- **오늘 날씨 기반 세차 지수 & 초보자 3단계 체크리스트**: Open-Meteo 무료 API 기반 3일 예보로 오늘 세차 추천/비추를 안내하고, 1단계 프리워시 → 2단계 본세차 → 3단계 드라잉 체크리스트를 제공합니다.
- **내 차고 & 세차 일지**: 브라우저 자동 저장 + 세차 완료 시 자동 기록 + 다음 세차 D-Day 계산.
- **내 위치 기반 실시간 GPS 세차장 레이더**: 고정밀 GPS 자동 탐색, 이동 중 실시간 추적(`watchPosition`), Nominatim 한국어 동네 주소 역지오코딩, Overpass/카카오 로컬 실시간 검색, 인터랙티브 레이더 핀 맵 및 네이버·카카오 길찾기를 제공합니다.

---

## 📸 기능별 화면 미리보기

### 1) 홈 · 내 차 360° 히어로 + 메인 헤더 차량 선택기 + 뷰 전용 위젯 바
![홈 360 히어로](docs/media/01-home-360-hero.png)

### 2) 메인 상단 헤더 차량 선택 팝오버 (12개 제조사 · 246종 · VIN 자동 인식)
![메인 헤더 차량 선택기](docs/media/02-header-vehicle-selector.png)

### 3) Wikimedia CC 실사 컷아웃 (`BMW M5`) & 실시간 OEM 도장 리컬러링
![Wikimedia 실사 컷아웃 및 리컬러](docs/media/03-wikimedia-cutout-recolor.png)

### 4) 오염도 시뮬레이션 & 60fps 자동 세차 워터폴·스노우폼 애니메이션
![오염도 및 자동 세차 애니메이션](docs/media/04-dirt-and-wash-animation.png)

### 5) 맥북 상단바 & 휴대폰 잠금화면 뷰 전용 위젯 (오염도·색상 1:1 실시간 반영)
![뷰 전용 위젯 및 잠금화면 미리보기](docs/media/05-view-only-widgets.png)

### 6) 세차용품 · 활용법 탭 (재질별 안전 필터 · 도장 톤 맞춤 추천 · 희석 계산기)
![세차용품 및 희석 계산기](docs/media/06-products-and-dilution.png)

### 7) 동일 차종 오너 인기 순위 TOP 5
![오너 인기 순위](docs/media/07-owner-rankings.png)

### 8) 내 위치 기반 실시간 GPS 세차장 레이더 맵 & 길찾기
![실시간 GPS 세차장 레이더](docs/media/08-realtime-gps-carwashes.png)

---

## 🛠 기술 스택 및 아키텍처

| 계층 | 기술 선택 | 설명 |
| :--- | :--- | :--- |
| **Framework** | Next.js 16 (App Router, Turbopack) · React 19 | 서버 컴포넌트(RSC) 우선, 인터랙션 말단 `'use client'` 분리 |
| **Language & Validation** | TypeScript (`strict: true`) · Zod | 모든 API 입출력 및 환경변수(`src/lib/env.ts`) Zod 스키마 검증 |
| **Graphics & UI** | HTML5 Canvas 2D · Tailwind CSS v4 · Lucide Icons | 100% 무료 클라이언트 도장 리컬러·오염도·세차 애니메이션·GPS 레이더 |
| **External Open APIs** | Open-Meteo · NHTSA vPIC · OSM Overpass & Nominatim · (선택) Kakao Local | 100% 무료 오픈 API 기본 동작, 타임아웃(`AbortSignal.timeout`) 및 폴백 완비 |
| **Desktop / Mobile Widget** | Swift `NSStatusBar` (macOS) · PWA Service Worker · `/widget` | 맥북 메뉴바(날짜·시간 옆) + 독립 PIP/팝업 + 휴대폰 잠금화면 위젯 |
| **Testing (5-Gate Harness)** | Vitest (`112/112`) · Playwright (`81/81`) · ESLint · `tsc` | 결정론적 5단계 검증 게이트 전면 통과 |

### 디렉토리 구조
```text
car_wash_guide/
├── docs/media/                   # README 데모 영상(demo.gif, demo.webm) 및 기능별 스크린샷 8종
├── public/
│   ├── cars/                     # 246개 차종 100% 실사 투명 PNG (360° VR + 단일 실사 + Wikimedia CC 컷아웃)
│   ├── products/                 # 실제 시판 세차용품 34종 제품 사진
│   └── sw.js                     # PWA 모바일 잠금화면 실시간 알림 위젯 Service Worker
├── src/
│   ├── app/
│   │   ├── api/                  # 서버리스 Route Handlers (catalog, recommendations, rankings, car-washes, wash-weather, vin-decode, health)
│   │   ├── products/[id]/        # 제품 상세 활용법 페이지
│   │   ├── widget/               # 독립 뷰 전용 미니 차량 위젯 (/widget)
│   │   └── manifest.ts           # PWA 매니페스트
│   ├── components/features/      # HeaderVehicleSelector, ScreenWidgetLauncher, CarSilhouette360, MyCarGarageWidget, NearbyCarWashFinder 등
│   ├── data/                     # 246종 차량(vehicles*.ts), OEM 색상, 연식, 360°/실사 매핑, 제품, 랭킹
│   ├── lib/                      # car-paint-recolor.ts, car-dirt-renderer.ts, car-garage-storage.ts, wash-log-storage.ts, env.ts
│   ├── server/                   # car-wash-service.ts, weather-service.ts, vin-service.ts, recommendation-service.ts
│   └── types/wash.ts             # 공유 TypeScript 인터페이스 & Zod 스키마
├── tests/
│   ├── unit/                     # Vitest 단위·데이터 무결성 테스트 (13 suites / 112 tests)
│   └── e2e/                      # Playwright 브라우저 E2E 테스트 (9 specs / 81 tests)
└── WORK_REPORT.md                # 전수 기능 테스트 결과 및 변경 사항 상세 리포트
```

---

## 🚀 로컬 실행 및 검증 방법

```bash
# 1. 의존성 설치
npm install

# 2. 개발 서버 실행 (http://localhost:3000)
npm run dev

# 3. 프로덕션 빌드 및 실행
npm run build
npm run start -- -p 3000
```

### 5-Gate 하네스 검증 명령어
```bash
npm run typecheck   # Gate 1: TypeScript strict 정적 타입 검증 (0 errors)
npm run lint        # Gate 2: ESLint 정적 분석 (0 errors, 0 warnings)
npm run test:run    # Gate 3: Vitest 단위/무결성 테스트 (13 files · 112/112 PASS)
npm run build       # Gate 4: Next.js 16 프로덕션 번들 빌드
npm run test:e2e    # Gate 5: Playwright E2E 브라우저 테스트 (9 specs · 81/81 PASS)
```

### 선택 환경변수 (`.env.local`, 미설정 시 100% 무료 API로 자동 동작)
```bash
# 설정 시 주변 세차장 검색에 카카오 로컬 실시간 API 우선 연동 (미설정 시 OSM Overpass + 큐레이션 자동 폴백)
KAKAO_REST_API_KEY=your_kakao_rest_api_key
```

---

## 📄 라이선스 및 에셋 출처
- **차량 실사 컷아웃 (131종)**: Wikimedia Commons 무료 라이선스(CC BY / CC BY-SA / CC0) 실제 차량 사진에 로컬 배경 제거 적용.
- **오픈 API**: Open-Meteo(날씨), NHTSA vPIC(VIN 조회), OpenStreetMap Overpass & Nominatim(실시간 세차장·역지오코딩).
