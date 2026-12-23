'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Gauge,
  Palette,
  RotateCw,
  Sun,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { Video360TurntableBuilder } from '@/components/features/Video360TurntableBuilder';
import { updateClientGarageState } from '@/lib/car-garage-storage';
import {
  analyzeUploaded360Video,
  evaluateVideo360Metrics,
  type QualityGrade,
  type Video360AnalysisResult,
} from '@/lib/video-360-analyzer';
import type { VehicleModel } from '@/types/wash';

export interface Video360CaptureModalProps {
  vehicle: VehicleModel;
  isOpen: boolean;
  onClose: () => void;
  /** Catalog vehicles. When set, the video registers a car that is not in the list */
  unlistedFrom?: readonly VehicleModel[];
  onSaved?: (vehicleId: string) => void;
}

const CAPTURE_RULES = [
  {
    icon: Sun,
    title: '1. 밝기 · 조명 균일성',
    desc: '강한 역광·직사광선이나 어두운 지하주차장을 피하고, 흐린 야외 또는 밝은 세차장 조명 아래서 촬영하세요.',
  },
  {
    icon: Palette,
    title: '2. 채도 · 필터 OFF',
    desc: '카메라 보정 필터·야간 모드를 끄고 차량 도장 본연의 색감이 왜곡되지 않게 촬영하세요.',
  },
  {
    icon: Gauge,
    title: '3. 촬영 속도 (1바퀴 12~20초)',
    desc: '너무 빨리 돌면 모션 블러가 생깁니다. 일정한 걸음 속도로 천천히 한 바퀴를 완주하세요.',
  },
  {
    icon: RotateCw,
    title: '4. 4구간 누락 방지 (전면 → 우측 → 후면 → 좌측)',
    desc: '차량과 2.5~3.5m 거리를 유지한 채 0°~360° 전 구간이 끊기지 않게 프레임에 담아 주세요.',
  },
] as const;

function gradeBadgeClass(grade: QualityGrade): string {
  if (grade === 'good') return 'bg-emerald-100 text-emerald-900 border-emerald-200';
  if (grade === 'warn') return 'bg-amber-100 text-amber-950 border-amber-200';
  return 'bg-rose-100 text-rose-900 border-rose-200';
}

function gradeLabel(grade: QualityGrade): string {
  if (grade === 'good') return '적정';
  if (grade === 'warn') return '보완 권장';
  return '재촬영 필요';
}

