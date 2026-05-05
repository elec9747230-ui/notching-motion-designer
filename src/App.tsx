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
