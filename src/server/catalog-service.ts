import type { ZodError } from 'zod';
import {
  SURFACE_MATERIALS,
  SURFACE_MATERIAL_BY_ID,
  VEHICLE_MODELS,
  VEHICLE_MODEL_BY_ID,
  WASH_PRODUCTS,
} from '@/data';
import {
  SurfaceMaterialIdSchema,
  type CatalogResponse,
  type SurfaceMaterial,
  type VehicleModel,
  type WashProduct,
} from '@/types/wash';

export class ServiceNotFoundError extends Error {
  readonly statusCode = 404;
  readonly code: string;
  readonly details?: unknown;

  constructor(code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ServiceNotFoundError';
    this.code = code;
    this.details = details;
  }
}

export class ServiceValidationError extends Error {
  readonly statusCode = 400;
  readonly code = 'VALIDATION_ERROR';
  readonly zodError: ZodError;

  constructor(zodError: ZodError, message = '요청 파라미터가 올바르지 않습니다.') {
    super(message);
    this.name = 'ServiceValidationError';
    this.zodError = zodError;
  }
}

export function cloneDomainValue<T>(value: T): T {
  return structuredClone(value);
}

export function getCatalog(): CatalogResponse {
  return {
    vehicles: cloneDomainValue(VEHICLE_MODELS),
    materials: cloneDomainValue(SURFACE_MATERIALS),
  };
}

export function getVehicleById(id: string): VehicleModel | undefined {
  const trimmed = id.trim();
  if (trimmed.length === 0) {
    return undefined;
  }
  const vehicle = VEHICLE_MODEL_BY_ID.get(trimmed);
  return vehicle ? cloneDomainValue(vehicle) : undefined;
}

export function getMaterialById(id: string): SurfaceMaterial | undefined {
  const trimmed = id.trim();
  if (trimmed.length === 0) {
    return undefined;
  }
  const parsed = SurfaceMaterialIdSchema.safeParse(trimmed);
  if (!parsed.success) {
    return undefined;
  }
  const material = SURFACE_MATERIAL_BY_ID.get(parsed.data);
  return material ? cloneDomainValue(material) : undefined;
}

export function getAllProducts(): WashProduct[] {
  return cloneDomainValue(WASH_PRODUCTS);
}
