import type { CarAngleId } from '@/types/wash';

export interface TurntableFrame {
  index: number;
  degree: number;
  labelKo: string;
  angleGroup: CarAngleId;
  src: string;
  isCutout: boolean;
}

export interface VehicleTurntableData {
  mode: 'vr360' | 'studio3d';
  frames: TurntableFrame[];
  defaultFrameIndex: number;
}

function getAngleGroupForDegree(deg: number): CarAngleId {
  const norm = ((deg % 360) + 360) % 360;
  if (norm < 45 || norm >= 315) return 'front';
  if (norm < 135) return 'right';
  if (norm < 225) return 'rear';
  return 'left';
}

function getKoreanAngleLabel(deg: number): string {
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

// All 13 Hyundai models: 20-frame official hyundai.com VR360 transparent PNGs (18°/step)
const HYUNDAI_VR20_IDS = new Set([
  'hyundai-ioniq-5',
  'hyundai-ioniq-6',
  'hyundai-ioniq-9',
  'hyundai-avante-cn7',
  'hyundai-sonata',
  'hyundai-grandeur-gn7',
  'hyundai-kona',
  'hyundai-tucson',
  'hyundai-santafe-mx5',
  'hyundai-palisade',
  'hyundai-casper',
  'hyundai-venue',
  'hyundai-staria',
]);

// 11 Kia models: 18-frame official kia.com 360° VR transparent PNGs (20°/step, 1516x670)
const KIA_VR18_IDS = new Set([
  'kia-morning',
  'kia-ray',
  'kia-k5',
  'kia-k8',
  'kia-seltos',
  'kia-sportage',
  'kia-sorento-mq4',
  'kia-carnival-ka4',
  'kia-ev3',
  'kia-ev6',
  'kia-ev9',
]);

// KGM (6), Mercedes-Benz (1), Naver 360 VR (Stinger, Mohave): 18-frame official 360° VR PNGs
const STANDARD_VR18_IDS = new Set([
  'kgm-torres',
  'kgm-torres-evx',
  'kgm-tivoli',
  'kgm-actyon',
  'kgm-musso',
  'kgm-musso-ev',
  'benz-e-class',
  'kia-stinger',
  'kia-mohave',
]);

// Vehicles with Naver Car official transparent PNGs
const NAVER_STUDIO_MAP: Readonly<Record<string, string>> = {
  'renault-grand-koleos': '/cars/naver/renault-grand-koleos-2025.png',
  'renault-qm6': '/cars/naver/renault-qm6-2025.png',
  'renault-arkana': '/cars/naver/renault-arkana-2025.png',
  'renault-sm6': '/cars/naver/renault-sm6-2024.png',
  'chevrolet-trax': '/cars/naver/chevrolet-trax-2025.png',
  'chevrolet-trailblazer': '/cars/naver/chevrolet-trailblazer-2025.png',
  'genesis-g70': '/cars/naver/genesis-g70-2025.png',
  'genesis-g90': '/cars/naver/genesis-g90-2025.png',
};

// Vehicles with single clean uniform white-studio cutout (where OEM site has no public 360° VR)
const SINGLE_STUDIO_IDS = new Set([
  'kia-niro',
  'kia-k7',
  'kia-k3',
  'hyundai-veloster-n',
  'kgm-korando',
  'kgm-rexton',
  'genesis-g80',
  'genesis-gv70',
  'genesis-gv80',
  'genesis-gv60',
  'tesla-model-y',
  'tesla-model-3',
  'bmw-5-series',
  'bmw-3-series',
  'benz-s-class',
  'benz-c-class',
  'audi-a6',
  'porsche-cayenne',
  'porsche-taycan',
]);

export function angleIdToFrameIndex(
  angle: CarAngleId,
  totalFrames: number,
): number {
  if (totalFrames <= 1) return 0;
  if (totalFrames === 20) {
    // Hyundai VR20: 0=0° front, 2=36° front-quarter, 5=90° right, 10=180° rear, 15=270° left
    switch (angle) {
      case 'front':
        return 2;
      case 'right':
        return 5;
      case 'rear':
        return 10;
      case 'left':
        return 15;
    }
  }
  if (totalFrames === 18) {
    // Kia VR18 sequence starts at driver-side (idx 0): 13=front, 9=right, 4=rear, 0=left
    switch (angle) {
      case 'front':
        return 13;
      case 'right':
        return 9;
      case 'rear':
        return 4;
      case 'left':
        return 0;
    }
  }
  // 4-angle multi-cutout
  switch (angle) {
    case 'front':
      return 0;
    case 'right':
      return 1;
    case 'rear':
      return 2;
    case 'left':
      return 3;
  }
}

export function getVehicleTurntableData(vehicleId: string): VehicleTurntableData {
  if (HYUNDAI_VR20_IDS.has(vehicleId)) {
    const frames: TurntableFrame[] = Array.from({ length: 20 }, (_, idx) => {
      const deg = idx * 18;
      return {
        index: idx,
        degree: deg,
        labelKo: getKoreanAngleLabel(deg),
        angleGroup: getAngleGroupForDegree(deg),
        src: `/cars/${vehicleId}/vr20/${String(idx).padStart(2, '0')}.png`,
        isCutout: true,
      };
    });
    return {
      mode: 'vr360',
      frames,
      defaultFrameIndex: 2,
    };
  }

  if (KIA_VR18_IDS.has(vehicleId)) {
    const frames: TurntableFrame[] = Array.from({ length: 18 }, (_, idx) => {
      // Shift degree label so idx 13 (front) = 0°
      const deg = (((idx - 13) * 20) % 360 + 360) % 360;
      return {
        index: idx,
        degree: deg,
        labelKo: getKoreanAngleLabel(deg),
        angleGroup: getAngleGroupForDegree(deg),
        src: `/cars/${vehicleId}/vr18/${String(idx).padStart(2, '0')}.png`,
        isCutout: true,
      };
    });
    return {
      mode: 'vr360',
      frames,
      defaultFrameIndex: 13,
    };
  }

  if (STANDARD_VR18_IDS.has(vehicleId)) {
    const frames: TurntableFrame[] = Array.from({ length: 18 }, (_, idx) => {
      const deg = (idx * 20) % 360;
      return {
        index: idx,
        degree: deg,
        labelKo: getKoreanAngleLabel(deg),
        angleGroup: getAngleGroupForDegree(deg),
        src: `/cars/${vehicleId}/vr18/${String(idx).padStart(2, '0')}.png`,
        isCutout: true,
      };
    });
    return {
      mode: 'vr360',
      frames,
      defaultFrameIndex: vehicleId === 'benz-e-class' ? 2 : 0,
    };
  }

  const naverSrc = NAVER_STUDIO_MAP[vehicleId];
  if (naverSrc) {
    return {
      mode: 'studio3d',
      frames: [
        {
          index: 0,
          degree: 45,
          labelKo: '네이버 공식 스튜디오 뷰',
          angleGroup: 'front',
          src: naverSrc,
          isCutout: true,
        },
      ],
      defaultFrameIndex: 0,
    };
  }

  if (SINGLE_STUDIO_IDS.has(vehicleId)) {
    const src = `/cars/${vehicleId}/studio_framed.png`;
    return {
      mode: 'studio3d',
      frames: [
        {
          index: 0,
          degree: 45,
          labelKo: '공식 스튜디오 뷰',
          angleGroup: 'front',
          src,
          isCutout: true,
        },
      ],
      defaultFrameIndex: 0,
    };
  }

  return { mode: 'studio3d', frames: [], defaultFrameIndex: 0 };
}
