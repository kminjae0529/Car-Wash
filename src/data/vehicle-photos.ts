import type { CarAngleId } from '@/types/wash';

export interface TurntableFrame {
  index: number;
  degree: number;
  labelKo: string;
  angleGroup: CarAngleId;
  src: string;
  isCutout: boolean;
}

export interface TurntableCalibration {
  zeroDegreeFrameIndex: number;
  spinDirection: 1 | -1;
  defaultFrameIndex: number;
}

export interface VehicleTurntableData {
  mode: 'vr360' | 'studio3d';
  frames: TurntableFrame[];
  defaultFrameIndex: number;
  calibration?: TurntableCalibration;
}

const TARGET_DEGREE_BY_ANGLE: Record<CarAngleId, number> = {
  front: 0,
  right: 90,
  rear: 180,
  left: 270,
};

function normalizeDegree(deg: number): number {
  const rounded = Math.round(((deg % 360) + 360) % 360);
  return rounded === 360 ? 0 : rounded;
}

function angularDistanceDeg(a: number, b: number): number {
  const diff = Math.abs(normalizeDegree(a) - normalizeDegree(b));
  return Math.min(diff, 360 - diff);
}

function computeCalibratedDegree(
  index: number,
  totalFrames: number,
  calibration: Pick<TurntableCalibration, 'zeroDegreeFrameIndex' | 'spinDirection'>,
): number {
  const stepDeg = 360 / Math.max(1, totalFrames);
  const raw =
    (index - calibration.zeroDegreeFrameIndex) *
    calibration.spinDirection *
    stepDeg;
  return normalizeDegree(raw);
}

export function getAngleGroupForDegree(deg: number): CarAngleId {
  const norm = ((deg % 360) + 360) % 360;
  if (norm < 45 || norm >= 315) return 'front';
  if (norm < 135) return 'right';
  if (norm < 225) return 'rear';
  return 'left';
}

