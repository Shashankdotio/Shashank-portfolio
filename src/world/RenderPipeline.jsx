import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { report } from "../lib/loading";
import { prepare } from "./boot";
import { ease } from "./motion";
import { createPost } from "./post";
import { createReflection } from "./reflection";
import { createShadows } from "./shadows";

/** Whether the frame just drawn has a picture in it, sampled along two lines. */
function hasPicture(gl) {
  const ctx = gl.getContext();
  const { drawingBufferWidth: w, drawingBufferHeight: h } = ctx;
  const row = new Uint8Array(w * 4);
  let low = 255;
  let high = 0;
  for (const y of [0.3, 0.6]) {
    ctx.readPixels(0, Math.floor(h * y), w, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, row);
    for (let i = 0; i < row.length; i += 4) {
      low = Math.min(low, row[i]);
      high = Math.max(high, row[i]);
    }
  }
  return high - low > 40;
}

/**
 * Prepares the renderer, then owns every frame, always in the same order:
 * shadows (once per staging), the pond's mirror image, the garden, the post
 * chain. Resolution is settled during preparation and never touched again.
 */
export function RenderPipeline({ look, quality, preset, layout, water, live, focused, reducedMotion, onReady, onLost }) {
  const { gl, scene, camera, advance, setDpr, invalidate } = useThree();
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const { budget } = quality;
  const stages = useMemo(
    () => ({
      shadows: createShadows(look, quality.shadows),
      reflection: createReflection(quality.mirrorSize),
      post: createPost(look),
    }),
    [look, quality]
  );
  const state = useRef({ drawing: false, shadows: false, mirror: false, frame: 0, foreground: 1 });
  const booted = useRef(false);

  useEffect(() => () => Object.values(stages).forEach((s) => s.dispose()), [stages]);

  // Prepare once. Later prop changes must not restart it.
  const latest = useRef({ width, height, onReady, onLost });
  useEffect(() => {
    latest.current = { width, height, onReady, onLost };
  });
  useEffect(() => {
    let abandoned = false;
    const draw = () => advance(performance.now() / 1000);
    draw(); // aims the camera and lights the lanterns; nothing is drawn yet
    prepare({
      gl, scene, camera, stages, quality, preset, draw,
      size: latest.current,
      setScale: setDpr,
      mirror: () => stages.reflection.capture(gl, scene, camera, water.current),
      begin: () => {
        state.current.drawing = true;
      },
      cancelled: () => abandoned,
    }).then(
      (profile) => {
        if (!profile) return;
        booted.current = true;
        if (!hasPicture(gl)) return latest.current.onLost();
        report("warmup");
        latest.current.onReady(profile);
      },
      (error) => {
        console.error(error);
        if (!abandoned) latest.current.onLost();
      }
    );
    return () => {
      abandoned = true;
    };
  }, [gl, scene, camera, advance, setDpr, stages, quality, preset, water]);

  // Restaged or resized: refresh what depends on it, even while idle
  useEffect(() => {
    if (!booted.current) return;
    state.current.shadows = true;
  }, [layout]);
  useEffect(() => {
    if (!booted.current) return;
    state.current.mirror = true;
    if (live) invalidate();
    else advance(performance.now() / 1000);
  }, [layout, width, height, live, invalidate, advance]);

  // A positive priority hands rendering over to us
  useFrame(({ gl, scene, camera }, delta) => {
    const s = state.current;
    if (!s.drawing) return;
    s.frame++;
    if (s.shadows) {
      stages.shadows.tasks(gl, scene).forEach((task) => task());
      s.shadows = false;
    }
    if (s.mirror || (budget.mirrorEvery && s.frame % budget.mirrorEvery === 0)) {
      stages.reflection.capture(gl, scene, camera, water.current);
      s.mirror = false;
    }
    // Leaning in on a chest would push the foreground into the way
    s.foreground = ease(s.foreground, focused ? 0 : 1, focused ? 7 : 3, delta, reducedMotion);
    stages.post.render(gl, scene, camera, budget, s.foreground);
  }, 1);

  return null;
}
