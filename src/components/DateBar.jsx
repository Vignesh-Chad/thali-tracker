import { addDays, formatDayLabel, relativeDayName } from '../lib/date.js';
import Icon from './Icon.jsx';

export default function DateBar({ date, onChange }) {
  const rel = relativeDayName(date);
  return (
    <div className="date-bar">
      <button type="button" className="icon-btn" onClick={() => onChange(addDays(date, -1))} aria-label="Previous day">
        <Icon name="chevronLeft" />
      </button>
      <label className="date-label">
        <span className="date-rel">{rel ?? formatDayLabel(date)}</span>
        {rel && <span className="date-sub">{formatDayLabel(date)}</span>}
        {/* Native date picker sits invisibly over the label. */}
        <input
          type="date"
          value={date}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          aria-label="Pick a date"
        />
      </label>
      <button type="button" className="icon-btn" onClick={() => onChange(addDays(date, 1))} aria-label="Next day">
        <Icon name="chevronRight" />
      </button>
    </div>
  );
}
