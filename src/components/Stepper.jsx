import { fmtNum } from '../lib/format.js';

/** − value + control with big touch targets. */
export default function Stepper({ label, value, onChange, step = 1, min = 0, max = 99, unit }) {
  const set = (v) => onChange(Math.min(max, Math.max(min, Math.round(v * 100) / 100)));
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" onClick={() => set(value - step)} disabled={value <= min} aria-label={`Less ${label}`}>
        −
      </button>
      <output aria-live="polite">
        {fmtNum(value)}
        {unit && <small> {unit}</small>}
      </output>
      <button type="button" onClick={() => set(value + step)} disabled={value >= max} aria-label={`More ${label}`}>
        +
      </button>
    </div>
  );
}
