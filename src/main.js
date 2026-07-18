import { Box3 } from 'three';
import { createApp } from './scene.js';
import { loadModel } from './loadModel.js';
import { computeFraming } from './framing.js';
import { setupControls } from './controls.js';
import { setupErpPanel } from './erp/panel.js';

const app = createApp(document.querySelector('#app'));
setupErpPanel(document.querySelector('#erp'));
const loadingEl = document.querySelector('#loading');
const pctEl = document.querySelector('#loading-pct');

async function init() {
  const model = await loadModel('/models/plant.glb', (f) => {
    pctEl.textContent = `${Math.round(f * 100)}%`;
  });
  app.scene.add(model);

  const framing = computeFraming(new Box3().setFromObject(model), app.camera.fov, app.camera.aspect);
  app.camera.near = framing.near;
  app.camera.far = framing.far;
  app.camera.updateProjectionMatrix();
  app.camera.position.copy(framing.center)
    .add({ x: framing.distance * 0.6, y: framing.distance * 0.45, z: framing.distance * 0.6 });
  app.camera.lookAt(framing.center);

  const controls = setupControls(app.camera, app.renderer.domElement, framing);
  loadingEl.classList.add('done');
  app.start(() => controls.update());
  return framing;
}

init().catch((err) => {
  pctEl.textContent = '';
  loadingEl.querySelector('p').textContent = `Failed to load model: ${err.message ?? err}`;
});
