'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  BellRing,
  Check,
  Copy,
  ExternalLink,
  Laptop,
  MonitorUp,
  Pencil,
  RotateCcw,
  Smartphone,
  Video,
  Wrench,
  X,
} from 'lucide-react';
import { CarSilhouette360 } from '@/components/features/CarSilhouette360';
import { TUNING_CATEGORIES } from '@/data/tuning-options';
import { TuningStudioModal } from '@/components/features/TuningStudioModal';
import { Video360CaptureModal } from '@/components/features/Video360CaptureModal';
import { getVehicleTurntableData } from '@/data/vehicle-photos';
import { resolveActiveColor, useUserTurntable } from '@/lib/user-turntable-registry';
import {
  getClientGarageSnapshot,
  getClientGarageViewSnapshot,
  getServerGarageSnapshot,
  getServerGarageViewSnapshot,
  setGarageViewAngle,
  subscribeGarageStore,
  updateClientGarageState,
} from '@/lib/car-garage-storage';
import {
  getClientTunedCarState,
  getServerTunedCarState,
  subscribeTunedCar,
  updateTunedCar,
} from '@/lib/tuned-car-storage';
import { openTuningWidget, openWidgetWindow } from '@/lib/widget-window';
import { getCarMoodReaction } from '@/lib/car-mood-reaction';
import type { SurfaceMaterialId, VehicleModel } from '@/types/wash';

export interface ScreenWidgetLauncherProps {
  vehicle: VehicleModel;
  materialId: SurfaceMaterialId;
  overridePhotoSrc?: string;
}

