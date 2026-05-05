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
