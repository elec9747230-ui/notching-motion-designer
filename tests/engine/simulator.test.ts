import { describe, it, expect } from 'vitest';
import { runSimulation } from '../../src/engine/simulator';
import type { Project } from '../../src/types';

const sampleProject: Project = {
  id: 'p1',
  name: 'sample',
  createdAt: '2026-05-05T00:00:00Z',
  updatedAt: '2026-05-05T00:00:00Z',
  notes: '',
  line: {
    targetCPM: 60,
    sheetThickness_mm: 0.1,
    sheetWidth_mm: 200,
    notchPitch_mm: 50,
    material: 'cathode_NCM',
    tensionSetpoint_uw_N: 20,
    tensionSetpoint_rw_N: 20,
  },
  machine: {
    press: {
      cam: { kind: 'parametric', type: '60-180-120', params: { stroke_mm: 40 } },
      strokeLength_mm: 40,
      sheetClearance_mm: 5,
    },
    feed: { rollDiameter_mm: 80 },
    unwinder: { coreDiameter_mm: 80, maxRollDiameter_mm: 600 },
    rewinder: { coreDiameter_mm: 80, maxRollDiameter_mm: 600 },
    uwDancer: { maxStroke_mm: 200, wrapCount: 1 },
    rwDancer: { maxStroke_mm: 200, wrapCount: 1 },
  },
  feedMotion: { profile: 's-curve' },
};

describe('simulator integration', () => {
  it('produces a SimResult with all top-level fields populated', () => {
    const result = runSimulation(sampleProject);
    expect(result.cpm.target).toBe(60);
    expect(result.feedWindow.available_ms).toBeGreaterThan(0);
    expect(result.feed.peakVel_mm_s).toBeGreaterThan(0);
    expect(result.uwDancer.requiredStroke_mm).toBeGreaterThan(0);
    expect(result.rwDancer.requiredStroke_mm).toBeGreaterThan(0);
    expect(result.traces.time_s.length).toBeGreaterThan(0);
  });

  it('FAIL when feed required time > available window', () => {
    const tightProject: Project = { ...sampleProject, line: { ...sampleProject.line, targetCPM: 600 } };
    const result = runSimulation(tightProject);
    expect(result.feedWindow.pass).toBe(false);
    expect(result.pass).toBe(false);
  });

  it('emits FEED_WINDOW_ZERO warning when cam keeps slide engaged below clearance', () => {
    const stuckProject: Project = {
      ...sampleProject,
      machine: {
        ...sampleProject.machine,
        press: {
          ...sampleProject.machine.press,
          // Slide stays at lift = 0 (engaged at sheet) for the entire cycle → no feed window.
          cam: { kind: 'csv', lift_mm_byAngle: [{ angle_deg: 0, lift_mm: 0 }, { angle_deg: 360, lift_mm: 0 }] },
        },
      },
    };
    const result = runSimulation(stuckProject);
    expect(result.warnings.some((w) => w.code === 'FEED_WINDOW_ZERO')).toBe(true);
    expect(result.pass).toBe(false);
  });

  it('engine never throws on degenerate inputs', () => {
    const broken: Project = { ...sampleProject, line: { ...sampleProject.line, targetCPM: 0.0001 } };
    expect(() => runSimulation(broken)).not.toThrow();
  });
});
