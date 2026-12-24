# CarWash Guide — 디자인 토큰 사용 가이드 (TOKENS)

> 기준 파일: `src/styles/tokens.css` (전역 로드: `src/app/globals.css`) · 클래스 병합: `src/lib/cn.ts`  
> 컴포넌트에서 별도 CSS를 import할 필요 없이 바로 Tailwind `cw-*` 유틸리티와 CSS 변수를 사용할 수 있습니다.

---

## 1. 토큰 표

### 1.1 색상 (Colors)
| CSS 변수 | Tailwind 클래스 예시 | 값 | 용도 |
| :--- | :--- | :--- | :--- |
| `--cw-color-bg` | `bg-cw-bg` | `#f8fafc` | 기본 페이지 배경 |
| `--cw-color-surface` | `bg-cw-surface` | `#ffffff` | 카드·패널·모달 표면 |
| `--cw-color-surface-subtle` | `bg-cw-surface-subtle` | `#f1f5f9` | 보조 표면·칩·비활성 탭 배경 |
| `--cw-color-text` | `text-cw-text` | `#020617` | 기본 본문·제목 텍스트 |
| `--cw-color-text-muted` | `text-cw-text-muted` | `#475569` | 보조 설명·라벨 텍스트 |
| `--cw-color-primary` | `bg-cw-primary`, `border-cw-primary` | `#0369a1` | 주요 버튼·강조 테두리 |
| `--cw-color-primary-strong` | `text-cw-primary-strong`, `hover:bg-cw-primary-strong` | `#075985` | 밝은 배경 위 강조 텍스트·호버 |
| `--cw-color-border` | `border-cw-border` | `#e2e8f0` | 기본 카드/입력 경계선 |
| `--cw-color-success` | `bg-cw-success`, `text-cw-success` | `#059669` | 안전·완료 상태 강조 |
| `--cw-color-success-soft` | `bg-cw-success-soft` | `#ecfdf5` | 안전·완료 배지/배너 배경 |
| `--cw-color-warning` | `text-cw-warning`, `border-cw-warning` | `#b45309` | 주의·경고 강조 (WCAG AA) |
| `--cw-color-warning-soft` | `bg-cw-warning-soft` | `#fffbeb` | 주의·경고 배지/배너 배경 |
| `--cw-color-danger` | `bg-cw-danger`, `text-cw-danger` | `#e11d48` | 위험·금지·삭제 강조 |
| `--cw-color-focus` | `outline-cw-focus` | `#0369a1` | 키보드 포커스 링 |

### 1.2 타이포그래피 · 간격 · 모서리 · 그림자 · 모션 · 터치
| 분류 | CSS 변수 | Tailwind 클래스 | 값 | 용도 |
| :--- | :--- | :--- | :--- | :--- |
| **타이포** | `--cw-text-title-{size,line-height}` | `text-cw-title` | `20px / 28px` | 섹션 제목 |
| **타이포** | `--cw-text-body-{size,line-height}` | `text-cw-body` | `14px / 22px` | 기본 본문 |
| **타이포** | `--cw-text-caption-{size,line-height}` | `text-cw-caption` | `12px / 18px` | 캡션·배지·보조 라벨 |
| **간격** | `--cw-space-xs` | `p-cw-xs`, `gap-cw-xs` | `4px` | 최소 요소 간격 |
| **간격** | `--cw-space-sm` | `p-cw-sm`, `gap-cw-sm` | `8px` | 기본 인라인·아이템 간격 |
| **간격** | `--cw-space-md` | `p-cw-md`, `gap-cw-md` | `12px` | 컴팩트 패딩·필터 간격 |
| **간격** | `--cw-space-lg` | `p-cw-lg`, `gap-cw-lg` | `16px` | 카드·섹션 기본 여백 |
| **간격** | `--cw-space-xl` | `p-cw-xl`, `gap-cw-xl` | `24px` | 대형 컨테이너 여백 |
| **모서리** | `--cw-radius-sm` | `rounded-cw-sm` | `6px` | 소형 버튼·입력 |
| **모서리** | `--cw-radius-md` | `rounded-cw-md` | `12px` | 기본 카드·패널 |
| **모서리** | `--cw-radius-lg` | `rounded-cw-lg` | `16px` | 대형 섹션 카드 |
| **모서리** | `--cw-radius-pill` | `rounded-cw-pill` | `999px` | 배지·필 버튼 |
| **그림자** | `--cw-shadow-card` | `shadow-cw-card` | `0 1px 2px rgb(0 0 0 / .05)` | 기본 카드 입체감 |
| **그림자** | `--cw-shadow-floating` | `shadow-cw-floating` | `0 25px 50px -12px rgb(0 0 0 / .25)` | 모달·플로팅 위젯 |
| **모션** | `--cw-motion-fast` / `base` | `duration-(--cw-motion-fast)` / `base` | `120ms` / `240ms` | 호버·패널 전환 |
| **터치** | `--cw-touch-min` | `min-h-(--cw-touch-min) min-w-(--cw-touch-min)` | `44px` | 모바일 최소 터치 영역 |

