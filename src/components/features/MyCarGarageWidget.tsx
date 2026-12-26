'use client';

import dynamic from 'next/dynamic';
import { useCallback, useRef, useState, useSyncExternalStore } from 'react';
import {
  Camera,
  Check,
  Droplets,
  Eye,
  EyeOff,
  MapPin,
  MousePointerClick,
  Palette,
  Pencil,
  RotateCcw,
  RotateCw,
  Shuffle,
  Sparkles,
  Video,
  Wrench,
} from 'lucide-react';
import {
  ANGLE_ORDER,
  CarSilhouette360,
  type DirtMetricKey,
} from '@/components/features/CarSilhouette360';
import { TuningStudioModal } from '@/components/features/TuningStudioModal';
import { CarWashEffectCanvas } from '@/components/features/CarWashEffectCanvas';
import { WASH_FOAM_COVERED_MS, WASH_TOTAL_MS } from '@/lib/wash-sequence';
import type { DrawCarOnScreen } from '@/lib/wash-effect-renderer';
import { WashBayDirtDock } from '@/components/features/WashBayDirtDock';
import {
  clearWashBayEditDraft,
  loadWashBayEditDraft,
  saveWashBayEditDraft,
  type WashBayEditDraft,
} from '@/lib/wash-bay-draft-storage';

const WashBay3DCanvas = dynamic(
  () =>
    import('@/components/features/WashBay3DCanvas').then(
      (mod) => mod.WashBay3DCanvas,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[clamp(400px,56vh,590px)] w-full items-center justify-center bg-[#10151d] text-sm font-semibold text-slate-300">
        3D 셀프 세차장 베이를 준비하는 중...
      </div>
    ),
  },
);
import {
  getClientGarageSnapshot,
  getClientGarageViewSnapshot,
  getServerGarageSnapshot,
  getServerGarageViewSnapshot,
  setGarageViewAngle,
  subscribeGarageStore,
  updateClientGarageState,
  updateClientGarageViewState,
  type VehicleGarageState,
} from '@/lib/car-garage-storage';
import {
  getVehicleColorPresets,
  isLowFidelityRepaint,
  PHOTO_ORIGINAL_COLOR_ID,
} from '@/data/vehicle-colors';
import { getVehicleTurntableData } from '@/data/vehicle-photos';
import { resolveEffectiveVr360 } from '@/lib/car-frame-renderer';
import { resolveActiveColor, useUserTurntable } from '@/lib/user-turntable-registry';
import { removeUserTurntable } from '@/lib/user-turntable-storage';
import {
  getClientAppSettingsSnapshot,
  getServerAppSettingsSnapshot,
  subscribeAppSettings,
} from '@/lib/app-settings-storage';
import { addWashLogEntry } from '@/lib/wash-log-storage';
import {
  CAR_PART_META,
  CAR_PART_META_MAP,
  DIRT_MARKER_MIN_SCORE,
  createCleanDirtResult,
  createManualDirtResult,
  createPartDirtResult,
  getPartDirtLevels,
} from '@/lib/dirt-analyzer';
import { describeAnglePhotoScan, saveAnglePhoto, scanAnglePhoto } from '@/lib/angle-photos';
import { scanCarDirt } from '@/lib/photo-dirt-scanner';
import type {
  CarAngleId,
  CarPartId,
  ProductCategory,
  SurfaceMaterialId,
  VehicleModel,
} from '@/types/wash';

export interface MyCarGarageWidgetProps {
  vehicle: VehicleModel;
  materialId: SurfaceMaterialId;
  selectedYearLabel?: string;
  overridePhotoSrc?: string;
  onOpenVideoBuilder?: () => void;
  /** Called after a car registered from a video was deleted, with a similar catalog vehicle */
  onCustomVehicleRemoved?: (referenceVehicleId: string) => void;
  isFloatingWidgetOpen?: boolean;
  onToggleFloatingWidget?: () => void;
  isEditorOpen?: boolean;
  onToggleEditor?: (open?: boolean) => void;
  onRecommendMaterial?: (
    materialId: SurfaceMaterialId,
    categoryHint?: ProductCategory,
  ) => void;
}

const SHORT_ANGLE_LABELS: Record<CarAngleId, string> = {
  front: '전면',
  right: '우측',
  rear: '후면',
  left: '좌측',
};

const ANGLE_DEGREES: Record<CarAngleId, number> = {
  front: 0,
  right: 90,
  rear: 180,
  left: 270,
};

const DIRT_PRESETS = [
  { label: '갓 세차함 (0%)', score: 0 },
  { label: '일상 먼지 (35%)', score: 35 },
  { label: '비 온 뒤 진흙·물때 (72%)', score: 72 },
  { label: '장거리 오염 (92%)', score: 92 },
] as const;

const UNIQUE_LEGACY_ZONE_PARTS: Partial<Record<CarPartId, DirtMetricKey>> = {
  hood: 'dustLevel',
  door: 'mudLevel',
  glass: 'waterSpotLevel',
  bumper: 'bugLevel',
  wheel: 'wheelDustLevel',
};

