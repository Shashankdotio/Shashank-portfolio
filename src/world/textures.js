import {
  DataArrayTexture,
  NearestFilter,
  NearestMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
  Color,
} from "three";
import { createRandom } from "./random";
import { spritePixel } from "../lib/sprites";

// Every surface in the world is an original 16x16 texture painted here in
// code, stacked into one texture array. One bind, no downloads, no atlas bleed.
const S = 16;
const SEED = 97;
let rand = createRandom(SEED);
const pick = (list) => list[Math.floor(rand() * list.length)];

const grid = (fill = null) =>
  Array.from({ length: S }, () => Array(S).fill(fill));

const paint = (fn) =>
  grid().map((row, y) => row.map((_, x) => fn(x, y)));

const speckle = (colors) => paint(() => pick(colors));

const PINKS = ["#f9c6db", "#f1abc9", "#e693b7", "#d67ba4", "#fbdde9"];

/** Stamps a little plus-shaped blossom. */
function blossom(g, cx, cy, petal, heart, wrap = true) {
  const put = (x, y, c) => {
    if (wrap) g[(y + S) % S][(x + S) % S] = c;
    else if (x >= 0 && y >= 0 && x < S && y < S) g[y][x] = c;
  };
  put(cx, cy, heart);
  put(cx + 1, cy, petal);
  put(cx - 1, cy, petal);
  put(cx, cy + 1, petal);
  put(cx, cy - 1, petal);
}

function grassSide() {
  const g = speckle(["#6b4a33", "#5d3f2b", "#7a563c", "#644530"]);
  for (let x = 0; x < S; x++) {
    const depth = 3 + Math.floor(rand() * 3);
    for (let y = 0; y < depth; y++)
      g[y][x] = pick(["#5f9a3c", "#548c35", "#6aa844"]);
  }
  return g;
}

function bark() {
  const cols = Array.from({ length: S }, () => rand());
  return paint((x, y) => {
    const streak = cols[x] * 0.7 + rand() * 0.3;
    if (streak > 0.78) return "#6e4a4c";
    if (streak > 0.45) return "#543438";
    if ((y + x * 3) % 11 === 0) return "#7c5658";
    return "#40262b";
  });
}

function logTop() {
  return paint((x, y) => {
    const ring = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    if (ring > 7) return "#40262b";
    return Math.floor(ring) % 2 ? "#d8a08f" : "#c48a7c";
  });
}

function leaves() {
  const g = paint(() =>
    rand() < 0.16 ? null : pick(["#7a3258", "#8f3f69", "#a94f7d", "#c46893"])
  );
  for (let i = 0; i < 13; i++)
    blossom(
      g,
      Math.floor(rand() * S),
      Math.floor(rand() * S),
      pick(PINKS),
      "#c04a80"
    );
  return g;
}

function leafFluff() {
  const g = grid();
  for (let i = 0; i < 17; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 6.6;
    blossom(
      g,
      Math.round(7.5 + Math.cos(a) * r),
      Math.round(7.5 + Math.sin(a) * r),
      pick(PINKS),
      pick(["#c04a80", "#d56c9a"]),
      false
    );
  }
  return g;
}

function hangingBlossom() {
  const g = grid();
  for (let x = 1; x < S; x += 3) {
    const length = 6 + Math.floor(rand() * 10);
    for (let y = 0; y < length; y++) {
      const c = pick(PINKS);
      g[y][x] = c;
      if (rand() < 0.62 * (1 - y / S)) g[y][Math.min(15, x + 1)] = pick(PINKS);
      if (rand() < 0.5 * (1 - y / S)) g[y][x - 1] = "#d56c9a";
    }
  }
  return g;
}

function tuft(height, density) {
  const g = grid();
  for (let x = 0; x < S; x++) {
    if (rand() > density) continue;
    const h = Math.floor(height * (0.45 + rand() * 0.55));
    let cx = x;
    for (let i = 0; i < h; i++) {
      const t = i / height;
      if (i > 3 && rand() < 0.16)
        cx = Math.max(0, Math.min(15, cx + (rand() < 0.5 ? -1 : 1)));
      g[15 - i][cx] =
        t < 0.3 ? "#3a6636" : t < 0.65 ? "#548a47" : "#79b05c";
    }
  }
  return g;
}

