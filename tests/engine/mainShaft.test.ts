import { describe, it, expect } from 'vitest';
import { generateMainShaftAxis } from '../../src/engine/mainShaft';

describe('mainShaft', () => {
  it('produces N samples with cycle time T_cycle = 60/CPM', () => {
    const axis = generateMainShaftAxis({ targetCPM: 120, samples: 100 });
    expect(axis.time_s.length).toBe(100);
    expect(axis.angle_deg.length).toBe(100);
    expect(axis.cycleTime_s).toBeCloseTo(0.5, 6);
  });

  it('time and angle arrays span one full cycle', () => {
    const axis = generateMainShaftAxis({ targetCPM: 60, samples: 11 });
    expect(axis.time_s[0]).toBe(0);
    expect(axis.time_s[10]).toBeCloseTo(1.0, 6);
    expect(axis.angle_deg[0]).toBe(0);
    expect(axis.angle_deg[10]).toBeCloseTo(360, 3);
  });

  it('angle progresses linearly with time', () => {
    const axis = generateMainShaftAxis({ targetCPM: 60, samples: 5 });
    expect(axis.angle_deg[1]).toBeCloseTo(90, 3);
    expect(axis.angle_deg[2]).toBeCloseTo(180, 3);
  });
});
