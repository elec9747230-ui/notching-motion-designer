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

export function generateSCurve(opts: {
  distance_mm: number;
  jerkLimit_mm_s3: number;
  samples: number;
}): MotionTrace {
  const { distance_mm: D, jerkLimit_mm_s3: J, samples } = opts;

  // Triangular jerk profile:
  //   phase 1 [0, T_j]:        j = +J  (a ramps 0 -> J*T_j)
  //   phase 2 [T_j, 3*T_j]:    j = -J  (a ramps J*T_j -> -J*T_j; v peaks at 2*T_j)
  //   phase 3 [3*T_j, 4*T_j]:  j = +J  (a ramps -J*T_j -> 0)
  // Total displacement = 2 * J * T_j^3, so T_j = cbrt(D / (2*J)).
  const T_j = Math.cbrt(D / (2 * J));
  const T_total = 4 * T_j;

  // Analytic piecewise values at the three phase endpoints (start of phase 2, 3, 4).
  // End of phase 1 (t = T_j):
  const a1 = J * T_j;
  const v1 = 0.5 * J * T_j * T_j;
  const p1 = (1 / 6) * J * T_j * T_j * T_j;
  // End of phase 2 (t = 3*T_j): a back to -J*T_j, v peaks then decreases to v1, p advances.
  // Integrate a(t) = a1 - J*(t - T_j) over [T_j, 3*T_j]:
  //   v at 3*T_j = v1 + a1*(2*T_j) - 0.5*J*(2*T_j)^2 = v1 + 2*J*T_j^2 - 2*J*T_j^2 = v1
  // Wait — that gives v back to v1, not symmetric. Recompute carefully.
  // Actually v(2*T_j) (peak) = v1 + a1*T_j - 0.5*J*T_j^2 = 0.5*J*T_j^2 + J*T_j^2 - 0.5*J*T_j^2 = J*T_j^2
  // v(3*T_j) = v1 + a1*(2T_j) - 0.5*J*(2T_j)^2 = 0.5*J*T_j^2 + 2*J*T_j^2 - 2*J*T_j^2 = 0.5*J*T_j^2 = v1
  const a2 = -a1; // -J*T_j
  const v2 = v1;  // by symmetry of triangular accel profile
  // p at 3*T_j = p1 + integral over [T_j, 3*T_j] of v(t) dt.
  // v(t) for t in [T_j, 3*T_j]: v(t) = v1 + a1*(t-T_j) - 0.5*J*(t-T_j)^2.
  // ∫₀^{2T_j} (v1 + a1*s - 0.5*J*s^2) ds = v1*2T_j + 0.5*a1*(2T_j)^2 - (J/6)*(2T_j)^3
  //   = J*T_j^3 + 2*J*T_j^3 - (4/3)*J*T_j^3 = (5/3)*J*T_j^3
  const p2 = p1 + (5 / 3) * J * T_j * T_j * T_j;

  const time_s = new Array<number>(samples);
  const pos_mm = new Array<number>(samples);
  const vel_mm_s = new Array<number>(samples);
  const accel_mm_s2 = new Array<number>(samples);
  const jerk_mm_s3 = new Array<number>(samples);
  const dt = T_total / (samples - 1);

  for (let i = 0; i < samples; i++) {
    const t = i * dt;
    time_s[i] = t;
    if (t <= T_j) {
      jerk_mm_s3[i] = J;
      accel_mm_s2[i] = J * t;
      vel_mm_s[i] = 0.5 * J * t * t;
      pos_mm[i] = (1 / 6) * J * t * t * t;
    } else if (t <= 3 * T_j) {
      const s = t - T_j;
      jerk_mm_s3[i] = -J;
      accel_mm_s2[i] = a1 - J * s;
      vel_mm_s[i] = v1 + a1 * s - 0.5 * J * s * s;
      pos_mm[i] = p1 + v1 * s + 0.5 * a1 * s * s - (1 / 6) * J * s * s * s;
    } else {
      const s = t - 3 * T_j;
      jerk_mm_s3[i] = J;
      accel_mm_s2[i] = a2 + J * s;
      vel_mm_s[i] = v2 + a2 * s + 0.5 * J * s * s;
      pos_mm[i] = p2 + v2 * s + 0.5 * a2 * s * s + (1 / 6) * J * s * s * s;
    }
  }

  // Clamp endpoints for numerical cleanliness.
  accel_mm_s2[samples - 1] = 0;
  vel_mm_s[samples - 1] = 0;
  pos_mm[samples - 1] = D;

  return { time_s, pos_mm, vel_mm_s, accel_mm_s2, jerk_mm_s3, T_total_s: T_total };
}