export function ScreenWidgetLauncher({
  vehicle,
  materialId,
  overridePhotoSrc,
}: ScreenWidgetLauncherProps) {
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

  const tuned = useSyncExternalStore(
    subscribeTunedCar,
    getClientTunedCarState,
    getServerTunedCarState,
  );
  const [isTuningOpen, setIsTuningOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModalOpen]);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [isWidgetHovered, setIsWidgetHovered] = useState(false);
  const [lockScreenEnabled, setLockScreenEnabled] = useState(false);
  const [lockScreenFeedback, setLockScreenFeedback] = useState<string | null>(
    null,
  );
  const [copiedScript, setCopiedScript] = useState(false);
  const [liveSnapshotUrl, setLiveSnapshotUrl] = useState<string | null>(null);
  const pillPreviewRef = useRef<HTMLDivElement | null>(null);

  const userTurntable = useUserTurntable(vehicle.id);
  const selectedColor = resolveActiveColor(
    userTurntable,
    vehicle.id,
    garageState.colorId,
  );
  const { dirt } = garageState;
  const turntable =
    userTurntable?.turntable ?? getVehicleTurntableData(vehicle.id);
  const primaryImageSrc =
    (userTurntable ? undefined : overridePhotoSrc) ??
    turntable.frames[turntable.defaultFrameIndex]?.src ??
    turntable.frames[0]?.src ??
    '/favicon.ico';

  const statusText =
    dirt.overallDirtScore > 0
      ? `오염도 ${dirt.overallDirtScore}%`
      : '청결 100%';
  const customName = garageState.customName?.trim() || '';
  const displayName = customName || vehicle.modelNameKo;
  const mood = getCarMoodReaction(dirt.overallDirtScore);

  // What the menu bar and lock screen show: the selected car, or the tuned 3D car
  const isTunedShown = tuned.widgetSubject === 'tuned';
  const sharedName = isTunedShown
    ? tuned.car.name
    : customName || `${vehicle.brand} ${vehicle.modelNameKo}`;
  const sharedColorName = isTunedShown
    ? (TUNING_CATEGORIES.flatMap(({ groups }) => groups)
        .find(({ field }) => field === 'paintHex')
        ?.options.find(({ value }) => value === tuned.car.paintHex)?.labelKo ??
      '커스텀 도색')
    : selectedColor.nameKo;
  const sharedStatus = isTunedShown ? '튜닝 완료' : statusText;
  const sharedImage = isTunedShown ? tuned.snapshot : liveSnapshotUrl;

  const handleOpenNameEditor = () => {
    setDraftName(customName || vehicle.modelNameKo);
    setIsEditingName(true);
  };

  const handleSaveCustomName = () => {
    const trimmed = draftName.trim().slice(0, 24);
    updateClientGarageState(vehicle.id, (prev) => ({
      ...prev,
      customName:
        trimmed.length > 0 && trimmed !== vehicle.modelNameKo
          ? trimmed
          : undefined,
    }));
    setIsEditingName(false);
  };

  const handleResetCustomName = () => {
    updateClientGarageState(vehicle.id, (prev) => ({
      ...prev,
      customName: undefined,
    }));
    setDraftName(vehicle.modelNameKo);
    setIsEditingName(false);
  };

  const captureCompositeCarSnapshot = useCallback((): string | null => {
    if (typeof document === 'undefined') return null;
    const stageEl =
      document.querySelector<HTMLElement>('[data-testid="car-360-stage"]') ??
      pillPreviewRef.current;
    if (!stageEl) return null;

    const outW = 128;
    const outH = 72;
    const offscreen = document.createElement('canvas');
    offscreen.width = outW;
    offscreen.height = outH;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return null;

    const canvases = Array.from(stageEl.querySelectorAll('canvas'));
    const paintCanvas =
      stageEl.querySelector<HTMLCanvasElement>(
        '[data-testid="car-360-canvas"], [data-testid="car-360-canvas-compact"]',
      ) ?? canvases[0] ?? null;
    const dirtCanvas =
      canvases.find((c) => c !== paintCanvas && c.width > 0 && c.height > 0) ??
      null;
    const rawImg = stageEl.querySelector<HTMLImageElement>('img');

    let drewBase = false;
    if (paintCanvas && paintCanvas.width > 0 && paintCanvas.height > 0) {
      const style = window.getComputedStyle(paintCanvas);
      if (style.opacity !== '0' && style.display !== 'none') {
        try {
          ctx.drawImage(paintCanvas, 0, 0, outW, outH);
          drewBase = true;
        } catch {
          drewBase = false;
        }
      }
    }
    if (!drewBase && rawImg && rawImg.complete && rawImg.naturalWidth > 0) {
      try {
        ctx.drawImage(rawImg, 0, 0, outW, outH);
        drewBase = true;
      } catch {
        drewBase = false;
      }
    }
    if (!drewBase) return null;

    if (dirtCanvas) {
      try {
        ctx.drawImage(dirtCanvas, 0, 0, outW, outH);
      } catch {
        // Ignore dirt draw failure
      }
    }

    try {
      return offscreen.toDataURL('image/png');
    } catch {
      return null;
    }
  }, []);

  // 1) Broadcast live updates (including exact recolored + dirty car composite image)
  // to standalone /widget windows, native macOS Menu Bar app, and Mobile Lock Screen
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel('car-wash-widget-sync');
      channel.postMessage({
        vehicleId: vehicle.id,
        materialId,
        colorId: selectedColor.id,
        dirtScore: dirt.overallDirtScore,
        updatedAt: Date.now(),
      });
      channel.close();
    }

    const syncTimer = window.setTimeout(() => {
      const carSnapshot = captureCompositeCarSnapshot();
      if (carSnapshot) {
        setLiveSnapshotUrl(carSnapshot);
      }
      const snapshotDataUrl = isTunedShown ? tuned.snapshot : carSnapshot;

      // Push live telemetry + exact dirty/recolored PNG to native macOS Menu Bar app
      // Use text/plain so Chrome/Safari sends a direct CORS simple request with zero preflight issues
      if (window.location.port === '3000') {
        const payload = {
          vehicleId: vehicle.id,
          brand: isTunedShown ? '' : vehicle.brand,
          modelNameKo: isTunedShown ? tuned.car.name : displayName,
          colorNameKo: sharedColorName,
          colorHex: isTunedShown ? tuned.car.paintHex : selectedColor.hex,
          dirtScore: isTunedShown ? 0 : dirt.overallDirtScore,
          statusText: sharedStatus,
          imageSrc: primaryImageSrc,
          snapshotDataUrl: snapshotDataUrl ?? undefined,
        };
        void fetch('http://127.0.0.1:17321/sync', {
          method: 'POST',
          mode: 'cors',
          headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: JSON.stringify(payload),
        }).catch(() => {
          // Ignore silently when native macOS Menu Bar companion is closed
        });
      }

      // Update active Mobile Lock Screen notification with exact current car image
      if (
        lockScreenEnabled &&
        'serviceWorker' in navigator &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        void navigator.serviceWorker.ready.then((reg) => {
          reg.active?.postMessage({
            type: 'UPDATE_CAR_LOCKSCREEN_WIDGET',
            payload: {
              vehicleId: vehicle.id,
              title: `${sharedName} · ${sharedStatus}`,
              body: `${sharedColorName} (터치하여 메인 화면 열기)`,
              icon: snapshotDataUrl ?? primaryImageSrc,
            },
          });
        });
      }
    }, 220);

    return () => window.clearTimeout(syncTimer);
  }, [
    vehicle.id,
    vehicle.brand,
    vehicle.modelNameKo,
    isTunedShown,
    tuned,
    sharedName,
    sharedColorName,
    sharedStatus,
    displayName,
    materialId,
    selectedColor.id,
    selectedColor.hex,
    dirt.overallDirtScore,
    dirt.dustLevel,
    dirt.mudLevel,
    dirt.waterSpotLevel,
    dirt.bugLevel,
    dirt.wheelDustLevel,
    viewState.activeAngle,
    viewState.frameIndex,
    statusText,
    primaryImageSrc,
    lockScreenEnabled,
    captureCompositeCarSnapshot,
  ]);

  const handleOpenScreenWidget = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const widgetUrl = `/widget?vehicle=${encodeURIComponent(vehicle.id)}&material=${encodeURIComponent(materialId)}`;

    await openWidgetWindow(widgetUrl, { width: 320, height: 290 });
  }, [vehicle.id, materialId]);

  const handleEnableMobileLockScreen = async () => {
    if (
      typeof window === 'undefined' ||
      !('Notification' in window) ||
      !('serviceWorker' in navigator)
    ) {
      setLockScreenFeedback(
        '이 브라우저에서는 잠금화면 실시간 알림을 지원하지 않습니다. iOS Safari에서는 먼저 "홈 화면에 추가" 후 실행해 주세요.',
      );
      return;
    }

    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        setLockScreenFeedback(
          '알림 권한이 거부되었습니다. 휴대폰 설정에서 알림을 허용하면 잠금화면에 내 차 위젯이 상시 표시됩니다.',
        );
        return;
      }
      await navigator.serviceWorker.ready;
      (reg.active ?? reg.installing ?? reg.waiting)?.postMessage({
        type: 'UPDATE_CAR_LOCKSCREEN_WIDGET',
        payload: {
          vehicleId: vehicle.id,
          title: `${sharedName} · ${sharedStatus}`,
          body: sharedColorName,
          icon: sharedImage ?? primaryImageSrc,
        },
      });
      setLockScreenEnabled(true);
      setLockScreenFeedback(
        '잠금화면 실시간 내 차 위젯이 활성화되었습니다! 이제 휴대폰 잠금화면에서 차량 상태와 청결도를 바로 확인할 수 있습니다.',
      );
    } catch {
      setLockScreenFeedback(
        '서비스 워커 등록 중 오류가 발생했습니다. HTTPS 또는 localhost 환경에서 다시 시도해 주세요.',
      );
    }
  };

  const iosScriptableCode = `// iOS 잠금화면 위젯 (무료 Scriptable 앱에 붙여넣기)
const CAR_NAME = ${JSON.stringify(sharedName)};
const COLOR_NAME = "${sharedColorName}";
const STATUS = "${sharedStatus}";
const w = new ListWidget();
w.backgroundColor = new Color("#0f172a");
const title = w.addText("🚗 " + CAR_NAME);
title.font = Font.boldSystemFont(12);
title.textColor = Color.white();
w.addSpacer(2);
const sub = w.addText(STATUS + " · " + COLOR_NAME);
sub.font = Font.systemFont(11);
sub.textColor = new Color("#34d399");
${
  isTunedShown && tuned.snapshot
    ? `const picture = w.addImage(Image.fromData(Data.fromBase64String("${tuned.snapshot.split(',')[1]}")));