export function MyCarGarageWidget({
  vehicle,
  materialId,
  selectedYearLabel,
  overridePhotoSrc: yearPhotoSrc,
  onOpenVideoBuilder,
  onCustomVehicleRemoved,
  isEditorOpen: controlledEditorOpen,
  onToggleEditor,
  onRecommendMaterial,
}: MyCarGarageWidgetProps) {
  const userTurntable = useUserTurntable(vehicle.id);
  const overridePhotoSrc = userTurntable ? undefined : yearPhotoSrc;
  const garageState = useSyncExternalStore(
    subscribeGarageStore,
    () => getClientGarageSnapshot(vehicle.id),
    getServerGarageSnapshot,
  );
  const viewState = useSyncExternalStore(
    subscribeGarageStore,
    () => getClientGarageViewSnapshot(vehicle.id),
    getServerGarageViewSnapshot,
  );

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [internalEditorOpen, setInternalEditorOpen] = useState(false);
  const appSettings = useSyncExternalStore(
    subscribeAppSettings,
    getClientAppSettingsSnapshot,
    getServerAppSettingsSnapshot,
  );
  // The Settings tab decides the default; the viewer button overrides it for now
  const [markerOverride, setMarkerOverride] = useState<boolean | null>(null);
  const showDirtMarkers = markerOverride ?? appSettings.showDirtMarkersByDefault;
  const [dirtInputMode, setDirtInputMode] = useState<'photo' | 'manual'>(
    'manual',
  );

  const { activeAngle, frameIndex, studioTiltDeg, autoSpin, dirtSeed, selectedPart } =
    viewState;

  const isEditorOpen =
    controlledEditorOpen !== undefined
      ? controlledEditorOpen
      : internalEditorOpen;
  const setEditorOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    const resolved = typeof next === 'function' ? next(isEditorOpen) : next;
    if (onToggleEditor) {
      onToggleEditor(resolved);
    } else {
      setInternalEditorOpen(resolved);
    }
  };

  const dirtInputRef = useRef<HTMLInputElement | null>(null);
  const quickPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const washTimersRef = useRef<number[]>([]);
  /** Dirt before the wash; stays on the car until the foam covers it */
  const [preWashDirt, setPreWashDirt] = useState(createCleanDirtResult);
  const [isDirtWashedOff, setIsDirtWashedOff] = useState(false);
  const bayCarCaptureRef = useRef<DrawCarOnScreen | null>(null);
  const drawBayCar = useCallback<DrawCarOnScreen>(
    (ctx, width, height) =>
      bayCarCaptureRef.current?.(ctx, width, height) ?? false,
    [],
  );
  const handleBayCaptureChange = useCallback(
    (drawCar: DrawCarOnScreen | null) => {
      bayCarCaptureRef.current = drawCar;
    },
    [],
  );
  const [isTuningOpen, setIsTuningOpen] = useState(false);
  const [isWashing, setIsWashing] = useState(false);
  const [washSequenceId, setWashSequenceId] = useState(0);
  const [isCompleteConfirmOpen, setIsCompleteConfirmOpen] = useState(false);
  const [pendingResumeDraft, setPendingResumeDraft] =
    useState<WashBayEditDraft | null>(null);

  const updateGarage = (
    updater: (prev: VehicleGarageState) => VehicleGarageState,
  ) => {
    updateClientGarageState(vehicle.id, updater);
  };

  const vehicleColors = userTurntable
    ? [userTurntable.color]
    : getVehicleColorPresets(vehicle.id);
  const selectedColor = resolveActiveColor(
    userTurntable,
    vehicle.id,
    garageState.colorId,
  );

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
      const isVideo = file.type.startsWith('video/');
      const { partDirt: measured, preview, photoCount } = await scanCarDirt(file, (done, total) =>
        setStatusNotice(`영상을 살펴보는 중입니다 (${done + 1}/${total}).`),
      );
      const analysis = createPartDirtResult(measured);
      updateGarage((prev) => ({
        ...prev,
        dirt: analysis,
        lastDirtPhotoPreview: preview,
      }));
      setStatusNotice(
        `${isVideo ? `영상 속 장면 ${photoCount}개` : '사진'} 오염도 분석 완료: 오염도 ${analysis.overallDirtScore}% (${analysis.statusLabel})를 차량에 반영했습니다. 다르면 직접 선택해 고칠 수 있습니다.`,
      );
    } catch (error) {
      setStatusNotice(
        error instanceof Error
          ? error.message
          : '사진을 분석할 수 없습니다. 다른 사진을 선택해 주세요.',
      );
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
      await saveAnglePhoto(vehicle.id, angle, file);
      setGarageViewAngle(vehicle.id, angle);
      const saved = `${SHORT_ANGLE_LABELS[angle]} 사진이 360° 내 차 위젯에 등록되었습니다.`;
      setStatusNotice(`${saved} 오염도를 재는 중입니다.`);
      const result = await describeAnglePhotoScan(scanAnglePhoto(vehicle.id, angle, file));
      setStatusNotice(`${saved} ${result}`);
    } catch {
      setStatusNotice('사진 등록에 실패했습니다. 다른 이미지를 시도해 주세요.');
    }
  };

  const finishWashAnimation = () => {
    washTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    washTimersRef.current = [];
    setIsWashing(false);
  };

  const handleWashComplete = () => {
    const preWashScore = garageState.dirt.overallDirtScore;
    finishWashAnimation();
    setPreWashDirt(garageState.dirt);
    setIsDirtWashedOff(false);
    setCameraFocusPart(null);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIsWashing(true);
      setWashSequenceId((prev) => prev + 1);
      washTimersRef.current = [
        window.setTimeout(() => setIsDirtWashedOff(true), WASH_FOAM_COVERED_MS),
        window.setTimeout(finishWashAnimation, WASH_TOTAL_MS),
      ];
    }

    addWashLogEntry({
      vehicleId: vehicle.id,
      vehicleLabel: `${vehicle.brand} ${vehicle.modelNameKo}`,
      washType: 'self',
      preWashDirtScore: preWashScore,
      productsUsed: [],
      note: '메인 화면 세차 완료 자동 기록',
    });

    updateGarage((prev) => ({
      ...prev,
      dirt: createCleanDirtResult(),
      lastDirtPhotoPreview: undefined,
    }));
    setStatusNotice(
      '세차 완료! 고압수 헹굼 후 청결도 100%로 복원되었고 오늘 세차 일지가 자동 기록되었습니다.',
    );
  };

  const handleApplyDirtPreset = (score: number) => {
    const nextDirt = createManualDirtResult(score);
    updateClientGarageViewState(vehicle.id, (prev) => ({
      ...prev,
      dirtSeed: prev.dirtSeed + 17,
    }));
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
    updateClientGarageViewState(vehicle.id, (prev) => ({
      ...prev,
      dirtSeed: prev.dirtSeed + 31,
    }));
    const target =
      garageState.dirt.overallDirtScore > 0
        ? garageState.dirt.overallDirtScore
        : 65;
    const jitter = (base: number, delta: number) =>
      Math.max(
        0,
        Math.min(100, Math.round(base + (Math.random() - 0.5) * delta)),
      );
    updateGarage((prev) => ({
      ...prev,
      dirt: createPartDirtResult({
        hood: jitter(target, 45),
        wheel: jitter(target, 45),
        tire: jitter(target, 45),
        door: jitter(target, 50),
        glass: jitter(target * 0.9, 45),
        bumper: jitter(target * 0.85, 50),
        roof: jitter(target * 0.9, 40),
      }),
    }));
    setStatusNotice(
      '차량 부위별(본닛·휠·타이어·도어·유리·범퍼·루프)에 새로운 임의 오염 패턴을 적용했습니다.',
    );
  };

  const handleOverallDirtInput = (rawValue: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(rawValue || 0)));
    updateGarage((prev) => ({
      ...prev,
      dirt: createManualDirtResult(clamped),
    }));
  };

  const handlePartDirtChange = (partId: CarPartId, rawValue: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(rawValue || 0)));
    updateGarage((prev) => {
      const currentParts = getPartDirtLevels(prev.dirt);
      return {
        ...prev,
        dirt: createPartDirtResult({
          ...currentParts,
          [partId]: clamped,
        }),
      };
    });
  };

  const handleSelectPart = (
    partId: CarPartId,
    options?: { rotateToPreferred?: boolean },
  ) => {
    const meta = CAR_PART_META_MAP[partId];
    updateClientGarageViewState(vehicle.id, (prev) => ({
      ...prev,
      selectedPart: partId,
    }));
    if (options?.rotateToPreferred !== false) {
      setGarageViewAngle(vehicle.id, meta.preferredAngle);
    }
  };

  const { dirt } = garageState;
  const partDirt = getPartDirtLevels(dirt);
  const maxPartScore = Math.max(...Object.values(partDirt));
  const customCarName = garageState.customName?.trim() || '';
  const [isRemoveConfirmOpen, setIsRemoveConfirmOpen] = useState(false);
  const [isEditingIdentityName, setIsEditingIdentityName] = useState(false);
  const [identityNameDraft, setIdentityNameDraft] = useState('');
  const [cameraFocusPart, setCameraFocusPart] = useState<CarPartId | null>(null);
  const studioRef = useRef<HTMLDivElement | null>(null);
  const washBaySnapshotRef = useRef<{
    garage: VehicleGarageState;
    activeAngle: CarAngleId;
    frameIndex: number;
    studioTiltDeg: number;
    autoSpin: boolean;
  } | null>(null);

  const BAY_VIEWPOINTS: ReadonlyArray<{
    id: string;
    label: string;
    degree: number;
  }> = [
    { id: 'front', label: '정면', degree: 0 },
    { id: 'front-right', label: '전측방(우)', degree: 45 },
    { id: 'right', label: '우측방', degree: 90 },
    { id: 'rear-right', label: '후측방(우)', degree: 135 },
    { id: 'rear', label: '후방', degree: 180 },
    { id: 'rear-left', label: '후측방(좌)', degree: 225 },
    { id: 'left', label: '좌측방', degree: 270 },
    { id: 'front-left', label: '전측방(좌)', degree: 315 },
  ];

  const turntable =
    userTurntable?.turntable ?? getVehicleTurntableData(vehicle.id);
  const hasFullTurntable = resolveEffectiveVr360(turntable, overridePhotoSrc);
  const studioDegree = overridePhotoSrc
    ? 320
    : (turntable.frames[frameIndex]?.degree ??
      turntable.frames[0]?.degree ??
      0);
  const [bayCameraDeg, setBayCameraDeg] = useState<number>(0);
  const [bayViewCmd, setBayViewCmd] = useState<{ deg: number; seq: number }>({
    deg: 0,
    seq: 0,
  });

  const activeBayViewpointId = (() => {
    let bestId = 'front';
    let bestDiff = Infinity;
    for (const vp of BAY_VIEWPOINTS) {
      const diff = Math.abs((((bayCameraDeg - vp.degree + 540) % 360) - 180));
      if (diff < bestDiff) {
        bestDiff = diff;
        bestId = vp.id;
      }
    }
    return bestId;
  })();

  const handleSelectBayViewpoint = (targetDeg: number) => {
    setCameraFocusPart(null);
    setBayViewCmd((prev) => ({ deg: targetDeg, seq: prev.seq + 1 }));
  };

  const handleToggleDirtMarkers = () => {
    const next = !showDirtMarkers;
    setMarkerOverride(next);
    setStatusNotice(
      next && maxPartScore < DIRT_MARKER_MIN_SCORE
        ? '지금은 표시할 오염 부위가 없습니다. 오염도를 올리면 차량 위에 표시됩니다.'
        : null,
    );
  };

  const handleRemoveUserTurntable = async () => {
    const reference = userTurntable?.customVehicle?.referenceVehicleId;
    setIsRemoveConfirmOpen(false);
    try {
      await removeUserTurntable(vehicle.id);
      setStatusNotice(
        reference
          ? '영상으로 등록한 차를 삭제했습니다.'
          : '영상으로 만든 360° 차량을 지우고 원래 사진으로 되돌렸습니다.',
      );
      if (reference) onCustomVehicleRemoved?.(reference);
    } catch {
      setStatusNotice('삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    }
  };

  const handleEnterWashBay = (focusPart: CarPartId | null = null) => {
    finishWashAnimation();
    washBaySnapshotRef.current = {
      garage: {
        ...garageState,
        photos: { ...garageState.photos },
        dirt: {
          ...garageState.dirt,
          partDirt: garageState.dirt.partDirt
            ? { ...garageState.dirt.partDirt }
            : undefined,
        },
      },
      activeAngle,
      frameIndex,
      studioTiltDeg,
      autoSpin,
    };
    setCameraFocusPart(focusPart);
    setStatusNotice(null);
    setIsCompleteConfirmOpen(false);
    // Walk in at the angle the car is already shown from on the home studio
    setBayCameraDeg(studioDegree);
    setBayViewCmd((prev) => ({ deg: studioDegree, seq: prev.seq + 1 }));
    setEditorOpen(true);

    const savedDraft = loadWashBayEditDraft(vehicle.id);
    if (savedDraft) {
      setPendingResumeDraft(savedDraft);
    } else {
      setPendingResumeDraft(null);
    }
  };

  const handleRequestCompleteWashBay = () => {
    setIsCompleteConfirmOpen(true);
  };

  const handleConfirmCompleteWashBay = () => {
    finishWashAnimation();
    saveWashBayEditDraft({
      vehicleId: vehicle.id,
      colorId: garageState.colorId,
      customName: garageState.customName,
      dirt: garageState.dirt,
      lastDirtPhotoPreview: garageState.lastDirtPhotoPreview,
      dirtInputMode,
      selectedPart,
    });
    washBaySnapshotRef.current = null;
    setIsCompleteConfirmOpen(false);
    setPendingResumeDraft(null);
    setCameraFocusPart(null);
    setIsEditingIdentityName(false);
    setEditorOpen(false);
    setStatusNotice(
      '차량 상태 수정이 저장되어 홈 스튜디오로 돌아왔습니다. 다시 베이에 들어가면 이어서 수정할 수 있습니다.',
    );
  };

  const handleResumeDraftContinue = () => {
    if (!pendingResumeDraft) return;
    updateGarage((prev) => ({
      ...prev,
      colorId: pendingResumeDraft.colorId,
      customName: pendingResumeDraft.customName,
      dirt: pendingResumeDraft.dirt,
      lastDirtPhotoPreview: pendingResumeDraft.lastDirtPhotoPreview,
    }));
    setDirtInputMode(pendingResumeDraft.dirtInputMode);
    handleSelectPart(pendingResumeDraft.selectedPart, {
      rotateToPreferred: false,
    });
    setPendingResumeDraft(null);
    setStatusNotice('이전 차량 수정 작업을 이어서 진행합니다.');
  };

  const handleResumeDraftRestart = () => {
    clearWashBayEditDraft(vehicle.id);
    updateGarage((prev) => ({
      ...prev,
      dirt: createCleanDirtResult(),
      lastDirtPhotoPreview: undefined,
    }));
    setDirtInputMode('manual');
    handleSelectPart('hood', { rotateToPreferred: false });
    setCameraFocusPart(null);
    setPendingResumeDraft(null);
    setStatusNotice('이전 수정 기록을 초기화하고 처음부터 시작합니다.');
  };

  const handleCancelWashBay = () => {
    finishWashAnimation();
    const snapshot = washBaySnapshotRef.current;
    if (snapshot) {
      updateGarage(() => snapshot.garage);
      updateClientGarageViewState(vehicle.id, (prev) => ({
        ...prev,
        activeAngle: snapshot.activeAngle,
        frameIndex: snapshot.frameIndex,
        studioTiltDeg: snapshot.studioTiltDeg,
        autoSpin: snapshot.autoSpin,
      }));
      washBaySnapshotRef.current = null;
    }
    setIsCompleteConfirmOpen(false);
    setPendingResumeDraft(null);
    setCameraFocusPart(null);
    setIsEditingIdentityName(false);
    setEditorOpen(false);
    setStatusNotice('수정이 취소되어 이전 차량 상태로 복원되었습니다.');
  };

  const handleStudioPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const el = studioRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((event.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    el.style.setProperty('--px', nx.toFixed(3));
    el.style.setProperty('--py', ny.toFixed(3));
  };

  const handleStudioPointerLeave = () => {
    const el = studioRef.current;
    if (!el) return;
    el.style.setProperty('--px', '0');
    el.style.setProperty('--py', '0');
  };

  const handleOpenIdentityNameEdit = () => {
    setIdentityNameDraft(customCarName || vehicle.modelNameKo);
    setIsEditingIdentityName(true);
  };

  const handleSaveIdentityName = () => {
    const trimmed = identityNameDraft.trim().slice(0, 24);
    updateClientGarageState(vehicle.id, (prev) => ({
      ...prev,
      customName:
        trimmed.length > 0 && trimmed !== vehicle.modelNameKo
          ? trimmed
          : undefined,
    }));
    setIsEditingIdentityName(false);
  };

  const handleResetIdentityName = () => {
    updateClientGarageState(vehicle.id, (prev) => ({
      ...prev,
      customName: undefined,
    }));
    setIdentityNameDraft(vehicle.modelNameKo);
    setIsEditingIdentityName(false);
  };

  return (
    <section aria-label="내 차 360도 가라지 및 오염도 위젯" data-testid="my-car-garage-widget">
      <div
        ref={studioRef}
        onPointerMove={handleStudioPointerMove}
        onPointerLeave={handleStudioPointerLeave}
        data-wash-bay={isEditorOpen ? 'open' : 'closed'}
        className={`studio ${isEditorOpen ? 'studio--wash-bay' : ''}`}
      >
        {/* Self-Wash Bay Top HUD (only when editing inside 3D bay) */}
        {isEditorOpen ? (
            <div className="wash-bay-hud" data-testid="wash-bay-hud">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-md">
                  <span className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
                  BAY 01 · 3D 셀프 세차장
                </div>
                <div className="inline-flex flex-wrap items-center gap-2 text-sm font-bold text-white">
                  <span>
                    {vehicle.brand} {customCarName || vehicle.modelNameKo}
                  </span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-semibold text-sky-200">
                    청결도 {dirt.cleanlinessScore}%
                  </span>
                  {isEditingIdentityName ? (
                    <div
                      data-testid="car-identity-name-editor"
                      className="inline-flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={identityNameDraft}
                        maxLength={24}
                        autoFocus
                        aria-label="내 차 이름 입력"
                        data-testid="car-identity-name-input"
                        onChange={(e) => setIdentityNameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveIdentityName();
                          if (e.key === 'Escape') setIsEditingIdentityName(false);
                        }}
                        placeholder={vehicle.modelNameKo}
                        className="min-h-[32px] w-36 rounded-lg border border-white/25 bg-white/95 px-2.5 text-xs font-semibold text-neutral-900 outline-none focus:border-[#FF5A1F]"
                      />
                      <button
                        type="button"
                        data-testid="car-identity-save-name-btn"
                        onClick={handleSaveIdentityName}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[#FF5A1F] px-2.5 text-xs font-bold text-white transition hover:opacity-90"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        저장
                      </button>
                      {customCarName ? (
                        <button
                          type="button"
                          data-testid="car-identity-reset-name-btn"
                          onClick={handleResetIdentityName}
                          aria-label="차량 이름 초기화"
                          className="inline-flex min-h-[32px] items-center rounded-lg border border-white/20 bg-white/15 px-2 text-xs font-semibold text-white transition hover:bg-white/25"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  ) : (
                    <button
                      type="button"
                      data-testid="car-identity-edit-name-btn"
                      onClick={handleOpenIdentityNameEdit}
                      className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
                    >
                      <Pencil className="h-3 w-3 text-[#FF5A1F]" aria-hidden="true" />
                      {customCarName ? '이름 수정' : '내 차 이름 수정하기'}
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="wash-bay-cancel-btn"
                  onClick={handleCancelWashBay}
                  className="inline-flex min-h-[38px] items-center justify-center rounded-full border border-white/25 bg-white/10 px-4 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/20"
                >
                  취소
                </button>
                <button
                  type="button"
                  data-testid="wash-bay-complete-btn"
                  onClick={handleRequestCompleteWashBay}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-[#FF5A1F] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#e24710]"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  차량상태 수정완료
                </button>
              </div>
            </div>
        ) : null}

        {isEditorOpen ? (
          <>
          <div className="relative z-10 mt-3 w-full">
            <WashBay3DCanvas
              key={`${userTurntable?.renderId ?? vehicle.id}:${overridePhotoSrc ?? ''}`}
              vehicleId={vehicle.id}
              vehicleName={`${vehicle.brand} ${customCarName || vehicle.modelNameKo}`}
              segment={vehicle.segment}
              color={selectedColor}
              materialId={materialId}
              dirt={isWashing && !isDirtWashedOff ? preWashDirt : dirt}
              dirtSeed={dirtSeed}
              overridePhotoSrc={overridePhotoSrc}
              cameraFocusPart={cameraFocusPart}
              showDirtMarkers={showDirtMarkers && !isWashing}
              isWashing={isWashing}
              onCarCaptureChange={handleBayCaptureChange}
              targetViewpointDeg={bayViewCmd.deg}
              targetViewpointSeq={bayViewCmd.seq}
              onSelectPart={(partId) => {
                handleSelectPart(partId, { rotateToPreferred: false });
                setCameraFocusPart(partId);
              }}
              onClearCameraFocus={() => setCameraFocusPart(null)}
              onCameraAngleChange={(deg) => setBayCameraDeg(deg)}
            />
            {isWashing ? (
              <div
                key={`bay-carwash-overlay-${washSequenceId}`}
                data-testid="bay-carwash-animation-overlay"
                className="absolute inset-0 z-30 overflow-hidden rounded-2xl"
              >
                <CarWashEffectCanvas
                  drawCar={drawBayCar}
                  dirtScore={preWashDirt.overallDirtScore}
                  isLightRoom={false}
                  onSkip={finishWashAnimation}
                />
              </div>
            ) : null}
          </div>
          <div className="relative z-10">
            <WashBayDirtDock
              dirt={dirt}
              targetPart={cameraFocusPart}
              onSelectTarget={(partId) => {
                if (partId) {
                  handleSelectPart(partId, { rotateToPreferred: false });
                }
                setCameraFocusPart(partId);
              }}
              onChangeLevel={(partId, score) =>
                partId
                  ? handlePartDirtChange(partId, score)
                  : handleOverallDirtInput(score)
              }
            />
          </div>
          </>
        ) : (
          <>
            {/* LITHIC-inspired subtle analog film grain & oversized parallax watermark */}
            <div className="studio-grain" aria-hidden="true" />
            <div className="studio-watermark" aria-hidden="true">
              {(vehicle.modelNameEn || vehicle.modelNameKo).toUpperCase()}
            </div>

            <div className="studio-inner">
              <div className="car-identity">
                <h2 key={`${vehicle.id}-${customCarName}`} className="overflow-hidden">
                  <span className="split-reveal">{vehicle.brand}</span>{' '}
                  <strong className="split-reveal font-inherit">
                    {customCarName || vehicle.modelNameKo}
                  </strong>
                  <small>
                    {customCarName ? `${vehicle.modelNameKo} · ` : null}
                    {selectedYearLabel ? `(${selectedYearLabel}) · ` : null}
                    {selectedColor.nameKo}
                  </small>
                </h2>

                <div className="car-status">
                  <span>청결도 <strong>{dirt.cleanlinessScore}%</strong></span>
                  <span>{dirt.statusLabel}</span>
                </div>

                <p className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/75 px-3.5 py-1.5 text-xs font-semibold text-neutral-700 backdrop-blur-xs">
                  <Sparkles className="h-3.5 w-3.5 text-[#FF5A1F]" aria-hidden="true" />
                  차량을 클릭하면 3D 셀프 세차장 베이로 입장합니다
                </p>
              </div>
              <div className="studio-stage-parallax relative">
                <CarSilhouette360
                  vehicleId={vehicle.id}
                  vehicleName={`${vehicle.brand} ${vehicle.modelNameKo}`}
                  segment={vehicle.segment}
                  color={selectedColor}
                  materialId={materialId}
                  activeAngle={activeAngle}
                  onAngleChange={(nextAngle) =>
                    updateClientGarageViewState(vehicle.id, (prev) => ({
                      ...prev,
                      activeAngle: nextAngle,
                    }))
                  }
                  frameIndex={frameIndex}
                  onFrameIndexChange={(nextIdx) =>
                    updateClientGarageViewState(vehicle.id, (prev) => ({
                      ...prev,
                      frameIndex: nextIdx,
                    }))
                  }
                  studioTiltDeg={studioTiltDeg}
                  onStudioTiltDegChange={(nextTilt) =>
                    updateClientGarageViewState(vehicle.id, (prev) => ({
                      ...prev,
                      studioTiltDeg: nextTilt,
                    }))
                  }
                  viewMode={garageState.viewMode}
                  photos={garageState.photos}
                  photoScans={garageState.photoScans}
                  dirt={dirt}
                  dirtSeed={dirtSeed}
                  overridePhotoSrc={overridePhotoSrc}
                  onSelectPart={(partId) => {
                    handleSelectPart(partId, { rotateToPreferred: false });
                    handleEnterWashBay(partId);
                  }}
                  showDirtMarkers={showDirtMarkers}
                  onCarTap={() => handleEnterWashBay()}
                  onQuickUploadPhoto={() => quickPhotoInputRef.current?.click()}
                  isEditorOpen={false}
                  cameraFocusPart={null}
                  onClearCameraFocus={() => setCameraFocusPart(null)}
                  autoSpin={autoSpin && !isWashing}
                  isWashing={isWashing}
                  isDirtWashedOff={isDirtWashedOff}
                  washSequenceId={washSequenceId}
                  washDirtScore={preWashDirt.overallDirtScore}
                  onWashSkip={finishWashAnimation}
                />
              </div>
            </div>
          </>
        )}
        {isEditorOpen ? (
          <div className="wash-bay-bottom-bar">
            <div
              role="group"
              aria-label="8방향 시점 선택"
              data-testid="wash-bay-viewpoint-bar"
              className="flex flex-wrap items-center gap-1.5"
            >
              {BAY_VIEWPOINTS.map((vp) => {
                const isSelected = activeBayViewpointId === vp.id;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    data-testid={`bay-viewpoint-${vp.id}`}
                    aria-pressed={isSelected}
                    disabled={!hasFullTurntable}
                    onClick={() => handleSelectBayViewpoint(vp.degree)}
                    className={`min-h-[32px] rounded-full px-3 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-45 ${
                      isSelected
                        ? 'bg-[#FF5A1F] text-white shadow-sm'
                        : 'border border-white/20 bg-white/10 text-slate-200 backdrop-blur-md hover:bg-white/20'
                    }`}
                  >
                    {vp.label}
                  </button>
                );
              })}
              {!hasFullTurntable ? (
                <p
                  data-testid="bay-single-photo-notice"
                  className="basis-full text-xs font-medium text-slate-300"
                >
                  이 차종은 사진이 한 각도만 있어 좌우 20° 안에서만 둘러볼 수 있습니다.
                </p>
              ) : null}
            </div>
            {vehicleColors.length > 1 ? (
              <div
                role="group"
                aria-label="순정 도장 색상 빠른 변경"
                data-testid="studio-quick-color-dock"
                className="studio-color-dock !mt-0"
              >
                {vehicleColors.slice(0, 7).map((preset) => {
                  const isActive = preset.id === selectedColor.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      title={preset.nameKo}
                      aria-label={`순정 색상 ${preset.nameKo}`}
                      aria-pressed={isActive}
                      onClick={() =>
                        updateGarage((prev) => ({
                          ...prev,
                          colorId: preset.id,
                          isColorChosen: true,
                        }))
                      }
                      className="studio-color-dot"
                      style={{ backgroundColor: preset.hex }}
                    />
                  );
                })}
                <span className="ml-1 truncate text-[11px] font-bold text-neutral-800">
                  {selectedColor.nameKo}
                </span>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
      <div className="viewer-controls" role="group" aria-label="차량 보기 설정">
        <div
          role="tablist"
          aria-label="차량 표시 모드"
          className="view-modes"
        >
          <button
            type="button"
            role="tab"
            aria-selected={garageState.viewMode === 'model'}
            data-testid="garage-mode-model"
            onClick={() =>
              updateGarage((prev) => ({ ...prev, viewMode: 'model' }))
            }
            className="view-mode"
          >
            360° 보기
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={garageState.viewMode === 'photos'}
            data-testid="garage-mode-photos"
            onClick={() =>
              updateGarage((prev) => ({ ...prev, viewMode: 'photos' }))
            }
            className="view-mode"
          >
            내 사진 ({uploadedPhotoCount}/4)
          </button>
        </div>
        <div className="angle-options">
          {ANGLE_ORDER.map((angle) => {
            const isActive = activeAngle === angle;
            const hasPhoto = Boolean(garageState.photos[angle]);
            return (
              <button
                key={angle}
                type="button"
                data-testid={`angle-btn-${angle}`}
                onClick={() => {
                  setGarageViewAngle(vehicle.id, angle);
                  if (isEditorOpen && hasFullTurntable) {
                    handleSelectBayViewpoint(ANGLE_DEGREES[angle]);
                  }
                }}
                aria-pressed={isActive}
              >
                <span>{SHORT_ANGLE_LABELS[angle]}</span>
                {hasPhoto ? (
                  <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                ) : null}
              </button>
            );
          })}
        </div>
        <div className="view-actions">
          <button
            type="button"
            onClick={() =>
              updateClientGarageViewState(vehicle.id, (prev) => ({
                ...prev,
                autoSpin: !prev.autoSpin,
              }))
            }
            aria-pressed={autoSpin}
            className="view-action"
          >
            <RotateCw
              className={`h-3.5 w-3.5 ${autoSpin ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            360° 자동회전
          </button>
          <button
            type="button"
            onClick={handleToggleDirtMarkers}
            aria-pressed={showDirtMarkers}
            data-testid="toggle-dirt-markers-btn"
            className="view-action"
          >
            {showDirtMarkers ? (
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            오염 위치 표시
          </button>
          <button
            type="button"
            onClick={handleWashComplete}
            disabled={isWashing}
            data-testid="home-wash-complete-btn"
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {isWashing ? '세차 진행 중...' : '세차 완료'}
          </button>
        </div>
      </div>
      {statusNotice ? (
        <div
          role="status"
          data-testid="garage-status-notice"
          className="mt-3 rounded-xl bg-sky-50 px-3.5 py-2.5 text-sm font-medium text-sky-900"
        >
          {statusNotice}
        </div>
      ) : null}

      {!isEditorOpen && onOpenVideoBuilder ? (
        <div
          data-testid="home-video-turntable"
          className="mx-auto mt-4 flex w-[min(90%,1240px)] flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
        >
          <p className="min-w-0 flex-1 basis-64 text-sm font-medium text-slate-700">
            {userTurntable
              ? '직접 올린 영상으로 만든 360° 차량입니다. 이 브라우저에만 저장되어 있습니다.'
              : hasFullTurntable
                ? '제조사 사진 대신 직접 찍은 영상으로 내 차를 360° 표시할 수 있습니다.'
                : '이 차종은 한 각도 사진만 있습니다. 차 주위를 한 바퀴 도는 영상을 올리면 드래그로 회전하는 360° 차량이 됩니다.'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="home-video-turntable-btn"
              onClick={onOpenVideoBuilder}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-900 transition hover:bg-slate-50"
            >
              <Video className="h-4 w-4 text-sky-700" aria-hidden="true" />
              {userTurntable ? '새 영상으로 다시 만들기' : '영상으로 360° 만들기'}
            </button>
            <button
              type="button"
              data-testid="home-tuning-btn"
              onClick={() => setIsTuningOpen(true)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-900 transition hover:bg-slate-50"
            >
              <Wrench className="h-4 w-4 text-[#FF5A1F]" aria-hidden="true" />
              나만의 자동차 만들기
            </button>
            {userTurntable && !isRemoveConfirmOpen ? (
              <button
                type="button"
                data-testid="home-video-turntable-remove"
                onClick={() => setIsRemoveConfirmOpen(true)}
                className="min-h-10 rounded-xl px-3 text-xs font-bold text-slate-600 transition hover:bg-slate-100"
              >
                {userTurntable.customVehicle ? '등록한 차 삭제' : '원래 사진으로 되돌리기'}
              </button>
            ) : null}
            {userTurntable && isRemoveConfirmOpen ? (
              <>
                <button
                  type="button"
                  data-testid="home-video-turntable-remove-confirm"
                  onClick={() => void handleRemoveUserTurntable()}
                  className="min-h-10 rounded-xl bg-rose-700 px-3 text-xs font-bold text-white transition hover:bg-rose-800"
                >
                  변환 결과 삭제
                </button>
                <button
                  type="button"
                  onClick={() => setIsRemoveConfirmOpen(false)}
                  className="min-h-10 rounded-xl border border-slate-300 px-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  유지
                </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}

      {isTuningOpen ? (
        <TuningStudioModal
          currentVehicleId={vehicle.id}
          onClose={() => setIsTuningOpen(false)}
        />
      ) : null}

      {/* Main Screen: OEM Pure Color Selection */}
      {!isEditorOpen && !userTurntable ? (
        <div
          data-testid="home-oem-color-picker"
          className="mx-auto mt-4 w-[min(90%,1240px)] rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 sm:text-base">
              <Palette
                className="h-4 w-4 text-sky-700"
                aria-hidden="true"
              />
              {vehicle.modelNameKo} 출시 순정 색상 (
              {
                vehicleColors.filter((c) => c.id !== PHOTO_ORIGINAL_COLOR_ID)
                  .length
              }
              종)
            </h3>
            <span className="truncate text-xs font-semibold text-slate-600">
              {selectedColor.nameKo}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-7">
            {vehicleColors.map((preset) => {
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
                      isColorChosen: true,
                      viewMode: 'model',
                    }))
                  }
                  className={`flex min-w-0 flex-col items-center gap-1 rounded-xl border p-2 text-center transition ${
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
                  <span className="line-clamp-1 text-[11px] font-bold text-slate-700">
                    {preset.nameKo}
                  </span>
                  {preset.isPhotoNative ? (
                    <span className="rounded bg-sky-100 px-1 text-[9px] font-bold text-sky-800">
                      사진 원본
                    </span>
                  ) : null}
                  {preset.isMatteDefault ? (
                    <span className="rounded bg-slate-200 px-1 text-[9px] font-bold text-slate-700">
                      무광
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {isLowFidelityRepaint(vehicle.id, selectedColor) ? (
            <p
              data-testid="low-fidelity-color-notice"
              className="mt-3 text-xs font-medium text-slate-600"
            >
              이 차종은 어두운 색으로 촬영된 사진만 있어 밝은 색으로 바꾸면 얼룩져 보일 수 있습니다. 가장 선명한 색은 &lsquo;사진 원본&rsquo; 표시가 있는 색입니다.
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Hidden quick photo input for non-OEM / discontinued models */}
      <input
        ref={quickPhotoInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          setEditorOpen(true);
          void handleUploadAnglePhoto(activeAngle, e);
        }}
        className="sr-only"
      />
      {isEditorOpen ? (
        <>
        <div
          data-testid="car-state-editor-panel"
          className="editor-grid"
        >
          {/* Unified Dirtiness Input & Scanner Panel (Photo Scan + Direct Part Selection) */}
          <div
            data-testid="dirt-input-mode-selector"
            className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                  <Droplets
                    className="h-4 w-4 text-[#FF5A1F]"
                    aria-hidden="true"
                  />
                  내 차 오염도 표시 &amp; 부위별 설정
                  <span className="ml-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-extrabold text-[#d9460f]">
                    전체 {dirt.overallDirtScore}%
                  </span>
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  사진이나 영상으로 오염도를 자동 측정하거나, 베이에서 부위를 직접 선택해 오염도를 조절해 보세요.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleRandomizeDirtPattern}
                  data-testid="dirt-randomize-btn"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 transition hover:bg-slate-100"
                >
                  <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                  임의 오염 적용
                </button>
                <button
                  type="button"
                  onClick={handleWashComplete}
                  disabled={isWashing}
                  data-testid="wash-complete-btn"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {isWashing ? '세차 진행 중...' : '세차 완료 (깨끗하게)'}
                </button>
              </div>
            </div>

            <input
              ref={dirtInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={(e) => void handleAnalyzeDirtPhoto(e)}
              data-testid="dirt-photo-input"
              className="sr-only"
            />

            {/* Mode Switcher */}
            <div
              role="radiogroup"
              aria-label="오염도 표시 방식"
              className="mt-4 grid grid-cols-2 gap-2.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={dirtInputMode === 'photo'}
                data-testid="dirt-mode-photo-btn"
                onClick={() => setDirtInputMode('photo')}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                  dirtInputMode === 'photo'
                    ? 'border-[#FF5A1F] bg-orange-50/70 ring-2 ring-orange-200'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                  <Camera className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-slate-900">
                    사진 · 영상으로 오염 표시
                  </span>
                  <span className="block text-[11px] leading-snug text-slate-600">
                    찍은 사진이나 영상에서 차를 찾아 부위별 오염도를 잽니다.
                  </span>
                </span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={dirtInputMode === 'manual'}
                data-testid="dirt-mode-manual-btn"
                onClick={() => setDirtInputMode('manual')}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                  dirtInputMode === 'manual'
                    ? 'border-[#FF5A1F] bg-orange-50/70 ring-2 ring-orange-200'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-800">
                  <MousePointerClick className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-slate-900">
                    직접 선택해서 표시
                  </span>
                  <span className="block text-[11px] leading-snug text-slate-600">
                    3D 베이 차량 부위나 슬라이더로 오염도를 직접 지정합니다.
                  </span>
                </span>
              </button>
            </div>

            {/* Active Mode Content */}
            {dirtInputMode === 'photo' ? (
              <div
                data-testid="dirt-mode-photo-panel"
                className="mt-4 rounded-xl border border-amber-200 bg-amber-50/60 p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-bold text-amber-950">
                      사진 · 영상 자동 오염도 분석
                    </p>
                    <p className="mt-1 text-xs text-amber-900/80">
                      차 전체가 보이는 사진이나 영상을 올리면 배경을 지우고 차에 묻은 먼지와 흙을 부위별로 재서 3D 차량에 반영합니다. 파일은 기기 밖으로 나가지 않습니다.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => dirtInputRef.current?.click()}
                    data-testid="dirt-photo-upload-btn"
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-amber-800 disabled:opacity-60"
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    {isAnalyzing
                      ? '오염도 분석 중...'
                      : '촬영하거나 앨범에서 선택'}
                  </button>
                </div>

                {garageState.lastDirtPhotoPreview ? (
                  <div className="mt-3 flex items-center gap-3 rounded-lg border border-amber-200/80 bg-white p-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={garageState.lastDirtPhotoPreview}
                      alt="최근 오염도 분석 차량 사진"
                      className="h-14 w-20 rounded-md object-cover"
                    />
                    <div className="min-w-0 flex-1 text-xs text-slate-700">
                      <p className="font-bold text-slate-900">
                        최근 분석 완료 · 오염도 {dirt.overallDirtScore}% ({dirt.statusLabel})
                      </p>
                      <p className="mt-0.5 truncate text-slate-500">
                        {dirt.summary}
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div
                data-testid="dirt-mode-manual-panel"
                className="mt-4 space-y-4 rounded-xl border border-amber-200/90 bg-white p-4"
              >
                {/* Quick 7-part camera focus buttons */}
                <div>
                  <p className="flex items-center gap-1 text-xs font-bold text-slate-800">
                    <MapPin
                      className="h-3.5 w-3.5 text-[#FF5A1F]"
                      aria-hidden="true"
                    />
                    부위 바로 선택 (선택 시 3D 카메라 자동 포커스)
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {CAR_PART_META.map((part) => {
                      const isFocused = selectedPart === part.id;
                      const val = partDirt[part.id];
                      return (
                        <button
                          key={part.id}
                          type="button"
                          data-testid={`dirt-part-chip-${part.id}`}
                          aria-pressed={isFocused}
                          onClick={() => {
                            handleSelectPart(part.id, { rotateToPreferred: false });
                            setCameraFocusPart(part.id);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                            isFocused
                              ? 'border-[#FF5A1F] bg-[#FF5A1F] text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          <span>{part.labelKo}</span>
                          <span
                            className={`text-[11px] ${
                              isFocused ? 'text-orange-100' : 'text-slate-500'
                            }`}
                          >
                            {val}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Overall dirtiness slider + numeric input */}
                <div className="rounded-xl border border-amber-200/70 bg-amber-50/40 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="overall-dirt-slider"
                      className="text-xs font-bold text-amber-950"
                    >
                      전체 오염도 일괄 조절 (0~100%)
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
                        className="w-14 rounded-lg border border-amber-300 bg-white px-2 py-0.5 text-right text-xs font-bold text-slate-950"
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
                </div>

                {/* Per-part 7-zone independent dirt sliders */}
                <div className="grid gap-2 sm:grid-cols-2">
                  {CAR_PART_META.map((part) => {
                    const val = partDirt[part.id];
                    const isFocused = selectedPart === part.id;
                    const legacyKey = UNIQUE_LEGACY_ZONE_PARTS[part.id];
                    return (
                      <div
                        key={part.id}
                        className={`rounded-lg border px-2.5 py-2 transition ${
                          isFocused
                            ? 'border-rose-400 bg-rose-50/70'
                            : 'border-slate-200/80 bg-amber-50/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              handleSelectPart(part.id, { rotateToPreferred: false });
                              setCameraFocusPart(part.id);
                            }}
                            className="inline-flex items-center gap-1.5 font-bold text-slate-800 hover:text-rose-700"
                          >
                            <span
                              className={`inline-block h-2 w-2 rounded-full ${
                                isFocused
                                  ? 'bg-rose-600'
                                  : val >= 40
                                    ? 'bg-amber-600'
                                    : 'bg-slate-300'
                              }`}
                            />
                            <span>{part.labelKo}</span>
                            <span className="font-semibold text-slate-500">
                              ({part.dirtTypeKo})
                            </span>
                          </button>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={val}
                              aria-label={`${part.labelKo} 오염도 숫자 입력`}
                              data-testid={`dirt-part-input-${part.id}`}
                              onFocus={() =>
                                handleSelectPart(part.id, {
                                  rotateToPreferred: false,
                                })
                              }
                              onChange={(e) =>
                                handlePartDirtChange(
                                  part.id,
                                  Number(e.target.value),
                                )
                              }
                              className="w-12 rounded-md border border-amber-200 bg-white px-1.5 py-0.5 text-right text-sm font-bold text-slate-900"
                            />
                            <span className="text-xs font-bold text-slate-600">
                              %
                            </span>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={val}
                          aria-label={`${part.labelKo} ${part.dirtTypeKo} 오염도`}
                          data-testid={
                            legacyKey
                              ? `dirt-slider-${legacyKey}`
                              : `dirt-part-slider-${part.id}`
                          }
                          onFocus={() =>
                            handleSelectPart(part.id, {
                              rotateToPreferred: false,
                            })
                          }
                          onChange={(e) => {
                            handleSelectPart(part.id, {
                              rotateToPreferred: false,
                            });
                            handlePartDirtChange(
                              part.id,
                              Number(e.target.value),
                            );
                          }}
                          className="mt-1.5 h-1.5 w-full cursor-pointer accent-amber-600"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quick simulation presets & recommendation shortcut */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-bold text-slate-600">
                  빠른 상태 프리셋:
                </span>
                {DIRT_PRESETS.map((preset) => (
                  <button
                    key={preset.score}
                    type="button"
                    data-testid={`dirt-preset-${preset.score}`}
                    onClick={() => handleApplyDirtPreset(preset.score)}
                    className="rounded-lg border border-amber-300/80 bg-white px-2.5 py-1 text-xs font-semibold text-amber-950 transition hover:bg-amber-100"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              {onRecommendMaterial &&
              (dirt.overallDirtScore > 20 || maxPartScore >= 25) ? (
                <button
                  type="button"
                  data-testid="recommend-from-dirt-btn"
                  onClick={() =>
                    onRecommendMaterial(
                      dirt.recommendedMaterialHint,
                      dirt.recommendedCategoryHint,
                    )
                  }
                  className="text-xs font-bold text-sky-700 underline underline-offset-2 hover:text-sky-900"
                >
                  맞춤 세차용품 바로 보기
                </button>
              ) : null}
            </div>
          </div>
        </div>
        <div className="wash-bay-action-footer" data-testid="wash-bay-action-footer">
          <p className="text-xs font-semibold text-slate-600">
            부위별 오염도·색상·이름 변경을 마쳤으면 <strong className="text-slate-900">차량상태 수정완료</strong>를, 되돌리려면 <strong className="text-slate-900">취소</strong>를 눌러주세요.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="wash-bay-footer-cancel-btn"
              onClick={handleCancelWashBay}
              className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              취소
            </button>
            <button
              type="button"
              data-testid="wash-bay-footer-complete-btn"
              onClick={handleRequestCompleteWashBay}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#FF5A1F] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#e24710]"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              차량상태 수정완료
            </button>
          </div>
        </div>
        </>
      ) : null}

      {/* Modal 1: Confirm Wash Bay Completion */}
      {isCompleteConfirmOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wash-bay-complete-confirm-title"
          data-testid="wash-bay-complete-confirm-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3
              id="wash-bay-complete-confirm-title"
              className="text-lg font-extrabold text-slate-900"
            >
              차량 상태 수정을 정말 모두 완료하셨나요?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              현재까지 수정한 내용(색상: <strong className="text-slate-900">{selectedColor.nameKo}</strong> · 전체 오염도 <strong className="text-slate-900">{dirt.overallDirtScore}%</strong>)이 모두 저장됩니다.
            </p>
            <p className="mt-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
              실수로 완료를 누르더라도 이전 작업은 전부 저장되어 있으며, 다시 차량수정(베이)에 들어가면 이어서 재진행할 수 있습니다.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                data-testid="confirm-keep-editing-btn"
                onClick={() => setIsCompleteConfirmOpen(false)}
                className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
              >
                아니요, 계속 수정
              </button>
              <button
                type="button"
                data-testid="confirm-complete-btn"
                onClick={handleConfirmCompleteWashBay}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#FF5A1F] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#e24710]"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                네, 수정 완료
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal 2: Resume Previous Wash Bay Edit Draft */}
      {isEditorOpen && pendingResumeDraft ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wash-bay-resume-title"
          data-testid="wash-bay-resume-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3
              id="wash-bay-resume-title"
              className="text-lg font-extrabold text-slate-900"
            >
              이전 차량 수정작업을 재진행하시겠습니까?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              이전에 저장된 수정 기록(전체 오염도{' '}
              <strong className="text-slate-900">
                {pendingResumeDraft.dirt.overallDirtScore}%
              </strong>
              )이 있습니다. 이어서 작업하거나 처음부터 새로 시작할 수 있습니다.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-testid="wash-bay-resume-restart-btn"
                onClick={handleResumeDraftRestart}
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
              >
                처음부터
              </button>
              <button
                type="button"
                data-testid="wash-bay-resume-continue-btn"
                onClick={handleResumeDraftContinue}
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#FF5A1F] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#e24710]"
              >
                이어하기
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
