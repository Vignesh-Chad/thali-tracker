import { fmtG, fmtKcal } from '../lib/format.js';

/** "245 kcal · P 8 · C 30 · F 9 g" with the kcal emphasised. */
export default function NutritionLine({ n, approx = false, className = '' }) {
  return (
    <p className={`nutri-line ${className}`}>
      <strong>
        {approx ? '~' : ''}
        {fmtKcal(n.kcal)} kcal
      </strong>
      <span>
        P {fmtG(n.protein)} · C {fmtG(n.carbs)} · F {fmtG(n.fat)} g
      </span>
    </p>
  );
}
