/** Timeline of the "세차 완료" animation. The shader, the labels and the dirt swap all follow it */
export type WashStageId = 'prerinse' | 'foam' | 'dwell' | 'rinse' | 'finish';

export interface WashStage {
  id: WashStageId;
  labelKo: string;
  startMs: number;
  endMs: number;
}

export const WASH_STAGES: readonly WashStage[] = [
  { id: 'prerinse', labelKo: '고압수로 흙먼지 불리는 중', startMs: 0, endMs: 1900 },
  { id: 'foam', labelKo: '스노우폼 뿌리는 중', startMs: 1900, endMs: 4100 },
  { id: 'dwell', labelKo: '거품으로 때 불리는 중', startMs: 4100, endMs: 4900 },
  { id: 'rinse', labelKo: '고압수로 헹구는 중', startMs: 4900, endMs: 7500 },
  { id: 'finish', labelKo: '물기 정리 · 광택 확인', startMs: 7500, endMs: 9000 },
];

export const WASH_TOTAL_MS = 9000;
/** The car is fully under foam from here on, so the dirt can disappear unseen */
export const WASH_FOAM_COVERED_MS = 4300;
export function getWashStage(elapsedMs: number): WashStage {
  const first = WASH_STAGES[0]!;
  return (
    [...WASH_STAGES].reverse().find((stage) => elapsedMs >= stage.startMs) ??
    first
  );
}
