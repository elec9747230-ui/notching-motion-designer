import type { CamProfile } from '../types';

function modifiedSine(angle_deg: number, stroke_mm: number): number {
  const a = ((angle_deg % 360) + 360) % 360;
  return 0.5 * stroke_mm * (1 - Math.cos((a * Math.PI) / 180));
}

function dwell60_180_120(angle_deg: number, stroke_mm: number): number {
  const a = ((angle_deg % 360) + 360) % 360;
  if (a < 60) {
    return 0.5 * stroke_mm * (1 - Math.cos((a / 60) * Math.PI));
  } else if (a < 240) {
    return stroke_mm;
  } else {
    const phase = (a - 240) / 120;
    return 0.5 * stroke_mm * (1 + Math.cos(phase * Math.PI));
  }
}

export function evaluateParametricCam(cam: CamProfile, angle_deg: number): number {
  if (cam.kind !== 'parametric') {
    throw new Error('evaluateParametricCam: cam must be parametric kind');
  }
  const stroke = cam.params.stroke_mm ?? 0;
  switch (cam.type) {
    case 'modified-sine':
      return modifiedSine(angle_deg, stroke);
    case '60-180-120':
      return dwell60_180_120(angle_deg, stroke);
  }
}
