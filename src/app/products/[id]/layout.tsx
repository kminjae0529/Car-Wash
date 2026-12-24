import Link from 'next/link';
import { Droplets } from 'lucide-react';

export default function ProductLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg py-1"
            aria-label="세차 가이드 홈으로"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-white">
              <Droplets className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <span className="text-[17px] font-bold tracking-tight text-slate-950">
              세차 가이드
            </span>
          </Link>
        </div>
      </header>
      {children}
    </>
  );
}
