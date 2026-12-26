import { getClientGarageSnapshot, updateClientGarageState } from '@/lib/car-garage-storage';
import { createPartDirtResult, resizeImageFileToDataUrl } from '@/lib/dirt-analyzer';
import { combinePhotoDirt } from '@/lib/photo-dirt';
import { scanCarDirt } from '@/lib/photo-dirt-scanner';
import type { CarAngleId } from '@/types/wash';

/** Shows the user's photo right away. The dirt in it follows with `scanAnglePhoto` */
export async function saveAnglePhoto(
  vehicleId: string,
  angle: CarAngleId,
  file: File,
): Promise<void> {
  const photo = await resizeImageFileToDataUrl(file, 720, 0.78);
  updateClientGarageState(vehicleId, (prev) => {
    const photoScans = { ...prev.photoScans };
    delete photoScans[angle];
    return { ...prev, viewMode: 'photos', photos: { ...prev.photos, [angle]: photo }, photoScans };
  });
}

/** Sets the dirt of the car from the registered photos and returns the new score */
export async function scanAnglePhoto(
  vehicleId: string,
  angle: CarAngleId,
  file: File,
): Promise<number> {
  const { partDirt, mask } = await scanCarDirt(file);
  updateClientGarageState(vehicleId, (prev) => {
    const photoScans = { ...prev.photoScans, [angle]: { partDirt, mask } };
    // Photos from before the last wash no longer say how dirty the car is
    const isWashed = prev.dirt.overallDirtScore === 0;
    const current = isWashed ? [partDirt] : Object.values(photoScans).map((scan) => scan.partDirt);
    return { ...prev, photoScans, dirt: createPartDirtResult(combinePhotoDirt(current) ?? partDirt) };
  });
  return getClientGarageSnapshot(vehicleId).dirt.overallDirtScore;
}

export async function describeAnglePhotoScan(scan: Promise<number>): Promise<string> {
  try {
    return `사진 속 차의 오염도는 ${await scan}%입니다. 다르면 오염도 설정에서 직접 고칠 수 있습니다.`;
  } catch (error) {
    return `사진은 등록했지만 오염도는 재지 못했습니다. ${error instanceof Error ? error.message : ''}`.trim();
  }
}
