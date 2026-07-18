# Three.js Smelter Facility Viewer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A web page that loads the Sketchfab "Thermal power plant, Cooling tower" model (CC BY 4.0, by Metazeon) into a self-hosted three.js scene where the user can orbit, zoom in/out, and pan freely.

**Architecture:** A Vite vanilla-JS app. Pure math (camera framing) lives in its own tested module; three.js scene setup, model loading, and controls are thin modules composed in `main.js`. The model ships as a static GLB in `public/models/`, compressed once with gltf-transform because the source scan is ~980k triangles with photogrammetry textures.

**Tech Stack:** Vite (latest), three.js (latest, npm package `three`; addons imported from `three/addons/`), Vitest for unit tests, `@gltf-transform/cli` (one-off via npx) for model compression.

## Global Constraints

- All three.js addon imports use the `three/addons/` path (e.g. `three/addons/controls/OrbitControls.js`) — never `three/examples/jsm/`.
- The model is CC BY 4.0. The visible attribution overlay (Task 7) is a **license requirement**, not decoration. It must credit "Thermal power plant, Cooling tower" by Metazeon on Sketchfab with links, and must never be removed.
- Model file lives at `public/models/plant.glb` and is referenced at runtime as `/models/plant.glb` (Vite serves `public/` at root).
- Renderer settings everywhere: `antialias: true`, `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`.
- ES modules only, no bundler config beyond Vite defaults.
- Node 20+ assumed. All commands run from the repo root `ore-smelter-3d/`.

---

### Task 1: Project Scaffold

**Files:**
- Create: `package.json`, `index.html`, `src/main.js`, `.gitignore` (via scaffold)
- Create: `vitest.config.js`

**Interfaces:**
- Produces: a running Vite dev server, `npm test` wired to Vitest, git repo initialized. Later tasks add files under `src/` and `tests/`.

- [ ] **Step 1: Scaffold Vite vanilla project in the current (empty-ish) directory**

Run:
```bash
npm create vite@latest . -- --template vanilla
npm install
npm install three
npm install -D vitest
```

Note: `npm create vite` may warn the directory is not empty (it contains `docs/`). Choose "Ignore files and continue" if prompted; the `--` non-interactive flags avoid most prompts.

- [ ] **Step 2: Replace the scaffold demo files**

Delete the demo content Vite generates:

```bash
rm -f src/counter.js src/javascript.svg public/vite.svg src/style.css
```

