import { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../../../store/appStore';
import type { SimResult } from '../../../types';

const W = 1100;
const H = 320;
const SHEET_Y = 200;

type Layout = {
  uwReel: { x: number; y: number; r: number };
  uwDancerBase: { x: number; ymin: number; ymax: number };
  feed: { x: number; y: number; r: number };
  press: { x: number; topY: number; bottomY: number };
  rwDancerBase: { x: number; ymin: number; ymax: number };
  rwReel: { x: number; y: number; r: number };
};

const LAYOUT: Layout = {
  uwReel:        { x: 80,   y: SHEET_Y, r: 50 },
  uwDancerBase:  { x: 280,  ymin: 110, ymax: 250 },
  feed:          { x: 480,  y: SHEET_Y, r: 28 },
  press:         { x: 600,  topY: 60,  bottomY: SHEET_Y - 8 },
  rwDancerBase:  { x: 800,  ymin: 110, ymax: 250 },
  rwReel:        { x: 1000, y: SHEET_Y, r: 50 },
};

function sampleAt(arr: number[], t: number, T: number): number {
  if (arr.length === 0) return 0;
  const idx = Math.max(0, Math.min(arr.length - 1, Math.floor((t / T) * (arr.length - 1))));
  return arr[idx];
}

function mapDancerPos(pos_mm: number, max_mm: number, base: { ymin: number; ymax: number }): number {
  const range = base.ymax - base.ymin;
  const frac = max_mm > 0 ? Math.max(0, Math.min(1, pos_mm / max_mm)) : 0.5;
  return base.ymax - frac * range;
}

function mapPressPos(lift_mm: number, strokeLen_mm: number, p: { topY: number; bottomY: number }): number {
  const range = p.bottomY - p.topY;
  const frac = strokeLen_mm > 0 ? Math.max(0, Math.min(1, lift_mm / strokeLen_mm)) : 0;
  return p.bottomY - frac * range;
}

function buildSheetPath(uwDancerY: number, rwDancerY: number): string {
  const L = LAYOUT;
  return [
    `M ${L.uwReel.x + L.uwReel.r} ${SHEET_Y}`,
    `L ${L.uwDancerBase.x - 30} ${SHEET_Y}`,
    `L ${L.uwDancerBase.x} ${uwDancerY + 10}`,
    `L ${L.uwDancerBase.x + 30} ${SHEET_Y}`,
    `L ${L.feed.x - L.feed.r} ${SHEET_Y}`,
    `M ${L.feed.x + L.feed.r} ${SHEET_Y}`,
    `L ${L.press.x - 25} ${SHEET_Y}`,
    `L ${L.press.x + 25} ${SHEET_Y}`,
    `L ${L.rwDancerBase.x - 30} ${SHEET_Y}`,
    `L ${L.rwDancerBase.x} ${rwDancerY + 10}`,
    `L ${L.rwDancerBase.x + 30} ${SHEET_Y}`,
    `L ${L.rwReel.x - L.rwReel.r} ${SHEET_Y}`,
  ].join(' ');
}

function notchesInRange(
  startX: number,
  endX: number,
  cumulativeAdvance_mm: number,
  pitch_mm: number,
  visualPitchPx: number,
  keyPrefix: string,
) {
  const numNotches = Math.ceil((endX - startX) / visualPitchPx) + 2;
  const advancePx = (cumulativeAdvance_mm / pitch_mm) * visualPitchPx;
  const offsetPx = ((advancePx % visualPitchPx) + visualPitchPx) % visualPitchPx;
  const marks = [];
  for (let i = 0; i < numNotches; i++) {
    const x = startX + i * visualPitchPx + offsetPx;
    if (x < startX || x > endX) continue;
    marks.push(
      <line key={`${keyPrefix}-${i}`} x1={x} y1={SHEET_Y - 6} x2={x} y2={SHEET_Y + 6} stroke="#dc2626" strokeWidth={2} />,
    );
  }
  return marks;
}

function NotchMarks({
  cumulativeAdvanceFeed_mm,
  cumulativeAdvanceContinuous_mm,
  notchPitch_mm,
}: {
  cumulativeAdvanceFeed_mm: number;
  cumulativeAdvanceContinuous_mm: number;
  notchPitch_mm: number;
}) {
  const visualPitchPx = 70;
  // Section 1: PRESS punch location → RW dancer (intermittent, follows FEED indexing)
  const sec1Start = LAYOUT.press.x + 25;
  const sec1End = LAYOUT.rwDancerBase.x - 30;
  // Section 2: RW dancer → RW reel (continuous at average line speed)
  const sec2Start = LAYOUT.rwDancerBase.x + 30;
  const sec2End = LAYOUT.rwReel.x - LAYOUT.rwReel.r;
  return (
    <g>
      {notchesInRange(sec1Start, sec1End, cumulativeAdvanceFeed_mm, notchPitch_mm, visualPitchPx, 'feed')}
      {notchesInRange(sec2Start, sec2End, cumulativeAdvanceContinuous_mm, notchPitch_mm, visualPitchPx, 'cont')}
    </g>
  );
}

function rotateRollIndicator(cx: number, cy: number, r: number, angle_deg: number, color = '#374151') {
  const rad = (angle_deg * Math.PI) / 180;
  const x2 = cx + r * 0.85 * Math.cos(rad);
  const y2 = cy + r * 0.85 * Math.sin(rad);
  return <line x1={cx} y1={cy} x2={x2} y2={y2} stroke={color} strokeWidth={2} />;
}

function Frame({ result, t, virtT, cumulativeAdvanceFeed_mm, cumulativeAdvanceContinuous_mm, pressStroke_mm, notchPitch_mm }: { result: SimResult; t: number; virtT: number; cumulativeAdvanceFeed_mm: number; cumulativeAdvanceContinuous_mm: number; pressStroke_mm: number; notchPitch_mm: number }) {
  const T = result.traces.time_s[result.traces.time_s.length - 1] || 1;
  const pressLift = sampleAt(result.traces.pressLift_mm, t, T);
  const uwDancerPos = sampleAt(result.uwDancer.trace.pos_mm, t, T);
  const rwDancerPos = sampleAt(result.rwDancer.trace.pos_mm, t, T);

  const uwDancerY = mapDancerPos(uwDancerPos, result.uwDancer.maxStroke_mm, LAYOUT.uwDancerBase);
  const rwDancerY = mapDancerPos(rwDancerPos, result.rwDancer.maxStroke_mm, LAYOUT.rwDancerBase);

  const pressY = mapPressPos(pressLift, pressStroke_mm || 1, LAYOUT.press);

  // Roll rotation indicators — use virtual time so they don't snap at cycle boundary.
  const v_avg = result.uwLine.avgVel_mm_s;
  const uwRollAngle = ((virtT * v_avg) / 50 * 360) % 360;
  const rwRollAngle = ((virtT * v_avg) / 50 * 360) % 360;
  // FEED roll rotates with cumulative sheet advance — also continuous across cycles.
  const feedRollAngle = ((cumulativeAdvanceFeed_mm / 30) * 360) % 360;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" style={{ background: '#fafafa' }}>
      {/* labels */}
      <g fontSize="11" fill="#6b7280" textAnchor="middle">
        <text x={LAYOUT.uwReel.x} y={30}>UW</text>
        <text x={LAYOUT.uwDancerBase.x} y={30}>UW-DANCER</text>
        <text x={LAYOUT.feed.x} y={30}>FEED</text>
        <text x={LAYOUT.press.x} y={30}>PRESS</text>
        <text x={LAYOUT.rwDancerBase.x} y={30}>RW-DANCER</text>
        <text x={LAYOUT.rwReel.x} y={30}>RW</text>
      </g>

      {/* dancer guide rails */}
      <line x1={LAYOUT.uwDancerBase.x} y1={LAYOUT.uwDancerBase.ymin - 5} x2={LAYOUT.uwDancerBase.x} y2={LAYOUT.uwDancerBase.ymax + 5} stroke="#d1d5db" strokeWidth={1} strokeDasharray="3,3" />
      <line x1={LAYOUT.rwDancerBase.x} y1={LAYOUT.rwDancerBase.ymin - 5} x2={LAYOUT.rwDancerBase.x} y2={LAYOUT.rwDancerBase.ymax + 5} stroke="#d1d5db" strokeWidth={1} strokeDasharray="3,3" />

      {/* press guide rails */}
      <line x1={LAYOUT.press.x - 30} y1={LAYOUT.press.topY} x2={LAYOUT.press.x - 30} y2={LAYOUT.press.bottomY} stroke="#d1d5db" strokeWidth={1} strokeDasharray="3,3" />
      <line x1={LAYOUT.press.x + 30} y1={LAYOUT.press.topY} x2={LAYOUT.press.x + 30} y2={LAYOUT.press.bottomY} stroke="#d1d5db" strokeWidth={1} strokeDasharray="3,3" />

      {/* sheet line */}
      <path d={buildSheetPath(uwDancerY, rwDancerY)} stroke="#3b82f6" strokeWidth={2} fill="none" />

      {/* notches on sheet */}
      <NotchMarks
        cumulativeAdvanceFeed_mm={cumulativeAdvanceFeed_mm}
        cumulativeAdvanceContinuous_mm={cumulativeAdvanceContinuous_mm}
        notchPitch_mm={notchPitch_mm}
      />

      {/* UW reel */}
      <circle cx={LAYOUT.uwReel.x} cy={LAYOUT.uwReel.y} r={LAYOUT.uwReel.r} fill="#fef3c7" stroke="#92400e" strokeWidth={2} />
      {rotateRollIndicator(LAYOUT.uwReel.x, LAYOUT.uwReel.y, LAYOUT.uwReel.r, uwRollAngle, '#92400e')}

      {/* UW dancer */}
      <rect x={LAYOUT.uwDancerBase.x - 14} y={uwDancerY} width={28} height={20} rx={3} fill="#bfdbfe" stroke="#1d4ed8" strokeWidth={2} />

      {/* FEED roll */}
      <circle cx={LAYOUT.feed.x} cy={LAYOUT.feed.y} r={LAYOUT.feed.r} fill="#e5e7eb" stroke="#374151" strokeWidth={2} />
      {rotateRollIndicator(LAYOUT.feed.x, LAYOUT.feed.y, LAYOUT.feed.r, feedRollAngle)}

      {/* PRESS slide */}
      <rect x={LAYOUT.press.x - 30} y={pressY - 30} width={60} height={30} fill="#fecaca" stroke="#b91c1c" strokeWidth={2} />
      <rect x={LAYOUT.press.x - 35} y={pressY - 8} width={70} height={8} fill="#b91c1c" />

      {/* PRESS die (fixed bottom) */}
      <rect x={LAYOUT.press.x - 35} y={SHEET_Y + 4} width={70} height={20} fill="#7f1d1d" />

      {/* RW dancer */}
      <rect x={LAYOUT.rwDancerBase.x - 14} y={rwDancerY} width={28} height={20} rx={3} fill="#bfdbfe" stroke="#1d4ed8" strokeWidth={2} />

      {/* RW reel */}
      <circle cx={LAYOUT.rwReel.x} cy={LAYOUT.rwReel.y} r={LAYOUT.rwReel.r} fill="#fef3c7" stroke="#92400e" strokeWidth={2} />
      {rotateRollIndicator(LAYOUT.rwReel.x, LAYOUT.rwReel.y, LAYOUT.rwReel.r, rwRollAngle, '#92400e')}

      {/* time readout */}
      <text x={20} y={H - 15} fontSize="12" fill="#374151" fontFamily="monospace">
        t = {(t * 1000).toFixed(0)} ms / {(T * 1000).toFixed(0)} ms (각도 {((t / T) * 360).toFixed(0)}°)
      </text>
    </svg>
  );
}

