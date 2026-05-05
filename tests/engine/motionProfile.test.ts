import { describe, it, expect } from 'vitest';
import { generateTrapezoidal, generateSCurve } from '../../src/engine/motionProfile';

describe('Trapezoidal motion profile', () => {
  it('boundary conditions: pos(0)=0, pos(T)=D, vel(0)=vel(T)=0', () => {
    const profile = generateTrapezoidal({ distance_mm: 100, accelLimit_mm_s2: 1000, samples: 200 });
    expect(profile.pos_mm[0]).toBeCloseTo(0, 6);
    expect(profile.pos_mm[profile.pos_mm.length - 1]).toBeCloseTo(100, 1);
    expect(profile.vel_mm_s[0]).toBeCloseTo(0, 6);
    expect(profile.vel_mm_s[profile.vel_mm_s.length - 1]).toBeCloseTo(0, 1);
  });

  it('integrates to correct distance', () => {
    const D = 100, a = 1000;
    const profile = generateTrapezoidal({ distance_mm: D, accelLimit_mm_s2: a, samples: 1000 });
    const peakVel = Math.max(...profile.vel_mm_s);
    expect(peakVel).toBeGreaterThan(0);
    const T = profile.time_s[profile.time_s.length - 1];
    const area = profile.vel_mm_s.reduce((s, v, i) =>
      i === 0 ? 0 : s + 0.5 * (v + profile.vel_mm_s[i - 1]) * (profile.time_s[i] - profile.time_s[i - 1]),
    0);
    expect(area).toBeCloseTo(D, 0);
    expect(T).toBeGreaterThan(0);
  });

  it('produces position monotonically non-decreasing', () => {
    const profile = generateTrapezoidal({ distance_mm: 50, accelLimit_mm_s2: 500, samples: 200 });
    for (let i = 1; i < profile.pos_mm.length; i++) {
      expect(profile.pos_mm[i]).toBeGreaterThanOrEqual(profile.pos_mm[i - 1] - 1e-6);
    }
  });
});

describe('S-curve motion profile', () => {
  it('boundary conditions: pos(0)=0, pos(T)=D, vel(0)=vel(T)=0, accel(0)=accel(T)=0', () => {
    const profile = generateSCurve({ distance_mm: 100, jerkLimit_mm_s3: 50000, samples: 500 });
    const N = profile.pos_mm.length;
    expect(profile.pos_mm[0]).toBeCloseTo(0, 6);
    expect(profile.pos_mm[N - 1]).toBeCloseTo(100, 0);
    expect(profile.vel_mm_s[0]).toBeCloseTo(0, 6);
    expect(profile.vel_mm_s[N - 1]).toBeCloseTo(0, 0);
    expect(profile.accel_mm_s2[0]).toBeCloseTo(0, 6);
    expect(profile.accel_mm_s2[N - 1]).toBeCloseTo(0, 0);
  });

  it('peak jerk magnitude does not exceed limit', () => {
    const J = 50000;
    const profile = generateSCurve({ distance_mm: 100, jerkLimit_mm_s3: J, samples: 500 });
    const peakJerk = Math.max(...profile.jerk_mm_s3.map(Math.abs));
    expect(peakJerk).toBeLessThanOrEqual(J * 1.05);
  });

  it('integrates to correct distance', () => {
    const D = 80;
    const profile = generateSCurve({ distance_mm: D, jerkLimit_mm_s3: 40000, samples: 500 });
    expect(profile.pos_mm[profile.pos_mm.length - 1]).toBeCloseTo(D, 0);
  });
});
