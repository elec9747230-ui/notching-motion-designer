import { describe, it, expect } from 'vitest';
import { evaluateParametricCam } from '../../src/library/camPresets';

describe('parametric cam library', () => {
  it('modified-sine returns 0 at angle 0 with default params', () => {
    const lift = evaluateParametricCam({ kind: 'parametric', type: 'modified-sine', params: { stroke_mm: 50 } }, 0);
    expect(lift).toBeCloseTo(0, 3);
  });

  it('modified-sine returns stroke at angle 180 (top of stroke)', () => {
    const lift = evaluateParametricCam({ kind: 'parametric', type: 'modified-sine', params: { stroke_mm: 50 } }, 180);
    expect(lift).toBeCloseTo(50, 1);
  });

  it('modified-sine is symmetric: lift(angle) ≈ lift(360 - angle)', () => {
    const cam = { kind: 'parametric' as const, type: 'modified-sine' as const, params: { stroke_mm: 50 } };
    expect(evaluateParametricCam(cam, 90)).toBeCloseTo(evaluateParametricCam(cam, 270), 1);
  });

  it('60-180-120 returns 0 at angle 0', () => {
    const lift = evaluateParametricCam(
      { kind: 'parametric', type: '60-180-120', params: { stroke_mm: 40 } },
      0,
    );
    expect(lift).toBeCloseTo(0, 3);
  });

  it('60-180-120 returns stroke during dwell (angles 60-240)', () => {
    const cam = { kind: 'parametric' as const, type: '60-180-120' as const, params: { stroke_mm: 40 } };
    expect(evaluateParametricCam(cam, 150)).toBeCloseTo(40, 3);
  });
});
