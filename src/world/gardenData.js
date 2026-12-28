import { Matrix4, InstancedBufferAttribute } from "three";
import { LAYER } from "./textures";
import { createRandom, noise2 } from "./random";
import { meshVoxels, QuadBuilder, linear } from "./geometry";

// Builds the garden's static data once: terrain, trees, plants, lanterns.
// Ground level is y = 0. The camera looks down -z.

const BOUNDS = { x0: -30, x1: 28, z0: -32, z1: 12 };
export const WATER_Y = -0.16;

// ---------------------------------------------------------------- Terrain

const POND = { x: 0.9, z: -2.9, rx: 5.0, rz: 3.3 };
// A stream feeds the pond from the woods, drawing the eye into the distance
const STREAM = [[-2.2, -5], [-4.6, -8.2], [-4.2, -12], [-7, -16.5], [-6, -24], [-9, -33]];
// The path rounds the pond and disappears between the trees
const PATHS = [
  [[-12, 1.2], [-7.4, 3.2], [-3.6, 4.4], [0.4, 5.2], [3.6, 4.6], [7.2, 3.2], [9.4, -0.6], [8.2, -5], [4.6, -8.4], [2.6, -12], [3.4, -17], [0.6, -24], [1.4, -33]],
];

const toSegment = (x, z, [ax, az], [bx, bz]) => {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};
const toLine = (x, z, line) => {
  let d = Infinity;
  for (let i = 1; i < line.length; i++) d = Math.min(d, toSegment(x, z, line[i - 1], line[i]));
  return d;
};

export const inPond = (x, z, grow = 0) => {
  const dx = (x - POND.x) / (POND.rx + grow);
  const dz = (z - POND.z) / (POND.rz + grow);
  const wobble = (noise2(x * 0.5 + 9, z * 0.5 + 4) - 0.5) * 0.75;
  if (dx * dx + dz * dz + wobble < 1) return true;
  return z < -4 && toLine(x, z, STREAM) < 0.95 + (noise2(x * 0.7, z * 0.7) - 0.5) * 0.9 + grow;
};

/** Rolling ground: a knoll on the right, a rising wood behind it. */
function landform(x, z) {
  const n = noise2(x * 0.2 + 30, z * 0.2 + 11) - 0.5;
  const fine = noise2(x * 0.62 + 3, z * 0.62 + 17) - 0.5;
  const knoll = 1.55 - Math.hypot((x - 7.7) / 5.0, (z - 0.2) / 4.4) * 1.12;
  const ridge = (-z - 7.5) * 0.17 + x * 0.09;
  const leftBank = (-x - 10.5) * 0.3 + (z < 4 ? 0 : -1);
  const far = (-z - 20) * 0.22;
  const h = Math.max(0, knoll, ridge, leftBank, far) + (z < 1.5 || Math.abs(x) > 6 ? n * 1.5 + fine * 0.7 : 0);
  return Math.max(0, Math.min(5, Math.floor(h + 0.12)));
}

const heights = new Map();

/** Surface height at a block column. */
export function groundHeight(x, z) {
  const key = x * 1000 + z;
  let h = heights.get(key);
  if (h === undefined) {
    h = inPond(x + 0.5, z + 0.5) ? -1 : landform(x + 0.5, z + 0.5);
    heights.set(key, h);
  }
  return h;
}

const onPath = (x, z) =>
  PATHS.some((line) => toLine(x, z, line) < 0.62 + (noise2(x * 0.8, z * 0.8) - 0.5) * 0.8);

// ---------------------------------------------------------------- Trees

/**
 * Grows one cherry tree: a leaning trunk, a handful of rising boughs, and a
 * cloud of blossom at the end of each. `boughs` pins [angle, length, start]
 * where a branch has a job to do in the composition.
 */
