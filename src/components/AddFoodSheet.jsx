import { useState } from 'react';
import { useStore } from '../state/store.jsx';
import { favouriteToEntries } from '../domain/favourites.js';
import { makeCustomFood } from '../domain/library.js';
import MealPicker from './MealPicker.jsx';
import LibraryPicker from './LibraryPicker.jsx';
import ComboBuilder from './ComboBuilder.jsx';
import FavouritesList from './FavouritesList.jsx';
import ManualEntryForm from './ManualEntryForm.jsx';
import EstimatePanel from './EstimatePanel.jsx';

const TABS = [
  { key: 'library', label: 'Library' },
  { key: 'combo', label: 'Dal·Rice', title: 'Dal, rice and roti quick add' },
  { key: 'estimate', label: 'Estimate' },
  { key: 'favourites', label: 'Saved', title: 'Favourite meals' },
  { key: 'manual', label: 'Manual' },
];

/** Contents of the "Add food" sheet: shared meal picker plus one tab per way of adding. */
export default function AddFoodSheet({ initialMeal, onDone }) {
  const { date, addEntries, addEntry, saveFood } = useStore();
  const [meal, setMeal] = useState(initialMeal);
  const [tab, setTab] = useState('library');

  const addAll = async (list) => {
    await addEntries(list.map((f) => ({ ...f, date, mealType: meal })));
    onDone();
  };

  return (
    <div className="add-sheet">
      <MealPicker value={meal} onChange={setMeal} name="add-meal" />
      <div className="tabs" role="tablist" aria-label="Ways to add food">
        {TABS.map((tb) => (
          <button
            key={tb.key}
            type="button"
            role="tab"
            id={`tab-${tb.key}`}
            aria-selected={tab === tb.key}
            aria-controls={`panel-${tb.key}`}
            className="tab"
            title={tb.title}
            onClick={() => setTab(tb.key)}
          >
            {tb.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="tab-panel">
        {tab === 'library' && <LibraryPicker onAdd={addAll} />}
        {tab === 'combo' && <ComboBuilder onAdd={addAll} />}
        {tab === 'estimate' && <EstimatePanel onSubmit={(fields) => addAll([fields])} />}
        {tab === 'favourites' && <FavouritesList onLog={(fav) => addAll(favouriteToEntries(fav, date, meal))} />}
        {tab === 'manual' && (
          <ManualEntryForm
            meal={meal}
            hideMeal
            allowSaveAsFood
            onSubmit={async (fields, { saveAsFood }) => {
              await addEntry({ ...fields, date, mealType: meal });
              if (saveAsFood) {
                await saveFood(
                  makeCustomFood({
                    name: fields.name,
                    servingLabel: fields.quantity ? `${fields.quantity} ${fields.unit}` : '1 serving',
                    unit: fields.unit ?? 'piece',
                    grams: fields.grams ?? 100,
                    nutrition: fields.nutrition,
                    note: fields.grams ? '' : 'Weight not given; 100 g assumed for gram-based amounts.',
                  }),
                );
              }
              onDone();
            }}
          />
        )}
      </div>
    </div>
  );
}
