// What has to happen before anyone can enter, in order, with a rough share of
// the total work. Fractions are reported by the code doing each job; nothing
// here runs on a timer.
const STEPS = [
  ["world", "Initializing world", 10],
  ["assets", "Loading environment assets", 8],
  ["textures", "Preparing textures", 10],
  ["planting", "Planting trees and flowers", 16],
  ["shaders", "Compiling shaders", 22],
  ["shadows", "Preparing lighting and shadows", 12],
  ["mirror", "Initializing reflections", 4],
  ["warmup", "Warming up the renderer", 18],
];
const TOTAL = STEPS.reduce((sum, [, , share]) => sum + share, 0);

const done = {};
const listeners = new Set();
let snapshot = { percent: 0, label: STEPS[0][1] };

/** Records how far along a step is, 0..1. */
export function report(step, fraction = 1) {
  if ((done[step] ?? 0) >= fraction) return; // never runs backwards
  done[step] = fraction;
  const sum = STEPS.reduce((n, [id, , share]) => n + share * (done[id] ?? 0), 0);
  const current = STEPS.find(([id]) => (done[id] ?? 0) < 1) ?? STEPS.at(-1);
  snapshot = { percent: Math.floor((sum / TOTAL) * 100), label: current[1] };
  listeners.forEach((notify) => notify());
}

export const subscribe = (notify) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};
export const getProgress = () => snapshot;

/** Lets the browser paint (and the loading screen move) before more work. */
export const nextPaint = () =>
  new Promise((resolve) => {
    // Hidden tabs never paint; don't stall there
    const late = setTimeout(resolve, 200);
    requestAnimationFrame(() => {
      clearTimeout(late);
      setTimeout(resolve);
    });
  });
