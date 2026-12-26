# CarWash Guide — 컴포넌트 지도 (COMPONENT_MAP)

> 작성일: 2026-12-14 · 기준 브랜치: `feature/T-00b-prep`  
> 목적: T-01~T-09 병렬 작업 착수 전 실제 컴포넌트 구조·SPEC 대응·내비게이션 중복·대형 파일 충돌 위험·차종 수(256 vs 115)를 문서화한다.  
> *(읽기 전용 조사 문서 — `src/lib/car-paint-recolor.ts` 미열람)*

---

## 1. 전체 컴포넌트 파일 표 (`src/components/features/*`, `src/components/ui/*`)

### 1.1 Feature 컴포넌트 (`src/components/features/` — 20개)

| 파일 | 한 줄 역할 | 줄 수 | 화면에서 보이는 위치 |
| :--- | :--- | :---: | :--- |
| `src/components/features/CarSilhouette360.tsx` | 360° 턴테이블 뷰어, OEM 리컬러링 캔버스, 7부위 오염 핫스팟, 60fps 자동 세차 오버레이 | 1,665 | 360° 뷰어 / 오염 핫스팟 |
| `src/components/features/MyCarGarageWidget.tsx` | 내 차 상태 통합 위젯(차량·색상·오염도 제어, `CarSilhouette360`·`MyCarMiniWidget` 연동) | 1,202 | 위젯 제목·설명 / 액션 버튼 행 / 360° 뷰어 |
| `src/components/features/NearbyCarWashFinder.tsx` | 실시간 GPS/네트워크 위치·동네 검색·시간별 색상 필터·세차장 목록 카드 UI | 1,073 | 기타 (주변 세차장 탭 메인) |
| `src/components/features/WashGuideWorkspace.tsx` | 앱 최상위 클라이언트 워크스페이스(4탭 전환, API 상태 관리, 모달/하단 섹션 조립) | 1,040 | 카드형 내비게이션 / 기타 (전체 탭 컨테이너) |
| `src/components/features/WashLogPanel.tsx` | 내 차고 저장·백업/복원, 세차 일지 기록, 코팅 지속기간 D-14 자동 일정 계산 | 791 | 기타 (홈 탭 하단 좌/우 2단 카드) |
| `src/components/features/VehicleMaterialSelector.tsx` | 제조사·차종·연식·VIN 자동 인식 및 8대 내·외장 재질 선택 패널 | 758 | 기타 (홈 탭 차량 변경 토글 / 세차용품 탭 상단) |
| `src/components/features/ScreenWidgetLauncher.tsx` | 뷰 전용 위젯 런처 바(차량 별명, 호버 이모티콘, 360° 동영상·팝업·잠금화면 모달) | 721 | 어두운 내 차 바 |
| `src/components/features/RecommendationSection.tsx` | 선택한 차종·재질별 안전/주의/금지 세차용품 추천 카드 목록 및 상세/활용법 연결 | 712 | 기타 (세차용품·활용법 탭 본문) |
| `src/components/features/InteractiveCarWashMap.tsx` | OpenStreetMap 한글 타일(z7~19), 트랙패드 핀치/휠 줌, OSRM 경로선, 시간별 색상 핀 | 604 | 기타 (주변 세차장 탭 지도 영역) |
| `src/components/features/MyCarMiniWidget.tsx` | 화면 고정형 모바일 플로팅/미니 위젯 및 독립 `/widget` 팝업 뷰어 | 596 | 모바일 플로팅 미니 위젯 |
| `src/components/features/Video360CaptureModal.tsx` | 사용자 360° 동영상 4대 촬영 규칙 안내 및 12프레임 로컬 품질 진단 모달 | 436 | 기타 (어두운 내 차 바 → 모달) |
| `src/components/features/DilutionCalculator.tsx` | 세차용품 희석 비율 계산기(도구별 용량 프리셋 + 10mL 뚜껑 환산) | 424 | 기타 (세차용품·활용법 탭 → 상세/활용법 패널) |
| `src/components/features/WashWeatherChecklist.tsx` | Open-Meteo 3일 기상 + 대기질(PM10/PM2.5) 기반 도장 컨디션 리포트 및 3단계 체크리스트 | 399 | 기타 (홈 탭 하단 좌/우 2단 카드) |
| `src/components/features/UsageGuidePanel.tsx` | 선택 제품의 단계별 사용법, 희석비 계산기 연결, 주의사항 가이드 패널 | 360 | 기타 (세차용품·활용법 탭 하단) |
| `src/components/features/CarWashEffectCanvas.tsx` | 고압수·거품·헹굼·광택 60fps HTML5 Canvas 자동 세차 이펙트 렌더러 | 316 | 360° 뷰어 |
| `src/components/features/CarCarePlannerCard.tsx` | 재질 안전 3단계 첫 세차 준비물 조합기 + 3문항 발수·코팅 셀프 체크 | 302 | 기타 (세차용품·활용법 탭 상단) |
| `src/components/features/PopularityRankingSection.tsx` | 동일 차종 오너 인기 세차용품 순위 카드 목록 | 254 | 기타 (오너 인기 순위 탭 본문) |
| `src/components/features/HeaderVehicleSelector.tsx` | 카드형 내비게이션 우측 통합 차량 선택기(PC 팝오버 / 모바일 바텀시트 포털) | 154 | 카드형 내비게이션 |
| `src/components/features/ProductImage.tsx` | 세차용품 이미지 렌더링 및 로딩 실패 폴백 컴포넌트 | 91 | 기타 (추천/순위/상세 카드 내부) |
| `src/components/features/ResearchSourceList.tsx` | 차량·용품 데이터 리서치 출처 링크 배지 목록 | 74 | 기타 (재질/추천 섹션 하단) |

