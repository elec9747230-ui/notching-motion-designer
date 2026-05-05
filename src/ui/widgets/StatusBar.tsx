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