function growTree({ x, z, height, thick = 1, lean = [0, 0], spread = 3, puff = 2.6, boughs = [], count = 4, seed }) {
  const rand = createRandom(seed);
  const base = Math.max(0, groundHeight(x, z));
  const logs = [];
  const blobs = [];
  const spine = []; // one corner of the trunk per row, starting underground
  const at = (t) => [x + lean[0] * t * t, z + lean[1] * t * t];

  for (let y = -1; y < height; y++) {
    const t = Math.max(0, y) / height;
    const [cx, cz] = at(t);
    const w = thick > 1 && t < 0.72 ? thick : 1;
    const here = [Math.round(cx), base + y, Math.round(cz)];
    const below = spine.at(-1) ?? here;
    for (let i = 0; i < w; i++)
      for (let j = 0; j < w; j++) {
        logs.push([here[0] + i, here[1], here[2] + j]);
        // Where the trunk leans over by a block, let the rows overlap: a clean
        // step sideways would leave a notch you can see through
        if (here[0] !== below[0] || here[2] !== below[2]) {
          logs.push([below[0] + i, here[1], below[2] + j]);
          logs.push([here[0] + i, here[1], below[2] + j]);
        }
      }
    spine.push(here);
    // Roots spill out over the first block or two
    if (thick > 1 && y < 1)
      for (const [i, j] of [[-1, 0], [thick, 1], [0, thick], [1, -1], [-1, 1]])
        if (rand() < 0.62) logs.push([Math.round(cx) + i, base + y, Math.round(cz) + j]);
  }

  const total = Math.max(count, boughs.length);
  const turn = rand() * Math.PI * 2;
  for (let i = 0; i < total; i++) {
    const [angle, length, start] = boughs[i] ?? [
      turn + i * 2.4 + rand() * 0.7,
      spread * (0.65 + rand() * 0.55),
      0.6 + rand() * 0.35,
    ];
    const [cx, cz] = at(start);
    const y0 = base + height * start;
    const rise = 0.8 + rand() * 1.8;
    const steps = Math.ceil(length);
    let end = [cx, y0, cz];
    // Grow out of the trunk block at this height, not out of thin air
    let last = spine[Math.min(spine.length - 1, Math.round(y0) - base + 1)];
    for (let k = 0; k <= steps; k++) {
      const t = (k / steps) * length;
      end = [cx + Math.cos(angle) * t, y0 + rise * (k / steps) ** 1.5, cz + Math.sin(angle) * t];
      const block = end.map(Math.round);
      // Step one axis at a time, so every block of a bough shares a face with
      // the one before it rather than just touching at an edge
      const step = [...last];
      for (const axis of [1, 0, 2])
        while (step[axis] !== block[axis]) {
          step[axis] += Math.sign(block[axis] - step[axis]);
          logs.push([...step]);
        }
      logs.push(block);
      last = block;
    }
    const r = puff * (0.72 + rand() * 0.5);
    blobs.push([end[0] + 0.5, end[1] + 1.1, end[2] + 0.5, r, r * (0.5 + rand() * 0.14), r * (0.82 + rand() * 0.3)]);
  }
  const [tx, tz] = at(1);
  blobs.push([tx + 0.5, base + height + 1, tz + 0.5, puff * 1.05, puff * 0.62, puff]);
  return { logs, blobs };
}

const EAST = 0;
const SOUTH = Math.PI / 2; // toward the camera
const WEST = Math.PI;

const TREES = [
  // The old tree: closest, largest, reaching across the pond
  growTree({
    x: -7, z: -3, height: 8, thick: 2, lean: [1.4, 0.4], puff: 3, seed: 4,
    boughs: [[EAST - 0.12, 5.4, 0.72], [SOUTH - 0.5, 5.2, 0.86], [WEST + 0.4, 3.6, 0.7], [-1.9, 3.8, 0.9], [SOUTH + 0.9, 4, 0.75]],
  }),
  // A slighter one on the far bank, leaning in from the right
  growTree({
    x: 7, z: -9, height: 6, lean: [-1.6, 0.6], puff: 2.3, seed: 21,
    boughs: [[WEST + 0.1, 2.6, 0.84], [SOUTH, 2.2, 0.75], [-0.6, 2.6, 0.9]],
  }),
  // Off the right edge, on the knoll
  growTree({ x: 13, z: -3, height: 8, thick: 2, lean: [-1.2, 0.5], puff: 3, seed: 8, boughs: [[WEST + 0.1, 3.4, 0.86], [SOUTH + 0.6, 3.6, 0.82], [-1.2, 3, 0.9]] }),
  // The wood behind, thinning into haze. It parts above the stream, where
  // phones see the moon.
  growTree({ x: -1, z: -16, height: 7, thick: 2, lean: [-1, 0], puff: 2.7, seed: 31 }),
  growTree({ x: -12, z: -10, height: 10, thick: 2, puff: 3.4, seed: 12 }),
  growTree({ x: 9, z: -17, height: 7, puff: 3, seed: 44 }),
  growTree({ x: -13, z: -17, height: 5, puff: 2.3, seed: 51 }),
  growTree({ x: 5, z: -22, height: 5, puff: 2.5, seed: 63 }),
  growTree({ x: 15, z: -13, height: 9, thick: 2, puff: 3.4, seed: 72 }),
  growTree({ x: -15, z: -20, height: 8, puff: 3.2, seed: 85 }),
  growTree({ x: 1, z: -27, height: 6, puff: 2.7, seed: 91 }),
  growTree({ x: 13, z: -25, height: 7, puff: 3.2, seed: 97 }),
  growTree({ x: -19, z: -9, height: 9, puff: 3.4, seed: 103 }),
  growTree({ x: 21, z: -8, height: 9, puff: 3.4, seed: 109 }),
  growTree({ x: -14, z: 2, height: 7, puff: 2.8, seed: 115 }),
  // A last, hazy treeline so the ground never ends in a flat edge
  growTree({ x: 9, z: -30, height: 4, puff: 2.8, count: 3, seed: 121 }),
  growTree({ x: 17, z: -29, height: 5, puff: 3.1, count: 3, seed: 127 }),
  growTree({ x: 24, z: -24, height: 6, puff: 3.2, count: 3, seed: 133 }),
  growTree({ x: -17, z: -29, height: 5, puff: 3, count: 3, seed: 139 }),
  growTree({ x: 3, z: -31, height: 4, puff: 2.5, count: 3, seed: 145 }),
  // A bough overhead, just in front of the lens
  { logs: [], blobs: [[6.9, 6.7, 5.6, 2.5, 0.9, 1.8], [-7.4, 7.3, 5.2, 2.2, 0.9, 1.8]] },
];

