import { PhotoPlateSchema, type PhotoPlate } from '@/types/wash';
import manifest from './vehicle-photo-plates.json';

/** 사진 파일 -> 번호판 목록. 번호는 scripts/blur-license-plates.py 가 이 자리를 흐리게 만들었다 */
const PHOTO_PLATES: Readonly<Record<string, readonly unknown[]>> = manifest;
/** The number of another car, mirrored in the fender: painted like the rest of the body */
const MIRRORED_PLATE = 'genesis-bh/studio.png';

/** Plates in a photo of public/cars, given its path or full address. Empty for any other picture */
export function getPhotoPlates(src: string): PhotoPlate[] {
  const file = /\/cars\/([^?]+)/.exec(src)?.[1] ?? '';
  if (file === MIRRORED_PLATE) return [];
  return (PHOTO_PLATES[file] ?? []).flatMap((corners) => {
    const parsed = PhotoPlateSchema.safeParse(corners);
    return parsed.success ? [parsed.data] : [];
  });
}
