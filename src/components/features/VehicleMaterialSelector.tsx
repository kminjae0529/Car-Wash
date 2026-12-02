'use client';

import { useId, useRef } from 'react';
import { Calendar, CarFront, Check, ExternalLink, ShieldCheck } from 'lucide-react';
import { ResearchSourceList } from '@/components/features/ResearchSourceList';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { VEHICLE_SEGMENT_LABELS } from '@/components/ui/labels';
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

export interface VehicleMaterialSelectorProps {
  vehicles: readonly VehicleModel[];
  materials: readonly SurfaceMaterial[];
  selectedVehicle: VehicleModel;
  selectedMaterialId: SurfaceMaterialId;
  selectedYearId?: string;
  onVehicleChange: (vehicleId: string) => void;
  onYearChange?: (variant: VehicleYearVariant) => void;
  onMaterialChange: (materialId: SurfaceMaterialId) => void;
  isUpdating?: boolean;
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
  isUpdating = false,
}: VehicleMaterialSelectorProps) {
  const vehicleSelectId = useId();
  const vehicleHintId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Encar-style brand ordering: Korean domestic 6 brands first, then import 6 brands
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
  const brandList = Array.from(new Set(vehicles.map((v) => v.brand))).sort(
    (a, b) => {
      const ia = BRAND_ORDER.indexOf(a);
      const ib = BRAND_ORDER.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    },
  );
  const selectedBrand = selectedVehicle.brand;
  const brandVehicles = vehicles.filter((v) => v.brand === selectedBrand);
  const yearVariants = getVehicleYearVariants(
    selectedVehicle.id,
    selectedVehicle.brand,
    selectedVehicle.modelNameKo,
    selectedVehicle.generationOrCode,
  );
  const activeYearVariant =
    yearVariants.find((y) => y.id === selectedYearId) ?? yearVariants[0]!;

  const handleBrandSelect = (brand: string) => {
    if (brand === selectedBrand) {
      return;
    }
    const firstOfBrand = vehicles.find((v) => v.brand === brand);
    if (firstOfBrand) {
      onVehicleChange(firstOfBrand.id);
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

  return (
    <Card className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-3 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CarFront className="h-4 w-4 text-sky-800" aria-hidden="true" />
              <label
                htmlFor={vehicleSelectId}
                className="text-sm font-bold text-slate-950"
              >
                1. 제조사 · 2. 차종 · 3. 연식 선택
              </label>
            </div>
            <Badge variant="neutral">
              {selectedVehicle.brand} {selectedVehicle.modelNameKo} (
              {selectedVehicle.modelNameEn})
            </Badge>
          </div>
          <p id={vehicleHintId} className="text-xs text-slate-600">
            제조사를 먼저 고른 뒤 차종을 선택하면 360° 차량 뷰, 내·외장 재질
            프로필, 오너 인기 순위가 자동으로 반영됩니다.
          </p>

          {/* Step 1: Manufacturer / Brand selector */}
          <div
            role="group"
            aria-label="제조사 선택"
            data-testid="brand-selector-group"
            className="flex flex-wrap gap-1.5"
          >
            {brandList.map((brand) => {
              const isActiveBrand = brand === selectedBrand;
              const count = vehicles.filter((v) => v.brand === brand).length;
              return (
                <button
                  key={brand}
                  type="button"
                  data-testid={`brand-btn-${brand}`}
                  aria-pressed={isActiveBrand}
                  onClick={() => handleBrandSelect(brand)}
                  className={cn(
                    'rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors',
                    isActiveBrand
                      ? 'border-slate-950 bg-slate-950 text-white shadow-2xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50',
                  )}
                >
                  {brand}{' '}
                  <span
                    className={cn(
                      'ml-0.5 text-[10px]',
                      isActiveBrand ? 'text-sky-300' : 'text-slate-400',
                    )}
                  >
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Step 2: Models within selected brand */}
          <div
            role="group"
            aria-label={`${selectedBrand} 차종 선택`}
            data-testid="brand-models-group"
            className="flex flex-wrap gap-1.5"
          >
            {brandVehicles.map((vehicle) => {
              const isSelectedModel = vehicle.id === selectedVehicle.id;
              return (
                <button
                  key={vehicle.id}
                  type="button"
                  data-testid={`model-btn-${vehicle.id}`}
                  aria-pressed={isSelectedModel}
                  onClick={() => onVehicleChange(vehicle.id)}
                  className={cn(
                    'rounded-xl border-2 px-3 py-1.5 text-xs font-bold transition-colors',
                    isSelectedModel
                      ? 'border-sky-700 bg-sky-50 text-sky-950'
                      : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300 hover:bg-white',
                  )}
                >
                  {vehicle.modelNameKo}
                </button>
              );
            })}
          </div>

          {/* Step 3: Encar-style Model Year / Generation selector */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                3. 연식 / 세대 선택
              </span>
              <a
                href={buildNaverCarSearchUrl(activeYearVariant.naverQuery)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline"
              >
                네이버 자동차 연식 보기
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
            <div
              role="group"
              aria-label="연식 및 세대 선택"
              data-testid="year-selector-group"
              className="mt-2 flex flex-wrap gap-1.5"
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
                      'rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors',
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

          {/* Full grouped select for quick jump & accessibility */}
          <select
            id={vehicleSelectId}
            name="vehicleId"
            value={selectedVehicle.id}
            onChange={(event) => onVehicleChange(event.target.value)}
            aria-describedby={vehicleHintId}
            className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-950 shadow-2xs"
          >
            {brandList.map((brand) => (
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

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <Badge variant="info">
              {VEHICLE_SEGMENT_LABELS[selectedVehicle.segment]}
            </Badge>
            <Badge variant="neutral">
              코드명 {selectedVehicle.generationOrCode}
            </Badge>
            {isUpdating ? (
              <Badge variant="accent">추천 데이터 갱신 중</Badge>
            ) : null}
          </div>
        </div>

        <div className="min-w-0 space-y-2.5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="h-4 w-4 text-sky-800"
                aria-hidden="true"
              />
              <span className="text-sm font-bold text-slate-950">
                관리할 내·외장 재질 선택
              </span>
            </div>
            <span className="text-xs text-slate-600">
              핵심 4종(유광·무광·PPF·가죽) 포함 총 8개 재질
            </span>
          </div>

          <div
            role="tablist"
            aria-label="내·외장 재질 선택"
            className="flex flex-wrap gap-2"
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
                  <span className="mt-0.5 text-[11px] font-medium text-slate-600">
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
      </div>

      <div className="grid gap-4 border-t border-slate-200 pt-5 lg:grid-cols-12">
        <div className="min-w-0 space-y-3 lg:col-span-7">
          <h2 className="text-sm font-bold text-slate-950">
            {selectedVehicle.brand} {selectedVehicle.modelNameKo} 재질 특성 및
            관리 포인트
          </h2>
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

          <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3">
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

        <div className="min-w-0 lg:col-span-5">
          <ResearchSourceList
            sources={selectedVehicle.sources}
            heading="차량 데이터 리서치 출처"
            compact
          />
        </div>
      </div>
    </Card>
  );
}