function growCanopy(rand) {
  const blocks = new Map();
  for (const { blobs } of TREES)
    for (const [cx, cy, cz, rx, ry, rz] of blobs)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
          for (let z = Math.floor(cz - rz); z <= cz + rz; z++) {
            const o = [(x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry, (z + 0.5 - cz) / rz];
            const d = o[0] ** 2 + o[1] ** 2 + o[2] ** 2;
            if (d + (rand() - 0.5) * 0.55 >= 1) continue;
            const l = Math.hypot(...o) || 1;
            // Rounded normal: light wraps each cloud of blossom as one volume
            blocks.set(`${x},${y},${z}`, { at: [x, y, z], soft: o.map((v) => v / l) });
          }
  return blocks;
}

const LEAVES = growCanopy(createRandom(5));
const LOGS = TREES.flatMap((t) => t.logs);

// How much sky each spot of ground can see past the blossom, 0..1
const cover = new Map();
for (const { at: [x, , z] } of LEAVES.values()) {
  const key = x * 1000 + z;
  cover.set(key, Math.min(3, (cover.get(key) ?? 0) + 1));
}
export function skyVisibility(x, z) {
  let sum = 0;
  for (let i = -2; i <= 1; i++)
    for (let j = -2; j <= 1; j++) sum += cover.get((Math.floor(x) + i) * 1000 + Math.floor(z) + j) ?? 0;
  return 1 - Math.min(0.62, (sum / 48) * 0.8);
}

// ---------------------------------------------------------------- Lanterns

/** Finds what a hanging lantern at (x, z) can hang from. */
function hang(x, y, z) {
  let from = Infinity;
  const [bx, bz] = [Math.floor(x), Math.floor(z)];
  for (const [lx, ly, lz] of LOGS) if (lx === bx && lz === bz && ly > y) from = Math.min(from, ly);
  for (const { at: [lx, ly, lz] } of LEAVES.values()) if (lx === bx && lz === bz && ly > y) from = Math.min(from, ly);
  return { x, y, z, from: Number.isFinite(from) ? from + 0.1 : y + 2 };
}
const stand = (x, z, post = 0) => ({ x, y: groundHeight(Math.floor(x), Math.floor(z)) + 0.05 + post, z, post });

// The first four are close enough to cast shadows of their own.
const LANTERNS = [
  { ...hang(-1.5, 2.9, -2.5), power: 3.0 },
  { ...stand(-3.5, 1.5), power: 1.8 },
  { ...stand(4.4, 2.1), power: 1.7 },
  { ...hang(5.5, 4.1, -8.5), power: 2.6 },
  { ...stand(3.5, -12.5, 1.5), power: 2.2 },
  { ...stand(1.5, -20.5, 1.5), power: 2.4 },
];

/**
 * Light emitters: [x, y, z, power]. The last two are off camera, low and
 * uneven, so chest fronts stay legible without looking flash-lit.
 */
export const LAMPS = [
  ...LANTERNS.map(({ x, y, z, power }) => [x, y + 0.24, z, power]),
  [-5.2, 2.8, 9.8, 3.4],
  [5.4, 3.2, 9.4, 2.4],
];

// ---------------------------------------------------------------- Baked light

/** Distance at which a lantern stops contributing. */
export const LAMP_RANGE = 16;

// How much light one block of each kind lets through, on a flat grid
const GRID = { x: -34, y: -4, z: -36, w: 68, h: 26, d: 50 };
const cell = (x, y, z) => {
  const [i, j, k] = [Math.floor(x) - GRID.x, Math.floor(y) - GRID.y, Math.floor(z) - GRID.z];
  if (i < 0 || j < 0 || k < 0 || i >= GRID.w || j >= GRID.h || k >= GRID.d) return -1;
  return (j * GRID.d + k) * GRID.w + i;
};
const blocking = new Float32Array(GRID.w * GRID.h * GRID.d);
for (const { at: [x, y, z] } of LEAVES.values()) if (cell(x, y, z) >= 0) blocking[cell(x, y, z)] = 0.34;
for (const [x, y, z] of LOGS) if (cell(x, y, z) >= 0) blocking[cell(x, y, z)] = 1;

/** Fraction of light surviving a walk through the blocks. */
function transmission([x, y, z], [dx, dy, dz], distance) {
  let light = 1;
  for (let t = 0.8; t < distance - 0.45 && light > 0.03; t += 0.5) {
    const px = x + dx * t;
    const py = y + dy * t;
    const pz = z + dz * t;
    if (py < groundHeight(Math.floor(px), Math.floor(pz))) return 0;
    const c = cell(px, py, pz);
    if (c >= 0) light *= 1 - blocking[c] * 0.62;
  }
  return light;
}

/**
 * Lights one plant or leaf block. Nothing here moves but the flames, so
 * thousands of plants get shadowed light for the price of an attribute.
 * Adds `lit` [direct, bounce, moon] and `glow`, the pull of nearby lanterns,
 * which the shader uses to shine light through petals. `moonRay` points at the
 * moon.
 */
const light = (moonRay) => (item) => {
  const p = [item.x, item.y + 0.25, item.z];
  const n = item.soft ?? [0, 1, 0];
  let direct = 0;
  let bounce = 0;
  const glow = [0, 0, 0];
  for (const [lx, ly, lz, power] of LAMPS) {
    const d = [lx - p[0], ly - p[1], lz - p[2]];
    const d2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
    if (d2 > LAMP_RANGE ** 2) continue;
    const reach = (power * (1 - d2 / LAMP_RANGE ** 2) ** 2) / (1 + 0.36 * d2);
    bounce += reach;
    if (reach < 0.01) continue;
    const dist = Math.sqrt(d2) || 1;
    const dir = d.map((v) => v / dist);
    const through = reach * transmission(p, dir, dist);
    direct += through * (Math.max(0, dir[0] * n[0] + dir[1] * n[1] + dir[2] * n[2]) * 0.45 + 0.3);
    dir.forEach((v, i) => (glow[i] += v * through));
  }
  item.lit = [direct, bounce, transmission(p, moonRay, 26)];
  item.glow = glow;
  return item;
};

// ---------------------------------------------------------------- Builders

function buildSolids() {
  const voxels = new Map();
  const grass = { all: "dirt", py: "grassTop", px: "grassSide", nx: "grassSide", pz: "grassSide", nz: "grassSide" };

  for (let x = BOUNDS.x0; x < BOUNDS.x1; x++)
    for (let z = BOUNDS.z0; z < BOUNDS.z1; z++) {
      const h = groundHeight(x, z);
      const bed = h < 0;
      const patch = 0.74 + noise2(x * 0.35, z * 0.35) * 0.46;
      const walk = !bed && onPath(x + 0.5, z + 0.5);
      const bare = !bed && !walk && noise2(x * 0.45 + 70, z * 0.45) > 0.86;
      voxels.set(`${x},${h - 1},${z}`, {
        faces: bed
          ? { all: noise2(x, z) > 0.5 ? "stone" : "dirt" }
          : walk
            ? { ...grass, py: "path" }
            : bare
              ? { ...grass, py: "moss" }
              : grass,
        tint: bed || walk || bare ? [1, 1, 1] : [patch * 0.96, patch, patch * 0.86],
        topTintOnly: true,
      });
      for (let d = 2; d <= 4; d++)
        voxels.set(`${x},${h - d},${z}`, { faces: { all: d > 2 && noise2(x * 0.6, z * 0.6 + d) > 0.55 ? "stone" : "dirt" }, tint: [1, 1, 1] });
    }

  for (const [x, y, z] of LOGS)
    voxels.set(`${x},${y},${z}`, { faces: { all: "bark", py: "logTop" }, tint: [1, 1, 1], raised: true });

  return meshVoxels(voxels, skyVisibility);
}

/** Mossy boulders and a fallen log, half sunk where the bank meets the water. */
const ROCKS = [
  // x, z, width, height, depth
  [-4.7, -0.7, 1.3, 0.75, 1.0], [-3.9, -0.1, 0.7, 0.4, 0.65], [-5.3, -1.5, 0.6, 0.45, 0.7],
  [5.2, -5.6, 1.5, 0.9, 1.1], [4.3, -6.2, 0.8, 0.5, 0.8],
  [3.1, 0.9, 0.7, 0.35, 0.55], [2.5, 0.75, 0.4, 0.22, 0.4],
  [9.6, 2.6, 1.0, 0.6, 0.9], [-9.4, 1.2, 1.1, 0.8, 1.0], [-2.6, -9.4, 1.0, 0.6, 0.9], [0.6, -10.6, 1.4, 0.8, 1.0],
];

function addRocks(solid) {
  for (const [x, z, w, h, d] of ROCKS) {
    const y = Math.max(-0.9, groundHeight(Math.floor(x), Math.floor(z))) - 0.12;
    solid.box([x - w / 2, y, z - d / 2], [x + w / 2, y + h, z + d / 2], { all: "stone", py: "moss", ny: false }, { ao: [0.6, 0.6, 1, 1] });
  }
  solid.box([-3.4, -0.1, -7.1], [0.1, 0.72, -6.3], { all: "bark", px: "logTop", nx: "logTop", py: "moss", ny: false }, { ao: [0.6, 0.6, 1, 1] });
}

function addLantern(solid, cutout, { x, y, z, from, post }) {
  solid.box([x - 0.19, y, z - 0.19], [x + 0.19, y + 0.44, z + 0.19], { all: "lanternSide", py: "darkPlanks", ny: "darkPlanks" }, { glow: 2.4, fit: true });
  solid.box([x - 0.24, y + 0.44, z - 0.24], [x + 0.24, y + 0.51, z + 0.24], { all: "darkPlanks" });
  solid.box([x - 0.24, y - 0.05, z - 0.24], [x + 0.24, y, z + 0.24], { all: "darkPlanks" });
  solid.box([x - 0.1, y + 0.51, z - 0.1], [x + 0.1, y + 0.6, z + 0.1], { all: "darkPlanks" });
  if (post) solid.box([x - 0.12, y - post - 0.3, z - 0.12], [x + 0.12, y - 0.05, z + 0.12], { all: "bark" });
  if (from) {
    const length = from - y - 0.6;
    cutout.cross([x, y + 0.6, z], 0.6, length, { layer: "chain", uv: [0, 0, 1, length] });
  }
}

function addBamboo(solid, cutout, rand) {
  // One dense stand behind the sign, thinning toward the water; a few strays
  const stalks = [
    [-8.7, 0.3, 5.4], [-8.2, -0.5, 7], [-9.3, -0.2, 6.2], [-7.7, 0.5, 4.2], [-8.9, -1.2, 7.4], [-9.8, 0.5, 5],
    [-7.9, 1.1, 3.1], [-9.5, -1.0, 6.6], [-10.1, -0.6, 5.6], [-6.9, 0.8, 2.2],
    [10.6, -3.4, 5.6], [11.1, -2.7, 4.4], [10.1, -4.2, 6.4],
  ];
  for (const [x, z, height] of stalks) {
    const s = 0.1;
    const base = Math.max(0, groundHeight(Math.floor(x), Math.floor(z)));
    for (let y = 0; y < height; y++) {
      const top = Math.min(1, height - y);
      solid.box([x - s, base + y, z - s], [x + s, base + y + top, z + s], { all: "bambooStalk", ny: false });
      if (y > 1 && rand() < 0.8)
        cutout.cross([x + (rand() - 0.5) * 0.3, base + y + rand() * 0.4, z], 1, 0.8, { layer: "bambooLeaf", sway: [0.4, 0.4, 0.9, 0.9] });
    }
    cutout.cross([x, base + height - 0.5, z], 1.2, 1, { layer: "bambooLeaf", sway: [0.6, 0.6, 1.2, 1.2] });
  }
}

function addPondLife(cutout, rand) {
  const flat = (x, z, size, y, layer, tint, yaw = 0) => {
    const r = size * Math.SQRT1_2;
    const at = (k) => [x + Math.cos(yaw + k) * r, y, z + Math.sin(yaw + k) * r];
    const q = Math.PI / 4;
    cutout.quad([at(3 * q), at(q), at(-q), at(-3 * q)], [0, 1, 0], { layer, tint });
  };
  const pads = [
    [-2.5, -2.0, 0.95], [-1.7, -1.5, 0.6], [-2.9, -2.9, 0.7], [-1.9, -2.7, 0.5], [-3.1, -1.4, 0.45],
    [3.9, -3.6, 0.8], [4.4, -2.9, 0.55], [1.5, -5.0, 0.6], [2.6, -0.6, 0.55], [-4.6, -8.6, 0.6], [-4.1, -11, 0.55],
  ];
  pads.forEach(([x, z, s]) => flat(x, z, s, WATER_Y + 0.02, "lilyPad", undefined, rand() * 6));

  // Petals gathered in the lee of the banks
  for (let i = 0; i < 90; i++) {
    const x = POND.x + (rand() * 2 - 1) * 5.6;
    const z = POND.z + (rand() * 2 - 1) * 3.6;
    const sheltered = !inPond(x, z, -0.9) || noise2(x * 0.9, z * 0.9 + 40) > 0.68;
    if (inPond(x, z, -0.12) && sheltered) flat(x, z, 0.5 + rand() * 0.35, WATER_Y + 0.012, "fallenPetals", undefined, rand() * 6);
  }

  // Lotus: tilted petals around a golden heart
  const lotus = (x, z, scale) => {
    flat(x, z, 1.15 * scale, WATER_Y + 0.05, "lotus");
    for (let ring = 0; ring < 2; ring++)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + ring * 0.39;
        const inner = 0.1 * scale;
        const outer = (ring ? 0.34 : 0.56) * scale;
        const lift = (ring ? 0.42 : 0.22) * scale;
        const w = 0.17 * scale;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const at = (r, side, y) => [x + c * r - s * side, WATER_Y + 0.06 + y, z + s * r + c * side];
        cutout.quad(
          [at(inner, w * 0.5, 0), at(inner, -w * 0.5, 0), at(outer, -w, lift), at(outer, w, lift)],
          [0, 1, 0],
          { layer: "paper", tint: linear(ring ? "#ffd5e5" : "#f3a5c6") }
        );
      }
  };
  lotus(-2.5, -2.0, 1);
  lotus(3.9, -3.6, 0.7);
  lotus(-2.9, -2.9, 0.55);
}

