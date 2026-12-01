'use client';

import { useCallback, useRef, useState } from 'react';
import {
  Clock,
  ExternalLink,
  LocateFixed,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { REGION_PRESETS } from '@/data/car-washes';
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

export interface NearbyCarWashFinderProps {
  initialResult: CarWashSearchResult;
  selectedMaterialId: SurfaceMaterialId;
}

export function NearbyCarWashFinder({
  initialResult,
  selectedMaterialId,
}: NearbyCarWashFinderProps) {
  const [result, setResult] = useState<CarWashSearchResult>(initialResult);
  const [washType, setWashType] = useState<CarWashType | 'all'>(
    initialResult.washTypeFilter,
  );
  const [sortBy, setSortBy] = useState<CarWashSort>(initialResult.sortBy);
  const [coords, setCoords] = useState(initialResult.center);
  const [locationLabel, setLocationLabel] = useState<string>(
    REGION_PRESETS[0]?.label ?? '서울 강남·서초',
  );
  const [isLoading, setIsLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const fetchCarWashes = useCallback(
    async (params: {
      lat: number;
      lng: number;
      nextWashType: CarWashType | 'all';
      nextSortBy: CarWashSort;
      liveOsm?: '0' | '1';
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
          radiusKm: '15',
          liveOsm: params.liveOsm ?? '1',
        });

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
        setResult(parsed.data.data);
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

  const handleUseMyLocation = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGeoError(
        '현재 브라우저에서 위치 정보(GPS)를 지원하지 않습니다. 아래 지역을 선택해 주세요.',
      );
      return;
    }

    setIsLoading(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextLat = Math.round(position.coords.latitude * 10000) / 10000;
        const nextLng = Math.round(position.coords.longitude * 10000) / 10000;
        setCoords({ lat: nextLat, lng: nextLng });
        setLocationLabel(`내 현재 위치 (${nextLat.toFixed(3)}, ${nextLng.toFixed(3)})`);
        void fetchCarWashes({
          lat: nextLat,
          lng: nextLng,
          nextWashType: washType,
          nextSortBy: sortBy,
          liveOsm: '1',
        });
      },
      () => {
        setIsLoading(false);
        setGeoError(
          '위치 권한이 거부되었거나 가져올 수 없습니다. 아래 지역 버튼을 눌러 주변 세차장을 확인해 보세요.',
        );
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 },
    );
  };

  const handleSelectRegion = (presetId: string) => {
    const preset = REGION_PRESETS.find((r) => r.id === presetId);
    if (!preset) {
      return;
    }
    setCoords({ lat: preset.lat, lng: preset.lng });
    setLocationLabel(preset.label);
    void fetchCarWashes({
      lat: preset.lat,
      lng: preset.lng,
      nextWashType: washType,
      nextSortBy: sortBy,
      liveOsm: '0',
    });
  };

  const handleWashTypeChange = (nextType: CarWashType | 'all') => {
    setWashType(nextType);
    void fetchCarWashes({
      lat: coords.lat,
      lng: coords.lng,
      nextWashType: nextType,
      nextSortBy: sortBy,
      liveOsm: '0',
    });
  };

  const handleSortChange = (nextSort: CarWashSort) => {
    setSortBy(nextSort);
    void fetchCarWashes({
      lat: coords.lat,
      lng: coords.lng,
      nextWashType: washType,
      nextSortBy: nextSort,
      liveOsm: '0',
    });
  };

  const isMatteSelected = selectedMaterialId === 'matte-paint';
  const isPpfSelected = selectedMaterialId === 'ppf';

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
            eyebrow="LOCATION-BASED CAR WASH FINDER"
            title="내 주변 세차장 찾기 (손세차 · 자동세차 · 셀프)"
            description={`기준 위치: ${locationLabel} · 평점과 거리, 무광/PPF 안전 여부를 한눈에 비교하세요.`}
          />

          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={isLoading}
            data-testid="gps-locate-btn"
            className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-sky-800 disabled:opacity-60"
          >
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
            {isLoading ? '주변 검색 중...' : '내 현재 위치로 찾기'}
          </button>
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

        {geoError ? (
          <div
            role="status"
            className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-900"
          >
            {geoError}
          </div>
        ) : null}

        {/* Region presets */}
        <div className="mt-4">
          <p className="text-[11px] font-bold text-slate-500">빠른 지역 선택</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {REGION_PRESETS.map((preset) => {
              const isSelected = locationLabel === preset.label;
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

          <div className="flex items-center gap-1.5">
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
                aria-pressed={sortBy === opt.key}
                onClick={() => handleSortChange(opt.key)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                  sortBy === opt.key
                    ? 'border-sky-600 bg-sky-50 text-sky-900'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Results Grid */}
        <div
          data-testid="car-wash-results-grid"
          className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {result.places.map((place: CarWashPlace) => (
            <article
              key={place.id}
              data-testid={`car-wash-card-${place.id}`}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/60 p-4 transition hover:border-sky-300 hover:bg-white"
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
                  <span className="text-xs font-extrabold text-sky-800">
                    {place.distanceKm.toFixed(1)} km
                  </span>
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
                    <span className="text-xs font-semibold text-slate-500">
                      실시간 지도 등록 (평점 지도 확인)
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
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-900 transition hover:bg-emerald-100"
                >
                  네이버지도
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
                <a
                  href={place.kakaoMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-950 transition hover:bg-amber-100"
                >
                  카카오맵
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </Card>
    </section>
  );
}
