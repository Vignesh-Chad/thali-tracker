import { useEffect, useState } from 'react';
import { macroBreakdown } from '../domain/breakdown.js';
import { fmtG, fmtKcal } from '../lib/format.js';

/** Width of a label inside a block, roughly (13px semibold digits ≈ 7.5px) + padding on both sides. */
const labelFits = (text, px) => text.length * 7.5 + 16 <= px;

/** Measures an element's width. Uses a callback ref so it also works when the element mounts later. */
function useWidth() {
  const [el, setEl] = useState(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!el) return undefined;
    setW(el.getBoundingClientRect().width);
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return [setEl, w];
}

/**
 * Tall segmented bar: one whole (the day's kcal) split into protein / carbs / fat.
 * Identity never depends on colour alone: each block prints its share when it fits,
 * the legend names every part, hover/focus shows a tooltip, and a table view lists all values.
 */
export default function MacroBreakdown({ nutrition, approx = false }) {
  const { parts, totalKcal } = macroBreakdown(nutrition);
  const [barRef, width] = useWidth();
  const [active, setActive] = useState(null);
  const [showTable, setShowTable] = useState(false);
  const GAP = 2;
  const visible = parts.filter((p) => p.kcal > 0);
  const usable = Math.max(0, width - GAP * (visible.length - 1));

  return (
    <section className="card chart-card" aria-labelledby="macro-title">
      <header className="chart-head">
        <div>
          <h2 id="macro-title">Macro breakdown</h2>
          <p className="chart-sub">
            Share of today’s calories from protein, carbs and fat{approx ? ' · ≈ includes estimates (midpoints)' : ''}
          </p>
        </div>
        {totalKcal > 0 && (
          <button type="button" className="link-btn small" aria-pressed={showTable} onClick={() => setShowTable((s) => !s)}>
            {showTable ? 'Hide table' : 'Table'}
          </button>
        )}
      </header>

      {totalKcal === 0 ? (
        <p className="hint">Log some food to see your macro split.</p>
      ) : (
        <>
          <div
            ref={barRef}
            className="seg-bar"
            role="group"
            aria-label={`Calories by macro: ${parts.map((p) => `${p.label} ${p.pct}%`).join(', ')}`}
            onPointerLeave={() => setActive(null)}
          >
            {visible.map((p) => {
              const px = p.share * usable;
              const label = `${p.pct}%`;
              return (
                <div
                  key={p.key}
                  className={`seg-block seg-${p.key}${active === p.key ? ' is-active' : ''}`}
                  style={{ flexBasis: `${p.share * 100}%` }}
                  tabIndex={0}
                  role="img"
                  aria-label={`${p.label}: ${fmtKcal(p.kcal)} kcal, ${fmtG(p.grams)} grams, ${p.pct}% of calories`}
                  onPointerEnter={() => setActive(p.key)}
                  onClick={() => setActive((a) => (a === p.key ? null : p.key))}
                  onFocus={() => setActive(p.key)}
                  onBlur={() => setActive(null)}
                >
                  {width > 0 && labelFits(label, px) && <span className="seg-label">{label}</span>}
                </div>
              );
            })}
            {active && <Tooltip part={parts.find((p) => p.key === active)} parts={visible} />}
          </div>

          <ul className="legend" aria-label="Legend">
            {parts.map((p) => (
              <li key={p.key}>
                <i className={`key key-${p.key}`} aria-hidden="true" />
                <span className="legend-name">{p.label}</span>
                <span className="legend-val">
                  {fmtG(p.grams)} g · {fmtKcal(p.kcal)} kcal
                </span>
              </li>
            ))}
          </ul>

          {showTable && (
            <table className="data-table">
              <caption className="sr-only">Calories by macro</caption>
              <thead>
                <tr>
                  <th scope="col">Macro</th>
                  <th scope="col">Grams</th>
                  <th scope="col">kcal</th>
                  <th scope="col">Share</th>
                </tr>
              </thead>
              <tbody>
                {parts.map((p) => (
                  <tr key={p.key}>
                    <th scope="row">{p.label}</th>
                    <td>{fmtG(p.grams)}</td>
                    <td>{fmtKcal(p.kcal)}</td>
                    <td>{p.pct}%</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total</th>
                  <td />
                  <td>{fmtKcal(totalKcal)}</td>
                  <td>100%</td>
                </tr>
              </tfoot>
            </table>
          )}

          <p className="chart-note">
            Worked out from grams (4 kcal per g of protein and carbs, 9 per g of fat) = {fmtKcal(totalKcal)} kcal. This can differ a
            little from the calorie total, because food tables include fibre and round their numbers.
          </p>
        </>
      )}
    </section>
  );
}

function Tooltip({ part, parts }) {
  // centre over the hovered block
  let start = 0;
  for (const p of parts) {
    if (p.key === part.key) break;
    start += p.share;
  }
  const centre = (start + part.share / 2) * 100;
  return (
    <div className="chart-tip" role="status" style={{ left: `clamp(70px, ${centre}%, calc(100% - 70px))` }}>
      <strong>{fmtKcal(part.kcal)} kcal</strong>
      <span>
        <i className={`tip-key key-${part.key}`} aria-hidden="true" />
        {part.label} · {fmtG(part.grams)} g · {part.pct}%
      </span>
    </div>
  );
}
