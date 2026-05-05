import type { Project, SimResult, Warning } from '../types';
import { generateMainShaftAxis } from './mainShaft';
import { evaluateCam } from './camProfile';
import { extractFeedWindow } from './feedWindow';
import { generateTrapezoidal, generateSCurve, type MotionTrace } from './motionProfile';
import { computeDancerTrace } from './dancerModel';
import { getMaterialProps } from '../library/materials';

const N_SAMPLES = 1000;

export function runSimulation(project: Project): SimResult {
  const warnings: Warning[] = [];
  const { line, machine, feedMotion } = project;
  const matProps = getMaterialProps(line.material);

  const main = generateMainShaftAxis({ targetCPM: line.targetCPM, samples: N_SAMPLES });
  const T_cycle_s = main.cycleTime_s;

  const pressLift_mm = main.angle_deg.map((a) => evaluateCam(machine.press.cam, a));

  const feedWin = extractFeedWindow(machine.press.cam, machine.press.sheetClearance_mm, line.targetCPM, N_SAMPLES);
  const feedWindowPass = feedWin.windowFound && feedWin.available_ms > 0;
  if (!feedWin.windowFound) {
    warnings.push({
      severity: 'error',
      code: 'FEED_WINDOW_ZERO',
      message_ko: '피드 윈도우가 없습니다. 캠 곡선 또는 시트 클리어런스를 확인하세요.',
    });
  }

  const D = line.notchPitch_mm;
  const accelLim = feedMotion.accelLimit_mm_s2 ?? matProps.defaultAccelLimit_mm_s2;
  const jerkLim = feedMotion.jerkLimit_mm_s3 ?? matProps.jerkLimit_mm_s3;
  const motion: MotionTrace = feedMotion.profile === 'trapezoidal'
    ? generateTrapezoidal({ distance_mm: D, accelLimit_mm_s2: accelLim, samples: N_SAMPLES })
    : generateSCurve({ distance_mm: D, jerkLimit_mm_s3: jerkLim, samples: N_SAMPLES });

  const required_ms = motion.T_total_s * 1000;
  const occupancy_pct = feedWin.available_ms > 0 ? (required_ms / feedWin.available_ms) * 100 : 100;
  const cpmPass = required_ms <= feedWin.available_ms;
  if (!cpmPass) {
    warnings.push({
      severity: 'error',
      code: 'CPM_FAIL',
      message_ko: `요구 인덱싱 시간(${required_ms.toFixed(1)}ms)이 가용 윈도우(${feedWin.available_ms.toFixed(1)}ms)를 초과합니다.`,
      context: { required_ms, available_ms: feedWin.available_ms },
    });
  }

  const peakJerkAbs = Math.max(...motion.jerk_mm_s3.map(Math.abs));
  if (peakJerkAbs > matProps.jerkLimit_mm_s3) {
    warnings.push({
      severity: 'warning',
      code: 'JERK_EXCEED',
      message_ko: `피크 jerk(${peakJerkAbs.toFixed(0)} mm/s³)가 재료 한계(${matProps.jerkLimit_mm_s3} mm/s³)를 초과합니다.`,
      context: { peak: peakJerkAbs, limit: matProps.jerkLimit_mm_s3 },
    });
  }

  const feedPos_mm = new Array<number>(N_SAMPLES).fill(0);
  const feedVel_mm_s = new Array<number>(N_SAMPLES).fill(0);
  const feedAccel_mm_s2 = new Array<number>(N_SAMPLES).fill(0);
  const feedJerk_mm_s3 = new Array<number>(N_SAMPLES).fill(0);
  if (feedWin.windowFound) {
    const dt_main = T_cycle_s / (N_SAMPLES - 1);
    const t_start_s = (feedWin.windowStart_deg / 360) * T_cycle_s;
    for (let i = 0; i < N_SAMPLES; i++) {
      const t_main = i * dt_main;
      const t_feed = t_main - t_start_s;
      if (t_feed >= 0 && t_feed <= motion.T_total_s) {
        const idxF = (t_feed / motion.T_total_s) * (N_SAMPLES - 1);
        const i0 = Math.floor(idxF);
        const i1 = Math.min(i0 + 1, N_SAMPLES - 1);
        const frac = idxF - i0;
        feedPos_mm[i] = motion.pos_mm[i0] + frac * (motion.pos_mm[i1] - motion.pos_mm[i0]);
        feedVel_mm_s[i] = motion.vel_mm_s[i0] + frac * (motion.vel_mm_s[i1] - motion.vel_mm_s[i0]);
        feedAccel_mm_s2[i] = motion.accel_mm_s2[i0] + frac * (motion.accel_mm_s2[i1] - motion.accel_mm_s2[i0]);
        feedJerk_mm_s3[i] = motion.jerk_mm_s3[i0] + frac * (motion.jerk_mm_s3[i1] - motion.jerk_mm_s3[i0]);
      } else if (t_feed > motion.T_total_s) {
        feedPos_mm[i] = D;
      }
    }
  }

  const v_line_avg = D / T_cycle_s;
  const v_uw = new Array<number>(N_SAMPLES).fill(v_line_avg);
  const v_rw = new Array<number>(N_SAMPLES).fill(v_line_avg);

  const uwDancer = computeDancerTrace({
    time_s: main.time_s,
    v_in_mm_s: v_uw,
    v_out_mm_s: feedVel_mm_s,
    wrapCount: machine.uwDancer.wrapCount,
    maxStroke_mm: machine.uwDancer.maxStroke_mm,
    tensionSetpoint_N: line.tensionSetpoint_uw_N,
  });
  const rwDancer = computeDancerTrace({
    time_s: main.time_s,
    v_in_mm_s: feedVel_mm_s,
    v_out_mm_s: v_rw,
    wrapCount: machine.rwDancer.wrapCount,
    maxStroke_mm: machine.rwDancer.maxStroke_mm,
    tensionSetpoint_N: line.tensionSetpoint_rw_N,
  });
  if (!uwDancer.pass) {
    warnings.push({
      severity: 'error',
      code: 'DANCER_STROKE_EXCEED_UW',
      message_ko: `UW 댄서 요구 행정(${uwDancer.requiredStroke_mm.toFixed(1)}mm) > 한계(${uwDancer.maxStroke_mm}mm)`,
    });
  }
  if (!rwDancer.pass) {
    warnings.push({
      severity: 'error',
      code: 'DANCER_STROKE_EXCEED_RW',
      message_ko: `RW 댄서 요구 행정(${rwDancer.requiredStroke_mm.toFixed(1)}mm) > 한계(${rwDancer.maxStroke_mm}mm)`,
    });
  }

  const dt_main = T_cycle_s / (N_SAMPLES - 1);
  let peakSlideVel = 0;
  for (let i = 1; i < N_SAMPLES; i++) {
    const v = (pressLift_mm[i] - pressLift_mm[i - 1]) / dt_main;
    if (Math.abs(v) > peakSlideVel) peakSlideVel = Math.abs(v);
  }

  const overallPass = feedWindowPass && cpmPass && uwDancer.pass && rwDancer.pass;

  return {
    pass: overallPass,
    warnings,
    cpm: { achieved: line.targetCPM, target: line.targetCPM, pass: cpmPass },
    feedWindow: {
      occupancy_pct,
      available_ms: feedWin.available_ms,
      required_ms,
      pass: feedWindowPass && cpmPass,
    },
    feed: {
      peakVel_mm_s: Math.max(...motion.vel_mm_s),
      peakAccel_mm_s2: Math.max(...motion.accel_mm_s2.map(Math.abs)),
      peakJerk_mm_s3: peakJerkAbs,
    },
    press: { peakSlideVel_mm_s: peakSlideVel, peakSlideAccel_mm_s2: 0 },
    uwDancer,
    rwDancer,
    uwLine: { avgVel_mm_s: v_line_avg, tensionSetpoint_N: line.tensionSetpoint_uw_N },
    rwLine: { avgVel_mm_s: v_line_avg, tensionSetpoint_N: line.tensionSetpoint_rw_N },
    traces: {
      time_s: main.time_s,
      mainShaftAngle_deg: main.angle_deg,
      pressLift_mm,
      feedPos_mm,
      feedVel_mm_s,
      feedAccel_mm_s2,
      feedJerk_mm_s3,
    },
  };
}
