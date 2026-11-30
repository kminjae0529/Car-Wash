import { SURFACE_MATERIALS } from './materials';
import { WASH_PRODUCTS } from './products';
import { VEHICLE_POPULARITY_RANKINGS } from './rankings';
import { VEHICLE_MODELS } from './vehicles';
import type {
  SurfaceMaterial,
  SurfaceMaterialId,
  VehicleModel,
  VehiclePopularityEntry,
  WashProduct,
} from '@/types/wash';

export {
  SURFACE_MATERIALS,
  VEHICLE_MODELS,
  WASH_PRODUCTS,
  VEHICLE_POPULARITY_RANKINGS,
};

export const SURFACE_MATERIAL_BY_ID: ReadonlyMap<SurfaceMaterialId, SurfaceMaterial> =
  new Map(SURFACE_MATERIALS.map((item) => [item.id, item]));

export const VEHICLE_MODEL_BY_ID: ReadonlyMap<string, VehicleModel> = new Map(
  VEHICLE_MODELS.map((item) => [item.id, item])
);

export const WASH_PRODUCT_BY_ID: ReadonlyMap<string, WashProduct> = new Map(
  WASH_PRODUCTS.map((item) => [item.id, item])
);

export const RANKINGS_BY_VEHICLE_ID: ReadonlyMap<
  string,
  readonly VehiclePopularityEntry[]
> = (() => {
  const grouped = new Map<string, VehiclePopularityEntry[]>();
  for (const entry of VEHICLE_POPULARITY_RANKINGS) {
    const existing = grouped.get(entry.vehicleId);
    if (existing) {
      existing.push(entry);
    } else {
      grouped.set(entry.vehicleId, [entry]);
    }
  }
  return grouped;
})();
