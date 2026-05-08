import type { CamProfile } from '../types';
import { evaluateCam } from './camProfile';

export type FeedWindow = {
  windowFound: boolean;
  windowStart_deg: number;
  windowEnd_deg: number;
  available_ms: number;
};

export function extractFeedWindow(
  cam: CamProfile,
  sheetClearance_mm: number,
  targetCPM: number,
  samples: number,
): FeedWindow {
  const T_cycle_ms = (60 / targetCPM) * 1000;
  const open = new Array<boolean>(samples);
  for (let i = 0; i < samples; i++) {
    const angle = (i / samples) * 360;
    // Feed window opens when slide is retracted above clearance (sheet has room to feed).
    open[i] = evaluateCam(cam, angle) > sheetClearance_mm;
  }

  const n = samples;
  let bestLen = 0;
  let bestStart = -1;
  let curLen = 0;
  let curStart = -1;
  for (let i = 0; i < 2 * n; i++) {
    const idx = i % n;
    if (open[idx]) {
      if (curLen === 0) curStart = idx;
      curLen++;
      if (curLen > bestLen && curLen <= n) {
        bestLen = curLen;
        bestStart = curStart;
      }
    } else {
      curLen = 0;
    }
  }

  if (bestLen === 0) {
    return { windowFound: false, windowStart_deg: 0, windowEnd_deg: 0, available_ms: 0 };
  }

  const windowStart_deg = (bestStart / n) * 360;
  const windowEnd_deg = (((bestStart + bestLen) % n) / n) * 360;
  const available_ms = (bestLen / n) * T_cycle_ms;

  return { windowFound: true, windowStart_deg, windowEnd_deg, available_ms };
}