/** Terrain + trunks + props, as one opaque and one cut-out draw call. */
export function buildStaticGeometry() {
  const rand = createRandom(11);
  const solid = buildSolids();
  const cutout = new QuadBuilder();
  LANTERNS.forEach((l) => addLantern(solid, cutout, l));
  addRocks(solid);
  addBamboo(solid, cutout, rand);
  addPondLife(cutout, rand);
  return { solid: solid.build(), cutout: cutout.build() };
}

/**
 * Distance from shore baked into a small texture: the water reads it for
 * depth, colour and clarity. `area` is [minX, minZ, width, depth].
 */
export const WATER_AREA = [-12, -30, 20, 34];
export function buildDepthMap() {
  const [x0, z0, w, d] = WATER_AREA;
  const res = 4;
  const [W, H] = [w * res, d * res];
  let map = new Float32Array(W * H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++)
      map[j * W + i] = groundHeight(Math.floor(x0 + (i + 0.5) / res), Math.floor(z0 + (j + 0.5) / res)) < 0 ? 1 : 0;
  for (let pass = 0; pass < 6; pass++) {
    const next = new Float32Array(W * H);
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        let sum = 0;
        for (let b = -1; b <= 1; b++)
          for (let a = -1; a <= 1; a++)
            sum += map[Math.min(H - 1, Math.max(0, j + b)) * W + Math.min(W - 1, Math.max(0, i + a))];
        next[j * W + i] = sum / 9;
      }
    map = next;
  }
  return { data: Uint8Array.from(map, (v) => Math.round(Math.max(0, v * 2 - 1) * 255)), width: W, height: H };
}