Replace `index.html` (repo root) entirely with:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Nickel Smelter Facility — 3D Viewer</title>
    <style>
      html, body { margin: 0; height: 100%; overflow: hidden; background: #0d1117; }
      #app { position: fixed; inset: 0; }
      #app canvas { display: block; }
    </style>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
```

Replace `src/main.js` entirely with:

```js
console.log('viewer boot');
```

- [ ] **Step 3: Add vitest config and test script**

Create `vitest.config.js`:

```js
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
  },
});
```

In `package.json`, add to `"scripts"`:

```json
"test": "vitest run"
```

- [ ] **Step 4: Verify dev server and test runner**

Run: `npm run dev` — open the printed URL, expect a dark empty page, console shows `viewer boot`. Stop the server.
Run: `npm test`
Expected: Vitest exits 0 with "No test files found" (passWithNoTests is not set, so if it exits non-zero for zero tests, add `passWithNoTests: true` inside the `test` block of `vitest.config.js` and rerun — it must exit 0).

- [ ] **Step 5: Init git and commit**

```bash
git init
git add -A
git commit -m "chore: scaffold Vite + three.js + vitest project"
```

---

### Task 2: Acquire and Compress the Model  ⚠️ needs a human with a Sketchfab account

**Files:**
- Create: `public/models/plant.glb`
- Create: `docs/MODEL_SOURCE.md`

**Interfaces:**
- Produces: `public/models/plant.glb`, served at `/models/plant.glb` — consumed by Task 5.

- [ ] **Step 1: Download the model (manual — requires free Sketchfab login)**

1. Open https://sketchfab.com/3d-models/thermal-power-plant-cooling-tower-ff3cdef5f8e24605b56648918e1f9a8a
2. Log in, click **Download 3D Model**, choose the **glTF** (Autoconverted) format, download the zip.
3. Unzip into a temp folder. It contains `scene.gltf`, `scene.bin`, and `textures/`.

- [ ] **Step 2: Pack and compress to a single GLB**

From the temp folder containing `scene.gltf`:

```bash
npx @gltf-transform/cli optimize scene.gltf plant.glb --compress draco --texture-compress webp --texture-size 2048
```

Expected: prints a before/after size table; output `plant.glb` should land well under the raw download size (typically 60–90% smaller for photogrammetry scans).

If `--texture-compress webp` errors on this asset, fall back to:

```bash
npx @gltf-transform/cli optimize scene.gltf plant.glb --compress draco
```

- [ ] **Step 3: Move into the project**

```bash
mkdir -p public/models
mv plant.glb public/models/plant.glb
```

- [ ] **Step 4: Record provenance**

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

- [ ] **Step 5: Commit**

```bash
git add public/models/plant.glb docs/MODEL_SOURCE.md
git commit -m "feat: add draco-compressed facility model (CC BY 4.0, Metazeon)"
```

Note: if `plant.glb` exceeds ~95 MB, git will refuse on push to GitHub later — in that case install git-lfs (`git lfs install && git lfs track "*.glb"`) before this commit.

---

### Task 3: Camera Framing Math (TDD)

**Files:**
- Create: `src/framing.js`
- Test: `tests/framing.test.js`

**Interfaces:**
- Consumes: `three` (`Box3`, `Vector3`) only — pure math, no DOM/WebGL.
- Produces: `computeFraming(box, fovDeg, aspect)` → `{ center: Vector3, radius: number, distance: number, near: number, far: number }`. Consumed by Task 5 (`main.js`) to place the camera and by Task 6 to set control distance limits.

- [ ] **Step 1: Write the failing test**

Create `tests/framing.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { Box3, Vector3 } from 'three';
import { computeFraming } from '../src/framing.js';

