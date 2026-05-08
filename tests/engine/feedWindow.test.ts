import { describe, it, expect } from 'vitest';
import { extractFeedWindow } from '../../src/engine/feedWindow';
import type { CamProfile } from '../../src/types';

describe('feedWindow', () => {
  it('60-180-120 cam with stroke 40 and clearance 5: window opens after fall', () => {
    const cam: CamProfile = { kind: 'parametric', type: '60-180-120', params: { stroke_mm: 40 } };
    const result = extractFeedWindow(cam, 5, 120, 720);
    expect(result.windowFound).toBe(true);
    expect(result.available_ms).toBeGreaterThan(0);
    expect(result.windowStart_deg).toBeGreaterThanOrEqual(0);
    expect(result.windowEnd_deg).toBeLessThanOrEqual(360);
  });

  it('cam always above clearance returns full cycle window (slide retracted = feed allowed)', () => {
    const cam: CamProfile = {
      kind: 'csv',
      lift_mm_byAngle: [
        { angle_deg: 0, lift_mm: 10 },
        { angle_deg: 360, lift_mm: 10 },
      ],
    };
    const result = extractFeedWindow(cam, 5, 60, 360);
    expect(result.windowFound).toBe(true);
    expect(result.available_ms).toBeCloseTo(1000, -1);
  });

  it('cam always below clearance returns no window (slide engaged throughout)', () => {
    const cam: CamProfile = {
      kind: 'csv',
      lift_mm_byAngle: [
        { angle_deg: 0, lift_mm: 0 },
        { angle_deg: 360, lift_mm: 0 },
      ],
    };
    const result = extractFeedWindow(cam, 5, 60, 360);
    expect(result.windowFound).toBe(false);
    expect(result.available_ms).toBe(0);
  });
});
