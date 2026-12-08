# AGENTS.md — Harness & Loop Engineering Specification (`car_wash_guide`)

> **Project**: `car_wash_guide` (차량별·재질별 세차용품 추천, 활용법 가이드, 동일 차량 사용자 인기 순위 웹 애플리케이션)  
> **Project Type**: Full-Stack Stateless Serverless Web Application  
> **Primary Stack**: Next.js (App Router) · React 19 · TypeScript (`strict`, `noUncheckedIndexedAccess`) · Tailwind CSS v4 · Zod v3 · Vitest · Playwright  
> **Engineering Paradigm**: Harness Engineering (결정론적 검증 게이트) + Loop Engineering (자율 반복 실행 루프)

---

## 1. 핵심 철학 (Core Philosophy)

이 프로젝트는 **하네스 엔지니어링(Harness Engineering)**과 **루프 엔지니어링(Loop Engineering)**을 결합하여 에이전트가 자기 검증(Self-Verification)과 자기 수정(Self-Correction)을 통해 프로덕션 수준의 서버리스 웹 애플리케이션을 구축하도록 설계되었습니다.

1. **신뢰하되 하네스로 검증한다 (Trust, but Verify via Harness)**: 코드 생성 결과는 오직 결정론적 피드백(타입체크, 린트, 테스트, 빌드, E2E 성공 여부)으로만 완료를 판정합니다.
2. **작은 단위의 원자적 루프 (Atomic Iteration Loops)**: 한 번의 루프 이터레이션에서는 단일 기능 또는 단일 버그만 해결하며, 검증 게이트 통과 후에만 다음 단계로 전진합니다.
3. **서버리스 무상태성 및 제약 준수 (Serverless-First Constraints)**: 모든 API Route Handlers, Server Components, 서비스 모듈은 무상태(Stateless), 불변 도메인 데이터(`src/data/*`), 콜드 스타트 최소화, 실행 시간/메모리 제약을 엄격히 준수합니다.

---

## 2. 기술 스택 및 아키텍처 기준 (Architecture & Tech Stack)

| 계층 | 기술 선택 | 서버리스 아키텍처 규칙 |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router, React Server Components) | 기본 서버 컴포넌트(RSC) 우선 사용, 인터랙션이 필요한 말단 컴포넌트만 `'use client'` 분리 |
| **Language** | TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) | `any` 타입 금지, 입출력 경계 및 도메인 데이터에는 반드시 `zod` 스키마(`src/types/wash.ts`) 검증 적용 |
| **Compute** | Vercel / Serverless Node.js Runtime | 로컬 파일시스템 영구 쓰기 금지(`fs` write 금지), 요청 간 인메모리 가변 전역 상태 의존 금지 |
| **Data** | Curated Immutable TypeScript Modules (`src/data/*`) | 웹 리서치 기반 `vehicles`, `materials`, `products`, `rankings` 불변 모듈 + `src/server/*` 순수 서비스 계층 |
| **Styling & UI** | Tailwind CSS v4 + `lucide-react` | 반응형 디자인 및 웹 접근성(WCAG AA / 시맨틱 태그 / 키보드 내비게이션) 준수 |
| **Testing** | Vitest (Unit/Integration) + Playwright (E2E) | 스키마·서비스·API 로직은 Vitest, 핵심 사용자 플로우는 Playwright로 검증 |

### 디렉토리 구조 컨벤션
```text
.
├── AGENTS.md                 # 에이전트 하네스 & 루프 마스터 규칙
├── CLAUDE.md                 # 에이전트 진입점 및 빠른 실행 가이드
├── src/
│   ├── app/                  # Next.js App Router (페이지, 레이아웃, API Route Handlers)
│   ├── components/           # UI 컴포넌트 (ui/: 원자 컴포넌트, features/: 도메인 컴포넌트)
│   ├── data/                 # 불변 도메인 데이터셋 (vehicles, materials, products, rankings)
│   ├── lib/                  # 환경변수 검증(env.ts), 스타일 유틸(cn.ts), API 응답(api-response.ts)
│   ├── server/               # 서버 전용 순수 비즈니스 로직 (catalog, recommendation, usage-guide, ranking)
│   └── types/                # 공유 TypeScript 인터페이스 및 Zod 스키마 (wash.ts)
└── tests/
    ├── unit/                 # Vitest 단위/통합 테스트
    └── e2e/                  # Playwright 브라우저 E2E 테스트
```

---

## 3. 하네스 엔지니어링 (Harness Engineering Gates)

에이전트가 작성하거나 수정한 모든 코드는 아래 **5단계 결정론적 검증 파이프라인(Verification Gates)**을 순서대로 통과해야 합니다. 어느 단계에서든 실패 시 즉시 출력을 분석하고 루프 내에서 수정합니다.

