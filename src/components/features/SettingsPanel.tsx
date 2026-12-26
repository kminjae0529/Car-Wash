'use client';

import { useState, useSyncExternalStore } from 'react';
import {
  Bell,
  Camera,
  Check,
  CheckCircle2,
  Database,
  Eye,
  ImagePlus,
  MapPin,
  Pencil,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Smartphone,
  Trash2,
} from 'lucide-react';
import {
  ANGLE_LABELS_KO,
  ANGLE_ORDER,
} from '@/components/features/CarSilhouette360';
import {
  getClientAppSettingsSnapshot,
  getServerAppSettingsSnapshot,
  resetAppSettings,
  subscribeAppSettings,
  updateAppSettings,
} from '@/lib/app-settings-storage';
import {
  getClientGarageSnapshot,
  getClientGarageViewSnapshot,
  getServerGarageSnapshot,
  getServerGarageViewSnapshot,
  subscribeGarageStore,
  updateClientGarageState,
  updateClientGarageViewState,
} from '@/lib/car-garage-storage';
import { describeAnglePhotoScan, saveAnglePhoto, scanAnglePhoto } from '@/lib/angle-photos';
import { createCleanDirtResult } from '@/lib/dirt-analyzer';
import { useUserTurntable } from '@/lib/user-turntable-registry';
import { removeUserTurntable } from '@/lib/user-turntable-storage';
import type { CarAngleId, SurfaceMaterialId, VehicleModel } from '@/types/wash';

export interface SettingsPanelProps {
  vehicle: VehicleModel;
  materialNameKo: string;
  materialId: SurfaceMaterialId;
  selectedYearLabel?: string;
  isFloatingWidgetOpen: boolean;
  onToggleFloatingWidget: () => void;
  onOpenVehicleSelector?: () => void;
  /** Called after a car registered from a video was deleted, with a similar catalog vehicle */
  onCustomVehicleRemoved?: (referenceVehicleId: string) => void;
  widgetTools?: React.ReactNode;
}

const SHORT_ANGLE_LABELS: Record<CarAngleId, string> = {
  front: '전면',
  right: '우측',
  rear: '후면',
  left: '좌측',
};

const RADIUS_OPTIONS = [10, 15, 20] as const;
const WASH_CYCLE_OPTIONS = [7, 14, 21, 30] as const;

