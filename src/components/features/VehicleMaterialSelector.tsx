'use client';

import { useId, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CarFront,
  Check,
  ChevronRight,
  ExternalLink,
  RotateCw,
  Search,
  Video,
  X,
} from 'lucide-react';
import { ResearchSourceList } from '@/components/features/ResearchSourceList';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { VEHICLE_SEGMENT_LABELS } from '@/components/ui/labels';
import { useInteractive } from '@/components/ui/useInteractive';
import { getActiveTurntable, useCustomVehicles } from '@/lib/user-turntable-registry';
import {
  buildNaverCarSearchUrl,
  getVehicleYearVariants,
  type VehicleYearVariant,
} from '@/data/vehicle-years';
import { cn } from '@/lib/cn';
import type {
  SurfaceMaterial,
  SurfaceMaterialId,
  VehicleModel,
} from '@/types/wash';

const DOMESTIC_BRANDS = new Set([
  '현대자동차',
  '기아',
  '제네시스',
  '쌍용 (KGM)',
  '르노코리아',
  '쉐보레',
]);

const BRAND_ORDER = [
  '현대자동차',
  '기아',
  '제네시스',
  '쌍용 (KGM)',
  '르노코리아',
  '쉐보레',
  '메르세데스-벤츠',
  'BMW',
  '아우디',
  '테슬라',
  '볼보',
  '포르쉐',
];

type OriginFilter = 'all' | 'domestic' | 'import';

export interface VehicleMaterialSelectorProps {
  vehicles: readonly VehicleModel[];
  materials: readonly SurfaceMaterial[];
  selectedVehicle: VehicleModel;
  selectedMaterialId: SurfaceMaterialId;
  selectedYearId?: string;
  onVehicleChange: (vehicleId: string) => void;
  onYearChange?: (variant: VehicleYearVariant) => void;
  onMaterialChange: (materialId: SurfaceMaterialId) => void;
  onRegisterUnlisted?: () => void;
  isUpdating?: boolean;
  mode?: 'full' | 'vehicle-only' | 'materials-only';
}

