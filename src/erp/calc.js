/**
 * Mock ERP math for the smelter panel. All values are illustrative.
 * Returns null when inputs are invalid: the five plant inputs must be
 * finite and > 0; threshold must be finite and >= 0.
 */
export function computeErp({ oreFeed, grade, recovery, energyIntensity, emissionFactor, threshold }) {
  const plantInputs = [oreFeed, grade, recovery, energyIntensity, emissionFactor];
  if (!plantInputs.every((v) => Number.isFinite(v) && v > 0)) return null;
  if (!Number.isFinite(threshold) || threshold < 0) return null;

  const nickelTonnes = oreFeed * (grade / 100) * (recovery / 100);
  const co2Tonnes = nickelTonnes * energyIntensity * emissionFactor;
  const intensity = energyIntensity * emissionFactor;
  const deltaIntensity = intensity - threshold;

  return {
    nickelTonnes,
    co2Tonnes,
    intensity,
    deltaIntensity,
    deltaAbsolute: deltaIntensity * nickelTonnes,
    exceeds: deltaIntensity > 1e-9,
  };
}
