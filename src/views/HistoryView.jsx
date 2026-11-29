import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../state/store.jsx';
import { weekOf, summarizeDays, weekSummary } from '../domain/history.js';
import { targetsFor, PROTEIN_STATUS_LABEL } from '../domain/targets.js';
import { addDays, parseISODate, today, formatDayLabel } from '../lib/date.js';
import { fmtKcal } from '../lib/format.js';
import WeekChart from '../components/WeekChart.jsx';
import Icon from '../components/Icon.jsx';

const CAL_STATUS_TEXT = { under: 'Under', on: 'On target', over: 'Over' };
const GLYPH = { below: '▼', in: '✓', above: '▲' };

function weekLabel(from, to) {
  const a = parseISODate(from);
  const b = parseISODate(to);
  const sameMonth = a.getMonth() === b.getMonth();
  const left = a.toLocaleDateString('en-IN', sameMonth ? { day: 'numeric' } : { day: 'numeric', month: 'short' });
  const right = b.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: b.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined });
  return `${left} – ${right}`;
}

export default function HistoryView({ onOpenDay }) {
  const { storage, targetVersions, date } = useStore();
  const [anchor, setAnchor] = useState(date);
  const week = useMemo(() => weekOf(anchor), [anchor]);
  const [loaded, setLoaded] = useState({ from: null, entries: [] });
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    storage
      .entriesInRange(week.from, week.to)
      .then((entries) => !cancelled && setLoaded({ from: week.from, entries }))
      .catch((e) => !cancelled && setError(e));
    return () => {
      cancelled = true;
    };
  }, [storage, week.from, week.to]);

  const ready = loaded.from === week.from;
  const days = useMemo(
    () => summarizeDays(week.days, ready ? loaded.entries : [], (d) => targetsFor(d, targetVersions)),
    [week.days, loaded, ready, targetVersions],
  );
  const s = weekSummary(days);
  const isCurrentWeek = week.days.includes(today());
  const avgTarget = Math.round(days.reduce((a, d) => a + d.targets.calories, 0) / 7);

  return (
    <section className="view">
      <header className="view-head">
        <div className="date-bar">
          <button type="button" className="icon-btn" onClick={() => setAnchor(addDays(week.from, -7))} aria-label="Previous week">
            <Icon name="chevronLeft" />
          </button>
          <div className="date-label">
            <span className="date-rel">{isCurrentWeek ? 'This week' : weekLabel(week.from, week.to)}</span>
            <span className="date-sub">{isCurrentWeek ? weekLabel(week.from, week.to) : 'Mon – Sun'}</span>
          </div>
          <button type="button" className="icon-btn" onClick={() => setAnchor(addDays(week.from, 7))} aria-label="Next week" disabled={isCurrentWeek}>
            <Icon name="chevronRight" />
          </button>
        </div>
      </header>

      {error && (
        <div className="card form-error" role="alert">
          Could not read history: {error.message}
        </div>
      )}

      <div className="stat-grid" aria-busy={!ready}>
        <div className="tile stat">
          <span className="tile-label">Avg calories</span>
          <span className="tile-value">{s.loggedDays ? fmtKcal(s.avgKcal) : '–'}</span>
          <span className="tile-sub">per logged day · target {fmtKcal(avgTarget)}</span>
        </div>
        <div className="tile stat">
          <span className="tile-label">Avg protein</span>
          <span className="tile-value">{s.loggedDays ? `${Math.round(s.avgProtein)} g` : '–'}</span>
          <span className="tile-sub">per logged day</span>
        </div>
        <div className="tile stat">
          <span className="tile-label">Calorie target hit</span>
          <span className="tile-value">
            {s.calorieHits}
            <small> / {s.loggedDays} days</small>
          </span>
          <span className="tile-sub">within ±{days[6].targets.calorieTolerancePct}% of target</span>
        </div>
        <div className="tile stat">
          <span className="tile-label">Protein in range</span>
          <span className="tile-value">
            {s.proteinHits}
            <small> / {s.loggedDays} days</small>
          </span>
          <span className="tile-sub">
            {days[6].targets.proteinMin}–{days[6].targets.proteinMax} g
          </span>
        </div>
      </div>
      <p className="hint week-note">
        {s.loggedDays} of 7 days logged. Days with nothing logged are left out of the averages.
        {s.estimatedShare > 0 && ` About ${Math.round(s.estimatedShare * 100)}% of this week’s calories are estimates.`}
      </p>

      <WeekChart days={days} />

      <section className="card flush" aria-label="Days">
        <ul className="day-list">
          {[...days].reverse().map((d) => (
            <li key={d.date}>
              <button type="button" className="day-row" onClick={() => onOpenDay(d.date)}>
                <span className="entry-main">
                  <span className="entry-name">
                    {formatDayLabel(d.date)}
                    {d.totals.estimatedCount > 0 && <span className="tag tag-est">≈ {Math.round(d.totals.estimatedShare * 100)}% est.</span>}
                  </span>
                  <span className="entry-meta">
                    {d.logged
                      ? `${CAL_STATUS_TEXT[d.calorieStatus]} · protein ${Math.round(d.totals.total.protein)} g ${GLYPH[d.proteinStatus]} ${PROTEIN_STATUS_LABEL[d.proteinStatus].toLowerCase()}`
                      : 'Nothing logged'}
                  </span>
                </span>
                <span className="entry-kcal">
                  {d.logged ? (
                    <>
                      {d.totals.estimatedCount ? '~' : ''}
                      {fmtKcal(d.totals.total.kcal)}
                      <small>kcal</small>
                    </>
                  ) : (
                    <small>–</small>
                  )}
                </span>
                <Icon name="chevronRight" size={18} />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
