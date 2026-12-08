'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  BookmarkCheck,
  CalendarClock,
  Download,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import {
  addWashLogEntry,
  COATING_PRODUCT_PRESETS,
  computeWashSchedule,
  deleteWashLogEntry,
  exportMyGarageBackupJson,
  findCoatingPresetByProductName,
  formatKoreanShortDate,
  getActiveCoatingState,
  getClientGarageProfileSnapshot,
  getClientWashLogsSnapshot,
  getDaysRemaining,
  getServerGarageProfileSnapshot,
  getServerWashLogsSnapshot,
  importMyGarageBackupJson,
  saveMyGarageProfile,
  subscribeWashLogStore,
  type NextWashRule,
  type WashLogType,
} from '@/lib/wash-log-storage';
import type { SurfaceMaterialId, VehicleModel, WashProduct } from '@/types/wash';

const WASH_TYPE_LABELS: Record<WashLogType, string> = {
  self: '셀프세차',
  hand: '손세차',
  auto: '자동세차',
};

const NEXT_WASH_RULE_LABELS: Record<NextWashRule, string> = {
  custom: '사용자 직접 지정',
  coating_d14: '코팅 종료일 기준 D-14',
  inherited_previous: '코팅 미시공 · 이전 기준 유지',
  default_14d: '기본 14일 주기',
};

const CUSTOM_COATING_PRESET_ID = '__custom__';

export interface WashLogPanelProps {
  vehicle: VehicleModel;
  materialId: SurfaceMaterialId;
  currentDirtScore: number;
  recommendedProducts: readonly WashProduct[];
  onRestoreProfile?: (vehicleId: string, materialId: SurfaceMaterialId) => void;
}

