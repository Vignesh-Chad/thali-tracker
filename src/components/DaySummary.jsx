import { calorieProgress, proteinBar, PROTEIN_STATUS_LABEL } from '../domain/targets.js';
import { macroKcal } from '../domain/nutrition.js';
import { fmtG, fmtKcal } from '../lib/format.js';
import StatusChip from './StatusChip.jsx';

const CAL_STATUS = { under: 'below', on: 'in', over: 'above' };

/** Today's totals against targets: calories, protein range, carbs/fat tiles, precise vs estimated. */
export default function DaySummary({ totals, targets }) {
  const { total, range, estimatedCount } = totals;
  const hasEst = estimatedCount > 0;
  const cal = calorieProgress(total.kcal, targets);
  const pro = proteinBar(total.protein, targets);
  const mk = macroKcal(total);
  const pct = (v) => (mk.total > 0 ? Math.round((v / mk.total) * 100) : 0);

  return (
    <section className="card summary" aria-label="Day totals">
      {/* ── Calories ── */}
      <div className="sum-block">
        <div className="sum-head">
          <h2 className="sum-label">Calories</h2>
          <span className="sum-side">
            {cal.remaining >= 0 ? (
              <>
                <strong>{fmtKcal(cal.remaining)}</strong> kcal left
              </>
            ) : (
              <>
                <strong>{fmtKcal(-cal.remaining)}</strong> kcal over
              </>
            )}
          </span>
        </div>
        <p className="hero-line">
          <span className="hero">
            {hasEst ? '~' : ''}
            {fmtKcal(total.kcal)}
          </span>
          <span className="hero-of">/ {fmtKcal(targets.calories)} kcal</span>
        </p>
        {hasEst && (
          <p className="hint est-note">
            <span className="tag tag-est">≈ Includes estimates</span> likely {fmtKcal(range.low.kcal)}–{fmtKcal(range.high.kcal)} kcal
          </p>
        )}
        <div
          className="meter"
          role="meter"
          aria-label="Calories eaten"
          aria-valuemin={0}
          aria-valuemax={targets.calories}
          aria-valuenow={Math.min(cal.eaten, targets.calories)}
          aria-valuetext={`${fmtKcal(cal.eaten)} of ${fmtKcal(targets.calories)} kcal`}
        >
          <div className={`meter-fill kcal-${cal.status}`} style={{ width: `${cal.fillPct}%` }} />
        </div>
        <div className="sum-foot">
          {cal.status !== 'under' ? (
            <StatusChip
              status={CAL_STATUS[cal.status]}
              label={cal.status === 'on' ? 'On target' : 'Over target'}
              detail={`target range ${fmtKcal(cal.band.low)}–${fmtKcal(cal.band.high)} kcal`}
            />
          ) : (
            <span className="hint">
              On target from {fmtKcal(cal.band.low)}–{fmtKcal(cal.band.high)} kcal (±{targets.calorieTolerancePct}%)
            </span>
          )}
        </div>
      </div>

      {/* ── Protein ── */}
      <div className="sum-block">
        <div className="sum-head">
          <h2 className="sum-label">Protein</h2>
          <span className="sum-side">
            <strong>
              {hasEst ? '~' : ''}
              {fmtG(Math.round(total.protein))} g
            </strong>{' '}
            of {targets.proteinMin}–{targets.proteinMax} g
          </span>
        </div>
        <div
          className="meter protein-meter"
          role="meter"
          aria-label="Protein"
          aria-valuemin={0}
          aria-valuemax={targets.proteinMax}
          aria-valuenow={Math.min(Math.round(total.protein), targets.proteinMax)}
          aria-valuetext={`${Math.round(total.protein)} grams, ${PROTEIN_STATUS_LABEL[pro.status].toLowerCase()} (target ${targets.proteinMin} to ${targets.proteinMax} grams)`}
        >
          <div className="meter-range" style={{ left: `${pro.minMarkerPct}%` }} aria-hidden="true" />
          <div className={`meter-fill protein-${pro.status}`} style={{ width: `${pro.fillPct}%` }} />
          <div className="meter-marker" style={{ left: `${pro.minMarkerPct}%` }} aria-hidden="true" />
        </div>
        <div className="meter-scale" aria-hidden="true">
          <span style={{ left: 0 }}>0</span>
          <span style={{ left: `${pro.minMarkerPct}%` }} className="scale-min">
            {targets.proteinMin} g min
          </span>
          <span style={{ right: 0 }}>{targets.proteinMax} g</span>
        </div>
        {hasEst && Math.round(range.low.protein) !== Math.round(range.high.protein) && (
          <p className="hint est-note">
            <span className="tag tag-est">≈ Includes estimates</span> likely {Math.round(range.low.protein)}–{Math.round(range.high.protein)} g
          </p>
        )}
        <div className="sum-foot">
          <StatusChip
            status={pro.status}
            label={PROTEIN_STATUS_LABEL[pro.status]}
            detail={
              pro.status === 'below'
                ? `${pro.toMin} g to go`
                : pro.status === 'above'
                  ? `${pro.overBy} g over ${targets.proteinMax} g`
                  : `${targets.proteinMax - Math.round(total.protein)} g of room left`
            }
          />
        </div>
      </div>

      {/* ── Carbs & fat ── */}
      <div className="tiles">
        <div className="tile">
          <span className="tile-label">
            <i className="key key-carbs" aria-hidden="true" />
            Carbs
          </span>
          <span className="tile-value">{fmtG(Math.round(total.carbs))} g</span>
          <span className="tile-sub">{pct(mk.carbs)}% of kcal</span>
        </div>
        <div className="tile">
          <span className="tile-label">
            <i className="key key-fat" aria-hidden="true" />
            Fat
          </span>
          <span className="tile-value">{fmtG(Math.round(total.fat))} g</span>
          <span className="tile-sub">{pct(mk.fat)}% of kcal</span>
        </div>
      </div>

      {/* ── Precise vs estimated ── */}
      <p className="precision">
        {hasEst ? (
          <>
            <span className="precision-bar" aria-hidden="true">
              <i style={{ width: `${(1 - totals.estimatedShare) * 100}%` }} className="pb-precise" />
              <i style={{ width: `${totals.estimatedShare * 100}%` }} className="pb-est" />
            </span>
            <span>
              <strong>{fmtKcal(totals.precise.kcal)} kcal logged precisely</strong> ({Math.round((1 - totals.estimatedShare) * 100)}%) ·{' '}
              <strong>~{fmtKcal(totals.estimated.kcal)} kcal estimated</strong> ({Math.round(totals.estimatedShare * 100)}%, {estimatedCount}{' '}
              {estimatedCount === 1 ? 'item' : 'items'})
            </span>
          </>
        ) : totals.count > 0 ? (
          'All food logged precisely.'
        ) : (
          'Nothing logged yet.'
        )}
      </p>
    </section>
  );
}