// ---------------------------------------------------------------- Instances

/** One leaf block: a cut-out cube wrapped in oversized blossom planes. */
export function buildLeafGeometry() {
  const b = new QuadBuilder();
  const sway = [0.35, 0.35, 0.35, 0.35];
  b.box([-0.5, -0.5, -0.5], [0.5, 0.5, 0.5], { all: "leaves" }, { sway });
  const fluff = { layer: "leafFluff", sway: [0.7, 0.7, 0.5, 0.5] };
  b.cross([0, -0.9, 0], 2.2, 1.8, fluff);
  // Tilted sprays break up the flat faces seen head-on
  for (const s of [1, -1])
    b.quad([[-0.95, -0.95, 0.3 * s], [0.95, -0.95, 0.3 * s], [0.95, 0.85, 0.85 * s], [-0.95, 0.85, 0.85 * s]], [0, 1, 0], fluff);
  return b.build();
}

export function buildStrandGeometry() {
  return new QuadBuilder()
    .cross([0, -1, 0], 1.3, 1, { layer: "hangingBlossom", sway: [1.4, 1.4, 0.35, 0.35] })
    .build();
}

export function buildPlantGeometry() {
  return new QuadBuilder()
    .cross([0, 0, 0], 1, 1, { layer: "tuft", sway: [0, 0, 1, 1], ao: [0.4, 0.4, 1, 1] })
    .build();
}

