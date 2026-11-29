import { describe, it, expect } from 'vitest';
import { weekOf, summarizeDays, weekSummary } from '../src/domain/history.js';
import { targetsFor } from '../src/domain/targets.js';

const T = { calories: 1900, calorieTolerancePct: 10, proteinMin: 100, proteinMax: 150 };
const e = (date, kcal, protein, est) => ({
  date, nutrition: { kcal, protein, carbs: 0, fat: 0 }, isEstimate: !!est,
  estimate: est ? { low: { kcal: kcal - 50 }, high: { kcal: kcal + 50 } } : null,
});

describe('weekOf', () => {
  it('runs Monday to Sunday', () => {
    expect(weekOf('2026-11-29')).toMatchObject({ from: '2026-11-23', to: '2026-11-29' }); // Sunday
    expect(weekOf('2026-11-23').from).toBe('2026-11-23'); // Monday
    expect(weekOf('2026-11-25').days).toHaveLength(7);
  });
  it('crosses month and year boundaries', () => {
    expect(weekOf('2027-01-01')).toMatchObject({ from: '2026-12-28', to: '2027-01-03' });
  });
});

describe('summarizeDays + weekSummary', () => {
  const { days: dates } = weekOf('2026-11-29');
  const entries = [
    e('2026-11-23', 1800, 110), // on target, in range
    e('2026-11-24', 1000, 60), e('2026-11-24', 1100, 50), // 2100 → over band, 110 g in range
    e('2026-11-25', 1500, 90, true), // under, below, estimated
    e('2026-11-27', 1950, 155), // on target, above range
  ];
  const days = summarizeDays(dates, entries, () => T);
  const w = weekSummary(days);

  it('marks unlogged days and gives them no status', () => {
    expect(days.filter((d) => d.logged)).toHaveLength(4);
    expect(days[3]).toMatchObject({ logged: false, calorieStatus: null, calorieHit: false, proteinHit: false });
  });

  it('averages over logged days only', () => {
    expect(w.loggedDays).toBe(4);
    expect(w.avgKcal).toBe((1800 + 2100 + 1500 + 1950) / 4);
    expect(w.avgProtein).toBe((110 + 110 + 90 + 155) / 4);
  });

  it('counts calorie and protein hits', () => {
    expect(days.map((d) => d.calorieHit)).toEqual([true, false, false, false, true, false, false]);
    expect(w.calorieHits).toBe(2);
    expect(w.proteinHits).toBe(2);
  });

  it('reports the estimated share of the week', () => {
    expect(w.estimatedShare).toBeCloseTo(1500 / 7350);
  });

  it('judges each day by the targets in force that day', () => {
    const versions = [{ effectiveFrom: '2026-11-26', ...T, proteinMin: 80, proteinMax: 160 }];
    const d2 = summarizeDays(dates, entries, (date) => targetsFor(date, versions));
    expect(d2[2].proteinStatus).toBe('below'); // 25 Nov: old range 100–150, 90 g
    expect(d2[4].proteinStatus).toBe('in'); // 27 Nov: new range 80–160, 155 g
  });

  it('an empty week has zero averages, not NaN', () => {
    const empty = weekSummary(summarizeDays(dates, [], () => T));
    expect(empty).toMatchObject({ loggedDays: 0, avgKcal: 0, avgProtein: 0, calorieHits: 0, estimatedShare: 0 });
  });
});
