import { describe, it, expect } from 'vitest';
import { computeDancerTrace } from '../../src/engine/dancerModel';

describe('dancer model', () => {
  it('with v_in=v_out (no mismatch), dancer position is constant', () => {
    const N = 100;
    const time_s = Array.from({ length: N }, (_, i) => i * 0.01);
    const v_constant = Array.from({ length: N }, () => 100);
    const result = computeDancerTrace({
      time_s,
      v_in_mm_s: v_constant,
      v_out_mm_s: v_constant,
      wrapCount: 1,
      maxStroke_mm: 50,
      tensionSetpoint_N: 10,
    });
    const stroke = Math.max(...result.trace.pos_mm) - Math.min(...result.trace.pos_mm);
    expect(stroke).toBeCloseTo(0, 3);
    expect(result.requiredStroke_mm).toBeCloseTo(0, 3);
    expect(result.pass).toBe(true);
  });

  it('one cycle integrates to ~zero (periodic)', () => {
    const N = 200;
    const T = 1.0;
    const time_s = Array.from({ length: N }, (_, i) => (i * T) / (N - 1));
    const v_in = Array.from({ length: N }, () => 100);
    const v_out = time_s.map((t) => 100 + 50 * Math.sin((2 * Math.PI * t) / T));
    const result = computeDancerTrace({
      time_s,
      v_in_mm_s: v_in,
      v_out_mm_s: v_out,
      wrapCount: 1,
      maxStroke_mm: 100,
      tensionSetpoint_N: 10,
    });
    const last = result.trace.pos_mm[N - 1];
    const first = result.trace.pos_mm[0];
    expect(last).toBeCloseTo(first, 0);
  });

  it('required force = 2 · wrapCount · tensionSetpoint', () => {
    const result = computeDancerTrace({
      time_s: [0, 0.1],
      v_in_mm_s: [0, 0],
      v_out_mm_s: [0, 0],
      wrapCount: 2,
      maxStroke_mm: 100,
      tensionSetpoint_N: 15,
    });
    expect(result.requiredForce_N).toBe(60);
  });

  it('wrapCount in denominator: doubling wrapCount halves dancer velocity', () => {
    const N = 50;
    const time_s = Array.from({ length: N }, (_, i) => i * 0.01);
    const v_in = Array.from({ length: N }, () => 50);
    const v_out = Array.from({ length: N }, () => 0);
    const r1 = computeDancerTrace({ time_s, v_in_mm_s: v_in, v_out_mm_s: v_out, wrapCount: 1, maxStroke_mm: 100, tensionSetpoint_N: 1 });
    const r2 = computeDancerTrace({ time_s, v_in_mm_s: v_in, v_out_mm_s: v_out, wrapCount: 2, maxStroke_mm: 100, tensionSetpoint_N: 1 });
    expect(r2.peakVel_mm_s).toBeCloseTo(r1.peakVel_mm_s / 2, 3);
  });

  it('exceeding maxStroke flips pass to false', () => {
    const N = 100;
    const time_s = Array.from({ length: N }, (_, i) => i * 0.01);
    const v_in = Array.from({ length: N }, () => 100);
    const v_out = Array.from({ length: N }, () => 0);
    const result = computeDancerTrace({
      time_s, v_in_mm_s: v_in, v_out_mm_s: v_out, wrapCount: 1, maxStroke_mm: 5, tensionSetpoint_N: 1,
    });
    expect(result.pass).toBe(false);
    expect(result.requiredStroke_mm).toBeGreaterThan(5);
  });
});
