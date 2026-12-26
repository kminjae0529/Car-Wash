# 🚗 3D 세차장 베이 차량 모델 카탈로그 (Vehicle 3D `.glb` Catalog)

> **목적**: `public/models/<vehicleId>.glb`에 차종별 실물 3D `.glb` 파일을 배치하면 코드 수정 없이 `WashBay3DCanvas`가 자동으로 4.63m 실차 크기 · 정면 정렬 · 0mm 바닥 접지 · 도장/유리/휠 재질을 자동 매핑합니다.

## 1. 기본 내장 오픈소스 3D `.glb` (로그인 불필요 · 즉시 동작)

| 파일 경로 | 차체 | 원본 모델 | 제작자 | 라이선스 |
| :--- | :--- | :--- | :--- | :--- |
| `public/models/hyundai-suv.glb` | 준중형 SUV | Hyundai Tucson 2015, [openx-assets](https://github.com/bounverif/openx-assets) (Dogan Ulus) | [razor24](https://sketchfab.com/razor24) | CC BY 4.0 · MPL-2.0 |
| `public/models/sedan-car.glb` | 왜건 | Volvo V60 Polestar 2013, [openx-assets](https://github.com/bounverif/openx-assets) (Dogan Ulus) | [myedsu](https://sketchfab.com/myedsu) | CC BY 4.0 · MPL-2.0 |
| `public/models/rv-car.glb` | 대형 SUV | Audi Q7 2015, [openx-assets](https://github.com/bounverif/openx-assets) (Dogan Ulus) | [razor24](https://sketchfab.com/razor24) | CC BY 4.0 · MPL-2.0 |
| `public/models/concept-sports-car.glb` | 콘셉트 스포츠카 | [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) (Khronos glTF Sample Assets) | Eric Chadwick, Unity Fan(원작 CC0) | CC BY 4.0 |

> 이 4종은 `나만의 자동차 만들기`(`src/lib/tuning-bodies.ts`)에서 사용하며, 제작자는 `차체` 탭에도 표시합니다. 모두 출처를 밝히면 상업적으로도 쓸 수 있습니다. 다만 투싼·Q7·V60에는 실제 제조사 엠블럼이 있으므로, 상업적으로 배포할 때는 상표 사용을 따로 검토해야 합니다. 콘셉트 스포츠카는 실제로 없는 차입니다.

> `hyundai-suv.glb`, `sedan-car.glb`, `rv-car.glb`에서 바꾼 점: 앞뒤 번호판의 글자 제거(빈 번호판).

> `concept-sports-car.glb`에서 바꾼 점: Khronos 로고·번호판·색상 변형 제거, 앞바퀴 직진 정렬, 지붕을 차체 색으로 변경, 이미지 축소와 Draco 압축(11.8MB → 1.4MB).

## 2. 국내 인기 TOP 22 차종 무료 Sketchfab `.glb` 조사 결과

> 아래 링크에서 무료 `GLB`를 내려받아 **저장 파일명**대로 `public/models/`에 넣은 뒤 `node scripts/inspect-glb-models.mjs`로 검수하면 즉시 해당 실차 3D로 교체됩니다.

| 저장 파일명 (`public/models/`) | 차종 | 추천 무료 모델 | 폴리곤 수 | 라이선스 | 제작자 | 링크 |
| :--- | :--- | :--- | ---: | :--- | :--- | :--- |
| `hyundai-ioniq-5.glb` | 현대 아이오닉 5 | Hyundai Ioniq 5 - Lowpoly | 12,428 | CC Attribution | andikapratamaw | [Sketchfab 열기](https://sketchfab.com/3d-models/none-675e78311e8440d88714bd212cb7a8fb) |
| `hyundai-ioniq-6.glb` | 현대 아이오닉 6 | 2022 Hyundai Ioniq 6 | 51,423 | CC Attribution | RADMATTER12 | [Sketchfab 열기](https://sketchfab.com/3d-models/none-64b7bfb50f304e428089f61a63e4dd11) |
| `hyundai-grandeur-gn7.glb` | 현대 그랜저 GN7 | 2012 Hyundai Azera | 24,320 | Free Standard | ActsOfDoge | [Sketchfab 열기](https://sketchfab.com/3d-models/none-337f73e54cb44e8b9032650383740532) |
| `hyundai-avante-cn7.glb` | 현대 아반떼 CN7 | 2024 Hyundai Elantra N | 258,192 | CC Attribution-NonCommercial-ShareAlike | Ddiaz Design | [Sketchfab 열기](https://sketchfab.com/3d-models/none-4ba1b1b0eb844e318cc708ada1f2f51f) |
| `hyundai-sonata.glb` | 현대 쏘나타 | '20 Hyundai Sonata / Rover | 25,448 | CC Attribution | S.K. | [Sketchfab 열기](https://sketchfab.com/3d-models/none-60be2868b10147d48b421f261a5b3fed) |
| `hyundai-santafe-mx5.glb` | 현대 싼타페 MX5 | 2024 Hyundai Santa Fe | 340,782 | Free Standard | Gerda | [Sketchfab 열기](https://sketchfab.com/3d-models/none-a1ee29b80c844b13ba56ac7e28971a53) |
| `hyundai-tucson.glb` | 현대 투싼 | 2022 Hyundai Tucson L 270T | 331,797 | CC Attribution-NonCommercial-ShareAlike | Ddiaz Design | [Sketchfab 열기](https://sketchfab.com/3d-models/none-6e69767042b2453ea91d533076821636) |
| `hyundai-kona.glb` | 현대 코나 | Hyundai Kona | 248,120 | CC Attribution | Mona x Supercars | [Sketchfab 열기](https://sketchfab.com/3d-models/none-343a128d7284471b91e7c4575910722e) |
| `kia-ev6.glb` | 기아 EV6 | 2022 Kia EV6 | 367,992 | CC Attribution | tonielpro520 | [Sketchfab 열기](https://sketchfab.com/3d-models/none-44d11e83ef40492bb4bc3d9fbc41e5e0) |
| `kia-ev9.glb` | 기아 EV9 | 2024 Kia EV9 GT-Line | 570,138 | CC Attribution-NonCommercial-ShareAlike | Ddiaz Design | [Sketchfab 열기](https://sketchfab.com/3d-models/none-1e3c87edd3224342bc4eac5bf15a2d90) |
| `kia-sorento.glb` | 기아 쏘렌토 | Kia Sportage | 374,469 | CC Attribution | karaman.arman | [Sketchfab 열기](https://sketchfab.com/3d-models/none-98a84407998a4bc6b4dee912b289f15b) |
| `kia-sportage.glb` | 기아 스포티지 | Kia Sportage | 374,469 | CC Attribution | karaman.arman | [Sketchfab 열기](https://sketchfab.com/3d-models/none-98a84407998a4bc6b4dee912b289f15b) |
| `kia-carnival.glb` | 기아 카니발 | Kia Carnival 2011 | 153,372 | CC Attribution | Doz3 | [Sketchfab 열기](https://sketchfab.com/3d-models/none-855c464351f244cbaafa8269a5d472df) |
| `kia-k5.glb` | 기아 K5 | Kia optima k5 | 243,127 | CC Attribution | dannzjs | [Sketchfab 열기](https://sketchfab.com/3d-models/none-6fc788c08348419d92588f2f541c5b50) |
| `genesis-g80.glb` | 제네시스 G80 | Daz3d Genesis 8 Female Cyberpunk Boots | 40,254 | CC Attribution | Nullified | [Sketchfab 열기](https://sketchfab.com/3d-models/none-7f966dfc4dd04e628fd9c53865c821f9) |
| `genesis-gv70.glb` | 제네시스 GV70 | Genesis GV70 | 5,620,099 | CC Attribution | Nieve5677 | [Sketchfab 열기](https://sketchfab.com/3d-models/none-087df7f277f14089b4763561475efaed) |
| `genesis-gv80.glb` | 제네시스 GV80 | 01- Genesis GV80 2021 | 907,272 | CC Attribution | ovaiskhan.244 | [Sketchfab 열기](https://sketchfab.com/3d-models/none-3486b7b7a25541498032cd1281de37fe) |
| `tesla-model-3.glb` | 테슬라 모델 3 | Tesla M3 model | 247,368 | CC Attribution | wintrez | [Sketchfab 열기](https://sketchfab.com/3d-models/none-3a602469d7874d1397efa67182198705) |
| `tesla-model-y.glb` | 테슬라 모델 Y | 2025 Tesla Model Y | 307,399 | CC Attribution-NonCommercial | BloxBloger | [Sketchfab 열기](https://sketchfab.com/3d-models/none-619601e7800d418da5922c4fa7833f74) |
| `bmw-5-series.glb` | BMW 5시리즈 | BMW E34 [stance style] | 128,586 | CC Attribution | Myedsu | [Sketchfab 열기](https://sketchfab.com/3d-models/none-ffe1a3a1bcb34e0bb80f1aa41c9edb46) |
| `mercedes-e-class.glb` | 벤츠 E클래스 | Mercedes E Class W212 | 362,868 | CC Attribution | Peter_D | [Sketchfab 열기](https://sketchfab.com/3d-models/none-119c5e10733142b197aa53b86f6aeb04) |
| `porsche-911.glb` | 포르쉐 911 | FREE 1975 Porsche 911 (930) Turbo | 241,265 | CC Attribution | Lionsharp Studios | [Sketchfab 열기](https://sketchfab.com/3d-models/none-8568d9d14a994b9cae59499f0dbed21e) |