describe('computeFraming', () => {
  it('frames a unit cube at the origin', () => {
    const box = new Box3(new Vector3(-0.5, -0.5, -0.5), new Vector3(0.5, 0.5, 0.5));
    const f = computeFraming(box, 50, 16 / 9);

    expect(f.center.x).toBeCloseTo(0, 6);
    expect(f.center.y).toBeCloseTo(0, 6);
    expect(f.center.z).toBeCloseTo(0, 6);
    // bounding-sphere radius of a unit cube = sqrt(3)/2
    expect(f.radius).toBeCloseTo(Math.sqrt(3) / 2, 6);
    // aspect > 1 so vertical fov (50°) is the limiting one:
    // distance = radius / sin(25°) ≈ 2.0493
    expect(f.distance).toBeCloseTo(2.0493, 3);
    expect(f.near).toBeGreaterThan(0);
    expect(f.far).toBeGreaterThan(f.distance + f.radius);
  });

  it('tracks an off-center box and scales linearly with size', () => {
    const small = new Box3(new Vector3(9.5, 19.5, -30.5), new Vector3(10.5, 20.5, -29.5));
    const big = new Box3(new Vector3(9, 19, -31), new Vector3(11, 21, -29));
    const fs = computeFraming(small, 50, 16 / 9);
    const fb = computeFraming(big, 50, 16 / 9);

    expect(fs.center.x).toBeCloseTo(10, 6);
    expect(fs.center.y).toBeCloseTo(20, 6);
    expect(fs.center.z).toBeCloseTo(-30, 6);
    expect(fb.distance / fs.distance).toBeCloseTo(2, 6);
  });

  it('uses horizontal fov as the limit for tall viewports', () => {
    const box = new Box3(new Vector3(-0.5, -0.5, -0.5), new Vector3(0.5, 0.5, 0.5));
    const wide = computeFraming(box, 50, 16 / 9);
    const tall = computeFraming(box, 50, 9 / 16);
    // narrower viewport must push the camera farther back
    expect(tall.distance).toBeGreaterThan(wide.distance);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — cannot resolve `../src/framing.js`.

- [ ] **Step 3: Implement**

Create `src/framing.js`:

```js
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS — 3 tests.

- [ ] **Step 5: Commit**

```bash
git add src/framing.js tests/framing.test.js
git commit -m "feat: camera framing math with tests"
```

---

### Task 4: Scene Bootstrap (renderer, camera, lights, resize)

**Files:**
- Create: `src/scene.js`
- Modify: `src/main.js`

**Interfaces:**
- Produces: `createApp(container)` → `{ scene, camera, renderer, start(onTick) }`. `start` begins the render loop; `onTick(dt)` is called each frame before render (Task 6 hooks controls damping here). Consumed by Tasks 5–6 in `main.js`.

- [ ] **Step 1: Implement scene module**

Create `src/scene.js`:

```js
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
```

- [ ] **Step 2: Wire into main with a placeholder mesh**

Replace `src/main.js` entirely with:

```js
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
```

- [ ] **Step 3: Verify in browser**

Run: `npm run dev` — expect a lit grey cube spinning on a dark background; resizing the window keeps it undistorted and full-screen. Stop the server.

- [ ] **Step 4: Commit**

```bash
git add src/scene.js src/main.js
git commit -m "feat: scene bootstrap with lights, resize, render loop"
```

---

### Task 5: Model Loading with Progress Overlay

**Files:**
- Create: `src/loadModel.js`
- Modify: `src/main.js`
- Modify: `index.html`

**Interfaces:**
- Consumes: `createApp` (Task 4), `computeFraming` (Task 3), `public/models/plant.glb` (Task 2).
- Produces: `loadModel(url, onProgress)` → `Promise<Object3D>` where `onProgress(fraction)` gets 0..1. Consumed by `main.js`; the loaded object is also what Task 6's controls orbit around.

- [ ] **Step 1: Implement loader module**

Create `src/loadModel.js`:

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

export function loadModel(url, onProgress) {
  const draco = new DRACOLoader();
  draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');

  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);

  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => resolve(gltf.scene),
      (e) => {
        if (onProgress && e.total > 0) onProgress(e.loaded / e.total);
      },
      reject,
    );
  });
}
```

(Draco decoder comes from Google's CDN — the standard path for three.js draco assets. If fully-offline serving is needed later, copy `node_modules/three/examples/jsm/libs/draco/` into `public/draco/` and set the decoder path to `/draco/`.)

- [ ] **Step 2: Add loading overlay markup**

In `index.html`, inside `<body>` just after `<div id="app"></div>`, add:

```html
<div id="loading">
  <p>Loading facility model… <span id="loading-pct">0%</span></p>
</div>
```

And inside the `<style>` block, add:

```css
#loading {
  position: fixed; inset: 0; display: flex;
  align-items: center; justify-content: center;
  color: #c9d1d9; font: 16px/1.4 system-ui, sans-serif;
  background: #0d1117; transition: opacity .4s; z-index: 10;
}
#loading.done { opacity: 0; pointer-events: none; }
```

- [ ] **Step 3: Load the real model in main**

Replace `src/main.js` entirely with:

```js
import { Box3 } from 'three';
import { createApp } from './scene.js';
import { loadModel } from './loadModel.js';
import { computeFraming } from './framing.js';

const app = createApp(document.querySelector('#app'));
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

  loadingEl.classList.add('done');
  app.start(() => {});
  return framing;
}

init().catch((err) => {
  pctEl.textContent = '';
  loadingEl.querySelector('p').textContent = `Failed to load model: ${err.message ?? err}`;
});
```

- [ ] **Step 4: Verify in browser**

Run: `npm run dev` — expect the loading percentage to count up, then the full facility visible and well-framed (not clipped, not a speck). No controls yet — that's next.
Also run: `npm test` — expected: still 3 passing (guard against accidental breakage).

- [ ] **Step 5: Commit**

```bash
git add src/loadModel.js src/main.js index.html
git commit -m "feat: load facility GLB with progress overlay and auto-framing"
```

---

### Task 6: Free Navigation — Orbit, Zoom, Pan

**Files:**
- Create: `src/controls.js`
- Modify: `src/main.js`

**Interfaces:**
- Consumes: `{ camera, renderer }` from Task 4's `createApp`, and Task 3's framing result `{ center, radius, distance }`.
- Produces: `setupControls(camera, domElement, framing)` → `OrbitControls` instance (caller must call `.update()` each tick for damping).

- [ ] **Step 1: Implement controls module**

Create `src/controls.js`:

```js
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
```

- [ ] **Step 2: Wire into main**

In `src/main.js`, add the import at the top:

```js
import { setupControls } from './controls.js';
```

Then inside `init()`, replace these two lines:

```js
  loadingEl.classList.add('done');
  app.start(() => {});
```

with:

```js
  const controls = setupControls(app.camera, app.renderer.domElement, framing);
  loadingEl.classList.add('done');
  app.start(() => controls.update());
```

- [ ] **Step 3: Verify in browser**

Run: `npm run dev` — verify all of:
- Left-drag orbits around the facility.
- Wheel zooms in/out smoothly, toward the cursor.
- Right-drag (or Ctrl+left-drag) pans the view freely.
- Motion has slight inertia (damping) and stops cleanly.

- [ ] **Step 4: Commit**

```bash
git add src/controls.js src/main.js
git commit -m "feat: orbit/zoom/pan navigation with damping"
```

---

### Task 7: Attribution Overlay (license requirement) + Help Hint

**Files:**
- Modify: `index.html`

**Interfaces:**
- Consumes: nothing from other tasks; static markup only.
- Produces: permanent CC BY 4.0 credit visible in the app.

- [ ] **Step 1: Add overlay markup**

In `index.html`, inside `<body>` after the `#loading` div, add:

```html
<div id="hud">
  <div id="controls-hint">drag&nbsp;·&nbsp;orbit&ensp;|&ensp;wheel&nbsp;·&nbsp;zoom&ensp;|&ensp;right-drag&nbsp;·&nbsp;pan</div>
  <div id="attribution">
    "<a href="https://sketchfab.com/3d-models/thermal-power-plant-cooling-tower-ff3cdef5f8e24605b56648918e1f9a8a"
        target="_blank" rel="noopener nofollow">Thermal power plant, Cooling tower</a>"
    by <a href="https://sketchfab.com/Metazeon" target="_blank" rel="noopener nofollow">Metazeon</a>
    — <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>
  </div>
</div>
```

And inside the `<style>` block, add:

```css
#hud {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 5;
  display: flex; justify-content: space-between; align-items: flex-end;
  padding: 10px 14px; pointer-events: none;
  font: 12px/1.5 system-ui, sans-serif; color: #8b949e;
}
#hud a { color: #58a6ff; pointer-events: auto; text-decoration: none; }
#hud a:hover { text-decoration: underline; }
#controls-hint { opacity: .7; }
```

- [ ] **Step 2: Verify in browser**

Run: `npm run dev` — expect the controls hint bottom-left and the clickable attribution bottom-right, neither blocking drag/zoom on the canvas.

- [ ] **Step 3: Commit**

```bash
git add index.html
git commit -m "feat: CC BY attribution overlay and controls hint"
```

---

### Task 8: Production Build Verification

**Files:**
- None new (verification only).

**Interfaces:**
- Consumes: everything above.
- Produces: a `dist/` folder proven to work — deployable to any static host (Vercel, GitHub Pages, nginx).

- [ ] **Step 1: Run the full test suite**

Run: `npm test`
Expected: PASS — 3 tests, exit 0.

- [ ] **Step 2: Build and preview**

```bash
npm run build
npm run preview
```

Expected: build succeeds (a chunk-size warning for three.js is normal); open the preview URL and repeat the Task 6 Step 3 checklist (orbit, zoom, pan) plus confirm the attribution links open.

- [ ] **Step 3: Commit any stragglers and tag done**

```bash
git add -A
git commit -m "chore: verified production build" --allow-empty
```

---

## Notes for the Executor

- **Task 2 is the only blocking manual step** — Sketchfab downloads require being logged in, so the user must fetch the zip themselves. Every other task is automatable, and Tasks 3–4 can proceed before Task 2 is done (Task 5 is the first one that needs the file).
- If the compressed GLB is still huge (photogrammetry textures), drop `--texture-size` to `1024` in Task 2 Step 2 and re-run — visual loss on a facility overview is minimal.
- The user's ERP-calculator idea (nickel throughput, CO₂ emissions vs. government threshold) was the fallback if this model were unusable. It isn't needed for this plan, but it would make a natural **phase 2** on top of this viewer (side panel UI); plan it separately if wanted.
