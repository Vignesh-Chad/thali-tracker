import { describe, it, expect } from 'vitest';
import { dayTotals } from '../src/domain/totals.js';

const precise = (kcal, protein = 0) => ({ nutrition: { kcal, protein, carbs: 0, fat: 0 }, isEstimate: false });
const estimated = (low, mid, high) => ({
  isEstimate: true,
  nutrition: { kcal: mid, protein: mid / 20, carbs: 0, fat: 0 },
  estimate: { low: { kcal: low, protein: low / 20 }, mid: { kcal: mid }, high: { kcal: high, protein: high / 20 } },
});

describe('dayTotals', () => {
  it('empty day is all zeros', () => {
    const t = dayTotals([]);
    expect(t.total.kcal).toBe(0);
    expect(t.estimatedShare).toBe(0);
    expect(t.range.low.kcal).toBe(0);
  });

  it('precise-only day has a zero-width range', () => {
    const t = dayTotals([precise(300, 10), precise(200, 5)]);
    expect(t.total).toMatchObject({ kcal: 500, protein: 15 });
    expect(t.range.low.kcal).toBe(500);
    expect(t.range.high.kcal).toBe(500);
    expect(t.estimatedCount).toBe(0);
  });

  it('mixed day: precise + estimated = total, and low ≤ total ≤ high', () => {
    const t = dayTotals([precise(600), estimated(200, 250, 320)]);
    expect(t.precise.kcal + t.estimated.kcal).toBe(t.total.kcal);
    expect(t.total.kcal).toBe(850);
    expect(t.range.low.kcal).toBe(800);
    expect(t.range.high.kcal).toBe(920);
    expect(t.estimatedShare).toBeCloseTo(250 / 850);
    expect(t.estimatedCount).toBe(1);
    expect(t.count).toBe(2);
  });

  it('ranges cover macros too', () => {
    const t = dayTotals([estimated(200, 250, 300)]);
    expect(t.range.low.protein).toBe(10);
    expect(t.range.high.protein).toBe(15);
  });

  it('an estimate without range details is counted as precise (no crash)', () => {
    const broken = { isEstimate: true, nutrition: { kcal: 100 }, estimate: null };
    const t = dayTotals([broken]);
    expect(t.precise.kcal).toBe(100);
    expect(t.estimatedCount).toBe(0);
  });
});
