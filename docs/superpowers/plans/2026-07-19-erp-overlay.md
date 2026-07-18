# ERP Overlay Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A collapsible ERP-style side panel on the existing 3D smelter viewer that live-calculates monthly nickel output, total CO₂, and an over/under verdict against a government intensity threshold from 6 editable inputs.

**Architecture:** New `src/erp/` directory: pure tested math in `calc.js`, DOM/formatting in `panel.js` (imports `panel.css`), mounted via a `#erp` div and one call in `main.js`. Existing 3D modules untouched. Spec: `docs/superpowers/specs/2026-07-19-erp-overlay-design.md`.

**Tech Stack:** Existing Vite vanilla-JS app, three.js viewer already present, Vitest for unit tests.

## Global Constraints

- ES modules only; no new dependencies.
- All panel styling lives in `src/erp/panel.css`, imported by `panel.js` (Vite handles CSS imports).
- Existing z-order must hold: `#loading` overlay z-index 10 stays topmost; `#hud` attribution bar z-index 5 must remain visible and clickable — the panel occupies `z-index: 6` and stops 56px short of the viewport bottom so it never covers the HUD strip.
- The `#erp` mount container is `pointer-events: none`; only `.erp-panel` and `.erp-toggle` are `pointer-events: auto`, so 3D navigation works everywhere outside the panel box.
- No NaN is ever rendered: invalid inputs → KPIs show `—` and the badge shows neutral `ENTER VALID INPUTS`.
- Floating-point guard: `exceeds` is `deltaIntensity > 1e-9` so exact equality (and float noise like 55 × 0.95 = 52.250000000000003) counts as BELOW.
- Defaults verbatim from the spec: oreFeed 300000, grade 1.8, recovery 90, energyIntensity 55, emissionFactor 0.95, threshold 45.
- Disclaimer line verbatim: `Illustrative mock data — not official figures.`
- All existing tests (3 framing tests) must keep passing in every task.

---

### Task 1: ERP Calculation Module (TDD)

**Files:**
- Create: `src/erp/calc.js`
- Test: `tests/erp-calc.test.js`

**Interfaces:**
- Consumes: nothing (pure math).
- Produces: `computeErp({ oreFeed, grade, recovery, energyIntensity, emissionFactor, threshold })` → `{ nickelTonnes, co2Tonnes, intensity, deltaIntensity, deltaAbsolute, exceeds }` or `null` when any of the five plant inputs is not a finite number > 0, or threshold is not a finite number ≥ 0. Consumed by Task 2's `panel.js`.

- [ ] **Step 1: Write the failing test**

Create `tests/erp-calc.test.js`:

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — cannot resolve `../src/erp/calc.js`. The 3 framing tests still pass.

- [ ] **Step 3: Write minimal implementation**

Create `src/erp/calc.js`:

```js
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS — 16 tests total (3 framing + 13 erp), pristine output.

- [ ] **Step 5: Commit**

```bash
git add src/erp/calc.js tests/erp-calc.test.js
git commit -m "feat: ERP calculation module with tests"
```

---

### Task 2: Panel UI (markup, styling, live binding, collapse)

**Files:**
- Create: `src/erp/panel.js`
- Create: `src/erp/panel.css`
- Modify: `index.html` (add mount div)
- Modify: `src/main.js` (one import + one call)

**Interfaces:**
- Consumes: `computeErp(inputs)` → result object or `null` (Task 1, exact shape above).
- Produces: `setupErpPanel(mountEl)` → void. Builds the panel inside `mountEl`, renders defaults immediately, recalculates on every `input` event.

- [ ] **Step 1: Create the panel module**

Create `src/erp/panel.js`:

```js
import './panel.css';
import { computeErp } from './calc.js';

const FIELDS = [
  { key: 'oreFeed', label: 'Ore feed', unit: 't/mo', value: 300000, step: 1000 },
  { key: 'grade', label: 'Ore Ni grade', unit: '%', value: 1.8, step: 0.1 },
  { key: 'recovery', label: 'Recovery rate', unit: '%', value: 90, step: 1 },
  { key: 'energyIntensity', label: 'Energy intensity', unit: 'MWh/t Ni', value: 55, step: 1 },
  { key: 'emissionFactor', label: 'Emission factor', unit: 'tCO₂/MWh', value: 0.95, step: 0.05 },
  { key: 'threshold', label: 'Govt threshold', unit: 'tCO₂/t Ni', value: 45, step: 1 },
];

const fmtInt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function fieldRow({ key, label, unit, value, step }) {
  return `
    <label class="erp-field">
      <span class="erp-field-label">${label}</span>
      <span class="erp-field-control">
        <input type="number" name="${key}" value="${value}" step="${step}" min="0" />
        <span class="erp-field-unit">${unit}</span>
      </span>
    </label>`;
}

