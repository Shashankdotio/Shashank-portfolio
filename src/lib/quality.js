// Quality decides how much work goes into drawing the garden, never what is in
// it. Every plant, light, colour and fog setting is identical across presets.

export const MOST_PETALS = 240;
export const MOST_FIREFLIES = 30;

export const QUALITY = {
  high: {
    maxScale: 2,
    shadows: { moonSize: 2048, moonTaps: 4, lampSize: 256 },
    mirrorSize: 800,
    budget: {
      airPixels: 2.2e5, aoSlices: 2, aoSteps: 3, marchSteps: 12, shafts: true,
      mirrorEvery: 3, petals: MOST_PETALS, fireflies: MOST_FIREFLIES,
    },
  },
  medium: {
    maxScale: 2,
    shadows: { moonSize: 1024, moonTaps: 3, lampSize: 128 },
    mirrorSize: 640,
    budget: {
      airPixels: 1.8e5, aoSlices: 2, aoSteps: 2, marchSteps: 9, shafts: true,
      mirrorEvery: 6, petals: 150, fireflies: 22,
    },
  },
  low: {
    maxScale: 1.25,
    shadows: { moonSize: 1024, moonTaps: 1, lampSize: 64 },
    mirrorSize: 384,
    budget: {
      airPixels: 1.1e5, aoSlices: 1, aoSteps: 2, marchSteps: 4, shafts: false,
      mirrorEvery: 0, petals: 90, fireflies: 14,
    },
  },
};

const SCALES = [2, 1.75, 1.5, 1.25, 1];
const SMOOTH = 14.5; // ms a frame may take and still leave headroom at 60 fps
const STEADY = 28; // the same for 30 fps

/**
 * Settles sharpness and frame rate once, before the visitor enters, and for
 * good. Nothing lowers resolution afterwards: under load the garden may drop
 * frames, but it never turns soft.
 *
 * `cost(scale)` predicts milliseconds per frame from the warm-up measurements.
 * Sharpness wins: a dense screen gives up 60 fps before it goes under 1.5x.
 */
export function chooseProfile(cost, { maxScale }) {
  const native = Math.min(window.devicePixelRatio, maxScale);
  const options = [native, ...SCALES.filter((s) => s < native)];
  const crisp = options.filter((s) => s >= Math.min(native, 1.5));
  const smooth = crisp.find((s) => cost(s) <= SMOOTH);
  if (smooth) return { scale: smooth, fps: 60 };
  return { scale: options.find((s) => cost(s) <= STEADY) ?? options.at(-1), fps: 30 };
}

const MEMORY = "sakura-gpu-1";

/**
 * Remembers the best cost this machine has shown, so another program hogging
 * the GPU during one visit can't make that visit softer than the last.
 */
export function rememberCost(preset, { fixed, perPixel }) {
  let best = { fixed, perPixel };
  try {
    const known = JSON.parse(localStorage.getItem(MEMORY))?.[preset];
    if (known && known.fixed + known.perPixel * 2e6 < fixed + perPixel * 2e6) best = known;
    localStorage.setItem(MEMORY, JSON.stringify({ [preset]: best }));
  } catch {
    // Storage can be blocked; this visit's own measurement will do
  }
  return best;
}

/**
 * Checks that the garden can be drawn and picks a preset, once, before anything
 * mounts. Returns null if it can't. CPU and memory counts are ignored on
 * purpose: privacy browsers randomise them, so the preset would change between
 * visits. How fast the GPU really is gets measured during loading instead.
 */
export function detectQuality() {
  const params = new URLSearchParams(window.location.search);
  if (params.has("no3d")) return null;

  let renderer = "";
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    // HDR buffers are needed for the light and grade
    if (!gl?.getExtension("EXT_color_buffer_float")) return null;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    renderer = String(
      gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
    );
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    return null;
  }

  // ?quality=low|medium|high pins a tier, handy for testing
  const forced = params.get("quality");
  if (forced in QUALITY) return forced;

  if (/swiftshader|llvmpipe|software|basic render/i.test(renderer)) return "low";
  return window.matchMedia("(pointer: coarse)").matches ? "medium" : "high";
}
