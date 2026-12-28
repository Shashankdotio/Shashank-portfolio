import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { LAMPS } from "./gardenData";
import { cameraDistance } from "./layouts";

/** Advances the shared clock and gives every lantern its own unsteady flame. */
export function tickLook({ uniforms }, delta) {
  uniforms.uTime.value += delta;
  const t = uniforms.uTime.value;
  uniforms.uFlame.value = 1 + Math.sin(t * 2.1) * 0.025 + Math.sin(t * 5.3 + 2) * 0.014 + Math.sin(t * 0.7) * 0.03;
  LAMPS.forEach(([x, y, z, intensity], i) => {
    const flicker =
      1 + Math.sin(t * 2.1 + i * 7) * 0.035 + Math.sin(t * 5.3 + i * 3) * 0.022 + Math.sin(t * 0.7 + i) * 0.04;
    uniforms.uLamps.value[i].set(x, y, z, intensity * flicker);
  });
}

/** Places the moon, and points its light the same way. */
export function hangMoon({ uniforms }, { disc, radius, ray }) {
  uniforms.uMoonDir.value.set(...disc, -1).normalize();
  uniforms.uMoonRay.value.set(...ray);
  uniforms.uMoonRadius.value = radius;
}

/** Frame-rate independent easing. Snaps when motion is reduced. */
export const ease = (from, to, rate, delta, snap) =>
  snap ? to : MathUtils.damp(from, to, rate, delta);

/** A lightly damped spring for lids and doors. Mutates { x, v }. */
export function spring(s, target, delta, snap, stiffness = 90, damping = 11) {
  if (snap) {
    s.x = target;
    s.v = 0;
    return s.x;
  }
  const dt = Math.min(delta, 0.05) / 2;
  for (let i = 0; i < 2; i++) {
    s.v += ((target - s.x) * stiffness - s.v * damping) * dt;
    s.x += s.v * dt;
  }
  return s.x;
}

/** Resting camera for a layout, pulled back on narrow screens. */
export function restingView(layout, aspect) {
  const look = new Vector3(...layout.camera.look);
  const position = new Vector3(...layout.camera.position)
    .sub(look)
    .multiplyScalar(cameraDistance(layout, aspect))
    .add(look);
  return { position, look, fov: layout.camera.fov };
}

/**
 * How far (as a fraction of height) to lift the frame so the nearest chest
 * clears the hotbar, whatever the screen shape.
 */
export function hotbarClearance(layout, size) {
  const { position, look, fov } = restingView(layout, size.width / size.height);
  const camera = new PerspectiveCamera(fov, size.width / size.height, 0.1, 90);
  camera.position.copy(position);
  camera.lookAt(look);
  camera.updateMatrixWorld();
  let lowest = 0;
  for (const { position: [x, y, z], scale } of Object.values(layout.objects)) {
    const p = new Vector3(x, y, z + 0.55 * scale).project(camera);
    lowest = Math.max(lowest, (0.5 - p.y * 0.5) * size.height);
  }
  const hotbar = size.height <= 520 ? 62 : size.width <= 620 ? 76 : size.width >= 2200 ? 116 : 92;
  return Math.max(0, (lowest - (size.height - hotbar)) / size.height);
}

/**
 * Eases the camera toward its resting view, or leans in on the open object
 * and slides the frame so that object stays visible beside the panel.
 */
export function aimCamera(camera, rig, { layout, focus, size, clearance, pointer, delta, time, live, snap }) {
  const rest = restingView(layout, size.width / size.height);
  const position = rest.position;
  const look = rest.look;
  const shift = { x: 0, y: focus ? 0 : clearance };

  if (focus) {
    const target = new Vector3(...focus.position).add(new Vector3(0, 0.75, 0));
    position.lerp(target, 0.2);
    look.lerp(target, 0.85);
    if (size.width >= 900) shift.x = 0.215;
    else shift.y = size.height < 560 ? 0 : 0.355;
    if (size.width < 900 && size.height < 560) shift.x = 0.25;
  }
  if (!snap) {
    // Entering: settle in from a step back
    rig.intro = live ? ease(rig.intro, 0, 1.3, delta, false) : 1;
    position.lerp(look, -0.075 * rig.intro);

    // Travel, don't turn: the lens slides while its aim stays on the pond, so
    // near things sweep past and the far wood barely moves. A slow drift
    // keeps the depth alive when the pointer is still.
    const reach = layout.parallax * (focus ? 0.3 : 1);
    position.x += (pointer.x * 0.95 + Math.sin(time * 0.11) * 0.22 + Math.sin(time * 0.043) * 0.14) * reach;
    position.y += (pointer.y * 0.34 + Math.sin(time * 0.083 + 1) * 0.09) * reach;
    look.x += pointer.x * 0.12 * reach;
  }

  if (!rig.ready) {
    rig.position.copy(position);
    rig.look.copy(look);
    rig.shift = { ...shift };
    rig.ready = true;
  }
  const rate = 3.1;
  for (const axis of ["x", "y", "z"]) {
    rig.position[axis] = ease(rig.position[axis], position[axis], rate, delta, snap);
    rig.look[axis] = ease(rig.look[axis], look[axis], rate, delta, snap);
  }
  rig.shift.x = ease(rig.shift.x, shift.x, rate, delta, snap);
  rig.shift.y = ease(rig.shift.y, shift.y, rate, delta, snap);

  camera.position.copy(rig.position);
  camera.lookAt(rig.look);
  camera.fov = rest.fov;
  camera.aspect = size.width / size.height;
  camera.setViewOffset(
    size.width, size.height,
    rig.shift.x * size.width, rig.shift.y * size.height,
    size.width, size.height
  );
  camera.updateMatrixWorld();
}

const corner = new Vector3();

/** Lays each DOM button over the on-screen bounds of its 3D object. */
export function placeHotspots(camera, elements, layout, boxes, size) {
  for (const [id, element] of Object.entries(elements)) {
    const spot = layout.objects[id];
    if (!element || !spot) continue;
    const [w, h, d, base = 0] = boxes[id];
    const c = Math.cos(spot.rotation);
    const s = Math.sin(spot.rotation);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      const lx = (i & 1 ? 0.5 : -0.5) * w * spot.scale;
      const ly = (base + (i & 2 ? h : 0)) * spot.scale;
      const lz = (i & 4 ? 0.5 : -0.5) * d * spot.scale;
      corner
        .set(spot.position[0] + lx * c + lz * s, spot.position[1] + ly, spot.position[2] - lx * s + lz * c)
        .project(camera);
      const px = (corner.x * 0.5 + 0.5) * size.width;
      const py = (0.5 - corner.y * 0.5) * size.height;
      x0 = Math.min(x0, px);
      x1 = Math.max(x1, px);
      y0 = Math.min(y0, py);
      y1 = Math.max(y1, py);
    }
    // Never smaller than a comfortable touch target
    const width = Math.max(48, Math.round(x1 - x0));
    const height = Math.max(48, Math.round(y1 - y0));
    const left = (x0 + x1 - width) / 2;
    const top = (y0 + y1 - height) / 2;
    const move = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
    if (element.style.transform !== move) element.style.transform = move;
    // Resizing costs a layout, so only do it when the size really changed
    if (element.offsetBox === `${width}x${height}`) continue;
    element.offsetBox = `${width}x${height}`;
    element.style.width = `${width}px`;
    element.style.height = `${height}px`;
    element.style.zIndex = String(Math.round(40 + spot.position[2] * 2));
  }
}