export function setupErpPanel(mountEl) {
  mountEl.innerHTML = `
    <button type="button" class="erp-toggle" aria-expanded="true">ERP</button>
    <section class="erp-panel" aria-label="Smelter ERP estimates">
      <h2>Smelter ERP — Monthly Estimates</h2>
      <form class="erp-form">${FIELDS.map(fieldRow).join('')}</form>
      <div class="erp-kpis">
        <div class="erp-kpi">
          <span class="erp-kpi-label">Nickel output</span>
          <span class="erp-kpi-value" data-kpi="nickel">—</span>
          <span class="erp-kpi-unit">t/month</span>
        </div>
        <div class="erp-kpi">
          <span class="erp-kpi-label">Total CO₂</span>
          <span class="erp-kpi-value" data-kpi="co2">—</span>
          <span class="erp-kpi-unit">t/month</span>
        </div>
        <div class="erp-kpi">
          <span class="erp-kpi-label">Carbon intensity</span>
          <span class="erp-kpi-value" data-kpi="intensity">—</span>
          <span class="erp-kpi-unit">tCO₂/t Ni</span>
        </div>
      </div>
      <div class="erp-badge" data-state="neutral" role="status">ENTER VALID INPUTS</div>
      <p class="erp-disclaimer">Illustrative mock data — not official figures.</p>
    </section>`;

  const toggle = mountEl.querySelector('.erp-toggle');
  const form = mountEl.querySelector('.erp-form');
  const badge = mountEl.querySelector('.erp-badge');
  const kpi = {
    nickel: mountEl.querySelector('[data-kpi="nickel"]'),
    co2: mountEl.querySelector('[data-kpi="co2"]'),
    intensity: mountEl.querySelector('[data-kpi="intensity"]'),
  };

  function readInputs() {
    const values = {};
    for (const { key } of FIELDS) {
      values[key] = form.elements[key].valueAsNumber;
    }
    return values;
  }

  function render() {
    const result = computeErp(readInputs());
    if (!result) {
      kpi.nickel.textContent = '—';
      kpi.co2.textContent = '—';
      kpi.intensity.textContent = '—';
      badge.dataset.state = 'neutral';
      badge.textContent = 'ENTER VALID INPUTS';
      return;
    }
    kpi.nickel.textContent = fmtInt.format(result.nickelTonnes);
    kpi.co2.textContent = fmtInt.format(result.co2Tonnes);
    kpi.intensity.textContent = fmt1.format(result.intensity);
    const gap = fmt1.format(Math.abs(result.deltaIntensity));
    const abs = fmtInt.format(Math.abs(result.deltaAbsolute));
    if (result.exceeds) {
      badge.dataset.state = 'exceeds';
      badge.textContent = `EXCEEDS THRESHOLD by ${gap} tCO₂/t Ni (${abs} t CO₂/month over)`;
    } else {
      badge.dataset.state = 'below';
      badge.textContent = `BELOW THRESHOLD by ${gap} tCO₂/t Ni (${abs} t CO₂/month under)`;
    }
  }

  form.addEventListener('input', render);
  form.addEventListener('submit', (e) => e.preventDefault());
  toggle.addEventListener('click', () => {
    const collapsed = mountEl.classList.toggle('erp-collapsed');
    toggle.setAttribute('aria-expanded', String(!collapsed));
  });

  render();
}
```

- [ ] **Step 2: Create the stylesheet**

Create `src/erp/panel.css`:

```css
#erp {
  position: fixed;
  top: 12px;
  right: 12px;
  bottom: 56px;
  z-index: 6;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  pointer-events: none;
  font: 13px/1.5 system-ui, sans-serif;
}

