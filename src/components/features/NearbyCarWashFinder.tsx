'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  ExternalLink,
  LocateFixed,
  MapPin,
  Navigation,
  Radio,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import {
  InteractiveCarWashMap,
  type OsrmRouteOverlay,
} from '@/components/features/InteractiveCarWashMap';
import { REGION_PRESETS } from '@/data/car-washes';
import {
  getDriveTimeStyle,
  type DriveTimeTier,
} from '@/lib/car-wash-map-utils';
import {
  CarWashSearchResultSchema,
  createApiSuccessSchema,
  type CarWashPlace,
  type CarWashSearchResult,
  type CarWashSort,
  type CarWashType,
  type SurfaceMaterialId,
} from '@/types/wash';

const CarWashApiResponseSchema = createApiSuccessSchema(
  CarWashSearchResultSchema,
);

const WASH_TYPE_LABELS: Record<CarWashType | 'all', string> = {
  all: '전체 세차장',
  hand: '손세차',
  automatic: '자동세차',
  self: '셀프세차',
};

const WASH_TYPE_BADGE_VARIANT: Record<
  CarWashType,
  'success' | 'warning' | 'info'
> = {
  hand: 'success',
  automatic: 'warning',
  self: 'info',
};

const SAVED_LOCATION_STORAGE_KEY = 'car_wash_saved_location_v1';

interface SavedHomeLocation {
  lat: number;
  lng: number;
  label: string;
}

function readSavedHomeLocation(): SavedHomeLocation | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SAVED_LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedHomeLocation>;
    if (
      typeof parsed.lat === 'number' &&
      typeof parsed.lng === 'number' &&
      typeof parsed.label === 'string' &&
      parsed.label.trim().length > 0
    ) {
      return { lat: parsed.lat, lng: parsed.lng, label: parsed.label };
    }
    return null;
  } catch {
    return null;
  }
}

export interface NearbyCarWashFinderProps {
  initialResult: CarWashSearchResult;
  selectedMaterialId: SurfaceMaterialId;
  autoLocateOnMount?: boolean;
}

