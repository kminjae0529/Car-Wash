import { PhotoWheelSchema, type PhotoWheel } from '@/types/wash';
import manifest from './vehicle-photo-wheels.json';

/**
 * 차종별 사진 번호 -> 휠 목록 [x, y, radius, ratio, tilt, facing].
 * 사진에서 바퀴를 찾아 림 가장자리에 타원을 맞춘 뒤 눈으로 확인한 값이다.
 * 휠이 거의 안 보이는 정면 사진은 목록에 없다.
 */
const PHOTO_WHEELS: Readonly<Record<string, Readonly<Record<string, readonly (readonly number[])[]>>>> =
  manifest;

/** Rims visible in this photo. Empty when none is seen clearly enough to replace */
export function getPhotoWheels(vehicleId: string, frameIndex: number): PhotoWheel[] {
  return (PHOTO_WHEELS[vehicleId]?.[String(frameIndex)] ?? []).flatMap(
    ([x, y, radius, ratio, tilt, facing]) => {
      const parsed = PhotoWheelSchema.safeParse({ x, y, radius, ratio, tilt, facing });
      return parsed.success ? [parsed.data] : [];
    },
  );
}

export function hasPhotoWheels(vehicleId: string): boolean {
  return vehicleId in PHOTO_WHEELS;
}
