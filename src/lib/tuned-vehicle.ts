import {
  DEFAULT_TUNED_CAR,
  TUNING_CATEGORIES,
  type TuningCategory,
  type TuningOption,
} from '@/data/tuning-options';
import { getVehicleColorPresets } from '@/data/vehicle-colors';
import { getUserTurntable } from '@/lib/user-turntable-registry';
import type { TunedCar } from '@/types/wash';

/** A photo has no separate roof, spoiler, glass or lamps: only these can change on it */
const PHOTO_FIELDS: ReadonlySet<keyof TunedCar> = new Set([
  'paintHex',
  'finish',
  'wheelDesign',
  'wheelHex',
  'caliperHex',
  'glowHex',
]);
const WHEEL_FIELDS: ReadonlySet<keyof TunedCar> = new Set([
  'wheelDesign',
  'wheelHex',
  'caliperHex',
]);

/** Factory colors of the vehicle first, then the tuning palette */
function getPaintOptions(vehicleId: string, palette: readonly TuningOption[]) {
  const factory = getVehicleColorPresets(vehicleId).map(({ hex, nameKo }) => ({
    value: hex.toLowerCase(),
    labelKo: nameKo,
    hex: hex.toLowerCase(),
  }));
  const seen = new Set<string>();
  return [...factory, ...palette].filter(({ value }) => {
    if (value === null || seen.has(value)) return false;
    seen.add(value);
    return true;
  });
}

/** Parts that can really be changed on this car, with the colors it offers */
export function getTuningCategories(
  vehicleId: string | null,
  hasWheels = true,
): readonly TuningCategory[] {
  if (!vehicleId) return TUNING_CATEGORIES;
  // A car filmed by the user always keeps the paint of the video
  const isPaintFixed = getUserTurntable(vehicleId) !== null;
  return TUNING_CATEGORIES.flatMap((category) => {
    if (category.id === 'base') return [{ ...category, groups: [] }];
    const groups = category.groups
      .filter(
        ({ field }) =>
          PHOTO_FIELDS.has(field) &&
          (hasWheels || !WHEEL_FIELDS.has(field)) &&
          !(isPaintFixed && (field === 'paintHex' || field === 'finish')),
      )
      .map((group) => {
        if (group.field === 'paintHex') {
          return { ...group, options: getPaintOptions(vehicleId, group.options) };
        }
        // Metal flakes cannot be told apart from gloss on a repainted photo
        return group.field === 'finish'
          ? { ...group, options: group.options.filter(({ value }) => value !== 'metallic') }
          : group;
      });
    return groups.length > 0 ? [{ ...category, groups }] : [];
  });
}

/** The car as it is in its photo, before any tuning */
export function createStockCar(car: TunedCar, vehicleId: string | null): TunedCar {
  const kept = { baseId: car.baseId, name: car.name, vehicleId };
  if (!vehicleId) return { ...DEFAULT_TUNED_CAR, ...kept };
  const factory = getVehicleColorPresets(vehicleId)[0];
  return {
    ...DEFAULT_TUNED_CAR,
    ...kept,
    paintHex: factory?.hex.toLowerCase() ?? DEFAULT_TUNED_CAR.paintHex,
    finish: factory?.isMatteDefault ? 'matte' : 'gloss',
  };
}

export function getTunedPaintLabel(car: TunedCar): string {
  const own = car.vehicleId ? getUserTurntable(car.vehicleId)?.color.nameKo : undefined;
  return (
    own ??
    getTuningCategories(car.vehicleId)
      .flatMap(({ groups }) => groups)
      .find(({ field }) => field === 'paintHex')
      ?.options.find(({ value }) => value === car.paintHex)?.labelKo ??
    '커스텀 도색'
  );
}
