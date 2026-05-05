import type { DancerResult } from '../types';

export function computeDancerTrace(opts: {
  time_s: number[];
  v_in_mm_s: number[];
  v_out_mm_s: number[];
  wrapCount: number;
  maxStroke_mm: number;
  tensionSetpoint_N: number;
}): DancerResult {
  const { time_s, v_in_mm_s, v_out_mm_s, wrapCount, maxStroke_mm, tensionSetpoint_N } = opts;
  const N = time_s.length;

  const vel_mm_s = new Array<number>(N);
  for (let i = 0; i < N; i++) {
    vel_mm_s[i] = (v_in_mm_s[i] - v_out_mm_s[i]) / (2 * wrapCount);
  }

  const pos_raw = new Array<number>(N);
  pos_raw[0] = 0;
  for (let i = 1; i < N; i++) {
    const dt = time_s[i] - time_s[i - 1];
    pos_raw[i] = pos_raw[i - 1] + 0.5 * (vel_mm_s[i - 1] + vel_mm_s[i]) * dt;
  }
  const minPos = Math.min(...pos_raw);
  const maxPos = Math.max(...pos_raw);
  const requiredStroke_mm = maxPos - minPos;

  const offset = maxStroke_mm / 2 - (minPos + maxPos) / 2;
  const pos_mm = pos_raw.map((p) => p + offset);

  const accel_mm_s2 = new Array<number>(N);
  accel_mm_s2[0] = 0;
  for (let i = 1; i < N; i++) {
    const dt = time_s[i] - time_s[i - 1];
    accel_mm_s2[i] = (vel_mm_s[i] - vel_mm_s[i - 1]) / dt;
  }

  const peakJerk_mm_s3 = (() => {
    let peak = 0;
    for (let i = 1; i < N; i++) {
      const dt = time_s[i] - time_s[i - 1];
      const j = Math.abs((accel_mm_s2[i] - accel_mm_s2[i - 1]) / dt);
      if (j > peak) peak = j;
    }
    return peak;
  })();

  return {
    requiredStroke_mm,
    maxStroke_mm,
    pass: requiredStroke_mm <= maxStroke_mm,
    peakVel_mm_s: Math.max(...vel_mm_s.map(Math.abs)),
    peakAccel_mm_s2: Math.max(...accel_mm_s2.map(Math.abs)),
    peakJerk_mm_s3,
    requiredForce_N: 2 * wrapCount * tensionSetpoint_N,
    trace: { time_s: [...time_s], pos_mm, vel_mm_s, accel_mm_s2 },
  };
}
