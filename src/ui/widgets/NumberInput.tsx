type Props = {
  label: string;
  value: number;
  onChange: (v: number) => void;
  unit?: string;
  step?: number;
  min?: number;
  max?: number;
};

export function NumberInput({ label, value, onChange, unit, step = 1, min, max }: Props) {
  return (
    <label className="flex items-center justify-between text-sm py-1">
      <span className="text-gray-700">{label}</span>
      <span className="flex items-center gap-1">
        <input
          type="number"
          className="w-20 border border-gray-300 rounded px-2 py-0.5 text-right"
          value={value}
          step={step}
          min={min}
          max={max}
          onChange={(e) => {
            const n = parseFloat(e.target.value);
            if (!Number.isNaN(n)) onChange(n);
          }}
        />
        {unit && <span className="text-gray-500 text-xs w-10">{unit}</span>}
      </span>
    </label>
  );
}
