# Test plan

All tests use Vitest (`npm test`). Most of the logic is in pure JS modules, so most tests are fast unit tests with no browser.

```
        E2E (Playwright, scripted runs per stage)  ← few: log → totals → reload
      Integration (fake-indexeddb)                 ← storage round-trips, backup import
    Unit (pure domain modules)                     ← most tests: maths, status, estimates
```

## What gets tested, and how

| Area | Module | Type | Key cases |
|---|---|---|---|
| Macro maths | `domain/nutrition.js` | unit | 4/4/9 conversion; linear scaling by grams; zero, negative, NaN and missing fields become 0; no divide-by-zero; rounding (kcal to whole numbers, grams to 0.1) |
| Library data integrity | `data/library.js` | unit (one test per food) | ids unique; default portion exists; `per.grams` equals the default portion's weight; **listed kcal within 10% of 4/4/9**, which catches typos |
| Portions, combos, favourites | `domain/library.js`, `combos.js`, `favourites.js` | unit | scaling by portion × quantity; weighed grams override; zero parts skipped; favourite templates have no id or date |
| **Daily totals** | `domain/totals.js` | unit | empty day = zeros; precise-only day (range low = high = total); estimated-only day; mixed day (precise + estimated = total; low ≤ total ≤ high); estimated share of kcal; entry missing estimate details is treated as precise and never crashes |
| **Protein status** | `domain/targets.js` | unit, table-driven | 0 → below; 99.4 → below; **99.5 → in** (status uses the same whole-gram rounding as the display, so "100 g" never shows as "below"); **100 → in**; 150 → in; 150.4 → in; **150.5 → above**; custom range (60–80) |
| Protein bar geometry | `domain/targets.js` | unit | fill = g / max, capped at 100%; min marker at min / max (100/150 = 66.7%); over-range amount |
| Calorie status | `domain/targets.js` | unit | remaining = target − eaten; over gives a negative remaining; ±10% tolerance boundaries (1710 and 2090 count as hits, 1709 and 2091 don't); fill capped at 100% |
| **Target versioning** | `domain/targets.js` | unit | no versions → config defaults; a version applies from its date onwards; days before the first version use defaults; same-day save replaces that version; invalid targets rejected (min > max, non-positive) |
| Estimate ranges (Stage 5) | `estimation/estimator.js` | unit | low ≤ mid ≤ high in every field; portion and amount multipliers; fat slider adds exactly 45 / 135 kcal per tsp / tbsp; category fallback names its assumption; saved correction wins with a ±10% band |
| Weekly history (Stage 7) | `domain/history.js` | unit | averages over logged days only; hit counts use each day's own targets |
| Storage | `storage/db.js` | integration (fake-indexeddb) | date index; inclusive range; update and delete |
| Backup (Stage 7) | `storage/backup.js` | integration | round-trip export → import; rejects wrong app or schema version; merge vs replace |
| UI flows | Playwright script per stage | e2e (manual run) | add, edit, delete, reload persists; light and dark screenshots |

## Not tested
React components on their own (they're thin, and the e2e runs cover them), CSS, and the idb library itself.

## Coverage target
Every branch in `domain/` and `estimation/`, because that's where the numbers come from. No overall % target for UI code.
