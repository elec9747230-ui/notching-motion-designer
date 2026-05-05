import { describe, it, expect, beforeEach } from 'vitest';
import { ProjectStore } from '../../src/storage/projectStore';
import type { Project } from '../../src/types';

const sample: Project = {
  id: 'p1',
  name: 'sample',
  createdAt: '2026-05-05T00:00:00Z',
  updatedAt: '2026-05-05T00:00:00Z',
  notes: '',
  line: {
    targetCPM: 60, sheetThickness_mm: 0.1, sheetWidth_mm: 200, notchPitch_mm: 50,
    material: 'cathode_NCM', tensionSetpoint_uw_N: 20, tensionSetpoint_rw_N: 20,
  },
  machine: {
    press: { cam: { kind: 'parametric', type: '60-180-120', params: { stroke_mm: 40 } }, strokeLength_mm: 40, sheetClearance_mm: 5 },
    feed: { rollDiameter_mm: 80 },
    unwinder: { coreDiameter_mm: 80, maxRollDiameter_mm: 600 },
    rewinder: { coreDiameter_mm: 80, maxRollDiameter_mm: 600 },
    uwDancer: { maxStroke_mm: 200, wrapCount: 1 },
    rwDancer: { maxStroke_mm: 200, wrapCount: 1 },
  },
  feedMotion: { profile: 's-curve' },
};

describe('ProjectStore', () => {
  beforeEach(() => { localStorage.clear(); });

  it('save and list returns the saved project', () => {
    const store = new ProjectStore();
    store.save(sample);
    const list = store.list();
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe('p1');
  });

  it('load returns null for unknown id', () => {
    const store = new ProjectStore();
    expect(store.load('nonexistent')).toBeNull();
  });

  it('remove deletes a project', () => {
    const store = new ProjectStore();
    store.save(sample);
    store.remove('p1');
    expect(store.list()).toHaveLength(0);
  });

  it('save updates existing project (no duplicates)', () => {
    const store = new ProjectStore();
    store.save(sample);
    store.save({ ...sample, name: 'renamed' });
    const list = store.list();
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe('renamed');
  });
});
