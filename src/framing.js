import { Vector3 } from 'three';

/**
 * Given a Box3, camera vertical fov (degrees) and viewport aspect,
 * compute where to put an orbiting camera so the whole box is in view.
 */
export function computeFraming(box, fovDeg, aspect) {
  const center = box.getCenter(new Vector3());
  const size = box.getSize(new Vector3());
  const radius = size.length() / 2;

  const fovV = (fovDeg * Math.PI) / 180;
  const fovH = 2 * Math.atan(Math.tan(fovV / 2) * aspect);
  const fov = Math.min(fovV, fovH);

  const distance = radius / Math.sin(fov / 2);

  return {
    center,
    radius,
    distance,
    near: Math.max(distance / 100, 0.01),
    far: distance * 100,
  };
}
