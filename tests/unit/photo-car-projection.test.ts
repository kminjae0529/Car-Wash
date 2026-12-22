import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  getPhotoMeshCamera,
  getPhotoMeshUrl,
  PHOTO_MESH_VEHICLE_IDS,
} from '@/data/vehicle-photo-meshes';
import { getVehicleTurntableData } from '@/data/vehicle-photos';
import {
  createPhotoProjection,
  projectMeshPointToPhoto,
  resolveMeshLength,
  selectPhotoBlend,
} from '@/lib/photo-car-projection';

const CAMERA = {
  distance: 10,
  pitch: 0,
  yawOffset: 0,
  centerX: 0.5,
  centerY: 0.5,
  pixelsPerMeter: 0.1,
  aspect: 2,
  wheels: { frontZ: 1.4, rearZ: -1.4, radius: 0.36 },
};

describe('photo-car-projection', () => {
  it('회전축은 어느 각도에서도 사진 중심에 투영된다', () => {
    for (const degree of [0, 90, 216, 324]) {
      const point = projectMeshPointToPhoto(
        createPhotoProjection({ ...CAMERA, pitch: 0.1 }, degree),
        { x: 0, y: 0, z: 0 },
      );
      expect(point.x).toBeCloseTo(0.5);
      expect(point.y).toBeCloseTo(0.5);
    }
  });

  it('차량 우측(90°) 사진에서 차 앞쪽은 오른쪽, 지붕은 위쪽에 놓인다', () => {
    const projection = createPhotoProjection(CAMERA, 90);
    const nose = projectMeshPointToPhoto(projection, { x: 0, y: 0, z: 2 });
    const roof = projectMeshPointToPhoto(projection, { x: 0, y: 1, z: 0 });
    expect(nose.x).toBeCloseTo(0.7);
    expect(roof.y).toBeCloseTo(0.3);
  });

  it('촬영 각도에서는 한 장만, 중간 각도에서는 두 장을 반씩 섞는다', () => {
    const yaws = [0, 0.3, 0.6].map((yaw, index) => ({ index, yaw }));
    expect(selectPhotoBlend(yaws, 0.3)).toMatchObject({ primary: 1, weight: 0 });
    expect(selectPhotoBlend(yaws, 0.15)?.weight).toBeCloseTo(0.5);
    expect(selectPhotoBlend([], 0)).toBeNull();
  });

  it('경차는 차급 길이 대신 실제 높이에 맞춰 작게 놓인다', () => {
    expect(resolveMeshLength(4.65, 0.376)).toBe(4.65);
    expect(resolveMeshLength(5.05, 0.495)).toBeCloseTo(3.43, 1);
  });

  it('등록된 모든 메시는 파일·카메라 값·360° 사진을 갖춘다', () => {
    expect(PHOTO_MESH_VEHICLE_IDS).toContain('hyundai-santafe-mx5');
    for (const id of PHOTO_MESH_VEHICLE_IDS) {
      expect(getPhotoMeshCamera(id), id).not.toBeNull();
      expect(existsSync(`public${getPhotoMeshUrl(id)}`), id).toBe(true);
      expect(getVehicleTurntableData(id).mode, id).toBe('vr360');
    }
    expect(getPhotoMeshCamera('tesla-model-3')).toBeNull();
  });
});
