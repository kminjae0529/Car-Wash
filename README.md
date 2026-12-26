<div align="center">

# Washguide · 카워시 가이드

**내 차를 손상 없이 관리하고, 원하는 모습으로 꾸미는 웹 서비스**

세차 시기 판단부터 재질별 용품 추천, 360° 차량 뷰어, 3D 세차장, 튜닝, 맥 상단바 위젯까지 한곳에서 제공합니다.

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-149ECA?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript_Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white)
![Swift](https://img.shields.io/badge/Swift_macOS-F05138?style=flat-square&logo=swift&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-259%2F259-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-107%2F107-2EAD33?style=flat-square&logo=playwright&logoColor=white)

[![Washguide 데모](docs/media/demo.gif)](docs/media/demo.mp4)

**[▶ 전체 데모 영상 보기 (1분 29초)](docs/media/demo.mp4)**

[기능](#features) · [기술적 도전](#challenges) · [구조](#architecture) · [품질](#quality) · [실행](#run) · [상세 문서](docs/FEATURES.md)

</div>

---

## 한눈에 보기

| 268종 | 1,568개 | 366개 | 0원 |
| :---: | :---: | :---: | :---: |
| 12개 제조사의 차량 | 차종별 순정 색상 | 자동 테스트 전부 통과 | 유료 API 비용 |

| 항목 | 내용 |
| :--- | :--- |
| **무엇을** | 차량 관리와 튜닝을 함께 다루는 풀스택 웹 서비스와 맥 상단바 앱 |
| **누구를 위해** | 어떤 용품이 내 차에 안전한지, 언제 세차해야 하는지 알기 어려운 차주 |
| **어디서** | 데스크톱 · 모바일 웹, 맥 상단바, 휴대폰 잠금화면 |
| **기간** | 2026년 12월 ~ 진행 중 |

## 왜 만들었나

차는 비싼 자산인데도 관리법은 잘 안내되지 않습니다. 맞지 않는 용품 하나로 도장이 상하기도 합니다.

| 차주가 겪는 문제 | Washguide의 해결 |
| :--- | :--- |
| 이 용품이 **내 차 재질에 안전한지** 모른다 | 8가지 재질별로 추천 제품과 금지 성분을 구분해 안내 |
| 세차하자마자 **비가 온다** | 3일 예보와 미세먼지로 오늘의 세차 지수를 계산 |
| 마지막 세차일과 **코팅 주기를 잊는다** | 코팅이 끝나기 14일 전을 다음 세차일로 자동 계산 |
| 내 차 상태를 **눈으로 보기 어렵다** | 360° 차량 위에 부위별 오염을 그대로 표현 |

<a id="features"></a>

## 주요 기능

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/media/card-360.jpg" alt="순정 색상을 입힌 360도 차량">
<br><b>360° 내 차와 순정 색상</b><br>
드래그로 돌려 보고, 차종별 순정 색상을 바로 입힙니다.
</td>
<td width="50%" valign="top">
<img src="docs/media/card-bay.jpg" alt="3D 셀프 세차장에 입고된 오염 차량">
<br><b>3D 셀프 세차장</b><br>
보던 차가 같은 각도로 입고됩니다. 직접 찍은 사진이나 영상을 올리면 7개 부위의 오염도를 재서 차에 입힙니다.
</td>
</tr>
<tr>
<td valign="top">
<img src="docs/media/card-wash.jpg" alt="거품으로 덮인 차량을 헹구는 세차 애니메이션">
<br><b>세차 애니메이션</b><br>
고압수부터 스노우폼, 헹굼, 물기 정리까지 5단계로 보여 줍니다.
</td>
<td valign="top">
<img src="docs/media/card-tuning.jpg" alt="파란색으로 도색한 BMW X1">
<br><b>실차 튜닝</b><br>
268종 중 원하는 차를 골라 도색하고 휠과 캘리퍼를 바꿉니다.
</td>
</tr>
<tr>
<td valign="top">
<img src="docs/media/card-tuning-3d.jpg" alt="스포일러와 언더글로를 단 3D 스포츠카">
<br><b>3D 튜닝</b><br>
스포일러, 차고, 틴팅, 언더글로까지 장착 과정을 애니메이션으로 봅니다.
</td>
<td valign="top">
<img src="docs/media/card-widget.jpg" alt="꾸민 차를 맥 상단바로 보내는 화면">
<br><b>맥 상단바 · 잠금화면 위젯</b><br>
꾸민 차와 세차 D-day를 상단바에 띄우고, 튜닝 창을 다른 앱 위에 계속 띄워 둡니다.
</td>
</tr>
<tr>
<td valign="top">
<img src="docs/media/card-video.jpg" alt="360도 영상 품질 진단 결과">
<br><b>내 영상으로 360° 차량 만들기</b><br>
목록에 없는 차도 한 바퀴 찍은 영상으로 만듭니다. 영상은 기기 밖으로 나가지 않습니다.
</td>
<td valign="top">
<img src="docs/media/card-products.jpg" alt="무광 도장에 맞는 세차용품 추천">
<br><b>재질별 용품 추천</b><br>
세차용품 34종의 사용 순서와 주의사항, 희석비를 알려 줍니다.
</td>
</tr>
<tr>
<td valign="top">
<img src="docs/media/card-log.jpg" alt="세차 지수와 세차 일지">
<br><b>세차 지수 · 운전 유의 알림 · 세차 일지</b><br>
날씨로 세차 시기와 결빙, 폭우, 안개 같은 운전 위험을 알리고, 코팅 주기에 맞춰 다음 세차일을 정합니다.
</td>
<td valign="top">
<img src="docs/media/card-map.jpg" alt="주변 세차장 지도와 경로">
<br><b>주변 세차장</b><br>
실제 도로 경로와 이동 시간으로 찾고, 무광·PPF에 안전한 곳을 고릅니다.
</td>
</tr>
</table>

> 화면별 사용법과 세부 동작은 [기능 상세 문서](docs/FEATURES.md)에 있습니다.

<a id="challenges"></a>

## 기술적 도전과 해결

| 문제 | 해결 | 결과 |
| :--- | :--- | :--- |
| **사진뿐인 차를 3D 공간에 세워야 했다** | 360° 사진의 윤곽선으로 3D 메시를 복원하고, 메인 화면과 같은 렌더러로 색과 오염을 입혔습니다. | 360° 차량 46종 중 43종을 3D 세차장에서 한 바퀴 둘러봅니다. |
| **유료 API 없이 색을 바꿔야 했다** | 픽셀을 도장 · 유리 · 휠로 나누고 도장만 다시 칠하는 과정을 브라우저 Canvas로 구현했습니다. | 순정 색상 1,568개를 이미지 추가 없이 표현합니다. |
| **은색 차는 유리와 번호판까지 칠해졌다** | 분할 모델(MobileSAM)로 유리 · 조명 · 휠을 미리 떼어 낸 차체 영역 그림을 만들고, 그 안만 칠하게 했습니다. | AI로 만든 38종에서 색이 차체 밖으로 번지지 않습니다. |
| **사진 속 휠을 갈아 끼워야 했다** | 사진마다 바퀴의 위치와 기울기를 재고, 그 자리에 3D 휠을 맞춰 끼웠습니다. | 255종, 사진 906장에서 휠 교체가 됩니다. |
| **목록에 없는 차도 지원해야 했다** | 배경 제거 모델(U²-Net)을 브라우저에서 실행해 영상을 24장면으로 바꿉니다. | 서버와 비용 없이 약 1분(테스트 환경 기준)에 360° 차량을 만듭니다. |
| **웹은 상단바에 그릴 수 없다** | Swift로 상단바 앱을 만들고, 마지막 변경 시각을 비교해 웹과 최신 차로 맞춥니다. | 웹과 상단바 어느 쪽에서 꾸며도 이어집니다. |

> 시행착오와 구현 파일은 [어려웠던 점과 해결 방법](docs/FEATURES.md#challenges)에 정리했습니다.

<a id="architecture"></a>

## 구조

```mermaid
flowchart LR
  subgraph Browser["브라우저"]
    UI["React 19 화면"]
    GFX["Three.js · Canvas<br/>3D 세차장 · 도색 · 튜닝"]
    AI["ONNX Runtime Web<br/>영상 배경 제거"]
    DB[("localStorage · IndexedDB<br/>내 차 · 일지 · 영상 차량")]
  end
  subgraph Server["Next.js 16 서버 (상태 저장 없음)"]
    API["Route Handlers<br/>Zod 검증"]
    DATA["차량 · 용품 데이터"]
  end
  MAC["맥 상단바 앱<br/>Swift · WKWebView"]
  EXT["Open-Meteo · OpenStreetMap<br/>OSRM · NHTSA"]
  UI --> GFX
  UI --> AI
  UI <--> DB
  UI <--> API
  API --> DATA
  API --> EXT
  UI <-->|"이 맥 안에서만 통신"| MAC
```

| 영역 | 기술 |
| :--- | :--- |
| **웹** | Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind CSS v4 · Zod |
| **그래픽 · AI** | Three.js · WebGL · Canvas 2D · ONNX Runtime Web |
| **맥 앱** | Swift · AppKit (`NSStatusBar`) · WKWebView · Network |
| **공개 API** | Open-Meteo · OpenStreetMap (Overpass · Nominatim) · OSRM · NHTSA vPIC |
| **품질** | Vitest · Playwright · ESLint · GitHub Actions (맥 앱 빌드) |

**설계 원칙**

- **개인정보는 기기 안에**: 사진, 영상, 세차 일지를 서버에 저장하지 않습니다. 앱에 넣어 둔 차량 사진의 번호도 읽을 수 없게 흐렸습니다.
- **서버는 상태를 갖지 않음**: 어디에 배포해도 같은 결과가 나오는 서버리스 구조입니다.
- **스키마 먼저**: 입출력 데이터를 Zod로 정의하고, 타입과 검증을 한곳에서 관리합니다.

<a id="quality"></a>

## 품질

| 검사 | 결과 | 확인하는 것 |
| :--- | :---: | :--- |
| 타입 · 정적 분석 | **오류 0 · 경고 0** | TypeScript strict, ESLint |
| 단위 · 통합 테스트 | **259 / 259** | 추천 규칙, 색상 처리, 일정 계산, 데이터 무결성 |
| 브라우저 테스트 | **107 / 107** | 실제 화면 조작, 모바일 화면, 6개 브랜드 전 차종과 색상 |
| 맥 앱 | **빌드 · 실행 통과** | 인텔 · 애플 실리콘 맥에서 실행, 웹과의 통신, 외부 요청 차단 |

<a id="run"></a>

## 실행 방법

Node.js 26.15 이상이 필요합니다.

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:3000`을 엽니다. 맥에서는 새 터미널 창에서 상단바 앱도 켤 수 있습니다.

```bash
./macos/build.sh --open
```

<details>
<summary><b>전체 검증 명령</b></summary>

```bash
npm run typecheck
npm run lint
npm run test:run
npm run build
npm run test:e2e
```

</details>

## 다음 단계

- **온라인 배포**: 휴대폰 잠금화면 위젯까지 https 주소로 제공 ([배포 안내](docs/DEPLOYMENT.md))
- **3D 실내 꾸미기**: 엠비언트 조명, 시트 색상, 핸들 변경
- **알려진 한계**: 검은 차 사진을 밝은 색으로 칠하면 얼룩이 남습니다. 사진을 구하지 못한 단종차 등 38종은 AI로 만든 이미지로 보여 줍니다. 자세한 내용은 [남은 과제](docs/FEATURES.md#roadmap)에 있습니다.

## 문서

| 문서 | 내용 |
| :--- | :--- |
| [기능 상세](docs/FEATURES.md) | 화면별 사용법, 기능별 동작, 문제 해결 기록 |
| [배포 안내](docs/DEPLOYMENT.md) | Railway 설정과 환경변수 |
| [차량 이미지 요청서](docs/VEHICLE_IMAGE_REQUEST.md) | 단종 차량 목록과 이미지 제작 규격 |
| [3D 모델 카탈로그](docs/VEHICLE_3D_MODELS_CATALOG.md) | 3D 모델의 출처와 라이선스 |
| [디자인 토큰](docs/TOKENS.md) | 색, 간격, 모서리 등 화면 공통 값 |
| [작업 계획](docs/TASKS.md) | 화면 구성 요소와 작업 분담 |
| [개발 규약](AGENTS.md) | 아키텍처와 검증 절차 |
