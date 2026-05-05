export type MotionTrace = {
  time_s: number[];
  pos_mm: number[];
  vel_mm_s: number[];
  accel_mm_s2: number[];
  jerk_mm_s3: number[];
  T_total_s: number;
};

export function generateTrapezoidal(opts: {
  distance_mm: number;
  accelLimit_mm_s2: number;
  samples: number;
}): MotionTrace {
  const { distance_mm: D, accelLimit_mm_s2: a, samples } = opts;
  const T_acc = Math.sqrt(D / (2 * a));
  const peakVel = a * T_acc;
  const T_total = 3 * T_acc;

  const time_s = new Array<number>(samples);
  const pos_mm = new Array<number>(samples);
  const vel_mm_s = new Array<number>(samples);
  const accel_mm_s2 = new Array<number>(samples);
  const jerk_mm_s3 = new Array<number>(samples).fill(0);
  const dt = T_total / (samples - 1);

  for (let i = 0; i < samples; i++) {
    const t = i * dt;
    time_s[i] = t;
    if (t < T_acc) {
      pos_mm[i] = 0.5 * a * t * t;
      vel_mm_s[i] = a * t;
      accel_mm_s2[i] = a;
    } else if (t < 2 * T_acc) {
      const dt2 = t - T_acc;
      pos_mm[i] = 0.5 * a * T_acc * T_acc + peakVel * dt2;
      vel_mm_s[i] = peakVel;
      accel_mm_s2[i] = 0;
    } else {
      const dt3 = t - 2 * T_acc;
      pos_mm[i] = 0.5 * a * T_acc * T_acc + peakVel * T_acc + peakVel * dt3 - 0.5 * a * dt3 * dt3;
      vel_mm_s[i] = peakVel - a * dt3;
      accel_mm_s2[i] = -a;
    }
  }

  for (let i = 1; i < samples; i++) {
    jerk_mm_s3[i] = (accel_mm_s2[i] - accel_mm_s2[i - 1]) / dt;
  }

  return { time_s, pos_mm, vel_mm_s, accel_mm_s2, jerk_mm_s3, T_total_s: T_total };
}
