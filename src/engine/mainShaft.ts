export type MainShaftAxis = {
  time_s: number[];
  angle_deg: number[];
  cycleTime_s: number;
};

export function generateMainShaftAxis(opts: { targetCPM: number; samples: number }): MainShaftAxis {
  const { targetCPM, samples } = opts;
  const cycleTime_s = 60 / targetCPM;
  const time_s = new Array<number>(samples);
  const angle_deg = new Array<number>(samples);
  const dt = cycleTime_s / (samples - 1);
  for (let i = 0; i < samples; i++) {
    time_s[i] = i * dt;
    angle_deg[i] = (time_s[i] / cycleTime_s) * 360;
  }
  return { time_s, angle_deg, cycleTime_s };
}
