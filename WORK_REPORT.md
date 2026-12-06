# 카워시 가이드 (Car Wash Guide) — 기능 테스트 결과 및 변경 사항 리포트

> **작성일**: 2026-12-07  
> **프로젝트 경로**: `/Users/kangminjae/teamwork_projects/car_wash_guide`  
> **라이브 확인 주소**: `http://localhost:3000`  
> **전체 등록 카탈로그**: **12개 제조사 · 246개 차종** (핵심 감사 대상 6사: 현대자동차 43 · 기아 42 · 제네시스 15 · BMW 40 · 메르세데스-벤츠 39 · 아우디 28 = **207종**)

---

## 1. 모든 작업 완료 후 기능 테스트 결과

### 1-1. 5-Gate 하네스 전체 기능 테스트 결과
| 검증 Gate | 명령어 | 결과 | 상세 내용 |
| :--- | :--- | :---: | :--- |
| **Gate 1 (타입체크)** | `npm run typecheck` | **PASS** | TypeScript strict 에러 `0` |
| **Gate 2 (정적 분석)** | `npm run lint` | **PASS** | ESLint 에러 `0` / 경고 `0` |
| **Gate 3 (단위·무결성 테스트)** | `npm run test:run` | **PASS** | **13개 스위트 · 112/112 통과** (246종 디스크 PNG 실존, 100% OEM 색상 매핑, 리컬러/360°/VIN/유료 API 0건 가드 포함) |
| **Gate 4 (프로덕션 빌드)** | `npm run build` | **PASS** | Next.js 16.4.6 (Turbopack) 빌드 성공 |
| **Gate 5 (Playwright E2E)** | `npm run test:e2e` | **PASS** | **9개 스펙 · 81/81 통과** (6개 제조사 전수 카탈로그·OEM 색상×Canvas 렌더링·360° 드래그/스크러버·모바일/데스크톱 레이아웃·미니 위젯 연동) |

---

### 1-2. 차량 색상 이상 유무 점검 결과 (`src/lib/car-paint-recolor.ts`)
- **전수 점검 범위**: 246개 차종 × 1,425개 OEM 순정 출시 색상(`VEHICLE_OEM_COLORS`) 조합 및 Playwright Chromium `<canvas>` 실렌더링 매트릭스.
- **정상 확인 항목**:
  - **투명 배경 훼손 / 알파 깨짐**: `0건`
  - **유리(윈드실드·사이드 글래스) / 타이어 / 휠 림 색상 번짐**: 캐빈 제외 바디 샘플링 및 엣지 보호 마스크로 전 차종 기준치 이내 정상 억제
  - **360° 회전 중 색감 튐(프레임별 프로파일 플립)**: `selectCanonicalReferenceFrame` + `primeCanonicalBaseProfile` 적용으로 46종 전체 360° VR 회전 시 일관된 색상 유지
  - **하늘 반사 유채색 오판**: `아우디 A6/A8/Q8`, `벤츠 A클래스/GLE/G클래스`, `BMW X5/X6`, `기아 K3/K7` 등 무채색 차량의 유채색 오판 `0건`
  - **무광(`isMatte`) / 화이트·블랙 리컬러 누락**: `needsBodyPaintRecolorForImage()` 보정으로 실버·그레이 원색 차량에서 화이트/블랙 전환 및 무광 톤매핑 100% 정상 동작
- **알려진 구조적 트레이드오프(경미·의도적 보호)**:
  - `naver/hyundai-porter2.png`: 앞유리 하단 경계(`relY 0.30~0.36`)에 약한 푸른 반사 픽셀 일부 존재 — 해당 대역을 강제로 유리 마스크로 확장하면 다른 41개 차종의 후드/상단 도장 리컬러가 빠지는 역효과가 발생하므로 현재 균형값을 유지했습니다.
  - `genesis-g90` 등 극저명도 블랙 세단의 하단 로커패널(`relY >= 0.72`): SUV 플라스틱 클래딩 보호(`claddingWeight = 0.18`)를 해제하면 `GV80`·`X5`·`G클래스` 등의 하단 몰딩이 도장색으로 물들기 때문에 현행 보호 마스크를 유지했습니다.

---

### 1-3. 제조사별 차량 사진 현황 및 360°/실사 렌더링이 제한되는 이유

#### 제조사별 이미지 소스 구성 (총 246종 — **100% 실사 기반 투명 PNG**)
| 제조사 | 총 차종 | 공식 360° VR (18~20프레임) | 공식 단일 실사 PNG | Wikimedia CC 실사 컷아웃 (`studio.png`) |
| :--- | :---: | :---: | :---: | :---: |
| **현대자동차** | 43 | 14 | 5 | 24 |
| **기아** | 42 | 15 | 4 | 23 |
| **제네시스** | 15 | 6 | 1 | 8 |
| **BMW** | 40 | 0 | 11 | 29 |
| **메르세데스-벤츠** | 39 | 1 | 10 | 28 |
| **아우디** | 28 | 2 | 7 | 19 |
| **기타 6개 제조사** (`KGM`, `쉐보레`, `볼보`, `포르쉐`, `르노`, `테슬라`) | 39 | 8 | 31 | 0 |
| **합계** | **246** | **46** | **69** | **131** |