picture.imageSize = new Size(64, 36);
`
    : ''
}Script.setWidget(w);
Script.complete();`;

  const handleCopyIosWidgetCode = async () => {
    try {
      await navigator.clipboard.writeText(iosScriptableCode);
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 2500);
    } catch {
      setCopiedScript(false);
    }
  };

  return (
    <>
      <div className="widget-settings">
        {/* Interactive Reactive Mood Car Pill (hover/touch triggers smiling emoji & blooming flowers!) */}
        <div
          onMouseEnter={() => setIsWidgetHovered(true)}
          onMouseLeave={() => setIsWidgetHovered(false)}
          onTouchStart={() => setIsWidgetHovered((prev) => !prev)}
          data-testid="widget-mood-preview"
          className="flex min-w-0 items-center gap-2.5"
        >
          <div className="relative shrink-0">
            <div
              ref={pillPreviewRef}
              className="pointer-events-none relative h-9 w-[72px] overflow-hidden rounded-xl bg-slate-100 transition-transform duration-200"
              style={{
                transform: isWidgetHovered ? 'scale(1.06)' : 'scale(1)',
              }}
            >
              <CarSilhouette360
                vehicleId={vehicle.id}
                vehicleName={`${vehicle.brand} ${displayName}`}
                segment={vehicle.segment}
                color={selectedColor}
                materialId={materialId}
                activeAngle={viewState.activeAngle}
                onAngleChange={(angle) => setGarageViewAngle(vehicle.id, angle)}
                frameIndex={viewState.frameIndex}
                studioTiltDeg={viewState.studioTiltDeg}
                viewMode={garageState.viewMode}
                photos={garageState.photos}
                dirt={dirt}
                dirtSeed={viewState.dirtSeed}
                overridePhotoSrc={overridePhotoSrc}
                compact
                interactive={false}
                className="h-full w-full rounded-none border-0"
                showStatusBadges={false}
                showDirtMarkers={false}
                autoSpin={false}
              />
            </div>

            {/* Blooming flowers / sparkles / droplets rising out of the car when widget is touched/hovered */}
            {isWidgetHovered ? (
              <div
                aria-hidden="true"
                data-testid="widget-bloom-particles"
                className="pointer-events-none absolute -inset-x-2 -top-4 flex justify-around text-xs"
              >
                {mood.particles.map((emoji, idx) => (
                  <span
                    key={`${emoji}-${idx}`}
                    className="animate-widget-bloom"
                    style={{ animationDelay: `${idx * 180}ms` }}
                  >
                    {emoji}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          <div className="min-w-0 leading-tight">
            {isEditingName ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveCustomName();
                    if (e.key === 'Escape') setIsEditingName(false);
                  }}
                  maxLength={24}
                  placeholder="내 차 애칭 입력"
                  aria-label="차량 커스텀 이름 입력"
                  data-testid="custom-car-name-input"
                  className="w-full min-w-[120px] max-w-[180px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 outline-none focus:border-sky-500 sm:w-40"
                />
                <button
                  type="button"
                  onClick={handleSaveCustomName}
                  data-testid="save-custom-car-name-btn"
                  className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
                >
                  변경
                </button>
                <button
                  type="button"
                  onClick={handleResetCustomName}
                  data-testid="reset-custom-car-name-btn"
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                >
                  <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
                  초기화
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="text-sm leading-none transition-transform duration-200"
                  style={{
                    transform: isWidgetHovered ? 'scale(1.25)' : 'scale(1)',
                  }}
                  aria-hidden="true"
                >
                  {isWidgetHovered ? mood.hoverEmoji : mood.idleEmoji}
                </span>
                <span
                  data-testid="widget-display-car-name"
                  className="truncate text-[15px] font-semibold text-slate-950"
                >
                  {displayName}
                </span>
                {customName ? (
                  <span className="text-xs text-slate-500">
                    ({vehicle.modelNameKo})
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={handleOpenNameEditor}
                  data-testid="edit-custom-car-name-btn"
                  title="차량 이름(애칭) 변경 또는 초기화"
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <Pencil className="h-2.5 w-2.5" aria-hidden="true" />
                  이름 변경
                </button>
                <span
                  data-testid="screen-widget-dirt-badge"
                  className={`text-xs font-semibold tabular-nums ${mood.badgeTextClass.replace('-300', '-700')}`}
                >
                  {statusText}
                </span>
              </div>
            )}
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {isWidgetHovered
                ? `${mood.hoverEmoji} ${mood.hoverCaption}`
                : '차량에 별명을 붙여보세요.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsVideoModalOpen(true)}
            data-testid="open-video-360-capture-btn"
            className="tool-line"
          >
            <Video className="h-4 w-4 text-slate-500" aria-hidden="true" />
            360° 영상으로 내 차 만들기
          </button>

          <button
            type="button"
            onClick={() => setIsTuningOpen(true)}
            data-testid="open-tuning-studio-btn"
            className="tool-line"
          >
            <Wrench className="h-4 w-4 text-slate-500" aria-hidden="true" />
            나만의 자동차 만들기
          </button>

          <button
            type="button"
            onClick={() => void handleOpenScreenWidget()}
            data-testid="popout-screen-widget-btn"
            className="tool-line"
          >
            <MonitorUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
            화면 위젯 열기
          </button>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            data-testid="mobile-lockscreen-widget-btn"
            className="tool-line"
          >
            <Smartphone className="h-4 w-4 text-slate-500" aria-hidden="true" />
            상단바 · 잠금화면 위젯
          </button>
        </div>
      </div>

      {isTuningOpen ? (
        <TuningStudioModal onClose={() => setIsTuningOpen(false)} />
      ) : null}

      {isModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="맥북 상단 메뉴바 및 휴대폰 잠금화면 위젯 설정"
          data-testid="widget-setup-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-sky-700">
                  위젯 설정
                </p>
                <h3 className="mt-1 text-base font-bold text-slate-950 sm:text-lg">
                  맥북 상단바(날짜·시간 옆) &amp; 휴대폰 잠금화면 위젯
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="위젯 설정 닫기"
                className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div
              role="group"
              aria-label="위젯에 표시할 차"
              className="mt-4 flex flex-wrap items-center gap-2"
            >
              <span className="text-xs font-bold text-slate-700">
                위젯에 표시할 차
              </span>
              {(
                [
                  { value: 'vehicle', label: vehicle.modelNameKo },
                  { value: 'tuned', label: tuned.car.name },
                ] as const
              ).map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={tuned.widgetSubject === value}
                  data-testid={`widget-subject-${value}`}
                  onClick={() => {
                    updateTunedCar({ widgetSubject: value });
                    // The picture is drawn by the studio, so it has to run once
                    if (value === 'tuned' && !tuned.snapshot) {
                      setIsModalOpen(false);
                      setIsTuningOpen(true);
                    }
                  }}
                  className={`min-h-10 rounded-xl border px-3 text-xs font-bold ${
                    tuned.widgetSubject === value
                      ? 'border-sky-700 bg-sky-700 text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {/* 1. MacBook Menu Bar & Desktop PIP */}
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                    <Laptop className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                    MacBook 상단 메뉴바 (날짜·시간 옆)
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700">
                    맥북 우측 상단 <strong>날짜·시간 왼쪽 메뉴바</strong>에{' '}
                    <strong>{sharedName} · {sharedStatus}</strong> 미니 차량
                    뷰 전용 위젯이 실시간 표시됩니다. 차량 상태 수정은 메인 웹/앱 화면에서
                    진행합니다.
                  </p>
                  <p className="text-[11px] text-slate-500">
                    웹 브라우저에서도 아래 버튼으로 항상 위에 떠 있는 독립 미니 위젯 창을
                    바로 분리할 수 있습니다.
                  </p>
                </div>

                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void (isTunedShown
                        ? openTuningWidget()
                        : handleOpenScreenWidget())
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-950 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    독립 화면 위젯 창 띄우기
                  </button>
                </div>
              </div>

              {/* 2. Mobile Lock Screen Live Widget Preview & Activation */}
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-950 p-4 text-white">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-300">
                    <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                    휴대폰 잠금화면 위젯 미리보기
                  </div>

                  {/* Realistic Mobile Lock Screen Mockup */}
                  <div className="mt-3 rounded-2xl border border-white/15 bg-gradient-to-b from-slate-800 to-slate-900 p-3 text-center">
                    <p className="text-[10px] font-medium text-slate-300">
                      12월 7일 월요일
                    </p>
                    <p className="font-sans text-3xl font-bold tracking-tight text-white">
                      09:41
                    </p>

                    {/* Lock Screen Rectangular Widget under Clock */}
                    <div className="mt-2.5 flex items-center gap-2.5 rounded-2xl border border-white/20 bg-white/10 px-3 py-2 text-left backdrop-blur-md">
                      <div
                        role="img"
                        aria-label={sharedName}
                        className="h-8 w-14 shrink-0 rounded-lg bg-white/90 bg-contain bg-center bg-no-repeat"
                        style={{
                          backgroundImage: `url(${sharedImage ?? primaryImageSrc})`,
                        }}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-white">
                          {sharedName}
                        </p>
                        <p className="truncate text-[11px] font-bold text-emerald-300">
                          {sharedStatus} · {sharedColorName}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  <button
                    type="button"
                    onClick={() => void handleEnableMobileLockScreen()}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
                  >
                    <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                    {lockScreenEnabled
                      ? '잠금화면 실시간 위젯 켜짐 (갱신하기)'
                      : '휴대폰 잠금화면 실시간 위젯 켜기'}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyIosWidgetCode()}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-slate-200 transition hover:bg-slate-800"
                  >
                    {copiedScript ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        iOS 잠금화면 위젯 코드 복사됨!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        iOS 잠금화면 고정 위젯(Scriptable) 복사
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {lockScreenFeedback ? (
              <p
                role="status"
                className="mt-3 rounded-xl border border-transparent bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-950"
              >
                {lockScreenFeedback}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
      <Video360CaptureModal
        vehicle={vehicle}
        isOpen={isVideoModalOpen}
        onClose={() => setIsVideoModalOpen(false)}
      />
    </>
  );
}
