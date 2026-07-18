import { Mesh, BoxGeometry, MeshStandardMaterial } from 'three';
import { createApp } from './scene.js';

const app = createApp(document.querySelector('#app'));

const placeholder = new Mesh(
  new BoxGeometry(2, 2, 2),
  new MeshStandardMaterial({ color: 0x8899aa }),
);
app.scene.add(placeholder);
app.camera.lookAt(0, 0, 0);

app.start(() => {
  placeholder.rotation.y += 0.01;
});