export function NearbyCarWashFinder({
  initialResult,
  selectedMaterialId,
  autoLocateOnMount = false,
}: NearbyCarWashFinderProps) {
  const [result, setResult] = useState<CarWashSearchResult>(initialResult);
  const [washType, setWashType] = useState<CarWashType | 'all'>(
    initialResult.washTypeFilter,
  );
  const [sortBy, setSortBy] = useState<CarWashSort>(initialResult.sortBy);
  const [coords, setCoords] = useState(initialResult.center);
  const [isLiveGps, setIsLiveGps] = useState(false);
  const [isWatchingGps, setIsWatchingGps] = useState(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(
    initialResult.places[0]?.id ?? null,
  );
  const [locationLabel, setLocationLabel] = useState<string>(
    REGION_PRESETS[0]?.label ?? '서울 강남·서초',
  );
  const [isLoading, setIsLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [geoInfo, setGeoInfo] = useState<string | null>(null);
  const [areaQuery, setAreaQuery] = useState('');
  const [onlyPaintSafe, setOnlyPaintSafe] = useState(false);
  const [onlyLateNight, setOnlyLateNight] = useState(false);
  const [onlyIndoorBay, setOnlyIndoorBay] = useState(false);
  const [sortByPriceLow, setSortByPriceLow] = useState(false);
  const [driveTimeFilter, setDriveTimeFilter] = useState<'all' | DriveTimeTier>(
    'all',
  );
  const [routeOverlay, setRouteOverlay] = useState<OsrmRouteOverlay | null>(
    null,
  );

  const abortRef = useRef<AbortController | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const autoLocatedOnceRef = useRef(false);

  const fetchCarWashes = useCallback(
    async (params: {
      lat: number;
      lng: number;
      nextWashType: CarWashType | 'all';
      nextSortBy: CarWashSort;
      liveOsm: '0' | '1';
      fallbackLabel?: string;
      searchAreaQuery?: string;
    }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoading(true);
      setGeoError(null);

      try {
        const query = new URLSearchParams({
          lat: String(params.lat),
          lng: String(params.lng),
          washType: params.nextWashType,
          sortBy: params.nextSortBy,
          radiusKm: '10',
          liveOsm: params.liveOsm,
        });
        if (params.searchAreaQuery?.trim()) {
          query.set('areaQuery', params.searchAreaQuery.trim());
        }

        const response = await fetch(`/api/car-washes?${query.toString()}`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`세차장 검색 실패 (HTTP ${response.status})`);
        }
        const json: unknown = await response.json();
        const parsed = CarWashApiResponseSchema.safeParse(json);
        if (!parsed.success) {
          throw new Error('세차장 응답 형식을 확인하지 못했습니다.');
        }
        const nextData = parsed.data.data;
        setResult(nextData);
        setCoords(nextData.center);
        setSelectedPlaceId(nextData.places[0]?.id ?? null);
        if (params.searchAreaQuery?.trim() && nextData.resolvedLocationLabel) {
          setLocationLabel(`${nextData.resolvedLocationLabel} (실시간 동네 검색)`);
        } else if (nextData.resolvedLocationLabel) {
          setLocationLabel(`${nextData.resolvedLocationLabel} (내 실시간 위치)`);
        } else if (params.fallbackLabel) {
          setLocationLabel(params.fallbackLabel);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setGeoError('주변 세차장 정보를 불러오는 중 오류가 발생했습니다.');
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const fallbackToNetworkLocation = useCallback(async () => {
    try {
      const res = await fetch('/api/my-location');
      if (!res.ok) throw new Error('network location failed');
      const json = (await res.json()) as {
        ok?: boolean;
        data?: { lat: number; lng: number; label: string; source: string };
      };
      if (json.ok && json.data) {
        const { lat, lng, label, source } = json.data;
        setCoords({ lat, lng });
        setIsLiveGps(true);
        const displayLabel = `${label} (${source === 'ip_network' ? '네트워크 자동 위치' : '기본 위치'})`;
        setLocationLabel(displayLabel);
        setGeoError(null);
        setGeoInfo(
          '브라우저 GPS 권한이 제한되어 네트워크 위치로 자동 설정했습니다. 더 정확한 동네는 아래 "동네 검색" 후 "내 기본 위치로 저장"을 눌러 고정할 수 있습니다.',
        );
        await fetchCarWashes({
          lat,
          lng,
          nextWashType: washType,
          nextSortBy: sortBy,
          liveOsm: '1',
          fallbackLabel: displayLabel,
        });
        return;
      }
    } catch {
      // Ignore and show guidance
    }
    setIsLoading(false);
    setGeoError(
      '브라우저 위치 권한을 가져올 수 없습니다. 아래 "동네 검색"에 내 동네를 입력해 바로 찾아보세요.',
    );
  }, [fetchCarWashes, sortBy, washType]);

  const handleSaveCurrentAsHome = () => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        SAVED_LOCATION_STORAGE_KEY,
        JSON.stringify({ lat: coords.lat, lng: coords.lng, label: locationLabel }),
      );
      setGeoError(null);
      setGeoInfo(`"${locationLabel}"이(가) 내 기본 위치로 저장되었습니다. 다음 방문 시 자동 적용됩니다.`);
    } catch {
      // Ignore storage error
    }
  };

  const handleUseMyLocation = useCallback(() => {
    setIsLoading(true);
    setGeoError(null);
    setGeoInfo(null);

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      void fallbackToNetworkLocation();
      return;
    }

    const onSuccess = (position: GeolocationPosition) => {
      const nextLat = Math.round(position.coords.latitude * 100000) / 100000;
      const nextLng = Math.round(position.coords.longitude * 100000) / 100000;
      setCoords({ lat: nextLat, lng: nextLng });
      setIsLiveGps(true);
      const coordText = `내 현재 위치 (${nextLat.toFixed(4)}, ${nextLng.toFixed(4)})`;
      setLocationLabel(coordText);
      void fetchCarWashes({
        lat: nextLat,
        lng: nextLng,
        nextWashType: washType,
        nextSortBy: sortBy,
        liveOsm: '1',
        fallbackLabel: coordText,
      });
    };

    navigator.geolocation.getCurrentPosition(
      onSuccess,
      () => {
        // Retry once with standard Wi-Fi/network accuracy before IP fallback
        navigator.geolocation.getCurrentPosition(
          onSuccess,
          () => {
            void fallbackToNetworkLocation();
          },
          { enableHighAccuracy: false, timeout: 4500, maximumAge: 60000 },
        );
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 15000 },
    );
  }, [fallbackToNetworkLocation, fetchCarWashes, sortBy, washType]);

  // Auto-locate (or restore saved home location) when user enters the Nearby Car Wash tab
  useEffect(() => {
    if (!autoLocateOnMount || autoLocatedOnceRef.current) {
      return;
    }
    autoLocatedOnceRef.current = true;
    const saved = readSavedHomeLocation();
    const timer = window.setTimeout(() => {
      if (saved) {
        void fetchCarWashes({
          lat: saved.lat,
          lng: saved.lng,
          nextWashType: washType,
          nextSortBy: sortBy,
          liveOsm: '1',
          fallbackLabel: saved.label,
        });
      } else {
        handleUseMyLocation();
      }
    }, 0);
    return () => {
      window.clearTimeout(timer);
    };
  }, [autoLocateOnMount, fetchCarWashes, handleUseMyLocation, sortBy, washType]);

  // Clean up GPS watch on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const handleToggleWatchGps = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGeoError('브라우저에서 실시간 GPS 추적을 지원하지 않습니다.');
      return;
    }
    if (isWatchingGps) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setIsWatchingGps(false);
      return;
    }

    setGeoError(null);
    setIsWatchingGps(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const nextLat = Math.round(position.coords.latitude * 100000) / 100000;
        const nextLng = Math.round(position.coords.longitude * 100000) / 100000;
        setCoords((prev) => {
          const moved =
            Math.abs(prev.lat - nextLat) > 0.001 ||
            Math.abs(prev.lng - nextLng) > 0.001;
          if (moved || !isLiveGps) {
            setIsLiveGps(true);
            void fetchCarWashes({
              lat: nextLat,
              lng: nextLng,
              nextWashType: washType,
              nextSortBy: sortBy,
              liveOsm: '1',
              fallbackLabel: `실시간 이동 추적 (${nextLat.toFixed(4)}, ${nextLng.toFixed(4)})`,
            });
            return { lat: nextLat, lng: nextLng };
          }
          return prev;
        });
      },
      () => {
        setIsWatchingGps(false);
        setGeoError('실시간 GPS 추적 권한이 거부되었거나 신호가 약합니다.');
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 },
    );
  };

  const handleSelectRegion = (presetId: string) => {
    const preset = REGION_PRESETS.find((r) => r.id === presetId);
    if (!preset) {
      return;
    }
    if (watchIdRef.current !== null && typeof navigator !== 'undefined') {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
      setIsWatchingGps(false);
    }
    setIsLiveGps(false);
    setCoords({ lat: preset.lat, lng: preset.lng });
    setLocationLabel(preset.label);
    void fetchCarWashes({
      lat: preset.lat,
      lng: preset.lng,
      nextWashType: washType,
      nextSortBy: sortBy,
      liveOsm: '1',
      fallbackLabel: preset.label,
    });
  };

  const handleWashTypeChange = (nextType: CarWashType | 'all') => {
    setWashType(nextType);
    void fetchCarWashes({
      lat: coords.lat,
      lng: coords.lng,
      nextWashType: nextType,
      nextSortBy: sortBy,
      liveOsm: isLiveGps ? '1' : '0',
    });
  };

  const handleSortChange = (nextSort: CarWashSort) => {
    setSortByPriceLow(false);
    setSortBy(nextSort);
    void fetchCarWashes({
      lat: coords.lat,
      lng: coords.lng,
      nextWashType: washType,
      nextSortBy: nextSort,
      liveOsm: isLiveGps ? '1' : '0',
    });
  };

  const visiblePlaces = useMemo(() => {
    const q = areaQuery.trim().toLowerCase();
    const parseMinKrw = (hint: string): number => {
      const m = hint.replace(/,/g, '').match(/(\d{3,6})/);
      return m?.[1] ? Number.parseInt(m[1], 10) : 999_999;
    };

    const filtered = result.places.filter((place) => {
      if (q) {
        const hay = `${place.name} ${place.address} ${place.features.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (onlyPaintSafe) {
        const safe =
          place.matteSafe ||
          place.ppfSafe ||
          place.washTypes.includes('hand') ||
          place.washTypes.includes('self');
        if (!safe) return false;
      }
      if (onlyLateNight) {
        const h = `${place.hours} ${place.features.join(' ')}`;
        if (!/24시간|24시|심야|00:|23:/i.test(h)) return false;
      }
      if (onlyIndoorBay) {
        const f = `${place.name} ${place.address} ${place.features.join(' ')}`;
        if (!/실내|지하|노브러|하부|스노우폼|베이/i.test(f)) return false;
      }
      if (driveTimeFilter !== 'all') {
        const tier = getDriveTimeStyle(place.distanceKm).tier;
        if (tier !== driveTimeFilter) return false;
      }
      return true;
    });

    if (sortByPriceLow) {
      return [...filtered].sort(
        (a, b) => parseMinKrw(a.priceSummary) - parseMinKrw(b.priceSummary),
      );
    }
    return filtered;
  }, [
    result.places,
    areaQuery,
    onlyPaintSafe,
    onlyLateNight,
    onlyIndoorBay,
    driveTimeFilter,
    sortByPriceLow,
  ]);

  const isMatteSelected = selectedMaterialId === 'matte-paint';
  const isPpfSelected = selectedMaterialId === 'ppf';
  const selectedPlace =
    visiblePlaces.find((p) => p.id === selectedPlaceId) ?? visiblePlaces[0] ?? null;

  // Fetch real OSRM road driving route & duration for selected car wash
  useEffect(() => {
    if (!selectedPlace) return;
    const controller = new AbortController();
    const query = new URLSearchParams({
      fromLat: String(coords.lat),
      fromLng: String(coords.lng),
      toLat: String(selectedPlace.lat),
      toLng: String(selectedPlace.lng),
    });
    fetch(`/api/car-wash-route?${query.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { ok?: boolean; data?: OsrmRouteOverlay } | null) => {
        if (json?.ok && json.data) {
          setRouteOverlay(json.data);
        }
      })
      .catch(() => {
        // Non-blocking fallback
      });
    return () => {
      controller.abort();
    };
  }, [coords.lat, coords.lng, selectedPlace]);

  return (
    <section
      aria-label="위치 기반 주변 세차장 찾기"
      data-testid="nearby-car-wash-section"
      className="space-y-4"
    >
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <SectionHeading
            id="nearby-car-wash-heading"
            eyebrow="REAL-TIME GPS CAR WASH RADAR"
            title="내 주변 실시간 세차장 찾기 (손세차 · 자동세차 · 셀프)"
            description={`기준 위치: ${locationLabel} · 실시간 지도 데이터(${result.liveOsmUsed ? '실시간 연동됨' : '주변 추천'}) ${result.totalCount}곳`}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={isLoading}
              data-testid="gps-locate-btn"
              className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-sky-800 disabled:opacity-60"
            >
              <LocateFixed className="h-4 w-4" aria-hidden="true" />
              {isLoading ? '실시간 주변 탐색 중...' : '내 현재 위치로 실시간 찾기'}
            </button>

            <button
              type="button"
              onClick={handleToggleWatchGps}
              aria-pressed={isWatchingGps}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
                isWatchingGps
                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Radio
                className={`h-3.5 w-3.5 ${isWatchingGps ? 'animate-pulse' : 'text-emerald-600'}`}
                aria-hidden="true"
              />
              {isWatchingGps ? '실시간 GPS 추적 중' : '이동 중 실시간 추적'}
            </button>

            <button
              type="button"
              onClick={handleSaveCurrentAsHome}
              data-testid="save-home-location-btn"
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-xs font-bold text-sky-900 transition hover:bg-sky-100"
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              내 기본 위치로 저장
            </button>
          </div>
        </div>

        {/* Material safety banner for matte / PPF */}
        {isMatteSelected || isPpfSelected ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
            <ShieldAlert
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <p>
              {isMatteSelected
                ? '현재 무광 도장이 선택되어 있습니다. 브러시식 자동세차는 광택 얼룩과 손상을 유발하므로 손세차 또는 셀프세차(무광 안전)를 권장합니다.'
                : '현재 PPF 보호필름이 선택되어 있습니다. 브러시식 자동세차는 필름 끝단 들뜸 위험이 있으므로 손세차·셀프세차 또는 노터치 자동세차를 권장합니다.'}
            </p>
          </div>
        ) : null}

        {geoInfo ? (
          <div
            role="status"
            data-testid="geo-info-banner"
            className="mt-3 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-950"
          >
            {geoInfo}
          </div>
        ) : null}

        {geoError ? (
          <div
            role="status"
            className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-900"
          >
            {geoError}
          </div>
        ) : null}

        {/* Travel-Time Color Selector Bar */}
        <div
          data-testid="drive-time-color-bar"
          className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5"
        >
          <span className="text-xs font-extrabold text-slate-700">
            이동 시간별 색상 선택:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                {
                  id: 'all',
                  label: '전체 보기',
                  dot: 'bg-slate-500',
                  activeClass: 'border-slate-900 bg-slate-900 text-white',
                },
                {
                  id: 'under10',
                  label: '10분 이내 (초록)',
                  dot: 'bg-emerald-500',
                  activeClass: 'border-emerald-600 bg-emerald-600 text-white',
                },
                {
                  id: 'under20',
                  label: '11~20분 (노랑)',
                  dot: 'bg-amber-500',
                  activeClass: 'border-amber-500 bg-amber-500 text-white',
                },
                {
                  id: 'over20',
                  label: '21분 이상 (빨강)',
                  dot: 'bg-rose-500',
                  activeClass: 'border-rose-500 bg-rose-500 text-white',
                },
              ] as const
            ).map((item) => {
              const active = driveTimeFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`drive-time-filter-${item.id}`}
                  aria-pressed={active}
                  onClick={() => setDriveTimeFilter(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                    active
                      ? item.activeClass
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      active ? 'bg-white' : item.dot
                    }`}
                    aria-hidden="true"
                  />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive OpenStreetMap + OSRM Route View + Selected Place Quick Navigation */}
        <div className="mt-3 grid gap-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <InteractiveCarWashMap
              center={coords}
              places={visiblePlaces}
              selectedPlaceId={selectedPlace?.id ?? null}
              onSelectPlace={setSelectedPlaceId}
              routeOverlay={selectedPlace ? routeOverlay : null}
            />
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-900 p-4 text-white lg:col-span-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-sky-400">
                  <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                  {isLiveGps ? '실시간 GPS 좌표 연동 중' : '선택 지역 중심 탐색'}
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                </span>
              </div>

              {selectedPlace ? (
                <div className="mt-2.5 space-y-1.5">
                  <p className="text-sm font-extrabold text-white">
                    {selectedPlace.name}{' '}
                    <span className="text-xs font-bold text-sky-400">
                      ({selectedPlace.distanceKm.toFixed(1)}km)
                    </span>
                  </p>
                  <p className="text-xs text-slate-300">{selectedPlace.address}</p>
                  <p className="text-[11px] text-slate-400">
                    {selectedPlace.hours} ·{' '}
                    {selectedPlace.dataSource === 'curated'
                      ? '검증 추천 매장'
                      : '실시간 지도 검색 매장'}
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-400">
                  주변 세차장을 탐색 중입니다.
                </p>
              )}
            </div>

            <div className="mt-3 space-y-2 border-t border-slate-800 pt-3">
              {selectedPlace ? (
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={selectedPlace.naverMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-500"
                  >
                    네이버 길찾기
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                  <a
                    href={selectedPlace.kakaoMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-amber-400 px-2.5 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-amber-300"
                  >
                    카카오맵 길찾기
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              ) : null}
              <a
                href={`https://map.naver.com/p/search/${encodeURIComponent('내 주변 세차장')}?c=${coords.lng},${coords.lat},14,0,0,0,dh`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-800/90 px-3 py-1.5 text-[11px] font-bold text-slate-200 transition hover:bg-slate-700"
              >
                현재 좌표 기준 네이버지도 실시간 전체 세차장 열기
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Region presets */}
        <div className="mt-4">
          <p className="text-[11px] font-bold text-slate-500">빠른 지역 선택</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {REGION_PRESETS.map((preset) => {
              const isSelected = !isLiveGps && locationLabel === preset.label;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`region-preset-${preset.id}`}
                  onClick={() => handleSelectRegion(preset.id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                    isSelected
                      ? 'border-sky-600 bg-sky-50 text-sky-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filters & Sort */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <div
            role="tablist"
            aria-label="세차장 유형 필터"
            className="flex flex-wrap gap-1.5"
          >
            {(['all', 'hand', 'automatic', 'self'] as const).map((typeKey) => {
              const isSelected = washType === typeKey;
              return (
                <button
                  key={typeKey}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  data-testid={`wash-type-filter-${typeKey}`}
                  onClick={() => handleWashTypeChange(typeKey)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    isSelected
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {WASH_TYPE_LABELS[typeKey]}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500">정렬:</span>
            {(
              [
                { key: 'distance', label: '가까운 거리순' },
                { key: 'rating', label: '높은 평점순' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                data-testid={`wash-sort-${opt.key}`}
                aria-pressed={!sortByPriceLow && sortBy === opt.key}
                onClick={() => handleSortChange(opt.key)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                  !sortByPriceLow && sortBy === opt.key
                    ? 'border-sky-600 bg-sky-50 text-sky-900'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              data-testid="wash-sort-price"
              aria-pressed={sortByPriceLow}
              onClick={() => setSortByPriceLow((prev) => !prev)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                sortByPriceLow
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              이용료 부담 적은 순
            </button>
          </div>
        </div>

        {/* Original Paint-Protection Condition Chips & Area Search */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-extrabold text-slate-600">
              내 차 보호 조건:
            </span>
            <button
              type="button"
              data-testid="carwash-filter-paint-safe"
              aria-pressed={onlyPaintSafe}
              onClick={() => setOnlyPaintSafe((prev) => !prev)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                onlyPaintSafe
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              브러쉬 없는 안전한 곳
            </button>
            <button
              type="button"
              data-testid="carwash-filter-late-night"
              aria-pressed={onlyLateNight}
              onClick={() => setOnlyLateNight((prev) => !prev)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                onlyLateNight
                  ? 'border-sky-600 bg-sky-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              심야 · 24시 이용
            </button>
            <button
              type="button"
              data-testid="carwash-filter-indoor"
              aria-pressed={onlyIndoorBay}
              onClick={() => setOnlyIndoorBay((prev) => !prev)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                onlyIndoorBay
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              실내 · 폼/하부 설비
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const q = areaQuery.trim();
              if (!q) return;
              setIsLiveGps(true);
              void fetchCarWashes({
                lat: coords.lat,
                lng: coords.lng,
                nextWashType: washType,
                nextSortBy: sortBy,
                liveOsm: '1',
                searchAreaQuery: q,
                fallbackLabel: `${q} (실시간 동네 검색)`,
              });
            }}
            className="flex min-w-[240px] flex-1 items-center gap-1.5 sm:max-w-sm"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="세차장 이름 또는 동네명 검색"
                data-testid="carwash-area-search"
                value={areaQuery}
                onChange={(e) => setAreaQuery(e.target.value)}
                placeholder="타지 동네명 검색 (예: 수원 영통, 해운대)"
                className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pr-3 pl-8 text-xs font-medium text-slate-900 placeholder:text-slate-400"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || areaQuery.trim().length === 0}
              data-testid="carwash-area-live-search-btn"
              className="shrink-0 rounded-xl bg-sky-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-sky-800 disabled:opacity-50"
            >
              동네 검색
            </button>
          </form>
        </div>

        {/* Results Grid */}
        <div
          data-testid="car-wash-results-grid"
          className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {visiblePlaces.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-600">
              선택한 조건에 맞는 세차장이 없습니다. 보호 조건 필터나 검색어를 초기화해 보세요.
            </div>
          ) : null}
          {visiblePlaces.map((place: CarWashPlace) => {
            const drive = getDriveTimeStyle(place.distanceKm);
            return (
            <article
              key={place.id}
              data-testid={`car-wash-card-${place.id}`}
              onClick={() => setSelectedPlaceId(place.id)}
              className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-4 transition ${
                selectedPlace?.id === place.id
                  ? 'border-sky-500 bg-white ring-2 ring-sky-100'
                  : 'border-slate-200 bg-slate-50/60 hover:border-sky-300 hover:bg-white'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {place.washTypes.map((wt) => (
                      <Badge key={wt} variant={WASH_TYPE_BADGE_VARIANT[wt]}>
                        {WASH_TYPE_LABELS[wt]}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${drive.badgeClass}`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: drive.dotColorHex }}
                        aria-hidden="true"
                      />
                      약 {drive.shortLabel}
                    </span>
                    <span className="text-xs font-extrabold text-sky-800">
                      {place.distanceKm.toFixed(1)} km
                    </span>
                  </div>
                </div>

                <h3 className="mt-2.5 text-sm font-extrabold text-slate-950">
                  {place.name}
                </h3>

                {/* Rating */}
                <div className="mt-1.5 flex items-center gap-1.5">
                  <Star
                    className="h-4 w-4 fill-amber-400 text-amber-500"
                    aria-hidden="true"
                  />
                  {place.rating !== null ? (
                    <span className="text-xs font-extrabold text-slate-900">
                      {place.rating.toFixed(1)}
                      <span className="ml-1 font-medium text-slate-500">
                        (리뷰 {place.reviewCount.toLocaleString('ko-KR')}건)
                      </span>
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-emerald-700">
                      실시간 영업 위치 확인됨
                    </span>
                  )}
                </div>

                <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
                  <MapPin
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400"
                    aria-hidden="true"
                  />
                  <span>{place.address}</span>
                </p>

                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                  <Clock
                    className="h-3.5 w-3.5 shrink-0 text-slate-400"
                    aria-hidden="true"
                  />
                  <span>
                    {place.hours} · {place.priceSummary}
                  </span>
                </p>

                {/* Matte / PPF safety indicator */}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {place.matteSafe ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      무광 안전
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-800">
                      <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                      무광 주의
                    </span>
                  )}
                  {place.ppfSafe ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      PPF 안전
                    </span>
                  ) : null}
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1">
                  {place.features.map((feat) => (
                    <span
                      key={feat}
                      className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                    >
                      {feat}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-slate-200 pt-3">
                <a
                  href={place.naverMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-900 transition hover:bg-emerald-100"
                >
                  네이버지도
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
                <a
                  href={place.kakaoMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-950 transition hover:bg-amber-100"
                >
                  카카오맵
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </article>
            );
          })}
        </div>
      </Card>
    </section>
  );
}
