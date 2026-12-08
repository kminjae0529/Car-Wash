# 🚗 카워시 가이드 (Car Wash Guide)

> **수천만~수억 원의 고가 자산인 차량을, 누구나 도장 손상 없이 체계적으로 관리할 수 있도록.**  
> 기후 예보 기반 세차 판단 · 재질별 안전 세차용품 추천 · 360° 어라운드 뷰 & 무료 Canvas 도장 리컬러링 · 360° 동영상 품질 진단 · 맥북 상단바/휴대폰 잠금화면 뷰 위젯 · 실시간 GPS 세차장 레이더를 통합한 풀스택 서버리스 웹 애플리케이션입니다.

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-149ECA?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript_Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Zod](https://img.shields.io/badge/Zod_Validation-3E67B1?style=flat-square&logo=zod&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-120%2F120_PASS-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright_E2E-86%2F86_PASS-2EAD33?style=flat-square&logo=playwright&logoColor=white)

---

## 📌 1. 프로젝트 개요 & 라이브 데모

| 항목 | 요약 |
| :--- | :--- |
| **프로젝트명** | 카워시 가이드 (Car Wash Guide) |
| **플랫폼** | Next.js 16 풀스택 웹 · macOS 상단바 동반 앱 · 모바일 PWA |
| **등록 데이터** | 12개 제조사 · 246개 차종 (100% 실사 PNG) · 세차용품 34종 · 8대 재질 |
| **검증 결과** | `tsc` 0 에러 · `ESLint` 0 경고 · `Vitest` 120/120 · `E2E` 86/86 |
| **테스트 리포트** | [`WORK_REPORT.md`](WORK_REPORT.md) |

### 🎬 라이브 데모 (현대자동차 공식 360° VR 기준)

> 공식 20프레임 360° 어라운드 뷰를 지원하는 **현대자동차 `아이오닉 5` · `그랜저 GN7`** 기준으로 촬영되었습니다.

![Car Wash Guide 360 VR Live Demo](docs/media/demo.gif)

- 🎥 고화질 원본 영상: [`docs/media/demo.webm`](docs/media/demo.webm)

---

## 💡 2. 하게 된 계기 (Motivation & Purpose)

> **본질적인 목적은 ‘올바른 차량 관리’입니다.**

차량은 처음 구입할 때 적게는 수백만 원에서 수천만 원, 많게는 수억 원에 이르는 대표적인 고가 자산입니다.  
휴대폰이나 고가의 의류만 사더라도 제품 손실을 막기 위해 세탁법·관리법이 상세히 안내되지만, 막상 신차나 중고차를 구입한 뒤에는 **차량 관리 지식이 부족해 아무 세차용품이나 사용하거나 잘못된 세차 방법으로 도장면이 손상되는 경우**가 대다수입니다.

실제 오너들이 겪는 핵심 불편함은 크게 3가지였습니다.
1. **용품 선택의 어려움**: 세차용품이 **어느 부위에 쓰이는지**, **어떻게 희석·사용하는지**, **내 차 재질(유광·무광·PPF·가죽 등)에 안전한지** 알기 어렵습니다.
2. **기후·타이밍 판단의 번거로움**: 세차를 마쳤는데 다음 날 바로 비가 오거나, 매번 기상 예보를 따로 찾아봐야 합니다.
3. **세차 이력 & 코팅 주기 망각**: 마지막 세차일과 **제품의 코팅 주기**를 기억하기 어려워 꾸준한 차량 관리가 끊기기 쉽습니다.

| 영역 | 현실의 불편함 | 구현된 해결 기능 |
| :--- | :--- | :--- |
| **용품 안전** | 내 차 재질에 안전한 제품인지 모름 | 8대 재질별 맞춤 추천 & 금지 성분 경고 |
| **사용 방법** | 사용 부위·희석 비율·순서를 모름 | 단계별 활용법 · 희석비 계산기 · 3단계 체크리스트 |
| **기후 판단** | 세차 직후 비가 오거나 타이밍을 놓침 | Open-Meteo 3일 예보 기반 ‘오늘 세차 지수’ |
| **코팅 주기** | 마지막 세차일·제품별 코팅 주기를 잊어버림 | 제품별 코팅 지속일수 추적 · 종료일 기준 D-14 자동 계산 |
| **상태 확인** | 내 차 오염 상태를 직관적으로 보기 어려움 | 360° 뷰어 · 7부위 오염도 · 뷰 전용 실시간 위젯 |
| **세차장** | 타지·초행 세차 시 괜찮은 세차장을 알기 어려움 | 실시간 GPS 세차장 레이더 · 무광/PPF 안전 표시 |

---

## 🧩 3. 하면서 어려움을 겪은 점 & 해결 방법 (Challenges & Solutions)

### ① 공식 스튜디오 수준의 360° 차량 이미지 확보 한계
- **어려웠던 점**:
  - 현대·기아·제네시스 등 공식 홈페이지와 **네이버 자동차(360° 회전 제공 모델 기준)**의 신차(46종)는 360° 회전을 문제없이 구현할 수 있었지만, **국내 일부 제한 차종·단종 모델·수입차(BMW·벤츠·아우디 등)**는 3D 클라우드 스트리밍·보안 토큰·봇 차단으로 공식 스튜디오 360° 이미지를 무료·합법적으로 확보하기 어려웠습니다.
  - 단면 이미지밖에 없는 차종은 사용자가 360° 회전이나 도장 색상 변경 시 불편함과 이질감을 느낄 수 있었습니다.
- **해결 방법**:
  - **사용자 360° 동영상 촬영 규칙 & 품질 분석기 구현** (`src/lib/video-360-analyzer.ts`, `Video360CaptureModal.tsx`): 촬영 전 **4대 규칙(밝기·채도·속도·4구간 완주)**을 먼저 안내한 뒤, 업로드한 영상에서 12프레임을 로컬 분석해 **밝기 · 채도 · 촬영 속도 · 더 찍어야 하는 구간(전면/우측/후면/좌측)**을 진단하고 4방면 프레임을 바로 적용할 수 있게 했습니다.
  - **131종 실사 컷아웃 자동화**: 단종·수입차 131종은 Wikimedia Commons(CC 무료 라이선스) 실제 차량 사진에 **macOS Apple Vision(Neural Engine)** 로컬 배경 제거를 적용해 전 차종(246종)을 100% 실사로 통일했습니다.

### ② 무료 클라이언트 Canvas 도장 리컬러링의 색상 깨짐 & 경계 번짐
- **어려웠던 점**:
  - 유료 이미지 API 없이 클라이언트 Canvas로 순정 색상을 입힐 때, 하늘 반사가 있는 무채색 차량을 유채색으로 오판하거나 360° 회전 중 색감이 튀고 유리·그릴·휠로 색이 번지는 현상이 있었습니다.
- **해결 방법**:
  - `src/lib/car-paint-recolor.ts`를 **3-Pass 픽셀 분류 & 보호 파이프라인**으로 개선했습니다.
  - 캐빈 제외 바디 샘플링, 360° 프레임 간 단일 기준 프로파일 공유(`primeCanonicalBaseProfile`), 연속 톤매핑·메탈릭 플롭·무광 전용 톤매핑을 적용해 전 차종 × 1,425개 OEM 색상 조합을 안정화했습니다.

### ③ 웹 위젯의 OS 통합 · 실시간 오염 이미지 동기화 · 모바일 화면비율 깨짐
- **어려웠던 점**:
  - 웹 헤더의 위젯을 **맥북 상단 날짜·시간 옆 메뉴바**와 **휴대폰 잠금화면**으로 분리하면서 메인 화면의 **색상+오염도 이미지**를 1:1로 동기화해야 했습니다.
  - macOS 동반 앱의 HTTP 소켓 조기 종료(`defer`), 독립 위젯 창(`/widget`)의 `localStorage` 미감지, 모바일(375px)에서 헤더 `backdrop-blur`로 인한 차량 선택 팝오버 클리핑 문제가 발생했습니다.
- **해결 방법**:
  - 위젯을 **100% 뷰 전용(View-Only)**으로 재설계하고, 메인 캔버스의 도장+오염도 합성 스냅샷(`128×72` PNG)을 실시간 전송했습니다.
  - Swift `NSStatusBar` 앱의 전송 완료 콜백 내부 소켓 해제 + Private Network CORS 헤더, `window.addEventListener('storage')` 창 간 동기화, `document.body` 포털 기반 **모바일 바텀시트(`max-h-[86dvh]`)**로 모두 해결했습니다.

### ④ 내 위치 기반 실시간 세차장 탐색 및 무료 API 제약
- **어려웠던 점**:
  - 정적 데이터만으로는 실제 주변 세차장을 보여줄 수 없었고, 필터 변경 시 실시간 검색이 초기화(`liveOsm: '0'`)되는 버그와 단일 Overpass 타임아웃 문제가 있었습니다.
- **해결 방법**:
  - `주변 세차장` 탭 진입 시 고정밀 GPS 자동 탐색 + `watchPosition` 실시간 추적을 적용하고, 서버에서 **다중 Overpass 미러 + Nominatim 한국어 역지오코딩**을 병렬 실행해 무료 실시간 GPS 세차장 레이더 맵을 완성했습니다.

---

## ✨ 4. 주요 기능 & 화면 미리보기

### 구현된 전체 기능 목록

1. **통합 차량 카탈로그 & 헤더 선택기 (12사 · 246종 · VIN 자동 인식)**
   - 국산 6사(현대·기아·제네시스·KGM·쉐보레·르노) 및 수입 6사(BMW·벤츠·아우디·볼보·포르쉐·테슬라) **246종 100% 실사 PNG** 수록
   - 메인 상단 헤더 통합 선택기, 17자리 **VIN(차대번호) 자동 인식**, 모바일(375px) `document.body` 포털 바텀시트 지원
2. **360° 어라운드 뷰 & 무료 Canvas OEM 도장 리컬러링 (1,425개 순정 색상)**
   - 현대·기아·제네시스 46종 공식 360° 턴테이블 + 200종 실사 누끼 컷아웃
   - 유료 API 없이 3-Pass 픽셀 분류 Canvas 리컬러링으로 유광·메탈릭·무광 순정 색상 실시간 변경
   - 초기 히어로 프레임 `fetchPriority="high"` 우선 로딩 · 나머지 360° 프레임 `requestIdleCallback` 배치 프리로드 · 정적 차량/용품 이미지 `Cache-Control: immutable` 및 AVIF/WebP 최적화 적용
3. **7부위 오염도 시각화 & 60fps 자동 세차 애니메이션**
   - 전면·보닛·루프·측면·후면·휠·유리 7부위 개별 오염도 조절 및 실시간 캔버스 합성
   - 고압수 → 거품 → 헹굼 → 광택 60fps 자동 세차 시뮬레이션
4. **사용자 360° 동영상 촬영 규칙 안내 & 실시간 품질 분석기**
   - 촬영 전 4대 규칙(밝기·채도·속도·4구간 완주) 사전 안내 후 12프레임 로컬 분석
   - **밝기 · 채도 · 촬영 속도 · 더 찍어야 하는 구간(전면/우측/후면/좌측)** 진단 및 4방면 뷰어 원클릭 적용
5. **기후 예보 기반 ‘오늘 세차 지수’ & 초보자 3단계 세차 체크리스트**
   - Open-Meteo 3일 기상 예보(강수확률·기온) 기반 세차 추천/보류 지수 제공 및 프리워시→본세차→마무리 3단계 체크리스트
6. **내 차고 & 세차 일지 — 코팅 제품별 지속일수 & 종료일 D-14 자동 계산**
   - **코팅 제품 10종 프리셋(30일~365일) + 직접 입력**으로 사용 제품별 코팅 만료일 자동 추적
   - **다음 세차일 4단계 규칙**: 사용자 직접 지정일 우선 / 기본은 **코팅 종료일로부터 D-14** / 재코팅 시 새 세차일 기준 자동 연장 / **코팅 미시공 시 이전 세차 기준 유지**
   - 작성 완료 시 **확인 알림창**(`확인하러 가기` 클릭 시 저장된 내역 자동 스크롤·하이라이트) 및 JSON 백업/복원 지원
7. **뷰 전용 멀티 플랫폼 위젯 · 차량 별명(애칭) · 반응형 이모티콘**
   - 맥북 상단바 동반 앱(`NSStatusBar`) · 독립 팝업 위젯(`/widget`) · 모바일 잠금화면 PWA 미리보기/알림 (100% 뷰 전용, 도장+오염도 스냅샷 실시간 동기화)
   - **차량 별명 설정(변경 / 초기화)** 및 위젯 호버·터치 시 청결도에 따른 **반응형 이모티콘 & 꽃/거품 이펙트** (`😊→🥰 + 🌸🌼✨🌷`)
8. **재질별 맞춤 세차용품 추천 · 금지 경고 · 희석비 계산기 · 차종별 인기 순위**
   - 8대 재질(유광·무광·PPF·가죽·알칸타라·크롬·유리·휠/타이어)별 안전/주의/금지 판정 + 도장 톤(다크/라이트/무광) 맞춤 추천
   - 세차용품 34종 상세 활용법, 물/약재 실시간 희석비 계산기, 국산/수입 차종별 세차용품 인기 순위
9. **내 위치 기반 실시간 GPS 세차장 레이더 맵**
   - 탭 진입 시 고정밀 GPS 자동 탐색 + `watchPosition` 실시간 위치 추적 + 다중 Overpass 미러 & Nominatim 한국어 주소 변환
   - 무광/PPF 안전(노브러쉬·셀프·손세차) 필터 및 거리순 정렬

### 화면 미리보기

#### 1) 홈 · 아이오닉 5 360° VR & 위젯 바
![홈 360 히어로](docs/media/01-home-360-hero.png)

#### 2) 메인 헤더 차량 선택 (12사 · 246종 · VIN 자동 인식)
![메인 헤더 차량 선택기](docs/media/02-header-vehicle-selector.png)

#### 3) 그랜저 GN7 360° VR & 실시간 OEM 도장 리컬러링
![그랜저 GN7 360 VR 리컬러](docs/media/03-hyundai-360-recolor.png)

#### 4) 7부위 오염도 & 60fps 자동 세차 애니메이션
![오염도 및 자동 세차 애니메이션](docs/media/04-dirt-and-wash-animation.png)

#### 5) 사용자 360° 동영상 촬영 규칙 & 실시간 품질 진단
![360 동영상 품질 분석기](docs/media/05-video-360-quality-guide.png)

#### 6) 맥북 상단바 & 휴대폰 잠금화면 뷰 전용 위젯
![뷰 전용 위젯 및 잠금화면 미리보기](docs/media/06-view-only-widgets.png)

#### 7) 재질별 추천 세차용품 & 실시간 희석비 계산기
![세차용품 및 희석 계산기](docs/media/07-products-and-dilution.png)

#### 8) 내 위치 기반 실시간 GPS 세차장 레이더 맵
![실시간 GPS 세차장 레이더](docs/media/08-realtime-gps-carwashes.png)

---

## 🗺 5. 추후 개발 예정 (Future Roadmap)

- **🔔 지역 날씨 기반 운전 유의점 사전 알림 (Push / 잠금화면 알람)**
  - 사용자 지역의 실시간 기상 예보(**폭우 · 결빙/블랙아이스 · 짙은 안개 · 강풍 · 황사/초미세먼지 · 폭설**)를 분석해 출근·운행 전 운전 유의점과 차량 관리 팁을 미리 알람으로 띄워주는 기능 개발 예정
  - 예: *“오전 7시 -3°C · 교량 블랙아이스 주의 — 감속 운행 및 타이어 공기압 점검 권장”*
- **☁️ 서버리스 DB 멀티 디바이스 동기화**: 로그인 기반 내 차고·세차 일지·코팅 주기 클라우드 동기화
- **🎥 360° 동영상 → 자동 전경 분리 18프레임 VR 변환**: 업로드 영상에서 차량만 자동 누끼 처리해 18프레임 턴테이블 생성

---

## 🛠 6. 기술 스택 & 로컬 실행 방법

- **Full-Stack**: Next.js 16 (App Router, Turbopack) · React 19 · TypeScript (`strict`) · Tailwind CSS v4 · Zod
- **Graphics & Widget**: HTML5 Canvas 2D · macOS Swift (`NSStatusBar` + `NSTrackingArea`) · PWA Service Worker (`public/sw.js`)
- **Open APIs**: Open-Meteo · NHTSA vPIC · OpenStreetMap Overpass & Nominatim · (선택) Kakao Local
- **Verification**: Vitest (**120/120 PASS**) · Playwright E2E (**86/86 PASS**)

```bash
# 의존성 설치 및 로컬 실행
npm install
npm run dev         # http://localhost:3000

# 5-Gate 하네스 전체 검증
npm run typecheck   # tsc --noEmit (0 errors)
npm run lint        # eslint src tests --max-warnings=0 (0 warnings)
npm run test:run    # vitest run (120/120 PASS)
npm run build       # next build
npm run test:e2e    # playwright test (86/86 PASS)
```
