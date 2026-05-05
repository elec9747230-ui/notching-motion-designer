import { create } from 'zustand';
import type { Project, SimResult } from '../types';

const DEFAULT_PROJECT: Project = {
  id: crypto.randomUUID(),
  name: '새 프로젝트',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  notes: '',
  line: {
    targetCPM: 100,
    sheetThickness_mm: 0.15,
    sheetWidth_mm: 250,
    notchPitch_mm: 60,
    material: 'cathode_NCM',
    tensionSetpoint_uw_N: 30,
    tensionSetpoint_rw_N: 30,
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

type AppState = {
  project: Project;
  result: SimResult | null;
  setProject: (p: Project) => void;
  patchProject: (patch: (p: Project) => Project) => void;
  setResult: (r: SimResult | null) => void;
};

export const useAppStore = create<AppState>((set) => ({
  project: DEFAULT_PROJECT,
  result: null,
  setProject: (p) => set({ project: p }),
  patchProject: (patch) => set((s) => ({ project: { ...patch(s.project), updatedAt: new Date().toISOString() } })),
  setResult: (r) => set({ result: r }),
}));
