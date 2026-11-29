/**
 * History: per-day summaries and weekly averages. Pure functions.
 * Each day is judged against the targets in force ON THAT DAY.
 * Averages and hit counts only include days with something logged, so a day
 * you didn't track doesn't drag your average down to 0.
 */
import { addDays, parseISODate, toISODate } from '../lib/date.js';
import { dayTotals } from './totals.js';
import { calorieProgress, proteinStatus } from './targets.js';

/** Monday–Sunday week containing `date`. */
export function weekOf(date) {
  const d = parseISODate(date);
  const offset = (d.getDay() + 6) % 7; // Mon = 0 … Sun = 6
  const from = toISODate(new Date(d.getFullYear(), d.getMonth(), d.getDate() - offset));
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  return { from, to: days[6], days };
}

/**
 * @param {string[]} dates
 * @param {object[]} entries      all entries in the date range
 * @param {(date: string) => object} targetsForDate
 */
export function summarizeDays(dates, entries, targetsForDate) {
  const byDate = new Map(dates.map((d) => [d, []]));
  for (const e of entries) byDate.get(e.date)?.push(e);
  return dates.map((date) => {
    const list = byDate.get(date);
    const totals = dayTotals(list);
    const targets = targetsForDate(date);
    const logged = list.length > 0;
    const cal = calorieProgress(totals.total.kcal, targets);
    const pStatus = proteinStatus(totals.total.protein, targets);
    return {
      date,
      logged,
      totals,
      targets,
      calorieStatus: logged ? cal.status : null,
      proteinStatus: logged ? pStatus : null,
      calorieHit: logged && cal.status === 'on',
      proteinHit: logged && pStatus === 'in',
    };
  });
}

/** Weekly roll-up over logged days only. */
export function weekSummary(days) {
  const logged = days.filter((d) => d.logged);
  const n = logged.length;
  const avg = (f) => (n ? logged.reduce((a, d) => a + f(d), 0) / n : 0);
  const kcal = logged.reduce((a, d) => a + d.totals.total.kcal, 0);
  const est = logged.reduce((a, d) => a + d.totals.estimated.kcal, 0);
  return {
    days: days.length,
    loggedDays: n,
    avgKcal: avg((d) => d.totals.total.kcal),
    avgProtein: avg((d) => d.totals.total.protein),
    avgCarbs: avg((d) => d.totals.total.carbs),
    avgFat: avg((d) => d.totals.total.fat),
    calorieHits: logged.filter((d) => d.calorieHit).length,
    proteinHits: logged.filter((d) => d.proteinHit).length,
    estimatedShare: kcal > 0 ? est / kcal : 0,
  };
}
