import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#f8fafc',
};

export const metadata: Metadata = {
  title: '차량·재질별 세차용품 가이드',
  description:
    '차종과 내·외장 재질(유광·무광·PPF·가죽 등)에 맞는 세차용품 추천, 희석 비율 및 단계별 활용법 가이드, 동일 차량 사용자 인기 순위 웹 애플리케이션',
  applicationName: '차량·재질별 세차용품 가이드',
  openGraph: {
    title: '차량·재질별 세차용품 가이드',
    description:
      '차량별·재질별 세차용품 추천, 희석 비율·도구 조합·단계별 가이드, 동일 차량 오너 인기 순위를 한곳에서 확인하세요.',
    type: 'website',
    locale: 'ko_KR',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 antialiased selection:bg-sky-500/15 selection:text-sky-800">
        <a href="#main-content" className="skip-link">
          본문으로 건너뛰기
        </a>

        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg px-1 py-1 text-base font-bold tracking-tight text-slate-900 hover:text-sky-800"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-sky-700 text-xs font-extrabold text-white">
                CW
              </span>
              <span>차량·재질별 세차 가이드</span>
            </Link>

            <nav aria-label="주요 메뉴">
              <ul className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-700">
                <li>
                  <Link
                    href="/#recommendations-section"
                    className="inline-flex min-h-11 items-center rounded-lg px-2.5 py-2 hover:bg-slate-100 hover:text-slate-950"
                  >
                    맞춤 추천
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#usage-guide-section"
                    className="inline-flex min-h-11 items-center rounded-lg px-2.5 py-2 hover:bg-slate-100 hover:text-slate-950"
                  >
                    활용법 가이드
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#rankings-section"
                    className="inline-flex min-h-11 items-center rounded-lg px-2.5 py-2 hover:bg-slate-100 hover:text-slate-950"
                  >
                    인기 순위
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </header>

        {children}

        <footer className="mt-12 border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs leading-relaxed text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <p className="font-medium text-slate-700">
              차량·재질별 세차용품 가이드 · 제조사 스펙 및 커뮤니티 검증 기반 디테일링 레퍼런스
            </p>
            <p>실제 시공 전 차량 제조사 매뉴얼 및 용품 라벨의 희석 비율·주의사항을 함께 확인하세요.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
