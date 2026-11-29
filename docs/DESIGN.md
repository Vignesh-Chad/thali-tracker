# Thali Tracker: design (Stage 0, portions updated in Stage 2)

A personal, offline calorie and macro tracker for Indian home food. One user, no backend, no login.

## 1. Requirements

**What it does:** log food by date and meal; use a built-in Indian food library or manual macros; estimate foods that can't be measured, shown as a range; track daily totals against targets; history with weekly averages; JSON backup.

**Constraints:** runs in a phone browser; works offline; no paid APIs; started with one command; targets live in one config file; the estimation numbers live in their own module.

**Scale:** about 10–15 entries a day, roughly 5,000 a year at about 400 bytes each, so 2 MB a year. That's small, but over a few years it gets close to the roughly 5 MB localStorage limit, so I chose **IndexedDB**.

## 2. Stack choice

**Vite + React + Vitest, plain JavaScript (JSDoc types).** The app has a lot of interdependent UI state: an add-food sheet with five modes, sliders that update the numbers live, and totals that recompute on every change. Doing that in vanilla JS means writing your own re-render code. React keeps that simple, and Vite gives one-command dev (`npm run dev`) and a built-in test runner (Vitest) for the maths modules. All domain logic (maths, estimation, status) is plain JS with no React dependency, so you can test or tune it on its own. Charts are hand-written SVG (no chart library), which keeps the bundle small and the styling fully under our control.

## 3. Data model

All weights are in grams, energy in kcal, and dates are local `YYYY-MM-DD` strings. Every nutrition value uses the same shape:

```js
Nutrition = { kcal, protein, carbs, fat }   // numbers, unrounded in storage
```

### 3.1 DailyTarget (default in `src/config.js`, overrides in DB)
```js
{
  effectiveFrom: '2026-11-29',  // targets are versioned, so history is judged by the targets in force that day
  calories: 1900,
  calorieTolerancePct: 10,      // a "hit" day = within ±10% (1710–2090)  ← see the open question
  proteinMin: 100,
  proteinMax: 150,
}
```

### 3.2 LibraryItem (built-in items in `src/data/library.js`; custom items and edits in DB)
```js
{
  id: 'roti-wheat',
  name: 'Roti / Chapati', aliases: ['chapati', 'phulka?'],
  category: 'bread',                       // links to an estimation category
  portions: [ { key: 'small',  label: 'Small',  unit: 'piece', grams: 30 },
              { key: 'medium', label: 'Medium', unit: 'piece', grams: 40 },
              { key: 'large',  label: 'Large',  unit: 'piece', grams: 55 } ],  // rice: katori / cup / plate
  defaultPortion: 'medium',
  per: { grams: 40, ...Nutrition },        // = the default portion; scaled linearly by weight. "Grams" is always offered too.
  source: 'NIN IFCT 2017 + recipe calc' | 'custom',
  builtIn: true,
}
```
- Built-in items ship in code. **When you edit a built-in item, the change is stored as an override** `{ id, ...changedFields }`, so a later library update doesn't overwrite your edits, and you can "reset to default".
- Units: `piece | katori | cup | plate | glass | bowl | tbsp | tsp | g | ml`. 1 katori = 150 ml, 1 cup = 240 ml, 1 glass = 250 ml (constants in config).

### 3.3 FoodEntry (one food item in a meal)
```js
{
  id, date: '2026-11-29', mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack',
  name: 'Toor dal',
  source: 'library' | 'manual' | 'estimate' | 'combo' | 'favourite',
  libraryItemId?: 'dal-toor',
  quantity: 1.5, unit: 'katori', grams: 225,
  nutrition: Nutrition,          // SNAPSHOT at log time, so later library edits never rewrite past days
  isEstimate: false,
  estimate?: Estimate,           // present only when isEstimate is true
  createdAt,
}
```
**A meal is not stored separately.** It is the group of entries with the same `(date, mealType)`. That removes a whole class of out-of-sync bugs.

### 3.4 Estimate (stored inside the entry)
```js
{
  low: Nutrition, mid: Nutrition, high: Nutrition,   // entry.nutrition === mid
  basis: 'library' | 'correction' | 'category',
  categoryKey: 'gravy-paneer',
  input: { text: 'paneer butter masala', portion: { kind: 'size', size: 'medium' }
                                          | { kind: 'count', count: 2, unit: 'katori' },
           fatAdded: 'none' | '1tsp' | '1tbsp', amount: 'less' | 'normal' | 'more' },
  assumptions: ['Not in library; treated as "Paneer gravy" (1 katori ≈ 150 g, 250–350 kcal)'],
  steps: [ { label: 'Base: 1 katori paneer gravy', kcal: [250, 350] },
           { label: '+1 tsp ghee', kcal: [45, 45] } ],   // what each slider changed
}
```

### 3.5 SavedCorrection (DB)
```js
{ matchKey: 'paneer butter masala',      // normalised name (lowercase, trimmed, spaces collapsed)
  perServing: Nutrition, serving: { label: '1 katori', unit: 'katori', grams: 150 },
  updatedAt }
```
The next estimate whose text matches uses this value with a narrow ±10% band and `basis: 'correction'`.

