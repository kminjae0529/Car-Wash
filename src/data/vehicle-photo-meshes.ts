import { PhotoMeshCameraSchema, type PhotoMeshCamera } from '@/types/wash';
import manifest from './vehicle-photo-meshes.json';

/** `scripts/build-photo-meshes.py`가 생성한 차종별 메시의 카메라 값 */
const PHOTO_MESH_CAMERAS: Readonly<Record<string, unknown>> = manifest;

export const PHOTO_MESH_VEHICLE_IDS: readonly string[] =
  Object.keys(PHOTO_MESH_CAMERAS);

export function getPhotoMeshCamera(vehicleId: string): PhotoMeshCamera | null {
  const parsed = PhotoMeshCameraSchema.safeParse(PHOTO_MESH_CAMERAS[vehicleId]);
  return parsed.success ? parsed.data : null;
}

export function getPhotoMeshUrl(vehicleId: string): string {
  return `/models/photo3d/${vehicleId}.glb`;
}
