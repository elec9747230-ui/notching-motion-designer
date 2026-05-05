export type Material = 'cathode_NCM' | 'cathode_LFP' | 'anode' | 'Cu_foil' | 'Al_foil';

export type LineSpec = {
  targetCPM: number;
  sheetThickness_mm: number;
  sheetWidth_mm: number;
  notchPitch_mm: number;
  material: Material;
  tensionSetpoint_uw_N: number;
  tensionSetpoint_rw_N: number;
};

export type CamProfile =
  | { kind: 'parametric'; type: 'modified-sine' | '60-180-120'; params: Record<string, number> }
  | { kind: 'csv'; lift_mm_byAngle: Array<{ angle_deg: number; lift_mm: number }> };

export type DancerSpec = {
  maxStroke_mm: number;
  wrapCount: number;
};

export type MachineSpec = {
  press: {
    cam: CamProfile;
    strokeLength_mm: number;
    sheetClearance_mm: number;
  };
  feed: { rollDiameter_mm: number };
  unwinder: { coreDiameter_mm: number; maxRollDiameter_mm: number };
  rewinder: { coreDiameter_mm: number; maxRollDiameter_mm: number };
  uwDancer: DancerSpec;
  rwDancer: DancerSpec;
};

export type FeedMotionConfig = {
  profile: 'trapezoidal' | 's-curve';
  accelLimit_mm_s2?: number;
  jerkLimit_mm_s3?: number;
};

export type Project = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  line: LineSpec;
  machine: MachineSpec;
  feedMotion: FeedMotionConfig;
  notes: string;
};

export type WarningCode =
  | 'CPM_FAIL' | 'FEED_WINDOW_ZERO' | 'JERK_EXCEED'
  | 'DANCER_STROKE_EXCEED_UW' | 'DANCER_STROKE_EXCEED_RW'
  | 'CAM_INVALID' | 'INPUT_MISSING';

export type Warning = {
  severity: 'error' | 'warning' | 'info';
  code: WarningCode;
  message_ko: string;
  context?: Record<string, number>;
};

export type DancerResult = {
  requiredStroke_mm: number;
  maxStroke_mm: number;
  pass: boolean;
  peakVel_mm_s: number;
  peakAccel_mm_s2: number;
  peakJerk_mm_s3: number;
  requiredForce_N: number;
  trace: {
    time_s: number[];
    pos_mm: number[];
    vel_mm_s: number[];
    accel_mm_s2: number[];
  };
};

export type SimResult = {
  pass: boolean;
  warnings: Warning[];
  cpm: { achieved: number; target: number; pass: boolean };
  feedWindow: { occupancy_pct: number; available_ms: number; required_ms: number; pass: boolean };
  feed: { peakVel_mm_s: number; peakAccel_mm_s2: number; peakJerk_mm_s3: number };
  press: { peakSlideVel_mm_s: number; peakSlideAccel_mm_s2: number };
  uwDancer: DancerResult;
  rwDancer: DancerResult;
  uwLine: { avgVel_mm_s: number; tensionSetpoint_N: number };
  rwLine: { avgVel_mm_s: number; tensionSetpoint_N: number };
  traces: {
    time_s: number[];
    mainShaftAngle_deg: number[];
    pressLift_mm: number[];
    feedPos_mm: number[];
    feedVel_mm_s: number[];
    feedAccel_mm_s2: number[];
    feedJerk_mm_s3: number[];
  };
};

export type MaterialProps = {
  unitMass_g_m2: number;
  frictionCoeff: number;
  jerkLimit_mm_s3: number;
  defaultAccelLimit_mm_s2: number;
};
