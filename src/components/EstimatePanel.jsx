import { useMemo, useState } from 'react';
import { useStore } from '../state/store.jsx';
import { estimate, makeCorrection, entryFieldsFromEstimate } from '../estimation/estimator.js';
import { categoryOptions } from '../estimation/categories.js';
import { AMOUNT_FACTORS, FAT_ADDED_G, FAT_ADDED_LABEL, COUNT_UNITS } from '../estimation/settings.js';
import { searchLibrary } from '../domain/library.js';
import { fmtG, fmtKcal } from '../lib/format.js';
import Stepper from './Stepper.jsx';

const AMOUNTS = Object.keys(AMOUNT_FACTORS); // less, normal, more
const FATS = Object.keys(FAT_ADDED_G); // none, tsp, tbsp
const SIZES = ['small', 'medium', 'large'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const range = (lo, hi, f = fmtG) => (Math.round(lo) === Math.round(hi) ? f(lo) : `${f(lo)}–${f(hi)}`);

/**
 * Estimate mode: describe a food or pick a portion, get a RANGE.
 * All the maths is in src/estimation/; this component only collects input.
 */
export default function EstimatePanel({ initialInput, onSubmit, onDelete, onSwitchToManual, submitLabel = 'Add estimate' }) {
  const { library, corrections, saveCorrection } = useStore();
  const init = initialInput ?? {};
  const [text, setText] = useState(init.text ?? '');
  const [libraryItemId, setLibraryItemId] = useState(init.libraryItemId ?? null);
  const [categoryKey, setCategoryKey] = useState(init.categoryKey ?? '');
  const [portion, setPortion] = useState(init.portion ?? null); // null = from the text / default
  const [amount, setAmount] = useState(init.amount ?? 'normal');
  const [fatAdded, setFatAdded] = useState(init.fatAdded ?? 'none');
  const [saving, setSaving] = useState(false);

  const ctx = useMemo(() => ({ library, corrections }), [library, corrections]);
  const input = { text, libraryItemId: libraryItemId ?? undefined, categoryKey: categoryKey || undefined, portion: portion ?? undefined, amount, fatAdded };
  const est = useMemo(() => estimate(input, ctx), [JSON.stringify(input), ctx]); // eslint-disable-line react-hooks/exhaustive-deps
  const alt = (patch) => estimate({ ...input, ...patch }, ctx);

  const suggestions = useMemo(() => {
    if (libraryItemId || text.trim().length < 2) return [];
    return searchLibrary(library, text).slice(0, 3).filter((i) => i.id !== est.libraryItemId);
  }, [library, text, libraryItemId, est.libraryItemId]);

  const usedItem = est.libraryItemId ? library.find((i) => i.id === est.libraryItemId) : null;
  const effectivePortion = est.portion; // picked, or read from the text, or Medium
  const portionKind = effectivePortion.kind;
  const countUnits = COUNT_UNITS[est.baseUnit] ?? [est.baseUnit];
  const canAdd = (text.trim() || libraryItemId) && est.mid.kcal > 0;

  async function add() {
    setSaving(true);
    try {
      await onSubmit(entryFieldsFromEstimate(est));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="estimate">
      <label className="field">
        <span>What did you eat?</span>
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setLibraryItemId(null);
          }}
          placeholder="e.g. 2 katori paneer lababdar, small plate biryani"
          autoComplete="off"
        />
      </label>

      {usedItem && (
        <p className="pill-row">
          <span className="pill">Using library: {usedItem.name}</span>
          {libraryItemId && (
            <button type="button" className="link-btn small" onClick={() => setLibraryItemId(null)}>
              Don’t use
            </button>
          )}
        </p>
      )}
      {suggestions.length > 0 && (
        <div className="chips" aria-label="Library matches">
          <span className="hint">In your library:</span>
          {suggestions.map((i) => (
            <button key={i.id} type="button" className="chip" onClick={() => setLibraryItemId(i.id)}>
              {i.name}
            </button>
          ))}
        </div>
      )}

      {/* ── Portion ── */}
      <fieldset className="field">
        <legend>Portion</legend>
        <div className="seg seg-2" role="radiogroup" aria-label="Portion type">
          {[
            ['size', 'Size'],
            ['count', `Count (${est.baseUnit === 'piece' ? 'pieces' : est.baseUnit})`],
          ].map(([k, label]) => (
            <label key={k} className="seg-opt">
              <input
                type="radio"
                name="portionKind"
                checked={portionKind === k}
                onChange={() => setPortion(k === 'size' ? { kind: 'size', size: 'medium' } : { kind: 'count', count: est.quantity || 1, unit: est.unit })}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
        {portionKind === 'size' ? (
          <div className="seg seg-3" role="radiogroup" aria-label="Portion size">
            {SIZES.map((s) => (
              <label key={s} className="seg-opt">
                <input
                  type="radio"
                  name="size"
                  checked={effectivePortion.size === s}
                  onChange={() => setPortion({ kind: 'size', size: s })}
                />
                <span>
                  {cap(s)}
                  <small>~{fmtKcal(alt({ portion: { kind: 'size', size: s } }).mid.kcal)} kcal</small>
                </span>
              </label>
            ))}
          </div>
        ) : (
          <div className="row-2">
            <Stepper
              label="portion count"
              value={est.quantity}
              step={0.5}
              min={0.5}
              max={20}
              onChange={(v) => setPortion({ kind: 'count', count: v, unit: est.unit })}
            />
            <select
              aria-label="Portion unit"
              className="select"
              value={countUnits.includes(est.unit) ? est.unit : countUnits[0]}
              onChange={(e) => setPortion({ kind: 'count', count: est.quantity, unit: e.target.value })}
            >
              {countUnits.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        )}
      </fieldset>

      {/* ── Sliders ── */}
      <SliderField
        label="How much of it (rice, roti, the dish)?"
        name="amount"
        options={AMOUNTS}
        value={amount}
        onChange={setAmount}
        optionLabel={(o) => cap(o)}
        optionNote={(o) => `~${fmtKcal(alt({ amount: o }).mid.kcal)}`}
      />
      <SliderField
        label="Extra oil or ghee on top"
        name="fat"
        options={FATS}
        value={fatAdded}
        onChange={setFatAdded}
        optionLabel={(o) => FAT_ADDED_LABEL[o]}
        optionNote={(o) => `+${fmtKcal(FAT_ADDED_G[o] * 9)} kcal`}
      />

      {/* ── Result ── */}
      <section className="est-result" aria-live="polite" aria-label="Estimate">
        <div className="est-head">
          <span className="tag tag-est">≈ Estimated</span>
          <span className="hint">{est.amountLabel.replace('≈ ', '')}</span>
        </div>
        <p className="est-kcal">
          {fmtKcal(est.low.kcal)}–{fmtKcal(est.high.kcal)} <small>kcal</small>
        </p>
        <p className="est-macros">
          P {range(est.low.protein, est.high.protein)} · C {range(est.low.carbs, est.high.carbs)} · F {range(est.low.fat, est.high.fat)} g
        </p>
        <p className="hint">Logged as the middle value: ~{fmtKcal(est.mid.kcal)} kcal, P {fmtG(est.mid.protein)} g.</p>

        <ol className="est-steps" aria-label="How this was worked out">
          {est.steps.map((s, i) => {
            const prev = est.steps[i - 1]?.kcal;
            const neutral = prev && prev[0] === s.kcal[0] && prev[1] === s.kcal[1];
            return (
              <li key={s.key} className={neutral ? 'neutral' : ''}>
                <span>{s.label}</span>
                <span className="num">
                  {fmtKcal(s.kcal[0])}–{fmtKcal(s.kcal[1])}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <div className={`assumption basis-${est.basis}`} role="note">
        <strong>{est.basis === 'category' ? 'Assumption' : 'Based on'}:</strong> {est.assumptions[0]}
        {est.basis === 'category' && (
          <label className="field compact">
            <span>Not right? Treat it as:</span>
            <select className="select" value={categoryKey} onChange={(e) => setCategoryKey(e.target.value)}>
              <option value="">Automatic ({est.categoryKey === 'generic' ? 'no match' : 'from the name'})</option>
              {categoryOptions().map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <CorrectionForm est={est} input={input} ctx={ctx} onSave={saveCorrection} />

      <div className="form-actions">
        {onSwitchToManual && (
          <button type="button" className="btn btn-ghost" onClick={onSwitchToManual}>
            Enter exact numbers
          </button>
        )}
        {onDelete && (
          <button type="button" className="btn btn-danger" onClick={onDelete}>
            Delete
          </button>
        )}
        <button type="button" className="btn btn-primary" onClick={add} disabled={!canAdd || saving}>
          {submitLabel}
        </button>
      </div>
    </div>
  );
}

/** A 3-stop slider with labelled stops; each stop shows what it would do to the numbers. */
function SliderField({ label, name, options, value, onChange, optionLabel, optionNote }) {
  const idx = Math.max(0, options.indexOf(value));
  return (
    <div className="field slider-field">
      <label htmlFor={`slider-${name}`}>
        <span>{label}</span>
      </label>
      <input
        id={`slider-${name}`}
        type="range"
        min={0}
        max={options.length - 1}
        step={1}
        value={idx}
        aria-valuetext={`${optionLabel(options[idx])}, ${optionNote(options[idx])}`}
        onChange={(e) => onChange(options[Number(e.target.value)])}
      />
      <div className="slider-stops" aria-hidden="true">
        {options.map((o) => (
          <button key={o} type="button" tabIndex={-1} className={o === value ? 'on' : ''} onClick={() => onChange(o)}>
            <span>{optionLabel(o)}</span>
            <small>{optionNote(o)}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

/** "I know the real value": saved per food name and used for the next estimate. */
function CorrectionForm({ est, input, ctx, onSave }) {
  // One base unit, normal amount, no extra fat: the value a correction stores.
  const perUnit = estimate({ ...input, portion: { kind: 'count', count: 1, unit: est.baseUnit }, amount: 'normal', fatAdded: 'none' }, ctx).mid;
  const [open, setOpen] = useState(false);
  const [vals, setVals] = useState(null);
  const [msg, setMsg] = useState(null);
  const v = vals ?? { kcal: String(Math.round(perUnit.kcal)), protein: String(perUnit.protein), carbs: String(perUnit.carbs), fat: String(perUnit.fat) };

  if (!est.matchKey) return null;
  return (
    <details className="correction" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        {est.basis === 'correction' ? 'Update my saved value' : 'Know the real numbers? Save a correction'} for “{est.name}”
      </summary>
      <p className="hint">
        Per {est.baseUnitLabel.replace(/^1 /, '')} (≈ {est.baseGrams} g). Next time you estimate “{est.name}”, these numbers are used (±10%).
      </p>
      <div className="row-4">
        {[
          ['kcal', 'kcal'],
          ['protein', 'Protein g'],
          ['carbs', 'Carbs g'],
          ['fat', 'Fat g'],
        ].map(([k, l]) => (
          <label key={k} className="field">
            <span>{l}</span>
            <input inputMode="decimal" value={v[k]} onChange={(e) => setVals({ ...v, [k]: e.target.value })} />
          </label>
        ))}
      </div>
      {msg && (
        <p className={msg.ok ? 'form-ok' : 'form-error'} role="status">
          {msg.text}
        </p>
      )}
      <button
        type="button"
        className="btn btn-ghost btn-block"
        onClick={async () => {
          try {
            const c = makeCorrection({
              name: est.name,
              matchKey: est.matchKey,
              serving: { unit: est.baseUnit, label: est.baseUnitLabel, grams: est.baseGrams },
              perServing: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Number(x)])),
            });
            await onSave(c);
            setVals(null);
            setMsg({ ok: true, text: 'Saved. This estimate now uses your value.' });
          } catch (err) {
            setMsg({ ok: false, text: err.message });
          }
        }}
      >
        Save correction
      </button>
    </details>
  );
}