export function VehicleMaterialSelector({
  vehicles,
  materials,
  selectedVehicle,
  selectedMaterialId,
  selectedYearId,
  onVehicleChange,
  onYearChange,
  onMaterialChange,
  onRegisterUnlisted,
  isUpdating = false,
  mode = 'full',
}: VehicleMaterialSelectorProps) {
  const interactive = useInteractive();
  // Re-renders the 360 badges once the cars made from videos are loaded
  useCustomVehicles();
  const vehicleSelectId = useId();
  const vehicleHintId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [originFilter, setOriginFilter] = useState<OriginFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [vinInput, setVinInput] = useState('');
  const [isDecodingVin, setIsDecodingVin] = useState(false);
  const [vinFeedback, setVinFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleDecodeVin = async (rawVin?: string) => {
    const targetVin = (rawVin ?? vinInput).trim().toUpperCase();
    if (!targetVin) return;
    if (rawVin) setVinInput(targetVin);
    setIsDecodingVin(true);
    setVinFeedback(null);
    try {
      const res = await fetch(
        `/api/vin-decode?vin=${encodeURIComponent(targetVin)}`,
      );
      const json = (await res.json()) as {
        ok?: boolean;
        data?: {
          make: string;
          model: string;
          modelYear: string;
          fuelType: string;
          matchedVehicleId: string | null;
          matchedVehicleLabel: string | null;
        };
        error?: { message?: string };
      };
      if (!res.ok || !json.ok || !json.data) {
        setVinFeedback({
          type: 'error',
          text: json.error?.message ?? '차대번호를 인식할 수 없습니다.',
        });
        return;
      }
      const d = json.data;
      if (d.matchedVehicleId) {
        onVehicleChange(d.matchedVehicleId);
        setVinFeedback({
          type: 'success',
          text: `VIN 인식 완료 (${d.modelYear} ${d.make} ${d.model} · ${d.fuelType}) → "${d.matchedVehicleLabel}" 자동 선택됨!`,
        });
      } else {
        setVinFeedback({
          type: 'success',
          text: `VIN 조회 결과: ${d.modelYear} ${d.make} ${d.model} (${d.fuelType}) — 아래 목록에서 유사 차종을 선택해 주세요.`,
        });
      }
    } catch {
      setVinFeedback({
        type: 'error',
        text: 'NHTSA vPIC 조회 중 네트워크 오류가 발생했습니다.',
      });
    } finally {
      setIsDecodingVin(false);
    }
  };

  const allBrandList = useMemo(
    () =>
      Array.from(new Set(vehicles.map((v) => v.brand))).sort((a, b) => {
        const ia = BRAND_ORDER.indexOf(a);
        const ib = BRAND_ORDER.indexOf(b);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      }),
    [vehicles],
  );

  const visibleBrandList = useMemo(() => {
    if (originFilter === 'domestic') {
      return allBrandList.filter((b) => DOMESTIC_BRANDS.has(b));
    }
    if (originFilter === 'import') {
      return allBrandList.filter((b) => !DOMESTIC_BRANDS.has(b));
    }
    return allBrandList;
  }, [allBrandList, originFilter]);

  const selectedBrand = selectedVehicle.brand;
  const trimmedQuery = searchQuery.trim().toLowerCase();

  const displayedVehicles = useMemo(() => {
    if (trimmedQuery.length > 0) {
      return vehicles.filter(
        (v) =>
          v.brand.toLowerCase().includes(trimmedQuery) ||
          v.modelNameKo.toLowerCase().includes(trimmedQuery) ||
          v.modelNameEn.toLowerCase().includes(trimmedQuery) ||
          v.generationOrCode.toLowerCase().includes(trimmedQuery),
      );
    }
    const activeBrand = visibleBrandList.includes(selectedBrand)
      ? selectedBrand
      : (visibleBrandList[0] ?? selectedBrand);
    return vehicles.filter((v) => v.brand === activeBrand);
  }, [trimmedQuery, vehicles, visibleBrandList, selectedBrand]);

  const yearVariants = getVehicleYearVariants(
    selectedVehicle.id,
    selectedVehicle.brand,
    selectedVehicle.modelNameKo,
    selectedVehicle.generationOrCode,
  );
  const activeYearVariant =
    yearVariants.find((y) => y.id === selectedYearId) ?? yearVariants[0]!;

  const handleBrandSelect = (brand: string) => {
    setSearchQuery('');
    if (brand === selectedBrand) {
      return;
    }
    const firstOfBrand = vehicles.find((v) => v.brand === brand);
    if (firstOfBrand) {
      onVehicleChange(firstOfBrand.id);
    }
  };

  const handleOriginChange = (nextOrigin: OriginFilter) => {
    setOriginFilter(nextOrigin);
    setSearchQuery('');
    if (nextOrigin === 'domestic' && !DOMESTIC_BRANDS.has(selectedBrand)) {
      const firstDomestic = vehicles.find((v) => DOMESTIC_BRANDS.has(v.brand));
      if (firstDomestic) onVehicleChange(firstDomestic.id);
    } else if (nextOrigin === 'import' && DOMESTIC_BRANDS.has(selectedBrand)) {
      const firstImport = vehicles.find((v) => !DOMESTIC_BRANDS.has(v.brand));
      if (firstImport) onVehicleChange(firstImport.id);
    }
  };

  const handleMaterialKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    if (materials.length === 0) {
      return;
    }

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (currentIndex + 1) % materials.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (currentIndex - 1 + materials.length) % materials.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = materials.length - 1;
    }

    if (nextIndex === null) {
      return;
    }

    const targetMaterial = materials.at(nextIndex);
    if (!targetMaterial) {
      return;
    }
    event.preventDefault();
    onMaterialChange(targetMaterial.id);
    tabRefs.current.at(nextIndex)?.focus();
  };

  const showVehicleSection = mode === 'full' || mode === 'vehicle-only';
  const showMaterialSection = mode === 'full' || mode === 'materials-only';

  return (
    <Card className={mode === 'materials-only' ? 'materials space-y-4' : 'space-y-6'}>
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Clean Category-based Brand → Model → Year Selector */}
        {showVehicleSection ? (
        <div
          className={cn(
            'min-w-0 space-y-3',
            mode === 'vehicle-only' ? 'lg:col-span-12' : 'lg:col-span-7',
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CarFront className="h-4 w-4 text-sky-800" aria-hidden="true" />
              <label
                htmlFor={vehicleSelectId}
                className="text-sm font-bold text-slate-950"
              >
                제조사 카테고리 · 차종 선택
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="info">
                {selectedVehicle.brand} {selectedVehicle.modelNameKo}
              </Badge>
              <Badge variant="neutral">
                {VEHICLE_SEGMENT_LABELS[selectedVehicle.segment]} ·{' '}
                {selectedVehicle.generationOrCode}
              </Badge>
              {isUpdating ? (
                <Badge variant="accent">갱신 중</Badge>
              ) : null}
            </div>
          </div>

          <p id={vehicleHintId} className="sr-only">
            제조사를 먼저 고른 뒤 차종을 선택하면 360° 차량 뷰, 내·외장 재질
            프로필, 오너 인기 순위가 자동으로 반영됩니다.
          </p>

          {/* Origin Filter Tabs (전체 / 국산차 / 수입차) + Quick Search */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="제조사 구분"
              data-testid="origin-filter-group"
              className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-0.5"
            >
              {(
                [
                  { id: 'all', label: `전체 (${allBrandList.length})` },
                  {
                    id: 'domestic',
                    label: `국산 (${allBrandList.filter((b) => DOMESTIC_BRANDS.has(b)).length})`,
                  },
                  {
                    id: 'import',
                    label: `수입 (${allBrandList.filter((b) => !DOMESTIC_BRANDS.has(b)).length})`,
                  },
                ] as const
              ).map((tab) => {
                const isActive = originFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`origin-filter-${tab.id}`}
                    aria-pressed={isActive}
                    onClick={() => handleOriginChange(tab.id)}
                    className={cn(
                      'rounded-lg px-3 py-1 text-xs font-bold transition',
                      isActive
                        ? 'bg-white text-slate-950 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900',
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative min-w-[180px] flex-1 sm:max-w-[230px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="차종·브랜드 검색 (예: 스팅어)"
                aria-label="차종 또는 브랜드 검색"
                data-testid="vehicle-search-input"
                className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pr-7 pl-8 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="검색어 지우기"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          {/* 2-Column Clean Master-Detail Category Panel */}
          <div className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white sm:grid-cols-12">
            {/* Left Column: Manufacturer Category List */}
            <div
              role="group"
              aria-label="제조사 선택"
              data-testid="brand-selector-group"
              className="max-h-36 divide-y divide-slate-100 overflow-y-auto border-b border-slate-200 bg-slate-50/70 sm:col-span-4 sm:max-h-60 sm:border-r sm:border-b-0"
            >
              {visibleBrandList.map((brand) => {
                const isActiveBrand =
                  trimmedQuery.length === 0 && brand === selectedBrand;
                const count = vehicles.filter((v) => v.brand === brand).length;
                return (
                  <button
                    key={brand}
                    type="button"
                    data-testid={`brand-btn-${brand}`}
                    aria-pressed={isActiveBrand}
                    onClick={() => handleBrandSelect(brand)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs font-bold transition-colors',
                      isActiveBrand
                        ? 'bg-slate-950 text-white'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950',
                    )}
                  >
                    <span className="truncate">{brand}</span>
                    <span className="flex shrink-0 items-center gap-1">
                      <span
                        className={cn(
                          'rounded-full px-1.5 py-0.5 text-[11px] font-bold',
                          isActiveBrand
                            ? 'bg-white/15 text-sky-200'
                            : 'bg-slate-200/80 text-slate-600',
                        )}
                      >
                        {count}
                      </span>
                      <ChevronRight
                        className={cn(
                          'h-3 w-3',
                          isActiveBrand ? 'text-sky-300' : 'text-slate-400',
                        )}
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right Column: Models in Selected Brand (or Search Results) */}
            <div className="flex flex-col sm:col-span-8">
              <div className="flex items-center justify-between border-b border-slate-100 bg-white px-3 py-2">
                <span className="text-xs font-bold text-slate-600">
                  {trimmedQuery.length > 0
                    ? `'${searchQuery.trim()}' 검색 결과 (${displayedVehicles.length}종)`
                    : `${selectedBrand} 차종 (${displayedVehicles.length}종)`}
                </span>
                <span className="text-[11px] font-semibold text-slate-400">
                  360° 배지 = 공식 어라운드 뷰 지원
                </span>
              </div>

              <div
                role="group"
                aria-label={`${selectedBrand} 차종 선택`}
                data-testid="brand-models-group"
                className="grid max-h-52 grid-cols-2 gap-1.5 overflow-y-auto p-2.5"
              >
                {displayedVehicles.length > 0 ? (
                  displayedVehicles.map((vehicle) => {
                    const isSelectedModel = vehicle.id === selectedVehicle.id;
                    const has360 =
                      getActiveTurntable(vehicle.id).mode === 'vr360';
                    return (
                      <button
                        key={vehicle.id}
                        type="button"
                        data-testid={`model-btn-${vehicle.id}`}
                        aria-pressed={isSelectedModel}
                        onClick={() => onVehicleChange(vehicle.id)}
                        className={cn(
                          'flex min-w-0 flex-col items-start justify-between gap-1 rounded-xl border px-2.5 py-2 text-left transition-colors',
                          isSelectedModel
                            ? 'border-sky-600 bg-sky-50/90 text-sky-950 ring-1 ring-sky-500/40'
                            : 'border-slate-200/90 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50',
                        )}
                      >
                        <div className="flex w-full min-w-0 items-center justify-between gap-1">
                          <span className="truncate text-xs font-bold">
                            {vehicle.modelNameKo}
                          </span>
                          {has360 ? (
                            <span
                              title="360° 어라운드 뷰 지원"
                              className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-sky-100 px-1 py-0.5 text-[9px] font-bold text-sky-800"
                            >
                              <RotateCw className="h-2.5 w-2.5" aria-hidden="true" />
                              360°
                            </span>
                          ) : null}
                        </div>
                        <span className="w-full truncate text-[11px] font-medium text-slate-500">
                          {trimmedQuery.length > 0
                            ? `${vehicle.brand} · ${vehicle.generationOrCode}`
                            : `${VEHICLE_SEGMENT_LABELS[vehicle.segment]} · ${vehicle.generationOrCode}`}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <p className="col-span-2 py-8 text-center text-xs font-semibold text-slate-500">
                    일치하는 차종이 없습니다. 다른 키워드로 검색해 보세요.
                  </p>
                )}
              </div>
            </div>
          </div>

          {onRegisterUnlisted ? (
            <button
              type="button"
              disabled={!interactive}
              data-testid="register-unlisted-vehicle-btn"
              onClick={onRegisterUnlisted}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-50"
            >
              <Video className="h-4 w-4 text-sky-700" aria-hidden="true" />
              목록에 없는 차를 영상으로 등록하기
            </button>
          ) : null}

          {/* Step 3: Compact Year / Generation Bar + Accessible Full Dropdown */}
          <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700">
                  <Calendar className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                  연식/세대
                </span>
                <div
                  role="group"
                  aria-label="연식 및 세대 선택"
                  data-testid="year-selector-group"
                  className="flex flex-wrap gap-1"
                >
                  {yearVariants.map((variant) => {
                    const isSelectedYear = variant.id === activeYearVariant.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        data-testid={`year-btn-${variant.id}`}
                        aria-pressed={isSelectedYear}
                        onClick={() => onYearChange?.(variant)}
                        className={cn(
                          'rounded-lg border px-2 py-0.5 text-xs font-bold transition-colors',
                          isSelectedYear
                            ? 'border-sky-700 bg-sky-700 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300',
                        )}
                      >
                        {variant.yearLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
              <a
                href={buildNaverCarSearchUrl(activeYearVariant.naverQuery)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
              >
                네이버 연식 보기
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>

            {/* Compact full grouped select for instant jump & keyboard accessibility */}
            <div className="flex items-center gap-2 border-t border-slate-200/80 pt-2">
              <span className="shrink-0 text-xs font-bold text-slate-500">
                {interactive ? '빠른 이동' : '차종 준비 중'}
              </span>
              <select
                id={vehicleSelectId}
                name="vehicleId"
                disabled={!interactive}
                value={selectedVehicle.id}
                onChange={(event) => onVehicleChange(event.target.value)}
                aria-describedby={vehicleHintId}
                className="min-h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900"
              >
                {allBrandList.map((brand) => (
                  <optgroup key={brand} label={brand}>
                    {vehicles
                      .filter((v) => v.brand === brand)
                      .map((vehicle) => (
                        <option key={vehicle.id} value={vehicle.id}>
                          {vehicle.brand} {vehicle.modelNameKo} (
                          {vehicle.modelNameEn} · {vehicle.generationOrCode})
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {/* NHTSA vPIC Free VIN Auto-Detect Bar */}
            <div className="space-y-1.5 border-t border-slate-200/80 pt-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="shrink-0 text-xs font-bold text-sky-900">
                  VIN(차대번호) 자동 인식
                </span>
                <input
                  type="text"
                  value={vinInput}
                  onChange={(e) => setVinInput(e.target.value.toUpperCase())}
                  placeholder="17자리 VIN 입력 (NHTSA vPIC 무료 API)"
                  aria-label="차대번호(VIN) 입력"
                  data-testid="vin-decode-input"
                  maxLength={17}
                  className="min-w-[160px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-semibold text-slate-900 uppercase placeholder:font-sans placeholder:text-slate-400"
                />
                <button
                  type="button"
                  disabled={isDecodingVin || vinInput.trim().length < 11}
                  onClick={() => void handleDecodeVin()}
                  data-testid="vin-decode-btn"
                  className="rounded-lg bg-sky-700 px-2.5 py-1 text-xs font-bold text-white transition hover:bg-sky-800 disabled:opacity-50"
                >
                  {isDecodingVin ? '조회 중...' : '조회'}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1 text-[11px] text-slate-500">
                <span className="font-semibold">샘플 테스트:</span>
                {(
                  [
                    { label: '아이오닉 5', vin: 'KM8KN4AE5PU123456' },
                    { label: '모델 Y', vin: '7SAYGDEE5PF123456' },
                    { label: '제네시스 G80', vin: 'KMTGB4SC4PU123456' },
                  ] as const
                ).map((sample) => (
                  <button
                    key={sample.vin}
                    type="button"
                    onClick={() => void handleDecodeVin(sample.vin)}
                    className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-bold text-slate-700 hover:bg-sky-50 hover:text-sky-800"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
              {vinFeedback ? (
                <p
                  role="status"
                  data-testid="vin-decode-status"
                  className={cn(
                    'rounded-lg px-2 py-1 text-xs font-semibold',
                    vinFeedback.type === 'success'
                      ? 'bg-emerald-50 text-emerald-900'
                      : 'bg-rose-50 text-rose-800',
                  )}
                >
                  {vinFeedback.text}
                </p>
              ) : null}
            </div>
          </div>
        </div>
        ) : null}

        {/* Right: Surface Material Selector */}
        {showMaterialSection ? (
        <div
          className={cn(
            'min-w-0 space-y-2.5',
            mode === 'materials-only' ? 'lg:col-span-12' : 'lg:col-span-5',
          )}
        >
          <h3 className="font-semibold">관리할 내·외장 재질 선택</h3>
          <div
            role="tablist"
            aria-label="내·외장 재질 선택"
            className="material-options flex flex-wrap gap-2"
          >
            {materials.map((material, index) => {
              const isSelected = material.id === selectedMaterialId;
              const isVehicleNative =
                selectedVehicle.availableMaterials.includes(material.id);
              const isVehicleDefault =
                selectedVehicle.recommendedDefaultMaterial === material.id;

              return (
                <button
                  key={material.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-disabled={!interactive}
                  aria-selected={isSelected}
                  onClick={() => onMaterialChange(material.id)}
                  onKeyDown={(event) => handleMaterialKeyDown(event, index)}
                  className={cn(
                    'relative inline-flex min-h-11 max-w-full flex-col items-start justify-center rounded-xl border-2 px-3 py-2 text-left transition-colors',
                    isSelected
                      ? 'border-sky-700 bg-sky-50 text-sky-950 shadow-2xs'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50',
                  )}
                >
                  <span className="flex items-center gap-1.5 text-sm font-bold">
                    {isSelected ? (
                      <Check
                        className="h-3.5 w-3.5 shrink-0 text-sky-800"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span>{material.nameKo}</span>
                  </span>
                  <span className="mt-0.5 text-xs font-medium text-slate-600">
                    {isVehicleDefault
                      ? '차종 기본 재질'
                      : isVehicleNative
                        ? '적용 가능'
                        : '추가 시공 참고'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        ) : null}
      </div>

      {mode !== 'vehicle-only' ? (
        <div>
          <details className="surface-notes">
            <summary>{selectedVehicle.brand} {selectedVehicle.modelNameKo} 재질 특성 및 관리 포인트</summary>
            <div className="space-y-3 pt-4">
              <dl className="grid gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <dt className="text-xs font-bold text-slate-700">도장면 특성</dt>
                  <dd className="mt-1 break-words text-xs leading-relaxed text-slate-800">
                    {selectedVehicle.surfaceProfile.paintSummary}
                  </dd>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <dt className="text-xs font-bold text-slate-700">외장 트림</dt>
                  <dd className="mt-1 break-words text-xs leading-relaxed text-slate-800">
                    {selectedVehicle.surfaceProfile.trimSummary}
                  </dd>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <dt className="text-xs font-bold text-slate-700">실내 내장재</dt>
                  <dd className="mt-1 break-words text-xs leading-relaxed text-slate-800">
                    {selectedVehicle.surfaceProfile.interiorSummary}
                  </dd>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <dt className="text-xs font-bold text-slate-700">휠·타이어</dt>
                  <dd className="mt-1 break-words text-xs leading-relaxed text-slate-800">
                    {selectedVehicle.surfaceProfile.wheelSummary}
                  </dd>
                </div>
              </dl>

              <div className="rounded-xl border border-transparent bg-sky-50/60 p-3">
                <p className="text-xs font-bold text-sky-950">
                  차량 전용 케어 노트
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-800">
                  {selectedVehicle.vehicleCareNotes.map((note, idx) => (
                    <li key={`${selectedVehicle.id}-note-${idx}`} className="break-words">
                      {note}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </details>
          <ResearchSourceList sources={selectedVehicle.sources} heading="차량 데이터 출처" inline />
        </div>
      ) : null}
    </Card>
  );
}
