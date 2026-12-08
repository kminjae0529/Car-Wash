# 🚗 카워시 가이드 (Car Wash Guide)

> **“수천만~수억 원의 고가 자산인 차량을, 누구나 도장 손상 없이 체계적으로 관리할 수 있도록.”**  
> 기후 예보 기반 세차 판단부터 차량·재질별 안전 세차용품 추천, 360° 어라운드 뷰 & 무료 Canvas 도장 리컬러링, 사용자 360° 동영상 촬영 품질 진단, 맥북 상단바·휴대폰 잠금화면 뷰 전용 위젯, 실시간 GPS 세차장 레이더까지 통합한 **풀스택 서버리스 차량 관리 웹 애플리케이션**입니다.

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-149ECA?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript_Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Zod](https://img.shields.io/badge/Zod_Validation-3E67B1?style=flat-square&logo=zod&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-115%2F115_PASS-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright_E2E-81%2F81_PASS-2EAD33?style=flat-square&logo=playwright&logoColor=white)

---

## 📌 1. 프로젝트 개요 & 라이브 데모

| 항목 | 내용 |
| :--- | :--- |
| **프로젝트명** | 카워시 가이드 (Car Wash Guide) |
| **개발 형태** | 풀스택 서버리스 웹 애플리케이션 (Next.js App Router + macOS 메뉴바 동반 앱 + PWA) |
| **핵심 데이터** | 12개 제조사 · **246개 차종 (100% 실사 기반 투명 PNG)** · 34종 실제 시판 세차용품 · 8대 내·외장 재질 |
| **품질 검증** | 5-Gate 하네스 통과 (`tsc` 0 에러 · `ESLint` 0 경고 · `Vitest` **115/115** · `Next Build` · `Playwright E2E` **81/81**) |
| **상세 리포트** | [`WORK_REPORT.md`](WORK_REPORT.md) (전수 기능 테스트 결과 및 변경 이력) |

### 🎬 라이브 데모 (현대자동차 공식 360° VR 기준)
> 공식 20프레임 360° 어라운드 뷰가 정상 지원하는 **현대자동차 `아이오닉 5` · `그랜저 GN7`** 기준으로 촬영되었습니다.

![Car Wash Guide 360 VR Live Demo](docs/media/demo.gif)

> 🎥 고화질 원본 영상 보기: [`docs/media/demo.webm`](docs/media/demo.webm)

---

## 💡 2. 하게 된 계기 (Motivation & Purpose)

> **이 프로젝트의 본질적인 목적은 ‘올바른 차량 관리’입니다.**

차량은 처음 구입할 때 적게는 수백만 원에서 수천만 원, 많게는 수억 원에 이르는 대표적인 고가 자산입니다.  
휴대폰이나 고가의 의류만 사더라도 제품 손실을 막기 위해 세탁법·관리법이 꼼꼼히 안내되지만, 막상 신차나 중고차를 구입한 뒤에는 **차량 관리에 대한 체계적인 지식이 부족해 아무 세차용품이나 사용하거나 잘못된 세차 방법으로 도장면이 손상되는 경우**가 대다수입니다.

실제 오너들이 겪는 핵심 불편함은 크게 3가지였습니다.
1. **세차용품 선택과 사용법의 막막함**: 세차용품을 사려고 해도 이 제품이 정확히 **어느 부위에 쓰이는지**, **어떻게 희석·사용해야 하는지**, 그리고 **내 차 재질(유광·무광·PPF·가죽 등)에 써도 안전한지** 알기 어렵습니다.
2. **기후와 세차 타이밍 판단의 번거로움**: 세차를 마쳤는데 다음 날 바로 비가 오거나, 기상 예보를 따로 확인해야 하는 번거로움이 있습니다.
3. **세차 이력 및 제품 코팅 주기 망각**: 마지막으로 언제 세차했는지, 왁스·실런트 같은 **제품의 코팅 주기가 언제 돌아오는지** 기억이 나지 않아 꾸준한 차량 관리가 끊기기 쉽습니다.

이를 해결하기 위해 **기후 예보 → 내 차 상태 시각화 → 안전한 용품 추천·희석 계산 → 세차 일지 & 코팅 주기 관리 → 주변 세차장 탐색**을 하나의 흐름으로 연결했습니다.

| 현실의 차량 관리 문제 | 구현된 해결 기능 |
| :--- | :--- |
| 내 차 도장·재질에 안전한 용품인지 모름 | **차량·재질별 맞춤 세차용품 추천 & 금지 성분 경고** (무광·PPF·가죽 등 8대 재질 안전 필터링) |
| 제품별 사용 부위·희석 비율·순서를 모름 | **단계별 세차 활용법 & 실시간 희석비 계산기** (프리워시 → 본세차 → 드라잉 3단계 체크리스트) |
| 세차 직후 비가 오거나 타이밍을 놓침 | **기후 예보 기반 ‘오늘 세차 지수’** (Open-Meteo 3일 예보 연동) |
| 마지막 세차일과 제품 코팅 주기를 잊어버림 | **내 차고 저장 & 세차 일지** (사용 제품·날짜 자동 기록 + 14일 코팅/재세차 추천 D-Day + 완료 확인 알림창) |
| 현재 내 차 오염 상태를 직관적으로 파악하기 어려움 | **360° 차량 뷰어 · 7부위 오염도 시뮬레이션 · 뷰 전용 실시간 위젯** (맥북 상단바·휴대폰 잠금화면 상시 확인) |
| 지금 내 주변에서 안전하게 세차할 곳을 찾기 어려움 | **실시간 GPS 세차장 레이더 맵** (손세차·셀프·자동세차 필터 및 무광/PPF 안전 여부 표시) |

---

## 🧩 3. 하면서 어려움을 겪은 점 & 해결 방법 (Challenges & Solutions)

### 난제 ① 공식 스튜디오 수준의 360° 차량 이미지 확보 한계
- **어려웠던 점**:
  - 현대자동차·기아·제네시스 등 공식 홈페이지와 **네이버 자동차(360° 회전 기능 제공 모델 기준)**에서 정적 투명 PNG 프레임을 제공하는 신차(46종)는 360° 회전을 문제없이 구현할 수 있었습니다.
  - 그러나 **국내 일부 제한 차종, 단종/구세대 모델, 그리고 수입차(BMW·벤츠·아우디 등)**는 공식 홈페이지가 3D 클라우드 스트리밍(WebGL/Pixel Streaming)이나 보안 토큰·봇 차단으로 막혀 있어, 일반 차주가 야외에서 찍은 사진이 아닌 공식 스튜디오 수준의 360° 이미지를 무료·합법적으로 가져오기 어려웠습니다.
  - 단면 이미지밖에 없는 차종은 사용자가 360° 회전이나 색상 변경 시 불편함과 이질감을 느낄 수 있었습니다.
- **해결 방법**:
  1. **사용자 직접 촬영 360° 동영상 가이드 & 실시간 품질 분석기 구현** (`src/lib/video-360-analyzer.ts`, `Video360CaptureModal.tsx`): 촬영 전 **4대 필수 규칙(밝기·채도·속도·4구간 완주)**을 먼저 안내하고, 사용자가 촬영·업로드한 영상에서 12프레임을 로컬 분석해 **밝기 · 채도 · 촬영 속도 · 더 찍어야 하는 구간(전면/우측/후면/좌측)**을 정확히 진단해 주며 추출된 4방면 프레임을 내 차 뷰어에 바로 적용할 수 있도록 해결했습니다.
  2. **131종 무료·합법 실사 컷아웃 자동화**: 단종·수입차 131종은 Wikimedia Commons(CC BY / CC BY-SA / CC0) 실제 차량 사진에 **macOS Apple Vision(Neural Engine)** 로컬 배경 제거를 적용해 404나 합성 실루엣 없이 전 차종(246종)을 100% 실사로 통일했습니다.

### 난제 ② 무료 클라이언트 Canvas 도장 리컬러링의 색상 깨짐 & 경계 번짐
- **어려웠던 점**:
  - 유료 차량 이미지 API(`IMAGIN.studio` 등)를 쓰지 않고 100% 무료 클라이언트 Canvas로 순정 색상을 입히려다 보니, 초기에는 **하늘 반사가 있는 무채색 차량을 유채색으로 오판**하거나, **360° 회전 중 프레임마다 색감이 튀는 현상**, 그리고 **유리·그릴·헤드라이트·휠 림으로 도장색이 번지는 문제**가 발생했습니다.
- **해결 방법**:
  - `src/lib/car-paint-recolor.ts`를 **3-Pass 픽셀 분류 & 보호 파이프라인**으로 고도화했습니다.
  - 캐빈 유리 영역을 제외한 바디 샘플링과 **360° 프레임 간 단일 기준 프로파일 공유(`primeCanonicalBaseProfile`)**를 적용해 회전 중 색감 튐을 제거하고, 연속 톤매핑·메탈릭 플롭(`accentHex`)·무광 전용 톤매핑(`isMatte`)으로 전 차종 × 1,425개 OEM 색상 조합을 안정화했습니다.

### 난제 ③ 웹 위젯의 OS 통합 · 실시간 오염 이미지 동기화 · 모바일 레이아웃 깨짐
- **어려웠던 점**:
  - 웹 헤더에 있던 차량 위젯을 **맥북 상단 날짜·시간 옆 메뉴바**와 **휴대폰 잠금화면**으로 분리하고, 메인 화면에서 바꾼 **도장 색상·오염도 이미지가 위젯에도 1:1로 반영**되어야 했습니다.
  - 또한 macOS 동반 앱의 로컬 HTTP 응답 조기 종료(`defer` 소켓 해제)로 브라우저 동기화가 실패하거나, 독립 위젯 창(`/widget`)이 `localStorage` 변경을 감지하지 못하는 문제, 그리고 모바일(375px)에서 상단 헤더의 `backdrop-blur` 때문에 차량 선택 팝오버가 잘려 수정이 안 되는 문제가 발생했습니다.
- **해결 방법**:
  - 위젯을 **100% 뷰 전용(View-Only)**으로 재설계하고, 메인 화면의 도장+오염도 캔버스를 `128×72` 투명 PNG로 실시간 합성해 전송했습니다.
  - 네이티브 Swift `NSStatusBar` 앱(`CarWashMenuBar`)의 응답 완료 콜백 내부에서 소켓을 닫고 `Access-Control-Allow-Private-Network: true` 헤더를 추가했으며, `car-garage-storage.ts`에 `window.addEventListener('storage')`를 붙여 창 간 실시간 동기화를 완성했습니다.
  - 상단 차량 선택기는 `createPortal(..., document.body)` 기반 **모바일 바텀시트(`max-h-[86dvh]`)**로 분리해 375px 모바일에서도 완벽히 동작하도록 해결했습니다.

### 난제 ④ 내 위치 기반 실시간 세차장 탐색 및 무료 API 제약
- **어려웠던 점**:
  - 정적 지역 데이터만으로는 사용자의 실제 주변 세차장을 보여줄 수 없었고, 기존 코드에서 유형 필터(`손세차/셀프세차`)나 정렬을 바꿀 때 `liveOsm: '0'`으로 초기화되어 실시간 검색 결과가 사라지는 버그와 단일 Overpass 타임아웃 문제가 있었습니다.
- **해결 방법**:
  - `주변 세차장` 탭 진입 시 고정밀 GPS 자동 탐색 + **`이동 중 실시간 추적`**(`watchPosition`)을 적용하고, 필터 변경 시 실시간 상태를 유지하도록 수정했습니다.
  - 서버 라우트(`/api/car-washes`)에서 **다중 Overpass 미러** + **Nominatim 한국어 동네 주소 역지오코딩**을 병렬 실행해 100% 무료로 실제 주변 세차장과 **인터랙티브 GPS 레이더 핀 맵**을 구현했습니다.

---

## ✨ 4. 주요 기능 상세 & 화면 미리보기

1. **메인 상단 헤더 통합 차량 선택 (12사 · 246종 · VIN 자동 인식)** — 어느 탭에서든 상단 헤더(모바일 바텀시트)에서 즉시 차종 변경, NHTSA vPIC 무료 VIN 조회 지원
2. **360° 어라운드 뷰 · 무료 Canvas 리컬러 · 7부위 오염도 & 60fps 자동 세차 애니메이션**
3. **사용자 360° 동영상 촬영 안내 규칙 & 실시간 품질 진단** — 사전 4대 규칙 확인 후 밝기·채도·촬영 속도·더 찍어야 하는 구간 자동 분석
4. **기후 예보 기반 ‘오늘 세차 지수’ & 초보자 3단계 체크리스트 + 내 차고 & 세차 일지** — Open-Meteo 3일 예보, 14일 코팅 주기 D-Day, 세차 일지 작성 완료 시 확인 알림창 & 해당 내역 자동 스크롤
5. **뷰 전용 멀티 플랫폼 위젯 + 차량 애칭(변경/초기화) + 호버/터치 반응형 이모티콘 & 꽃 이펙트** — 위젯에 마우스를 올리면 청결 시 웃는 표정(`🥰`)과 꽃·반짝이(`🌸🌼✨🌷`), 오염 시 땀(`😅💧`)·울상(`😭🫧`) 반응
6. **실시간 GPS 세차장 레이더 맵 & 재질별 맞춤 세차용품·희석비 계산기**

| 홈 · 아이오닉 5 360° VR & 위젯 바 | 메인 헤더 차량 선택 (246종 · VIN) |
| :---: | :---: |
| ![홈 360 히어로](docs/media/01-home-360-hero.png) | ![메인 헤더 차량 선택기](docs/media/02-header-vehicle-selector.png) |

| 그랜저 GN7 360° VR & OEM 리컬러 | 7부위 오염도 & 자동 세차 애니메이션 |
| :---: | :---: |
| ![그랜저 GN7 360 VR 리컬러](docs/media/03-hyundai-360-recolor.png) | ![오염도 및 자동 세차 애니메이션](docs/media/04-dirt-and-wash-animation.png) |

| 360° 동영상 촬영 규칙 & 품질 진단 | 맥북 상단바 & 휴대폰 잠금화면 뷰 위젯 |
| :---: | :---: |
| ![360 동영상 품질 분석기](docs/media/05-video-360-quality-guide.png) | ![뷰 전용 위젯 및 잠금화면 미리보기](docs/media/06-view-only-widgets.png) |

| 재질별 추천 세차용품 & 희석 계산기 | 내 위치 기반 실시간 GPS 세차장 레이더 |
| :---: | :---: |
| ![세차용품 및 희석 계산기](docs/media/07-products-and-dilution.png) | ![실시간 GPS 세차장 레이더](docs/media/08-realtime-gps-carwashes.png) |

---

## 🗺 5. 추후 개발 예정 (Future Roadmap)

- **🔔 지역 날씨 기반 운전 유의점 사전 알림 (Push / 잠금화면 알람)**
  - 현재의 기후 예보 세차 지수를 확장하여, 사용자 지역의 실시간 기상 예보(**폭우 · 결빙/블랙아이스 · 짙은 안개 · 강풍 · 황사/초미세먼지 · 폭설**)를 분석해 출근·운행 전 **운전 유의점과 차량 관리 팁을 미리 알람으로 띄워주는 기능**을 개발할 예정입니다.
  - 예: *“오전 7시 기온 -3°C · 교량 블랙아이스 주의 — 감속 운행 및 타이어 공기압 점검 권장”*, *“오후 황사 유입 예보 — 외기 순환 차단 및 주행 후 프리워시 권장”*.
- **☁️ 서버리스 DB 기반 멀티 디바이스 동기화**: 로그인 기반 내 차고·세차 일지·코팅 주기 클라우드 동기화.
- **🎥 사용자 360° 동영상 → 자동 전경 분리 18프레임 VR 생성**: 업로드한 영상에서 차량만 자동 누끼 처리해 공식 360° VR과 동일한 18프레임 턴테이블로 변환.

---

## 🛠 6. 기술 스택 & 로컬 실행 방법

- **Frontend / Full-Stack**: Next.js 16 (App Router, Turbopack), React 19, TypeScript (`strict: true`), Tailwind CSS v4, Zod
- **Graphics & Companion**: HTML5 Canvas 2D, macOS Swift (`NSStatusBar` + `NSTrackingArea`), PWA Service Worker (`public/sw.js`)
- **Open APIs**: Open-Meteo (날씨), NHTSA vPIC (VIN 조회), OpenStreetMap Overpass & Nominatim (실시간 세차장·역지오코딩), (선택) Kakao Local
- **Verification**: Vitest (**14 suites · 115/115 PASS**), Playwright E2E (**9 specs · 81/81 PASS**)

```bash
# 의존성 설치 및 로컬 실행
npm install
npm run dev         # http://localhost:3000

# 5-Gate 하네스 전체 검증
npm run typecheck   # tsc --noEmit (0 errors)
npm run lint        # eslint src tests --max-warnings=0 (0 warnings)
npm run test:run    # vitest run (115/115 PASS)
npm run build       # next build
npm run test:e2e    # playwright test (81/81 PASS)
```