#### 어느 제조사·차종에서 공식 360° 실사 출력이 제한되는가 및 그 이유
1. **수입차(BMW·벤츠·아우디·포르쉐·테슬라) 및 제네시스 최신 BTO의 스트리밍·보안 제한**
   - 현대·기아·KGM 등은 각도별 정적 투명 PNG(`01.png`~`20.png`)를 제공해 360° VR 구성이 가능하지만, BMW·벤츠·아우디·포르쉐·테슬라 등은 **실시간 클라우드 3D 스트리밍(WebGL/Unreal Pixel Streaming)** 방식이거나 **인증 토큰(Signed URL)·CORS·봇 차단(Cloudflare/Akamai)**으로 보호되어 외부에서 360° 프레임을 합법적으로 수집할 수 없습니다.
2. **단종·구세대 모델의 공식 컨피규레이터 종료**
   - `그랜저 HG/IG`, `쏘나타 YF/LF`, `BMW F10/E90`, `벤츠 W212/W204`, `아우디 C7/B8` 등 단종 차종은 제조사 공식 페이지가 내려가 공식 투명 컷아웃 자체가 존재하지 않습니다.
3. **전 차종 360° 실사 CDN API의 B2B 유료 정책**
   - `IMAGIN.studio`, `EVOX Images` 등 상용 차량 360° API는 기업용 유료 구독이 필요하며, 본 프로젝트는 **100% 무료·합법 원칙**을 준수하기 위해 유료 API 호출을 완전히 비활성화(`0건`)했습니다.
4. **해결 방식 (무료·합법 실사 컷아웃 적용)**
   - 위 제약으로 공식 360°가 없는 **131개 차종 전체**에 대해 **Wikimedia Commons의 CC 무료 라이선스(CC BY / CC BY-SA / CC0) 실제 차량 사진**을 수집하고, **macOS Apple Vision(Neural Engine) 로컬 배경 제거**를 거쳐 `940×515` 투명 스튜디오 PNG로 100% 교체했습니다. (실사 단일 각도 `studio3d` 모드로 제공되며, 404 및 깨짐 0건)

---

## 2. 작업 후 변경된 점

1. **6개 제조사 누락 차종 131종 전수 추가 (115종 → 246종)**
   - 국산 3사(`src/data/vehicles-domestic-m12.ts`, 55종) · 수입 3사(`src/data/vehicles-import-m13.ts`, 76종) 모듈 추가
   - 현행 신차·단종/구세대·고성능(`N`/`GT`/`M`/`AMG`/`RS`)·상용(`포터2 EV`, `봉고3`, `PV5`, `스타리아 카고`, `쏠라티`) 전 라인업 및 연식·OEM 색상·인기 랭킹 1,230건 완비
2. **131종 실사 투명 PNG 업그레이드 (Wikimedia Commons CC + Apple Vision 배경 제거)**
   - 기존 합성 실루엣 `studio.png` 131종을 **131/131 (100%) 실제 차량 사진 기반 투명 컷아웃**으로 교체 완료
3. **무료 클라이언트 Canvas 도장 리컬러 & 360° 뷰어 고도화**
   - `src/lib/car-paint-recolor.ts`: 캐빈 제외 바디 샘플링, 세분화 베이스 프로파일(`white`/`silver-grey`/`dark-grey`/`dark-black`/`chromatic`), 프레임 간 기준 프로파일 공유, 연속 톤매핑/메탈릭 플롭/무광 톤매핑, 샘플링 해상도 `sampleW=360` 상향
   - `src/components/features/CarSilhouette360.tsx`: 프레임 전환 시 원본 색 플래시 제거 및 `interactive` prop 분리
4. **맥북 온도 모니터 스타일 초소형 차량 상태 위젯 적용**
   - `src/components/features/MyCarMiniWidget.tsx`: 데스크톱 상단 툴바(`MyCarToolbarWidget`) 및 모바일 최소화 필을 macOS 상태바 온도 모니터 느낌의 다크 반투명 HUD 알약 형태로 개편 — 초소형 실차 썸네일(`h-7 w-14`) + 도장 색상 도트 + 상태 LED(녹색/황색/적색) + 모노스페이스 `청결 100% / 오염도 %` 실시간 표시, 클릭 시 360°·색상·오염도 제어 팝오버 확장
5. **VIN 매칭·추천 톤·UI/접근성·유료 API 가드 보강**
   - `src/server/vin-service.ts`: 현행 기본 모델 우선 매칭, 미국 NHTSA 별칭(`Elantra`→`아반떼`, `Optima`→`K5` 등), BMW/벤츠/아우디 트림 코드(`530i`, `E300`, `A6 45 TFSI` 등) 매칭 지원
   - `src/components/features/RecommendationSection.tsx`: 246종 전체 OEM Hex 휘도·채도 기반 밝은/어두운 도장 톤 자동 판별 및 모바일 카테고리 필터 탭 `flex-wrap` 적용
   - `src/components/features/VehicleMaterialSelector.tsx`, `MyCarGarageWidget.tsx`, `Card.tsx`: 긴 한글 차종/색상명 모바일 잘림 방지(`min-w-0`) 및 `data-testid` 속성 전달 보정
   - `src/lib/imagin-studio.ts`: 유료 API 키 비활성화 및 프로덕션 임포트 0건 단위 테스트 가드 추가
