import { describe, it, expect } from 'vitest';
import { macroBreakdown, roundPercents } from '../src/domain/breakdown.js';

describe('roundPercents', () => {
  it('always sums to 100 for non-zero input', () => {
    for (const v of [[1, 1, 1], [33, 33, 34], [1, 2, 997], [0.1, 0.1, 0.1], [5, 0, 0]]) {
      expect(roundPercents(v).reduce((a, b) => a + b, 0)).toBe(100);
    }
  });
  it('gives the extra point to the largest remainder', () => {
    expect(roundPercents([1, 1, 1])).toEqual([34, 33, 33]);
  });
  it('returns zeros for an empty day', () => {
    expect(roundPercents([0, 0, 0])).toEqual([0, 0, 0]);
  });
});

describe('macroBreakdown', () => {
  it('converts grams to kcal with 4/4/9 and computes shares', () => {
    const b = macroBreakdown({ protein: 100, carbs: 200, fat: 50 }); // 400 / 800 / 450 = 1650
    expect(b.totalKcal).toBe(1650);
    expect(b.parts.map((p) => p.kcal)).toEqual([400, 800, 450]);
    expect(b.parts.map((p) => p.pct)).toEqual([24, 49, 27]) // 24.2 / 48.5 / 27.3 → largest remainder (carbs) gets the spare point;
    expect(b.parts.reduce((a, p) => a + p.share, 0)).toBeCloseTo(1);
  });
  it('keeps a fixed protein → carbs → fat order (colour follows the macro, never its size)', () => {
    expect(macroBreakdown({ protein: 1, carbs: 0, fat: 90 }).parts.map((p) => p.key)).toEqual(['protein', 'carbs', 'fat']);
  });
  it('handles an empty day without NaN', () => {
    const b = macroBreakdown({});
    expect(b.totalKcal).toBe(0);
    expect(b.parts.every((p) => p.share === 0 && p.pct === 0)).toBe(true);
  });
});
