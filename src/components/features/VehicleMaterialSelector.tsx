'use client';

import { useId, useRef } from 'react';
import { CarFront, Check, ShieldCheck } from 'lucide-react';
import { ResearchSourceList } from '@/components/features/ResearchSourceList';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { VEHICLE_SEGMENT_LABELS } from '@/components/ui/labels';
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
  onVehicleChange: (vehicleId: string) => void;
  onMaterialChange: (materialId: SurfaceMaterialId) => void;
  isUpdating?: boolean;
}

export function VehicleMaterialSelector({
  vehicles,
  materials,
  selectedVehicle,
  selectedMaterialId,
  onVehicleChange,
  onMaterialChange,
  isUpdating = false,
}: VehicleMaterialSelectorProps) {
  const vehicleSelectId = useId();
  const vehicleHintId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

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
        <div className="min-w-0 space-y-2 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CarFront className="h-4 w-4 text-sky-800" aria-hidden="true" />
              <label
                htmlFor={vehicleSelectId}
                className="text-sm font-bold text-slate-950"
              >
                차량 선택
              </label>
            </div>
            <Badge variant="neutral">
              {selectedVehicle.brand} {selectedVehicle.modelNameKo} (
              {selectedVehicle.modelNameEn})
            </Badge>
          </div>
          <p id={vehicleHintId} className="text-xs text-slate-600">
            보유 차량을 선택하면 차종별 내·외장 재질 프로필과 오너 인기 순위가
            자동으로 반영됩니다.
          </p>
          <select
            id={vehicleSelectId}
            name="vehicleId"
            value={selectedVehicle.id}
            onChange={(event) => onVehicleChange(event.target.value)}
            aria-describedby={vehicleHintId}
            className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base font-semibold text-slate-950 shadow-2xs"
          >
            {vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.brand} {vehicle.modelNameKo} ({vehicle.modelNameEn} ·{' '}
                {vehicle.generationOrCode})
              </option>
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
