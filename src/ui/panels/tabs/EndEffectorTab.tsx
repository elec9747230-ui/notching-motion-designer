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
