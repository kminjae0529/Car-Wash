'use client';

import { useRef, useState, useSyncExternalStore } from 'react';
import {
  Camera,
  CheckCircle2,
  Droplets,
  ImagePlus,
  Minimize2,
  Palette,
  PictureInPicture2,
  RotateCw,
  Shuffle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ANGLE_LABELS_KO,
  ANGLE_ORDER,
  CarSilhouette360,
} from '@/components/features/CarSilhouette360';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { describeDirtSymptoms } from '@/lib/car-dirt-renderer';
import {
  CAR_COLOR_PRESETS,
  getClientGarageSnapshot,
  getServerGarageSnapshot,
  subscribeGarageStore,
  updateClientGarageState,
  type VehicleGarageState,
} from '@/lib/car-garage-storage';
import {
  analyzeCarPhotoFile,
  createCleanDirtResult,
  createCustomDirtResult,
  createManualDirtResult,
  resizeImageFileToDataUrl,
} from '@/lib/dirt-analyzer';
import type {
  CarAngleId,
  SurfaceMaterialId,
  VehicleModel,
} from '@/types/wash';

export interface MyCarGarageWidgetProps {
  vehicle: VehicleModel;
  materialId: SurfaceMaterialId;
  selectedYearLabel?: string;
  overridePhotoSrc?: string;
  onRecommendMaterial?: (materialId: SurfaceMaterialId) => void;
}

const SHORT_ANGLE_LABELS: Record<CarAngleId, string> = {
  front: '전면',
  right: '우측',
  rear: '후면',
  left: '좌측',
};

const DIRT_PRESETS = [
  { label: '갓 세차함 (0%)', score: 0 },
  { label: '일상 먼지 (35%)', score: 35 },
  { label: '비 온 뒤 진흙·물때 (72%)', score: 72 },
  { label: '장거리 오염 (92%)', score: 92 },
] as const;

