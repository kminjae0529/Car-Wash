import { useState } from 'react';
import { TUNING_CATEGORIES, type TuningBaseId } from '@/data/tuning-options';
import { VEHICLE_MODELS } from '@/data/vehicles';
import { TunedCarSchema, type TunedCar, type VehicleModel } from '@/types/wash';

const MODELS_3D = '3D 차체';
const OWN_CARS = '직접 등록한 차';
const BODIES =
  TUNING_CATEGORIES.flatMap(({ groups }) => groups).find(({ field }) => field === 'baseId')
    ?.options ?? [];
const SELECT_CLASS =
  'min-h-10 w-full min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-2 text-xs font-bold text-white';

/** The catalog, with the user's own cars first */
function listVehicles(customVehicles: readonly VehicleModel[]) {
  const customIds = new Set(customVehicles.map(({ id }) => id));
  return {
    vehicles: [...customVehicles, ...VEHICLE_MODELS.filter(({ id }) => !customIds.has(id))],
    getMaker: ({ id, brand }: VehicleModel) => (customIds.has(id) ? OWN_CARS : brand),
  };
}

export interface TuningCarSelectProps {
  car: TunedCar;
  customVehicles: readonly VehicleModel[];
  onPickVehicle: (vehicleId: string) => void;
  onPickBody: (baseId: TuningBaseId) => void;
}

/** Always visible above the car: every vehicle of the "my car" list and the 3D bodies */
export function TuningCarSelect({
  car,
  customVehicles,
  onPickVehicle,
  onPickBody,
}: TuningCarSelectProps) {
  const { vehicles, getMaker } = listVehicles(customVehicles);
  const selected = vehicles.find(({ id }) => id === car.vehicleId);
  const selectedMaker = selected ? getMaker(selected) : MODELS_3D;
  const [openMaker, setOpenMaker] = useState<string | null>(null);
  const maker = openMaker ?? selectedMaker;
  const makers = [MODELS_3D, ...new Set(vehicles.map(getMaker))];
  const models =
    maker === MODELS_3D
      ? BODIES.map(({ value, labelKo }) => ({ id: value ?? '', label: labelKo }))
      : vehicles
          .filter((vehicle) => getMaker(vehicle) === maker)
          .map(({ id, modelNameKo, generationOrCode }) => ({
            id,
            label: generationOrCode ? `${modelNameKo} (${generationOrCode})` : modelNameKo,
          }));

  const pick = (id: string) => {
    setOpenMaker(null);
    if (maker !== MODELS_3D) {
      onPickVehicle(id);
      return;
    }
    const body = TunedCarSchema.shape.baseId.safeParse(id);
    if (body.success) onPickBody(body.data);
  };

  return (
    <div role="group" aria-label="차량 선택" className="grid shrink-0 grid-cols-2 gap-1.5 px-3 pt-1.5 pb-2">
      <select
        aria-label="제조사"
        data-testid="tuning-maker-select"
        value={maker}
        onChange={(event) => setOpenMaker(event.target.value)}
        className={SELECT_CLASS}
      >
        {makers.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
      <select
        aria-label="차종"
        data-testid="tuning-vehicle-select"
        value={maker === selectedMaker ? (selected?.id ?? car.baseId) : ''}
        onChange={(event) => pick(event.target.value)}
        className={SELECT_CLASS}
      >
        <option value="" disabled>
          차종 선택
        </option>
        {models.map(({ id, label }) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}

export interface TuningCarShortcutsProps {
  /** null: one of the 3D bodies */
  vehicleId: string | null;
  /** Vehicle chosen on the home screen */
  currentVehicleId?: string;
  customVehicles: readonly VehicleModel[];
  onPick: (vehicleId: string | null) => void;
}

export function TuningCarShortcuts({
  vehicleId,
  currentVehicleId,
  customVehicles,
  onPick,
}: TuningCarShortcutsProps) {
  const current = listVehicles(customVehicles).vehicles.find(({ id }) => id === currentVehicleId);
  const shortcuts = [
    { id: null, label: MODELS_3D, testId: 'tuning-use-3d' },
    ...(current
      ? [{ id: current.id, label: `내 차 (${current.modelNameKo})`, testId: 'tuning-use-my-car' }]
      : []),
  ];
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-0.5" role="group" aria-label="차량 종류">
      {shortcuts.map(({ id, label, testId }) => (
        <button
          key={testId}
          type="button"
          aria-pressed={vehicleId === id}
          data-testid={testId}
          onClick={() => {
            if (vehicleId !== id) onPick(id);
          }}
          className={`min-h-10 shrink-0 rounded-lg border px-3 text-xs font-bold ${
            vehicleId === id
              ? 'border-white bg-white text-slate-950'
              : 'border-slate-700 text-slate-200 hover:bg-slate-800'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