### 3.6 FavouriteMeal (DB)
```js
{ id, name: 'My usual breakfast', mealType: 'breakfast',
  items: [ FoodEntry minus id/date/createdAt ] }      // one tap copies these into the chosen date and meal
```

### 3.7 IndexedDB layout (`thali-tracker`, v1)
| store | key | index |
|---|---|---|
| `entries` | `id` | `date` |
| `customFoods` | `id` | none |
| `libraryOverrides` | `id` | none |
| `favourites` | `id` | none |
| `corrections` | `matchKey` | none |
| `targets` | `effectiveFrom` | none |

**Backup JSON:** `{ app: 'thali-tracker', schemaVersion: 1, exportedAt, data: { entries, customFoods, ... } }`. The file is validated before import, and you choose **replace** or **merge** (merge matches records by id).

## 4. Core logic (pure functions, unit-tested)

| module | functions |
|---|---|
| `domain/nutrition.js` | `scale(perServing, servingGrams, grams)`, `sum(list)`, `macroKcal(n)` → protein×4, carbs×4, fat×9 |
| `domain/targets.js` | `proteinStatus(g, t)` → `below` (<100) / `in` (100–150, both ends included) / `above` (>150); `calorieStatus`, `remaining` |
| `domain/totals.js` | `dayTotals(entries)` → `{ total, precise, estimated, range: {low, high}, estimatedShare }` |
| `domain/history.js` | `weekSummary(days, targetsFor)` → averages over **logged days only**, hit counts |
| `estimation/` | `categories.js` (the numbers you can tune) + `estimator.js` (`estimate(input, ctx)`), fully documented |

**Estimation algorithm:** first look for a saved correction, then a library item, then a keyword match to a category, then a generic fallback (always named in `assumptions`). The base range per serving is multiplied by the portion (size multiplier or count) and by the amount (less 0.8, normal 1.0, more 1.25). Added fat is then included: 1 tsp ≈ 5 g fat ≈ 45 kcal, 1 tbsp ≈ 15 g ≈ 135 kcal. Each step is recorded in `steps` so the UI can show what each slider changed.

## 5. Component layout (mobile first, one column, bottom tab bar)

```
App
├─ BottomNav: Today | History | Library | Settings
├─ TodayView
│   ├─ DateBar               ‹ Sun, 29 Nov ›  (tap to pick a date)
│   ├─ DaySummary
│   │   ├─ CalorieMeter      1,240 / 1,900 kcal · 660 left
│   │   ├─ ProteinMeter      bar to 150 g, tick at 100 g, status chip with text + icon
│   │   ├─ StatTiles         carbs · fat
│   │   └─ PrecisionSplit    "820 kcal precise · ~420 estimated (380–470)"
│   ├─ MacroBreakdown        stacked bar of kcal from P / C / F, with direct labels
│   └─ MealSection ×4        entries (estimates get an "≈ Estimated" tag), + Add, ⭐ Save as favourite
├─ AddFoodSheet (bottom sheet)   tabs: Library · Dal-Rice-Roti · Estimate · Manual · Favourites
│   ├─ LibraryPicker         search → quantity stepper + unit/size → live macros
│   ├─ ComboBuilder          rotis [−2+] · rice katori [−1+] · dal type + katori [−1+] · sabzi?
│   ├─ EstimatePanel         text or pick, portion, fat slider, amount slider, range + steps + assumption, "Save my correction"
│   ├─ ManualForm            name, kcal, P, C, F, "save as custom food"
│   └─ FavouritesList        one tap to log
├─ HistoryView
│   ├─ WeekNav               ‹ 23–29 Nov ›
│   ├─ WeekStats             avg kcal · avg protein · days on calorie target x/7 · days in protein range x/7
│   ├─ WeekChart             7 daily kcal bars with the target line; estimated part hatched
│   └─ DayList               tap a day to open it in TodayView
├─ LibraryView               search, edit, reset to default, add custom food; NIN source footer
└─ SettingsView              targets (saved as a new DailyTarget version), export, import (replace/merge)
```

**State:** one `useStore()` hook wraps IndexedDB and holds the current day's entries plus the merged library in React state. No Redux.

## 6. Trade-offs and assumptions

- **Snapshot nutrition on entries** uses a bit more storage but keeps history stable. The alternative, a live link to the library, would silently rewrite past days.
- **Library values are per serving, scaled linearly by grams.** This is correct for a single food but rough for different roti sizes made with different amounts of ghee. That's acceptable for v1.
- **Library values are approximate.** IFCT 2017 covers raw ingredients. Cooked dishes (dal, sabzi, biryani) are calculated from standard home recipes using IFCT ingredient values, and I'll label them that way in the source footer instead of claiming they're official NIN dish values.
- **The macro chart uses 4/4/9 kcal**, which can differ by a few percent from the listed kcal. The chart says so.
- **Weekly averages skip days with nothing logged**, so an unlogged day doesn't count as 0 kcal.
- Hindi/Kannada later: all labels go through a tiny `t()` lookup from the start, so adding a language is a data-only change.

## 7. What I'd revisit later
Make it an installable PWA (offline app shell) if it isn't one in v1, sync between devices, barcode or packaged foods, and recipe builder (add up ingredients into a custom dish).
