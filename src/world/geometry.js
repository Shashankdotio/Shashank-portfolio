import { BufferAttribute, BufferGeometry, Color } from "three";
import { LAYER } from "./textures";

const PX = 1 / 16;
const WHITE = [1, 1, 1];

export const linear = (hex) => new Color(hex).toArray();

/**
 * Accumulates textured quads into one BufferGeometry.
 * Vertex layout shared by the whole world:
 *   aLayer  texture layer
 *   aTint   linear colour multiplier
 *   aFx     (ambient occlusion, wind sway, emissive)
 */
export class QuadBuilder {
  position = [];
  normal = [];
  uv = [];
  layer = [];
  tint = [];
  fx = [];
  index = [];

  /** Corners run counter-clockwise from bottom-left. */
  quad(corners, normal, opts) {
    const {
      layer,
      tint = WHITE,
      ao = [1, 1, 1, 1],
      sway = [0, 0, 0, 0],
      glow = 0,
      uv = [0, 0, 1, 1],
    } = opts;
    const base = this.position.length / 3;
    const [u0, v0, u1, v1] = uv;
    const uvs = [u0, v0, u1, v0, u1, v1, u0, v1];
    for (let i = 0; i < 4; i++) {
      this.position.push(...corners[i]);
      this.normal.push(...normal);
      this.uv.push(uvs[i * 2], uvs[i * 2 + 1]);
      this.layer.push(LAYER[layer]);
      this.tint.push(...tint);
      this.fx.push(ao[i], sway[i], glow);
    }
    // Flip the diagonal where needed so ambient occlusion interpolates evenly
    if (ao[0] + ao[2] >= ao[1] + ao[3])
      this.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    else
      this.index.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
    return this;
  }

  /**
   * Axis-aligned box. `faces` maps px/nx/py/ny/pz/nz (or `all`) to a texture
   * name, or false to skip that face. UVs are cut at 16px per unit so textures
   * never stretch.
   */
  box([x0, y0, z0], [x1, y1, z1], faces, opts = {}) {
    const w = x1 - x0;
    const h = y1 - y0;
    const d = z1 - z0;
    const { fit = false, scale = 1, ...rest } = opts;
    const cut = (a, b) =>
      fit ? [0, 0, 1, 1] : [0, 1 - b * scale, a * scale, 1];
    const add = (key, corners, normal, uv) => {
      const layer = faces[key] ?? faces.all;
      if (layer) this.quad(corners, normal, { layer, uv, ...rest });
    };
    add("pz", [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], cut(w, h));
    add("nz", [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], cut(w, h));
    add("px", [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], cut(d, h));
    add("nx", [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], cut(d, h));
    add("py", [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], cut(w, d));
    add("ny", [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], cut(w, d));
    return this;
  }

  /** Two crossed vertical quads: grass, flowers, chains, bamboo leaves. */
  cross([x, y, z], width, height, opts) {
    const r = (width / 2) * Math.SQRT1_2;
    const up = [0, 1, 0];
    this.quad([[x - r, y, z - r], [x + r, y, z + r], [x + r, y + height, z + r], [x - r, y + height, z - r]], up, opts);
    this.quad([[x - r, y, z + r], [x + r, y, z - r], [x + r, y + height, z - r], [x - r, y + height, z + r]], up, opts);
    return this;
  }

  build() {
    const g = new BufferGeometry();
    const attr = (list, size) => new BufferAttribute(new Float32Array(list), size);
    g.setAttribute("position", attr(this.position, 3));
    g.setAttribute("normal", attr(this.normal, 3));
    g.setAttribute("uv", attr(this.uv, 2));
    g.setAttribute("aLayer", attr(this.layer, 1));
    g.setAttribute("aTint", attr(this.tint, 3));
    g.setAttribute("aFx", attr(this.fx, 3));
    g.setIndex(this.index);
    return g;
  }
}

/** Converts [x, y, z] from Minecraft model pixels to world units. */
export const px = (...v) => v.map((n) => n * PX);

const FACES = [
  // normal, then corners CCW from bottom-left as unit-cube offsets
  { key: "pz", n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { key: "nz", n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
  { key: "px", n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { key: "nx", n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { key: "py", n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { key: "ny", n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
];

const AO_CURVE = [0.42, 0.62, 0.82, 1];

/** Minecraft-style smooth lighting: darken a corner by its solid neighbours. */
function cornerOcclusion(solid, [x, y, z], n, corner) {
  const axis = n.findIndex((v) => v !== 0);
  const [a, b] = [0, 1, 2].filter((i) => i !== axis);
  const base = [x + n[0], y + n[1], z + n[2]];
  const da = corner[a] ? 1 : -1;
  const db = corner[b] ? 1 : -1;
  const at = (oa, ob) => {
    const p = [...base];
    p[a] += oa;
    p[b] += ob;
    return solid(p[0], p[1], p[2]) ? 1 : 0;
  };
  const s1 = at(da, 0);
  const s2 = at(0, db);
  const c = at(da, db);
  return AO_CURVE[s1 && s2 ? 0 : 3 - s1 - s2 - c];
}

/**
 * Meshes a voxel map, emitting only exposed faces.
 * skyVisibility(x, z) darkens open ground beneath the canopy.
 * Undersides are only built for voxels marked `raised`: seen from eye level a
 * bough without one looks hollow, while nobody ever sees beneath the ground.
 * voxels: Map "x,y,z" -> { faces, tint }
 */
export function meshVoxels(voxels, skyVisibility) {
  const solid = (x, y, z) => voxels.has(`${x},${y},${z}`);
  const builder = new QuadBuilder();
  for (const [key, voxel] of voxels) {
    const p = key.split(",").map(Number);
    for (const { key: side, n, c } of FACES) {
      if (side === "ny" && !voxel.raised) continue;
      if (solid(p[0] + n[0], p[1] + n[1], p[2] + n[2])) continue;
      builder.quad(
        c.map((o) => [p[0] + o[0], p[1] + o[1], p[2] + o[2]]),
        n,
        {
          layer: voxel.faces[side] ?? voxel.faces.all,
          tint: side === "py" || !voxel.topTintOnly ? voxel.tint : undefined,
          ao: c.map((o) => cornerOcclusion(solid, p, n, o) * skyVisibility(p[0] + o[0], p[2] + o[2])),
        }
      );
    }
  }
  return builder;
}
