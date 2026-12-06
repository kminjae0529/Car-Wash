import type { TurntableFrame, VehicleTurntableData } from '@/data/vehicle-photos';
import type { CarAngleId } from '@/types/wash';

const IMAGIN_CDN_URL = 'https://cdn.imagin.studio/getimage';

export interface ImaginVehicleQuery {
  make: string;
  modelFamily: string;
  modelYear?: string;
}

const BRAND_SLUG_BY_PREFIX: Readonly<Record<string, string>> = {
  hyundai: 'hyundai',
  kia: 'kia',
  genesis: 'genesis',
  kgm: 'ssangyong',
  renault: 'renault',
  chevrolet: 'chevrolet',
  benz: 'mercedes-benz',
  bmw: 'bmw',
  audi: 'audi',
  tesla: 'tesla',
  volvo: 'volvo',
  porsche: 'porsche',
};

const MODEL_FAMILY_OVERRIDES: Readonly<Record<string, string>> = {
  'benz-a-class': 'a-class',
  'benz-c-class': 'c-class',
  'benz-e-class': 'e-class',
  'benz-s-class': 's-class',
  'benz-g-class': 'g-class',
  'bmw-3-series': '3-series',
  'bmw-4-series': '4-series',
  'bmw-5-series': '5-series',
  'bmw-7-series': '7-series',
  'hyundai-avante-cn7': 'elantra',
  'hyundai-grandeur-gn7': 'azera',
  'hyundai-santafe-mx5': 'santa-fe',
  'kia-sorento-mq4': 'sorento',
  'kia-carnival-ka4': 'carnival',
  'kia-morning': 'picanto',
  'tesla-model-3': 'model-3',
  'tesla-model-y': 'model-y',
  'tesla-model-s': 'model-s',
  'tesla-model-x': 'model-x',
  'porsche-718': '718-boxster',
};

/**
 * Resolves our internal vehicleId into IMAGIN.studio make & modelFamily parameters.
 */
export function resolveImaginVehicleQuery(
  vehicleId: string,
): ImaginVehicleQuery | null {
  const parts = vehicleId.split('-');
  const prefix = parts[0] ?? '';
  const make = BRAND_SLUG_BY_PREFIX[prefix];
  if (!make) {
    return null;
  }
  const modelFamily =
    MODEL_FAMILY_OVERRIDES[vehicleId] ?? parts.slice(1).join('-');
  if (!modelFamily) {
    return null;
  }
  return {
    make,
    modelFamily,
    modelYear: '2025',
  };
}

/**
 * Builds an official IMAGIN.studio CDN image URL with make, model, paint, and 360° angle.
 */
export function buildImaginStudioUrl(params: {
  customerKey: string;
  make: string;
  modelFamily: string;
  modelYear?: string;
  paintDescription?: string;
  angle: string;
}): string {
  const query = new URLSearchParams({
    customer: params.customerKey,
    make: params.make,
    modelFamily: params.modelFamily,
    angle: params.angle,
    zoomType: 'fullscreen',
    fileType: 'png',
    billingTag: 'carwash-guide',
  });
  if (params.modelYear) {
    query.set('modelYear', params.modelYear);
  }
  if (params.paintDescription) {
    query.set('paintDescription', params.paintDescription);
  }
  return `${IMAGIN_CDN_URL}?${query.toString()}`;
}

function getAngleGroup(deg: number): CarAngleId {
  const norm = ((deg % 360) + 360) % 360;
  if (norm < 45 || norm >= 315) return 'front';
  if (norm < 135) return 'right';
  if (norm < 225) return 'rear';
  return 'left';
}

function getKoreanLabel(deg: number): string {
  const norm = ((deg % 360) + 360) % 360;
  if (norm === 0) return '전면 (0°)';
  if (norm === 90) return '우측면 (90°)';
  if (norm === 180) return '후면 (180°)';
  if (norm === 270) return '좌측면 (270°)';
  if (norm < 90) return `전측면 우 (${norm}°)`;
  if (norm < 180) return `후측면 우 (${norm}°)`;
  if (norm < 270) return `후측면 좌 (${norm}°)`;
  return `전측면 좌 (${norm}°)`;
}

// IMAGIN.studio 360° exterior spin angles (200..217 = 18 evenly spaced 20° steps)
const IMAGIN_SPIN_ANGLES = Array.from({ length: 18 }, (_, i) =>
  String(200 + i),
);

/**
 * Generates an 18-frame IMAGIN.studio 360° turntable dataset for vehicles that do not
 * have local OEM VR360 frames, whenever NEXT_PUBLIC_IMAGIN_CUSTOMER_KEY is configured.
 */
export function buildImaginTurntableData(
  vehicleId: string,
  paintDescription: string,
  customerKey: string,
): VehicleTurntableData | null {
  const q = resolveImaginVehicleQuery(vehicleId);
  if (!q || !customerKey.trim()) {
    return null;
  }

  const frames: TurntableFrame[] = IMAGIN_SPIN_ANGLES.map((angleCode, idx) => {
    const deg = (idx * 20) % 360;
    return {
      index: idx,
      degree: deg,
      labelKo: getKoreanLabel(deg),
      angleGroup: getAngleGroup(deg),
      src: buildImaginStudioUrl({
        customerKey: customerKey.trim(),
        make: q.make,
        modelFamily: q.modelFamily,
        modelYear: q.modelYear,
        paintDescription,
        angle: angleCode,
      }),
      isCutout: true,
    };
  });

  return {
    mode: 'vr360',
    frames,
    defaultFrameIndex: 2,
    calibration: {
      zeroDegreeFrameIndex: 0,
      spinDirection: 1,
      defaultFrameIndex: 2,
    },
  };
}

/**
 * @deprecated Paid IMAGIN.studio CDN is intentionally disabled to keep the app
 * 100% free and powered by local transparent PNGs + client-side Canvas recoloring.
 */
export function getClientImaginCustomerKey(): string | undefined {
  return undefined;
}