export function LineAnimationTab() {
  const result = useAppStore((s) => s.result);
  const project = useAppStore((s) => s.project);
  // virtT is cumulative virtual time — never wraps; t = virtT % T for sampling traces.
  const [virtT, setVirtT] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(0.3);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);

  const T = result?.traces.time_s[result.traces.time_s.length - 1] ?? 1;

  useEffect(() => {
    if (!playing || !result) return;
    const tick = (now: number) => {
      const dt = lastTickRef.current === 0 ? 0 : (now - lastTickRef.current) / 1000;
      lastTickRef.current = now;
      setVirtT((prev) => prev + dt * speed);
      rafRef.current = requestAnimationFrame(tick);
    };
    lastTickRef.current = 0;
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastTickRef.current = 0;
    };
  }, [playing, speed, T, result]);

  if (!result) return <div className="text-gray-500">시뮬레이션 대기...</div>;

  const cycleCount = Math.floor(virtT / T);
  const t = virtT - cycleCount * T;
  const feedPosWithin = sampleAt(result.traces.feedPos_mm, t, T);
  // Sheet between PRESS and RW dancer travels with FEED (intermittent)
  const cumulativeAdvanceFeed_mm = cycleCount * project.line.notchPitch_mm + feedPosWithin;
  // Sheet between RW dancer and RW reel travels at average line speed (continuous)
  const cumulativeAdvanceContinuous_mm = virtT * result.uwLine.avgVel_mm_s;

  return (
    <div className="space-y-3">
      <Frame
        result={result}
        t={t}
        virtT={virtT}
        cumulativeAdvanceFeed_mm={cumulativeAdvanceFeed_mm}
        cumulativeAdvanceContinuous_mm={cumulativeAdvanceContinuous_mm}
        pressStroke_mm={project.machine.press.strokeLength_mm}
        notchPitch_mm={project.line.notchPitch_mm}
      />

      <div className="flex items-center gap-3 px-2">
        <button
          onClick={() => setPlaying((p) => !p)}
          className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 w-20"
        >
          {playing ? '⏸ 일시정지' : '▶ 재생'}
        </button>

        <label className="text-sm text-gray-600">속도</label>
        <input
          type="range"
          min={0.05}
          max={1}
          step={0.05}
          value={speed}
          onChange={(e) => setSpeed(parseFloat(e.target.value))}
          className="w-32"
        />
        <span className="text-xs font-mono text-gray-500 w-12">{speed.toFixed(2)}x</span>

        <label className="text-sm text-gray-600 ml-4">시간</label>
        <input
          type="range"
          min={0}
          max={T}
          step={T / 200}
          value={t}
          onChange={(e) => {
            setPlaying(false);
            const newT = parseFloat(e.target.value);
            setVirtT(cycleCount * T + newT);
          }}
          className="flex-1"
        />
      </div>

      <div className="text-xs text-gray-500 px-2">
        UW/RW(노란 원): 연속 회전 · UW/RW 댄서(파란 박스): 상하 왕복 · FEED(회색 원): 단속 회전 · PRESS(빨강): 상하 직동 · 시트(파란 선) + 노치(빨강 마크)
      </div>
    </div>
  );
}