---

## 2. 사용 예시

```tsx
import { cn } from '@/lib/cn';

// 1) 주요 액션 버튼 (최소 44px 터치 영역 + 모션 토큰)
<button
  type="button"
  className={cn(
    'inline-flex min-h-(--cw-touch-min) items-center justify-center gap-cw-sm',
    'rounded-cw-md bg-cw-primary px-cw-lg text-cw-body font-semibold text-cw-surface',
    'transition-colors duration-(--cw-motion-fast) hover:bg-cw-primary-strong',
  )}
>
  세차 일정 저장
</button>

// 2) 기본 카드
<section className="rounded-cw-lg border border-cw-border bg-cw-surface p-cw-xl shadow-cw-card">
  <h2 className="text-cw-title font-bold text-cw-text">내 차 관리 요약</h2>
  <p className="mt-cw-xs text-cw-body text-cw-text-muted">재질별 안전 용품을 확인하세요.</p>
</section>

// 3) 상태 배지 (안전 / 주의)
<span className="inline-flex items-center rounded-cw-pill bg-cw-success-soft px-cw-md py-cw-xs text-cw-caption font-semibold text-cw-success">
  무광 안전
</span>
<span className="inline-flex items-center rounded-cw-pill bg-cw-warning-soft px-cw-md py-cw-xs text-cw-caption font-semibold text-cw-warning">
  브러시 자동세차 주의
</span>
```

---

## 3. Tailwind 기본 클래스와 섞어 쓸 때 (`cn()` 규칙)

- `src/lib/cn.ts`는 `extendTailwindMerge`로 모든 `cw-*` 그룹을 등록해 두었습니다.
- **타이포 + 색상 동시 사용 안전**: `cn('text-cw-title text-cw-primary')` → 두 클래스 모두 유지됩니다.
- **기본 클래스 덮어쓰기 안전**: `cn('text-sm text-cw-body')` → `text-cw-body`, `cn('p-4 p-cw-lg')` → `p-cw-lg`, `cn('rounded-xl rounded-cw-md')` → `rounded-cw-md`, `cn('shadow-xs shadow-cw-card')` → `shadow-cw-card`처럼 **뒤에 오는 클래스가 우선**합니다.
- **주의**: 간격은 숫자 대신 이름(`xs=4`, `sm=8`, `md=12`, `lg=16`, `xl=24`)을 사용합니다. 기본 Tailwind `p-4`(16px)를 치환할 때는 `p-cw-lg`를 사용하세요.

---

## 4. 마이그레이션 원칙

- **점진적 치환(수정 범위 한정)**: **컴포넌트를 수정하는 작업(T-01~T-09 등)에서만 해당 컴포넌트의 하드코딩 스타일을 `cw-*` 토큰으로 바꿉니다.**
- **전체 일괄 치환 금지**: 관계없는 컴포넌트까지 한 번에 치환하지 않습니다(병렬 PR 충돌 및 회귀 방지).
- **예외 영역**: `src/data/vehicle-colors.ts` 등 차량 OEM 도장 Hex 데이터와 `src/lib/car-paint-recolor.ts`는 디자인 토큰 치환 대상이 아닙니다.
