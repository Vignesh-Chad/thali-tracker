import { MEAL_TYPES } from '../config.js';
import { t } from '../lib/i18n.js';

export default function MealPicker({ value, onChange, name = 'meal' }) {
  return (
    <fieldset className="field">
      <legend>Meal</legend>
      <div className="seg" role="radiogroup">
        {MEAL_TYPES.map((m) => (
          <label key={m} className="seg-opt">
            <input type="radio" name={name} value={m} checked={value === m} onChange={() => onChange(m)} />
            <span>{t(m)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