export function getKoreanAngleLabel(deg: number): string {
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

// KGM (7), Mercedes-Benz (1), Genesis (6), Naver 360 VR (Stinger, Mohave, K9, EV4, QM6, Ioniq 5 N, Audi A4/A7): 18-frame official 360° VR PNGs
const STANDARD_VR18_IDS = new Set([
  'kgm-torres',
  'kgm-torres-evx',
  'kgm-tivoli',
  'kgm-actyon',
  'kgm-musso',
  'kgm-musso-ev',
  'kgm-rexton',
  'benz-e-class',
  'kia-stinger',
  'kia-mohave',
  'kia-k9',
  'kia-ev4',
  'genesis-g70',
  'genesis-g80',
  'genesis-g90',
  'genesis-gv60',
  'genesis-gv70',
  'genesis-gv80',
  'renault-qm6',
  'hyundai-ioniq-5-n',
  'audi-a4',
  'audi-a7',
]);

// 640px sources enlarged 2x with Real-ESRGAN (scripts/upscale-car-photos.py). The PNG originals stay next to them.
const UPSCALED_VR18_IDS = new Set([
  'genesis-g70',
  'genesis-g80',
  'genesis-g90',
  'genesis-gv60',
  'genesis-gv70',
  'genesis-gv80',
  'hyundai-ioniq-5-n',
  'kia-stinger',
  'kia-mohave',
  'kia-k9',
  'kia-ev4',
  'kgm-rexton',
  'renault-qm6',
  'audi-a4',
  'audi-a7',
]);

// Vehicles with Naver Car official transparent PNGs
const NAVER_STUDIO_MAP: Readonly<Record<string, string>> = {
  'renault-grand-koleos': '/cars/naver/renault-grand-koleos-2025.png',
  'renault-arkana': '/cars/naver/renault-arkana-2025.png',
  'renault-sm6': '/cars/naver/renault-sm6-2024.png',
  'renault-sm5': '/cars/naver/renault-sm5.png',
  'chevrolet-trax': '/cars/naver/chevrolet-trax-2025.png',
  'chevrolet-trailblazer': '/cars/naver/chevrolet-trailblazer-2025.png',
  'chevrolet-spark': '/cars/naver/chevrolet-spark.png',
  'chevrolet-colorado': '/cars/naver/chevrolet-colorado.png',
  'chevrolet-traverse': '/cars/naver/chevrolet-traverse.png',
  'chevrolet-tahoe': '/cars/naver/chevrolet-tahoe.png',
  'hyundai-nexo': '/cars/naver/hyundai-nexo-2027.png',
  'hyundai-genesis-coupe': '/cars/naver/hyundai-genesis-coupe.png',
  'hyundai-porter2': '/cars/naver/hyundai-porter2.png',
  'kia-tasman': '/cars/naver/kia-tasman-2026.png',
  'genesis-gv80-coupe': '/cars/naver/genesis-gv80-coupe.png',
  'volvo-xc60': '/cars/naver/volvo-xc60-2026.png',
  'volvo-xc90': '/cars/naver/volvo-xc90-2027.png',
  'volvo-xc40': '/cars/naver/volvo-xc40.png',
  'volvo-ex30': '/cars/naver/volvo-ex30.png',
  'volvo-s60': '/cars/naver/volvo-s60.png',
  'volvo-s90': '/cars/naver/volvo-s90.png',
  'volvo-v60': '/cars/naver/volvo-v60.png',
  'bmw-7-series': '/cars/naver/bmw-7-series.png',
  'bmw-4-series': '/cars/naver/bmw-4-series.png',
  'bmw-x1': '/cars/naver/bmw-x1.png',
  'bmw-x3': '/cars/naver/bmw-x3.png',
  'bmw-x5': '/cars/naver/bmw-x5-2027.png',
  'bmw-x6': '/cars/naver/bmw-x6.png',
  'bmw-x7': '/cars/naver/bmw-x7.png',
  'bmw-i5': '/cars/naver/bmw-i5.png',
  'bmw-m3': '/cars/naver/bmw-m3.png',
  'benz-a-class': '/cars/naver/benz-a-class.png',
  'benz-cla': '/cars/naver/benz-cla.png',
  'benz-glc': '/cars/naver/benz-glc-2027.png',
  'benz-gle': '/cars/naver/benz-gle.png',
  'benz-gls': '/cars/naver/benz-gls.png',
  'benz-g-class': '/cars/naver/benz-g-class.png',
  'benz-eqe': '/cars/naver/benz-eqe.png',
  'benz-cls': '/cars/naver/benz-cls.png',
  'audi-a8': '/cars/naver/audi-a8.png',
  'audi-q3': '/cars/naver/audi-q3.png',
  'audi-q4-etron': '/cars/naver/audi-q4-etron.png',
  'audi-q5': '/cars/naver/audi-q5-2026.png',
  'audi-q7': '/cars/naver/audi-q7.png',
  'audi-q8': '/cars/naver/audi-q8.png',
  'porsche-911': '/cars/naver/porsche-911.png',
  'porsche-panamera': '/cars/naver/porsche-panamera.png',
  'porsche-macan': '/cars/naver/porsche-macan.png',
  'porsche-718': '/cars/naver/porsche-718.png',
  'tesla-model-s': '/cars/naver/tesla-model-s-2025.png',
  'tesla-model-x': '/cars/naver/tesla-model-x.png',
  'tesla-cybertruck': '/cars/naver/tesla-cybertruck.png',
};

// Vehicles with single clean uniform white-studio cutout (where OEM site has no public 360° VR)
const SINGLE_STUDIO_IDS = new Set([
  'kia-niro',
  'kia-k7',
  'kia-k3',
  'hyundai-veloster-n',
  'kgm-korando',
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

// Vehicles with locally rendered 940x515 RGBA transparent studio cutouts
/** Generated from reference photos (vehicle-originals/), not photographs of a real car */
const GENERATED_STUDIO_IDS = new Set([
  'audi-a4-b8',
  'benz-amg-glc43',
  'benz-slk-slc',
  'bmw-3-series-gt',
  'bmw-i3',
  'bmw-i8',
  'bmw-xm',
  'chevrolet-camaro',
  'chevrolet-captiva',
  'chevrolet-cruze',
  'chevrolet-equinox',
  'chevrolet-impala',
  'chevrolet-malibu',
  'chevrolet-orlando',
  'chevrolet-trax-1st',
  'genesis-eq900',
  'hyundai-avante-hd',
  'hyundai-grandeur-tg',
  'hyundai-i30',
  'hyundai-kona-n',
  'hyundai-maxcruz',
  'hyundai-santafe-cm',
  'hyundai-sonata-nf',
  'hyundai-tucson-ix',
  'kgm-chairman-w',
  'kgm-korando-c',
  'kgm-korando-sports',
  'kgm-korando-turismo',
  'kgm-rexton-w',
  'kia-carnival-vq',
  'kia-carnival-yp',
  'kia-k3-yd',
  'kia-pride',
  'kia-stonic',
  'renault-qm3',
  'renault-qm5',
  'renault-sm3',
  'renault-sm7',
]);

export function isGeneratedVehicleImage(vehicleId: string): boolean {
  return GENERATED_STUDIO_IDS.has(vehicleId);
}

/** Browsers keep /cars files for a year, so raise this after replacing a photo under the same name */
const PHOTO_VERSION = '?v=2';

/** Picture of where the body is painted (white), made by scripts/make-paint-areas.py */
export function getPaintAreaSrc(photoSrc: string): string | null {
  const vehicleId = /^\/cars\/([^/]+)\/studio\.png(?:\?|$)/.exec(photoSrc)?.[1];
  return vehicleId && isGeneratedVehicleImage(vehicleId)
    ? photoSrc.replace('/studio.png', '/paint-area.png')
    : null;
}

const STUDIO_PNG_IDS = new Set([
  // Hyundai (24)
  'hyundai-avante-n',
  'hyundai-ioniq-6-n',
  'hyundai-casper-electric',
  'hyundai-porter2-electric',
  'hyundai-staria-cargo',
  'hyundai-solati',
  'hyundai-grand-starex',
  'hyundai-grandeur-ig',
  'hyundai-grandeur-hg',
  'hyundai-sonata-lf',
  'hyundai-sonata-yf',
  'hyundai-avante-ad',
  'hyundai-avante-md',
  'hyundai-santafe-tm',
  'hyundai-santafe-dm',
  'hyundai-tucson-tl',
  'hyundai-veracruz',
  'hyundai-i40',
  'hyundai-aslan',
  'hyundai-accent',
  'hyundai-equus',
  // Kia (23)
  'kia-bongo3',
  'kia-bongo3-ev',
  'kia-pv5',
  'kia-ev5',
  'kia-ray-ev',
  'kia-niro-ev',
  'kia-ev6-gt',
  'kia-ev9-gt',
  'kia-k3-gt',
  'kia-soul',
  'kia-carens',
  'kia-forte',
  'kia-opirus',
  'kia-k5-jf',
  'kia-k5-tf',
  'kia-k7-vg',
  'kia-k7-yg',
  'kia-sorento-um',
  'kia-sorento-r',
  'kia-sportage-ql',
  'kia-sportage-r',
  // Genesis (8)
  'genesis-g80-ev',
  'genesis-gv70-ev',
  'genesis-g70-shooting-brake',
  'genesis-gv60-magma',
  'genesis-bh',
  'genesis-dh',
  'genesis-g80-dh',
  // BMW (29)
  'bmw-1-series',
  'bmw-2-series-coupe',
  'bmw-2-series-gran-coupe',
  'bmw-2-series-active-tourer',
  'bmw-6-series-gt',
  'bmw-8-series',
  'bmw-x2',
  'bmw-x4',
  'bmw-z4',
  'bmw-i4',
  'bmw-i7',
  'bmw-ix',
  'bmw-ix1',
  'bmw-ix2',
  'bmw-ix3',
  'bmw-m2',
  'bmw-m4',
  'bmw-m5',
  'bmw-m8',
  'bmw-x5-m',
  'bmw-x6-m',
  'bmw-5-series-g30',
  'bmw-5-series-f10',
  'bmw-3-series-f30',
  'bmw-3-series-e90',
  // Mercedes-Benz (28)
  'benz-gla',
  'benz-glb',
  'benz-cle',
  'benz-b-class',
  'benz-eqa',
  'benz-eqb',
  'benz-eqe-suv',
  'benz-eqs',
  'benz-eqs-suv',
  'benz-maybach-s-class',
  'benz-maybach-gls',
  'benz-amg-gt',
  'benz-amg-gt-4door',
  'benz-amg-sl',
  'benz-amg-g63',
  'benz-amg-c63',
  'benz-amg-e53',
  'benz-amg-cla45',
  'benz-amg-a45',
  'benz-amg-gle53',
  'benz-e-class-w213',
  'benz-e-class-w212',
  'benz-c-class-w205',
  'benz-c-class-w204',
  'benz-s-class-w222',
  'benz-glk',
  // Audi (19)
  'audi-a3',
  'audi-a5',
  'audi-a5-f5',
  'audi-q2',
  'audi-q6-etron',
  'audi-a6-etron',
  'audi-q8-etron',
  'audi-etron-gt',
  'audi-rs-etron-gt',
  'audi-rs3',
  'audi-rs6-avant',
  'audi-rs7',
  'audi-rs-q8',
  'audi-sq5',
  'audi-sq8',
  'audi-tt',
  'audi-r8',
  'audi-a6-c7',
]);

const HYUNDAI_DEFAULT_CALIBRATION: TurntableCalibration = {
  zeroDegreeFrameIndex: 18,
  spinDirection: -1,
  defaultFrameIndex: 0,
};

const HYUNDAI_CALIBRATION_OVERRIDES: Readonly<Record<string, TurntableCalibration>> = {
  'hyundai-tucson': {
    zeroDegreeFrameIndex: 19,
    spinDirection: -1,
    defaultFrameIndex: 0,
  },
  'hyundai-ioniq-6': {
    zeroDegreeFrameIndex: 18.7,
    spinDirection: -1,
    defaultFrameIndex: 0,
  },
};

const KIA_VR18_CALIBRATION: TurntableCalibration = {
  zeroDegreeFrameIndex: 13.5,
  spinDirection: -1,
  defaultFrameIndex: 13,
};

const STANDARD_VR18_CALIBRATION_MAP: Readonly<Record<string, TurntableCalibration>> = {
  'kgm-torres': { zeroDegreeFrameIndex: 2, spinDirection: 1, defaultFrameIndex: 0 },
  'kgm-torres-evx': { zeroDegreeFrameIndex: 2, spinDirection: 1, defaultFrameIndex: 0 },
  'kgm-actyon': { zeroDegreeFrameIndex: 2, spinDirection: 1, defaultFrameIndex: 0 },
  'kgm-musso-ev': { zeroDegreeFrameIndex: 2, spinDirection: 1, defaultFrameIndex: 0 },
  'kgm-tivoli': { zeroDegreeFrameIndex: 1.5, spinDirection: 1, defaultFrameIndex: 0 },
  'kgm-musso': { zeroDegreeFrameIndex: 4.5, spinDirection: 1, defaultFrameIndex: 3 },
  'benz-e-class': { zeroDegreeFrameIndex: 0, spinDirection: 1, defaultFrameIndex: 2 },
  'kia-stinger': { zeroDegreeFrameIndex: 4.5, spinDirection: 1, defaultFrameIndex: 3 },
  'kia-mohave': { zeroDegreeFrameIndex: 4.5, spinDirection: 1, defaultFrameIndex: 3 },
  'kia-k9': { zeroDegreeFrameIndex: 4.5, spinDirection: 1, defaultFrameIndex: 3 },
  'kia-ev4': { zeroDegreeFrameIndex: 4.5, spinDirection: 1, defaultFrameIndex: 3 },
  'genesis-g70': { zeroDegreeFrameIndex: 4.5, spinDirection: 1, defaultFrameIndex: 3 },
  'genesis-g80': { zeroDegreeFrameIndex: 4.5, spinDirection: 1, defaultFrameIndex: 3 },
  'genesis-g90': { zeroDegreeFrameIndex: 4.5, spinDirection: 1, defaultFrameIndex: 3 },
  'genesis-gv60': { zeroDegreeFrameIndex: 4.5, spinDirection: 1, defaultFrameIndex: 3 },
  'genesis-gv70': { zeroDegreeFrameIndex: 4.5, spinDirection: 1, defaultFrameIndex: 3 },
  'genesis-gv80': { zeroDegreeFrameIndex: 4.5, spinDirection: 1, defaultFrameIndex: 3 },
  'renault-qm6': { zeroDegreeFrameIndex: 4.5, spinDirection: 1, defaultFrameIndex: 3 },
  'hyundai-ioniq-5-n': { zeroDegreeFrameIndex: 4.5, spinDirection: 1, defaultFrameIndex: 3 },
  'kgm-rexton': { zeroDegreeFrameIndex: 4.5, spinDirection: 1, defaultFrameIndex: 3 },
  'audi-a4': { zeroDegreeFrameIndex: 4.5, spinDirection: 1, defaultFrameIndex: 3 },
  'audi-a7': { zeroDegreeFrameIndex: 4.5, spinDirection: 1, defaultFrameIndex: 3 },
};

const SINGLE_STUDIO_DEGREE_OVERRIDES: Readonly<Record<string, number>> = {
  'tesla-model-3': 320,
  'bmw-5-series': 60,
  'audi-a6': 40,
  'genesis-gv80': 55,
};

export function findNearestFrameIndexForDegree(
  frames: readonly TurntableFrame[],
  targetDegree: number,
): number {
  if (frames.length <= 1) return 0;
  let bestIdx = 0;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const frame of frames) {
    const dist = angularDistanceDeg(frame.degree, targetDegree);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = frame.index;
    }
  }
  return bestIdx;
}

export function findFrameIndexForAngle(
  frames: readonly TurntableFrame[],
  angle: CarAngleId,
): number {
  return findNearestFrameIndexForDegree(frames, TARGET_DEGREE_BY_ANGLE[angle]);
}

export function angleIdToFrameIndex(
  angle: CarAngleId,
  totalFrames: number,
  vehicleId?: string,
): number {
  if (totalFrames <= 1) return 0;
  if (vehicleId) {
    const data = getVehicleTurntableData(vehicleId);
    if (data.frames.length > 0) {
      return findFrameIndexForAngle(data.frames, angle);
    }
  }
  if (totalFrames === 20) {
    // Default Hyundai VR20 calibrated indices: 18=0° front, 13=90° right, 8=180° rear, 3=270° left
    switch (angle) {
      case 'front':
        return 18;
      case 'right':
        return 13;
      case 'rear':
        return 8;
      case 'left':
        return 3;
    }
  }
  if (totalFrames === 18) {
    // Default Kia VR18 calibrated indices: 13=10° front, 9=90° right, 4=190° rear, 0=270° left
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
    const calibration =
      HYUNDAI_CALIBRATION_OVERRIDES[vehicleId] ?? HYUNDAI_DEFAULT_CALIBRATION;
    const frames: TurntableFrame[] = Array.from({ length: 20 }, (_, idx) => {
      const deg = computeCalibratedDegree(idx, 20, calibration);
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
      defaultFrameIndex: calibration.defaultFrameIndex,
      calibration,
    };
  }

  if (KIA_VR18_IDS.has(vehicleId)) {
    const calibration = KIA_VR18_CALIBRATION;
    const frames: TurntableFrame[] = Array.from({ length: 18 }, (_, idx) => {
      const deg = computeCalibratedDegree(idx, 18, calibration);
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
      defaultFrameIndex: calibration.defaultFrameIndex,
      calibration,
    };
  }

  if (STANDARD_VR18_IDS.has(vehicleId)) {
    const calibration =
      STANDARD_VR18_CALIBRATION_MAP[vehicleId] ?? {
        zeroDegreeFrameIndex: 0,
        spinDirection: 1 as const,
        defaultFrameIndex: 0,
      };
    const extension = UPSCALED_VR18_IDS.has(vehicleId) ? 'webp' : 'png';
    const frames: TurntableFrame[] = Array.from({ length: 18 }, (_, idx) => {
      const deg = computeCalibratedDegree(idx, 18, calibration);
      return {
        index: idx,
        degree: deg,
        labelKo: getKoreanAngleLabel(deg),
        angleGroup: getAngleGroupForDegree(deg),
        src: `/cars/${vehicleId}/vr18/${String(idx).padStart(2, '0')}.${extension}`,
        isCutout: true,
      };
    });
    return {
      mode: 'vr360',
      frames,
      defaultFrameIndex: calibration.defaultFrameIndex,
      calibration,
    };
  }

  const naverSrc = NAVER_STUDIO_MAP[vehicleId];
  if (naverSrc) {
    return {
      mode: 'studio3d',
      frames: [
        {
          index: 0,
          degree: 320,
          labelKo: '네이버 공식 스튜디오 뷰',
          angleGroup: 'front',
          src: naverSrc + PHOTO_VERSION,
          isCutout: true,
        },
      ],
      defaultFrameIndex: 0,
    };
  }

  if (SINGLE_STUDIO_IDS.has(vehicleId)) {
    const src = `/cars/${vehicleId}/studio_framed.png${PHOTO_VERSION}`;
    const deg = SINGLE_STUDIO_DEGREE_OVERRIDES[vehicleId] ?? 45;
    return {
      mode: 'studio3d',
      frames: [
        {
          index: 0,
          degree: deg,
          labelKo: '공식 스튜디오 뷰',
          angleGroup: getAngleGroupForDegree(deg),
          src,
          isCutout: true,
        },
      ],
      defaultFrameIndex: 0,
    };
  }

  if (isGeneratedVehicleImage(vehicleId) || STUDIO_PNG_IDS.has(vehicleId)) {
    const src = `/cars/${vehicleId}/studio.png${PHOTO_VERSION}`;
    const deg = 320;
    return {
      mode: 'studio3d',
      frames: [
        {
          index: 0,
          degree: deg,
          labelKo: '공식 스튜디오 뷰',
          angleGroup: getAngleGroupForDegree(deg),
          src,
          isCutout: true,
        },
      ],
      defaultFrameIndex: 0,
    };
  }

  return { mode: 'studio3d', frames: [], defaultFrameIndex: 0 };
}
