export type DriveTimeTier = 'under10' | 'under20' | 'over20';

export interface DriveTimeStyle {
  tier: DriveTimeTier;
  minutes: number;
  label: string;
  shortLabel: string;
  pinBgClass: string;
  pinRingClass: string;
  badgeClass: string;
  dotColorHex: string;
}

/**
 * Estimates urban driving minutes from straight-line distance (km).
 * Uses ~1.3x road detour factor at ~26 km/h urban average + 1 min signal buffer.
 * Examples: 1.0km -> 4분, 3.0km -> 10분 (초록), 5.0km -> 16분 (노랑), 8.0km -> 25분 (빨강)
 */
export function estimateDriveMinutes(distanceKm: number): number {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
    return 1;
  }
  const roadKm = distanceKm * 1.3;
  const minutes = Math.round((roadKm / 26) * 60 + 1);
  return Math.max(1, minutes);
}

export function getDriveTimeStyle(distanceKm: number): DriveTimeStyle {
  const minutes = estimateDriveMinutes(distanceKm);
  if (minutes <= 10) {
    return {
      tier: 'under10',
      minutes,
      label: `차량 약 ${minutes}분 (10분 이내)`,
      shortLabel: `${minutes}분`,
      pinBgClass: 'bg-emerald-500 text-white border-white',
      pinRingClass: 'ring-emerald-400/50',
      badgeClass: 'border-emerald-300 bg-emerald-50 text-emerald-900',
      dotColorHex: '#10b981',
    };
  }
  if (minutes <= 20) {
    return {
      tier: 'under20',
      minutes,
      label: `차량 약 ${minutes}분 (11~20분)`,
      shortLabel: `${minutes}분`,
      pinBgClass: 'bg-amber-500 text-white border-white',
      pinRingClass: 'ring-amber-400/50',
      badgeClass: 'border-amber-300 bg-amber-50 text-amber-900',
      dotColorHex: '#f59e0b',
    };
  }
  return {
    tier: 'over20',
    minutes,
    label: `차량 약 ${minutes}분 (21분 이상)`,
    shortLabel: `${minutes}분`,
    pinBgClass: 'bg-rose-500 text-white border-white',
    pinRingClass: 'ring-rose-400/50',
    badgeClass: 'border-rose-300 bg-rose-50 text-rose-900',
    dotColorHex: '#f43f5e',
  };
}

export const OSM_TILE_SIZE = 256;

export function latLngToWorldPixel(
  lat: number,
  lng: number,
  zoom: number,
): { x: number; y: number } {
  const scale = OSM_TILE_SIZE * 2 ** zoom;
  const x = ((lng + 180) / 360) * scale;
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const clampedSin = Math.max(-0.9999, Math.min(0.9999, sinLat));
  const y =
    (0.5 - Math.log((1 + clampedSin) / (1 - clampedSin)) / (4 * Math.PI)) *
    scale;
  return { x, y };
}
