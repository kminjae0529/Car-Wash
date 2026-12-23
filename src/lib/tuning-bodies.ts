import type { TuningBaseId } from '@/data/tuning-options';

export interface TuningBody {
  url: string;
  /** The CC BY 4.0 license asks to name the makers */
  credit: string;
  /** Turns the model so that its nose points to +x */
  rotationY: number;
  /** Node name fragment and material of the painted panels */
  paint: { node: string; material: string };
  glass: string;
  wheelPivots: readonly string[];
  /** Name of the caliper nodes; they stay when the wheel comes off */
  caliper: RegExp;
  /** Materials of the original rim that take the wheel color */
  stockRim: RegExp;
  headlights: RegExp;
  taillights: RegExp;
  /** Middle of the lamp on the +z side, in meters */
  headlamp: readonly [x: number, y: number, z: number];
  taillamp: readonly [x: number, y: number, z: number];
  roofY: number;
  sillY: number;
  /** Where a spoiler is bolted on, in meters from the middle of the car */
  spoiler: {
    x: number;
    y: number;
    halfWidth: number;
    tilt: number;
    /** How far ahead of the lip the legs of the wing stand */
    wingX: number;
  };
}

const OPENX_PIVOTS = ['Grp_Wheel_0_0', 'Grp_Wheel_0_1', 'Grp_Wheel_1_0', 'Grp_Wheel_1_1'];
const OPENX = {
  rotationY: 0,
  glass: 'Glass_Tempered',
  wheelPivots: OPENX_PIVOTS,
  caliper: /^Brake_Caliper/,
  stockRim: /^Metal_Aluminum$|DarkGray/,
  headlights: /^Light_(Low_Beam|High_Beam)/,
  taillights: /^Light_(Brake|Tail)/,
};

export const TUNING_BODIES: Readonly<Record<TuningBaseId, TuningBody>> = {
  suv: {
    ...OPENX,
    url: '/models/hyundai-suv.glb',
    credit: 'razor24 · Dogan Ulus',
    paint: { node: 'Exterior_Static', material: 'Metal_Steel_-_Cover_Paint_White' },
    headlamp: [1.86, 0.91, 0.7],
    taillamp: [-2.06, 1.06, 0.7],
    roofY: 1.44,
    sillY: 0.5,
    spoiler: { x: -1.84, y: 1.545, halfWidth: 0.56, tilt: -0.14, wingX: 0.3 },
  },
  'large-suv': {
    ...OPENX,
    url: '/models/rv-car.glb',
    credit: 'razor24 · Dogan Ulus',
    paint: { node: 'Body', material: 'Metal_Steel_-_Cover_Paint_Black' },
    headlamp: [2.16, 0.9, 0.74],
    taillamp: [-2.32, 1.05, 0.72],
    roofY: 1.56,
    sillY: 0.55,
    spoiler: { x: -2.02, y: 1.63, halfWidth: 0.6, tilt: -0.14, wingX: 0.34 },
  },
  wagon: {
    ...OPENX,
    url: '/models/sedan-car.glb',
    credit: 'myedsu · Dogan Ulus',
    paint: { node: 'Body', material: 'Metal_Steel_-_Cover_Paint_White' },
    headlamp: [1.93, 0.72, 0.68],
    taillamp: [-2.08, 0.98, 0.74],
    roofY: 1.32,
    sillY: 0.42,
    spoiler: { x: -1.82, y: 1.39, halfWidth: 0.52, tilt: -0.12, wingX: 0.3 },
  },
  sports: {
    url: '/models/concept-sports-car.glb',
    credit: 'Eric Chadwick · Unity Fan',
    rotationY: Math.PI / 2,
    paint: { node: 'Body', material: 'Paint 1 Carmine' },
    glass: 'Glass',
    wheelPivots: ['WheelFrontL', 'WheelFrontR', 'WheelRearL', 'WheelRearR'],
    caliper: /BrakePad$/,
    stockRim: /^Rim/,
    headlights: /^BodyHeadlights$/,
    taillights: /^BodyTaillights$/,
    headlamp: [2, 0.68, 0.68],
    taillamp: [-1.82, 0.97, 0.6],
    roofY: 1.1,
    sillY: 0.4,
    spoiler: { x: -1.8, y: 1.04, halfWidth: 0.6, tilt: 0.08, wingX: 0 },
  },
};
