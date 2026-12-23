# 배포 안내

## Railway 배포 (Node.js 26.15.0 보안 패치 LTS)

| 항목 | 설정 |
| :--- | :--- |
| **런타임** | Node.js `26.15.0` (Active LTS · 2026-12-09 보안 릴리스, 17개 CVE 패치) |
| **버전 고정** | `package.json` `engines` (`>=26.15.0 <27`) · `.node-version` · `.nvmrc` |
| **빌더** | Railpack (`railway.json`) |
| **빌드 / 시작** | `npm run build` / `npm run start` (Railway `PORT` 자동 사용) |
| **헬스체크** | `GET /api/health` (타임아웃 120초) |
| **재시작 정책** | 실패 시 최대 5회 재시작 |

| 환경변수 | 필수 여부 | 설명 |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | 권장 | Railway 발급 도메인 (`https://xxx.up.railway.app`) |
| `NEXT_PUBLIC_APP_NAME` | 선택 | 기본값 `카워시 가이드` |
| `KAKAO_REST_API_KEY` | 선택 | Kakao Local 검색 사용 시 |
| `NEXT_PUBLIC_IMAGIN_CUSTOMER_KEY` | 선택 | imagin 차량 이미지 사용 시 |

> `PORT`·`NODE_ENV`는 Railway가 자동 주입하므로 직접 설정하지 않습니다. `NEXT_PUBLIC_*` 값은 빌드 시점에 번들에 포함되므로 변경 후 재배포해야 반영됩니다.
