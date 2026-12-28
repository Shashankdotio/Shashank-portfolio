import { BoxGeometry, Mesh, Scene } from "three";
import { chooseProfile, rememberCost } from "../lib/quality";
import { nextPaint, report } from "../lib/loading";

/** Compiles every shader in parallel, off the main thread where supported. */
async function compile(gl, scene, camera, post) {
  // Full-screen shaders live outside the scene; borrow a box to hold them
  const shelf = new Scene();
  const box = new BoxGeometry();
  for (const material of post.materials) shelf.add(new Mesh(box, material));

  let finished = false;
  // Compiled variants depend on where they will draw, so aim at that target
  gl.setRenderTarget(post.scene);
  const garden = gl.compileAsync(scene, camera);
  const passes = gl.compileAsync(shelf, camera);
  gl.setRenderTarget(null);
  const screen = gl.compileAsync(shelf, camera);
  const all = Promise.all([garden, passes, screen]).then(() => {
    finished = true;
  });
  while (!finished) {
    const { programs } = gl.info;
    report("shaders", (programs.filter((p) => p.isReady()).length / programs.length) * 0.95);
    await Promise.race([all, nextPaint()]);
  }
  box.dispose();
}

/**
 * Times real frames at two resolutions and splits the cost into a fixed part
 * and a per-pixel part. Differences between batch sizes cancel out the price
 * of the GPU sync itself.
 */
async function measure({ draw, sync, setScale, pixels }) {
  const native = window.devicePixelRatio;
  const batch = (n) => {
    const start = performance.now();
    for (let i = 0; i < n; i++) draw();
    sync();
    return performance.now() - start;
  };
  const time = async (scale) => {
    setScale(scale);
    batch(2); // buffers resize, GPU clocks wake up
    await nextPaint();
    const first = batch(3) / 3;
    const [few, many] = first > 90 ? [1, 3] : [4, 14];
    let best = Infinity;
    for (let i = 0; i < 2; i++) {
      await nextPaint();
      best = Math.min(best, Math.max(0.1, (batch(many) - batch(few)) / (many - few)));
    }
    return best;
  };

  const high = Math.min(native, 2);
  const low = high * 0.6;
  const slow = await time(high);
  report("warmup", 0.5);
  const fast = await time(low);
  report("warmup", 0.85);
  const perPixel = Math.max(0, (slow - fast) / (pixels * (high * high - low * low)));
  return { perPixel, fixed: Math.max(0, slow - perPixel * pixels * high * high) };
}

/**
 * Takes a built scene to one that can be shown without a hitch. Resolves with
 * the settled { scale, fps }, or null if it was abandoned along the way.
 */
export async function prepare({ gl, scene, camera, size, stages, quality, preset, draw, mirror, begin, setScale, cancelled }) {
  const step = async (work) => {
    await nextPaint();
    if (cancelled()) throw new Error("abandoned");
    return work();
  };
  try {
    await step(() => compile(gl, scene, camera, stages.post));
    report("shaders");

    const tasks = stages.shadows.tasks(gl, scene);
    for (let i = 0; i < tasks.length; i++) {
      await step(tasks[i]);
      report("shadows", (i + 1) / tasks.length);
    }

    await step(mirror);
    report("mirror");

    begin();
    const pixels = size.width * size.height;
    const cost = rememberCost(
      preset,
      await step(() => measure({ draw, sync: () => stages.post.sync(gl), setScale, pixels }))
    );
    const profile = chooseProfile((s) => cost.fixed + cost.perPixel * pixels * s * s, quality);
    await step(() => {
      setScale(profile.scale);
      for (let i = 0; i < 3; i++) draw();
    });
    return profile;
  } catch (error) {
    if (cancelled()) return null;
    throw error;
  }
}
