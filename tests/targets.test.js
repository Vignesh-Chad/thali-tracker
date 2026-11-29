import { describe, it, expect } from 'vitest';
import {
  proteinStatus, proteinBar, calorieProgress, calorieBand, hitCalories, hitProtein,
  targetsFor, upsertVersion, validateTargets,
} from '../src/domain/targets.js';
import { DEFAULT_TARGETS } from '../src/config.js';

const T = { calories: 1900, calorieTolerancePct: 10, proteinMin: 100, proteinMax: 150 };

describe('proteinStatus (100–150 g)', () => {
  it.each([
    [0, 'below'],
    [50, 'below'],
    [99.4, 'below'],
    [99.5, 'in'], // shown as "100 g", so it must not say "below"
    [100, 'in'],
    [125, 'in'],
    [150, 'in'],
    [150.4, 'in'],
    [150.5, 'above'],
    [151, 'above'],
    [220, 'above'],
  ])('%f g → %s', (g, status) => expect(proteinStatus(g, T)).toBe(status));

  it('treats missing or invalid values as 0 g', () => {
    expect(proteinStatus(undefined, T)).toBe('below');
    expect(proteinStatus(NaN, T)).toBe('below');
  });

  it('respects a custom range', () => {
    const t = { ...T, proteinMin: 60, proteinMax: 80 };
    expect(proteinStatus(59, t)).toBe('below');
    expect(proteinStatus(70, t)).toBe('in');
    expect(proteinStatus(81, t)).toBe('above');
  });
});

describe('proteinBar', () => {
  it('fills against the maximum and marks the minimum at 66.7%', () => {
    const b = proteinBar(75, T);
    expect(b.fillPct).toBeCloseTo(50);
    expect(b.minMarkerPct).toBeCloseTo(66.67, 1);
    expect(b.toMin).toBe(25);
    expect(b.overBy).toBe(0);
  });
  it('caps the fill at 100% and reports how far over', () => {
    const b = proteinBar(162, T);
    expect(b.fillPct).toBe(100);
    expect(b.overBy).toBe(12);
    expect(b.status).toBe('above');
  });
  it('never goes negative', () => {
    expect(proteinBar(-5, T).fillPct).toBe(0);
  });
});

describe('calorieProgress', () => {
  it('reports remaining kcal and fill', () => {
    const c = calorieProgress(1240, T);
    expect(c.remaining).toBe(660);
    expect(c.fillPct).toBeCloseTo(65.26, 1);
    expect(c.status).toBe('under');
  });
  it('remaining goes negative when over, and fill caps at 100%', () => {
    const c = calorieProgress(2200, T);
    expect(c.remaining).toBe(-300);
    expect(c.fillPct).toBe(100);
    expect(c.status).toBe('over');
  });
  it('±10% band: 1710 and 2090 count as hits, 1709 and 2091 do not', () => {
    expect(calorieBand(T)).toEqual({ low: 1710, high: 2090 });
    expect(hitCalories(1710, T)).toBe(true);
    expect(hitCalories(2090, T)).toBe(true);
    expect(hitCalories(1709, T)).toBe(false);
    expect(hitCalories(2091, T)).toBe(false);
  });
  it('0% tolerance means only the exact target counts', () => {
    const t = { ...T, calorieTolerancePct: 0 };
    expect(hitCalories(1900, t)).toBe(true);
    expect(hitCalories(1901, t)).toBe(false);
  });
  it('hitProtein mirrors the in-range status', () => {
    expect(hitProtein(100, T)).toBe(true);
    expect(hitProtein(99, T)).toBe(false);
  });
});

describe('target versions', () => {
  const v1 = { effectiveFrom: '2026-11-10', ...T, calories: 2000 };
  const v2 = { effectiveFrom: '2026-11-20', ...T, calories: 1800 };
  it('uses config defaults when nothing is saved', () => {
    expect(targetsFor('2026-11-29', [])).toEqual(DEFAULT_TARGETS);
  });
  it('picks the latest version on or before the date', () => {
    expect(targetsFor('2026-11-09', [v2, v1]).calories).toBe(DEFAULT_TARGETS.calories);
    expect(targetsFor('2026-11-10', [v2, v1]).calories).toBe(2000);
    expect(targetsFor('2026-11-19', [v2, v1]).calories).toBe(2000);
    expect(targetsFor('2026-11-20', [v2, v1]).calories).toBe(1800);
    expect(targetsFor('2027-01-01', [v2, v1]).calories).toBe(1800);
  });
  it('returns targets without the effectiveFrom field', () => {
    expect(targetsFor('2026-11-15', [v1])).not.toHaveProperty('effectiveFrom');
  });
  it('a same-day save replaces that day’s version', () => {
    const list = upsertVersion([v1], '2026-11-10', { ...T, calories: 1700 });
    expect(list).toHaveLength(1);
    expect(list[0].calories).toBe(1700);
  });
  it('rejects invalid targets', () => {
    expect(() => upsertVersion([], '2026-11-10', { ...T, proteinMin: 160 })).toThrow(/minimum/);
    expect(validateTargets({ ...T, calories: 0 })).toHaveLength(1);
    expect(validateTargets({ ...T, calorieTolerancePct: 60 })).toHaveLength(1);
    expect(validateTargets(T)).toEqual([]);
  });
});