### 표준 검증 명령어 (Verification Commands)
```bash
# Gate 1: 정적 타입 검증 (Type Check)
npm run typecheck          # tsc --noEmit

# Gate 2: 코드 스타일 및 정적 분석 (Lint)
npm run lint               # eslint src tests --max-warnings=0

# Gate 3: 단위 및 통합 테스트 (Unit & Integration Tests)
npm run test:run           # vitest run

# Gate 4: 프로덕션 및 서버리스 번들 빌드 검증 (Production Build)
npm run build              # next build

# Gate 5: 주요 사용자 플로우 E2E 검증 (UI/라우트 변경 시)
npm run test:e2e           # playwright test
```

### 서버리스 전용 하네스 체크리스트 (Serverless Guardrails)
- [ ] **환경변수 검증**: `src/` 내 `process.env.*` 직접 참조 대신 `src/lib/env.ts`의 Zod 검증 객체(`getEnv()`)만 사용하는가?
- [ ] **무상태성(Statelessness)**: 요청 간 공유되는 전역 가변 변수(In-memory cache/state)나 런타임 파일시스템 쓰기에 비즈니스 정합성을 의존하지 않는가?
- [ ] **입력 검증 및 에러 경계**: 모든 Route Handler(`src/app/api/**/route.ts`)가 Zod로 입력을 검증하고, `src/lib/api-response.ts`의 표준 JSON 응답(`{ ok: true, data }` / `{ ok: false, error }`)과 상태 코드를 반환하는가?
- [ ] **번들 사이즈 & 콜드 스타트**: 클라이언트 및 Edge 런타임에 불필요한 대형 Node.js 전용 패키지가 포함되지 않았는가?
- [ ] **외부 호출 타임아웃**: 외부 API 호출 시 `AbortSignal.timeout()` 등 명시적 타임아웃과 실패 처리가 구현되어 있는가?

---

## 4. 루프 엔지니어링 프로토콜 (Loop Engineering Protocol)

에이전트는 작업을 수행할 때 아래 **5단계 자율 루프(Autonomous Execution Loop)**를 엄격히 따릅니다.

```text
[1. Orient & Scope] ──> [2. Red / Spec] ──> [3. Implement] ──> [4. Harness Gate] ──> [5. Commit / Next]
                                                  ▲                    │
                                                  └── [Self-Correct] ◄─┘ (실패 시)
```

### Phase 1: Orient & Scope (컨텍스트 파악 및 단일 목표 설정)
- 현재 작업 상태와 목표를 확인하고, **이번 루프에서 해결할 단 하나의 원자적 작업(Atomic Task)**만 선택합니다.
- 기존 코드 패턴과 `src/types/wash.ts` 스키마를 먼저 탐색하여 중복 구현을 방지합니다.

### Phase 2: Red / Spec (실패하는 테스트 또는 검증 기준 먼저 정의)
- 새로운 기능이나 버그 수정 시, 기대 동작을 검증하는 단위 테스트(Vitest) 또는 입출력 스키마(Zod)를 먼저 작성합니다.

### Phase 3: Implement (최소 침습적 구현)
- 아키텍처 컨벤션과 서버리스 제약사항을 준수하며 코드를 작성합니다.
- 요청받지 않은 과도한 추상화(Over-engineering)나 범위 외 파일 수정을 금지합니다.

### Phase 4: Harness Gate & Self-Correction (하네스 검증 및 자기 수정)
- `typecheck` -> `lint` -> `test:run` -> `build` 순서로 하네스 게이트를 실행합니다.
- 실패 시 에러 로그의 근본 원인(Root Cause)을 파악하여 수정합니다.
- **절대 금지 (Anti-Cheating Rules)**:
  - 테스트를 통과시키기 위해 기존 테스트를 삭제하거나 `.skip` 처리하지 마십시오.
  - 타입 에러를 숨기기 위해 `@ts-ignore`, `@ts-expect-error`, `as any`를 남발하지 마십시오.
  - ESLint 규칙을 우회하기 위해 무분별한 `eslint-disable` 주석을 추가하지 마십시오.

### Phase 5: Circuit Breaker & Exit Condition (서킷 브레이커 및 종료 조건)
- **루프 종료 조건(Definition of Done)**:
  1. 목표한 기능/수정이 요구사항을 모두 충족함
  2. 모든 하네스 검증 게이트(`typecheck`, `lint`, `test:run`, `build`)가 에러/경고 `0`으로 통과함
  3. **README.md 필수 동기화 및 푸시 전 검수**: 기능을 새로 추가하거나 기존 기능을 수정한 경우, 반드시 `README.md`에도 변경·추가된 기능 설명, 표, 테스트 수치를 함께 수정·추가하여 최신화하며, GitHub 푸시 전에 표의 각 칸별 글씨·오탈자·띄어쓰기·열 간격(줄바꿈 깨짐 여부)을 반드시 검수한 뒤 업로드함
  4. 작업 결과 및 다음 단계가 명확히 기록됨
- **서킷 브레이커(Circuit Breaker)**:
  - 동일한 에러가 **3회 연속** 수정 시도 후에도 해결되지 않거나, 외부 API 키/인프라 권한/기획 의사결정이 필요한 경우 루프를 즉시 일시 정지하고 사용자에게:
    1) 시도한 접근법 요약
    2) 정확한 실패 로그 및 근본 원인
    3) 해결을 위한 선택지 2~3가지
    를 보고합니다.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