export function WashLogPanel({
  vehicle,
  materialId,
  currentDirtScore,
  recommendedProducts,
  onRestoreProfile,
}: WashLogPanelProps) {
  const allLogs = useSyncExternalStore(
    subscribeWashLogStore,
    getClientWashLogsSnapshot,
    getServerWashLogsSnapshot,
  );
  const savedProfile = useSyncExternalStore(
    subscribeWashLogStore,
    getClientGarageProfileSnapshot,
    getServerGarageProfileSnapshot,
  );

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [washType, setWashType] = useState<WashLogType>('self');
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [coatingApplied, setCoatingApplied] = useState(false);
  const [coatingPresetId, setCoatingPresetId] = useState<string>(
    COATING_PRODUCT_PRESETS[0]?.id ?? CUSTOM_COATING_PRESET_ID,
  );
  const [customCoatingName, setCustomCoatingName] = useState('');
  const [coatingDurationDays, setCoatingDurationDays] = useState<number>(
    COATING_PRODUCT_PRESETS[0]?.durationDays ?? 30,
  );
  const [customNextWashDate, setCustomNextWashDate] = useState('');
  const [todayDateKey] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [showSavedConfirm, setShowSavedConfirm] = useState(false);
  const [highlightLatest, setHighlightLatest] = useState(false);
  const importRef = useRef<HTMLInputElement | null>(null);
  const washLogListRef = useRef<HTMLUListElement | null>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!showSavedConfirm) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowSavedConfirm(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showSavedConfirm]);

  const vehicleLogs = useMemo(
    () => allLogs.filter((l) => l.vehicleId === vehicle.id),
    [allLogs, vehicle.id],
  );
  const latestLog = vehicleLogs[0] ?? null;
  const activeCoating = useMemo(
    () => getActiveCoatingState(vehicleLogs),
    [vehicleLogs],
  );
  const dDay = latestLog ? getDaysRemaining(latestLog.nextRecommendedAt) : null;
  const coatingDDay = activeCoating
    ? getDaysRemaining(activeCoating.coatingExpiresAt)
    : null;
  const isCurrentSaved =
    savedProfile?.vehicleId === vehicle.id &&
    savedProfile?.materialId === materialId;

  const quickProducts = recommendedProducts.slice(0, 6);

  const selectedCoatingPreset = useMemo(
    () => COATING_PRODUCT_PRESETS.find((p) => p.id === coatingPresetId),
    [coatingPresetId],
  );

  const resolvedCoatingName =
    coatingPresetId === CUSTOM_COATING_PRESET_ID
      ? customCoatingName.trim() || '직접 입력 코팅제'
      : selectedCoatingPreset?.nameKo ?? '코팅제';

  const schedulePreview = useMemo(
    () =>
      computeWashSchedule({
        washedAtIso: `${todayDateKey}T00:00:00.000Z`,
        coatingApplied,
        coatingProductName: resolvedCoatingName,
        coatingDurationDays,
        customNextWashDate: customNextWashDate || null,
        previousVehicleLogs: vehicleLogs,
      }),
    [
      todayDateKey,
      coatingApplied,
      resolvedCoatingName,
      coatingDurationDays,
      customNextWashDate,
      vehicleLogs,
    ],
  );

  const handleToggleQuickProduct = (productNameKo: string) => {
    const active = selectedProducts.includes(productNameKo);
    setSelectedProducts((prev) =>
      active
        ? prev.filter((name) => name !== productNameKo)
        : [...prev, productNameKo],
    );
    if (!active) {
      const matchedPreset = findCoatingPresetByProductName(productNameKo);
      if (matchedPreset) {
        setCoatingApplied(true);
        setCoatingPresetId(matchedPreset.id);
        setCoatingDurationDays(matchedPreset.durationDays);
      }
    }
  };

  const handleSelectCoatingPreset = (nextId: string) => {
    setCoatingPresetId(nextId);
    const preset = COATING_PRODUCT_PRESETS.find((p) => p.id === nextId);
    if (preset) {
      setCoatingDurationDays(preset.durationDays);
    }
  };

  const handleSaveMyGarage = () => {
    saveMyGarageProfile({ vehicleId: vehicle.id, materialId });
    setNotice(
      `"${vehicle.brand} ${vehicle.modelNameKo}"가 내 차고 기본 차량으로 저장되었습니다. 다음 방문 시 자동 복원됩니다.`,
    );
  };

  const handleAddLog = (event: React.FormEvent) => {
    event.preventDefault();
    const productsToSave =
      coatingApplied && !selectedProducts.includes(resolvedCoatingName)
        ? [...selectedProducts, resolvedCoatingName]
        : selectedProducts;

    const saved = addWashLogEntry({
      vehicleId: vehicle.id,
      vehicleLabel: `${vehicle.brand} ${vehicle.modelNameKo}`,
      washType,
      preWashDirtScore: currentDirtScore,
      productsUsed: productsToSave,
      note,
      coatingApplied,
      coatingProductName: coatingApplied ? resolvedCoatingName : undefined,
      coatingDurationDays: coatingApplied ? coatingDurationDays : undefined,
      customNextWashDate: customNextWashDate || null,
    });
    setSelectedProducts([]);
    setCustomNextWashDate('');
    setNote('');
    setIsFormOpen(false);

    const nextDateLabel = formatKoreanShortDate(saved.nextRecommendedAt);
    if (saved.nextWashRule === 'custom') {
      setNotice(
        `세차 일지가 저장되었습니다! 직접 지정한 ${nextDateLabel} 기준으로 다음 세차 D-day가 카운팅됩니다.`,
      );
    } else if (saved.nextWashRule === 'coating_d14' && saved.coatingExpiresAt) {
      setNotice(
        `세차 일지가 저장되었습니다! ${saved.coatingProductName ?? '코팅'} 만료일(${formatKoreanShortDate(saved.coatingExpiresAt)}) 기준 D-14인 ${nextDateLabel}로 설정되었습니다.`,
      );
    } else if (saved.nextWashRule === 'inherited_previous') {
      setNotice(
        `세차 일지가 저장되었습니다! 코팅 미시공으로 이전 세차 기준(${nextDateLabel})이 그대로 유지됩니다.`,
      );
    } else {
      setNotice(
        `오늘 세차 일지가 기록되었습니다! (+14일 뒤 ${nextDateLabel} 다음 세차 추천일 자동 설정)`,
      );
    }
    setShowSavedConfirm(true);
  };

  const handleGoCheckSavedLog = () => {
    setShowSavedConfirm(false);
    setHighlightLatest(true);
    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
    }
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    scrollTimerRef.current = window.setTimeout(() => {
      washLogListRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 60);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightLatest(false);
    }, 2800);
  };

  const handleExport = () => {
    const json = exportMyGarageBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-car-garage-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('내 차고 및 세차 일지 백업 파일(.json)을 다운로드했습니다.');
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const text = await file.text();
    const res = importMyGarageBackupJson(text);
    if (res.ok) {
      const restored = getClientGarageProfileSnapshot();
      if (restored && onRestoreProfile) {
        onRestoreProfile(restored.vehicleId, restored.materialId);
      }
      setNotice(`백업 복원 완료! 세차 일지 ${res.restoredLogs}건이 복원되었습니다.`);
    } else {
      setNotice('올바른 내 차고 백업 JSON 파일이 아닙니다.');
    }
  };

  return (
    <Card className="space-y-4" data-testid="wash-log-panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info">MY GARAGE &amp; WASH LOG</Badge>
            {isCurrentSaved ? (
              <Badge variant="success">내 차고 저장됨</Badge>
            ) : null}
            {dDay !== null ? (
              <Badge variant={dDay <= 0 ? 'warning' : 'neutral'}>
                {dDay > 0
                  ? `다음 세차 추천 D-${dDay}`
                  : dDay === 0
                    ? '오늘 세차 추천일!'
                    : `추천일 ${Math.abs(dDay)}일 경과`}
              </Badge>
            ) : null}
            {activeCoating && coatingDDay !== null ? (
              <Badge variant={coatingDDay <= 14 ? 'warning' : 'info'}>
                {coatingDDay > 0
                  ? `코팅 만료 D-${coatingDDay}`
                  : coatingDDay === 0
                    ? '코팅 만료일!'
                    : `코팅 만료 ${Math.abs(coatingDDay)}일 경과`}
              </Badge>
            ) : null}
          </div>
          <h3 className="mt-2 flex items-center gap-1.5 text-base font-extrabold text-slate-950">
            <CalendarClock className="h-4 w-4 text-sky-700" aria-hidden="true" />
            내 차고 저장 &amp; 세차 일지
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            내 차종·출시 색상·오염도·세차 기록을 브라우저에 자동 저장합니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleSaveMyGarage}
            data-testid="save-my-garage-btn"
            className="inline-flex items-center gap-1 rounded-xl border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-950 transition hover:bg-sky-100"
          >
            <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
            내 차고로 고정 저장
          </button>
          <button
            type="button"
            onClick={() => setIsFormOpen((prev) => !prev)}
            data-testid="toggle-wash-log-form-btn"
            className="inline-flex items-center gap-1 rounded-xl bg-slate-950 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            세차 기록 추가
          </button>
          <button
            type="button"
            onClick={handleExport}
            title="내 차고 JSON 백업"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            백업
          </button>
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            title="다른 기기 백업 복원"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            복원
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            aria-label="내 차고 백업 JSON 파일 선택"
            onChange={(e) => void handleImport(e)}
            className="sr-only"
          />
        </div>
      </div>

      {notice ? (
        <div
          role="status"
          className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-950"
        >
          {notice}
        </div>
      ) : null}

      {/* Summary Stats Row */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <p className="text-[11px] font-bold text-slate-500">마지막 세차일</p>
          <p className="mt-0.5 text-sm font-extrabold text-slate-950">
            {latestLog ? formatKoreanShortDate(latestLog.washedAt) : '기록 없음'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <p className="text-[11px] font-bold text-slate-500">코팅 지속 · 만료일</p>
          {activeCoating ? (
            <>
              <p className="mt-0.5 text-sm font-extrabold text-emerald-800">
                {formatKoreanShortDate(activeCoating.coatingExpiresAt)}
              </p>
              <p className="mt-0.5 truncate text-[10px] font-semibold text-slate-500">
                {activeCoating.coatingProductName} ({activeCoating.coatingDurationDays}일)
              </p>
            </>
          ) : (
            <p className="mt-0.5 text-sm font-extrabold text-slate-400">
              코팅 미시공
            </p>
          )}
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <p className="text-[11px] font-bold text-slate-500">다음 세차 추천일</p>
          <p className="mt-0.5 text-sm font-extrabold text-sky-800">
            {latestLog
              ? formatKoreanShortDate(latestLog.nextRecommendedAt)
              : '세차 후 자동 계산'}
          </p>
          {latestLog?.nextWashRule ? (
            <p className="mt-0.5 truncate text-[10px] font-semibold text-slate-500">
              {NEXT_WASH_RULE_LABELS[latestLog.nextWashRule]}
            </p>
          ) : null}
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <p className="text-[11px] font-bold text-slate-500">누적 세차 횟수</p>
          <p className="mt-0.5 text-sm font-extrabold text-slate-950">
            {vehicleLogs.length}회
          </p>
        </div>
      </div>

      {/* Add Wash Log Form */}
      {isFormOpen ? (
        <form
          onSubmit={handleAddLog}
          data-testid="wash-log-form"
          className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold text-slate-700">세차 방식:</span>
            {(['self', 'hand', 'auto'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setWashType(t)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                  washType === t
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {WASH_TYPE_LABELS[t]}
              </button>
            ))}
          </div>

          {quickProducts.length > 0 ? (
            <div>
              <p className="text-xs font-extrabold text-slate-700">
                사용한 세차용품 선택 (복수 가능):
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {quickProducts.map((p) => {
                  const active = selectedProducts.includes(p.nameKo);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleToggleQuickProduct(p.nameKo)}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                        active
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {p.nameKo}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Coating Product & Duration Settings */}
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                코팅 시공 &amp; 지속주기 설정
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  data-testid="coating-applied-no"
                  onClick={() => setCoatingApplied(false)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                    !coatingApplied
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  코팅 안 함 (이전 기준 유지)
                </button>
                <button
                  type="button"
                  data-testid="coating-applied-yes"
                  onClick={() => setCoatingApplied(true)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                    coatingApplied
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  코팅 시공함 (새 일자로 연장)
                </button>
              </div>
            </div>

            {coatingApplied ? (
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="coating-product-select"
                    className="block text-[11px] font-bold text-slate-600"
                  >
                    사용 코팅 제품
                  </label>
                  <select
                    id="coating-product-select"
                    data-testid="coating-product-select"
                    value={coatingPresetId}
                    onChange={(e) => handleSelectCoatingPreset(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                  >
                    {COATING_PRODUCT_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.nameKo} ({preset.durationDays}일 · {preset.categoryLabel})
                      </option>
                    ))}
                    <option value={CUSTOM_COATING_PRESET_ID}>직접 입력</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="coating-duration-input"
                    className="block text-[11px] font-bold text-slate-600"
                  >
                    코팅 지속일수 (일)
                  </label>
                  <input
                    id="coating-duration-input"
                    data-testid="coating-duration-input"
                    type="number"
                    min={1}
                    max={730}
                    value={coatingDurationDays}
                    onChange={(e) => {
                      const next = Number.parseInt(e.target.value, 10);
                      setCoatingDurationDays(
                        Number.isNaN(next) ? 1 : Math.max(1, Math.min(730, next)),
                      );
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-900"
                  />
                </div>

                {coatingPresetId === CUSTOM_COATING_PRESET_ID ? (
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      aria-label="사용한 코팅 제품명 직접 입력"
                      value={customCoatingName}
                      onChange={(e) => setCustomCoatingName(e.target.value)}
                      placeholder="사용한 코팅 제품명 직접 입력 (예: 그래핀 세라믹 스프레이)"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900"
                    />
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="text-[11px] leading-relaxed text-slate-500">
                코팅을 하지 않고 일반 세차만 기록하면, 코팅 만료일과 다음 세차 추천일은{' '}
                <strong className="text-slate-700">이전 세차 기준</strong>으로 그대로 카운팅됩니다.
              </p>
            )}

            {/* Optional Custom Next Wash Date */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="custom-next-wash-date"
                  className="text-[11px] font-bold text-slate-600"
                >
                  다음 세차일 직접 지정 (선택):
                </label>
                <input
                  id="custom-next-wash-date"
                  data-testid="custom-next-wash-date"
                  type="date"
                  value={customNextWashDate}
                  onChange={(e) => setCustomNextWashDate(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900"
                />
                {customNextWashDate ? (
                  <button
                    type="button"
                    onClick={() => setCustomNextWashDate('')}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-100"
                  >
                    자동(D-14)으로 초기화
                  </button>
                ) : null}
              </div>
            </div>

            {/* Live Schedule Calculation Preview */}
            <div
              data-testid="wash-schedule-preview"
              className="rounded-lg bg-sky-50/80 px-2.5 py-2 text-[11px] font-semibold text-sky-950"
            >
              {schedulePreview.nextWashRule === 'custom' ? (
                <span>
                  직접 지정한{' '}
                  <strong>{formatKoreanShortDate(schedulePreview.nextRecommendedAt)}</strong>{' '}
                  기준으로 카운팅됩니다.
                  {schedulePreview.coatingExpiresAt
                    ? ` (코팅 만료 예정: ${formatKoreanShortDate(schedulePreview.coatingExpiresAt)})`
                    : ''}
                </span>
              ) : schedulePreview.nextWashRule === 'coating_d14' &&
                schedulePreview.coatingExpiresAt ? (
                <span>
                  코팅 만료 예정{' '}
                  <strong>{formatKoreanShortDate(schedulePreview.coatingExpiresAt)}</strong>{' '}
                  ({schedulePreview.coatingDurationDays}일) → 다음 세차 추천일{' '}
                  <strong>{formatKoreanShortDate(schedulePreview.nextRecommendedAt)}</strong>{' '}
                  (종료일 기준 D-14)
                </span>
              ) : schedulePreview.nextWashRule === 'inherited_previous' ? (
                <span>
                  코팅 미시공 → 이전 세차 기준 추천일{' '}
                  <strong>{formatKoreanShortDate(schedulePreview.nextRecommendedAt)}</strong>
                  으로 계속 카운팅됩니다.
                </span>
              ) : (
                <span>
                  코팅 미시공 첫 기록 → 기본 14일 주기{' '}
                  <strong>{formatKoreanShortDate(schedulePreview.nextRecommendedAt)}</strong>
                  로 설정됩니다.
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              aria-label="세차 일지 메모"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="메모 (예: 프리워시 + 휠 분진 집중 세척, 발수 코팅)"
              className="min-w-[200px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-900"
            />
            <button
              type="submit"
              data-testid="submit-wash-log-btn"
              className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              일지 저장
            </button>
          </div>
        </form>
      ) : null}

      {/* History List */}
      {vehicleLogs.length > 0 ? (
        <ul ref={washLogListRef} className="space-y-2">
          {vehicleLogs.slice(0, 5).map((entry, idx) => (
            <li
              key={entry.id}
              className={`flex items-start justify-between gap-2 rounded-xl border bg-white px-3 py-2.5 text-xs transition ${
                idx === 0 && highlightLatest
                  ? 'border-emerald-500 ring-2 ring-emerald-200'
                  : 'border-slate-200'
              }`}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-extrabold text-slate-950">
                    {formatKoreanShortDate(entry.washedAt)}
                  </span>
                  <Badge variant="neutral">{WASH_TYPE_LABELS[entry.washType]}</Badge>
                  <span className="text-[11px] font-semibold text-slate-500">
                    세차 전 오염도 {entry.preWashDirtScore}%
                  </span>
                </div>
                {entry.coatingApplied && entry.coatingExpiresAt ? (
                  <p className="text-[11px] font-bold text-emerald-700">
                    코팅 시공: {entry.coatingProductName ?? '코팅제'} (
                    {entry.coatingDurationDays ?? 30}일 · 만료{' '}
                    {formatKoreanShortDate(entry.coatingExpiresAt)})
                  </p>
                ) : entry.coatingApplied === false ? (
                  <p className="text-[11px] font-semibold text-slate-500">
                    코팅 미시공
                    {entry.nextWashRule === 'inherited_previous'
                      ? ' · 이전 세차 기준 유지'
                      : ''}
                  </p>
                ) : null}
                <p className="text-[11px] font-semibold text-slate-600">
                  다음 세차: {formatKoreanShortDate(entry.nextRecommendedAt)}
                  {entry.nextWashRule
                    ? ` (${NEXT_WASH_RULE_LABELS[entry.nextWashRule]})`
                    : ''}
                </p>
                {entry.productsUsed.length > 0 ? (
                  <p className="text-[11px] font-semibold text-sky-800">
                    사용 용품: {entry.productsUsed.join(', ')}
                  </p>
                ) : null}
                {entry.note ? (
                  <p className="text-[11px] text-slate-600">{entry.note}</p>
                ) : null}
              </div>
              <button
                type="button"
                aria-label="세차 기록 삭제"
                onClick={() => deleteWashLogEntry(entry.id)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-4 text-center text-xs text-slate-500">
          아직 세차 일지가 없습니다. 위에서 <strong>세차 완료</strong> 버튼을
          누르거나 <strong>세차 기록 추가</strong>로 첫 세차를 기록해 보세요!
        </p>
      )}
      {showSavedConfirm ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="세차일지 작성 완료 알림"
          data-testid="wash-log-saved-dialog"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl">
            <p className="text-xs font-extrabold tracking-wider text-emerald-700 uppercase">
              WASH LOG SAVED
            </p>
            <h4 className="mt-1 text-base font-extrabold text-slate-950">
              세차일지 작성이 완료되었습니다.
            </h4>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              방금 저장한 세차 일지 내역을 바로 확인하러 가시겠습니까?
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSavedConfirm(false)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                닫기
              </button>
              <button
                type="button"
                onClick={handleGoCheckSavedLog}
                data-testid="wash-log-confirm-go-btn"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
              >
                확인하러 가기
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
