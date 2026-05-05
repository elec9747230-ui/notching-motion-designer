import { useAppStore } from '../../store/appStore';
import { Disclosure } from '../widgets/Disclosure';
import { NumberInput } from '../widgets/NumberInput';
import type { Material } from '../../types';

const MATERIAL_OPTIONS: { value: Material; label: string }[] = [
  { value: 'cathode_NCM', label: '양극 (NCM)' },
  { value: 'cathode_LFP', label: '양극 (LFP)' },
  { value: 'anode', label: '음극' },
  { value: 'Cu_foil', label: '동박 (Cu)' },
  { value: 'Al_foil', label: '알루미늄박 (Al)' },
];

export function InputPanel() {
  const project = useAppStore((s) => s.project);
  const patch = useAppStore((s) => s.patchProject);

  return (
    <div className="w-80 border-r border-gray-200 bg-white overflow-y-auto">
      <Disclosure title="라인 사양">
        <NumberInput label="목표 CPM" value={project.line.targetCPM} onChange={(v) => patch((p) => ({ ...p, line: { ...p.line, targetCPM: v } }))} unit="cuts/min" />
        <NumberInput label="시트 두께" value={project.line.sheetThickness_mm} step={0.01} onChange={(v) => patch((p) => ({ ...p, line: { ...p.line, sheetThickness_mm: v } }))} unit="mm" />
        <NumberInput label="시트 폭" value={project.line.sheetWidth_mm} onChange={(v) => patch((p) => ({ ...p, line: { ...p.line, sheetWidth_mm: v } }))} unit="mm" />
        <NumberInput label="노치 피치" value={project.line.notchPitch_mm} onChange={(v) => patch((p) => ({ ...p, line: { ...p.line, notchPitch_mm: v } }))} unit="mm" />
        <label className="flex items-center justify-between text-sm py-1">
          <span className="text-gray-700">재료</span>
          <select
            value={project.line.material}
            onChange={(e) => patch((p) => ({ ...p, line: { ...p.line, material: e.target.value as Material } }))}
            className="border border-gray-300 rounded px-2 py-0.5"
          >
            {MATERIAL_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <NumberInput label="UW 장력 setpoint" value={project.line.tensionSetpoint_uw_N} onChange={(v) => patch((p) => ({ ...p, line: { ...p.line, tensionSetpoint_uw_N: v } }))} unit="N" />
        <NumberInput label="RW 장력 setpoint" value={project.line.tensionSetpoint_rw_N} onChange={(v) => patch((p) => ({ ...p, line: { ...p.line, tensionSetpoint_rw_N: v } }))} unit="N" />
      </Disclosure>

      <Disclosure title="기계 사양">
        <div className="text-xs font-semibold text-gray-600 mt-2 mb-1">프레스</div>
        <label className="flex items-center justify-between text-sm py-1">
          <span className="text-gray-700">캠 종류</span>
          <select
            value={project.machine.press.cam.kind === 'parametric' ? project.machine.press.cam.type : 'csv'}
            onChange={(e) => {
              const v = e.target.value;
              patch((p) => ({
                ...p,
                machine: {
                  ...p.machine,
                  press: {
                    ...p.machine.press,
                    cam: v === 'csv'
                      ? { kind: 'csv', lift_mm_byAngle: [{ angle_deg: 0, lift_mm: 0 }, { angle_deg: 180, lift_mm: 40 }, { angle_deg: 360, lift_mm: 0 }] }
                      : { kind: 'parametric', type: v as 'modified-sine' | '60-180-120', params: { stroke_mm: p.machine.press.strokeLength_mm } },
                  },
                },
              }));
            }}
            className="border border-gray-300 rounded px-2 py-0.5"
          >
            <option value="modified-sine">Modified Sine</option>
            <option value="60-180-120">60-180-120 dwell</option>
            <option value="csv">CSV import</option>
          </select>
        </label>
        {project.machine.press.cam.kind === 'csv' && (
          <label className="flex items-center justify-between text-sm py-1">
            <span className="text-gray-700">CSV 업로드</span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="text-xs"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const text = await file.text();
                const rows = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
                const points: Array<{ angle_deg: number; lift_mm: number }> = [];
                for (const row of rows) {
                  const parts = row.split(',').map((s) => parseFloat(s.trim()));
                  if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
                    points.push({ angle_deg: parts[0], lift_mm: parts[1] });
                  }
                }
                if (points.length >= 2) {
                  patch((p) => ({
                    ...p,
                    machine: { ...p.machine, press: { ...p.machine.press, cam: { kind: 'csv', lift_mm_byAngle: points } } },
                  }));
                }
              }}
            />
          </label>
        )}
        <NumberInput label="프레스 행정" value={project.machine.press.strokeLength_mm} onChange={(v) => patch((p) => ({
          ...p,
          machine: {
            ...p.machine,
            press: {
              ...p.machine.press,
              strokeLength_mm: v,
              cam: p.machine.press.cam.kind === 'parametric'
                ? { ...p.machine.press.cam, params: { ...p.machine.press.cam.params, stroke_mm: v } }
                : p.machine.press.cam,
            },
          },
        }))} unit="mm" />
        <NumberInput label="시트 클리어런스" value={project.machine.press.sheetClearance_mm} onChange={(v) => patch((p) => ({ ...p, machine: { ...p.machine, press: { ...p.machine.press, sheetClearance_mm: v } } }))} unit="mm" />

        <div className="text-xs font-semibold text-gray-600 mt-3 mb-1">FEED</div>
        <NumberInput label="롤 직경" value={project.machine.feed.rollDiameter_mm} onChange={(v) => patch((p) => ({ ...p, machine: { ...p.machine, feed: { rollDiameter_mm: v } } }))} unit="mm" />

        <div className="text-xs font-semibold text-gray-600 mt-3 mb-1">UW 댄서</div>
        <NumberInput label="최대 행정" value={project.machine.uwDancer.maxStroke_mm} onChange={(v) => patch((p) => ({ ...p, machine: { ...p.machine, uwDancer: { ...p.machine.uwDancer, maxStroke_mm: v } } }))} unit="mm" />
        <NumberInput label="Wrap 횟수" value={project.machine.uwDancer.wrapCount} step={1} min={1} onChange={(v) => patch((p) => ({ ...p, machine: { ...p.machine, uwDancer: { ...p.machine.uwDancer, wrapCount: v } } }))} />

        <div className="text-xs font-semibold text-gray-600 mt-3 mb-1">RW 댄서</div>
        <NumberInput label="최대 행정" value={project.machine.rwDancer.maxStroke_mm} onChange={(v) => patch((p) => ({ ...p, machine: { ...p.machine, rwDancer: { ...p.machine.rwDancer, maxStroke_mm: v } } }))} unit="mm" />
        <NumberInput label="Wrap 횟수" value={project.machine.rwDancer.wrapCount} step={1} min={1} onChange={(v) => patch((p) => ({ ...p, machine: { ...p.machine, rwDancer: { ...p.machine.rwDancer, wrapCount: v } } }))} />
      </Disclosure>

      <Disclosure title="FEED 모션">
        <label className="flex items-center justify-between text-sm py-1">
          <span className="text-gray-700">프로파일</span>
          <select
            value={project.feedMotion.profile}
            onChange={(e) => patch((p) => ({ ...p, feedMotion: { ...p.feedMotion, profile: e.target.value as 'trapezoidal' | 's-curve' } }))}
            className="border border-gray-300 rounded px-2 py-0.5"
          >
            <option value="trapezoidal">Trapezoidal</option>
            <option value="s-curve">S-curve</option>
          </select>
        </label>
      </Disclosure>
    </div>
  );
}
