# CLAUDE.md — `car_wash_guide` Harness & Loop Quick Reference

이 프로젝트(`car_wash_guide`)의 상세 아키텍처, 하네스 검증 게이트, 루프 엔지니어링 규약은 반드시 [`AGENTS.md`](./AGENTS.md)를 단일 진실 공급원(Single Source of Truth)으로 참조하십시오.

---

## 1. Quick Commands (하네스 실행 명령어)

모든 코드 변경 후 루프를 종료하기 전에 아래 명령어를 실행하여 결정론적 통과(Exit Code `0`)를 확인해야 합니다.

```bash
# 개발 서버 실행
npm run dev

# [필수] 하네스 검증 파이프라인 (순서대로 실행)
npm run typecheck      # TypeScript 엄격 타입 검사 (tsc --noEmit)
npm run lint           # ESLint 정적 분석 (eslint src tests --max-warnings=0)
npm run test:run       # Vitest 단위/통합 테스트 실행
npm run build          # Next.js 프로덕션 & 서버리스 번들 빌드 검증

# [선택/UI 변경 시] E2E 브라우저 검증
npm run test:e2e       # Playwright E2E 테스트 (Chromium)
```

---

## 2. 자율 루프 실행 수칙 (Loop Execution Rules)

1. **One Task per Loop**: 한 번의 루프에서는 하나의 명확한 작업만 수행하고 즉시 하네스 명령어로 검증합니다.
2. **Test-First / Schema-First**:
   - 입출력 및 도메인 데이터는 반드시 `src/types/wash.ts`의 `zod` 스키마로 먼저 정의합니다.
   - 비즈니스 로직 변경 시 `tests/unit/`에 Vitest 검증 케이스를 함께 작성합니다.
3. **No Cheating the Harness**:
   - `any`, `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, `test.skip`으로 검증 게이트를 우회하는 것을 엄격히 금지합니다.
4. **3-Strike Circuit Breaker**:
   - 동일한 빌드/테스트 오류가 3회 연속 반복되면 무작정 재시도하지 말고, 원인 분석과 대안을 정리하여 사용자에게 보고합니다.
5. **README.md 필수 최신화 및 푸시 전 검수 (Always Sync & Proofread README)**:
   - 어떤 기능이든 새로 추가하거나 기존 기능을 수정한 경우, 반드시 `README.md`에도 해당 기능 설명·표·테스트 수치를 함께 수정 또는 추가합니다.
   - GitHub에 `README.md`를 푸시하기 전, 표의 각 칸별 글씨·오탈자·띄어쓰기·열 간격(줄바꿈 깨짐 여부)을 반드시 최종 검수한 뒤 업로드합니다.

---

## 3. 서버리스 핵심 제약사항 (Serverless Constraints)

- **Stateless Compute**: API Route Handlers (`src/app/api/**`) 및 서버 서비스(`src/server/**`) 내부의 가변 전역 변수나 로컬 파일시스템(`fs` write)에 상태를 저장하지 마십시오. 도메인 데이터는 `src/data/*` 불변 모듈을 통해 제공합니다.
- **RSC First**: 기본적으로 React Server Components를 사용하며, 브라우저 API나 상태(`useState`, `useEffect`, 이벤트 핸들러)가 필요한 최소 단위의 하위 컴포넌트(`src/components/features/*`)에만 `'use client'`를 선언하십시오.
- **Type-Safe Env**: `src/` 코드 곳곳에서 `process.env`를 직접 읽지 말고 `src/lib/env.ts`의 `getEnv()`를 통해 검증된 환경변수만 참조하십시오.
- **Standardized API Envelope**: 모든 데이터 API Route Handler는 `src/lib/api-response.ts`를 통해 `{ ok: true, data }` 또는 `{ ok: false, error: { code, message, details? } }` 포맷으로 응답하십시오.
