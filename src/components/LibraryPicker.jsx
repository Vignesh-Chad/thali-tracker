import { useMemo, useState } from 'react';
import { useStore } from '../state/store.jsx';
import { CATEGORIES } from '../data/library.js';
import { searchLibrary, portionsFor, findPortion, gramsFor, nutritionForGrams, entryFieldsFromLibrary } from '../domain/library.js';
import { fmtKcal } from '../lib/format.js';
import Stepper from './Stepper.jsx';
import NutritionLine from './NutritionLine.jsx';
import Icon from './Icon.jsx';

const QUICK = ['roti', 'phulka', 'rice', 'dal-toor', 'sabzi-mixed', 'curd', 'idli', 'dosa-plain', 'poha', 'chai-milk-sugar', 'egg-boiled', 'banana'];

/** Search the library, choose a portion and amount, and add it. */
export default function LibraryPicker({ onAdd }) {
  const { library, libraryById } = useStore();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const results = useMemo(() => searchLibrary(library, query), [library, query]);

  if (selected) {
    return <PortionPanel item={selected} onBack={() => setSelected(null)} onAdd={onAdd} />;
  }

  const quick = QUICK.map((id) => libraryById.get(id)).filter(Boolean);

  return (
    <div className="picker">
      <label className="field search">
        <span className="sr-only">Search foods</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search: roti, dal, dosa, chai…"
          autoComplete="off"
          enterKeyHint="search"
        />
      </label>
      {!query && (
        <div className="chips" aria-label="Common foods">
          {quick.map((item) => (
            <button key={item.id} type="button" className="chip" onClick={() => setSelected(item)}>
              {item.name}
            </button>
          ))}
        </div>
      )}
      {query && results.length === 0 && (
        <p className="hint">No match for “{query}”. Use the Manual tab, or add it as a new food in Library.</p>
      )}
      <FoodList items={results} grouped={!query} onPick={setSelected} />
    </div>
  );
}

export function FoodList({ items, grouped, onPick, renderBadge }) {
  if (!grouped) {
    return (
      <ul className="food-list">
        {items.map((item) => (
          <FoodRow key={item.id} item={item} onPick={onPick} badge={renderBadge?.(item)} />
        ))}
      </ul>
    );
  }
  const cats = Object.keys(CATEGORIES);
  const byCat = new Map(cats.map((c) => [c, []]));
  for (const i of items) (byCat.get(i.category) ?? byCat.get('extra')).push(i);
  return (
    <div className="food-groups">
      {cats
        .filter((c) => byCat.get(c).length)
        .map((c) => (
          <section key={c}>
            <h3 className="group-title">{CATEGORIES[c]}</h3>
            <ul className="food-list">
              {byCat.get(c).map((item) => (
                <FoodRow key={item.id} item={item} onPick={onPick} badge={renderBadge?.(item)} />
              ))}
            </ul>
          </section>
        ))}
    </div>
  );
}

function FoodRow({ item, onPick, badge }) {
  const def = findPortion(item, item.defaultPortion);
  return (
    <li>
      <button type="button" className="food-row" onClick={() => onPick(item)}>
        <span className="entry-main">
          <span className="entry-name">
            {item.name}
            {badge}
          </span>
          <span className="entry-meta">
            {def.label} · {def.grams} g
          </span>
        </span>
        <span className="entry-kcal">
          {fmtKcal(item.per.kcal)}
          <small>kcal</small>
        </span>
      </button>
    </li>
  );
}

function PortionPanel({ item, onBack, onAdd }) {
  const portions = portionsFor(item);
  const [portionKey, setPortionKey] = useState(item.defaultPortion);
  const [quantity, setQuantity] = useState(1);
  const [gramsText, setGramsText] = useState(''); // empty = use the portion weight
  const [saving, setSaving] = useState(false);

  const isGrams = portionKey === 'g';
  const portion = findPortion(item, portionKey);
  const portionGrams = gramsFor(item, portionKey, quantity);
  const grams = gramsText !== '' && Number(gramsText) > 0 ? Number(gramsText) : portionGrams;
  const n = nutritionForGrams(item, grams);

  function choosePortion(key) {
    setPortionKey(key);
    setGramsText('');
    setQuantity(key === 'g' ? findPortion(item, item.defaultPortion).grams : 1);
  }

  async function add() {
    setSaving(true);
    try {
      await onAdd([entryFieldsFromLibrary(item, { portionKey, quantity, grams: gramsText !== '' ? grams : undefined })]);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="portion-panel">
      <button type="button" className="link-btn" onClick={onBack}>
        <Icon name="chevronLeft" size={18} /> All foods
      </button>
      <h3 className="portion-title">{item.name}</h3>
      {item.note && <p className="hint">{item.note}</p>}

      <fieldset className="field">
        <legend>Portion</legend>
        <div className="seg seg-wrap" role="radiogroup">
          {portions.map((p) => (
            <label key={p.key} className="seg-opt">
              <input type="radio" name="portion" checked={portionKey === p.key} onChange={() => choosePortion(p.key)} />
              <span>
                {p.label}
                {p.key !== 'g' && <small>{p.grams} g</small>}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="row-2 align-end">
        <div className="field">
          <span>{isGrams ? 'Grams' : `How many (${portion.label.toLowerCase()})`}</span>
          <Stepper
            label="quantity"
            value={quantity}
            step={isGrams ? 10 : 0.5}
            min={isGrams ? 5 : 0.5}
            max={isGrams ? 2000 : 30}
            onChange={(v) => {
              setQuantity(v);
              setGramsText('');
            }}
          />
        </div>
        {!isGrams && (
          <label className="field">
            <span>Weight (g), edit if you weighed it</span>
            <input inputMode="decimal" value={gramsText} placeholder={String(Math.round(portionGrams))} onChange={(e) => setGramsText(e.target.value)} />
          </label>
        )}
      </div>

      <div className="preview">
        <NutritionLine n={n} />
        <span className="hint">{Math.round(grams)} g</span>
      </div>

      <button type="button" className="btn btn-primary btn-block" onClick={add} disabled={saving || !(grams > 0)}>
        Add {item.name}
      </button>
    </div>
  );
}