export function buildFallenPetalGeometry() {
  return new QuadBuilder()
    .quad([[-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 0, -0.5], [-0.5, 0, -0.5]], [0, 1, 0], { layer: "fallenPetals" })
    .build();
}

/** Applies a list of { x, y, z, sx, sy, yaw, tint, layer } to an InstancedMesh. */
export function writeInstances(mesh, items) {
  const m = new Matrix4();
  const scale = new Matrix4();
  const tint = new Float32Array(items.length * 3);
  const soft = new Float32Array(items.length * 3);
  const lit = new Float32Array(items.length * 3);
  const glow = new Float32Array(items.length * 3);
  const layer = new Float32Array(items.length);
  items.forEach((it, i) => {
    m.makeRotationY(it.yaw ?? 0);
    m.multiply(scale.makeScale(it.sx ?? 1, it.sy ?? it.sx ?? 1, it.sx ?? 1));
    m.setPosition(it.x, it.y, it.z);
    mesh.setMatrixAt(i, m);
    tint.set(it.tint ?? [1, 1, 1], i * 3);
    layer[i] = LAYER[it.layer] ?? 0;
    if (it.soft) soft.set(it.soft, i * 3);
    lit.set(it.lit, i * 3);
    glow.set(it.glow, i * 3);
  });
  
  // Instanced tint and layer replace the per-vertex ones from the builder
  if (items.some((it) => it.tint))
    mesh.geometry.setAttribute("aTint", new InstancedBufferAttribute(tint, 3));
  if (items[0]?.layer)
    mesh.geometry.setAttribute("aLayer", new InstancedBufferAttribute(layer, 1));
  if (items[0]?.soft)
    mesh.geometry.setAttribute("aSoft", new InstancedBufferAttribute(soft, 3));
  mesh.geometry.setAttribute("aLit", new InstancedBufferAttribute(lit, 3));
  mesh.geometry.setAttribute("aGlow", new InstancedBufferAttribute(glow, 3));
  mesh.instanceMatrix.needsUpdate = true;
}