export function MyCarGarageWidget({
  vehicle,
  materialId,
  selectedYearLabel,
  overridePhotoSrc,
  onRecommendMaterial,
}: MyCarGarageWidgetProps) {
  const garageState = useSyncExternalStore(
    subscribeGarageStore,
    () => getClientGarageSnapshot(vehicle.id),
    getServerGarageSnapshot,
  );
  const [activeAngle, setActiveAngle] = useState<CarAngleId>('front');
  const [autoSpin, setAutoSpin] = useState(false);
  const [dirtSeed, setDirtSeed] = useState(42);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isFloatingWidgetOpen, setIsFloatingWidgetOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  const dirtInputRef = useRef<HTMLInputElement | null>(null);
  const quickPhotoInputRef = useRef<HTMLInputElement | null>(null);

  const updateGarage = (
    updater: (prev: VehicleGarageState) => VehicleGarageState,
  ) => {
    updateClientGarageState(vehicle.id, updater);
  };

  const selectedColor =
    CAR_COLOR_PRESETS.find((c) => c.id === garageState.colorId) ??
    CAR_COLOR_PRESETS[0]!;

  const uploadedPhotoCount = ANGLE_ORDER.filter((angle) =>
    Boolean(garageState.photos[angle]),
  ).length;

  const handleAnalyzeDirtPhoto = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setIsAnalyzing(true);
    setStatusNotice(null);
    try {
      const [analysis, preview] = await Promise.all([
        analyzeCarPhotoFile(file),
        resizeImageFileToDataUrl(file, 320, 0.7),
      ]);
      updateGarage((prev) => ({
        ...prev,
        dirt: analysis,
        lastDirtPhotoPreview: preview,
      }));
      setStatusNotice(
        `사진 오염도 분석 완료: 오염도 ${analysis.overallDirtScore}% (${analysis.statusLabel}) — 메인 차량에 반영되었습니다.`,
      );
    } catch {
      setStatusNotice('사진을 분석할 수 없습니다. JPG/PNG 이미지를 선택해 주세요.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUploadAnglePhoto = async (
    angle: CarAngleId,
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    try {
      const resized = await resizeImageFileToDataUrl(file, 720, 0.78);
      updateGarage((prev) => ({
        ...prev,
        viewMode: 'photos',
        photos: {
          ...prev.photos,
          [angle]: resized,
        },
      }));
      setActiveAngle(angle);
      setStatusNotice(
        `${SHORT_ANGLE_LABELS[angle]} 사진이 360° 내 차 위젯에 등록되었습니다.`,
      );
    } catch {
      setStatusNotice('사진 등록에 실패했습니다. 다른 이미지를 시도해 주세요.');
    }
  };

  const handleRemoveAnglePhoto = (angle: CarAngleId) => {
    updateGarage((prev) => {
      const nextPhotos = { ...prev.photos };
      delete nextPhotos[angle];
      return {
        ...prev,
        photos: nextPhotos,
      };
    });
  };

  const handleWashComplete = () => {
    updateGarage((prev) => ({
      ...prev,
      dirt: createCleanDirtResult(),
      lastDirtPhotoPreview: undefined,
    }));
    setStatusNotice('세차 완료! 메인화면 내 차가 깨끗한 상태(청결도 100%)로 복원되었습니다.');
  };

  const handleApplyDirtPreset = (score: number) => {
    const nextDirt = createManualDirtResult(score);
    setDirtSeed((prev) => prev + 17);
    updateGarage((prev) => ({
      ...prev,
      dirt: nextDirt,
    }));
    setStatusNotice(
      score === 0
        ? '깨끗한 상태로 초기화되었습니다.'
        : `오염도 ${score}% 상태가 메인화면 내 차에 임의 오염 패턴으로 적용되었습니다.`,
    );
  };

  const handleRandomizeDirtPattern = () => {
    setDirtSeed((prev) => prev + 31);
    const target = dirt.overallDirtScore > 0 ? dirt.overallDirtScore : 65;
    const jitter = (base: number, delta: number) =>
      Math.max(0, Math.min(100, Math.round(base + (Math.random() - 0.5) * delta)));
    updateGarage((prev) => ({
      ...prev,
      dirt: createCustomDirtResult({
        dustLevel: jitter(target, 35),
        mudLevel: jitter(target, 45),
        waterSpotLevel: jitter(target, 40),
        bugLevel: jitter(target * 0.85, 45),
        wheelDustLevel: jitter(target, 35),
      }),
    }));
    setStatusNotice('차량에 새로운 임의 오염 패턴(진흙·먼지·물때·벌레·휠분진)을 적용했습니다.');
  };

  const handleOverallDirtInput = (rawValue: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(rawValue || 0)));
    updateGarage((prev) => ({
      ...prev,
      dirt: createManualDirtResult(clamped),
    }));
  };

  const handleMetricDirtChange = (
    field:
      | 'dustLevel'
      | 'mudLevel'
      | 'waterSpotLevel'
      | 'bugLevel'
      | 'wheelDustLevel',
    rawValue: number,
  ) => {
    const clamped = Math.max(0, Math.min(100, Math.round(rawValue || 0)));
    updateGarage((prev) => ({
      ...prev,
      dirt: createCustomDirtResult({
        dustLevel: prev.dirt.dustLevel,
        mudLevel: prev.dirt.mudLevel,
        waterSpotLevel: prev.dirt.waterSpotLevel,
        bugLevel: prev.dirt.bugLevel,
        wheelDustLevel: prev.dirt.wheelDustLevel,
        [field]: clamped,
      }),
    }));
  };

  const { dirt } = garageState;

  return (
    <>
      <section
        aria-label="내 차 360도 가라지 및 오염도 위젯"
        data-testid="my-car-garage-widget"
      >
        <Card className="overflow-hidden border-slate-200/90 bg-white p-5 sm:p-6">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="info">MY CAR 360° WIDGET</Badge>
                <Badge variant={dirt.overallDirtScore > 50 ? 'warning' : 'success'}>
                  청결도 {dirt.cleanlinessScore}% · {dirt.statusLabel}
                </Badge>
              </div>
              <h2 className="mt-2 text-lg font-extrabold tracking-tight text-slate-950 sm:text-xl">
                {vehicle.brand} {vehicle.modelNameKo}
                {selectedYearLabel ? ` (${selectedYearLabel})` : ''} 내 차 상태 &amp; 360° 위젯
              </h2>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                차량 색상·외형을 맞추거나 본인 차량을 4방면(360°)으로 촬영해 띄우고,
                차량 상태 사진을 찍으면 오염도에 따라 메인화면 내 차가 실제로 더러워집니다.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditorOpen((prev) => !prev)}
                aria-expanded={isEditorOpen}
                data-testid="toggle-car-editor-btn"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  isEditorOpen
                    ? 'border-sky-700 bg-sky-700 text-white shadow-xs'
                    : 'border-sky-300 bg-sky-50 text-sky-950 hover:bg-sky-100'
                }`}
              >
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                {isEditorOpen ? '상태 수정 닫기' : '내 차 상태 수정'}
              </button>
              <button
                type="button"
                onClick={() => setAutoSpin((prev) => !prev)}
                aria-pressed={autoSpin}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  autoSpin
                    ? 'border-sky-600 bg-sky-50 text-sky-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <RotateCw
                  className={`h-3.5 w-3.5 ${autoSpin ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                360° 자동회전
              </button>
              <button
                type="button"
                onClick={() => setIsFloatingWidgetOpen((prev) => !prev)}
                aria-pressed={isFloatingWidgetOpen}
                data-testid="toggle-floating-widget-btn"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  isFloatingWidgetOpen
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <PictureInPicture2 className="h-3.5 w-3.5" aria-hidden="true" />
                {isFloatingWidgetOpen ? '미니 위젯 닫기' : '미니 위젯 띄우기'}
              </button>
            </div>
          </div>

          {statusNotice ? (
            <div
              role="status"
              data-testid="garage-status-notice"
              className="mt-3 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-950"
            >
              {statusNotice}
            </div>
          ) : null}

          {/* Hidden quick photo input for non-OEM / discontinued models */}
          <input
            ref={quickPhotoInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => {
              setIsEditorOpen(true);
              void handleUploadAnglePhoto(activeAngle, e);
            }}
            className="sr-only"
          />

          <div
            className={`mt-5 grid gap-6 ${
              isEditorOpen ? 'lg:grid-cols-12' : 'grid-cols-1'
            }`}
          >
            {/* Left / Center Hero: 360° Interactive Viewer */}
            <div className={`space-y-3 ${isEditorOpen ? 'lg:col-span-7' : ''}`}>
              {/* View mode switcher */}
              <div
                role="tablist"
                aria-label="차량 표시 모드"
                className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={garageState.viewMode === 'model'}
                  data-testid="garage-mode-model"
                  onClick={() =>
                    updateGarage((prev) => ({ ...prev, viewMode: 'model' }))
                  }
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    garageState.viewMode === 'model'
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  실제 차종 360° 사진
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={garageState.viewMode === 'photos'}
                  data-testid="garage-mode-photos"
                  onClick={() =>
                    updateGarage((prev) => ({ ...prev, viewMode: 'photos' }))
                  }
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    garageState.viewMode === 'photos'
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  내 차 4방면 360° 사진 ({uploadedPhotoCount}/4)
                </button>
              </div>

              <CarSilhouette360
                vehicleId={vehicle.id}
                vehicleName={`${vehicle.brand} ${vehicle.modelNameKo}`}
                segment={vehicle.segment}
                color={selectedColor}
                materialId={materialId}
                activeAngle={activeAngle}
                onAngleChange={setActiveAngle}
                viewMode={garageState.viewMode}
                photos={garageState.photos}
                dirt={dirt}
                dirtSeed={dirtSeed}
                overridePhotoSrc={overridePhotoSrc}
                onCarTap={() => setIsEditorOpen((prev) => !prev)}
                onQuickUploadPhoto={() => quickPhotoInputRef.current?.click()}
                isEditorOpen={isEditorOpen}
                autoSpin={autoSpin}
              />

              {/* 4-angle buttons */}
              <div className="grid grid-cols-4 gap-2">
                {ANGLE_ORDER.map((angle) => {
                  const isActive = activeAngle === angle;
                  const hasPhoto = Boolean(garageState.photos[angle]);
                  return (
                    <button
                      key={angle}
                      type="button"
                      data-testid={`angle-btn-${angle}`}
                      onClick={() => setActiveAngle(angle)}
                      className={`rounded-xl border px-2 py-2 text-center text-xs font-bold transition ${
                        isActive
                          ? 'border-sky-600 bg-sky-50 text-sky-950'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{SHORT_ANGLE_LABELS[angle]}</span>
                      {hasPhoto ? (
                        <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {/* Cleanliness progress & dirt breakdown */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-slate-900">
                      현재 차량 오염도: {dirt.overallDirtScore}% ({dirt.statusLabel})
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">{dirt.summary}</p>
                  </div>
                  {dirt.overallDirtScore > 0 ? (
                    <button
                      type="button"
                      onClick={handleWashComplete}
                      data-testid="wash-complete-btn"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      세차 완료 (깨끗하게)
                    </button>
                  ) : null}
                </div>

                <progress
                  value={dirt.overallDirtScore}
                  max={100}
                  aria-label="차량 오염도 진행률"
                  className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full accent-amber-600"
                />

                <div className="mt-3 grid grid-cols-5 gap-1.5 text-center">
                  {[
                    { label: '먼지', val: dirt.dustLevel },
                    { label: '진흙', val: dirt.mudLevel },
                    { label: '물때', val: dirt.waterSpotLevel },
                    { label: '벌레', val: dirt.bugLevel },
                    { label: '휠분진', val: dirt.wheelDustLevel },
                  ].map((metric) => (
                    <div
                      key={metric.label}
                      className="rounded-lg border border-slate-200 bg-white px-1.5 py-1.5"
                    >
                      <p className="text-[10px] font-semibold text-slate-500">
                        {metric.label}
                      </p>
                      <p className="text-xs font-extrabold text-slate-900">
                        {metric.val}%
                      </p>
                    </div>
                  ))}
                </div>

                {/* Detailed visual symptom list showing HOW the car is dirty */}
                {dirt.overallDirtScore > 0 ? (
                  <ul className="mt-3 space-y-1 rounded-xl border border-amber-200/80 bg-amber-50/70 p-2.5 text-[11px] text-amber-950">
                    {describeDirtSymptoms(dirt).map((symptom) => (
                      <li key={symptom.zone} className="flex items-start gap-1.5">
                        <span className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-amber-700" />
                        <span>
                          <strong>{symptom.zone}:</strong> {symptom.description}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2.5">
                  <p className="text-xs font-medium text-slate-700">
                    <strong className="text-slate-900">추천 조치:</strong>{' '}
                    {dirt.recommendedAction}
                  </p>
                  {onRecommendMaterial && dirt.overallDirtScore > 40 ? (
                    <button
                      type="button"
                      onClick={() =>
                        onRecommendMaterial(dirt.recommendedMaterialHint)
                      }
                      className="text-xs font-bold text-sky-700 underline underline-offset-2 hover:text-sky-900"
                    >
                      맞춤 세차용품 바로 보기
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Right: Expandable Car State Editor (opens when tapping the car or button) */}
            {isEditorOpen ? (
              <div
                data-testid="car-state-editor-panel"
                className="space-y-4 lg:col-span-5"
              >
              {/* 1. Vehicle Color Selection */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                    <Palette className="h-4 w-4 text-sky-700" aria-hidden="true" />
                    내 차 외장 색상 선택
                  </h3>
                  <span className="text-xs font-semibold text-slate-600">
                    {selectedColor.nameKo}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {CAR_COLOR_PRESETS.map((preset) => {
                    const isSelected = preset.id === selectedColor.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        data-testid={`color-swatch-${preset.id}`}
                        aria-pressed={isSelected}
                        onClick={() =>
                          updateGarage((prev) => ({
                            ...prev,
                            colorId: preset.id,
                            viewMode: 'model',
                          }))
                        }
                        className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition ${
                          isSelected
                            ? 'border-sky-600 bg-white ring-2 ring-sky-200'
                            : 'border-slate-200 bg-white/80 hover:bg-white'
                        }`}
                      >
                        <span
                          className="h-5 w-5 rounded-full border border-slate-300 shadow-inner"
                          style={{ backgroundColor: preset.hex }}
                          aria-hidden="true"
                        />
                        <span className="line-clamp-1 text-[10px] font-bold text-slate-700">
                          {preset.nameKo.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Car Photo Dirtiness Scanner */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-amber-950">
                  <Droplets className="h-4 w-4 text-amber-700" aria-hidden="true" />
                  내 차 사진 찍고 오염도 반영하기
                </h3>
                <p className="mt-1 text-xs text-amber-900/85">
                  현재 차량 사진을 촬영/업로드하면 먼지·진흙·물때·휠분진을 분석해
                  메인화면 차량이 실제 상태처럼 더러워집니다.
                </p>

                <input
                  ref={dirtInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => void handleAnalyzeDirtPhoto(e)}
                  data-testid="dirt-photo-input"
                  className="sr-only"
                />

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => dirtInputRef.current?.click()}
                    data-testid="dirt-photo-upload-btn"
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-amber-800 disabled:opacity-60"
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    {isAnalyzing
                      ? '사진 오염도 분석 중...'
                      : '차량 사진 촬영 / 업로드'}
                  </button>
                  <button
                    type="button"
                    onClick={handleRandomizeDirtPattern}
                    data-testid="dirt-randomize-btn"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-950 transition hover:bg-amber-100"
                  >
                    <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                    임의 오염 적용
                  </button>
                </div>

                {/* Direct overall dirtiness slider + numeric input */}
                <div className="mt-3 rounded-xl border border-amber-200/90 bg-white/90 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="overall-dirt-slider"
                      className="text-[11px] font-extrabold text-amber-950"
                    >
                      전체 오염도 직접 입력 (0~100%)
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={dirt.overallDirtScore}
                        aria-label="전체 오염도 숫자 입력"
                        data-testid="dirt-overall-number-input"
                        onChange={(e) =>
                          handleOverallDirtInput(Number(e.target.value))
                        }
                        className="w-14 rounded-lg border border-amber-300 bg-white px-2 py-0.5 text-right text-xs font-extrabold text-slate-950"
                      />
                      <span className="text-xs font-bold text-amber-900">%</span>
                    </div>
                  </div>
                  <input
                    id="overall-dirt-slider"
                    type="range"
                    min={0}
                    max={100}
                    value={dirt.overallDirtScore}
                    data-testid="dirt-overall-slider"
                    onChange={(e) =>
                      handleOverallDirtInput(Number(e.target.value))
                    }
                    className="mt-2 h-2 w-full cursor-pointer accent-amber-700"
                  />

                  {/* Per-category fine tuning sliders */}
                  <div className="mt-2.5 grid grid-cols-1 gap-1.5 border-t border-amber-100 pt-2.5">
                    {(
                      [
                        { key: 'dustLevel', label: '먼지', val: dirt.dustLevel },
                        { key: 'mudLevel', label: '진흙 튐', val: dirt.mudLevel },
                        {
                          key: 'waterSpotLevel',
                          label: '물때',
                          val: dirt.waterSpotLevel,
                        },
                        { key: 'bugLevel', label: '벌레자국', val: dirt.bugLevel },
                        {
                          key: 'wheelDustLevel',
                          label: '휠 분진',
                          val: dirt.wheelDustLevel,
                        },
                      ] as const
                    ).map((item) => (
                      <label
                        key={item.key}
                        className="flex items-center gap-2 text-[11px] font-semibold text-slate-700"
                      >
                        <span className="w-12 shrink-0">{item.label}</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={item.val}
                          data-testid={`dirt-slider-${item.key}`}
                          onChange={(e) =>
                            handleMetricDirtChange(
                              item.key,
                              Number(e.target.value),
                            )
                          }
                          className="h-1.5 flex-1 cursor-pointer accent-amber-600"
                        />
                        <span className="w-8 text-right text-[11px] font-bold text-slate-900">
                          {item.val}%
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Quick simulation presets */}
                <div className="mt-2.5">
                  <p className="text-[11px] font-bold text-amber-900/80">
                    빠른 상태 프리셋:
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {DIRT_PRESETS.map((preset) => (
                      <button
                        key={preset.score}
                        type="button"
                        data-testid={`dirt-preset-${preset.score}`}
                        onClick={() => handleApplyDirtPreset(preset.score)}
                        className="rounded-lg border border-amber-300/80 bg-white px-2 py-1 text-[11px] font-semibold text-amber-950 transition hover:bg-amber-100"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 3. 4-Angle 360° Photo Capture Slots */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                    <ImagePlus className="h-4 w-4 text-sky-700" aria-hidden="true" />
                    내 차 4방면 360° 사진 등록
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-600">
                    {uploadedPhotoCount} / 4 등록됨
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-600">
                  전·우·후·좌 4방면을 촬영하면 360° 위젯에서 본인 차량을 직접 돌려볼 수
                  있습니다. (브라우저 로컬 저장)
                </p>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  {ANGLE_ORDER.map((angle) => {
                    const photoUrl = garageState.photos[angle];
                    return (
                      <div
                        key={angle}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-2.5 py-2"
                      >
                        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-xs font-bold text-slate-800">
                          {photoUrl ? (
                            <CheckCircle2
                              className="h-4 w-4 shrink-0 text-emerald-600"
                              aria-hidden="true"
                            />
                          ) : (
                            <Camera
                              className="h-4 w-4 shrink-0 text-slate-400"
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate">
                            {SHORT_ANGLE_LABELS[angle]}{' '}
                            {photoUrl ? '등록됨' : '촬영/선택'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            data-testid={`angle-photo-input-${angle}`}
                            onChange={(e) => void handleUploadAnglePhoto(angle, e)}
                            className="sr-only"
                          />
                        </label>
                        {photoUrl ? (
                          <button
                            type="button"
                            aria-label={`${ANGLE_LABELS_KO[angle]} 사진 삭제`}
                            onClick={() => handleRemoveAnglePhoto(angle)}
                            className="ml-1 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            ) : null}
          </div>
        </Card>
      </section>

      {/* Floating Compact 360° Mini Widget */}
      {isFloatingWidgetOpen ? (
        <aside
          aria-label="내 차 360도 미니 위젯"
          data-testid="floating-car-widget"
          className="fixed right-4 bottom-4 z-50 w-72 rounded-2xl border border-slate-300 bg-white p-3 shadow-2xl sm:w-80"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-slate-950">
                {vehicle.modelNameKo} · 360° 위젯
              </p>
              <p className="text-[11px] font-semibold text-slate-600">
                청결도 {dirt.cleanlinessScore}% ({dirt.statusLabel})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsFloatingWidgetOpen(false)}
              aria-label="미니 위젯 닫기"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <CarSilhouette360
            vehicleId={vehicle.id}
            vehicleName={`${vehicle.brand} ${vehicle.modelNameKo}`}
            segment={vehicle.segment}
            color={selectedColor}
            materialId={materialId}
            activeAngle={activeAngle}
            onAngleChange={setActiveAngle}
            viewMode={garageState.viewMode}
            photos={garageState.photos}
            dirt={dirt}
            dirtSeed={dirtSeed}
            compact
            autoSpin={autoSpin}
          />
          <div className="mt-2 grid grid-cols-4 gap-1">
            {ANGLE_ORDER.map((angle) => (
              <button
                key={angle}
                type="button"
                onClick={() => setActiveAngle(angle)}
                className={`rounded-lg py-1 text-[10px] font-bold ${
                  activeAngle === angle
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {SHORT_ANGLE_LABELS[angle]}
              </button>
            ))}
          </div>
        </aside>
      ) : null}
    </>
  );
}