### 1.2 UI 원자 컴포넌트 (`src/components/ui/` — 5개)

| 파일 | 한 줄 역할 | 줄 수 | 화면에서 보이는 위치 |
| :--- | :--- | :---: | :--- |
| `src/components/ui/labels.tsx` | 재질·세그먼트·카테고리·출처 타입 한국어 라벨 상수 및 헬퍼 | 43 | 기타 (공통 유틸) |
| `src/components/ui/SectionHeading.tsx` | 섹션 상단 eyebrow·제목·설명 공통 헤더 | 43 | 위젯 제목·설명 / 기타 (각 섹션 상단) |
| `src/components/ui/Badge.tsx` | 6종 시맨틱 변형(`neutral`/`info`/`success`/`warning`/`danger`/`accent`) 필 배지 | 42 | 기타 (전 영역 공통) |
| `src/components/ui/Card.tsx` | 흰 배경·연한 보더·둥근 모서리 공통 카드 래퍼 | 31 | 기타 (전 영역 공통) |
| `src/components/ui/EmptyState.tsx` | 검색 결과 없음·초기 비어 있음 공통 안내 박스 | 30 | 기타 (목록 비어 있음 상태) |

---

## 2. SPEC §5 컴포넌트 실제 대응표

| SPEC §5 컴포넌트 | 실제 대응 상태 | 실제 파일 경로 | 비고 |
| :--- | :---: | :--- | :--- |
| `CarSelector` | **분산** | `src/components/features/HeaderVehicleSelector.tsx`, `src/components/features/VehicleMaterialSelector.tsx` | 헤더 퀵 선택기 + 상세 재질/VIN 선택 패널로 이원화되어 있음 |
| `CarViewer360` | **1:1 (일부 포함)** | `src/components/features/CarSilhouette360.tsx` (+ 보조 `CarWashEffectCanvas.tsx`) | 360° 뷰어 외에 7부위 오염 핫스팟과 세차 애니메이션까지 1,665줄에 통합됨 |
| `ColorPicker` | **분산 (내장)** | `src/components/features/MyCarGarageWidget.tsx` (내부 색상 칩 섹션) | 독립 파일 없이 `MyCarGarageWidget.tsx` 내부에 내장됨 |
| `DirtPartSelector` | **분산 (내장)** | `src/components/features/CarSilhouette360.tsx` (핫스팟), `src/components/features/MyCarGarageWidget.tsx` (부위 슬라이더/제어) | 핫스팟 렌더링과 부위별 오염도 제어가 두 대형 파일에 분리됨 |
| `ProductRecommendCard` | **분산 (내장)** | `src/components/features/RecommendationSection.tsx` (내부 카드 마크업) | 독립 카드 컴포넌트 파일이 없고 섹션 파일 내부에서 직접 렌더링 |
| `MyCarWidget` | **분산** | `src/components/features/MyCarGarageWidget.tsx`, `src/components/features/ScreenWidgetLauncher.tsx`, `src/components/features/MyCarMiniWidget.tsx` | 메인 차고 위젯 / 상단 어두운 런처 바 / 모바일 플로팅·독립 `/widget` 3곳으로 분산 |

---

## 3. 내비게이션 현황 및 중복 분석

### 3.1 상단 헤더 (`src/app/layout.tsx`)
| 메뉴 항목 | 연결 대상 (`href`) | 실제 DOM 위치 | 비고 |
| :--- | :--- | :--- | :--- |
| 로고 (`차량·재질별 세차 가이드`) | `/` | 메인 홈 | — |
| `맞춤 추천` | `/#recommendations-section` | `RecommendationSection.tsx` (`products` 탭 내부) | `home` 탭 활성 시 DOM 미마운트 가능성 확인 필요 |
| `활용법 가이드` | `/#usage-guide-section` | `UsageGuidePanel.tsx` (`products` 탭 내부) | `home` 탭 활성 시 DOM 미마운트 가능성 확인 필요 |
| `인기 순위` | `/#rankings-section` | `PopularityRankingSection.tsx` (`rankings` 탭 내부) | `home` 탭 활성 시 DOM 미마운트 가능성 확인 필요 |

