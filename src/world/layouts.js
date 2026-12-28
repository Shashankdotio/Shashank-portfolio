import { groundHeight } from "./gardenData";

// Scene compositions. Same garden, but the camera and the interactive objects
// are re-staged per viewport shape instead of cropping the desktop view.

/** Stands an object on whatever ground is beneath it. */
const at = (x, z, rotation, scale) => ({
  position: [x, Math.max(0, groundHeight(Math.floor(x), Math.floor(z))), z],
  rotation,
  scale,
});

/**
 * `disc` is where the moon hangs, as [across, up] at one unit into the scene,
 * chosen so it sits in a gap in the canopy. `from` is where its light comes
 * from: the same side, but higher, so shadows and shafts have some slope.
 */
const moon = (disc, radius, from) => ({ disc, radius, ray: from.map((v) => v / Math.hypot(...from)) });

const wide = {
  camera: { position: [-1.8, 2.5, 12.9], look: [0.38, 2.24, -1], fov: 46 },
  frameWidth: 1.6, // aspect the framing was designed for
  moon: moon([0.57, 0.133], 0.046, [0.47, 0.68, -0.56]),
  parallax: 1,
  objects: {
    about: at(-3.9, 3.95, 0.36, 1.14),
    skills: at(-2.05, 5.05, 0.16, 1.12),
    experience: at(1.3, 4.35, -0.12, 1.14),
    projects: at(3.75, 5.0, -0.36, 1.1),
    resume: at(-5.95, 0.9, 0.36, 1.12),
    contact: at(6.35, 1.4, -0.4, 1.06),
  },
};

const tablet = {
  camera: { position: [0.1, 4.8, 15.4], look: [0.05, 3.1, 0], fov: 50 },
  frameWidth: 0.8,
  moon: moon([0.216, 0.262], 0.035, [0.4, 0.7, -0.59]),
  parallax: 0.6,
  objects: {
    about: at(-2.4, 3.1, 0.26, 1.2),
    skills: at(1.3, 2.7, -0.1, 1.16),
    experience: at(-1.0, 6.0, 0.12, 1.2),
    projects: at(1.95, 5.5, -0.24, 1.2),
    resume: at(-3.75, 0.2, 0.32, 1.08),
    contact: at(3.25, 2.0, -0.32, 0.98),
  },
};

const portrait = {
  camera: { position: [0.7, 5.3, 15.7], look: [-0.15, 3.1, 0], fov: 50 },
  frameWidth: 0.46,
  moon: moon([-0.172, 0.012], 0.031, [-0.36, 0.68, -0.64]),
  parallax: 0.45,
  objects: {
    about: at(-1.45, 3.4, 0.2, 1.16),
    skills: at(1.0, 2.8, -0.1, 1.18),
    experience: at(-0.75, 6.6, 0.12, 1.16),
    projects: at(1.5, 6.0, -0.2, 1.16),
    resume: at(-2.6, 0.1, 0.24, 1.02),
    contact: at(2.2, 1.55, -0.24, 0.84),
  },
};

const LAYOUTS = { wide, tablet, portrait };

export const layoutName = (aspect) =>
  aspect < 0.66 ? "portrait" : aspect < 1.2 ? "tablet" : "wide";

export const getLayout = (name) => LAYOUTS[name];

/** Pulls the camera back when a viewport is narrower than its composition. */
export function cameraDistance(layout, aspect) {
  return Math.max(1, Math.min(1.5, layout.frameWidth / aspect));
}
