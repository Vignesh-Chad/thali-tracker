import { t } from '../lib/i18n.js';
import { fmtG, fmtKcal } from '../lib/format.js';
import { sum } from '../domain/nutrition.js';
import Icon from './Icon.jsx';

export default function MealSection({ meal, entries, onAdd, onOpen, onSaveFavourite }) {
  const total = sum(entries.map((e) => e.nutrition));
  return (
    <section className="card meal" aria-labelledby={`meal-${meal}`}>
      <header className="meal-head">
        <h2 id={`meal-${meal}`}>{t(meal)}</h2>
        {entries.length > 0 && (
          <span className="meal-head-right">
            <button type="button" className="link-btn small" onClick={() => onSaveFavourite(meal, entries)} aria-label={`Save ${t(meal).toLowerCase()} as a favourite`}>
              ☆ Save
            </button>
            <span className="meal-total">
              {entries.some((e) => e.isEstimate) ? '~' : ''}
              {fmtKcal(total.kcal)} kcal
            </span>
          </span>
        )}
      </header>
      {entries.length > 0 && (
        <ul className="entry-list">
          {entries.map((e) => (
            <li key={e.id}>
              <button type="button" className="entry-row" onClick={() => onOpen(e)}>
                <span className="entry-main">
                  <span className="entry-name">
                    {e.name}
                    {e.isEstimate && <span className="tag tag-est">≈ Estimated</span>}
                  </span>
                  {e.isEstimate && e.estimate?.low && (
                    <span className="entry-meta est-range">
                      Range {fmtKcal(e.estimate.low.kcal)}–{fmtKcal(e.estimate.high.kcal)} kcal
                    </span>
                  )}
                  <span className="entry-meta">
                    {amountText(e) && `${amountText(e)} · `}P {fmtG(e.nutrition.protein)} · C {fmtG(e.nutrition.carbs)} · F{' '}
                    {fmtG(e.nutrition.fat)} g
                  </span>
                </span>
                <span className="entry-kcal">
                  {e.isEstimate ? '~' : ''}
                  {fmtKcal(e.nutrition.kcal)}
                  <small>kcal</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="add-btn" onClick={() => onAdd(meal)}>
        <Icon name="plus" size={18} /> Add to {t(meal).toLowerCase()}
      </button>
    </section>
  );
}

function amountText(e) {
  if (e.amountLabel) return e.amountLabel;
  if (e.quantity != null && e.unit) return `${e.quantity} ${e.unit === 'piece' && e.quantity !== 1 ? 'pieces' : e.unit}`;
  return '';
}
