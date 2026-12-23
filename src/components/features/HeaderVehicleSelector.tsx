'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { CarFront, ChevronDown, ChevronUp, X } from 'lucide-react';
import { VehicleMaterialSelector } from '@/components/features/VehicleMaterialSelector';
import type { VehicleYearVariant } from '@/data/vehicle-years';
import {
  getClientGarageSnapshot,
  getServerGarageSnapshot,
  subscribeGarageStore,
} from '@/lib/car-garage-storage';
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
  onRegisterUnlisted?: () => void;
  isUpdating?: boolean;
}

/**
 * Main Header Vehicle Selector:
 * Renders the picker via a document.body portal so sticky header backdrop-filter
 * never clips or traps the sheet on mobile (375px) viewports.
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
  onRegisterUnlisted,
  isUpdating = false,
}: HeaderVehicleSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const garageState = useSyncExternalStore(
    subscribeGarageStore,
    () => getClientGarageSnapshot(selectedVehicle.id),
    getServerGarageSnapshot,
  );
  const customName = garageState.customName?.trim() || '';

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="relative flex items-center">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label="내 차량 변경 열기"
        data-testid="header-vehicle-trigger"
        className="switch-car"
      >
        <span className="inline-flex items-center justify-center">
          <CarFront className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="sr-only">
            내 차량
          </span>
          <span className="block max-w-[135px] truncate text-sm font-semibold text-slate-950 sm:max-w-[200px]">
            {customName
              ? `${customName} (${selectedVehicle.modelNameKo})`
              : `${selectedVehicle.brand} ${selectedVehicle.modelNameKo}`}
          </span>
        </span>
        {isOpen ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        )}
      </button>

      {isOpen && typeof document !== 'undefined'
        ? createPortal(
            <div
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-2 backdrop-blur-xs sm:items-start sm:justify-end sm:p-4 sm:pt-20"
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label="상단 차량 선택 패널"
                data-testid="header-vehicle-popover"
                onClick={(e) => e.stopPropagation()}
                className="max-h-[86dvh] w-full overflow-y-auto rounded-3xl border border-slate-200 bg-white p-3 shadow-2xl sm:w-[680px] lg:w-[760px]"
              >
                <div className="sticky top-0 z-10 mb-2 flex items-center justify-between gap-2 rounded-2xl bg-white/95 px-2 py-1.5 backdrop-blur-xs">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-950">
                      메인 차량 변경 (현재: {selectedVehicle.brand}{' '}
                      {selectedVehicle.modelNameKo})
                    </p>
                    <p className="text-xs text-slate-500">
                      제조사·차종·연식을 선택하면 즉시 반영됩니다.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    aria-label="차량 선택 닫기"
                    className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <span className="inline-flex items-center gap-1">
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      닫기
                    </span>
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
                  onRegisterUnlisted={
                    onRegisterUnlisted
                      ? () => {
                          setIsOpen(false);
                          onRegisterUnlisted();
                        }
                      : undefined
                  }
                  isUpdating={isUpdating}
                  mode="vehicle-only"
                />
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
