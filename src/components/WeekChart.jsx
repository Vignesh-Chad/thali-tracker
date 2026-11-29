import { useState } from 'react';
import { fmtKcal } from '../lib/format.js';
import { parseISODate } from '../lib/date.js';
import { PROTEIN_STATUS_LABEL } from '../domain/targets.js';

const PLOT_H = 160;
const CAL_LABEL = { under: 'under target', on: 'on target', over: 'over target' };
const GLYPH = { below: '▼', in: '✓', above: '▲' };

/** Clean axis maximum: next 500 above the data, at least 2,000. */
function niceMax(v) {
  return Math.max(2000, Math.ceil((v * 1.08) / 500) * 500);
}

/**
 * 7 daily kcal columns (precise solid, estimated hatched on top) with each day's
 * calorie target as a tick. Single series → no colour legend needed beyond
 * precise/estimated/target keys. Values live in the tooltip and table.
 */
export default function WeekChart({ days }) {
  const [active, setActive] = useState(null);
  const [showTable, setShowTable] = useState(false);
  const max = niceMax(Math.max(...days.map((d) => Math.max(d.totals.total.kcal, d.targets.calories))));
  const y = (v) => (v / max) * PLOT_H;
  const ticks = [];
  for (let t = 0; t <= max; t += max > 3000 ? 1000 : 500) ticks.push(t);
  const targets = [...new Set(days.map((d) => d.targets.calories))];

  return (
    <section className="card chart-card" aria-labelledby="week-chart-title">
      <header className="chart-head">
        <div>
          <h2 id="week-chart-title">Calories by day</h2>
          <p className="chart-sub">kcal eaten each day against your target</p>
        </div>
        <button type="button" className="link-btn small" aria-pressed={showTable} onClick={() => setShowTable((s) => !s)}>
          {showTable ? 'Hide table' : 'Table'}
        </button>
      </header>

      <div className="wk-plot" style={{ height: PLOT_H + 4 }} onPointerLeave={() => setActive(null)}>
        <div className="wk-grid" aria-hidden="true">
          {ticks.map((t) => (
            <div key={t} className={`wk-gridline${t === 0 ? ' base' : ''}`} style={{ bottom: y(t) }}>
              <span>{t === 0 ? '0' : fmtKcal(t)}</span>
            </div>
          ))}
        </div>
        <div className="wk-cols">
          {days.map((d) => {
            const t = d.totals;
            const preciseH = y(t.precise.kcal);
            const estH = y(t.estimated.kcal);
            const date = parseISODate(d.date);
            const name = date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
            const label = d.logged
              ? `${name}: ${t.estimatedCount ? '~' : ''}${fmtKcal(t.total.kcal)} kcal, ${CAL_LABEL[d.calorieStatus]}; protein ${Math.round(t.total.protein)} g, ${PROTEIN_STATUS_LABEL[d.proteinStatus].toLowerCase()}`
              : `${name}: nothing logged`;
            return (
              <div
                key={d.date}
                className={`wk-col${active === d.date ? ' is-active' : ''}`}
                tabIndex={0}
                role="img"
                aria-label={label}
                onPointerEnter={() => setActive(d.date)}
                onFocus={() => setActive(d.date)}
                onBlur={() => setActive(null)}
                onClick={() => setActive((a) => (a === d.date ? null : d.date))}
              >
                <div className="wk-target" style={{ bottom: y(d.targets.calories) }} aria-hidden="true" />
                {d.logged && (
                  <div className="wk-stack" aria-hidden="true">
                    {estH > 0 && <div className="wk-est" style={{ height: Math.max(2, estH) }} />}
                    {preciseH > 0 && <div className={`wk-precise${estH > 0 ? '' : ' top'}`} style={{ height: Math.max(2, preciseH) }} />}
                  </div>
                )}
                {active === d.date && (
                  <div className={`chart-tip wk-tip${days.indexOf(d) > 4 ? ' right' : days.indexOf(d) < 2 ? ' left' : ''}`} role="status">
                    <strong>{d.logged ? `${t.estimatedCount ? '~' : ''}${fmtKcal(t.total.kcal)} kcal` : 'Not logged'}</strong>
                    <span>{date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                    {d.logged && (
                      <>
                        <span>
                          {CAL_LABEL[d.calorieStatus]} (target {fmtKcal(d.targets.calories)})
                        </span>
                        {t.estimatedCount > 0 && <span>~{fmtKcal(t.estimated.kcal)} kcal estimated</span>}
                        <span>
                          Protein {Math.round(t.total.protein)} g · {PROTEIN_STATUS_LABEL[d.proteinStatus].toLowerCase()}
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="wk-xlabels" aria-hidden="true">
        {days.map((d) => {
          const date = parseISODate(d.date);
          return (
            <div key={d.date}>
              <span>{date.toLocaleDateString('en-IN', { weekday: 'narrow' })}</span>
              <small>{date.getDate()}</small>
              <i className={`wk-pglyph${d.proteinStatus ? ` status-${d.proteinStatus}` : ''}`} title={d.proteinStatus ? `Protein ${PROTEIN_STATUS_LABEL[d.proteinStatus]}` : 'Not logged'}>
                {d.proteinStatus ? GLYPH[d.proteinStatus] : '·'}
              </i>
            </div>
          );
        })}
      </div>

      <ul className="legend legend-row" aria-label="Legend">
        <li>
          <i className="key wk-key-precise" aria-hidden="true" /> Logged precisely
        </li>
        <li>
          <i className="key wk-key-est" aria-hidden="true" /> Estimated
        </li>
        <li>
          <i className="wk-key-target" aria-hidden="true" /> Target {targets.length === 1 ? fmtKcal(targets[0]) : '(changed this week)'}
        </li>
        <li>
          <span className="wk-pglyph-key">▼ ✓ ▲</span> Protein below / in / above range
        </li>
      </ul>

      {showTable && (
        <table className="data-table">
          <caption className="sr-only">Daily totals this week</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">kcal</th>
              <th scope="col">Calories</th>
              <th scope="col">Protein</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.date}>
                <th scope="row">{parseISODate(d.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })}</th>
                <td>{d.logged ? `${d.totals.estimatedCount ? '~' : ''}${fmtKcal(d.totals.total.kcal)}` : '–'}</td>
                <td>{d.logged ? CAL_LABEL[d.calorieStatus] : '–'}</td>
                <td>{d.logged ? `${Math.round(d.totals.total.protein)} g ${GLYPH[d.proteinStatus]}` : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
