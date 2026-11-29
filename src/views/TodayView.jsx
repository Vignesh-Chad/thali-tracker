import { useMemo, useState } from 'react';
import { MEAL_TYPES } from '../config.js';
import { useStore } from '../state/store.jsx';
import { groupByMeal, defaultMealForHour } from '../domain/entries.js';
import DateBar from '../components/DateBar.jsx';
import MealSection from '../components/MealSection.jsx';
import Sheet from '../components/Sheet.jsx';
import ManualEntryForm from '../components/ManualEntryForm.jsx';
import AddFoodSheet from '../components/AddFoodSheet.jsx';
import { makeFavourite } from '../domain/favourites.js';
import { dayTotals } from '../domain/totals.js';
import DaySummary from '../components/DaySummary.jsx';
import MacroBreakdown from '../components/MacroBreakdown.jsx';
import EstimatePanel from '../components/EstimatePanel.jsx';
import MealPicker from '../components/MealPicker.jsx';
import Icon from '../components/Icon.jsx';
import { t } from '../lib/i18n.js';

export default function TodayView() {
  const { date, setDate, entries, loading, error, updateEntry, removeEntry, saveFavourite, targets } = useStore();
  const groups = useMemo(() => groupByMeal(entries), [entries]);
  const totals = useMemo(() => dayTotals(entries), [entries]);
  // sheet: null | { mode: 'add', meal } | { mode: 'edit', entry }
  const [sheet, setSheet] = useState(null);
  const close = () => setSheet(null);
  async function confirmDelete(entry) {
    if (window.confirm(`Delete "${entry.name}"?`)) {
      await removeEntry(entry.id);
      close();
    }
  }

  return (
    <section className="view">
      <header className="view-head">
        <DateBar date={date} onChange={setDate} />
      </header>

      {error && (
        <div className="card form-error" role="alert">
          Could not read saved data: {error.message}
        </div>
      )}

      {loading ? (
        <section className="card summary summary-loading" aria-busy="true" aria-label="Loading day totals" />
      ) : (
        <>
          <DaySummary totals={totals} targets={targets} />
          <MacroBreakdown nutrition={totals.total} approx={totals.estimatedCount > 0} />
        </>
      )}

      <div className="meals" aria-busy={loading}>
        {MEAL_TYPES.map((m) => (
          <MealSection
            key={m}
            meal={m}
            entries={groups[m]}
            onAdd={(meal) => setSheet({ mode: 'add', meal })}
            onOpen={(entry) => setSheet({ mode: 'edit', entry })}
            onSaveFavourite={async (meal, list) => {
              const name = window.prompt('Name this favourite', `My usual ${t(meal).toLowerCase()}`);
              if (name && name.trim()) await saveFavourite(makeFavourite(name, meal, list));
            }}
          />
        ))}
      </div>

      <button
        type="button"
        className="fab"
        onClick={() => setSheet({ mode: 'add', meal: defaultMealForHour(new Date().getHours()) })}
        aria-label="Add food"
      >
        <Icon name="plus" size={26} />
      </button>

      <Sheet
        open={sheet !== null}
        title={sheet?.mode === 'edit' ? 'Edit food' : 'Add food'}
        onClose={close}
      >
        {sheet?.mode === 'add' && (
          <AddFoodSheet key={`add-${sheet.meal}`} initialMeal={sheet.meal} onDone={close} />
        )}
        {sheet?.mode === 'edit' && sheet.entry.isEstimate && !sheet.manual && (
          <EditEstimate
            key={sheet.entry.id}
            entry={sheet.entry}
            onSave={async (fields) => {
              await updateEntry(fields);
              close();
            }}
            onDelete={() => confirmDelete(sheet.entry)}
            onSwitchToManual={() => setSheet({ ...sheet, manual: true })}
          />
        )}
        {sheet?.mode === 'edit' && (!sheet.entry.isEstimate || sheet.manual) && (
          <ManualEntryForm
            key={`${sheet.entry.id}-${sheet.manual ? 'm' : ''}`}
            // Switching an estimate to exact numbers drops the range: it becomes a precise entry.
            initial={
              sheet.manual
                ? { ...sheet.entry, isEstimate: false, estimate: null, source: 'manual', amountLabel: sheet.entry.amountLabel?.replace(/^≈\s*/, '') ?? null }
                : sheet.entry
            }
            meal={sheet.entry.mealType}
            submitLabel="Save"
            onSubmit={async (fields) => {
              await updateEntry(fields);
              close();
            }}
            onDelete={() => confirmDelete(sheet.entry)}
          />
        )}
      </Sheet>
    </section>
  );
}

/** Re-open an estimated entry with its original inputs, so sliders and portion can be adjusted. */
function EditEstimate({ entry, onSave, onDelete, onSwitchToManual }) {
  const [meal, setMeal] = useState(entry.mealType);
  return (
    <div className="add-sheet">
      <MealPicker value={meal} onChange={setMeal} name="edit-est-meal" />
      <EstimatePanel
        initialInput={entry.estimate.input}
        submitLabel="Save"
        onSubmit={(fields) => onSave({ ...entry, ...fields, mealType: meal })}
        onDelete={onDelete}
        onSwitchToManual={onSwitchToManual}
      />
    </div>
  );
}
