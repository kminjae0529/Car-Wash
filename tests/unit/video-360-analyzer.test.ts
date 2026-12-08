import { describe, expect, it } from 'vitest';
import {
  computeFrameMetrics,
  evaluateVideo360Metrics,
} from '@/lib/video-360-analyzer';

describe('360° video quality analyzer (brightness, saturation, speed, missing sectors)', () => {
  it('computes brightness, saturation, sharpness, and motion delta from RGBA pixels', () => {
    const w = 16;
    const h = 16;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i += 1) {
      rgba[i * 4] = i % 2 === 0 ? 180 : 120;
      rgba[i * 4 + 1] = 140;
      rgba[i * 4 + 2] = 110;
      rgba[i * 4 + 3] = 255;
    }

    const first = computeFrameMetrics(rgba, w, h, null);
    expect(first.brightness).toBeGreaterThan(40);
    expect(first.brightness).toBeLessThan(75);
    expect(first.saturation).toBeGreaterThan(10);
    expect(first.sharpness).toBeGreaterThan(15);

    const second = computeFrameMetrics(rgba, w, h, first.lumaBuffer);
    expect(second.motionDelta).toBe(0);
  });

  it('flags dark/fast rear sector as needing additional capture while passing good sectors', () => {
    const result = evaluateVideo360Metrics(15, [
      { brightness: 55, saturation: 28, sharpness: 48, motionDelta: 20, previewDataUrl: 'data:image/jpeg;base64,a' },
      { brightness: 56, saturation: 29, sharpness: 50, motionDelta: 22, previewDataUrl: 'data:image/jpeg;base64,b' },
      { brightness: 54, saturation: 27, sharpness: 45, motionDelta: 24, previewDataUrl: 'data:image/jpeg;base64,c' },
      { brightness: 55, saturation: 30, sharpness: 47, motionDelta: 21, previewDataUrl: 'data:image/jpeg;base64,d' },
      { brightness: 20, saturation: 18, sharpness: 10, motionDelta: 75, previewDataUrl: 'data:image/jpeg;base64,e' },
      { brightness: 22, saturation: 17, sharpness: 12, motionDelta: 72, previewDataUrl: 'data:image/jpeg;base64,f' },
      { brightness: 54, saturation: 28, sharpness: 49, motionDelta: 20, previewDataUrl: 'data:image/jpeg;base64,g' },
      { brightness: 56, saturation: 29, sharpness: 52, motionDelta: 19, previewDataUrl: 'data:image/jpeg;base64,h' },
    ]);

    expect(result.brightnessGrade).toBe('good');
    expect(result.saturationGrade).toBe('good');
    expect(result.speedGrade).toBe('good');
    expect(result.missingOrWeakSectors.map((s) => s.angle)).toEqual(['rear']);
    expect(result.extractedPhotos.front).toBeTruthy();
    expect(result.extractedPhotos.rear).toBeTruthy();
  });

  it('flags overly fast video duration as bad speed', () => {
    const result = evaluateVideo360Metrics(4.5, [
      { brightness: 55, saturation: 25, sharpness: 30, motionDelta: 75, previewDataUrl: '' },
      { brightness: 55, saturation: 25, sharpness: 30, motionDelta: 75, previewDataUrl: '' },
      { brightness: 55, saturation: 25, sharpness: 30, motionDelta: 75, previewDataUrl: '' },
      { brightness: 55, saturation: 25, sharpness: 30, motionDelta: 75, previewDataUrl: '' },
    ]);
    expect(result.speedGrade).toBe('bad');
    expect(result.missingOrWeakSectors.length).toBe(4);
  });
});