.erp-toggle {
  pointer-events: auto;
  writing-mode: vertical-rl;
  padding: 10px 6px;
  border: 1px solid #30363d;
  border-radius: 6px;
  background: rgba(22, 27, 34, 0.92);
  color: #c9d1d9;
  font: inherit;
  letter-spacing: 2px;
  cursor: pointer;
}
.erp-toggle:hover { background: #21262d; }

.erp-panel {
  pointer-events: auto;
  width: 300px;
  max-height: 100%;
  overflow-y: auto;
  background: rgba(22, 27, 34, 0.92);
  border: 1px solid #30363d;
  border-radius: 8px;
  padding: 14px;
  color: #c9d1d9;
}
#erp.erp-collapsed .erp-panel { display: none; }

.erp-panel h2 {
  margin: 0 0 10px;
  font-size: 14px;
  font-weight: 600;
  color: #e6edf3;
}

.erp-field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
.erp-field-label { color: #8b949e; }
.erp-field-control { display: flex; align-items: center; gap: 5px; }
.erp-field input {
  width: 84px;
  padding: 3px 6px;
  border: 1px solid #30363d;
  border-radius: 4px;
  background: #0d1117;
  color: #e6edf3;
  font: inherit;
  text-align: right;
}
.erp-field-unit { color: #8b949e; font-size: 11px; min-width: 58px; }

.erp-kpis {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 6px;
  margin: 12px 0 10px;
}
.erp-kpi {
  display: flex;
  flex-direction: column;
  background: #0d1117;
  border: 1px solid #30363d;
  border-radius: 6px;
  padding: 7px 8px;
}
.erp-kpi-label { color: #8b949e; font-size: 11px; }
.erp-kpi-value { color: #e6edf3; font-size: 15px; font-weight: 600; }
.erp-kpi-unit { color: #8b949e; font-size: 10px; }

.erp-badge {
  border: 1px solid;
  border-radius: 6px;
  padding: 8px 10px;
  font-weight: 600;
  text-align: center;
}
.erp-badge[data-state="neutral"] { background: #21262d; color: #8b949e; border-color: #30363d; }
.erp-badge[data-state="exceeds"] { background: #3d1418; color: #ff7b72; border-color: #6e2228; }
.erp-badge[data-state="below"] { background: #12261e; color: #3fb950; border-color: #1f4a2e; }

.erp-disclaimer {
  margin: 10px 0 0;
  color: #8b949e;
  font-size: 11px;
  font-style: italic;
}
```

- [ ] **Step 3: Add the mount div**

In `index.html`, inside `<body>` after the closing `</div>` of `#hud`, add:

```html
<div id="erp"></div>
```

- [ ] **Step 4: Wire into main.js**

In `src/main.js`, add to the imports at the top:

```js
import { setupErpPanel } from './erp/panel.js';
```

Then immediately after the line `const app = createApp(document.querySelector('#app'));`, add:

```js
setupErpPanel(document.querySelector('#erp'));
```

(Before `init()` runs, so the panel works even if the model fails to load.)

- [ ] **Step 5: Verify in browser**

Run `npm run dev` and verify all of:
- Panel opens on the right showing defaults with KPIs: Nickel output `4,860`, Total CO₂ `253,935`, intensity `52.3`, and a red `EXCEEDS THRESHOLD by 7.3 tCO₂/t Ni (35,235 t CO₂/month over)` badge.
- Setting Energy intensity to `40` turns the badge green `BELOW THRESHOLD by 7.0 tCO₂/t Ni (34,020 t CO₂/month under)`.
- Clearing any field shows `—` KPIs and the grey `ENTER VALID INPUTS` badge.
- The ERP toggle collapses the panel to the tab and reopens it.
- Orbit/zoom/pan still work outside the panel; the attribution HUD is still visible and not covered.

Run: `npm test` — 16 tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/erp/panel.js src/erp/panel.css index.html src/main.js
git commit -m "feat: ERP overlay panel with live calculation and collapse"
```

---

### Task 3: Commit the Real Model + Provenance + Build Verification

**Files:**
- Commit: `public/models/plant.glb` (already present in working tree, ~85 MB, currently untracked)
- Create: `docs/MODEL_SOURCE.md`

**Interfaces:**
- Consumes: nothing from other tasks.
- Produces: fully self-contained repo (viewer + real model + ERP panel), verified production build.

- [ ] **Step 1: Record provenance**

Create `docs/MODEL_SOURCE.md`:

```markdown
# Model Source

- **Model:** Thermal power plant, Cooling tower
- **Author:** Metazeon — https://sketchfab.com/Metazeon
- **Source:** https://sketchfab.com/3d-models/thermal-power-plant-cooling-tower-ff3cdef5f8e24605b56648918e1f9a8a
- **License:** CC Attribution 4.0 (CC BY 4.0) — attribution overlay in the app is required, do not remove.
- **Processing:** downloaded as autoconverted glTF, packed to GLB with
  `@gltf-transform/cli optimize --compress draco --texture-compress webp --texture-size 2048`.
```

- [ ] **Step 2: Commit the model**

```bash
git add public/models/plant.glb docs/MODEL_SOURCE.md
git commit -m "feat: add facility model (CC BY 4.0, Metazeon) with provenance"
```

Note: the file is ~85 MB — under GitHub's 100 MB hard limit, so no git-lfs required; GitHub will print a size warning on push, which is acceptable.

- [ ] **Step 3: Full verification**

```bash
npm test
npm run build
npm run preview
```

Expected: 16 tests pass; build succeeds (three.js chunk-size warning acceptable); preview at the printed URL renders the real facility model with the ERP panel over it and both verify checks from Task 2 Step 5 still hold on the production build (panel defaults + red badge; attribution visible).

- [ ] **Step 4: Commit any stragglers**

```bash
git status
git commit -m "chore: verified ERP overlay production build" --allow-empty
```
