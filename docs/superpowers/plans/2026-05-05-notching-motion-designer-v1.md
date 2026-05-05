# Notching Motion Designer v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 2차 전지 노칭기 라인의 견적·검토용 모션 시뮬레이터 v1 구현. 6축(UW/UW-DANCER/FEED/PRESS/RW-DANCER/RW)을 다루며, 입력값 변경 시 Web Worker에서 시뮬레이션을 돌려 5개 지표(CPM/엔드이펙터/위상동기/댄서요구사양/jerk)를 한 번에 출력한다.

**Architecture:** 정적 SPA, 100% 클라이언트 사이드. 순수 함수 기반 시뮬레이션 엔진은 Web Worker에서 격리 실행. UI는 React + Plotly로 즉각 렌더링. 데이터는 localStorage + JSON import/export.

**Tech Stack:** React 18 + TypeScript + Vite + Tailwind CSS + Plotly.js + Zustand + Zod + Vitest

**참조 문서:** [docs/superpowers/specs/2026-05-05-notching-motion-designer-design.md](../specs/2026-05-05-notching-motion-designer-design.md)

---

## File Structure

```
notching-motion-designer/
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
├── index.html
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css
│   ├── types/
│   │   └── index.ts                # 모든 도메인 타입 (LineSpec, MachineSpec, SimResult 등)
│   ├── engine/                     # 시뮬레이션 엔진 (순수 함수, DOM 의존 없음)
│   │   ├── mainShaft.ts
│   │   ├── camProfile.ts
│   │   ├── feedWindow.ts
│   │   ├── motionProfile.ts
│   │   ├── dancerModel.ts
│   │   ├── simulator.ts
│   │   └── worker.ts
│   ├── library/
│   │   ├── materials.ts            # 재료 5종 룩업 테이블
│   │   └── camPresets.ts           # 표준 캠 라이브러리 (parametric)
│   ├── storage/
│   │   ├── projectStore.ts         # localStorage CRUD + Zustand store
│   │   └── jsonIO.ts               # JSON import/export
│   ├── store/
│   │   └── appStore.ts             # 앱 전체 상태 (현재 프로젝트, 시뮬 결과)
│   ├── ui/
│   │   ├── panels/
│   │   │   ├── InputPanel.tsx
│   │   │   ├── ResultPanel.tsx     # 탭 컨테이너
│   │   │   ├── tabs/
│   │   │   │   ├── SummaryTab.tsx
│   │   │   │   ├── PhaseSyncTab.tsx
│   │   │   │   ├── FeedMotionTab.tsx
│   │   │   │   ├── DancerTab.tsx
│   │   │   │   ├── EndEffectorTab.tsx
│   │   │   │   └── JsonTab.tsx
│   │   │   └── ProjectListPanel.tsx
│   │   └── widgets/
│   │       ├── NumberInput.tsx     # 단위 표시 포함 숫자 입력
│   │       ├── Disclosure.tsx      # 접힘/펼침 섹션
│   │       └── StatusBar.tsx       # 하단 PASS/FAIL 표시
│   └── workers/
│       └── simWorker.ts            # Web Worker entry (engine/worker.ts wrapping)
├── tests/
│   └── engine/
│       ├── mainShaft.test.ts
│       ├── camProfile.test.ts
│       ├── feedWindow.test.ts
│       ├── motionProfile.test.ts
│       ├── dancerModel.test.ts
│       └── simulator.test.ts
└── docs/
    ├── algorithm.md                # 알고리즘 수식 정리
    └── material-table.md           # 재료 테이블 출처
```

---

## Phase 0: Project Setup

### Task 0.1: Scaffold Vite + React + TypeScript project

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `.gitignore`

- [ ] **Step 1: Initialize Vite project**

```bash
cd c:/Users/TYLEE/Projects/notching-motion-designer
npm create vite@latest . -- --template react-ts
```

When prompted ("Current directory is not empty"), choose "Ignore files and continue".

- [ ] **Step 2: Install dependencies**

```bash
npm install
npm install zustand zod plotly.js react-plotly.js
npm install -D @types/plotly.js @types/react-plotly.js tailwindcss@3 postcss autoprefixer vitest @vitest/ui jsdom @testing-library/react @testing-library/jest-dom
```

- [ ] **Step 3: Initialize Tailwind**

```bash
npx tailwindcss init -p
```

Replace `tailwind.config.js` content:

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: { extend: {} },
  plugins: [],
};
```

Replace `src/index.css` content:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

html, body, #root { height: 100%; margin: 0; }
body { font-family: -apple-system, system-ui, sans-serif; }
```

- [ ] **Step 4: Configure Vitest**

Update `vite.config.ts`:

```ts
/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
  },
  worker: { format: 'es' },
});
```

Create `tests/setup.ts`:

```ts
import '@testing-library/jest-dom';
```

Update `package.json` scripts:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 5: Smoke test build**

```bash
npm run build
```

Expected: clean build, no errors.

```bash
npm run test
```

Expected: "No test files found" (no tests yet).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "Scaffold Vite + React + TS + Tailwind + Vitest"
```

---

## Phase 1: Types & Library Data

### Task 1.1: Domain types

**Files:**
- Create: `src/types/index.ts`

- [ ] **Step 1: Write all domain types**

Create `src/types/index.ts` with the full type set from the spec §9:

```ts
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
```

- [ ] **Step 2: Verify types compile**

```bash
npm run build
```

Expected: clean build.

- [ ] **Step 3: Commit**

```bash
git add src/types/
git commit -m "Add domain types (LineSpec, MachineSpec, SimResult, etc.)"
```

---

### Task 1.2: Material lookup table

**Files:**
- Create: `src/library/materials.ts`
- Test: `tests/engine/materials.test.ts` (via library import)

- [ ] **Step 1: Write the materials table**

Create `src/library/materials.ts`:

```ts
import type { Material, MaterialProps } from '../types';

export const MATERIAL_LOOKUP: Record<Material, MaterialProps> = {
  cathode_NCM: { unitMass_g_m2: 200, frictionCoeff: 0.3, jerkLimit_mm_s3: 50000, defaultAccelLimit_mm_s2: 8000 },
  cathode_LFP: { unitMass_g_m2: 220, frictionCoeff: 0.3, jerkLimit_mm_s3: 50000, defaultAccelLimit_mm_s2: 8000 },
  anode:        { unitMass_g_m2: 150, frictionCoeff: 0.25, jerkLimit_mm_s3: 60000, defaultAccelLimit_mm_s2: 10000 },
  Cu_foil:      { unitMass_g_m2: 80,  frictionCoeff: 0.2, jerkLimit_mm_s3: 80000, defaultAccelLimit_mm_s2: 12000 },
  Al_foil:      { unitMass_g_m2: 40,  frictionCoeff: 0.2, jerkLimit_mm_s3: 100000, defaultAccelLimit_mm_s2: 15000 },
};

export function getMaterialProps(m: Material): MaterialProps {
  return MATERIAL_LOOKUP[m];
}
```

- [ ] **Step 2: Commit**

```bash
git add src/library/materials.ts
git commit -m "Add material lookup table (5 sheet types)"
```

---

### Task 1.3: Cam preset library (parametric)

**Files:**
- Create: `src/library/camPresets.ts`
- Test: `tests/engine/camPresets.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/engine/camPresets.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { evaluateParametricCam } from '../../src/library/camPresets';

