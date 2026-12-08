'use client';

import { useEffect, useRef, useState } from 'react';
import { CarFront, ChevronDown, ChevronUp, X } from 'lucide-react';
import { VehicleMaterialSelector } from '@/components/features/VehicleMaterialSelector';
import type { VehicleYearVariant } from '@/data/vehicle-years';
import type {
  SurfaceMaterial,
  SurfaceMaterialId,
  VehicleModel,
} from '@/types/wash';

export interface HeaderVehicleSelectorProps {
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

/**
 * Main Header Vehicle Selector:
 * Lives in the sticky top header bar (replacing the old toolbar car widget slot)
 * so the user can ALWAYS switch vehicles directly from the main header regardless of active tab.
 */
export function HeaderVehicleSelector({
  vehicles,
  materials,
  selectedVehicle,
  selectedMaterialId,
  selectedYearId,
  onVehicleChange,
  onYearChange,
  onMaterialChange,
  isUpdating = false,
}: HeaderVehicleSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative flex items-center">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label="내 차량 변경 열기"
        data-testid="header-vehicle-trigger"
        className="inline-flex items-center gap-2 rounded-2xl border border-sky-200 bg-sky-50/90 px-3 py-1.5 text-left shadow-2xs transition hover:border-sky-400 hover:bg-sky-100/80"
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-sky-700 text-white">
          <CarFront className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block text-[10px] font-bold text-sky-800">
            내 차량 선택 (12사 · {vehicles.length}종)
          </span>
          <span className="block max-w-[150px] truncate text-xs font-extrabold text-slate-950 sm:max-w-[200px]">
            {selectedVehicle.brand} {selectedVehicle.modelNameKo}
          </span>
        </span>
        {isOpen ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-sky-800" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-sky-800" aria-hidden="true" />
        )}
      </button>

      {isOpen ? (
        <div
          role="dialog"
          aria-label="상단 차량 선택 패널"
          data-testid="header-vehicle-popover"
          className="fixed inset-x-3 top-20 z-50 max-h-[82vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-3 shadow-2xl sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-[680px] lg:w-[760px]"
        >
          <div className="mb-2 flex items-center justify-between px-2 pt-1">
            <div>
              <p className="text-xs font-extrabold text-slate-950">
                메인 차량 변경 (현재: {selectedVehicle.brand}{' '}
                {selectedVehicle.modelNameKo})
              </p>
              <p className="text-[11px] text-slate-500">
                어느 메뉴에서든 상단에서 내 차량을 바로 전환할 수 있습니다.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="차량 선택 닫기"
              className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <VehicleMaterialSelector
            vehicles={vehicles}
            materials={materials}
            selectedVehicle={selectedVehicle}
            selectedMaterialId={selectedMaterialId}
            selectedYearId={selectedYearId}
            onVehicleChange={onVehicleChange}
            onYearChange={onYearChange}
            onMaterialChange={onMaterialChange}
            isUpdating={isUpdating}
            mode="vehicle-only"
          />
        </div>
      ) : null}
    </div>
  );
}
