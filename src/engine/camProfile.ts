import type { CamProfile } from '../types';
import { evaluateParametricCam } from '../library/camPresets';

function wrap360(angle_deg: number): number {
  return ((angle_deg % 360) + 360) % 360;
}

function interpCsv(points: Array<{ angle_deg: number; lift_mm: number }>, angle_deg: number): number {
  if (points.length === 0) return 0;
  if (points.length === 1) return points[0].lift_mm;
  const sorted = [...points].sort((a, b) => a.angle_deg - b.angle_deg);
  const a = wrap360(angle_deg);
  for (let i = 0; i < sorted.length - 1; i++) {
    const p0 = sorted[i];
    const p1 = sorted[i + 1];
    if (a >= p0.angle_deg && a <= p1.angle_deg) {
      const t = (a - p0.angle_deg) / (p1.angle_deg - p0.angle_deg);
      return p0.lift_mm + t * (p1.lift_mm - p0.lift_mm);
    }
  }
  const last = sorted[sorted.length - 1];
  const first = sorted[0];
  if (a > last.angle_deg) {
    const span = 360 - last.angle_deg + first.angle_deg;
    const t = (a - last.angle_deg) / span;
    return last.lift_mm + t * (first.lift_mm - last.lift_mm);
  }
  return first.lift_mm;
}

export function evaluateCam(cam: CamProfile, angle_deg: number): number {
  if (cam.kind === 'parametric') {
    return evaluateParametricCam(cam, angle_deg);
  }
  return interpCsv(cam.lift_mm_byAngle, angle_deg);
}
