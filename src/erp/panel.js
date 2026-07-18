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
