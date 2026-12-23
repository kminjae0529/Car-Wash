import { useState } from 'react';
import { VEHICLE_MODELS } from '@/data/vehicles';
import type { VehicleModel } from '@/types/wash';

export interface TuningCarPickerProps {
  /** null: one of the 3D bodies */
  vehicleId: string | null;
  currentVehicleId?: string;
  customVehicles: readonly VehicleModel[];
  onPick: (vehicleId: string | null) => void;
}

const OWN_CARS = '직접 등록한 차';
const SELECT_CLASS =
  'min-h-10 w-full min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-2 text-xs font-bold text-white disabled:opacity-50';

/** Every vehicle of the "my car" list, or a 3D body */
export function TuningCarPicker({
  vehicleId,
  currentVehicleId,
  customVehicles,
  onPick,
}: TuningCarPickerProps) {
  const customIds = new Set(customVehicles.map(({ id }) => id));
  const vehicles = [
    ...customVehicles,
    ...VEHICLE_MODELS.filter(({ id }) => !customIds.has(id)),
  ];
  const getMaker = ({ id, brand }: VehicleModel) => (customIds.has(id) ? OWN_CARS : brand);
  const makers = [...new Set(vehicles.map(getMaker))];
  const selected = vehicles.find(({ id }) => id === vehicleId);
  const [openMaker, setOpenMaker] = useState<string | null>(null);
  const maker = openMaker ?? (selected ? getMaker(selected) : '');
  const current = vehicles.find(({ id }) => id === currentVehicleId);

  const pick = (id: string | null) => {
    setOpenMaker(null);
    if (id !== vehicleId) onPick(id);
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-1.5 overflow-x-auto pb-0.5" role="group" aria-label="차량 종류">
        <button
          type="button"
          aria-pressed={vehicleId === null}
          data-testid="tuning-use-3d"
          onClick={() => pick(null)}
          className={`min-h-10 shrink-0 rounded-lg border px-3 text-xs font-bold ${
            vehicleId === null
              ? 'border-white bg-white text-slate-950'
              : 'border-slate-700 text-slate-200 hover:bg-slate-800'
          }`}
        >
          3D 차체
        </button>
        {current ? (
          <button
            type="button"
            aria-pressed={vehicleId === current.id}
            data-testid="tuning-use-my-car"
            onClick={() => pick(current.id)}
            className={`min-h-10 shrink-0 rounded-lg border px-3 text-xs font-bold ${
              vehicleId === current.id
                ? 'border-white bg-white text-slate-950'
                : 'border-slate-700 text-slate-200 hover:bg-slate-800'
            }`}
          >
            내 차 ({current.modelNameKo})
          </button>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <select
          aria-label="제조사"
          data-testid="tuning-maker-select"
          value={maker}
          onChange={(event) => setOpenMaker(event.target.value)}
          className={SELECT_CLASS}
        >
          <option value="" disabled>
            제조사 선택
          </option>
          {makers.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <select
          aria-label="차종"
          data-testid="tuning-vehicle-select"
          value={selected && getMaker(selected) === maker ? selected.id : ''}
          disabled={!maker}
          onChange={(event) => pick(event.target.value)}
          className={SELECT_CLASS}
        >
          <option value="" disabled>
            차종 선택
          </option>
          {vehicles
            .filter((vehicle) => getMaker(vehicle) === maker)
            .map(({ id, modelNameKo, generationOrCode }) => (
              <option key={id} value={id}>
                {modelNameKo}
                {generationOrCode ? ` (${generationOrCode})` : ''}
              </option>
            ))}
        </select>
      </div>
    </div>
  );
}