### 3.2 카드형 내비게이션 (`src/components/features/WashGuideWorkspace.tsx`)
| 탭 버튼 (`data-testid`) | 전환 상태 (`activeTab`) | 렌더링 영역 |
| :--- | :--- | :--- |
| `홈 · 내 차` (`nav-tab-home`) | `'home'` (기본값) | `ScreenWidgetLauncher` + `MyCarGarageWidget` + `WashWeatherChecklist` + `WashLogPanel` |
| `세차용품 · 활용법` (`nav-tab-products`) | `'products'` | `VehicleMaterialSelector` + `CarCarePlannerCard` + `RecommendationSection` + `UsageGuidePanel` + `DilutionCalculator` |
| `오너 인기 순위` (`nav-tab-rankings`) | `'rankings'` | `PopularityRankingSection` |
| `주변 세차장` (`nav-tab-carwashes`) | `'carwashes'` | `NearbyCarWashFinder` (`InteractiveCarWashMap` 포함) |

### 3.3 중복 항목 요약
- **중복 1**: 상단 헤더 `맞춤 추천` + `활용법 가이드` ↔ 카드형 내비게이션 `세차용품 · 활용법` (`products` 탭에 두 섹션이 모두 포함)
- **중복 2**: 상단 헤더 `인기 순위` ↔ 카드형 내비게이션 `오너 인기 순위` (`rankings` 탭과 동일)
- **누락/비대칭**: `홈 · 내 차`와 `주변 세차장`은 카드형 내비게이션에만 있고 상단 헤더에는 없음.

---

## 4. 큰 파일 위험 목록 (600줄 이상 — 병렬 작업 충돌 주의)

### 4.1 UI 컴포넌트 (9개 — 병렬 PR 시 소유권 분리 필수)
| 순위 | 파일 | 줄 수 | 병렬 충돌 위험 요인 |
| :---: | :--- | :---: | :--- |
| 1 | `src/components/features/CarSilhouette360.tsx` | 1,665 | T-02(뷰어), T-04(오염 핫스팟)가 동시에 수정할 위험 최고 |
| 2 | `src/components/features/MyCarGarageWidget.tsx` | 1,202 | T-03(색상), T-04(오염 제어), T-06(위젯)이 모두 겹침 |
| 3 | `src/components/features/NearbyCarWashFinder.tsx` | 1,073 | SPEC 외 세차장 탐색 기능 집약 |
| 4 | `src/components/features/WashGuideWorkspace.tsx` | 1,040 | T-07(화면 조립), T-08(추천 연결), T-09(바텀시트) 모두 경유 |
| 5 | `src/components/features/WashLogPanel.tsx` | 791 | 세차 일지·코팅 D-14 폼 집약 |
| 6 | `src/components/features/VehicleMaterialSelector.tsx` | 758 | T-01(차종 선택)과 재질 선택이 결합됨 |
| 7 | `src/components/features/ScreenWidgetLauncher.tsx` | 721 | T-06(위젯) 및 모달 런처 |
| 8 | `src/components/features/RecommendationSection.tsx` | 712 | T-05(추천 카드), T-08(추천 영역) |
| 9 | `src/components/features/InteractiveCarWashMap.tsx` | 604 | OSM 타일 + OSRM 경로 + 트랙패드 줌 |

*(참고: `MyCarMiniWidget.tsx`는 596줄로 600줄 경계에 근접해 T-06 작업 시 주의 필요)*

### 4.2 데이터·유틸 파일 (600줄 이상 참고 목록)
- `src/data/products.ts` (4,723줄), `src/data/vehicles-import-m13.ts` (1,325줄), `src/data/vehicles-expanded-all.ts` (1,182줄), `src/data/rankings.ts` (1,004줄), `src/lib/car-dirt-renderer.ts` (980줄), `src/data/vehicles-domestic-m12.ts` (975줄), `src/lib/dirt-analyzer.ts` (734줄), `src/data/vehicles.ts` (686줄), `src/data/vehicle-photos.ts` (634줄)

---

## 5. 차종 수 정의: 화면 "12사 · 256종" vs SPEC "115종"

`src/data/vehicles.ts`의 `export const VEHICLE_MODELS`는 아래 **5개 배열의 합집합**이며, 총 **`256`개 `VehicleModel` 객체**로 구성됩니다.

