import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Layers,
  ListOrdered,
  Wrench,
} from 'lucide-react';
import { DilutionCalculator } from '@/components/features/DilutionCalculator';
import { ProductImage } from '@/components/features/ProductImage';
import { ResearchSourceList } from '@/components/features/ResearchSourceList';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import {
  SURFACE_MATERIAL_LABELS,
  VEHICLE_SEGMENT_LABELS,
} from '@/components/ui/labels';
import { cn } from '@/lib/cn';
import { getProductGuideById } from '@/server/usage-guide-service';

export const dynamic = 'force-dynamic';

type ProductRouteParams = Promise<{ id: string }>;

export async function generateMetadata({
  params,
}: {
  params: ProductRouteParams;
}): Promise<Metadata> {
  const { id } = await params;
  const product = getProductGuideById(id);

  if (!product) {
    return {
      title: '제품을 찾을 수 없습니다 | 차량·재질별 세차용품 가이드',
    };
  }

  return {
    title: `${product.nameKo} 활용법·희석 가이드 | 차량·재질별 세차용품 가이드`,
    description: `${product.brand} ${product.nameKo} (${product.name})의 재질 호환성, 기본 사용 순서, 희석 비율 계산기, 도구 조합 및 단계별 상세 가이드`,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: ProductRouteParams;
}) {
  const { id } = await params;
  const product = getProductGuideById(id);

  if (!product) {
    notFound();
  }

  return (
    <main
      id="main-content"
      className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
    >
      <div>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>차량·재질별 세차 가이드 홈으로 돌아가기</span>
        </Link>
      </div>

      <Card as="section" className="space-y-7 border-0 p-0 sm:p-0">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <ProductImage
            src={product.imageUrl}
            alt={`${product.brand} ${product.nameKo} 제품 사진`}
            category={product.category}
            className="h-64 w-full shrink-0 sm:h-72 sm:w-72"
            sizes="(max-width: 640px) 100vw, 288px"
            priority
          />

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info">{product.categoryLabelKo}</Badge>
              <Badge variant="neutral">{product.phLevel}</Badge>
              <Badge variant="accent">
                세차 순서 #{product.usageSummary.sequenceOrder} (
                {product.usageSummary.washStage})
              </Badge>
              <Badge variant="neutral">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />약{' '}
                {product.usageDetail.estimatedMinutes}분 ·{' '}
                {product.usageDetail.difficulty}
              </Badge>
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-600">{product.brand}</p>
              <h1 className="mt-1 break-words text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                {product.nameKo}
              </h1>
              <p className="mt-1 break-words text-sm font-medium text-slate-600">
                {product.name} · 참고 가격대 {product.priceRangeKrw}
              </p>
            </div>

            {product.paintMatchReason ? (
              <p className="rounded-xl border border-transparent bg-sky-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-sky-950 break-words sm:text-sm">
                <span className="font-bold">도장면 맞춤 추천 포인트: </span>
                {product.paintMatchReason}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-700">제품 주요 특징</p>
            <ul className="flex flex-wrap gap-1.5">
              {product.keyFeatures.map((feature, index) => (
                <li key={`${product.id}-feature-${index}`}>
                  <Badge variant="neutral">{feature}</Badge>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-700">
              권장 차량 세그먼트
            </p>
            <ul className="flex flex-wrap gap-1.5">
              {product.suitableVehicleSegments.map((segment) => (
                <li key={`${product.id}-seg-${segment}`}>
                  <Badge variant="info">
                    {VEHICLE_SEGMENT_LABELS[segment]}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Card>

      <section
        aria-labelledby="heading-material-compatibility"
        className="space-y-4"
      >
        <h2
          id="heading-material-compatibility"
          className="text-xl font-bold tracking-tight text-slate-950"
        >
          재질별 호환성 및 사용 금지 경고
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          <Card className="space-y-3">
            <div className="flex items-center gap-2 text-emerald-950">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <h3 className="text-base font-bold">
                적용 가능 재질 ({product.compatibleMaterials.length})
              </h3>
            </div>
            <ul className="space-y-2.5">
              {product.compatibleMaterials.map((entry) => (
                <li
                  key={`${product.id}-compat-${entry.materialId}`}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs leading-relaxed"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-950">
                      {SURFACE_MATERIAL_LABELS[entry.materialId]}
                    </span>
                    <Badge
                      variant={
                        entry.suitability === 'recommended' ? 'success' : 'info'
                      }
                    >
                      {entry.suitability === 'recommended' ? '권장' : '안전'}
                    </Badge>
                  </div>
                  <p className="mt-1.5 break-words text-slate-700">
                    {entry.note}
                  </p>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center gap-2 text-rose-950">
              <AlertOctagon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <h3 className="text-base font-bold">
                비호환 · 주의 필요 재질 ({product.incompatibleMaterials.length})
              </h3>
            </div>
            {product.incompatibleMaterials.length === 0 ? (
              <p className="rounded-xl border border-transparent bg-emerald-50/70 p-3 text-xs leading-relaxed text-emerald-950">
                현재 분류된 8개 주요 재질 중 별도 금지 경고가 등록된 재질이
                없습니다. 그래도 사용 전 희석 비율과 표면 온도를 확인해 주세요.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {product.incompatibleMaterials.map((entry) => (
                  <li
                    key={`${product.id}-incompat-${entry.materialId}`}
                    className={cn(
                      'rounded-xl border p-3 text-xs leading-relaxed',
                      entry.severity === 'critical'
                        ? 'border-transparent bg-rose-50/90 text-rose-950'
                        : 'border-transparent bg-amber-50/80 text-amber-950',
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold">
                        {SURFACE_MATERIAL_LABELS[entry.materialId]}
                      </span>
                      <Badge
                        variant={
                          entry.severity === 'critical' ? 'danger' : 'warning'
                        }
                      >
                        {entry.severity === 'critical'
                          ? '사용 절대 금지'
                          : '사용 주의'}
                      </Badge>
                    </div>
                    <p className="mt-1.5 break-words font-medium">
                      {entry.reason}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </section>

      <section aria-labelledby="heading-detail-summary" className="space-y-4">
        <h2
          id="heading-detail-summary"
          className="text-xl font-bold tracking-tight text-slate-950"
        >
          기본 사용 순서 및 주의사항 (요약 안내)
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          <Card className="space-y-3">
            <div className="flex items-center gap-2">
              <ListOrdered className="h-4 w-4 text-sky-800" aria-hidden="true" />
              <h3 className="text-base font-bold text-slate-950">
                기본 사용 순서 ({product.usageSummary.washStage} ·{' '}
                {product.usageSummary.sequenceOrder}단계)
              </h3>
            </div>
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-800">
              {product.usageSummary.quickSteps.map((step, index) => (
                <li key={`${product.id}-summary-step-${index}`} className="break-words">
                  {step}
                </li>
              ))}
            </ol>
          </Card>

          <Card className="space-y-3 border-transparent bg-amber-50/70">
            <div className="flex items-center gap-2 text-amber-950">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <h3 className="text-base font-bold">핵심 주의사항</h3>
            </div>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-amber-950">
              {product.usageSummary.precautions.map((precaution, index) => (
                <li
                  key={`${product.id}-summary-precaution-${index}`}
                  className="break-words"
                >
                  {precaution}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </section>

      <section aria-labelledby="heading-detail-guide" className="space-y-5">
        <h2
          id="heading-detail-guide"
          className="text-xl font-bold tracking-tight text-slate-950"
        >
          희석 비율 · 도구 조합 · 단계별 상세 가이드
        </h2>

        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-sky-800" aria-hidden="true" />
            <h3 className="text-base font-bold text-slate-950">
              희석 비율 안내 및 실시간 계산기
            </h3>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2">
            {product.usageDetail.dilutionRatios.map((ratio) => (
              <li
                key={`${ratio.method}-${ratio.ratioText}`}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-700"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-950">
                    {ratio.method}
                  </span>
                  <Badge variant="info">{ratio.ratioText}</Badge>
                </div>
                <p className="mt-1.5 break-words">{ratio.note}</p>
              </li>
            ))}
          </ul>

          <DilutionCalculator key={product.id} product={product} />
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-sky-800" aria-hidden="true" />
            <h3 className="text-base font-bold text-slate-950">
              추천 도구 조합
            </h3>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {product.usageDetail.toolCombinations.map((tool, index) => (
              <li
                key={`${product.id}-detail-tool-${index}`}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-bold text-slate-950">{tool.name}</span>
                  <Badge variant="neutral">{tool.role}</Badge>
                </div>
                <p className="mt-1.5 break-words text-xs text-slate-700">
                  {tool.reasonForMaterial}
                </p>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="space-y-3">
          <h3 className="text-base font-bold text-slate-950">
            단계별 상세 사용 가이드
          </h3>
          <ol className="space-y-3">
            {product.usageDetail.stepByStepGuide.map((step) => (
              <li
                key={`${product.id}-detail-step-${step.stepNumber}`}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-sm leading-relaxed"
              >
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-800 text-xs font-bold text-white">
                    {step.stepNumber}
                  </span>
                  <h4 className="font-bold text-slate-950">{step.title}</h4>
                </div>
                <p className="mt-2 break-words text-slate-800">
                  {step.instruction}
                </p>
                {step.tip ? (
                  <p className="mt-2 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-950">
                    <span className="font-bold">TIP:</span> {step.tip}
                  </p>
                ) : null}
                {step.caution ? (
                  <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-950">
                    <span className="font-bold">주의:</span> {step.caution}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </Card>
      </section>

      <Card as="section" className="space-y-3">
        <h2 className="text-lg font-bold text-slate-950">
          제품 제조사 스펙 및 리서치 출처
        </h2>
        <ResearchSourceList sources={product.sources} />
      </Card>
    </main>
  );
}
