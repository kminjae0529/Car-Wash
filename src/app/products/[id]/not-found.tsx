import Link from 'next/link';
import { ArrowLeft, SearchX } from 'lucide-react';
import { Card } from '@/components/ui/Card';

export default function ProductNotFoundPage() {
  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-[60vh] max-w-3xl items-center px-4 py-12 sm:px-6"
    >
      <Card as="section" className="w-full space-y-4 p-6 text-center sm:p-8">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
          <SearchX className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
          요청하신 세차용품을 찾을 수 없습니다
        </h1>
        <p className="mx-auto max-w-lg text-sm leading-relaxed text-slate-600">
          제품 식별자가 잘못되었거나 현재 카탈로그에 등록되지 않은 용품입니다.
          메인 가이드 화면으로 돌아가 차량과 재질에 맞는 추천 용품을 확인해
          주세요.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-900"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>가이드 홈으로 돌아가기</span>
          </Link>
        </div>
      </Card>
    </main>
  );
}
