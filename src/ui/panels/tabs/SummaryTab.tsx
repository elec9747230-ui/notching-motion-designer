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