export function SettingsPanel({
  vehicle,
  materialNameKo,
  selectedYearLabel,
  isFloatingWidgetOpen,
  onToggleFloatingWidget,
  onOpenVehicleSelector,
  widgetTools,
  onCustomVehicleRemoved,
}: SettingsPanelProps) {
  const userTurntable = useUserTurntable(vehicle.id);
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
  const appSettings = useSyncExternalStore(
    subscribeAppSettings,
    getClientAppSettingsSnapshot,
    getServerAppSettingsSnapshot,
  );

  const [nicknameDraft, setNicknameDraft] = useState(
    garageState.customName ?? '',
  );
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const uploadedPhotoCount = ANGLE_ORDER.filter((angle) =>
    Boolean(garageState.photos[angle]),
  ).length;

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
      const saved = `${ANGLE_LABELS_KO[angle]} 실차 사진이 등록되었습니다. 메인 화면의 '내 사진' 보기에서 확인할 수 있습니다.`;
      setStatusNotice(`${saved} 오염도를 재는 중입니다.`);
      const result = await describeAnglePhotoScan(scanAnglePhoto(vehicle.id, angle, file));
      setStatusNotice(`${saved} ${result}`);
    } catch {
      setStatusNotice(
        '사진을 저장할 수 없습니다. JPG/PNG 이미지를 선택해 주세요.',
      );
    }
  };

  const handleRemoveAnglePhoto = (angle: CarAngleId) => {
    updateClientGarageState(vehicle.id, (prev) => {
      const nextPhotos = { ...prev.photos };
      delete nextPhotos[angle];
      const photoScans = { ...prev.photoScans };
      delete photoScans[angle];
      const remaining = Object.keys(nextPhotos).length;
      return {
        ...prev,
        photos: nextPhotos,
        photoScans,
        viewMode: remaining === 0 ? 'model' : prev.viewMode,
      };
    });
    setStatusNotice(`${ANGLE_LABELS_KO[angle]} 사진을 삭제했습니다.`);
  };

  const handleSaveNickname = () => {
    const trimmed = nicknameDraft.trim();
    updateClientGarageState(vehicle.id, (prev) => ({
      ...prev,
      customName: trimmed.length > 0 ? trimmed : undefined,
    }));
    setStatusNotice(
      trimmed.length > 0
        ? `내 차 별명이 '${trimmed}'(으)로 저장되었습니다.`
        : '내 차 별명을 기본 모델명으로 되돌렸습니다.',
    );
  };

  const handleResetVehicleData = async () => {
    const reference = userTurntable?.customVehicle?.referenceVehicleId;
    updateClientGarageState(vehicle.id, (prev) => ({
      ...prev,
      customName: undefined,
      viewMode: 'model',
      photos: {},
      photoScans: {},
      dirt: createCleanDirtResult(),
      lastDirtPhotoPreview: undefined,
    }));
    setNicknameDraft('');
    if (userTurntable) {
      try {
        await removeUserTurntable(vehicle.id);
      } catch {
        setStatusNotice(
          '영상으로 만든 360° 차량을 지우지 못했습니다. 잠시 후 다시 시도해 주세요.',
        );
        return;
      }
    }
    setStatusNotice(
      `${vehicle.modelNameKo}의 실차 사진·360° 영상·오염도·별명 데이터가 초기화되었습니다.`,
    );
    if (reference) onCustomVehicleRemoved?.(reference);
  };

  const handleResetAllSettings = () => {
    resetAppSettings();
    updateClientGarageViewState(vehicle.id, (prev) => ({
      ...prev,
      autoSpin: false,
    }));
    setStatusNotice('모든 환경 설정이 기본값으로 복원되었습니다.');
  };

  return (
    <section
      aria-label="앱 및 내 차 설정"
      data-testid="settings-panel"
      className="space-y-6 pb-12"
    >
      <div className="page-heading border-b border-slate-200 pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
            <Settings className="h-6 w-6 text-[#FF5A1F]" aria-hidden="true" />
            설정
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            내 차 4방면 실차 사진 등록, 뷰어 표시 방식, 세차 주기·주변 세차장 기준 및 로컬 데이터를 관리합니다.
          </p>
        </div>
        {onOpenVehicleSelector ? (
          <button
            type="button"
            onClick={onOpenVehicleSelector}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            차량 · 연식 · 재질 변경
          </button>
        ) : null}
      </div>

      {statusNotice ? (
        <div
          role="status"
          data-testid="settings-status-notice"
          className="rounded-xl bg-sky-50 px-4 py-3 text-sm font-medium text-sky-900"
        >
          {statusNotice}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. 4-Angle 360° Real Car Photo Registration (Moved from Bay Editor) */}
        <div
          data-testid="settings-angle-photos-card"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ImagePlus className="h-4 w-4 text-sky-700" aria-hidden="true" />
              내 차 4방면 360° 실차 사진 등록
            </h3>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
              {uploadedPhotoCount} / 4 등록됨
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            전·우·후·좌 4방면 사진을 등록하면 차에 묻은 오염을 재고, 메인 화면의 360° 뷰어에서 공식 모델 대신 본인 차량을 직접 돌려볼 수 있습니다. (브라우저 로컬 저장)
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {ANGLE_ORDER.map((angle) => {
              const photoUrl = garageState.photos[angle];
              return (
                <div
                  key={angle}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5"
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
                      className="ml-1 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <span className="text-xs font-semibold text-slate-700">
              메인 화면 기본 표시 모드
            </span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                aria-pressed={garageState.viewMode === 'model'}
                onClick={() =>
                  updateClientGarageState(vehicle.id, (prev) => ({
                    ...prev,
                    viewMode: 'model',
                  }))
                }
                className={`rounded-md px-2.5 py-1 text-xs font-bold transition ${
                  garageState.viewMode === 'model'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                공식 모델
              </button>
              <button
                type="button"
                aria-pressed={garageState.viewMode === 'photos'}
                onClick={() =>
                  updateClientGarageState(vehicle.id, (prev) => ({
                    ...prev,
                    viewMode: 'photos',
                  }))
                }
                className={`rounded-md px-2.5 py-1 text-xs font-bold transition ${
                  garageState.viewMode === 'photos'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                내 실차 사진
              </button>
            </div>
          </div>
        </div>

        {/* 2. My Car Profile & Display Preferences */}
        <div
          data-testid="settings-profile-display-card"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Pencil className="h-4 w-4 text-[#FF5A1F]" aria-hidden="true" />
            내 차 프로필 &amp; 뷰어 표시 설정
          </h3>
          <p className="mt-1.5 text-xs text-slate-600">
            현재 차량: <strong className="text-slate-900">{vehicle.brand} {vehicle.modelNameKo}</strong>
            {selectedYearLabel ? ` · ${selectedYearLabel}` : ''} · {materialNameKo}
          </p>

          <div className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="settings-car-nickname"
                className="block text-xs font-bold text-slate-700"
              >
                내 차 별명 (닉네임)
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="settings-car-nickname"
                  type="text"
                  maxLength={24}
                  value={nicknameDraft}
                  onChange={(e) => setNicknameDraft(e.target.value)}
                  placeholder={`${vehicle.modelNameKo} (비워두면 기본 모델명)`}
                  data-testid="settings-nickname-input"
                  className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveNickname}
                  data-testid="settings-nickname-save-btn"
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  저장
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5">
              <div className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Eye className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    오염 위치 마커 기본 표시
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    메인 화면과 3D 세차장 베이에서 부위별 오염도를 차량 위에 기본으로 표시합니다.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={appSettings.showDirtMarkersByDefault}
                  data-testid="settings-toggle-dirt-markers"
                  onClick={() =>
                    updateAppSettings((prev) => ({
                      ...prev,
                      showDirtMarkersByDefault: !prev.showDirtMarkersByDefault,
                    }))
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                    appSettings.showDirtMarkersByDefault
                      ? 'bg-[#FF5A1F]'
                      : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                      appSettings.showDirtMarkersByDefault
                        ? 'translate-x-6'
                        : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    메인 360° 자동회전 기본 활성화
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    메인 스튜디오 화면에서 차량을 천천히 자동 회전시킵니다.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={viewState.autoSpin}
                  data-testid="settings-toggle-autospin"
                  onClick={() =>
                    updateClientGarageViewState(vehicle.id, (prev) => ({
                      ...prev,
                      autoSpin: !prev.autoSpin,
                    }))
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                    viewState.autoSpin ? 'bg-[#FF5A1F]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                      viewState.autoSpin ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    모바일 플로팅 미니 위젯 표시
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    다른 탭을 볼 때도 내 차 오염도를 한눈에 확인하는 미니 위젯을 켭니다.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isFloatingWidgetOpen}
                  data-testid="settings-toggle-floating-widget"
                  onClick={onToggleFloatingWidget}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                    isFloatingWidgetOpen ? 'bg-[#FF5A1F]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                      isFloatingWidgetOpen ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Wash Schedule & Nearby Car Wash Preferences */}
        <div
          data-testid="settings-wash-radar-card"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <MapPin className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            주변 세차장 &amp; 세차 주기 알림 기준
          </h3>
          <p className="mt-1.5 text-xs text-slate-600">
            내 위치 기준 가까운 세차장 판별 시간과 코팅·세차 권장 주기, 기상 유의 알림을 설정합니다.
          </p>

          <div className="mt-4 space-y-4">
            <div>
              <p className="text-xs font-bold text-slate-700">
                가까운 세차장 기준 시간 (지도 초록 마커 기준)
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {RADIUS_OPTIONS.map((minutes) => {
                  const active = appSettings.nearbyRadiusMinutes === minutes;
                  return (
                    <button
                      key={minutes}
                      type="button"
                      aria-pressed={active}
                      data-testid={`settings-radius-${minutes}`}
                      onClick={() =>
                        updateAppSettings((prev) => ({
                          ...prev,
                          nearbyRadiusMinutes: minutes,
                        }))
                      }
                      className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                        active
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      차량 {minutes}분 이내
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-slate-700">
                권장 세차·코팅 관리 주기
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {WASH_CYCLE_OPTIONS.map((days) => {
                  const active = appSettings.washCycleDays === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      aria-pressed={active}
                      data-testid={`settings-cycle-${days}`}
                      onClick={() =>
                        updateAppSettings((prev) => ({
                          ...prev,
                          washCycleDays: days,
                        }))
                      }
                      className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                        active
                          ? 'border-sky-600 bg-sky-50 text-sky-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {days}일마다
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Bell className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  기상 악화(비·눈·황사) 운전·세차 유의 알림
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  실시간 기상 예보를 바탕으로 세차 추천 및 안전 운전 안내를 표시합니다.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={appSettings.weatherAlertEnabled}
                data-testid="settings-toggle-weather-alert"
                onClick={() =>
                  updateAppSettings((prev) => ({
                    ...prev,
                    weatherAlertEnabled: !prev.weatherAlertEnabled,
                  }))
                }
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                  appSettings.weatherAlertEnabled
                    ? 'bg-[#FF5A1F]'
                    : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                    appSettings.weatherAlertEnabled
                      ? 'translate-x-6'
                      : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* 4. Local Data Management */}
        <div
          data-testid="settings-data-management-card"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Database className="h-4 w-4 text-slate-700" aria-hidden="true" />
            브라우저 로컬 데이터 관리
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            서버에 개인 차량 사진이나 기록을 저장하지 않고 현재 브라우저에만 안전하게 보관합니다. 기기 변경이나 공용 PC 사용 시 아래 버튼으로 초기화할 수 있습니다.
          </p>

          <div className="mt-4 space-y-2.5">
            <button
              type="button"
              onClick={() => void handleResetVehicleData()}
              data-testid="settings-reset-vehicle-btn"
              className="flex w-full items-center justify-between rounded-xl border border-rose-200 bg-rose-50/60 px-4 py-3 text-left text-xs font-bold text-rose-900 transition hover:bg-rose-100/80"
            >
              <span>
                현재 차량 ({vehicle.modelNameKo}) 사진 · 360° 영상 · 오염도 · 별명 초기화
              </span>
              <Trash2 className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleResetAllSettings}
              data-testid="settings-reset-all-btn"
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-xs font-bold text-slate-800 transition hover:bg-slate-100"
            >
              <span>환경 설정 전체 기본값으로 복원</span>
              <RotateCcw className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 5. Screen / Lock-Screen Widgets & 360° Video Capture */}
        {widgetTools ? (
          <div
            data-testid="settings-widget-tools-card"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2"
          >
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Smartphone className="h-4 w-4 text-sky-700" aria-hidden="true" />
              위젯 및 360° 영상
            </h3>
            {widgetTools}
          </div>
        ) : null}
      </div>
    </section>
  );
}
