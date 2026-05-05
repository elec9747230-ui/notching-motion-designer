import { describe, it, expect } from 'vitest';
import { evaluateCam } from '../../src/engine/camProfile';
import type { CamProfile } from '../../src/types';

describe('camProfile', () => {
  it('parametric cam: delegates to library', () => {
    const cam: CamProfile = { kind: 'parametric', type: 'modified-sine', params: { stroke_mm: 50 } };
    expect(evaluateCam(cam, 180)).toBeCloseTo(50, 1);
  });

  it('csv cam: linear interpolation between sorted points', () => {
    const cam: CamProfile = {
      kind: 'csv',
      lift_mm_byAngle: [
        { angle_deg: 0, lift_mm: 0 },
        { angle_deg: 90, lift_mm: 10 },
        { angle_deg: 180, lift_mm: 0 },
      ],
    };
    expect(evaluateCam(cam, 0)).toBe(0);
    expect(evaluateCam(cam, 45)).toBeCloseTo(5, 6);
    expect(evaluateCam(cam, 90)).toBe(10);
    expect(evaluateCam(cam, 135)).toBeCloseTo(5, 6);
  });

  it('csv cam: angle wraps modulo 360', () => {
    const cam: CamProfile = {
      kind: 'csv',
      lift_mm_byAngle: [
        { angle_deg: 0, lift_mm: 0 },
        { angle_deg: 180, lift_mm: 20 },
        { angle_deg: 360, lift_mm: 0 },
      ],
    };
    expect(evaluateCam(cam, 540)).toBeCloseTo(20, 6);
    expect(evaluateCam(cam, -90)).toBeCloseTo(10, 6);
  });

  it('csv cam with single point returns that lift everywhere', () => {
    const cam: CamProfile = {
      kind: 'csv',
      lift_mm_byAngle: [{ angle_deg: 0, lift_mm: 5 }],
    };
    expect(evaluateCam(cam, 100)).toBe(5);
  });
});
