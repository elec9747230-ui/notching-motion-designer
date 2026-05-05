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
        title: { text: '메인샤프트 각도 vs PRESS/FEED' },
        xaxis: { title: { text: '메인샤프트 각도 (°)' }, range: [0, 360] },
        yaxis: { title: { text: 'PRESS 리프트 (mm)' } },
        yaxis2: { title: { text: 'FEED 위치 (mm)' }, overlaying: 'y', side: 'right' },
        autosize: true,
        height: 500,
      }}
      style={{ width: '100%' }}
      useResizeHandler
    />
  );
}
