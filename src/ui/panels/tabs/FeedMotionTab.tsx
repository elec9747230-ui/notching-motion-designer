import Plot from 'react-plotly.js';
import { useAppStore } from '../../../store/appStore';

export function FeedMotionTab() {
  const result = useAppStore((s) => s.result);
  if (!result) return <div className="text-gray-500">시뮬레이션 대기...</div>;
  const t = result.traces.time_s;
  return (
    <div className="space-y-3">
      <Plot
        data={[{ x: t, y: result.traces.feedPos_mm, type: 'scatter', mode: 'lines', name: '위치' }]}
        layout={{ title: { text: '위치 (mm)' }, height: 220, autosize: true, margin: { t: 30, b: 30 } }}
        style={{ width: '100%' }} useResizeHandler
      />
      <Plot
        data={[{ x: t, y: result.traces.feedVel_mm_s, type: 'scatter', mode: 'lines', name: '속도' }]}
        layout={{ title: { text: '속도 (mm/s)' }, height: 220, autosize: true, margin: { t: 30, b: 30 } }}
        style={{ width: '100%' }} useResizeHandler
      />
      <Plot
        data={[{ x: t, y: result.traces.feedAccel_mm_s2, type: 'scatter', mode: 'lines', name: '가속도' }]}
        layout={{ title: { text: '가속도 (mm/s²)' }, height: 220, autosize: true, margin: { t: 30, b: 30 } }}
        style={{ width: '100%' }} useResizeHandler
      />
      <Plot
        data={[{ x: t, y: result.traces.feedJerk_mm_s3, type: 'scatter', mode: 'lines', name: 'jerk' }]}
        layout={{ title: { text: 'jerk (mm/s³)' }, height: 220, autosize: true, margin: { t: 30, b: 30 } }}
        style={{ width: '100%' }} useResizeHandler
      />
    </div>
  );
}