const shuffle = (list, rand) => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

export function plantCanopy(moonRay) {
  const rand = createRandom(5);
  const has = (x, y, z) => LEAVES.has(`${x},${y},${z}`);
  const leaves = [];
  const strands = [];

  for (const { at: [x, y, z], soft } of LEAVES.values()) {
    const neighbours =
      has(x + 1, y, z) + has(x - 1, y, z) + has(x, y + 1, z) + has(x, y - 1, z) + has(x, y, z + 1) + has(x, y, z - 1);
    if (neighbours === 6) continue;
    const buried = has(x, y + 1, z) + has(x, y + 2, z);
    const shade = (1 - buried * 0.17) * (0.7 + rand() * 0.45);
    leaves.push({
      x: x + 0.5, y: y + 0.5, z: z + 0.5,
      yaw: Math.floor(rand() * 4) * (Math.PI / 2),
      tint: [shade, shade * (0.92 + rand() * 0.2), shade * 1.04],
      soft,
    });
    if (!has(x, y - 1, z) && rand() < 0.5) {
      strands.push({
        x: x + 0.5, y: y + 0.12, z: z + 0.5,
        sx: 0.9,
        sy: 0.5 + rand() ** 2 * 2.1,
        yaw: rand() * Math.PI,
        layer: "hangingBlossom",
        tint: [shade, shade, shade],
        soft,
      });
    }
  }
  return { leaves: leaves.map(light(moonRay)), strands: shuffle(strands, rand).map(light(moonRay)) };
}

