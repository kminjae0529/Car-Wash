'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Check, RotateCw, X } from 'lucide-react';
import { VEHICLE_SEGMENT_LABELS } from '@/components/ui/labels';
import { getKoreanAngleLabel } from '@/data/vehicle-photos';
import { saveUserTurntable } from '@/lib/user-turntable-storage';
import { videoPositionToDegree } from '@/lib/video-turntable';
import {
  VIDEO_TURNTABLE_FRAME_COUNT,
  buildTurntableFromVideo,
  type VideoTurntableResult,
} from '@/lib/video-turntable-builder';
import {
  VEHICLE_SEGMENTS,
  VehicleSegmentSchema,
  type VehicleModel,
  type VehicleSegment,
} from '@/types/wash';

export interface Video360TurntableBuilderProps {
  file: File;
  durationSec: number;
  vehicle: VehicleModel;
  /** Set when registering a car that is not in the catalog */
  unlistedFrom?: readonly VehicleModel[];
  onSaved: (vehicleId: string) => void;
}

interface PreviewFrame {
  position: number;
  image: Blob;
  src: string;
}

const FIELD_CLASS =
  'mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900';

export function Video360TurntableBuilder({
  file,
  durationSec,
  vehicle,
  unlistedFrom,
  onSaved,
}: Video360TurntableBuilderProps) {
  const fieldId = useId();
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(durationSec);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    build: VideoTurntableResult;
    frames: PreviewFrame[];
  } | null>(null);
  /** Frames after the front, so moving the slider right always walks around the car */
  const [previewOffset, setPreviewOffset] = useState(0);
  const [frontPosition, setFrontPosition] = useState(0);
  const [spinDirection, setSpinDirection] = useState<1 | -1 | null>(
    null,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [brand, setBrand] = useState('');
  const [modelName, setModelName] = useState('');
  const [segment, setSegment] = useState<VehicleSegment>('sedan');
  const abortRef = useRef<AbortController | null>(null);

  const clipRef = useRef<HTMLVideoElement | null>(null);
  const isClipShown = result === null;
  useEffect(() => {
    const clip = clipRef.current;
    if (!isClipShown || !clip) return;
    const url = URL.createObjectURL(file);
    clip.src = url;
    return () => {
      clip.removeAttribute('src');
      URL.revokeObjectURL(url);
    };
  }, [file, isClipShown]);

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => {
    const frames = result?.frames ?? [];
    return () => {
      for (const frame of frames) URL.revokeObjectURL(frame.src);
    };
  }, [result]);

  const isUnlisted = unlistedFrom !== undefined;
  const isNamed =
    !isUnlisted || (brand.trim().length > 0 && modelName.trim().length > 0);
  const isBuilding = progress !== null;

  const showClipAt = (timeSec: number) => {
    if (clipRef.current) clipRef.current.currentTime = timeSec;
  };

  const handleBuild = async () => {
    const controller = new AbortController();
    abortRef.current = controller;
    setError(null);
    setResult(null);
    setProgress(0);
    try {
      const build = await buildTurntableFromVideo(file, {
        startSec,
        endSec,
        signal: controller.signal,
        onProgress: (done) => setProgress(done),
      });
      if (controller.signal.aborted) return;
      setResult({
        build,
        frames: build.frames.map((frame) => ({
          ...frame,
          src: URL.createObjectURL(frame.image),
        })),
      });
      setPreviewOffset(0);
      setFrontPosition(build.frontPosition);
      setSpinDirection(null);
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(
          err instanceof Error
            ? err.message
            : '영상을 변환하는 중 오류가 발생했습니다.',
        );
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setProgress(null);
      }
    }
  };

  const handleSave = async () => {
    if (!result || spinDirection === null) return;
    setIsSaving(true);
    setError(null);
    const vehicleId = isUnlisted ? `my-car-${Date.now()}` : vehicle.id;
    const reference =
      unlistedFrom?.find((item) => item.segment === segment) ?? vehicle;
    try {
      await saveUserTurntable({
        vehicleId,
        createdAt: new Date().toISOString(),
        frontPosition,
        spinDirection,
        paintHex: result.build.paintHex,
        frames: result.build.frames,
        partDirt: result.build.partDirt ?? undefined,
        customVehicle: isUnlisted
          ? {
              id: vehicleId,
              brand: brand.trim(),
              modelNameKo: modelName.trim(),
              segment,
              referenceVehicleId: reference.id,
            }
          : undefined,
      });
      onSaved(vehicleId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : '저장하는 중 오류가 발생했습니다.',
      );
      setIsSaving(false);
    }
  };

  const previewFrames = result?.frames ?? [];
  const frontIndex = Math.max(
    0,
    previewFrames.findIndex((frame) => frame.position === frontPosition),
  );
  const previewFrame =
    previewFrames[(frontIndex + previewOffset) % Math.max(1, previewFrames.length)];
  const previewDegree = previewFrame
    ? videoPositionToDegree(
        previewFrame.position,
        frontPosition,
        spinDirection ?? 1,
      )
    : 0;
  const previewLabel =
    spinDirection === null && previewDegree % 180 !== 0
      ? '옆면'
      : getKoreanAngleLabel(previewDegree);

  return (
    <section
      aria-label="360도 회전 차량 만들기"
      data-testid="video-turntable-builder"
      className="rounded-2xl border border-slate-200 bg-white p-3.5"
    >
      <h4 className="text-sm font-bold text-slate-950">
        이 영상으로 360° 회전 차량 만들기
      </h4>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">
        한 바퀴를 {VIDEO_TURNTABLE_FRAME_COUNT}장면으로 나눠 배경을 지우고 차의 크기와 바닥 높이를 맞춥니다. 영상과 결과는 이 브라우저에만 저장됩니다. 처음 한 번은 배경을 지우는 모델(약 8MB)을 내려받습니다.
      </p>

      {!result ? (
        <>
          <div className="mt-3 grid items-center gap-3 sm:grid-cols-2">
            <video
              ref={clipRef}
              muted
              playsInline
              preload="auto"
              aria-label="올린 영상 미리보기"
              className="aspect-video w-full rounded-xl bg-slate-900 object-contain"
            />
            <div className="space-y-3 text-xs font-semibold text-slate-700">
              <p className="font-medium text-slate-600">
                영상에서 딱 한 바퀴만 남겨 주세요. 시작과 끝에 같은 면이 보이면 됩니다.
              </p>
              <label className="block">
                한 바퀴 시작 {startSec.toFixed(1)}초
                <input
                  type="range"
                  min={0}
                  max={durationSec}
                  step={0.1}
                  value={startSec}
                  disabled={isBuilding}
                  data-testid="video-turntable-start"
                  onChange={(e) => {
                    const next = Math.min(Number(e.target.value), endSec - 0.5);
                    setStartSec(Math.max(0, next));
                    showClipAt(next);
                  }}
                  className="mt-1 w-full accent-sky-700"
                />
              </label>
              <label className="block">
                한 바퀴 끝 {endSec.toFixed(1)}초
                <input
                  type="range"
                  min={0}
                  max={durationSec}
                  step={0.1}
                  value={endSec}
                  disabled={isBuilding}
                  data-testid="video-turntable-end"
                  onChange={(e) => {
                    const next = Math.max(Number(e.target.value), startSec + 0.5);
                    setEndSec(Math.min(durationSec, next));
                    showClipAt(next);
                  }}
                  className="mt-1 w-full accent-sky-700"
                />
              </label>
            </div>
          </div>
          {isBuilding ? (
            <div className="mt-3" data-testid="video-turntable-progress">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-800">
                <span role="status">
                  배경을 지우는 중 {progress}/{VIDEO_TURNTABLE_FRAME_COUNT}
                </span>
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-300 px-3 font-bold text-slate-700 hover:bg-slate-50"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  취소
                </button>
              </div>
              <progress
                aria-label="360도 차량 변환 진행률"
                value={progress ?? 0}
                max={VIDEO_TURNTABLE_FRAME_COUNT}
                className="mt-2 h-2 w-full accent-sky-700"
              />
              <p className="mt-1 text-xs text-slate-500">
                변환이 끝날 때까지 이 화면을 켜 두세요.
              </p>
            </div>
          ) : (
            <button
              type="button"
              data-testid="video-turntable-build-btn"
              onClick={() => void handleBuild()}
              className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-sky-700 px-4 text-xs font-bold text-white transition hover:bg-sky-800"
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              360° 회전 차량 만들기
            </button>
          )}
        </>
      ) : (
        <div className="mt-3 space-y-3" data-testid="video-turntable-preview">
          <div className="rounded-xl bg-gradient-to-b from-white to-slate-100 p-2">
            {previewFrame ? (
              <div
                role="img"
                aria-label={`변환한 내 차 ${previewLabel}`}
                data-testid="video-turntable-frame"
                style={{ backgroundImage: `url("${previewFrame.src}")` }}
                className="h-48 w-full bg-contain bg-center bg-no-repeat sm:h-60"
              />
            ) : null}
          </div>
          <label className="block text-xs font-bold text-slate-800">
            <span data-testid="video-turntable-angle">
              지금 보이는 면: {previewLabel}
            </span>
            <input
              type="range"
              min={0}
              max={result.frames.length - 1}
              step={1}
              value={previewOffset}
              data-testid="video-turntable-scrub"
              onChange={(e) => setPreviewOffset(Number(e.target.value))}
              className="mt-1 w-full accent-sky-700"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="video-turntable-set-front"
              onClick={() => {
                if (previewFrame) setFrontPosition(previewFrame.position);
                setPreviewOffset(0);
              }}
              className="min-h-10 rounded-xl border border-slate-300 px-3 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              지금 보이는 면을 정면으로 지정
            </button>
            <span className="text-xs text-slate-600">
              정면이 아니면 슬라이더로 정면을 찾아 눌러 주세요.
            </span>
          </div>
          <fieldset>
            <legend className="text-xs font-bold text-slate-800">
              정면 다음에 나오는 옆면은 어느 쪽인가요?
            </legend>
            <p className="mt-0.5 text-xs text-slate-600">
              슬라이더를 오른쪽으로 조금 움직여 보세요. 차 앞이 화면 오른쪽을 향하면 우측, 왼쪽을 향하면 좌측입니다.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(
                [
                  { value: 1, id: 'right', label: '우측 (조수석 쪽)' },
                  { value: -1, id: 'left', label: '좌측 (운전석 쪽)' },
                ] as const
              ).map((side) => (
                <button
                  key={side.id}
                  type="button"
                  data-testid={`video-turntable-side-${side.id}`}
                  aria-pressed={spinDirection === side.value}
                  onClick={() => setSpinDirection(side.value)}
                  className={`min-h-10 rounded-xl border px-3 text-xs font-bold transition ${
                    spinDirection === side.value
                      ? 'border-sky-700 bg-sky-700 text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {side.label}
                </button>
              ))}
            </div>
          </fieldset>
          {result.build.cutOffCount > 0 || result.build.skippedCount > 0 ? (
            <p
              data-testid="video-turntable-warning"
              className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950"
            >
              {result.build.cutOffCount > 0
                ? `차가 화면 밖으로 잘린 장면이 ${result.build.cutOffCount}장 있습니다. `
                : ''}
              {result.build.skippedCount > 0
                ? `차를 찾지 못해 뺀 장면이 ${result.build.skippedCount}장 있습니다. `
                : ''}
              그 각도가 어색하면 조금 더 멀리서 다시 촬영해 주세요.
            </p>
          ) : null}
          {isUnlisted ? (
            <fieldset className="grid gap-2 sm:grid-cols-3">
              <legend className="mb-1 text-xs font-bold text-slate-800">
                등록할 차 정보
              </legend>
              <label
                htmlFor={`${fieldId}-brand`}
                className="text-xs font-semibold text-slate-700"
              >
                제조사
                <input
                  id={`${fieldId}-brand`}
                  value={brand}
                  maxLength={20}
                  data-testid="unlisted-brand-input"
                  onChange={(e) => setBrand(e.target.value)}
                  className={FIELD_CLASS}
                />
              </label>
              <label
                htmlFor={`${fieldId}-model`}
                className="text-xs font-semibold text-slate-700"
              >
                차 이름
                <input
                  id={`${fieldId}-model`}
                  value={modelName}
                  maxLength={24}
                  data-testid="unlisted-model-input"
                  onChange={(e) => setModelName(e.target.value)}
                  className={FIELD_CLASS}
                />
              </label>
              <label
                htmlFor={`${fieldId}-segment`}
                className="text-xs font-semibold text-slate-700"
              >
                차급
                <select
                  id={`${fieldId}-segment`}
                  value={segment}
                  data-testid="unlisted-segment-select"
                  onChange={(e) => {
                    const parsed = VehicleSegmentSchema.safeParse(e.target.value);
                    if (parsed.success) setSegment(parsed.data);
                  }}
                  className={FIELD_CLASS}
                >
                  {VEHICLE_SEGMENTS.map((item) => (
                    <option key={item} value={item}>
                      {VEHICLE_SEGMENT_LABELS[item]}
                    </option>
                  ))}
                </select>
              </label>
            </fieldset>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSaving || !isNamed || spinDirection === null}
              data-testid="video-turntable-save-btn"
              onClick={() => void handleSave()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              {isUnlisted ? '이 차로 등록하기' : '메인 화면에 적용하기'}
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setResult(null)}
              className="min-h-10 rounded-xl border border-slate-300 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              구간을 바꿔 다시 만들기
            </button>
          </div>
        </div>
      )}

      {error ? (
        <p
          role="alert"
          data-testid="video-turntable-error"
          className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-900"
        >
          {error}
        </p>
      ) : null}
    </section>
  );
}
