import { describe, it, expect } from 'vitest';
import { normalize, multiply, scaleToGrams, sum, macroKcal, round } from '../src/domain/nutrition.js';

describe('normalize', () => {
  it('turns missing, negative and non-numeric values into 0', () => {
    expect(normalize({ kcal: '120', protein: -3, carbs: 'abc' })).toEqual({ kcal: 120, protein: 0, carbs: 0, fat: 0 });
  });
});

describe('scaleToGrams', () => {
  const roti = { kcal: 120, protein: 3.6, carbs: 20, fat: 3 }; // per 40 g
  it('scales linearly by weight', () => {
    expect(scaleToGrams(roti, 40, 60)).toEqual({ kcal: 180, protein: 5.4, carbs: 30, fat: 4.5 });
  });
  it('returns zero when the serving weight is 0 or missing (no divide-by-zero)', () => {
    expect(scaleToGrams(roti, 0, 60)).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  });
});

describe('multiply', () => {
  it('treats negative or NaN factors as 0', () => {
    expect(multiply({ kcal: 100 }, -1).kcal).toBe(0);
    expect(multiply({ kcal: 100 }, NaN).kcal).toBe(0);
  });
});

describe('sum', () => {
  it('adds every field and returns zero for an empty list', () => {
    expect(sum([])).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
    expect(sum([{ kcal: 100, protein: 5 }, { kcal: 50, fat: 2 }])).toEqual({ kcal: 150, protein: 5, carbs: 0, fat: 2 });
  });
});

describe('macroKcal', () => {
  it('uses 4/4/9 kcal per gram', () => {
    expect(macroKcal({ protein: 10, carbs: 20, fat: 5 })).toEqual({ protein: 40, carbs: 80, fat: 45, total: 165 });
  });
});

describe('round', () => {
  it('rounds kcal to whole numbers and grams to 1 decimal', () => {
    expect(round({ kcal: 99.6, protein: 3.14159, carbs: 0.05, fat: 2.25 })).toEqual({ kcal: 100, protein: 3.1, carbs: 0.1, fat: 2.3 });
  });
});
