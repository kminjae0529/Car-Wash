'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Eye,
  EyeOff,
  ImagePlus,
  MapPin,
  Palette,
  Pencil,
  PictureInPicture2,
  RotateCcw,
  RotateCw,
  Shuffle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ANGLE_LABELS_KO,
  ANGLE_ORDER,
  CarSilhouette360,
  type DirtMetricKey,
} from '@/components/features/CarSilhouette360';
import { WashBay3DRoom } from '@/components/features/WashBay3DRoom';
import { describeDirtSymptoms } from '@/lib/car-dirt-renderer';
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
  resolveVehicleColorPreset,
} from '@/data/vehicle-colors';
import { getVehicleTurntableData } from '@/data/vehicle-photos';
import { addWashLogEntry } from '@/lib/wash-log-storage';
import {
  CAR_PART_META,
  CAR_PART_META_MAP,
  analyzeCarPhotoFile,
  createCleanDirtResult,
  createManualDirtResult,
  createPartDirtResult,
  getPartDirtLevels,
  resizeImageFileToDataUrl,
} from '@/lib/dirt-analyzer';
import type {
  CarAngleId,
  CarPartId,
  ProductCategory,
  SurfaceMaterialId,
  VehicleModel,
} from '@/types/wash';

export interface MyCarGarageWidgetProps {
  tools: React.ReactNode;
  vehicle: VehicleModel;
  materialId: SurfaceMaterialId;
  selectedYearLabel?: string;
  overridePhotoSrc?: string;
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

const DIRT_PRESETS = [
  { label: '갓 세차함 (0%)', score: 0 },
  { label: '일상 먼지 (35%)', score: 35 },
  { label: '비 온 뒤 진흙·물때 (72%)', score: 72 },
  { label: '장거리 오염 (92%)', score: 92 },
] as const;

const PART_QUICK_PRESETS = [
  { label: '깨끗 0%', score: 0 },
  { label: '가벼움 25%', score: 25 },
  { label: '보통 50%', score: 50 },
  { label: '심함 80%', score: 80 },
  { label: '극심 95%', score: 95 },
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
  overridePhotoSrc,
  isFloatingWidgetOpen: controlledFloatingOpen,
  onToggleFloatingWidget,
  tools,
  isEditorOpen: controlledEditorOpen,
  onToggleEditor,
  onRecommendMaterial,
}: MyCarGarageWidgetProps) {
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
  const [internalFloatingOpen, setInternalFloatingOpen] = useState(true);
  const [internalEditorOpen, setInternalEditorOpen] = useState(false);
  const [highlightedDirtKey, setHighlightedDirtKey] =
    useState<DirtMetricKey | null>(null);
  const [showDirtMarkers, setShowDirtMarkers] = useState(true);

  const { activeAngle, frameIndex, studioTiltDeg, autoSpin, dirtSeed, selectedPart } =
    viewState;

  const isFloatingWidgetOpen =
    controlledFloatingOpen !== undefined
      ? controlledFloatingOpen
      : internalFloatingOpen;
  const toggleFloatingWidget = () => {
    if (onToggleFloatingWidget) {
      onToggleFloatingWidget();
    } else {
      setInternalFloatingOpen((prev) => !prev);
    }
  };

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
  const washTimerRef = useRef<number | null>(null);
  const [isWashing, setIsWashing] = useState(false);
  const [washSequenceId, setWashSequenceId] = useState(0);

  const updateGarage = (
    updater: (prev: VehicleGarageState) => VehicleGarageState,
  ) => {
    updateClientGarageState(vehicle.id, updater);
  };

  const vehicleColors = getVehicleColorPresets(vehicle.id);
  const selectedColor = resolveVehicleColorPreset(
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
      setStatusNotice(
        '사진을 분석할 수 없습니다. JPG/PNG 이미지를 선택해 주세요.',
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
      const resized = await resizeImageFileToDataUrl(file, 720, 0.78);
      updateGarage((prev) => ({
        ...prev,
        viewMode: 'photos',
        photos: {
          ...prev.photos,
          [angle]: resized,
        },
      }));
      setGarageViewAngle(vehicle.id, angle);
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
    const preWashScore = garageState.dirt.overallDirtScore;
    if (washTimerRef.current !== null) {
      window.clearTimeout(washTimerRef.current);
    }
    setIsWashing(true);
    setWashSequenceId((prev) => prev + 1);
    washTimerRef.current = window.setTimeout(() => {
      setIsWashing(false);
      washTimerRef.current = null;
    }, 2550);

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
    setShowDirtMarkers(true);
    setHighlightedDirtKey(meta.legacyMetricKey);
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
  const selectedPartMeta = CAR_PART_META_MAP[selectedPart];
  const selectedPartValue = partDirt[selectedPart];
  const maxPartScore = Math.max(...Object.values(partDirt));
  const customCarName = garageState.customName?.trim() || '';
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
    angle: CarAngleId;
  }> = [
    { id: 'front', label: '정면', degree: 0, angle: 'front' },
    { id: 'front-right', label: '전측방(우)', degree: 36, angle: 'front' },
    { id: 'right', label: '우측방', degree: 90, angle: 'right' },
    { id: 'rear-right', label: '후측방(우)', degree: 135, angle: 'rear' },
    { id: 'rear', label: '후방', degree: 180, angle: 'rear' },
    { id: 'rear-left', label: '후측방(좌)', degree: 225, angle: 'rear' },
    { id: 'left', label: '좌측방', degree: 270, angle: 'left' },
    { id: 'front-left', label: '전측방(좌)', degree: 324, angle: 'front' },
  ];

  const vehicleTurntable = getVehicleTurntableData(vehicle.id);
  const currentViewDegree =
    vehicleTurntable.frames[frameIndex]?.degree ??
    (activeAngle === 'front'
      ? 0
      : activeAngle === 'right'
        ? 90
        : activeAngle === 'rear'
          ? 180
          : 270);

  const activeBayViewpointId = (() => {
    let bestId = 'front';
    let bestDiff = Infinity;
    for (const vp of BAY_VIEWPOINTS) {
      const diff = Math.abs((((currentViewDegree - vp.degree + 540) % 360) - 180));
      if (diff < bestDiff) {
        bestDiff = diff;
        bestId = vp.id;
      }
    }
    return bestId;
  })();

  const walkRafRef = useRef<number | null>(null);
  const [smoothCamDeg, setSmoothCamDeg] = useState<number>(currentViewDegree);
  const smoothCamDegRef = useRef<number>(currentViewDegree);
  const [isWalkingViewpoint, setIsWalkingViewpoint] = useState(false);
  const [floorHover, setFloorHover] = useState<{
    x: number;
    y: number;
    label: string;
    zone: 'left' | 'right' | 'center';
  } | null>(null);
  const [floorRipple, setFloorRipple] = useState<{
    id: number;
    x: number;
    y: number;
  } | null>(null);
  const bayFloorZoneRef = useRef<HTMLDivElement | null>(null);

  const stopWalkAnimation = () => {
    if (walkRafRef.current !== null) {
      window.cancelAnimationFrame(walkRafRef.current);
      walkRafRef.current = null;
    }
    setIsWalkingViewpoint(false);
  };

  useEffect(() => {
    return () => {
      if (walkRafRef.current !== null) {
        window.cancelAnimationFrame(walkRafRef.current);
        walkRafRef.current = null;
      }
    };
  }, []);

  // Sync smoothCamDeg immediately when user manually drags/slides the 360° car outside walk animation
  const syncSmoothCamToDegree = (deg: number) => {
    const prev = smoothCamDegRef.current;
    let delta = ((deg - prev) % 360 + 540) % 360 - 180;
    if (Number.isNaN(delta)) delta = 0;
    const next = prev + delta;
    smoothCamDegRef.current = next;
    setSmoothCamDeg(next);
  };

  const findClosestFrameIndexForDegree = (targetDeg: number) => {
    let bestIdx = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < vehicleTurntable.frames.length; i++) {
      const frame = vehicleTurntable.frames[i];
      if (!frame) continue;
      const diff = Math.abs((((frame.degree - targetDeg + 540) % 360) - 180));
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  const walkToBayDegree = (
    targetDeg: number,
    fallbackAngle: CarAngleId,
    onArrived?: () => void,
  ) => {
    stopWalkAnimation();
    setCameraFocusPart(null);

    const startDeg = smoothCamDegRef.current;
    const normalizedStart = ((startDeg % 360) + 360) % 360;
    let shortestDelta = ((targetDeg - normalizedStart + 540) % 360) - 180;
    if (Math.abs(shortestDelta) < 0.5) {
      onArrived?.();
      return;
    }
    if (shortestDelta === -180) shortestDelta = 180;

    const endDeg = startDeg + shortestDelta;
    const durationMs = Math.max(320, Math.min(820, Math.abs(shortestDelta) * 4.4));
    const startTime = performance.now();
    const isVr = vehicleTurntable.mode === 'vr360' && vehicleTurntable.frames.length > 1;
    let lastSyncedFrame = -1;

    setIsWalkingViewpoint(true);

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth easeInOutCubic walking stride
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const currentDeg = startDeg + shortestDelta * eased;
      smoothCamDegRef.current = currentDeg;
      setSmoothCamDeg(currentDeg);

      if (isVr) {
        const normalized = ((currentDeg % 360) + 360) % 360;
        const nextFrameIdx = findClosestFrameIndexForDegree(normalized);
        if (nextFrameIdx !== lastSyncedFrame) {
          lastSyncedFrame = nextFrameIdx;
          const chosen = vehicleTurntable.frames[nextFrameIdx];
          updateClientGarageViewState(vehicle.id, (prev) => ({
            ...prev,
            activeAngle: chosen?.angleGroup ?? fallbackAngle,
            frameIndex: nextFrameIdx,
            autoSpin: false,
          }));
        }
      } else if (t >= 0.5 && lastSyncedFrame !== 1) {
        lastSyncedFrame = 1;
        setGarageViewAngle(vehicle.id, fallbackAngle);
      }

      if (t < 1) {
        walkRafRef.current = window.requestAnimationFrame(tick);
      } else {
        smoothCamDegRef.current = endDeg;
        setSmoothCamDeg(endDeg);
        walkRafRef.current = null;
        setIsWalkingViewpoint(false);
        onArrived?.();
      }
    };

    walkRafRef.current = window.requestAnimationFrame(tick);
  };

  const handleSelectBayViewpoint = (targetDeg: number, fallbackAngle: CarAngleId) => {
    walkToBayDegree(targetDeg, fallbackAngle);
  };

  const handleStepBayViewpoint = (direction: -1 | 1, steps = 1) => {
    const currentIdx = BAY_VIEWPOINTS.findIndex((vp) => vp.id === activeBayViewpointId);
    const safeIdx = currentIdx >= 0 ? currentIdx : 0;
    const nextVp =
      BAY_VIEWPOINTS[
        (safeIdx + direction * steps + BAY_VIEWPOINTS.length * 4) %
          BAY_VIEWPOINTS.length
      ];
    if (nextVp) {
      walkToBayDegree(nextVp.degree, nextVp.angle);
    }
  };

  const handleBayFloorMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!isEditorOpen) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, input, a, label')) {
      setFloorHover(null);
      return;
    }
    const el = bayFloorZoneRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = event.clientX - rect.left;
    const relY = event.clientY - rect.top;
    const pctX = relX / Math.max(1, rect.width);
    const pctY = relY / Math.max(1, rect.height);
    if (pctY < 0.36) {
      setFloorHover(null);
      return;
    }
    const zone: 'left' | 'right' | 'center' =
      pctX < 0.35 ? 'left' : pctX > 0.65 ? 'right' : 'center';
    const label =
      zone === 'left'
        ? '클릭 → 왼쪽으로 걸어 이동'
        : zone === 'right'
          ? '클릭 → 오른쪽으로 걸어 이동'
          : cameraFocusPart
            ? '클릭 → 전체 시점 복귀'
            : '클릭 → 가까이 보기';
    setFloorHover({ x: relX, y: relY, label, zone });
  };

  const handleBayFloorClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!isEditorOpen) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, input, a, label')) {
      return;
    }
    const el = bayFloorZoneRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = event.clientX - rect.left;
    const relY = event.clientY - rect.top;
    const pctX = relX / Math.max(1, rect.width);
    const pctY = relY / Math.max(1, rect.height);
    if (pctY < 0.36) return;

    setFloorRipple((prev) => ({
      id: (prev?.id ?? 0) + 1,
      x: relX,
      y: relY,
    }));
    if (pctX < 0.35) {
      handleStepBayViewpoint(-1, 1);
    } else if (pctX > 0.65) {
      handleStepBayViewpoint(1, 1);
    } else if (cameraFocusPart) {
      setCameraFocusPart(null);
    } else {
      setCameraFocusPart(selectedPart);
    }
  };

  const handleEnterWashBay = () => {
    stopWalkAnimation();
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
    setCameraFocusPart(null);
    setStatusNotice(null);
    updateClientGarageViewState(vehicle.id, (prev) => ({
      ...prev,
      autoSpin: false,
    }));
    setGarageViewAngle(vehicle.id, 'front');
    smoothCamDegRef.current = 0;
    setSmoothCamDeg(0);
    setEditorOpen(true);
  };

  const handleCompleteWashBay = () => {
    stopWalkAnimation();
    washBaySnapshotRef.current = null;
    setCameraFocusPart(null);
    setIsEditingIdentityName(false);
    setEditorOpen(false);
    setStatusNotice('차량 상태 수정이 완료되어 홈 스튜디오로 돌아왔습니다.');
  };

  const handleCancelWashBay = () => {
    stopWalkAnimation();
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
        {/* True 3D Self-Wash Bay Room (Car stays parked in center while your camera walks around in 3D!) */}
        {isEditorOpen ? (
          <>
            <WashBay3DRoom
              cameraAngleDeg={smoothCamDeg}
              zoomScale={cameraFocusPart ? 1.35 : 1}
              onWalkToDegree={handleSelectBayViewpoint}
            />
            <div className="wash-bay-360-vignette" aria-hidden="true" />
          </>
        ) : null}

        {/* Self-Wash Bay Top HUD (only when editing inside bay) */}
        {isEditorOpen ? (
            <div className="wash-bay-hud" data-testid="wash-bay-hud">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-md">
                  <span className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
                  BAY 01 · 셀프 세차장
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
                  onClick={handleCompleteWashBay}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-[#FF5A1F] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#e24710]"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  차량상태 수정완료
                </button>
              </div>
            </div>
        ) : null}

        {/* LITHIC-inspired subtle analog film grain & oversized parallax watermark */}
        <div className="studio-grain" aria-hidden="true" />
        <div className="studio-watermark" aria-hidden="true">
          {(vehicle.modelNameEn || vehicle.modelNameKo).toUpperCase()}
        </div>

        <div className="studio-inner">
          {!isEditorOpen ? (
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
              차량을 클릭하면 셀프 세차장 베이로 입장합니다
            </p>
          </div>
          ) : null}
          <div
            ref={bayFloorZoneRef}
            onMouseMove={isEditorOpen ? handleBayFloorMouseMove : undefined}
            onMouseLeave={isEditorOpen ? () => setFloorHover(null) : undefined}
            onClick={isEditorOpen ? handleBayFloorClick : undefined}
            className="studio-stage-parallax relative"
          >
          {/* Naver Roadview 3D Floor Hover Cursor & Click Ripple */}
          {isEditorOpen ? (
            <div className="roadview-floor-layer" aria-hidden="true">
              {floorHover ? (
                <>
                  <div
                    className="roadview-floor-cursor"
                    style={{ left: `${floorHover.x}px`, top: `${floorHover.y}px` }}
                  />
                  <div
                    className="roadview-floor-label"
                    style={{ left: `${floorHover.x}px`, top: `${floorHover.y}px` }}
                  >
                    {floorHover.label}
                  </div>
                </>
              ) : null}
              {floorRipple ? (
                <div
                  key={floorRipple.id}
                  className="roadview-click-ripple"
                  style={{ left: `${floorRipple.x}px`, top: `${floorRipple.y}px` }}
                />
              ) : null}
            </div>
          ) : null}
          {/* Naver Roadview 3D Perspective Ground Waypoint Pads on the Wet Epoxy Floor */}
          {isEditorOpen ? (
            <>
              <button
                type="button"
                data-testid="bay-walk-left-btn"
                aria-label="왼쪽으로 한 걸음 이동"
                onClick={(e) => {
                  e.stopPropagation();
                  handleStepBayViewpoint(-1, 1);
                }}
                className="roadview-ground-pad roadview-ground-pad--left"
              >
                <span className="roadview-ground-pad-disc">
                  <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="roadview-ground-pad-text">좌측 이동</span>
              </button>
              <button
                type="button"
                data-testid="bay-walk-far-left-btn"
                aria-label="좌측 측면으로 이동"
                onClick={(e) => {
                  e.stopPropagation();
                  handleStepBayViewpoint(-1, 2);
                }}
                className="roadview-ground-pad roadview-ground-pad--far-left hidden sm:flex"
              >
                <span className="roadview-ground-pad-disc !h-11 !w-11">
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="roadview-ground-pad-text">옆면으로</span>
              </button>
              <button
                type="button"
                data-testid="bay-walk-right-btn"
                aria-label="오른쪽으로 한 걸음 이동"
                onClick={(e) => {
                  e.stopPropagation();
                  handleStepBayViewpoint(1, 1);
                }}
                className="roadview-ground-pad roadview-ground-pad--right"
              >
                <span className="roadview-ground-pad-disc">
                  <ChevronRight className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="roadview-ground-pad-text">우측 이동</span>
              </button>
              <button
                type="button"
                data-testid="bay-walk-far-right-btn"
                aria-label="우측 측면으로 이동"
                onClick={(e) => {
                  e.stopPropagation();
                  handleStepBayViewpoint(1, 2);
                }}
                className="roadview-ground-pad roadview-ground-pad--far-right hidden sm:flex"
              >
                <span className="roadview-ground-pad-disc !h-11 !w-11">
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="roadview-ground-pad-text">옆면으로</span>
              </button>
            </>
          ) : null}
          <div
            className={isEditorOpen && isWalkingViewpoint ? 'wash-bay-walking-pulse' : undefined}
          >
          <CarSilhouette360
            vehicleId={vehicle.id}
            vehicleName={`${vehicle.brand} ${vehicle.modelNameKo}`}
            segment={vehicle.segment}
            color={selectedColor}
            materialId={materialId}
            activeAngle={activeAngle}
            onAngleChange={(nextAngle) => {
              stopWalkAnimation();
              updateClientGarageViewState(vehicle.id, (prev) => ({
                ...prev,
                activeAngle: nextAngle,
              }));
            }}
            frameIndex={frameIndex}
            onFrameIndexChange={(nextIdx) => {
              stopWalkAnimation();
              const nextDeg = vehicleTurntable.frames[nextIdx]?.degree;
              if (nextDeg !== undefined) {
                syncSmoothCamToDegree(nextDeg);
              }
              updateClientGarageViewState(vehicle.id, (prev) => ({
                ...prev,
                frameIndex: nextIdx,
              }));
            }}
            studioTiltDeg={studioTiltDeg}
            onStudioTiltDegChange={(nextTilt) =>
              updateClientGarageViewState(vehicle.id, (prev) => ({
                ...prev,
                studioTiltDeg: nextTilt,
              }))
            }
            viewMode={garageState.viewMode}
            photos={garageState.photos}
            dirt={dirt}
            dirtSeed={dirtSeed}
            overridePhotoSrc={overridePhotoSrc}
            highlightedDirtKey={highlightedDirtKey}
            selectedPart={selectedPart}
            onSelectPart={(partId) => {
              handleSelectPart(partId, { rotateToPreferred: !isEditorOpen });
              setCameraFocusPart(partId);
              if (!isEditorOpen) {
                handleEnterWashBay();
              }
            }}
            showDirtMarkers={isEditorOpen && showDirtMarkers}
            onSelectDirtZone={(key) => {
              setHighlightedDirtKey(key);
              if (!isEditorOpen) {
                handleEnterWashBay();
              }
            }}
            onCarTap={() => {
              if (isEditorOpen) {
                setCameraFocusPart(null);
              } else {
                handleEnterWashBay();
              }
            }}
            onQuickUploadPhoto={() => quickPhotoInputRef.current?.click()}
            isEditorOpen={isEditorOpen}
            disableDragRotation={isEditorOpen}
            cameraFocusPart={isEditorOpen ? cameraFocusPart : null}
            onClearCameraFocus={() => setCameraFocusPart(null)}
            autoSpin={autoSpin}
            isWashing={isWashing}
            washSequenceId={washSequenceId}
          />
          </div>
          </div>
        </div>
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
                    onClick={() => handleSelectBayViewpoint(vp.degree, vp.angle)}
                    className={`min-h-[32px] rounded-full px-3 text-xs font-bold transition ${
                      isSelected
                        ? 'bg-[#FF5A1F] text-white shadow-sm'
                        : 'border border-white/20 bg-white/10 text-slate-200 backdrop-blur-md hover:bg-white/20'
                    }`}
                  >
                    {vp.label}
                  </button>
                );
              })}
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
                onClick={() => setGarageViewAngle(vehicle.id, angle)}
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
            onClick={() => setShowDirtMarkers((prev) => !prev)}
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

      {/* Hidden quick photo input for non-OEM / discontinued models */}
      <input
        ref={quickPhotoInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => {
          setEditorOpen(true);
          void handleUploadAnglePhoto(activeAngle, e);
        }}
        className="sr-only"
      />
      {isEditorOpen ? (
        <div
          data-testid="car-state-editor-panel"
          className="editor-grid"
        >
          {/* 1. Vehicle Color Selection */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                <Palette
                  className="h-4 w-4 text-sky-700"
                  aria-hidden="true"
                />
                {vehicle.modelNameKo} 출시 순정 색상 ({vehicleColors.length}종)
              </h3>
              <span className="truncate text-xs font-semibold text-slate-600">
                {selectedColor.nameKo}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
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
                    {preset.isMatteDefault ? (
                      <span className="rounded bg-slate-200 px-1 text-[9px] font-bold text-slate-700">
                        무광
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Car Photo Dirtiness Scanner + Per-Part Controls */}
          <div className="rounded-2xl border border-transparent bg-amber-50/60 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
              <Droplets
                className="h-4 w-4 text-amber-700"
                aria-hidden="true"
              />
              내 차 오염도 스캔 &amp; 부위별 설정
            </h3>
            <p className="mt-1 text-xs text-amber-900/85">
              차량 사진을 업로드하거나 본닛·휠·타이어·도어·유리 등 각
              부위별 오염도를 따로 조절해 보세요.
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
                  <span className="text-xs font-bold text-amber-900">
                    %
                  </span>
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

              {/* Per-part 7-zone independent dirt sliders */}
              <div className="mt-2.5 space-y-2 border-t border-amber-100 pt-2.5">
                <p className="flex items-center gap-1 text-xs font-bold text-amber-900">
                  <MapPin
                    className="h-3 w-3 text-amber-700"
                    aria-hidden="true"
                  />
                  차량 부위별 개별 조절 (본닛·휠·타이어·도어·유리·범퍼·루프)
                </p>
                {CAR_PART_META.map((part) => {
                  const val = partDirt[part.id];
                  const isFocused = selectedPart === part.id;
                  const legacyKey = UNIQUE_LEGACY_ZONE_PARTS[part.id];
                  return (
                    <div
                      key={part.id}
                      onMouseEnter={() =>
                        setHighlightedDirtKey(part.legacyMetricKey)
                      }
                      onMouseLeave={() =>
                        setHighlightedDirtKey((prev) =>
                          prev === part.legacyMetricKey ? null : prev,
                        )
                      }
                      className={`rounded-lg border px-2.5 py-2 transition ${
                        isFocused
                          ? 'border-rose-400 bg-rose-50/70'
                          : 'border-transparent bg-amber-50/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => handleSelectPart(part.id)}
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
                            className="w-12 rounded-md border border-amber-200 bg-white px-1.5 py-0.5 text-right text-base font-bold text-slate-900"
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

            {/* Quick simulation presets */}
            <div className="mt-2.5">
              <p className="text-xs font-bold text-amber-900/80">
                빠른 전체 상태 프리셋:
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {DIRT_PRESETS.map((preset) => (
                  <button
                    key={preset.score}
                    type="button"
                    data-testid={`dirt-preset-${preset.score}`}
                    onClick={() => handleApplyDirtPreset(preset.score)}
                    className="rounded-lg border border-amber-300/80 bg-white px-2 py-1 text-xs font-semibold text-amber-950 transition hover:bg-amber-100"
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
              <h3 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                <ImagePlus
                  className="h-4 w-4 text-sky-700"
                  aria-hidden="true"
                />
                내 차 4방면 360° 사진 등록
              </h3>
              <span className="text-xs font-semibold text-slate-600">
                {uploadedPhotoCount} / 4 등록됨
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              전·우·후·좌 4방면을 촬영하면 360° 위젯에서 본인 차량을 직접
              돌려볼 수 있습니다. (브라우저 로컬 저장)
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
                        onChange={(e) =>
                          void handleUploadAnglePhoto(angle, e)
                        }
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
                        <Trash2
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
      {isEditorOpen ? (
      <>
      <div className="garage-management">
        <div className="dirt-panel">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="panel-heading">부위별 오염도 <span>{dirt.overallDirtScore}%</span></h3>
              <p className="mt-1 text-sm text-slate-600">
                {dirt.summary}
              </p>
            </div>
            {dirt.overallDirtScore > 0 || maxPartScore > 0 ? (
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
            className="mt-4 h-1 w-full overflow-hidden accent-orange-600"
          />

          {/* R2: Per-Part Interactive Selector Chips */}
          <div className="mt-3">
            <div className="part-options" role="group" aria-label="오염도 조절 부위">
              {CAR_PART_META.map((part) => {
                const val = partDirt[part.id];
                const isSelected = selectedPart === part.id;
                const legacyZoneKey = UNIQUE_LEGACY_ZONE_PARTS[part.id];
                return (
                  <button
                    key={part.id}
                    type="button"
                    data-testid={`dirt-part-chip-${part.id}`}
                    aria-pressed={isSelected}
                    onClick={() => {
                      handleSelectPart(part.id, { rotateToPreferred: false });
                      const targetDeg =
                        part.preferredAngle === 'front'
                          ? 0
                          : part.preferredAngle === 'right'
                            ? 90
                            : part.preferredAngle === 'rear'
                              ? 180
                              : 270;
                      walkToBayDegree(targetDeg, part.preferredAngle, () => {
                        setCameraFocusPart(part.id);
                      });
                    }}
                    className="part-option"
                  >
                    <div
                      data-testid={
                        legacyZoneKey
                          ? `dirt-summary-zone-${legacyZoneKey}`
                          : undefined
                      }
                      className="flex items-center justify-between gap-1"
                    >
                      <span className="truncate text-xs font-bold text-slate-900">
                        {part.shortLabelKo}
                      </span>
                      <span
                        className={`text-xs font-bold ${
                          isSelected
                            ? 'text-orange-700'
                            : val >= 50
                              ? 'text-amber-800'
                              : 'text-slate-800'
                        }`}
                      >
                        {val}%
                      </span>
                    </div>
                    <p className="font-medium text-slate-600">
                      {part.dirtTypeKo}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Quick inline adjuster for the currently selected part */}
            <div
              data-testid="selected-part-adjuster"
              className="part-adjuster"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-orange-600" />
                  <span className="text-xs font-bold text-slate-950">
                    선택 부위: {selectedPartMeta.labelKo}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    ({selectedPartMeta.dirtTypeKo})
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={selectedPartValue}
                    aria-label={`${selectedPartMeta.labelKo} 오염도 숫자 입력`}
                    data-testid="selected-part-dirt-input"
                    onChange={(e) =>
                      handlePartDirtChange(
                        selectedPart,
                        Number(e.target.value),
                      )
                    }
                    className="w-14 rounded-lg border border-slate-300 bg-white px-2 py-0.5 text-right text-xs font-bold text-slate-950"
                  />
                  <span className="text-xs font-bold text-slate-700">
                    %
                  </span>
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={100}
                value={selectedPartValue}
                aria-label={`${selectedPartMeta.labelKo} 오염도 슬라이더`}
                data-testid="selected-part-dirt-slider"
                onChange={(e) =>
                  handlePartDirtChange(
                    selectedPart,
                    Number(e.target.value),
                  )
                }
                className="mt-2 h-2 w-full cursor-pointer accent-orange-600"
              />

              <div className="mt-2 flex flex-wrap gap-1.5">
                {PART_QUICK_PRESETS.map((preset) => (
                  <button
                    key={preset.score}
                    type="button"
                    data-testid={`part-preset-${preset.score}`}
                    onClick={() =>
                      handlePartDirtChange(selectedPart, preset.score)
                    }
                    className={`rounded-lg border px-2 py-1 text-xs font-bold transition ${
                      selectedPartValue === preset.score
                        ? 'border-orange-500 bg-orange-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Detailed visual symptom list showing HOW the car is dirty */}
          {dirt.overallDirtScore > 0 || maxPartScore >= 15 ? (
            <ul className="mt-3 space-y-1 rounded-xl border border-transparent bg-amber-50/70 p-2.5 text-xs text-amber-950">
              {describeDirtSymptoms(dirt).map((symptom) => (
                <li
                  key={symptom.zone}
                  className="flex items-start gap-1.5"
                >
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
        <aside className="garage-tools" aria-label="차량 및 위젯 관리">
          <h3 className="panel-heading">내 차 관리</h3>
          {tools}
          <button
            type="button"
            onClick={toggleFloatingWidget}
            aria-pressed={isFloatingWidgetOpen}
            data-testid="toggle-floating-widget-btn"
            className="view-action"
          >
            <PictureInPicture2 className="h-3.5 w-3.5" aria-hidden="true" />
            {isFloatingWidgetOpen ? '미니 위젯 숨기기' : '미니 위젯 띄우기'}
          </button>
        </aside>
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
            onClick={handleCompleteWashBay}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#FF5A1F] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#e24710]"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            차량상태 수정완료
          </button>
        </div>
      </div>
      </>
      ) : null}
    </section>
  );
}
