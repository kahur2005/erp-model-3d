# ERP Overlay Panel — Design Spec

**Date:** 2026-07-19
**Project:** ore-smelter-3d (three.js facility viewer, Vite vanilla-JS)
**Status:** Approved by user

## Purpose

Add an ERP-style overlay panel to the existing 3D smelter viewer that calculates, from user-editable plant parameters, the approximate monthly nickel output (tonnes), the approximate total carbon emissions (tonnes CO₂/month), and how far the plant's carbon intensity is above or below a government-issued threshold. All computation is client-side mock/illustrative — no backend, no real regulatory data.

## Decisions Made (with user)

1. **Data source:** editable inputs, live recalculation (not fixed numbers or presets).
2. **Threshold type:** intensity-based — tonnes CO₂ per tonne of nickel produced, editable, with a realistic default.
3. **Layout:** collapsible side panel docked on the right, overlaying the 3D scene, toggle collapses it to a tab.
4. **Input detail:** simple 6-input model (no per-fuel breakdown).

## Inputs (6, all numeric, all editable)

| Input | Unit | Default | Notes |
|---|---|---|---|
| Ore feed | t/month | 300000 | wet ore tonnage into the plant |
| Ore Ni grade | % | 1.8 | |
| Recovery rate | % | 90 | |
| Energy intensity | MWh per t Ni | 55 | RKEF-class smelters are energy-dominated |
| Emission factor | tCO₂ per MWh | 0.95 | captive coal power typical |
| Govt intensity threshold | tCO₂ per t Ni | 45 | mock "government issued" benchmark |

Defaults are labeled in the panel as illustrative mock data, not official figures. With these defaults the panel opens in the red EXCEEDS state (intensity ≈ 52.25 vs threshold 45), demonstrating the headline feature.

## Formulas (pure functions)

```
nickelTonnes = oreFeed × (grade / 100) × (recovery / 100)
co2Tonnes    = nickelTonnes × energyIntensity × emissionFactor
intensity    = energyIntensity × emissionFactor          // tCO₂ per t Ni
deltaIntensity = intensity − threshold                    // + means exceeds
deltaAbsolute  = deltaIntensity × nickelTonnes            // t CO₂/month over/under
```

Note: with this simple model, intensity is independent of tonnage; tonnage scales the absolute numbers.

## Outputs (KPIs)

- **Nickel output** — t/month, thousands separators, 0 decimal places.
- **Total CO₂** — t/month, thousands separators, 0 decimal places.
- **Carbon intensity** — tCO₂/t Ni, 1 decimal place, shown next to the threshold.
- **Verdict badge** — green `BELOW THRESHOLD` or red `EXCEEDS THRESHOLD`, showing both the per-tonne gap (1 decimal) and the absolute monthly tonnes over/under (0 decimals). Exact equality (deltaIntensity === 0) counts as BELOW.

## Architecture

New `src/erp/` directory; existing 3D modules untouched.

| Unit | Responsibility | Interface |
|---|---|---|
| `src/erp/calc.js` | Pure math, no DOM. | `computeErp({ oreFeed, grade, recovery, energyIntensity, emissionFactor, threshold })` → `{ nickelTonnes, co2Tonnes, intensity, deltaIntensity, deltaAbsolute, exceeds }` or `null` if any input is not a finite number > 0 (threshold may be ≥ 0; the five plant inputs must be > 0). |
| `src/erp/panel.js` | Builds panel DOM into a mount element, binds `input` events, formats numbers, applies badge state, collapse toggle. Imports `panel.css`. | `setupErpPanel(mountEl)` → void |
| `src/erp/panel.css` | All panel styling (dark ERP look consistent with existing #0d1117 background, `system-ui` font). | imported by panel.js |
| `index.html` | Adds `<div id="erp"></div>` mount inside `<body>`. | |
| `src/main.js` | One call: `setupErpPanel(document.querySelector('#erp'))` after scene init (panel works even if model fails to load). | |

## Behavior & Edge Cases

- Recalculate on every `input` event of any field.
- Any empty, non-numeric, negative, or (for the five plant inputs) zero value → all KPIs show `—`, badge goes neutral grey `ENTER VALID INPUTS`. No NaN ever rendered.
- Collapse toggle: panel slides/hides to a small `ERP` tab on the right edge; clicking reopens. No persistence of collapse state (YAGNI).
- Panel has `pointer-events: auto` over its own box only; orbit/zoom/pan of the 3D view work everywhere else, matching the existing HUD pattern.
- Mock-data disclaimer line pinned at the bottom of the panel: "Illustrative mock data — not official figures."
- Panel must not overlap the existing attribution HUD (bottom bar): keep panel bottom margin clear of it, or panel sits above it in z-order but stops short of the bottom strip.

## Testing

- `tests/erp-calc.test.js` (vitest, TDD): default inputs → expected values (nickelTonnes 4860, co2Tonnes 253,935, intensity 52.25, deltaIntensity 7.25, deltaAbsolute 35,235, exceeds true); below-threshold case; each invalid-input case → `null`; zero-threshold allowed; exact-equality case → exceeds false.
- Panel verified headlessly (Playwright screenshot: default red state, edited green state, invalid-input neutral state, collapsed state) — same pattern used for prior tasks.
- Existing 3 framing tests must keep passing.

## Also In Scope (housekeeping)

- Commit the real `public/models/plant.glb` (≈85 MB, under GitHub's 100 MB hard limit; no git-lfs) — completes deferred Task 2 of the viewer plan.
- Add `docs/MODEL_SOURCE.md` provenance file per the viewer plan's Task 2 Step 4.

## Out of Scope

- Real regulatory thresholds or emission factors; any backend/persistence; per-fuel emission breakdown; localization; mobile-specific layout beyond the panel being scrollable if the viewport is short.