// Large plants right in front of the lens: [x, z, size, layer]
const FOREGROUND = [
  [-3.95, 7.7, 1.2, "tallGrass"], [-3.55, 8.0, 1.05, "flowerPink"], [-4.3, 7.4, 1.3, "flowerPink"], [-3.1, 8.3, 0.8, "tuft"], [-4.6, 6.9, 1.35, "tallGrass"],
  [-3.2, 7.95, 0.72, "flowerWhite"], [-4.5, 7.7, 1.1, "tallGrass"],
  [3.0, 8.7, 0.8, "tallGrass"], [3.3, 8.4, 0.95, "flowerPink"], [2.7, 9.0, 0.65, "tuft"], [3.6, 8.1, 0.75, "flowerWhite"],
];

/**
 * Scatters grass, flowers and fallen petals in drifts, keeping `clearings`
 * ([x, z, radius]) free so nothing hides an interactive object.
 */
export function plantGround(clearings, moonRay) {
  const rand = createRandom(23);
  const plants = [];
  const petals = [];
  const blocked = (x, z, pad = 0) => clearings.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + pad);
  const lamplit = (x, z) => LANTERNS.some((l) => Math.hypot(x - l.x, z - l.z) < 0.42);

  for (let i = 0; i < 7600; i++) {
    const x = -21 + rand() * 42;
    const z = -24 + rand() * 32.5;
    const roll = rand();
    const size = rand();
    const yaw = rand() * Math.PI;
    const h = groundHeight(Math.floor(x), Math.floor(z));
    if (h < 0 || lamplit(x, z)) continue;
    const walk = onPath(x, z);
    const sky = 0.55 + skyVisibility(x, z) * 0.45;

    if (roll > 0.88) {
      // Petals settle under the trees they fell from
      if (petals.length < 520 && rand() > sky - 0.5)
        petals.push({ x, y: h + 0.012 + size * 0.01, z, sx: 0.7 + size * 0.5, yaw, layer: "fallenPetals", tint: [sky, sky, sky] });
      continue;
    }
    if (walk || blocked(x, z)) continue;

    const meadow = noise2(x * 0.32 + 50, z * 0.32);
    const drift = noise2(x * 0.5 + 12, z * 0.5 + 80); // where flowers gather
    const patch = (0.76 + noise2(x * 0.35, z * 0.35) * 0.5) * sky;
    const bank = inPond(x, z, 1.0);
    // Keep the near bank low so the water stays in view
    const shore = z > -1 && z < 3.6 && x > -4.2 && x < 5;
    if (roll < 0.17 && drift > 0.62) {
      if ((shore && size > 0.4) || blocked(x, z, 0.35)) continue;
      const kind = size < 0.7 ? "flowerPink" : size < 0.95 ? "flowerWhite" : "flowerRed";
      plants.push({ x, y: h, z, sx: 0.42 + size * 0.3, yaw, layer: kind, tint: [sky, sky, sky] });
    } else if (meadow > 0.4 || (bank && !shore) || roll > 0.8) {
      const tall = (bank || meadow > 0.74) && size > 0.45 && !shore && z < 4;
      plants.push({
        x, y: h - 0.02, z,
        sx: 0.8 + size * 0.3,
        sy: tall ? 0.72 + size * 0.45 : (shore ? 0.2 : 0.26) + size * 0.36,
        yaw,
        layer: tall ? "tallGrass" : "tuft",
        tint: [patch * 0.94, patch, patch * 0.78],
      });
    }
  }

  const front = FOREGROUND.filter(([x, z]) => !blocked(x, z)).map(([x, z, s, layer], i) => ({
    x, y: groundHeight(Math.floor(x), Math.floor(z)), z, sx: s, yaw: i * 0.9, layer, tint: [0.9, 0.9, 0.85],
  }));
  return { plants: [...front, ...plants].map(light(moonRay)), petals: petals.map(light(moonRay)) };
}
