'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCircle2,
  CheckSquare,
  CloudRain,
  CloudSun,
  LocateFixed,
  RotateCcw,
  Square,
  Sun,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { getPartDirtLevels } from '@/lib/dirt-analyzer';
import type { WashWeatherIndexResult } from '@/server/weather-service';
import type {
  DirtAnalysisResult,
  SurfaceMaterialId,
  WashProduct,
} from '@/types/wash';

interface ChecklistStep {
  id: string;
  stage: '1단계 프리워시' | '2단계 본세차' | '3단계 드라잉 · 마무리';
  title: string;
  detail: string;
  productHint?: string;
}

export interface WashWeatherChecklistProps {
  materialId: SurfaceMaterialId;
  dirt: DirtAnalysisResult;
  recommendedProducts: readonly WashProduct[];
}

export function WashWeatherChecklist({
  materialId,
  dirt,
  recommendedProducts,
}: WashWeatherChecklistProps) {
  const [weather, setWeather] = useState<WashWeatherIndexResult | null>(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(true);
  const [locationLabel, setLocationLabel] = useState('서울 기준');
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [alertOptIn, setAlertOptIn] = useState(false);
  const [alertToast, setAlertToast] = useState<string | null>(null);

  const sendDrivingNotification = useCallback(
    async (data: WashWeatherIndexResult, label: string, manualTrigger: boolean) => {
      const advisories = data.drivingAdvisories ?? [];
      const first = advisories[0];
      const title = first
        ? `🚗 [${label}] ${first.title}`
        : `🚗 [${label}] 쾌적한 운행 환경 (${data.currentTemp}°C)`;
      const body = first
        ? `${first.tip}${advisories.length > 1 ? ` (외 ${advisories.length - 1}건 유의)` : ''}`
        : `강수·결빙·강풍 특이사항이 없습니다. 안전 운행하세요!`;

      if (!manualTrigger && advisories.length === 0) {
        return;
      }

      try {
        if (typeof window !== 'undefined' && 'Notification' in window) {
          let perm = Notification.permission;
          if (perm === 'default' && manualTrigger) {
            perm = await Notification.requestPermission();
          }
          if (perm === 'granted') {
            if ('serviceWorker' in navigator) {
              const reg = await navigator.serviceWorker.getRegistration();
              if (reg?.active) {
                reg.active.postMessage({
                  type: 'SHOW_DRIVING_WEATHER_ALERT',
                  payload: { title, body },
                });
                setAlertToast(`운전 유의 알림을 발송했습니다: ${title}`);
                return;
              }
            }
            new Notification(title, { body });
            setAlertToast(`운전 유의 알림을 발송했습니다: ${title}`);
            return;
          }
        }
      } catch {
        // Fallback to in-app alert toast
      }
      setAlertToast(`${title} — ${body}`);
    },
    [],
  );

  const fetchWeather = useCallback(
    async (lat: number, lng: number, label: string, notifyIfOptedIn = false) => {
      setIsLoadingWeather(true);
      setLocationLabel(label);
      try {
        const res = await fetch(
          `/api/wash-weather?lat=${lat.toFixed(4)}&lng=${lng.toFixed(4)}`,
        );
        if (!res.ok) return;
        const json = (await res.json()) as {
          ok?: boolean;
          data?: WashWeatherIndexResult;
        };
        if (json.ok && json.data) {
          setWeather(json.data);
          if (notifyIfOptedIn) {
            void sendDrivingNotification(json.data, label, false);
          }
        }
      } catch {
        // Non-blocking fallback
      } finally {
        setIsLoadingWeather(false);
      }
    },
    [sendDrivingNotification],
  );

  useEffect(() => {
    let cancelled = false;
    const optedIn =
      typeof window !== 'undefined' &&
      window.localStorage.getItem('car_wash_driving_alert_optin_v1') === '1';
    if (optedIn) {
      window.setTimeout(() => {
        if (!cancelled) setAlertOptIn(true);
      }, 0);
    }

    fetch('/api/wash-weather?lat=37.5665&lng=126.9780')
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { ok?: boolean; data?: WashWeatherIndexResult } | null) => {
        if (!cancelled && json?.ok && json.data) {
          setWeather(json.data);
        }
      })
      .catch(() => {
        // Non-blocking fallback
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingWeather(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const fallbackNetworkWeather = useCallback(async () => {
    try {
      const res = await fetch('/api/my-location');
      if (res.ok) {
        const json = (await res.json()) as {
          ok?: boolean;
          data?: { lat: number; lng: number; label: string };
        };
        if (json.ok && json.data) {
          await fetchWeather(
            json.data.lat,
            json.data.lng,
            `${json.data.label} (내 위치)`,
            alertOptIn,
          );
          return;
        }
      }
    } catch {
      // Fallback to Seoul
    }
    await fetchWeather(37.5665, 126.978, '서울 기준', alertOptIn);
  }, [alertOptIn, fetchWeather]);

  const handleUseMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      void fallbackNetworkWeather();
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void fetchWeather(
          pos.coords.latitude,
          pos.coords.longitude,
          '현재 GPS 위치',
          alertOptIn,
        );
      },
      () => {
        void fallbackNetworkWeather();
      },
      { timeout: 4500, maximumAge: 60000 },
    );
  };

  const handleToggleDrivingAlert = () => {
    const next = !alertOptIn;
    setAlertOptIn(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(
        'car_wash_driving_alert_optin_v1',
        next ? '1' : '0',
      );
    }
    if (next && weather) {
      void sendDrivingNotification(weather, locationLabel, true);
    } else if (!next) {
      setAlertToast('실시간 기상 운전 유의 알림이 꺼졌습니다.');
    }
  };

  const steps = useMemo<ChecklistStep[]>(() => {
    const partDirt = getPartDirtLevels(dirt);
    const shampoo = recommendedProducts.find(
      (p) => p.category === 'car_shampoo' || p.category === 'rinseless',
    );
    const preWash = recommendedProducts.find((p) => p.category === 'prewash');
    const wheelCleaner = recommendedProducts.find(
      (p) => p.category === 'wheel_tire',
    );
    const sealant = recommendedProducts.find(
      (p) => p.category === 'sealant_qd',
    );
    const isMatte = materialId === 'matte-paint';
    const isPpf = materialId === 'ppf';

    const list: ChecklistStep[] = [
      {
        id: 'pre-1',
        stage: '1단계 프리워시',
        title:
          partDirt.bumper >= 30 || partDirt.door >= 30
            ? '고압수 예비 헹굼 + 스노우폼/프리워시 집중 도포'
            : '고압수로 모래·표면 먼지 위에서 아래로 예비 헹굼',
        detail: isPpf
          ? 'PPF 필름 모서리(엣지)에 고압수를 30cm 이상 거리를 두고 분사하세요.'
          : '마른 상태 걸레질 금지! 모래를 먼저 불려 흘려내야 스월마크가 안 생깁니다.',
        productHint: preWash?.nameKo,
      },
      {
        id: 'pre-2',
        stage: '1단계 프리워시',
        title:
          partDirt.wheel >= 30 || partDirt.tire >= 30
            ? '휠 분진·타이어 갈변 집중 세정 (전용 브러시)'
            : '휠·타이어 가벼운 세정',
        detail:
          '도장면 세차 전 휠을 먼저 닦아야 휠 분진이 깨끗한 차체에 다시 튀지 않습니다.',
        productHint: wheelCleaner?.nameKo,
      },
      {
        id: 'wash-1',
        stage: '2단계 본세차',
        title: isMatte
          ? '무광 전용 논왁스 카샴푸로 2버킷 부드러운 미트질'
          : 'pH 중성 카샴푸 희석 후 루프 → 본닛 → 도어 하단 순 미트질',
        detail: isMatte
          ? '왁스·광택 증진제 성분이 없는 무광 전용 샴푸로 문지르지 말고 일자로 부드럽게 닦으세요.'
          : '오염이 적은 상단(루프·유리)부터 하단(도어 스커트) 순서로 닦고 깨끗한 물로 헹굽니다.',
        productHint: shampoo?.nameKo,
      },
      {
        id: 'dry-1',
        stage: '3단계 드라잉 · 마무리',
        title: '드라잉 타월로 물기 완전 제거 (물때 예방)',
        detail:
          '유리·사이드미러·그릴 틈새 물기를 에어 블로어나 드라잉 타월로 바로 닦아 워터스팟을 막으세요.',
      },
      {
        id: 'dry-2',
        stage: '3단계 드라잉 · 마무리',
        title: isMatte
          ? '무광 전용 실런트 마무리 (일반 왁스 금지)'
          : '퀵디테일러/실런트 도포 및 유리 세정 마무리',
        detail: isMatte
          ? '광택이 나지 않는 무광 전용 코팅제로 방오 성능만 보강하세요.'
          : '도장면 보호막을 입히고 유리 내부·외부를 암모니아 프리 세정제로 닦으면 완료!',
        productHint: sealant?.nameKo,
      },
    ];
    return list;
  }, [dirt, materialId, recommendedProducts]);

  const completedCount = steps.filter((s) => checkedIds[s.id]).length;
  const progressPct = Math.round((completedCount / Math.max(1, steps.length)) * 100);

  return (
    <Card className="space-y-4" data-testid="wash-weather-checklist">
      {/* Top: Real-Time Weather Wash Index Banner */}
      <div className="rounded-2xl border border-sky-200/90 bg-gradient-to-r from-sky-50 via-white to-cyan-50/70 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                variant={
                  weather?.verdict === 'recommended'
                    ? 'success'
                    : weather?.verdict === 'not_recommended'
                      ? 'warning'
                      : 'info'
                }
              >
                {isLoadingWeather
                  ? '날씨 분석 중...'
                  : `세차 지수 ${weather?.score ?? 85}점 · ${weather?.verdictLabel ?? '세차 추천'}`}
              </Badge>
              <span className="text-[11px] font-semibold text-slate-500">
                {locationLabel}
                {weather
                  ? ` · 현재 ${weather.currentTemp}°C · 습도 ${weather.humidity}% · 풍속 ${weather.windKmh}km/h`
                  : ''}
              </span>
            </div>
            <p
              data-testid="weather-wash-headline"
              className="mt-1.5 text-sm font-extrabold text-slate-950"
            >
              {weather?.headline ??
                '오늘~모레 기상 예보를 불러와 세차 추천 여부를 계산하고 있습니다.'}
            </p>
            {weather ? (
              <div
                data-testid="paint-weather-condition-strip"
                className="mt-2 flex flex-wrap items-center gap-1.5"
              >
                <span className="rounded-lg border border-sky-200 bg-white/90 px-2 py-0.5 text-[11px] font-bold text-sky-900">
                  {weather.cleanStreakDays > 0
                    ? `맑음 유지 예상 ${weather.cleanStreakDays}일`
                    : '오늘 강수 주의'}
                </span>
                <span
                  className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold ${
                    weather.coatingWorkStatus === 'optimal'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-amber-200 bg-amber-50 text-amber-800'
                  }`}
                >
                  {weather.coatingWorkLabel}
                </span>
                <span
                  className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold ${
                    weather.dustLevel === 'high'
                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                      : weather.dustLevel === 'moderate'
                        ? 'border-amber-200 bg-amber-50 text-amber-800'
                        : 'border-slate-200 bg-white/90 text-slate-700'
                  }`}
                >
                  {weather.dustLabel}
                  {weather.pm10 !== null ? ` (PM10 ${weather.pm10})` : ''}
                </span>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={handleUseMyLocation}
            className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-sky-900 hover:bg-sky-50"
          >
            <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
            내 위치 날씨
          </button>
        </div>

        {/* 3-day mini forecast */}
        {weather?.days ? (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {weather.days.map((day) => {
              const isRainy = day.rainProb >= 50;
              return (
                <div
                  key={day.dateLabel}
                  className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-xs ${
                    isRainy
                      ? 'border-amber-300 bg-amber-50/70'
                      : 'border-slate-200/80 bg-white/90'
                  }`}
                >
                  <div>
                    <p className="font-extrabold text-slate-900">{day.dateLabel}</p>
                    <p className="text-[11px] font-semibold text-slate-500">
                      {day.conditionKo} · 강수 {day.rainProb}%
                    </p>
                  </div>
                  <div className="flex flex-col items-end">
                    {isRainy ? (
                      <CloudRain className="h-4 w-4 text-sky-600" aria-hidden="true" />
                    ) : day.weatherCode === 0 ? (
                      <Sun className="h-4 w-4 text-amber-500" aria-hidden="true" />
                    ) : (
                      <CloudSun className="h-4 w-4 text-sky-500" aria-hidden="true" />
                    )}
                    <span className="mt-0.5 text-[10px] font-bold text-slate-600">
                      {day.tempMin}°/{day.tempMax}°
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
        {/* Location-Based Driving Safety Weather Advisory & Alert Toggle */}
        {weather ? (
          <div
            data-testid="driving-advisory-card"
            className={`mt-3 rounded-xl border p-3 ${
              (weather.drivingAdvisories?.length ?? 0) > 0
                ? 'border-amber-300 bg-amber-50/85'
                : 'border-emerald-200 bg-emerald-50/70'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(weather.drivingAdvisories?.length ?? 0) > 0 ? (
                  <AlertTriangle
                    className="h-4 w-4 shrink-0 text-amber-700"
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-emerald-700"
                    aria-hidden="true"
                  />
                )}
                <p className="text-xs font-extrabold text-slate-950">
                  {locationLabel} 기상 기반 운전 유의 안내
                </p>
              </div>
              <button
                type="button"
                data-testid="driving-alert-notify-btn"
                aria-pressed={alertOptIn}
                onClick={handleToggleDrivingAlert}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                  alertOptIn
                    ? 'border-sky-700 bg-sky-700 text-white hover:bg-sky-800'
                    : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {alertOptIn ? (
                  <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {alertOptIn ? '운전 유의 알림 켜짐' : '운전 유의 알림 받기'}
              </button>
            </div>

            {(weather.drivingAdvisories?.length ?? 0) > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {weather.drivingAdvisories.map((item) => (
                  <li
                    key={item.tag}
                    className="flex items-start gap-2 rounded-lg border border-white/80 bg-white/90 px-2.5 py-1.5 text-xs"
                  >
                    <Badge
                      variant={item.severity === 'danger' ? 'danger' : 'warning'}
                      className="mt-0.5 shrink-0"
                    >
                      {item.severity === 'danger' ? '주의' : '유의'}
                    </Badge>
                    <div className="min-w-0">
                      <p className="font-extrabold text-slate-950">{item.title}</p>
                      <p className="text-[11px] text-slate-700">{item.tip}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1.5 text-xs font-medium text-emerald-950">
                현재 폭우·결빙·강풍·안개·미세먼지 특이사항이 없어 쾌적한 운행 환경입니다.
              </p>
            )}

            {alertToast ? (
              <p
                role="status"
                data-testid="driving-alert-toast"
                className="mt-2 rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-sky-950"
              >
                {alertToast}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Bottom: 3-Step Beginner-Friendly Wash Checklist */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-950">
              초보자 맞춤 3단계 세차 체크리스트
            </h3>
            <p className="text-xs text-slate-600">
              선택한 재질·오염도·추천 용품 기준으로 프리워시 → 본세차 → 드라잉
              순서를 자동 구성했습니다.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={progressPct === 100 ? 'success' : 'neutral'}>
              진행률 {progressPct}% ({completedCount}/{steps.length})
            </Badge>
            {completedCount > 0 ? (
              <button
                type="button"
                onClick={() => setCheckedIds({})}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                초기화
              </button>
            ) : null}
          </div>
        </div>

        <progress
          value={progressPct}
          max={100}
          aria-label="세차 체크리스트 진행률"
          className="mt-2 h-2 w-full overflow-hidden rounded-full accent-emerald-600"
        />

        <ul className="mt-3 space-y-2">
          {steps.map((step) => {
            const checked = Boolean(checkedIds[step.id]);
            return (
              <li key={step.id}>
                <button
                  type="button"
                  onClick={() =>
                    setCheckedIds((prev) => ({ ...prev, [step.id]: !checked }))
                  }
                  data-testid={`checklist-item-${step.id}`}
                  className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                    checked
                      ? 'border-emerald-300 bg-emerald-50/70'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  {checked ? (
                    <CheckSquare
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                  ) : (
                    <Square
                      className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-700">
                        {step.stage}
                      </span>
                      <span
                        className={`text-xs font-extrabold ${
                          checked
                            ? 'text-emerald-900 line-through'
                            : 'text-slate-950'
                        }`}
                      >
                        {step.title}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                      {step.detail}
                    </p>
                    {step.productHint ? (
                      <p className="mt-1 text-[11px] font-bold text-sky-800">
                        추천 용품: {step.productHint}
                      </p>
                    ) : null}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}
