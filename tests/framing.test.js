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
