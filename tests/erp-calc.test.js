import { describe, it, expect } from 'vitest';
import { computeErp } from '../src/erp/calc.js';

const defaults = {
  oreFeed: 300000,
  grade: 1.8,
  recovery: 90,
  energyIntensity: 55,
  emissionFactor: 0.95,
  threshold: 45,
};

describe('computeErp', () => {
  it('computes the default illustrative scenario (exceeds threshold)', () => {
    const r = computeErp(defaults);
    expect(r.nickelTonnes).toBeCloseTo(4860, 6);
    expect(r.co2Tonnes).toBeCloseTo(253935, 6);
    expect(r.intensity).toBeCloseTo(52.25, 6);
    expect(r.deltaIntensity).toBeCloseTo(7.25, 6);
    expect(r.deltaAbsolute).toBeCloseTo(35235, 6);
    expect(r.exceeds).toBe(true);
  });

  it('reports below threshold when intensity is under it', () => {
    const r = computeErp({ ...defaults, energyIntensity: 40 });
    expect(r.intensity).toBeCloseTo(38, 6);
    expect(r.deltaIntensity).toBeCloseTo(-7, 6);
    expect(r.deltaAbsolute).toBeCloseTo(-34020, 6);
    expect(r.exceeds).toBe(false);
  });

  it('treats exact equality (within float noise) as not exceeding', () => {
    const r = computeErp({ ...defaults, threshold: 52.25 });
    expect(r.deltaIntensity).toBeCloseTo(0, 6);
    expect(r.exceeds).toBe(false);
  });

  it('allows a zero threshold', () => {
    const r = computeErp({ ...defaults, threshold: 0 });
    expect(r).not.toBeNull();
    expect(r.exceeds).toBe(true);
    expect(r.deltaIntensity).toBeCloseTo(52.25, 6);
  });

  it.each([
    ['oreFeed', 0],
    ['oreFeed', -100],
    ['oreFeed', NaN],
    ['grade', 0],
    ['recovery', 0],
    ['energyIntensity', 0],
    ['emissionFactor', 0],
    ['threshold', -1],
    ['threshold', NaN],
  ])('returns null for invalid %s = %s', (key, value) => {
    expect(computeErp({ ...defaults, [key]: value })).toBeNull();
  });
});
