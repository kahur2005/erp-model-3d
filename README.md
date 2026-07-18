# Nickel Smelter Facility — 3D Viewer

A self-hosted [three.js](https://threejs.org/) viewer for the Sketchfab model
["Thermal power plant, Cooling tower"](https://sketchfab.com/3d-models/thermal-power-plant-cooling-tower-ff3cdef5f8e24605b56648918e1f9a8a)
by [Metazeon](https://sketchfab.com/Metazeon) (CC BY 4.0). Orbit, zoom toward the
cursor, and pan freely around the facility.

## Setup

```bash
npm install
npm run dev      # development server
npm test         # unit tests (camera framing math)
npm run build    # production build to dist/ (deployable to any static host)
```

## Adding the real model

The repo currently ships without the facility model (Sketchfab downloads require a
logged-in account). A placeholder may sit at `public/models/plant.glb` untracked.

1. Log in to Sketchfab and download the model (glTF format) from the link above.
2. Unzip, then from the folder containing `scene.gltf`:
   `npx @gltf-transform/cli optimize scene.gltf plant.glb --compress draco --texture-compress webp --texture-size 2048`
3. Overwrite `public/models/plant.glb` with the result and commit it
   (if it exceeds ~95 MB, set up git-lfs first: `git lfs install && git lfs track "*.glb"`).

## License

Code: no license specified yet. Model: CC BY 4.0 — the in-app attribution overlay
is a license requirement and must not be removed.
