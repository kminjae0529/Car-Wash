import { beforeEach, describe, expect, it } from 'vitest';
import { createManualDirtResult } from '@/lib/dirt-analyzer';
import {
  clearWashBayEditDraft,
  loadWashBayEditDraft,
  saveWashBayEditDraft,
} from '@/lib/wash-bay-draft-storage';

describe('wash-bay-draft-storage', () => {
  const vehicleId = 'hyundai-ioniq-5';

  beforeEach(() => {
    clearWashBayEditDraft(vehicleId);
  });

  it('returns null when no draft exists for a vehicle', () => {
    expect(loadWashBayEditDraft(vehicleId)).toBeNull();
  });

  it('saves and loads a wash-bay edit draft for resuming later', () => {
    const dirt = createManualDirtResult(65);
    const saved = saveWashBayEditDraft({
      vehicleId,
      colorId: 'atlas-white',
      customName: '내 아이오닉',
      dirt,
      dirtInputMode: 'photo',
      selectedPart: 'wheel',
    });

    const loaded = loadWashBayEditDraft(vehicleId);
    expect(loaded).not.toBeNull();
    expect(loaded?.vehicleId).toBe(vehicleId);
    expect(loaded?.colorId).toBe('atlas-white');
    expect(loaded?.customName).toBe('내 아이오닉');
    expect(loaded?.dirt.overallDirtScore).toBe(65);
    expect(loaded?.dirtInputMode).toBe('photo');
    expect(loaded?.selectedPart).toBe('wheel');
    expect(loaded?.savedAt).toBe(saved.savedAt);
  });

  it('clears the saved draft when restarting from scratch', () => {
    saveWashBayEditDraft({
      vehicleId,
      colorId: 'atlas-white',
      dirt: createManualDirtResult(40),
      dirtInputMode: 'manual',
      selectedPart: 'hood',
    });
    expect(loadWashBayEditDraft(vehicleId)).not.toBeNull();

    clearWashBayEditDraft(vehicleId);
    expect(loadWashBayEditDraft(vehicleId)).toBeNull();
  });
});
