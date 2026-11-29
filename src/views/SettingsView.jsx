import { useState } from 'react';
import { useStore } from '../state/store.jsx';
import { DEFAULT_TARGETS } from '../config.js';
import { validateTargets, targetsFor } from '../domain/targets.js';
import { today, formatDayLabel } from '../lib/date.js';
import BackupPanel from '../components/BackupPanel.jsx';

export default function SettingsView() {
  const { metaLoaded } = useStore();
  // Mount the form only once saved targets have loaded, so it never starts from stale defaults.
  return metaLoaded ? <SettingsBody /> : <section className="view" aria-busy="true" />;
}

function SettingsBody() {
  const { targetVersions, saveTargets, corrections, deleteCorrection } = useStore();
  const current = targetsFor(today(), targetVersions);
  const active = [...targetVersions].filter((v) => v.effectiveFrom <= today()).sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))[0];

  const [form, setForm] = useState(() => ({
    calories: String(current.calories),
    calorieTolerancePct: String(current.calorieTolerancePct),
    proteinMin: String(current.proteinMin),
    proteinMax: String(current.proteinMax),
  }));
  const [msg, setMsg] = useState(null);
  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setMsg(null);
  };

  async function submit(e) {
    e.preventDefault();
    const t = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v === '' ? NaN : Number(v)]));
    const errors = validateTargets(t);
    if (errors.length) return setMsg({ type: 'error', text: errors.join(' ') });
    try {
      await saveTargets(t);
      setMsg({ type: 'ok', text: 'Saved. These targets apply from today; earlier days keep the targets they had.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  function useDefaults() {
    setForm(Object.fromEntries(Object.entries(DEFAULT_TARGETS).map(([k, v]) => [k, String(v)])));
    setMsg({ type: 'info', text: 'Filled in the defaults from src/config.js. Tap Save to use them.' });
  }

  return (
    <section className="view">
      <header className="view-head">
        <h1>Settings</h1>
      </header>

      <form className="card form" onSubmit={submit} noValidate>
        <h2>Daily targets</h2>
        <p className="hint">
          {active ? `Current targets set on ${formatDayLabel(active.effectiveFrom)}.` : 'Using the defaults from src/config.js.'}
        </p>
        <div className="row-2">
          <label className="field">
            <span>Calories (kcal)</span>
            <input inputMode="numeric" value={form.calories} onChange={set('calories')} />
          </label>
          <label className="field">
            <span>On-target range ± %</span>
            <input inputMode="numeric" value={form.calorieTolerancePct} onChange={set('calorieTolerancePct')} />
          </label>
        </div>
        <div className="row-2">
          <label className="field">
            <span>Protein minimum (g)</span>
            <input inputMode="numeric" value={form.proteinMin} onChange={set('proteinMin')} />
          </label>
          <label className="field">
            <span>Protein maximum (g)</span>
            <input inputMode="numeric" value={form.proteinMax} onChange={set('proteinMax')} />
          </label>
        </div>
        <p className="hint">
          A day counts as "on calorie target" within ±{form.calorieTolerancePct || 0}% of the target. Protein is "in range"
          from the minimum to the maximum, inclusive.
        </p>
        {msg && (
          <p className={msg.type === 'error' ? 'form-error' : 'form-ok'} role={msg.type === 'error' ? 'alert' : 'status'}>
            {msg.text}
          </p>
        )}
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={useDefaults}>
            Use defaults
          </button>
          <button type="submit" className="btn btn-primary">
            Save targets
          </button>
        </div>
      </form>

      <section className="card">
        <h2>Saved estimate corrections</h2>
        {corrections.length === 0 ? (
          <p className="hint">None yet. In Estimate mode, “Save a correction” stores your own value for a food, and the next estimate for that food uses it.</p>
        ) : (
          <ul className="corr-list">
            {[...corrections]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((c) => (
                <li key={c.matchKey}>
                  <span>
                    <strong>{c.name}</strong>
                    <span className="entry-meta">
                      {c.serving.label}: {Math.round(c.perServing.kcal)} kcal · P {c.perServing.protein} · C {c.perServing.carbs} · F {c.perServing.fat} g
                    </span>
                  </span>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.confirm(`Remove your correction for "${c.name}"?`) && deleteCorrection(c.matchKey)}>
                    Remove
                  </button>
                </li>
              ))}
          </ul>
        )}
      </section>

      <BackupPanel />
    </section>
  );
}
