import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function setupControls(camera, domElement, framing) {
  const controls = new OrbitControls(camera, domElement);
  controls.target.copy(framing.center);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.screenSpacePanning = true;           // drag with right mouse / two fingers to move freely
  controls.minDistance = framing.radius * 0.05; // zoom in close
  controls.maxDistance = framing.distance * 4;  // but not into the void
  controls.zoomToCursor = true;                 // wheel zooms toward what you point at
  controls.update();
  return controls;
}