| 데이터 파일 | 모델 수 | 포함 성격 (샘플) |
| :--- | :---: | :--- |
| `src/data/vehicles.ts` (`CORE_VEHICLE_MODELS`) | 13 | 핵심 주력 차종 (`아이오닉 5`, `아반떼 CN7`, `그랜저 GN7`, `싼타페 MX5` 등) |
| `src/data/vehicles-domestic-extra.ts` | 33 | 국산 현행 확장 모델 (`아이오닉 6`, `아이오닉 9`, `쏘나타 디 엣지`, `코나` 등) |
| `src/data/vehicles-domestic-m12.ts` | 60 | 국산 고성능·EV 파생·단종 모델 (`아반떼 N`, `아이오닉 6 N`, `캐스퍼 일렉트릭`, `코나 N (단종)` 등) |
| `src/data/vehicles-import-m13.ts` | 76 | 수입차 바디타입별 파생 모델 (`1시리즈`, `2시리즈 쿠페`, `2시리즈 그란 쿠페`, `2시리즈 액티브 투어러` 등) |
| `src/data/vehicles-expanded-all.ts` | 74 | 전 브랜드 추가 파생·단종 모델 (`아이오닉 5 N`, `넥쏘`, `벨로스터 N (단종)`, `제네시스 쿠페 (단종)` 등) |
| **합계 (`VEHICLE_MODELS.length`)** | **256** | **12개 제조사 전체** |

- **차이 원인**: SPEC v0.1의 `115종`은 초기 `CAR_WASH_GUIDE.md` 시점의 카탈로그 수치이며, 이후 실제 코드에서 **고성능 파생 트림(N/GT/M/AMG/RS), 바디 타입별 파생 모델(쿠페·그란 쿠페·투어러), 전기차 파생(캐스퍼 일렉트릭 등), 단종·이전 세대 모델**이 각각 개별 `VehicleModel` 항목으로 추가되어 `256종`이 되었습니다.
- *(참고: 연식별 세부 변형은 `selectedYearByVehicle`로 별도 관리되며 256 숫자에는 포함되지 않음)*

---

## 6. SPEC에 없는 실제 구현 기능 목록

현재 코드베이스에 이미 구현되어 동작 중이지만 SPEC v0.1에는 빠져 있는 화면/기능:

1. **실시간 위치 기반 주변 세차장 지도 & OSRM 도로 경로** (`NearbyCarWashFinder.tsx`, `InteractiveCarWashMap.tsx`, `/api/car-washes`, `/api/car-wash-route`, `/api/map-tiles/[z]/[x]/[y]`, `/api/my-location`): OpenStreetMap 한글 타일(z7~19), 트랙패드 핀치/휠 줌, 이동 시간별 색상 핀(초록/노랑/빨강), OSRM 실제 도로 주행 경로선, IP 폴백·내 기본 위치 저장, Nominatim 타지 동네 검색.
2. **도장·코팅 컨디션 날씨 리포트 & 3단계 세차 체크리스트** (`WashWeatherChecklist.tsx`, `/api/wash-weather`): Open-Meteo 3일 예보 + 대기질(PM10/PM2.5) 기반 세차 지수·경화 환경·맑음 유지 일수.
3. **세차 일지 & 코팅 지속기간 D-14 자동 일정 계산** (`WashLogPanel.tsx`, `src/lib/wash-log-storage.ts`): 코팅 제품 10종 프리셋(30~365일), 코팅 만료일 추적 및 D-14 자동 계산, JSON 백업/복원.
4. **내 차 맞춤 관리 도우미 (첫 세차 준비물 조합기 + 발수·코팅 셀프 체크)** (`CarCarePlannerCard.tsx`, `src/lib/care-planner.ts`): 가볍게/표준/풀 케어 3단계 안전 키트 + 3문항 발수 자가 진단.
5. **세차용품 희석비 계산기 & 상세 활용법 페이지** (`DilutionCalculator.tsx`, `UsageGuidePanel.tsx`, `src/app/products/[id]/page.tsx`): 도구별 용량 프리셋(폼랜스·압축분무기·버킷) + 10mL 뚜껑 환산.
6. **오너 인기 순위** (`PopularityRankingSection.tsx`, `/api/rankings`).
7. **사용자 360° 동영상 촬영 규칙 안내 & 로컬 12프레임 품질 분석기** (`Video360CaptureModal.tsx`, `src/lib/video-360-analyzer.ts`).
8. **17자리 VIN(차대번호) 자동 인식** (`VehicleMaterialSelector.tsx`, `/api/vin-decode`, NHTSA vPIC 연동).
9. **멀티 플랫폼 뷰 전용 위젯** (`ScreenWidgetLauncher.tsx`, `src/app/widget/page.tsx`, `public/sw.js`): 독립 `/widget` 팝업 창, PWA 모바일 잠금화면 알림, macOS 상단바 동반 앱 연동.
10. **60fps 자동 세차 애니메이션** (`CarWashEffectCanvas.tsx`).