function flower(petal, petalDark, heart) {
  const g = grid();
  const head = [
    "..PP.PP.",
    ".PPPqPPP",
    ".PPqqqPP",
    "...qhq..",
    ".PPqqqPP",
    ".PPPqPPP",
    "..PP.PP.",
  ];
  for (let y = 7; y < S; y++) g[y][8] = y % 3 ? "#4d8a38" : "#3c702c";
  g[11][7] = g[10][6] = g[12][9] = g[11][10] = "#5fa143";
  head.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === ".") return;
      g[y + 1][x + 4] = c === "P" ? petal : c === "q" ? petalDark : heart;
    })
  );
  return g;
}

function fallenPetals() {
  const g = grid();
  for (let i = 0; i < 12; i++) {
    const x = Math.floor(rand() * 15);
    const y = Math.floor(rand() * 15);
    const c = pick(PINKS);
    g[y][x] = c;
    if (rand() < 0.8) g[y][x + 1] = c;
    if (rand() < 0.5) g[y + 1][x] = pick(PINKS);
  }
  return g;
}

const bambooStalk = () =>
  paint((x, y) => {
    if (y === 0 || y === 8) return "#33601f";
    if (y === 1 || y === 9) return "#a6d86a";
    return ["#4f8c2e", "#69ab3b", "#7fc24a", "#5d9c35"][x % 4];
  });

function bambooLeaf() {
  const g = grid();
  for (const [ox, oy, dir] of [[8, 13, 1], [7, 9, -1], [8, 5, 1], [8, 14, -1]])
    for (let i = 0; i < 8; i++) {
      const x = ox + dir * i;
      const y = oy - Math.floor(i / 2);
      if (x < 0 || x > 15 || y < 0) continue;
      g[y][x] = i > 5 ? "#8fd05a" : "#5fa53a";
      if (i > 0 && i < 6 && y < 15) g[y + 1][x] = "#4a8a2e";
    }
  return g;
}

const planks = (a, b, c, line) =>
  paint((x, y) => {
    if (y % 4 === 3) return line;
    if ((x === 3 && y < 4) || (x === 11 && y > 3 && y < 8) || (x === 6 && y > 8 && y < 12))
      return line;
    const n = rand();
    return n > 0.75 ? c : n > 0.35 ? a : b;
  });

/** Framed boards: w x h pixels in the top-left corner of the tile. */
const framed = (w, h, horizontal = true) =>
  paint((x, y) => {
    if (x >= w || y >= h) return "#5a3719";
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1)
      return pick(["#4a2c14", "#54331a", "#43270f"]);
    if (x === 1 || y === 1) return "#7a4d25";
    const along = horizontal ? y : x;
    if (along % 4 === 1) return "#8a5a2b";
    return pick(["#b97b3c", "#c68846", "#ad7035", "#cf9350"]);
  });

const metal = () =>
  paint((x, y) =>
    x === 0 || y === 0 ? "#f4efe2" : x > 12 || y > 12 ? "#8d8a86" : "#c9c4ba"
  );

const lanternSide = () =>
  paint((x, y) => {
    if (x < 2 || x > 13 || y < 2 || y > 13) return "#2f2b38";
    if (x === 7 || x === 8) return y > 4 && y < 12 ? "#fff6d2" : "#ffd27a";
    if (x < 4 || x > 11) return "#ff9d3b";
    return y % 5 === 0 ? "#ffb14d" : "#ffc766";
  });

const chain = () =>
  paint((x, y) => {
    if (x < 6 || x > 9) return null;
    const link = y % 5;
    if (link < 3) return x === 6 || x === 9 || link === 0 ? "#5b5769" : null;
    return x === 7 || x === 8 ? "#474353" : null;
  });

function waterLotus() {
  // Radial petals seen from above
  return paint((x, y) => {
    const dx = x - 7.5;
    const dy = y - 7.5;
    const r = Math.hypot(dx, dy);
    const a = Math.atan2(dy, dx);
    const edge = 5.4 + 2.2 * Math.cos(a * 8);
    if (r > edge) return null;
    if (r < 1.6) return "#ffd886";
    return r < 3.4 ? "#d56c9a" : r < 5.4 ? "#f0a3c4" : "#fbd9e6";
  });
}

