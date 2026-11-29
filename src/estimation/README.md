# Estimation module

Estimates a kcal/macro **range** for food you couldn't measure.

| File | What it holds | Edit it to… |
|---|---|---|
| `settings.js` | size, amount and oil/ghee multipliers; ± bands; unit weights | change how much "large", "more" or "1 tbsp ghee" adds |
| `categories.js` | food categories: keywords, base portion, kcal range, macro split | widen or narrow a category, or add keywords and categories |
| `parse.js` | reads "2 katori …", "small plate of …", "3 samosas" | teach it new unit words |
| `estimator.js` | the algorithm (documented at the top of the file) | change the order of trust or the steps |

The UI only calls `estimate(input, { library, corrections })`, `makeCorrection()` and
`entryFieldsFromEstimate()`, so you can retune numbers without touching any component.
Tests: `tests/estimator.test.js`.