export function Video360CaptureModal({
  vehicle,
  isOpen,
  onClose,
  unlistedFrom,
  onSaved,
}: Video360CaptureModalProps) {
  const [step, setStep] = useState<'rules' | 'capture'>('rules');
  const [rulesChecked, setRulesChecked] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<Video360AnalysisResult | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleVideoFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setIsAnalyzing(true);
    setVideoFile(null);
    setErrorMsg(null);
    setAppliedNotice(null);
    try {
      const res = await analyzeUploaded360Video(file);
      setAnalysis(res);
      setVideoFile(file);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : '동영상 품질 분석 중 오류가 발생했습니다.',
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRunSampleDemo = () => {
    setVideoFile(null);
    setErrorMsg(null);
    setAppliedNotice(null);
    // Realistic sample: front/right/left are crisp & balanced, rear sector is too dark & fast
    const sample = evaluateVideo360Metrics(14.8, [
      { brightness: 56, saturation: 28, sharpness: 52, motionDelta: 20, previewDataUrl: '' },
      { brightness: 58, saturation: 30, sharpness: 55, motionDelta: 22, previewDataUrl: '' },
      { brightness: 55, saturation: 29, sharpness: 48, motionDelta: 24, previewDataUrl: '' },
      { brightness: 54, saturation: 27, sharpness: 46, motionDelta: 26, previewDataUrl: '' },
      { brightness: 57, saturation: 31, sharpness: 50, motionDelta: 23, previewDataUrl: '' },
      { brightness: 52, saturation: 26, sharpness: 44, motionDelta: 28, previewDataUrl: '' },
      { brightness: 24, saturation: 18, sharpness: 12, motionDelta: 74, previewDataUrl: '' },
      { brightness: 22, saturation: 16, sharpness: 11, motionDelta: 78, previewDataUrl: '' },
      { brightness: 26, saturation: 19, sharpness: 14, motionDelta: 69, previewDataUrl: '' },
      { brightness: 54, saturation: 29, sharpness: 49, motionDelta: 21, previewDataUrl: '' },
      { brightness: 56, saturation: 30, sharpness: 53, motionDelta: 19, previewDataUrl: '' },
      { brightness: 55, saturation: 28, sharpness: 51, motionDelta: 22, previewDataUrl: '' },
    ]);
    setAnalysis(sample);
  };

  const handleApplyExtractedPhotos = () => {
    if (!analysis || Object.keys(analysis.extractedPhotos).length === 0) return;
    updateClientGarageState(vehicle.id, (prev) => ({
      ...prev,
      photos: {
        ...prev.photos,
        ...analysis.extractedPhotos,
      },
      viewMode: 'photos',
    }));
    setAppliedNotice(
      `"${vehicle.brand} ${vehicle.modelNameKo}" 360° 내 차 사진 뷰어에 추출된 4방면 프레임이 적용되었습니다!`,
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="내 차 360도 동영상 촬영 안내 및 품질 분석"
      data-testid="video-360-capture-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-sky-700">
              360° 영상 촬영 가이드
            </p>
            <h3 className="mt-1 text-base font-bold text-slate-950 sm:text-lg">
              {unlistedFrom
                ? '목록에 없는 차를 영상으로 등록하기'
                : `내 차 영상으로 360° 회전 차량 만들기 (${vehicle.modelNameKo})`}
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              차 주위를 한 바퀴 도는 영상을 올리면 배경을 지우고 드래그로 회전하는 360° 차량으로 바꿔 드립니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="360도 촬영 가이드 닫기"
            className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="mt-4 flex items-center gap-2 text-xs font-bold">
          <span
            className={`rounded-full px-3 py-1 ${
              step === 'rules'
                ? 'bg-slate-950 text-white'
                : 'bg-emerald-100 text-emerald-900'
            }`}
          >
            1단계 · 촬영 전 안내 규칙
          </span>
          <span className="text-slate-400">→</span>
          <span
            className={`rounded-full px-3 py-1 ${
              step === 'capture'
                ? 'bg-sky-700 text-white'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            2단계 · 동영상 촬영 / 업로드 &amp; 품질 진단
          </span>
        </div>

        {step === 'rules' ? (
          <div className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {CAPTURE_RULES.map((rule) => {
                const Icon = rule.icon;
                return (
                  <div
                    key={rule.title}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-950">
                      <Icon className="h-4 w-4 text-sky-700" aria-hidden="true" />
                      <span>{rule.title}</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {rule.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-transparent bg-sky-50/70 px-4 py-3 text-xs font-bold text-sky-950">
              <input
                type="checkbox"
                checked={rulesChecked}
                onChange={(e) => setRulesChecked(e.target.checked)}
                data-testid="video-rules-agree-checkbox"
                className="h-4 w-4 rounded border-sky-400 accent-sky-700"
              />
              <span>
                위 4가지 촬영 안내 규칙(밝기 · 채도 · 속도 · 4구간 완주)을 확인했습니다.
              </span>
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={!rulesChecked}
                onClick={() => setStep('capture')}
                data-testid="video-rules-proceed-btn"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Video className="h-4 w-4" aria-hidden="true" />
                규칙 확인 완료 · 동영상 촬영/업로드 시작
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              aria-label="차량 360도 동영상 파일 선택"
              onChange={(e) => void handleVideoFileChange(e)}
              className="hidden"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-transparent bg-sky-50/50 p-4">
              <div>
                <p className="text-xs font-bold text-slate-950">
                  차량 주변 360° 동영상 선택 또는 바로 촬영
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  MP4 · MOV · WebM 지원 · 100% 브라우저 로컬 분석(서버 전송 없음)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => fileInputRef.current?.click()}
                  data-testid="video-upload-trigger-btn"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-700 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-sky-800 disabled:opacity-60"
                >
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  {isAnalyzing ? '프레임 품질 분석 중...' : '동영상 촬영 / 업로드'}
                </button>
                <button
                  type="button"
                  onClick={handleRunSampleDemo}
                  data-testid="video-sample-demo-btn"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  분석 결과 샘플 체험
                </button>
              </div>
            </div>

            {errorMsg ? (
              <p
                role="alert"
                className="rounded-xl border border-transparent bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-900"
              >
                {errorMsg}
              </p>
            ) : null}

            {analysis ? (
              <div className="space-y-3" data-testid="video-analysis-report">
                {videoFile ? (
                  <Video360TurntableBuilder
                    key={`${videoFile.name}:${videoFile.size}:${videoFile.lastModified}`}
                    file={videoFile}
                    durationSec={analysis.durationSec}
                    vehicle={vehicle}
                    unlistedFrom={unlistedFrom}
                    onSaved={(vehicleId) => {
                      setVideoFile(null);
                      setAnalysis(null);
                      onSaved?.(vehicleId);
                      onClose();
                    }}
                  />
                ) : null}

                {/* 3 Core Metrics: Brightness / Saturation / Speed */}
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500">밝기 (Brightness)</span>
                      <span className={`rounded-md border px-1.5 py-0.5 text-[11px] font-bold ${gradeBadgeClass(analysis.brightnessGrade)}`}>
                        {gradeLabel(analysis.brightnessGrade)}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-950">
                      {analysis.brightnessScore}%
                    </p>
                    <p className="mt-1 text-xs leading-snug text-slate-600">
                      {analysis.brightnessFeedback}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500">채도 (Saturation)</span>
                      <span className={`rounded-md border px-1.5 py-0.5 text-[11px] font-bold ${gradeBadgeClass(analysis.saturationGrade)}`}>
                        {gradeLabel(analysis.saturationGrade)}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-950">
                      {analysis.saturationScore}%
                    </p>
                    <p className="mt-1 text-xs leading-snug text-slate-600">
                      {analysis.saturationFeedback}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500">촬영 속도 (Speed)</span>
                      <span className={`rounded-md border px-1.5 py-0.5 text-[11px] font-bold ${gradeBadgeClass(analysis.speedGrade)}`}>
                        {gradeLabel(analysis.speedGrade)}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-950">
                      {analysis.durationSec.toFixed(1)}초
                    </p>
                    <p className="mt-1 text-xs leading-snug text-slate-600">
                      {analysis.speedFeedback}
                    </p>
                  </div>
                </div>

                {/* Missing / Weak Sectors Breakdown */}
                <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-950">
                      360° 구간별 촬영 완성도 (더 찍어야 하는 구간 확인)
                    </p>
                    <span className="rounded-full bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                      종합 점수 {analysis.overallScore}점
                    </span>
                  </div>

                  <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                    {analysis.sectors.map((sec) => (
                      <div
                        key={sec.angle}
                        className={`rounded-xl border p-2.5 ${
                          sec.needsMoreCapture
                            ? 'border-transparent bg-rose-50/70'
                            : 'border-transparent bg-emerald-50/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-slate-950">
                            {sec.labelKo}
                          </span>
                          <span className="font-mono text-[11px] font-bold text-slate-500">
                            {sec.degreeRange}
                          </span>
                        </div>
                        <p
                          className={`mt-1 flex items-start gap-1 text-xs font-semibold ${
                            sec.needsMoreCapture ? 'text-rose-900' : 'text-emerald-900'
                          }`}
                        >
                          {sec.needsMoreCapture ? (
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                          ) : (
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          )}
                          <span>{sec.reasonKo}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {appliedNotice ? (
                  <p className="rounded-xl border border-transparent bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900">
                    {appliedNotice}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep('rules')}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    ← 촬영 규칙 다시 보기
                  </button>
                  {!unlistedFrom &&
                  Object.keys(analysis.extractedPhotos).length > 0 ? (
                    <button
                      type="button"
                      onClick={handleApplyExtractedPhotos}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                    >
                      추출된 4방면 사진 내 차 360° 뷰어에 적용
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
