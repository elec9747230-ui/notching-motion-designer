import Plot from 'react-plotly.js';
import { useAppStore } from '../../../store/appStore';
import type { DancerResult } from '../../../types';

function DancerSection({ title, dancer }: { title: string; dancer: DancerResult }) {
  return (
    <div>
      <h3 className="font-semibold text-sm mb-2">{title} (요구 행정 {dancer.requiredStroke_mm.toFixed(1)} / 한계 {dancer.maxStroke_mm} mm)</h3>
      <Plot
        data={[{ x: dancer.trace.time_s, y: dancer.trace.pos_mm, type: 'scatter', mode: 'lines', name: '위치' }]}
        layout={{
          title: { text: '위치 (mm)' },
          shapes: [
            { type: 'line', x0: 0, x1: 1, xref: 'paper', y0: 0, y1: 0, line: { color: 'red', dash: 'dot', width: 1 } },
            { type: 'line', x0: 0, x1: 1, xref: 'paper', y0: dancer.maxStroke_mm, y1: dancer.maxStroke_mm, line: { color: 'red', dash: 'dot', width: 1 } },
          ],
          height: 220, autosize: true, margin: { t: 30, b: 30 },
        }}
        style={{ width: '100%' }} useResizeHandler
      />
      <Plot
        data={[{ x: dancer.trace.time_s, y: dancer.trace.vel_mm_s, type: 'scatter', mode: 'lines', name: '속도' }]}
        layout={{ title: { text: '속도 (mm/s)' }, height: 200, autosize: true, margin: { t: 30, b: 30 } }}
        style={{ width: '100%' }} useResizeHandler
      />
      <Plot
        data={[{ x: dancer.trace.time_s, y: dancer.trace.accel_mm_s2, type: 'scatter', mode: 'lines', name: '가속도' }]}
        layout={{ title: { text: '가속도 (mm/s²)' }, height: 200, autosize: true, margin: { t: 30, b: 30 } }}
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
