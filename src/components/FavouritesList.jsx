import { useState } from 'react';
import { useStore } from '../state/store.jsx';
import { sum } from '../domain/nutrition.js';
import { t } from '../lib/i18n.js';
import NutritionLine from './NutritionLine.jsx';

export default function FavouritesList({ onLog }) {
  const { favourites, deleteFavourite } = useStore();
  const [busy, setBusy] = useState(null);

  if (!favourites.length) {
    return (
      <p className="hint empty-hint">
        No favourites yet. Log a meal, then tap <strong>☆ Save</strong> on that meal to reuse it with one tap.
      </p>
    );
  }
  return (
    <ul className="fav-list">
      {[...favourites]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((f) => (
          <li key={f.id} className="fav">
            <div className="fav-main">
              <strong>{f.name}</strong>
              <span className="entry-meta">
                {t(f.mealType)} · {f.items.map((i) => i.name).join(', ')}
              </span>
              <NutritionLine n={sum(f.items.map((i) => i.nutrition))} approx={f.items.some((i) => i.isEstimate)} />
            </div>
            <div className="fav-actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={busy === f.id}
                onClick={async () => {
                  setBusy(f.id);
                  try {
                    await onLog(f);
                  } finally {
                    setBusy(null);
                  }
                }}
              >
                Log
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => window.confirm(`Delete favourite "${f.name}"?`) && deleteFavourite(f.id)}
              >
                Delete
              </button>
            </div>
          </li>
        ))}
    </ul>
  );
}
