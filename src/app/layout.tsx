import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import './garage.css';

const pretendard = localFont({
  src: '../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2',
  display: 'swap',
  weight: '45 920',
  variable: '--font-pretendard',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#ffffff',
};

export const metadata: Metadata = {
  title: '세차 가이드 — 내 차에 맞는 세차용품과 관리법',
  description:
    '차종과 내·외장 재질(유광·무광·PPF·가죽 등)에 맞는 세차용품 추천, 희석 비율 및 단계별 활용법 가이드, 동일 차량 사용자 인기 순위 웹 애플리케이션',
  applicationName: '세차 가이드',
  appleWebApp: { capable: true, title: '카워시가이드', statusBarStyle: 'default' },
  openGraph: {
    title: '세차 가이드 — 내 차에 맞는 세차용품과 관리법',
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
    <html lang="ko" className={pretendard.variable}>
      <body className="min-h-screen bg-white text-slate-900 antialiased selection:bg-orange-100">
        <a href="#main-content" className="skip-link">
          본문으로 건너뛰기
        </a>

        {children}

        <footer className="mt-16 border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-1.5 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <p className="font-semibold text-slate-700">세차 가이드</p>
            <p>시공 전 차량 매뉴얼과 용품 라벨의 희석 비율·주의사항을 함께 확인하세요.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
