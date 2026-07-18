import {
  Scene, PerspectiveCamera, WebGLRenderer, Clock,
  AmbientLight, DirectionalLight, HemisphereLight, Color,
} from 'three';

export function createApp(container) {
  const scene = new Scene();
  scene.background = new Color(0x0d1117);

  const camera = new PerspectiveCamera(
    50, container.clientWidth / container.clientHeight, 0.1, 2000,
  );
  camera.position.set(10, 10, 10);

  const renderer = new WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);

  scene.add(new HemisphereLight(0xbfd4ff, 0x4a3f35, 1.2));
  scene.add(new AmbientLight(0xffffff, 0.3));
  const sun = new DirectionalLight(0xffffff, 2.0);
  sun.position.set(1, 2, 1);
  scene.add(sun);

  window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  });

  const clock = new Clock();
  function start(onTick) {
    renderer.setAnimationLoop(() => {
      if (onTick) onTick(clock.getDelta());
      renderer.render(scene, camera);
    });
  }

  return { scene, camera, renderer, start };
}