const lilyPad = () =>
  paint((x, y) => {
    const dx = x - 7.5;
    const dy = y - 7.5;
    if (Math.hypot(dx, dy) > 7.4 || (Math.abs(dx) < 1.2 && dy < -1)) return null;
    return Math.abs(dx) < 0.8 || Math.abs(dy) < 0.8
      ? "#2f6b33"
      : pick(["#3f8740", "#4a9749"]);
  });

const path = () =>
  paint((x, y) =>
    rand() < 0.12
      ? "#c39b62"
      : (x + y * 2) % 9 === 0
        ? "#7d5c38"
        : pick(["#a07a4b", "#93703f", "#ab8555"])
  );

const stone = () =>
  paint((x, y) =>
    y % 8 === 7 || (x + (y > 7 ? 8 : 0)) % 16 === 0
      ? "#4a4855"
      : pick(["#73717d", "#7d7b88", "#696772", "#5f7a55"])
  );

const moss = () =>
  paint(() => (rand() < 0.22 ? pick(["#6f6d78", "#7d7b88"]) : pick(["#4d6b3a", "#43602f", "#587a42", "#3b5529"])));

const sprite = (name) => paint((x, y) => spritePixel(name, x, y));

const PAINTERS = {
  grassTop: () => speckle(["#56894a", "#4c7d40", "#5f9650", "#689f55", "#44723a"]),
  grassSide,
  dirt: () => speckle(["#6b4a33", "#5d3f2b", "#7a563c", "#533725"]),
  bark,
  logTop,
  leaves,
  leafFluff,
  hangingBlossom,
  tuft: () => tuft(11, 0.75),
  tallGrass: () => tuft(16, 0.7),
  flowerPink: () => flower("#f8bdd6", "#e06fa2", "#ffe08a"),
  flowerWhite: () => flower("#fdeaf2", "#f0a3c4", "#ffd45e"),
  flowerRed: () => flower("#e2474f", "#a82a3c", "#ffd45e"),
  fallenPetals,
  bambooStalk,
  bambooLeaf,
  planks: () => planks("#b57f4b", "#a8733f", "#c48d57", "#6d4524"),
  darkPlanks: () => planks("#6a4530", "#5d3b28", "#775038", "#3a2318"),
  chestSide: () => framed(14, 10),
  chestLid: () => framed(14, 5),
  chestTop: () => framed(14, 14),
  metal,
  lanternSide,
  chain,
  redPaint: () => speckle(["#a8383a", "#b04240", "#9c3236", "#a8383a"]),
  paper: () => speckle(["#f6ead9", "#f2e3cf", "#faf1e4"]),
  lotus: waterLotus,
  lilyPad,
  path,
  stone,
  moss,
  book: () => sprite("book"),
  pickaxe: () => sprite("pickaxe"),
  bottle: () => sprite("bottle"),
  map: () => sprite("map"),
  envelope: () => sprite("envelope"),
};

/** Texture name -> layer index in the array. */
export const LAYER = Object.fromEntries(
  Object.keys(PAINTERS).map((name, i) => [name, i])
);

export function createTextureArray() {
  // Restart the sequence, so painting again always gives the same textures
  rand = createRandom(SEED);
  const painters = Object.values(PAINTERS);
  const data = new Uint8Array(S * S * 4 * painters.length);
  const color = new Color();

  painters.forEach((painter, layer) => {
    const pixels = painter();
    // Transparent texels keep the tile's average colour so mipmaps and
    // cut-out edges never pick up a dark fringe.
    const opaque = pixels.flat().filter(Boolean);
    const fallback = opaque[Math.floor(opaque.length / 2)] ?? "#000000";
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const hex = pixels[y][x];
        const i = (layer * S * S + (S - 1 - y) * S + x) * 4;
        const rgb = color.set(hex ?? fallback).getHex(SRGBColorSpace);
        data[i] = rgb >> 16;
        data[i + 1] = (rgb >> 8) & 255;
        data[i + 2] = rgb & 255;
        data[i + 3] = hex ? 255 : 0;
      }
  });

  const texture = new DataArrayTexture(data, S, S, painters.length);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8; // keeps ground seen at a glancing angle crisp
  texture.needsUpdate = true;
  return texture;
}
