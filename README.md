# Thali Tracker

Personal calorie and macro tracker built around Indian home food. It runs entirely in your browser: no backend, no login, no paid APIs.

## Run it

Needs Node.js 20 or newer.

```bash
npm install      # first time only
npm run dev
```

Vite prints two addresses:
- `Local:   http://localhost:5173`: use this on the laptop.
- `Network: http://192.168.x.x:5173`: open this on your phone (same Wi-Fi). Tip: add it to your home screen.

> Run it on your home Wi-Fi only. `npm run dev` serves the app (not your data) to every device on the network.

## Where your data lives

In **IndexedDB inside the browser you open the app in** (database name `thali-tracker`). Nothing is sent anywhere.

- Phone and laptop each keep their **own, separate** data. Log on one device; move data with Export/Import.
- Browsers keep data per address. If your laptop's Wi-Fi IP changes (`192.168.1.5` → `.7`), the phone opens a *new, empty* app. Your old data is still there under the old address. To avoid this, give the laptop a fixed IP (DHCP reservation in your router).
- Clearing site data or browsing history for that address deletes it. **Settings → Backup → Export JSON** regularly.
- If the app ever crashes, the error screen has a **Download backup** button.

## Tests

```bash
npm test
```

There are 361 unit and integration tests (Vitest, with fake IndexedDB for storage). The plan is in `docs/TEST_PLAN.md`.

## Where to change things

| What | File |
|---|---|
| **Calorie target, ± tolerance, protein range** (defaults) | `src/config.js` |
| Targets changed in the app | Settings tab (stored in the browser; apply from the day you save) |
| **Estimate multipliers**: Small/Medium/Large, Less/More, oil/ghee tsp/tbsp, ± bands, unit weights | `src/estimation/settings.js` |
| **Estimate food categories**: keywords, base portion, kcal range, macro split | `src/estimation/categories.js` |
| How estimates are calculated (documented) | `src/estimation/estimator.js`, overview in `src/estimation/README.md` |
| Built-in food values (with IFCT 2017 source notes) | `src/data/library.js` (or edit foods in the Library tab) |
| Katori / cup / glass sizes in ml | `src/config.js` (`UNIT_ML`) and `src/estimation/settings.js` (`UNIT_GRAMS`) |
| UI labels (for a future Hindi/Kannada toggle) | `src/lib/i18n.js` |
| Design and data model | `docs/DESIGN.md` |

## Project layout

```
src/
  config.js            targets and units
  data/library.js      83 built-in Indian foods
  domain/              pure maths: nutrition, targets/status, totals, history, library, combos
  estimation/          estimate engine (settings, categories, parser, estimator)
  storage/             IndexedDB wrapper + JSON backup
  state/store.jsx      React context over storage
  components/, views/  UI (Today, History, Library, Settings)
tests/                 Vitest suites
```