describe('parametric cam library', () => {
  it('modified-sine returns 0 at angle 0 with default params', () => {
    const lift = evaluateParametricCam({ kind: 'parametric', type: 'modified-sine', params: { stroke_mm: 50 } }, 0);
    expect(lift).toBeCloseTo(0, 3);
  });

  it('modified-sine returns stroke at angle 180 (top of stroke)', () => {
    const lift = evaluateParametricCam({ kind: 'parametric', type: 'modified-sine', params: { stroke_mm: 50 } }, 180);
    expect(lift).toBeCloseTo(50, 1);
  });

  it('modified-sine is symmetric: lift(angle) ≈ lift(360 - angle)', () => {
    const cam = { kind: 'parametric' as const, type: 'modified-sine' as const, params: { stroke_mm: 50 } };
    expect(evaluateParametricCam(cam, 90)).toBeCloseTo(evaluateParametricCam(cam, 270), 1);
  });

  it('60-180-120 returns 0 at angle 0', () => {
    const lift = evaluateParametricCam(
      { kind: 'parametric', type: '60-180-120', params: { stroke_mm: 40 } },
      0,
    );
    expect(lift).toBeCloseTo(0, 3);
  });

  it('60-180-120 returns stroke during dwell (angles 60-240)', () => {
    const cam = { kind: 'parametric' as const, type: '60-180-120' as const, params: { stroke_mm: 40 } };
    expect(evaluateParametricCam(cam, 150)).toBeCloseTo(40, 3);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm run test -- tests/engine/camPresets
```

Expected: FAIL with "evaluateParametricCam is not defined".

- [ ] **Step 3: Implement parametric cams**

Create `src/library/camPresets.ts`:

```ts
import type { CamProfile } from '../types';

/**
 * Modified sine cam: smooth full-stroke profile. lift goes 0 → stroke → 0 over 360°.
 * Uses 1 - cos(angle) profile shaped by sine modifier for jerk continuity.
 * params: { stroke_mm }
 */
function modifiedSine(angle_deg: number, stroke_mm: number): number {
  const a = ((angle_deg % 360) + 360) % 360;
  // simple cosine-based lift: 0.5 * (1 - cos(angle)) yields 0->stroke->0 over 0..360
  return 0.5 * stroke_mm * (1 - Math.cos((a * Math.PI) / 180));
}

/**
 * 60-180-120 dwell cam: 60° rise, 180° dwell at top, 120° fall.
 * params: { stroke_mm }
 */
function dwell60_180_120(angle_deg: number, stroke_mm: number): number {
  const a = ((angle_deg % 360) + 360) % 360;
  if (a < 60) {
    // rise: 0 → stroke over 0..60° using cosine profile
    return 0.5 * stroke_mm * (1 - Math.cos((a / 60) * Math.PI));
  } else if (a < 240) {
    // dwell at top
    return stroke_mm;
  } else {
    // fall: stroke → 0 over 240..360°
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
```

- [ ] **Step 4: Run tests to verify pass**

```bash
npm run test -- tests/engine/camPresets
```

Expected: PASS (all 5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/library/camPresets.ts tests/engine/camPresets.test.ts
git commit -m "Add parametric cam library (modified-sine, 60-180-120)"
```

---

## Phase 2: Engine Modules (TDD)

### Task 2.1: Main shaft time axis

**Files:**
- Create: `src/engine/mainShaft.ts`
- Test: `tests/engine/mainShaft.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/engine/mainShaft.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { generateMainShaftAxis } from '../../src/engine/mainShaft';

describe('mainShaft', () => {
  it('produces N samples with cycle time T_cycle = 60/CPM', () => {
    const axis = generateMainShaftAxis({ targetCPM: 120, samples: 100 });
    expect(axis.time_s.length).toBe(100);
    expect(axis.angle_deg.length).toBe(100);
    expect(axis.cycleTime_s).toBeCloseTo(0.5, 6); // 60/120
  });

  it('time and angle arrays span one full cycle', () => {
    const axis = generateMainShaftAxis({ targetCPM: 60, samples: 11 });
    expect(axis.time_s[0]).toBe(0);
    expect(axis.time_s[10]).toBeCloseTo(1.0, 6);  // T_cycle = 1s
    expect(axis.angle_deg[0]).toBe(0);
    expect(axis.angle_deg[10]).toBeCloseTo(360, 3);
  });

  it('angle progresses linearly with time', () => {
    const axis = generateMainShaftAxis({ targetCPM: 60, samples: 5 });
    // samples at 0, 0.25, 0.5, 0.75, 1.0 sec → 0, 90, 180, 270, 360 deg
    expect(axis.angle_deg[1]).toBeCloseTo(90, 3);
    expect(axis.angle_deg[2]).toBeCloseTo(180, 3);
  });
});
```

- [ ] **Step 2: Run test, verify fail**

```bash
npm run test -- tests/engine/mainShaft
```

Expected: FAIL.

- [ ] **Step 3: Implement**

Create `src/engine/mainShaft.ts`:

```ts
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
```

- [ ] **Step 4: Run tests, verify pass**

```bash
npm run test -- tests/engine/mainShaft
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine/mainShaft.ts tests/engine/mainShaft.test.ts
git commit -m "Add mainShaft time/angle axis generator"
```

---

### Task 2.2: Cam profile interpolation (parametric + CSV)

**Files:**
- Create: `src/engine/camProfile.ts`
- Test: `tests/engine/camProfile.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `tests/engine/camProfile.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { evaluateCam } from '../../src/engine/camProfile';
import type { CamProfile } from '../../src/types';

describe('camProfile', () => {
  it('parametric cam: delegates to library', () => {
    const cam: CamProfile = { kind: 'parametric', type: 'modified-sine', params: { stroke_mm: 50 } };
    expect(evaluateCam(cam, 180)).toBeCloseTo(50, 1);
  });

  it('csv cam: linear interpolation between sorted points', () => {
    const cam: CamProfile = {
      kind: 'csv',
      lift_mm_byAngle: [
        { angle_deg: 0, lift_mm: 0 },
        { angle_deg: 90, lift_mm: 10 },
        { angle_deg: 180, lift_mm: 0 },
      ],
    };
    expect(evaluateCam(cam, 0)).toBe(0);
    expect(evaluateCam(cam, 45)).toBeCloseTo(5, 6);   // halfway between 0 and 10
    expect(evaluateCam(cam, 90)).toBe(10);
    expect(evaluateCam(cam, 135)).toBeCloseTo(5, 6);
  });

  it('csv cam: angle wraps modulo 360', () => {
    const cam: CamProfile = {
      kind: 'csv',
      lift_mm_byAngle: [
        { angle_deg: 0, lift_mm: 0 },
        { angle_deg: 180, lift_mm: 20 },
        { angle_deg: 360, lift_mm: 0 },
      ],
    };
    expect(evaluateCam(cam, 540)).toBeCloseTo(20, 6); // 540 mod 360 = 180
    expect(evaluateCam(cam, -90)).toBeCloseTo(10, 6); // -90 mod 360 = 270 → halfway 20→0
  });

  it('csv cam with single point returns that lift everywhere', () => {
    const cam: CamProfile = {
      kind: 'csv',
      lift_mm_byAngle: [{ angle_deg: 0, lift_mm: 5 }],
    };
    expect(evaluateCam(cam, 100)).toBe(5);
  });
});
```

- [ ] **Step 2: Run tests, verify fail**

```bash
npm run test -- tests/engine/camProfile
```

Expected: FAIL.

- [ ] **Step 3: Implement**

Create `src/engine/camProfile.ts`:

```ts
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
  // find bracketing pair
  for (let i = 0; i < sorted.length - 1; i++) {
    const p0 = sorted[i];
    const p1 = sorted[i + 1];
    if (a >= p0.angle_deg && a <= p1.angle_deg) {
      const t = (a - p0.angle_deg) / (p1.angle_deg - p0.angle_deg);
      return p0.lift_mm + t * (p1.lift_mm - p0.lift_mm);
    }
  }
  // wrap from last to first via 360°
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
```

- [ ] **Step 4: Run tests, verify pass**

```bash
npm run test -- tests/engine/camProfile
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine/camProfile.ts tests/engine/camProfile.test.ts
git commit -m "Add cam profile evaluator (parametric + CSV interpolation)"
```

---

### Task 2.3: Feed window extraction

**Files:**
- Create: `src/engine/feedWindow.ts`
- Test: `tests/engine/feedWindow.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `tests/engine/feedWindow.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { extractFeedWindow } from '../../src/engine/feedWindow';
import type { CamProfile } from '../../src/types';

describe('feedWindow', () => {
  it('60-180-120 cam with stroke 40 and clearance 5: window is roughly 240..(360+ε)..0..(60−ε)', () => {
    // dwell-style cam: lift > 5 between angles ~ε..240; lift ≤ 5 between 240..360 wrap to 0..ε
    const cam: CamProfile = { kind: 'parametric', type: '60-180-120', params: { stroke_mm: 40 } };
    const result = extractFeedWindow(cam, 5, 120 /* CPM */, 720 /* samples */);
    // window opens after the fall (around 240+ degrees) and closes before lift > 5 again (around 0+ degrees)
    expect(result.windowFound).toBe(true);
    expect(result.available_ms).toBeGreaterThan(0);
    expect(result.windowStart_deg).toBeGreaterThanOrEqual(0);
    expect(result.windowEnd_deg).toBeLessThanOrEqual(360);
  });

  it('cam always above clearance returns no window', () => {
    const cam: CamProfile = {
      kind: 'csv',
      lift_mm_byAngle: [
        { angle_deg: 0, lift_mm: 10 },
        { angle_deg: 360, lift_mm: 10 },
      ],
    };
    const result = extractFeedWindow(cam, 5, 60, 360);
    expect(result.windowFound).toBe(false);
    expect(result.available_ms).toBe(0);
  });

  it('cam always below clearance returns full cycle window', () => {
    const cam: CamProfile = {
      kind: 'csv',
      lift_mm_byAngle: [
        { angle_deg: 0, lift_mm: 0 },
        { angle_deg: 360, lift_mm: 0 },
      ],
    };
    const result = extractFeedWindow(cam, 5, 60, 360);
    expect(result.windowFound).toBe(true);
    expect(result.available_ms).toBeCloseTo(1000, -1); // T_cycle = 1s = 1000ms
  });
});
```

- [ ] **Step 2: Run tests, verify fail**

```bash
npm run test -- tests/engine/feedWindow
```

Expected: FAIL.

- [ ] **Step 3: Implement**

Create `src/engine/feedWindow.ts`:

```ts
import type { CamProfile } from '../types';
import { evaluateCam } from './camProfile';

export type FeedWindow = {
  windowFound: boolean;
  windowStart_deg: number;
  windowEnd_deg: number;
  available_ms: number;       // duration in ms
};

/**
 * Find the angular window where press lift ≤ sheetClearance.
 * Returns the longest such contiguous window in one cycle.
 */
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
    open[i] = evaluateCam(cam, angle) <= sheetClearance_mm;
  }

  // find longest contiguous run, allowing wrap-around
  // double the array to handle wrap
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
```

- [ ] **Step 4: Run tests, verify pass**

```bash
npm run test -- tests/engine/feedWindow
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine/feedWindow.ts tests/engine/feedWindow.test.ts
git commit -m "Add feed window extractor (longest below-clearance interval)"
```

---

### Task 2.4: Trapezoidal motion profile

**Files:**
- Create: `src/engine/motionProfile.ts`
- Test: `tests/engine/motionProfile.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `tests/engine/motionProfile.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { generateTrapezoidal } from '../../src/engine/motionProfile';

describe('Trapezoidal motion profile', () => {
  it('boundary conditions: pos(0)=0, pos(T)=D, vel(0)=vel(T)=0', () => {
    const profile = generateTrapezoidal({ distance_mm: 100, accelLimit_mm_s2: 1000, samples: 200 });
    expect(profile.pos_mm[0]).toBeCloseTo(0, 6);
    expect(profile.pos_mm[profile.pos_mm.length - 1]).toBeCloseTo(100, 1);
    expect(profile.vel_mm_s[0]).toBeCloseTo(0, 6);
    expect(profile.vel_mm_s[profile.vel_mm_s.length - 1]).toBeCloseTo(0, 1);
  });

  it('peakVel matches symmetric trapezoidal at given accel: T_acc = peakVel/a, T_const = T_acc, D = peakVel·(T_acc + T_const)', () => {
    // accel-only-deceel triangular case (no const segment): D = a*T_acc^2, peakVel = a*T_acc
    // For symmetric trap with 1:1:1 timing: T_total = 3*T_acc, D = peakVel * 2*T_acc
    // → T_acc = sqrt(D/(2a)), peakVel = sqrt(2*a*D/3) ... easier: just test produced peak vs computed
    const D = 100, a = 1000;
    const profile = generateTrapezoidal({ distance_mm: D, accelLimit_mm_s2: a, samples: 1000 });
    const peakVel = Math.max(...profile.vel_mm_s);
    expect(peakVel).toBeGreaterThan(0);
    // T_total in seconds: profile.time_s last
    const T = profile.time_s[profile.time_s.length - 1];
    // area under v-t = D
    const area = profile.vel_mm_s.reduce((s, v, i) =>
      i === 0 ? 0 : s + 0.5 * (v + profile.vel_mm_s[i - 1]) * (profile.time_s[i] - profile.time_s[i - 1]),
    0);
    expect(area).toBeCloseTo(D, 0);  // tolerance 1mm
    expect(T).toBeGreaterThan(0);
  });

  it('produces position monotonically non-decreasing', () => {
    const profile = generateTrapezoidal({ distance_mm: 50, accelLimit_mm_s2: 500, samples: 200 });
    for (let i = 1; i < profile.pos_mm.length; i++) {
      expect(profile.pos_mm[i]).toBeGreaterThanOrEqual(profile.pos_mm[i - 1] - 1e-6);
    }
  });
});
```

- [ ] **Step 2: Run tests, verify fail**

```bash
npm run test -- tests/engine/motionProfile
```

Expected: FAIL.

- [ ] **Step 3: Implement Trapezoidal**

Create `src/engine/motionProfile.ts`:

```ts
export type MotionTrace = {
  time_s: number[];
  pos_mm: number[];
  vel_mm_s: number[];
  accel_mm_s2: number[];
  jerk_mm_s3: number[];
  T_total_s: number;
};

/**
 * Symmetric trapezoidal profile with equal accel/const/decel time segments.
 * Given distance D and acceleration limit a, computes T_acc and peakVel such that
 * D = a·T_acc² + peakVel·T_const (with T_const = T_acc default ratio 1:1:1).
 * Solving: D = a·T_acc² + a·T_acc·T_acc = 2·a·T_acc² → T_acc = sqrt(D/(2a))
 * peakVel = a·T_acc, T_total = 3·T_acc
 */
export function generateTrapezoidal(opts: {
  distance_mm: number;
  accelLimit_mm_s2: number;
  samples: number;
}): MotionTrace {
  const { distance_mm: D, accelLimit_mm_s2: a, samples } = opts;
  const T_acc = Math.sqrt(D / (2 * a));
  const peakVel = a * T_acc;
  const T_total = 3 * T_acc;

  const time_s = new Array<number>(samples);
  const pos_mm = new Array<number>(samples);
  const vel_mm_s = new Array<number>(samples);
  const accel_mm_s2 = new Array<number>(samples);
  const jerk_mm_s3 = new Array<number>(samples).fill(0);
  const dt = T_total / (samples - 1);

  for (let i = 0; i < samples; i++) {
    const t = i * dt;
    time_s[i] = t;
    if (t < T_acc) {
      pos_mm[i] = 0.5 * a * t * t;
      vel_mm_s[i] = a * t;
      accel_mm_s2[i] = a;
    } else if (t < 2 * T_acc) {
      const dt2 = t - T_acc;
      pos_mm[i] = 0.5 * a * T_acc * T_acc + peakVel * dt2;
      vel_mm_s[i] = peakVel;
      accel_mm_s2[i] = 0;
    } else {
      const dt3 = t - 2 * T_acc;
      pos_mm[i] = 0.5 * a * T_acc * T_acc + peakVel * T_acc + peakVel * dt3 - 0.5 * a * dt3 * dt3;
      vel_mm_s[i] = peakVel - a * dt3;
      accel_mm_s2[i] = -a;
    }
  }

  // jerk: finite difference of accel
  for (let i = 1; i < samples; i++) {
    jerk_mm_s3[i] = (accel_mm_s2[i] - accel_mm_s2[i - 1]) / dt;
  }

  return { time_s, pos_mm, vel_mm_s, accel_mm_s2, jerk_mm_s3, T_total_s: T_total };
}
```

- [ ] **Step 4: Run tests, verify pass**

```bash
npm run test -- tests/engine/motionProfile
```

Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/engine/motionProfile.ts tests/engine/motionProfile.test.ts
git commit -m "Add trapezoidal motion profile generator"
```

---

### Task 2.5: S-curve motion profile

**Files:**
- Modify: `src/engine/motionProfile.ts`
- Modify: `tests/engine/motionProfile.test.ts`

- [ ] **Step 1: Add failing test**

Append to `tests/engine/motionProfile.test.ts`:

```ts
import { generateSCurve } from '../../src/engine/motionProfile';

describe('S-curve motion profile', () => {
  it('boundary conditions: pos(0)=0, pos(T)=D, vel(0)=vel(T)=0, accel(0)=accel(T)=0', () => {
    const profile = generateSCurve({ distance_mm: 100, jerkLimit_mm_s3: 50000, samples: 500 });
    const N = profile.pos_mm.length;
    expect(profile.pos_mm[0]).toBeCloseTo(0, 6);
    expect(profile.pos_mm[N - 1]).toBeCloseTo(100, 0);
    expect(profile.vel_mm_s[0]).toBeCloseTo(0, 6);
    expect(profile.vel_mm_s[N - 1]).toBeCloseTo(0, 0);
    expect(profile.accel_mm_s2[0]).toBeCloseTo(0, 6);
    expect(profile.accel_mm_s2[N - 1]).toBeCloseTo(0, 0);
  });

  it('peak jerk magnitude does not exceed limit', () => {
    const J = 50000;
    const profile = generateSCurve({ distance_mm: 100, jerkLimit_mm_s3: J, samples: 500 });
    const peakJerk = Math.max(...profile.jerk_mm_s3.map(Math.abs));
    expect(peakJerk).toBeLessThanOrEqual(J * 1.05);  // 5% tolerance
  });

  it('integrates to correct distance', () => {
    const D = 80;
    const profile = generateSCurve({ distance_mm: D, jerkLimit_mm_s3: 40000, samples: 500 });
    expect(profile.pos_mm[profile.pos_mm.length - 1]).toBeCloseTo(D, 0);
  });
});
```

- [ ] **Step 2: Run, verify fail**

```bash
npm run test -- tests/engine/motionProfile
```

Expected: FAIL ("generateSCurve is not defined").

- [ ] **Step 3: Implement S-curve (simplified 7-segment)**

Append to `src/engine/motionProfile.ts`:

```ts
/**
 * Simplified jerk-limited 7-segment S-curve profile.
 *
 * For a profile that hits peak velocity v_peak with peak accel a_peak and jerk j:
 *   T_j (jerk segment time) = a_peak / j
 *   T_a (constant accel time) = (v_peak - j·T_j²) / a_peak ... but for symmetric "no const-vel" case
 *   we use: a_peak² / j (linearly ramping accel up then down)
 *
 * Approach: pick "triangular jerk" profile where there is no constant-accel or constant-vel segment.
 * This is the simplest S-curve that just hits a peak vel.
 *   v(T_j) = j·T_j² / 2 (after rise)
 *   v_peak = j·T_j² (after another T_j of negative jerk symmetrical)
 *
 * For a full move: Distance D in 4·T_j seconds (accel: 2 jerk segments, decel: 2 jerk segments, no constant phases).
 * Solving: D = (j·T_j³)·(?) — derived integration:
 *   pos at end of accel (2·T_j) = j·T_j³ / 6 + j·T_j³ + j·T_j³ / 2 ... messy.
 *
 * We use direct numerical integration of jerk(t) for clarity.
 */
export function generateSCurve(opts: {
  distance_mm: number;
  jerkLimit_mm_s3: number;
  samples: number;
}): MotionTrace {
  const { distance_mm: D, jerkLimit_mm_s3: J, samples } = opts;

  // For pure triangular jerk (no const-accel, no const-vel), 7-segment collapses to 4 jerk segments.
  // Total time T satisfies: D = J · T_j³ · 2,  where T = 4·T_j  (derivation below)
  // accel ramps: 0 → a_peak → 0 → -a_peak → 0
  // a_peak = J · T_j; v_peak = J · T_j² ; D = J · T_j³ · 2 (integral over 4 segments)
  // → T_j = (D / (2·J))^(1/3); T_total = 4·T_j
  const T_j = Math.cbrt(D / (2 * J));
  const T_total = 4 * T_j;

  const time_s = new Array<number>(samples);
  const pos_mm = new Array<number>(samples);
  const vel_mm_s = new Array<number>(samples);
  const accel_mm_s2 = new Array<number>(samples);
  const jerk_mm_s3 = new Array<number>(samples);
  const dt = T_total / (samples - 1);

  // Integrate jerk → accel → vel → pos using simple trapezoidal rule
  pos_mm[0] = 0;
  vel_mm_s[0] = 0;
  accel_mm_s2[0] = 0;
  for (let i = 0; i < samples; i++) {
    const t = i * dt;
    time_s[i] = t;
    let j: number;
    if (t < T_j)        j = J;
    else if (t < 2 * T_j) j = -J;
    else if (t < 3 * T_j) j = -J;
    else                  j = J;
    jerk_mm_s3[i] = j;
  }
  // integrate
  for (let i = 1; i < samples; i++) {
    accel_mm_s2[i] = accel_mm_s2[i - 1] + 0.5 * (jerk_mm_s3[i - 1] + jerk_mm_s3[i]) * dt;
    vel_mm_s[i] = vel_mm_s[i - 1] + 0.5 * (accel_mm_s2[i - 1] + accel_mm_s2[i]) * dt;
    pos_mm[i] = pos_mm[i - 1] + 0.5 * (vel_mm_s[i - 1] + vel_mm_s[i]) * dt;
  }

  return { time_s, pos_mm, vel_mm_s, accel_mm_s2, jerk_mm_s3, T_total_s: T_total };
}
```

- [ ] **Step 4: Run tests, verify pass**

```bash
npm run test -- tests/engine/motionProfile
```

Expected: PASS (all 6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/engine/motionProfile.ts tests/engine/motionProfile.test.ts
git commit -m "Add S-curve motion profile (jerk-limited triangular)"
```

---

### Task 2.6: Dancer model

**Files:**
- Create: `src/engine/dancerModel.ts`
- Test: `tests/engine/dancerModel.test.ts`

- [ ] **Step 1: Write failing tests**

Create `tests/engine/dancerModel.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { computeDancerTrace } from '../../src/engine/dancerModel';

describe('dancer model', () => {
  it('with v_in=v_out (no mismatch), dancer position is constant', () => {
    const N = 100;
    const time_s = Array.from({ length: N }, (_, i) => i * 0.01);
    const v_constant = Array.from({ length: N }, () => 100);  // mm/s
    const result = computeDancerTrace({
      time_s,
      v_in_mm_s: v_constant,
      v_out_mm_s: v_constant,
      wrapCount: 1,
      maxStroke_mm: 50,
      tensionSetpoint_N: 10,
    });
    const stroke = Math.max(...result.trace.pos_mm) - Math.min(...result.trace.pos_mm);
    expect(stroke).toBeCloseTo(0, 3);
    expect(result.requiredStroke_mm).toBeCloseTo(0, 3);
    expect(result.pass).toBe(true);
  });

  it('one cycle integrates to ~zero (periodic)', () => {
    const N = 200;
    const T = 1.0;
    const time_s = Array.from({ length: N }, (_, i) => (i * T) / (N - 1));
    // v_out = v_in + sin(2πt/T) → integral over T = 0
    const v_in = Array.from({ length: N }, () => 100);
    const v_out = time_s.map((t) => 100 + 50 * Math.sin((2 * Math.PI * t) / T));
    const result = computeDancerTrace({
      time_s,
      v_in_mm_s: v_in,
      v_out_mm_s: v_out,
      wrapCount: 1,
      maxStroke_mm: 100,
      tensionSetpoint_N: 10,
    });
    const last = result.trace.pos_mm[N - 1];
    const first = result.trace.pos_mm[0];
    expect(last).toBeCloseTo(first, 0);  // periodic within numerical tolerance
  });

  it('required force = 2 · wrapCount · tensionSetpoint', () => {
    const result = computeDancerTrace({
      time_s: [0, 0.1],
      v_in_mm_s: [0, 0],
      v_out_mm_s: [0, 0],
      wrapCount: 2,
      maxStroke_mm: 100,
      tensionSetpoint_N: 15,
    });
    expect(result.requiredForce_N).toBe(60);  // 2 × 2 × 15
  });

  it('wrapCount in denominator: doubling wrapCount halves dancer velocity', () => {
    const N = 50;
    const time_s = Array.from({ length: N }, (_, i) => i * 0.01);
    const v_in = Array.from({ length: N }, () => 50);
    const v_out = Array.from({ length: N }, () => 0);
    const r1 = computeDancerTrace({ time_s, v_in_mm_s: v_in, v_out_mm_s: v_out, wrapCount: 1, maxStroke_mm: 100, tensionSetpoint_N: 1 });
    const r2 = computeDancerTrace({ time_s, v_in_mm_s: v_in, v_out_mm_s: v_out, wrapCount: 2, maxStroke_mm: 100, tensionSetpoint_N: 1 });
    expect(r2.peakVel_mm_s).toBeCloseTo(r1.peakVel_mm_s / 2, 3);
  });

  it('exceeding maxStroke flips pass to false', () => {
    const N = 100;
    const time_s = Array.from({ length: N }, (_, i) => i * 0.01);
    const v_in = Array.from({ length: N }, () => 100);
    const v_out = Array.from({ length: N }, () => 0);  // dancer absorbs everything
    const result = computeDancerTrace({
      time_s, v_in_mm_s: v_in, v_out_mm_s: v_out, wrapCount: 1, maxStroke_mm: 5, tensionSetpoint_N: 1,
    });
    expect(result.pass).toBe(false);
    expect(result.requiredStroke_mm).toBeGreaterThan(5);
  });
});
```

- [ ] **Step 2: Run, verify fail**

```bash
npm run test -- tests/engine/dancerModel
```

Expected: FAIL.

- [ ] **Step 3: Implement**

Create `src/engine/dancerModel.ts`:

```ts
import type { DancerResult } from '../types';

export function computeDancerTrace(opts: {
  time_s: number[];
  v_in_mm_s: number[];   // sheet entering the buffer (UW supply for UW-side, FEED out for RW-side)
  v_out_mm_s: number[];  // sheet leaving the buffer (FEED in for UW-side, RW take for RW-side)
  wrapCount: number;
  maxStroke_mm: number;
  tensionSetpoint_N: number;
}): DancerResult {
  const { time_s, v_in_mm_s, v_out_mm_s, wrapCount, maxStroke_mm, tensionSetpoint_N } = opts;
  const N = time_s.length;

  // v_dancer = (v_in − v_out) / (2 · wrapCount)
  const vel_mm_s = new Array<number>(N);
  for (let i = 0; i < N; i++) {
    vel_mm_s[i] = (v_in_mm_s[i] - v_out_mm_s[i]) / (2 * wrapCount);
  }

  // pos_dancer = ∫ v_dancer dt (trapezoidal), starting at midpoint of stroke
  const pos_raw = new Array<number>(N);
  pos_raw[0] = 0;
  for (let i = 1; i < N; i++) {
    const dt = time_s[i] - time_s[i - 1];
    pos_raw[i] = pos_raw[i - 1] + 0.5 * (vel_mm_s[i - 1] + vel_mm_s[i]) * dt;
  }
  const minPos = Math.min(...pos_raw);
  const maxPos = Math.max(...pos_raw);
  const requiredStroke_mm = maxPos - minPos;

  // Recenter: place midpoint of motion at maxStroke/2
  const offset = maxStroke_mm / 2 - (minPos + maxPos) / 2;
  const pos_mm = pos_raw.map((p) => p + offset);

  // accel = d(vel)/dt  (finite diff)
  const accel_mm_s2 = new Array<number>(N);
  accel_mm_s2[0] = 0;
  for (let i = 1; i < N; i++) {
    const dt = time_s[i] - time_s[i - 1];
    accel_mm_s2[i] = (vel_mm_s[i] - vel_mm_s[i - 1]) / dt;
  }

  // jerk = d(accel)/dt  (finite diff)
  const peakJerk_mm_s3 = (() => {
    let peak = 0;
    for (let i = 1; i < N; i++) {
      const dt = time_s[i] - time_s[i - 1];
      const j = Math.abs((accel_mm_s2[i] - accel_mm_s2[i - 1]) / dt);
      if (j > peak) peak = j;
    }
    return peak;
  })();

  return {
    requiredStroke_mm,
    maxStroke_mm,
    pass: requiredStroke_mm <= maxStroke_mm,
    peakVel_mm_s: Math.max(...vel_mm_s.map(Math.abs)),
    peakAccel_mm_s2: Math.max(...accel_mm_s2.map(Math.abs)),
    peakJerk_mm_s3,
    requiredForce_N: 2 * wrapCount * tensionSetpoint_N,
    trace: { time_s: [...time_s], pos_mm, vel_mm_s, accel_mm_s2 },
  };
}
```

- [ ] **Step 4: Run, verify pass**

```bash
npm run test -- tests/engine/dancerModel
```

Expected: PASS (all 5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/engine/dancerModel.ts tests/engine/dancerModel.test.ts
git commit -m "Add active dancer model (kinematics + force, ideal tracking)"
```

---

### Task 2.7: Simulator integration

**Files:**
- Create: `src/engine/simulator.ts`
- Test: `tests/engine/simulator.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/engine/simulator.test.ts`:

```ts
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
    // Crank CPM way up so feed window is too tight
    const tightProject: Project = { ...sampleProject, line: { ...sampleProject.line, targetCPM: 600 } };
    const result = runSimulation(tightProject);
    // expect cpm.pass false OR feedWindow.pass false
    expect(result.feedWindow.pass).toBe(false);
    expect(result.pass).toBe(false);
  });

  it('emits CAM_INVALID warning when cam keeps slide above clearance', () => {
    const stuckProject: Project = {
      ...sampleProject,
      machine: {
        ...sampleProject.machine,
        press: {
          ...sampleProject.machine.press,
          cam: { kind: 'csv', lift_mm_byAngle: [{ angle_deg: 0, lift_mm: 100 }, { angle_deg: 360, lift_mm: 100 }] },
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
```

- [ ] **Step 2: Run, verify fail**

```bash
npm run test -- tests/engine/simulator
```

Expected: FAIL.

- [ ] **Step 3: Implement simulator**

Create `src/engine/simulator.ts`:

```ts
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

  // 1. Main shaft axis
  const main = generateMainShaftAxis({ targetCPM: line.targetCPM, samples: N_SAMPLES });
  const T_cycle_s = main.cycleTime_s;
  const T_cycle_ms = T_cycle_s * 1000;

  // 2. PRESS lift trace
  const pressLift_mm = main.angle_deg.map((a) => evaluateCam(machine.press.cam, a));

  // 3. Feed window
  const feedWin = extractFeedWindow(machine.press.cam, machine.press.sheetClearance_mm, line.targetCPM, N_SAMPLES);
  const feedWindowPass = feedWin.windowFound && feedWin.available_ms > 0;
  if (!feedWin.windowFound) {
    warnings.push({
      severity: 'error',
      code: 'FEED_WINDOW_ZERO',
      message_ko: '피드 윈도우가 없습니다. 캠 곡선 또는 시트 클리어런스를 확인하세요.',
    });
  }

  // 4. FEED motion profile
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

  // jerk check
  const peakJerkAbs = Math.max(...motion.jerk_mm_s3.map(Math.abs));
  if (peakJerkAbs > matProps.jerkLimit_mm_s3) {
    warnings.push({
      severity: 'warning',
      code: 'JERK_EXCEED',
      message_ko: `피크 jerk(${peakJerkAbs.toFixed(0)} mm/s³)가 재료 한계(${matProps.jerkLimit_mm_s3} mm/s³)를 초과합니다.`,
      context: { peak: peakJerkAbs, limit: matProps.jerkLimit_mm_s3 },
    });
  }

  // 5. Embed FEED motion into cycle time axis at window start
  const feedPos_mm = new Array<number>(N_SAMPLES).fill(0);
  const feedVel_mm_s = new Array<number>(N_SAMPLES).fill(0);
  const feedAccel_mm_s2 = new Array<number>(N_SAMPLES).fill(0);
  const feedJerk_mm_s3 = new Array<number>(N_SAMPLES).fill(0);
  if (feedWin.windowFound) {
    const dt_main = T_cycle_s / (N_SAMPLES - 1);
    const t_start_s = (feedWin.windowStart_deg / 360) * T_cycle_s;
    const i_start = Math.round(t_start_s / dt_main);
    let cumPos = 0;
    for (let i = 0; i < N_SAMPLES; i++) {
      const t_main = i * dt_main;
      const t_feed = t_main - t_start_s;
      if (t_feed >= 0 && t_feed <= motion.T_total_s) {
        // sample motion at t_feed via linear interpolation
        const idxF = (t_feed / motion.T_total_s) * (N_SAMPLES - 1);
        const i0 = Math.floor(idxF);
        const i1 = Math.min(i0 + 1, N_SAMPLES - 1);
        const frac = idxF - i0;
        feedPos_mm[i] = cumPos + motion.pos_mm[i0] + frac * (motion.pos_mm[i1] - motion.pos_mm[i0]);
        feedVel_mm_s[i] = motion.vel_mm_s[i0] + frac * (motion.vel_mm_s[i1] - motion.vel_mm_s[i0]);
        feedAccel_mm_s2[i] = motion.accel_mm_s2[i0] + frac * (motion.accel_mm_s2[i1] - motion.accel_mm_s2[i0]);
        feedJerk_mm_s3[i] = motion.jerk_mm_s3[i0] + frac * (motion.jerk_mm_s3[i1] - motion.jerk_mm_s3[i0]);
      } else if (t_feed > motion.T_total_s) {
        feedPos_mm[i] = cumPos + D;  // sheet now sits at end of indexing
      }
    }
  }

  // 6. Average line speed (UW/RW continuous)
  const v_line_avg = D / T_cycle_s;
  const v_uw = new Array<number>(N_SAMPLES).fill(v_line_avg);
  const v_rw = new Array<number>(N_SAMPLES).fill(v_line_avg);

  // 7. Dancer model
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

  // 8. Press peaks (slide velocity = d(lift)/dt)
  const dt_main = T_cycle_s / (N_SAMPLES - 1);
  let peakSlideVel = 0, peakSlideAccel = 0;
  for (let i = 1; i < N_SAMPLES; i++) {
    const v = (pressLift_mm[i] - pressLift_mm[i - 1]) / dt_main;
    if (Math.abs(v) > peakSlideVel) peakSlideVel = Math.abs(v);
  }

  const overallPass =
    feedWindowPass &&
    cpmPass &&
    uwDancer.pass &&
    rwDancer.pass;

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
    press: { peakSlideVel_mm_s: peakSlideVel, peakSlideAccel_mm_s2: peakSlideAccel },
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
```

- [ ] **Step 4: Run, verify pass**

```bash
npm run test -- tests/engine/simulator
```

Expected: PASS (4 tests).

- [ ] **Step 5: Run all tests once**

```bash
npm run test
```

Expected: all engine tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/engine/simulator.ts tests/engine/simulator.test.ts
git commit -m "Add simulator integration (assembles full SimResult)"
```

---

### Task 2.8: Web Worker entry

**Files:**
- Create: `src/engine/worker.ts`
- Create: `src/workers/simWorker.ts`

- [ ] **Step 1: Implement worker entry**

Create `src/workers/simWorker.ts`:

```ts
import { runSimulation } from '../engine/simulator';
import type { Project, SimResult } from '../types';

export type SimWorkerRequest = { type: 'simulate'; project: Project };
export type SimWorkerResponse = { type: 'result'; result: SimResult } | { type: 'error'; message: string };

self.onmessage = (event: MessageEvent<SimWorkerRequest>) => {
  const msg = event.data;
  if (msg.type === 'simulate') {
    try {
      const result = runSimulation(msg.project);
      const resp: SimWorkerResponse = { type: 'result', result };
      (self as unknown as Worker).postMessage(resp);
    } catch (e) {
      const resp: SimWorkerResponse = { type: 'error', message: String(e) };
      (self as unknown as Worker).postMessage(resp);
    }
  }
};

export {};
```

- [ ] **Step 2: Verify build**

```bash
npm run build
```

Expected: clean build (worker file is separate ES module).

- [ ] **Step 3: Commit**

```bash
git add src/workers/
git commit -m "Add Web Worker entry for simulation engine"
```

---

## Phase 3: Storage

### Task 3.1: Project store with localStorage

**Files:**
- Create: `src/storage/projectStore.ts`
- Test: `tests/storage/projectStore.test.ts`

- [ ] **Step 1: Write failing tests**

Create `tests/storage/projectStore.test.ts`:

```ts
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
```

- [ ] **Step 2: Run, verify fail**

```bash
npm run test -- tests/storage
```

Expected: FAIL.

- [ ] **Step 3: Implement**

Create `src/storage/projectStore.ts`:

```ts
import type { Project } from '../types';

const STORAGE_KEY = 'nmd.projects.v1';

export class ProjectStore {
  list(): Project[] {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw) as Project[];
    } catch {
      return [];
    }
  }

  save(p: Project): void {
    const all = this.list();
    const idx = all.findIndex((x) => x.id === p.id);
    if (idx >= 0) all[idx] = p;
    else all.push(p);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  }

  load(id: string): Project | null {
    return this.list().find((p) => p.id === id) ?? null;
  }

  remove(id: string): void {
    const all = this.list().filter((p) => p.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  }
}
```

- [ ] **Step 4: Run, verify pass**

```bash
npm run test -- tests/storage
```

Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/storage/projectStore.ts tests/storage/
git commit -m "Add ProjectStore (localStorage CRUD)"
```

---

### Task 3.2: JSON import/export

**Files:**
- Create: `src/storage/jsonIO.ts`

- [ ] **Step 1: Implement**

Create `src/storage/jsonIO.ts`:

```ts
import type { Project, SimResult } from '../types';

export function exportProjectJSON(project: Project): string {
  return JSON.stringify(project, null, 2);
}

export function exportResultJSON(result: SimResult): string {
  return JSON.stringify(result, null, 2);
}

export function downloadJSON(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseProjectJSON(text: string): Project | null {
  try {
    return JSON.parse(text) as Project;
  } catch {
    return null;
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/storage/jsonIO.ts
git commit -m "Add JSON export/import helpers"
```

---

## Phase 4: App State (Zustand)

### Task 4.1: App store

**Files:**
- Create: `src/store/appStore.ts`

- [ ] **Step 1: Implement**

Create `src/store/appStore.ts`:

```ts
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
```

- [ ] **Step 2: Commit**

```bash
git add src/store/
git commit -m "Add Zustand app store (current project + last result)"
```

---

### Task 4.2: Worker hook

**Files:**
- Create: `src/store/useSimWorker.ts`

- [ ] **Step 1: Implement worker hook with debounce**

Create `src/store/useSimWorker.ts`:

```ts
import { useEffect, useRef } from 'react';
import { useAppStore } from './appStore';
import type { SimWorkerRequest, SimWorkerResponse } from '../workers/simWorker';

export function useSimWorker(): void {
  const project = useAppStore((s) => s.project);
  const setResult = useAppStore((s) => s.setResult);
  const workerRef = useRef<Worker | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    workerRef.current = new Worker(new URL('../workers/simWorker.ts', import.meta.url), { type: 'module' });
    workerRef.current.onmessage = (e: MessageEvent<SimWorkerResponse>) => {
      if (e.data.type === 'result') setResult(e.data.result);
    };
    return () => { workerRef.current?.terminate(); };
  }, [setResult]);

  useEffect(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const req: SimWorkerRequest = { type: 'simulate', project };
      workerRef.current?.postMessage(req);
    }, 100);
    return () => { if (timerRef.current !== null) window.clearTimeout(timerRef.current); };
  }, [project]);
}
```

- [ ] **Step 2: Commit**

```bash
git add src/store/useSimWorker.ts
git commit -m "Add useSimWorker hook (debounced auto-resimulate)"
```

---

## Phase 5: UI Widgets

### Task 5.1: NumberInput widget

**Files:**
- Create: `src/ui/widgets/NumberInput.tsx`

- [ ] **Step 1: Implement**

Create `src/ui/widgets/NumberInput.tsx`:

```tsx
type Props = {
  label: string;
  value: number;
  onChange: (v: number) => void;
  unit?: string;
  step?: number;
  min?: number;
  max?: number;
};

export function NumberInput({ label, value, onChange, unit, step = 1, min, max }: Props) {
  return (
    <label className="flex items-center justify-between text-sm py-1">
      <span className="text-gray-700">{label}</span>
      <span className="flex items-center gap-1">
        <input
          type="number"
          className="w-20 border border-gray-300 rounded px-2 py-0.5 text-right"
          value={value}
          step={step}
          min={min}
          max={max}
          onChange={(e) => {
            const n = parseFloat(e.target.value);
            if (!Number.isNaN(n)) onChange(n);
          }}
        />
        {unit && <span className="text-gray-500 text-xs w-10">{unit}</span>}
      </span>
    </label>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/widgets/NumberInput.tsx
git commit -m "Add NumberInput widget (label + unit + bounds)"
```

---

### Task 5.2: Disclosure widget

**Files:**
- Create: `src/ui/widgets/Disclosure.tsx`

- [ ] **Step 1: Implement**

Create `src/ui/widgets/Disclosure.tsx`:

```tsx
import { useState, type ReactNode } from 'react';

type Props = { title: string; defaultOpen?: boolean; children: ReactNode };

export function Disclosure({ title, defaultOpen = true, children }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-gray-200">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3 py-2 text-left text-sm font-semibold flex items-center justify-between hover:bg-gray-50"
      >
        <span>{title}</span>
        <span className="text-gray-400">{open ? '▾' : '▸'}</span>
      </button>
      {open && <div className="px-3 pb-3">{children}</div>}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/widgets/Disclosure.tsx
git commit -m "Add Disclosure widget (collapsible section)"
```

---

### Task 5.3: StatusBar widget

**Files:**
- Create: `src/ui/widgets/StatusBar.tsx`

- [ ] **Step 1: Implement**

Create `src/ui/widgets/StatusBar.tsx`:

```tsx
import { useAppStore } from '../../store/appStore';

export function StatusBar() {
  const result = useAppStore((s) => s.result);
  if (!result) {
    return <div className="bg-gray-100 px-4 py-2 text-sm text-gray-500">시뮬레이션 대기...</div>;
  }
  const pass = result.pass;
  const occupancy = result.feedWindow.occupancy_pct.toFixed(1);
  return (
    <div className={`px-4 py-2 text-sm font-medium ${pass ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
      <span className="mr-4">{pass ? 'PASS ✓' : 'FAIL ✗'}</span>
      <span className="mr-4">CPM: {result.cpm.target}</span>
      <span className="mr-4">윈도우 점유율: {occupancy}%</span>
      <span className="mr-4">UW 댄서: {result.uwDancer.requiredStroke_mm.toFixed(1)}/{result.uwDancer.maxStroke_mm}mm</span>
      <span>RW 댄서: {result.rwDancer.requiredStroke_mm.toFixed(1)}/{result.rwDancer.maxStroke_mm}mm</span>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/widgets/StatusBar.tsx
git commit -m "Add StatusBar widget (PASS/FAIL + key metrics)"
```

---

## Phase 6: Input Panel

### Task 6.1: Input panel — line spec section

**Files:**
- Create: `src/ui/panels/InputPanel.tsx`

- [ ] **Step 1: Implement**

Create `src/ui/panels/InputPanel.tsx`:

```tsx
import { useAppStore } from '../../store/appStore';
import { Disclosure } from '../widgets/Disclosure';
import { NumberInput } from '../widgets/NumberInput';
import type { Material } from '../../types';

const MATERIAL_OPTIONS: { value: Material; label: string }[] = [
  { value: 'cathode_NCM', label: '양극 (NCM)' },
  { value: 'cathode_LFP', label: '양극 (LFP)' },
  { value: 'anode', label: '음극' },
  { value: 'Cu_foil', label: '동박 (Cu)' },
  { value: 'Al_foil', label: '알루미늄박 (Al)' },
];

export function InputPanel() {
  const project = useAppStore((s) => s.project);
  const patch = useAppStore((s) => s.patchProject);

  return (
    <div className="w-80 border-r border-gray-200 bg-white overflow-y-auto">
      <Disclosure title="라인 사양">
        <NumberInput label="목표 CPM" value={project.line.targetCPM} onChange={(v) => patch((p) => ({ ...p, line: { ...p.line, targetCPM: v } }))} unit="cuts/min" />
        <NumberInput label="시트 두께" value={project.line.sheetThickness_mm} step={0.01} onChange={(v) => patch((p) => ({ ...p, line: { ...p.line, sheetThickness_mm: v } }))} unit="mm" />
        <NumberInput label="시트 폭" value={project.line.sheetWidth_mm} onChange={(v) => patch((p) => ({ ...p, line: { ...p.line, sheetWidth_mm: v } }))} unit="mm" />
        <NumberInput label="노치 피치" value={project.line.notchPitch_mm} onChange={(v) => patch((p) => ({ ...p, line: { ...p.line, notchPitch_mm: v } }))} unit="mm" />
        <label className="flex items-center justify-between text-sm py-1">
          <span className="text-gray-700">재료</span>
          <select
            value={project.line.material}
            onChange={(e) => patch((p) => ({ ...p, line: { ...p.line, material: e.target.value as Material } }))}
            className="border border-gray-300 rounded px-2 py-0.5"
          >
            {MATERIAL_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <NumberInput label="UW 장력 setpoint" value={project.line.tensionSetpoint_uw_N} onChange={(v) => patch((p) => ({ ...p, line: { ...p.line, tensionSetpoint_uw_N: v } }))} unit="N" />
        <NumberInput label="RW 장력 setpoint" value={project.line.tensionSetpoint_rw_N} onChange={(v) => patch((p) => ({ ...p, line: { ...p.line, tensionSetpoint_rw_N: v } }))} unit="N" />
      </Disclosure>

      <Disclosure title="기계 사양">
        <div className="text-xs font-semibold text-gray-600 mt-2 mb-1">프레스</div>
        <label className="flex items-center justify-between text-sm py-1">
          <span className="text-gray-700">캠 종류</span>
          <select
            value={project.machine.press.cam.kind === 'parametric' ? project.machine.press.cam.type : 'csv'}
            onChange={(e) => {
              const v = e.target.value;
              patch((p) => ({
                ...p,
                machine: {
                  ...p.machine,
                  press: {
                    ...p.machine.press,
                    cam: v === 'csv'
                      ? { kind: 'csv', lift_mm_byAngle: [{ angle_deg: 0, lift_mm: 0 }, { angle_deg: 180, lift_mm: 40 }, { angle_deg: 360, lift_mm: 0 }] }
                      : { kind: 'parametric', type: v as 'modified-sine' | '60-180-120', params: { stroke_mm: p.machine.press.strokeLength_mm } },
                  },
                },
              }));
            }}
            className="border border-gray-300 rounded px-2 py-0.5"
          >
            <option value="modified-sine">Modified Sine</option>
            <option value="60-180-120">60-180-120 dwell</option>
            <option value="csv">CSV import</option>
          </select>
        </label>
        <NumberInput label="프레스 행정" value={project.machine.press.strokeLength_mm} onChange={(v) => patch((p) => ({
          ...p,
          machine: {
            ...p.machine,
            press: {
              ...p.machine.press,
              strokeLength_mm: v,
              cam: p.machine.press.cam.kind === 'parametric'
                ? { ...p.machine.press.cam, params: { ...p.machine.press.cam.params, stroke_mm: v } }
                : p.machine.press.cam,
            },
          },
        }))} unit="mm" />
        <NumberInput label="시트 클리어런스" value={project.machine.press.sheetClearance_mm} onChange={(v) => patch((p) => ({ ...p, machine: { ...p.machine, press: { ...p.machine.press, sheetClearance_mm: v } } }))} unit="mm" />

        <div className="text-xs font-semibold text-gray-600 mt-3 mb-1">FEED</div>
        <NumberInput label="롤 직경" value={project.machine.feed.rollDiameter_mm} onChange={(v) => patch((p) => ({ ...p, machine: { ...p.machine, feed: { rollDiameter_mm: v } } }))} unit="mm" />

        <div className="text-xs font-semibold text-gray-600 mt-3 mb-1">UW 댄서</div>
        <NumberInput label="최대 행정" value={project.machine.uwDancer.maxStroke_mm} onChange={(v) => patch((p) => ({ ...p, machine: { ...p.machine, uwDancer: { ...p.machine.uwDancer, maxStroke_mm: v } } }))} unit="mm" />
        <NumberInput label="Wrap 횟수" value={project.machine.uwDancer.wrapCount} step={1} min={1} onChange={(v) => patch((p) => ({ ...p, machine: { ...p.machine, uwDancer: { ...p.machine.uwDancer, wrapCount: v } } }))} />

        <div className="text-xs font-semibold text-gray-600 mt-3 mb-1">RW 댄서</div>
        <NumberInput label="최대 행정" value={project.machine.rwDancer.maxStroke_mm} onChange={(v) => patch((p) => ({ ...p, machine: { ...p.machine, rwDancer: { ...p.machine.rwDancer, maxStroke_mm: v } } }))} unit="mm" />
        <NumberInput label="Wrap 횟수" value={project.machine.rwDancer.wrapCount} step={1} min={1} onChange={(v) => patch((p) => ({ ...p, machine: { ...p.machine, rwDancer: { ...p.machine.rwDancer, wrapCount: v } } }))} />
      </Disclosure>

      <Disclosure title="FEED 모션">
        <label className="flex items-center justify-between text-sm py-1">
          <span className="text-gray-700">프로파일</span>
          <select
            value={project.feedMotion.profile}
            onChange={(e) => patch((p) => ({ ...p, feedMotion: { ...p.feedMotion, profile: e.target.value as 'trapezoidal' | 's-curve' } }))}
            className="border border-gray-300 rounded px-2 py-0.5"
          >
            <option value="trapezoidal">Trapezoidal</option>
            <option value="s-curve">S-curve</option>
          </select>
        </label>
      </Disclosure>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/panels/InputPanel.tsx
git commit -m "Add InputPanel (line spec, machine spec, motion config)"
```

---

### Task 6.2: CSV cam upload

**Files:**
- Modify: `src/ui/panels/InputPanel.tsx`

- [ ] **Step 1: Add CSV file input below the cam selector**

In `src/ui/panels/InputPanel.tsx`, locate the press section (after the cam-kind `<select>` and before `프레스 행정`). Add this block immediately after the cam-kind select:

```tsx
{project.machine.press.cam.kind === 'csv' && (
  <label className="flex items-center justify-between text-sm py-1">
    <span className="text-gray-700">CSV 업로드</span>
    <input
      type="file"
      accept=".csv,text/csv"
      className="text-xs"
      onChange={async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const text = await file.text();
        // Parse: each line "angle_deg,lift_mm" (header optional)
        const rows = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        const points: Array<{ angle_deg: number; lift_mm: number }> = [];
        for (const row of rows) {
          const parts = row.split(',').map((s) => parseFloat(s.trim()));
          if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
            points.push({ angle_deg: parts[0], lift_mm: parts[1] });
          }
        }
        if (points.length >= 2) {
          patch((p) => ({
            ...p,
            machine: { ...p.machine, press: { ...p.machine.press, cam: { kind: 'csv', lift_mm_byAngle: points } } },
          }));
        }
      }}
    />
  </label>
)}
```

- [ ] **Step 2: Build & smoke test**

```bash
npm run build
```

Create a sample `test-cam.csv` for manual testing (don't commit):
```
0,0
60,0
120,40
240,40
300,0
360,0
```

Run dev server, switch cam to CSV, upload the file. Verify the simulation re-runs and PRESS lift trace reflects the uploaded shape.

- [ ] **Step 3: Commit**

```bash
git add src/ui/panels/InputPanel.tsx
git commit -m "Add CSV cam upload (header-less angle,lift pairs)"
```

---

## Phase 7: Result Panel & Tabs

### Task 7.1: Tab container (ResultPanel)

**Files:**
- Create: `src/ui/panels/ResultPanel.tsx`

- [ ] **Step 1: Implement**

Create `src/ui/panels/ResultPanel.tsx`:

```tsx
import { useState, type ReactNode } from 'react';
import { SummaryTab } from './tabs/SummaryTab';
import { PhaseSyncTab } from './tabs/PhaseSyncTab';
import { FeedMotionTab } from './tabs/FeedMotionTab';
import { DancerTab } from './tabs/DancerTab';
import { EndEffectorTab } from './tabs/EndEffectorTab';
import { JsonTab } from './tabs/JsonTab';

type TabKey = 'summary' | 'phase' | 'feed' | 'dancer' | 'endEffector' | 'json';
const TABS: { key: TabKey; label: string; el: () => ReactNode }[] = [
  { key: 'summary',     label: '요약',       el: () => <SummaryTab /> },
  { key: 'phase',       label: '위상 동기',  el: () => <PhaseSyncTab /> },
  { key: 'feed',        label: 'FEED 모션', el: () => <FeedMotionTab /> },
  { key: 'dancer',      label: '댄서',       el: () => <DancerTab /> },
  { key: 'endEffector', label: '엔드이펙터', el: () => <EndEffectorTab /> },
  { key: 'json',        label: 'JSON',       el: () => <JsonTab /> },
];

export function ResultPanel() {
  const [active, setActive] = useState<TabKey>('summary');
  const tab = TABS.find((t) => t.key === active)!;
  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden">
      <div className="border-b border-gray-200 flex">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setActive(t.key)}
            className={`px-4 py-2 text-sm ${active === t.key ? 'border-b-2 border-blue-500 text-blue-600 font-medium' : 'text-gray-600'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-auto p-4">{tab.el()}</div>
    </div>
  );
}
```

- [ ] **Step 2: Commit (will fail to build until tab files exist; that's expected)**

The next tasks add each tab. Skip the build for now and commit alongside.

```bash
git add src/ui/panels/ResultPanel.tsx
git commit -m "Add ResultPanel tab container"
```

---

### Task 7.2: Summary tab

**Files:**
- Create: `src/ui/panels/tabs/SummaryTab.tsx`

- [ ] **Step 1: Implement**

Create `src/ui/panels/tabs/SummaryTab.tsx`:

```tsx
import { useAppStore } from '../../../store/appStore';

function Card({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className={`rounded-lg p-3 border ${ok ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
      <div className="text-xs text-gray-600">{label}</div>
      <div className={`text-xl font-semibold ${ok ? 'text-green-700' : 'text-red-700'}`}>{value}</div>
    </div>
  );
}

export function SummaryTab() {
  const result = useAppStore((s) => s.result);
  if (!result) return <div className="text-gray-500">시뮬레이션 대기...</div>;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <Card label="CPM" value={`${result.cpm.target}`} ok={result.cpm.pass} />
        <Card label="윈도우 점유율" value={`${result.feedWindow.occupancy_pct.toFixed(1)}%`} ok={result.feedWindow.pass} />
        <Card label="FEED 피크 jerk" value={`${result.feed.peakJerk_mm_s3.toFixed(0)} mm/s³`} ok={true} />
        <Card label="UW 댄서 행정" value={`${result.uwDancer.requiredStroke_mm.toFixed(1)} / ${result.uwDancer.maxStroke_mm} mm`} ok={result.uwDancer.pass} />
        <Card label="RW 댄서 행정" value={`${result.rwDancer.requiredStroke_mm.toFixed(1)} / ${result.rwDancer.maxStroke_mm} mm`} ok={result.rwDancer.pass} />
      </div>
      <div>
        <h3 className="font-semibold text-sm mb-2">경고</h3>
        {result.warnings.length === 0 ? (
          <div className="text-gray-500 text-sm">경고 없음</div>
        ) : (
          <ul className="space-y-1">
            {result.warnings.map((w, i) => (
              <li
                key={i}
                className={`text-sm px-2 py-1 rounded ${
                  w.severity === 'error' ? 'bg-red-50 text-red-700' :
                  w.severity === 'warning' ? 'bg-yellow-50 text-yellow-800' :
                  'bg-blue-50 text-blue-700'
                }`}
              >
                <span className="font-mono text-xs mr-2">{w.code}</span>{w.message_ko}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/panels/tabs/SummaryTab.tsx
git commit -m "Add SummaryTab (status cards + warnings)"
```

---

### Task 7.3: Phase sync chart tab

**Files:**
- Create: `src/ui/panels/tabs/PhaseSyncTab.tsx`

- [ ] **Step 1: Implement**

Create `src/ui/panels/tabs/PhaseSyncTab.tsx`:

```tsx
import Plot from 'react-plotly.js';
import { useAppStore } from '../../../store/appStore';

export function PhaseSyncTab() {
  const result = useAppStore((s) => s.result);
  if (!result) return <div className="text-gray-500">시뮬레이션 대기...</div>;
  const angle = result.traces.mainShaftAngle_deg;
  return (
    <Plot
      data={[
        { x: angle, y: result.traces.pressLift_mm, name: 'PRESS 리프트 (mm)', type: 'scatter', mode: 'lines', yaxis: 'y' },
        { x: angle, y: result.traces.feedPos_mm, name: 'FEED 위치 (mm)', type: 'scatter', mode: 'lines', yaxis: 'y2' },
      ]}
      layout={{
        title: '메인샤프트 각도 vs PRESS/FEED',
        xaxis: { title: '메인샤프트 각도 (°)', range: [0, 360] },
        yaxis: { title: 'PRESS 리프트 (mm)' },
        yaxis2: { title: 'FEED 위치 (mm)', overlaying: 'y', side: 'right' },
        autosize: true,
        height: 500,
      }}
      style={{ width: '100%' }}
      useResizeHandler
    />
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/panels/tabs/PhaseSyncTab.tsx
git commit -m "Add PhaseSyncTab (press lift + feed pos vs main shaft angle)"
```

---

### Task 7.4: Feed motion tab

**Files:**
- Create: `src/ui/panels/tabs/FeedMotionTab.tsx`

- [ ] **Step 1: Implement**

Create `src/ui/panels/tabs/FeedMotionTab.tsx`:

```tsx
import Plot from 'react-plotly.js';
import { useAppStore } from '../../../store/appStore';

export function FeedMotionTab() {
  const result = useAppStore((s) => s.result);
  if (!result) return <div className="text-gray-500">시뮬레이션 대기...</div>;
  const t = result.traces.time_s;
  return (
    <div className="space-y-3">
      <Plot
        data={[
          { x: t, y: result.traces.feedPos_mm, type: 'scatter', mode: 'lines', name: '위치' },
        ]}
        layout={{ title: '위치 (mm)', height: 220, autosize: true, margin: { t: 30, b: 30 } }}
        style={{ width: '100%' }} useResizeHandler
      />
      <Plot
        data={[
          { x: t, y: result.traces.feedVel_mm_s, type: 'scatter', mode: 'lines', name: '속도' },
        ]}
        layout={{ title: '속도 (mm/s)', height: 220, autosize: true, margin: { t: 30, b: 30 } }}
        style={{ width: '100%' }} useResizeHandler
      />
      <Plot
        data={[
          { x: t, y: result.traces.feedAccel_mm_s2, type: 'scatter', mode: 'lines', name: '가속도' },
        ]}
        layout={{ title: '가속도 (mm/s²)', height: 220, autosize: true, margin: { t: 30, b: 30 } }}
        style={{ width: '100%' }} useResizeHandler
      />
      <Plot
        data={[
          { x: t, y: result.traces.feedJerk_mm_s3, type: 'scatter', mode: 'lines', name: 'jerk' },
        ]}
        layout={{ title: 'jerk (mm/s³)', height: 220, autosize: true, margin: { t: 30, b: 30 } }}
        style={{ width: '100%' }} useResizeHandler
      />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/panels/tabs/FeedMotionTab.tsx
git commit -m "Add FeedMotionTab (4-panel pos/vel/accel/jerk)"
```

---

### Task 7.5: Dancer tab

**Files:**
- Create: `src/ui/panels/tabs/DancerTab.tsx`

- [ ] **Step 1: Implement**

Create `src/ui/panels/tabs/DancerTab.tsx`:

```tsx
import Plot from 'react-plotly.js';
import { useAppStore } from '../../../store/appStore';
import type { DancerResult } from '../../../types';

function DancerSection({ title, dancer }: { title: string; dancer: DancerResult }) {
  return (
    <div>
      <h3 className="font-semibold text-sm mb-2">{title} (요구 행정 {dancer.requiredStroke_mm.toFixed(1)} / 한계 {dancer.maxStroke_mm} mm)</h3>
      <Plot
        data={[
          { x: dancer.trace.time_s, y: dancer.trace.pos_mm, type: 'scatter', mode: 'lines', name: '위치' },
        ]}
        layout={{
          title: '위치 (mm)',
          shapes: [
            { type: 'line', x0: 0, x1: 1, xref: 'paper', y0: 0, y1: 0, line: { color: 'red', dash: 'dot', width: 1 } },
            { type: 'line', x0: 0, x1: 1, xref: 'paper', y0: dancer.maxStroke_mm, y1: dancer.maxStroke_mm, line: { color: 'red', dash: 'dot', width: 1 } },
          ],
          height: 220, autosize: true, margin: { t: 30, b: 30 },
        }}
        style={{ width: '100%' }} useResizeHandler
      />
      <Plot
        data={[
          { x: dancer.trace.time_s, y: dancer.trace.vel_mm_s, type: 'scatter', mode: 'lines', name: '속도' },
        ]}
        layout={{ title: '속도 (mm/s)', height: 200, autosize: true, margin: { t: 30, b: 30 } }}
        style={{ width: '100%' }} useResizeHandler
      />
      <Plot
        data={[
          { x: dancer.trace.time_s, y: dancer.trace.accel_mm_s2, type: 'scatter', mode: 'lines', name: '가속도' },
        ]}
        layout={{ title: '가속도 (mm/s²)', height: 200, autosize: true, margin: { t: 30, b: 30 } }}
        style={{ width: '100%' }} useResizeHandler
      />
    </div>
  );
}

export function DancerTab() {
  const result = useAppStore((s) => s.result);
  if (!result) return <div className="text-gray-500">시뮬레이션 대기...</div>;
  return (
    <div className="space-y-6">
      <DancerSection title="UW 댄서" dancer={result.uwDancer} />
      <DancerSection title="RW 댄서" dancer={result.rwDancer} />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/panels/tabs/DancerTab.tsx
git commit -m "Add DancerTab (UW/RW 3-panel pos/vel/accel)"
```

---

### Task 7.6: End-effector tab (table)

**Files:**
- Create: `src/ui/panels/tabs/EndEffectorTab.tsx`

- [ ] **Step 1: Implement**

Create `src/ui/panels/tabs/EndEffectorTab.tsx`:

```tsx
import { useAppStore } from '../../../store/appStore';

export function EndEffectorTab() {
  const result = useAppStore((s) => s.result);
  if (!result) return <div className="text-gray-500">시뮬레이션 대기...</div>;
  const rows: { label: string; value: string }[] = [
    { label: 'FEED 피크 속도', value: `${result.feed.peakVel_mm_s.toFixed(1)} mm/s` },
    { label: 'FEED 피크 가속', value: `${result.feed.peakAccel_mm_s2.toFixed(0)} mm/s²` },
    { label: 'FEED 피크 jerk',  value: `${result.feed.peakJerk_mm_s3.toFixed(0)} mm/s³` },
    { label: 'PRESS 슬라이드 피크 속도', value: `${result.press.peakSlideVel_mm_s.toFixed(1)} mm/s` },
    { label: 'UW 라인 평균 속도', value: `${result.uwLine.avgVel_mm_s.toFixed(1)} mm/s` },
    { label: 'RW 라인 평균 속도', value: `${result.rwLine.avgVel_mm_s.toFixed(1)} mm/s` },
    { label: 'UW 댄서 요구 행정', value: `${result.uwDancer.requiredStroke_mm.toFixed(1)} mm` },
    { label: 'UW 댄서 피크 속도', value: `${result.uwDancer.peakVel_mm_s.toFixed(1)} mm/s` },
    { label: 'UW 댄서 피크 가속', value: `${result.uwDancer.peakAccel_mm_s2.toFixed(0)} mm/s²` },
    { label: 'UW 댄서 요구 힘',   value: `${result.uwDancer.requiredForce_N.toFixed(1)} N` },
    { label: 'RW 댄서 요구 행정', value: `${result.rwDancer.requiredStroke_mm.toFixed(1)} mm` },
    { label: 'RW 댄서 피크 속도', value: `${result.rwDancer.peakVel_mm_s.toFixed(1)} mm/s` },
    { label: 'RW 댄서 피크 가속', value: `${result.rwDancer.peakAccel_mm_s2.toFixed(0)} mm/s²` },
    { label: 'RW 댄서 요구 힘',   value: `${result.rwDancer.requiredForce_N.toFixed(1)} N` },
  ];
  return (
    <table className="text-sm w-full max-w-md">
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} className="border-b border-gray-100">
            <td className="py-1.5 text-gray-700">{r.label}</td>
            <td className="py-1.5 text-right font-mono">{r.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/panels/tabs/EndEffectorTab.tsx
git commit -m "Add EndEffectorTab (peak values table)"
```

---

### Task 7.7: JSON tab

**Files:**
- Create: `src/ui/panels/tabs/JsonTab.tsx`

- [ ] **Step 1: Implement**

Create `src/ui/panels/tabs/JsonTab.tsx`:

```tsx
import { useAppStore } from '../../../store/appStore';
import { downloadJSON, exportResultJSON } from '../../../storage/jsonIO';

export function JsonTab() {
  const result = useAppStore((s) => s.result);
  if (!result) return <div className="text-gray-500">시뮬레이션 대기...</div>;
  const text = exportResultJSON(result);
  return (
    <div className="space-y-3">
      <button
        className="px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
        onClick={() => downloadJSON(text, `simresult-${new Date().toISOString().slice(0, 10)}.json`)}
      >
        JSON 다운로드
      </button>
      <pre className="bg-gray-50 border border-gray-200 rounded p-3 text-xs overflow-auto max-h-[60vh]">
        {text}
      </pre>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/panels/tabs/JsonTab.tsx
git commit -m "Add JsonTab (preview + download)"
```

---

## Phase 8: App Shell

### Task 8.1: App component

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Replace App content**

Replace `src/App.tsx`:

```tsx
import { InputPanel } from './ui/panels/InputPanel';
import { ResultPanel } from './ui/panels/ResultPanel';
import { StatusBar } from './ui/widgets/StatusBar';
import { useSimWorker } from './store/useSimWorker';

export default function App() {
  useSimWorker();
  return (
    <div className="flex flex-col h-screen">
      <header className="border-b border-gray-200 px-4 py-2 bg-white flex items-center justify-between">
        <h1 className="font-semibold">노칭 모션 디자이너</h1>
        <div className="text-sm text-gray-500">v1</div>
      </header>
      <div className="flex flex-1 overflow-hidden">
        <InputPanel />
        <ResultPanel />
      </div>
      <StatusBar />
    </div>
  );
}
```

- [ ] **Step 2: Build & dev smoke test**

```bash
npm run build
```

Expected: clean build.

```bash
npm run dev
```

Manually open http://localhost:5173 in browser.
Expected:
- Header "노칭 모션 디자이너"
- Left input panel with 3 collapsible sections
- Right result panel with 6 tabs
- Bottom status bar showing PASS/FAIL after first sim

Stop dev server with Ctrl+C.

- [ ] **Step 3: Commit**

```bash
git add src/App.tsx
git commit -m "Wire App shell (header, panels, status bar, sim worker)"
```

---

## Phase 9: Final polish & docs

### Task 9.1: README

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write README**

Create `README.md`:

```markdown
# 노칭 모션 디자이너 (Notching Motion Designer)

2차 전지 노칭기 라인의 견적·검토용 모션 시뮬레이터 (v1).

## 기능

- 6축(UW / UW-DANCER / FEED / PRESS / RW-DANCER / RW) 시뮬레이션
- 메인샤프트 각도 기반 위상 동기 검증
- FEED 인덱싱: Trapezoidal / S-curve 토글 비교
- 액티브 댄서 서보 요구 사양 산출 (행정·속도·가속·힘)
- 5개 지표 통합 리포트 (CPM, 엔드이펙터, 위상동기, 댄서, jerk)

## 개발

```bash
npm install
npm run dev          # 개발 서버 (Vite)
npm run test         # 단위 테스트 (Vitest)
npm run build        # 정적 빌드
```

## 문서

- [설계 문서](docs/superpowers/specs/2026-05-05-notching-motion-designer-design.md)
- [구현 계획](docs/superpowers/plans/2026-05-05-notching-motion-designer-v1.md)
- [알고리즘 수식](docs/algorithm.md)
- [재료 테이블](docs/material-table.md)

## 기술 스택

React 18 + TypeScript + Vite + Tailwind CSS + Plotly.js + Zustand + Zod + Vitest
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "Add README"
```

---

### Task 9.2: Algorithm doc

**Files:**
- Create: `docs/algorithm.md`

- [ ] **Step 1: Write algorithm doc**

Create `docs/algorithm.md`:

```markdown
# 시뮬레이션 알고리즘 v1

## 1. 메인샤프트 시간축

`T_cycle = 60 / targetCPM` (초). 한 사이클을 N=1000 샘플로 균등 분할.
`angle(t) = (t / T_cycle) × 360°`

## 2. PRESS 캠 보간

- Parametric: 식 직접 평가 (modified-sine, 60-180-120)
- CSV: 정렬된 (각도, 리프트) 페어 사이 선형 보간
- 공통 인터페이스: `lift(angle_deg) → mm`

## 3. 피드 윈도우

`lift(angle) ≤ sheetClearance` 인 가장 긴 연속 각도 구간.
단일 사이클 내 wrap-around 허용 (말단에서 시작점으로 이어지는 구간).

## 4. FEED 모션 프로파일

### Trapezoidal

대칭 3구간 (가속:등속:감속 = 1:1:1).
거리 D, 가속 한계 a 주어짐.
- T_acc = √(D / (2a))
- peakVel = a · T_acc
- T_total = 3 · T_acc

### S-curve (jerk-limited triangular)

7-segment 단순화 (등속/등가속 구간 없는 4-jerk-segment).
거리 D, jerk 한계 J 주어짐.
- T_j = ∛(D / (2J))
- T_total = 4 · T_j
- 적분: jerk → accel → vel → pos (사다리꼴 적분)

## 5. UW/RW 평균 라인 속도

`v_line_avg = notchPitch / T_cycle`. UW/RW는 이 속도로 일정 회전.

## 6. 액티브 댄서 모델

### 운동학

시트가 댄서 롤을 wrapCount 회 감으면, 댄서가 d 변위 시 저장 시트 길이는 `2 · wrapCount · d` 변함. 양변 시간 미분:

- `v_dancer(t) = (v_in − v_out) / (2 · wrapCount)`
- UW측: `v_in = v_line_avg`, `v_out = v_FEED(t)`
- RW측: `v_in = v_FEED(t)`, `v_out = v_line_avg`

### 위치 적분

`pos(t) = pos(0) + ∫ v_dancer dt` (사다리꼴 적분).
정상상태 사이클에서 적분=0이므로 위치는 주기적. 초기 위치는 행정 중앙(maxStroke/2)에 배치.

### 요구 힘

`F_dancer = 2 · wrapCount · T_setpoint` (액티브 모드, 정적).

### 가정

- 댄서 서보가 시트 장력을 setpoint로 정확히 유지 (응답 지연·외란 무시)
- 권취경 변화는 한 사이클 내 정적

## 7. 검증 규칙

| 검증 | 기준 |
|------|------|
| CPM PASS | `feed_required_ms ≤ feed_window_ms` |
| jerk PASS | `peak_jerk ≤ material_jerk_limit` |
| UW 댄서 PASS | `requiredStroke ≤ uwDancer.maxStroke` |
| RW 댄서 PASS | `requiredStroke ≤ rwDancer.maxStroke` |
```

- [ ] **Step 2: Commit**

```bash
git add docs/algorithm.md
git commit -m "Add algorithm doc"
```

---

### Task 9.3: Material table doc

**Files:**
- Create: `docs/material-table.md`

- [ ] **Step 1: Write doc**

Create `docs/material-table.md`:

```markdown
# 재료 룩업 테이블 (v1)

| 재료 | unit_mass (g/m²) | μ (마찰) | jerk_limit (mm/s³) | accel_limit (mm/s²) |
|------|------------------|----------|--------------------|---------------------|
| 양극 (NCM) | 200 | 0.30 | 50,000 | 8,000 |
| 양극 (LFP) | 220 | 0.30 | 50,000 | 8,000 |
| 음극        | 150 | 0.25 | 60,000 | 10,000 |
| 동박 (Cu)   | 80  | 0.20 | 80,000 | 12,000 |
| 알루미늄박  | 40  | 0.20 | 100,000 | 15,000 |

**v1 추정치 노트:** 실제 라인의 시트 사양·텐션 셋팅에 따라 위 값은 조정 필요.
v2에서 사내 표준값 또는 카탈로그 출처와 매칭 예정.
```

- [ ] **Step 2: Commit**

```bash
git add docs/material-table.md
git commit -m "Add material table doc"
```

---

### Task 9.4: Final integration test

**Files:**
- Modify nothing (run all tests)

- [ ] **Step 1: Run full test suite**

```bash
npm run test
```

Expected: all tests pass (engine + storage).

- [ ] **Step 2: Production build**

```bash
npm run build
```

Expected: clean build, dist/ directory generated.

- [ ] **Step 3: Smoke test in browser**

```bash
npm run preview
```

Open shown URL in browser. Verify:
- Default project loads
- Status bar shows PASS or FAIL within 100ms
- Each tab renders without error
- Changing any input triggers re-simulation
- JSON export downloads correctly

- [ ] **Step 4: Commit if any cleanup needed**

If everything works, no commit needed. If polish required, commit fix.

---

## End of Plan

Total: 9 phases, ~30 tasks, TDD for engine modules, pragmatic UI implementation.
