import { useState, type ReactNode } from 'react';
import { SummaryTab } from './tabs/SummaryTab';
import { PhaseSyncTab } from './tabs/PhaseSyncTab';
import { FeedMotionTab } from './tabs/FeedMotionTab';
import { DancerTab } from './tabs/DancerTab';
import { EndEffectorTab } from './tabs/EndEffectorTab';
import { JsonTab } from './tabs/JsonTab';
import { LineAnimationTab } from './tabs/LineAnimationTab';

type TabKey = 'summary' | 'animation' | 'phase' | 'feed' | 'dancer' | 'endEffector' | 'json';
const TABS: { key: TabKey; label: string; el: () => ReactNode }[] = [
  { key: 'summary',     label: '요약',       el: () => <SummaryTab /> },
  { key: 'animation',   label: '라인 동작',  el: () => <LineAnimationTab /> },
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
