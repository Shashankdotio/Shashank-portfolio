import { CanvasTexture, NearestFilter, SRGBColorSpace } from "three";
import { QuadBuilder, linear, px } from "../geometry";

// Block models for the interactive objects, measured in Minecraft pixels
// (16 to a block). Origin is centred on the ground; the front faces +z.

const once = (fn) => {
  let value;
  return () => (value ??= fn());
};

/** Clickable bounds per object, in blocks: [width, height, depth, base]. */
const CHEST_BOX = [0.92, 0.98, 0.92];
export const HOTSPOT_BOXES = {
  about: CHEST_BOX,
  skills: CHEST_BOX,
  experience: CHEST_BOX,
  projects: CHEST_BOX,
  resume: [0.7, 1.55, 0.9],
  contact: [1.5, 0.84, 0.2, 0.47], // the board, not its posts
};

/** Pale, slightly self-lit wood so painted names stay legible at night. */
const PLATE = { tint: [1.45, 1.5, 1.6], glow: 0.22 };

export const CHEST_HINGE = px(0, 9.5, -7);

export const chestBody = once(() => {
  const b = new QuadBuilder();
  b.box(px(-7, 0, -7), px(7, 10, 7), { all: "chestSide", py: false, ny: false });
  // Rim
  for (const [from, to] of [
    [[-7, 9, 6], [7, 10, 7]],
    [[-7, 9, -7], [7, 10, -6]],
    [[-7, 9, -6], [-6, 10, 6]],
    [[6, 9, -6], [7, 10, 6]],
  ])
    b.box(px(...from), px(...to), { py: "darkPlanks" });
  // Inside: glowing treasure light over dark boards
  const gold = linear("#ffc25e");
  b.quad([px(-6, 5, 6), px(6, 5, 6), px(6, 5, -6), px(-6, 5, -6)], [0, 1, 0], { layer: "paper", tint: gold, glow: 1.6 });
  const wall = { layer: "planks", glow: 0.5 };
  b.quad([px(-6, 5, -6), px(6, 5, -6), px(6, 10, -6), px(-6, 10, -6)], [0, 0, 1], wall);
  b.quad([px(-6, 5, 6), px(-6, 5, -6), px(-6, 10, -6), px(-6, 10, 6)], [1, 0, 0], wall);
  b.quad([px(6, 5, -6), px(6, 5, 6), px(6, 10, 6), px(6, 10, -6)], [-1, 0, 0], wall);
  // Name plate
  b.box(px(-6, 1.5, 7), px(6, 6.5, 7.7), { all: "planks", nz: false }, PLATE);
  return b.build();
});

/** Lid, relative to its hinge. */
export const chestLid = once(() => {
  const b = new QuadBuilder();
  b.box(px(-7, 0.5, 0), px(7, 5, 14), { all: "chestLid", py: "chestTop", ny: false });
  b.quad([px(-7, 0.5, 0), px(7, 0.5, 0), px(7, 0.5, 14), px(-7, 0.5, 14)], [0, -1, 0], { layer: "darkPlanks" });
  b.box(px(-1, -2, 14), px(1, 2, 15), { all: "metal", nz: false }, { fit: true });
  return b.build();
});

export const chestHull = once(() => hull([[[-7, 0, -7], [7, 14.5, 7]]], 0.8));

export const MAILBOX_HINGE = px(0, 14, 7);

export const mailboxBody = once(() => {
  const b = new QuadBuilder();
  b.box(px(-1.5, 0, -1.5), px(1.5, 14, 1.5), { all: "darkPlanks", ny: false });
  b.box(px(-4.5, 14, -7), px(4.5, 22, 7), { all: "redPaint", pz: false });
  b.box(px(-3.5, 22, -7), px(3.5, 23.5, 7), { all: "redPaint", ny: false });
  // Dark interior
  b.quad([px(-4.5, 14, 6), px(4.5, 14, 6), px(4.5, 22, 6), px(-4.5, 22, 6)], [0, 0, 1], { layer: "darkPlanks", tint: [0.25, 0.2, 0.25], glow: 0.12 });
  // Raised flag
  b.box(px(4.5, 17, 1), px(5.3, 26, 2.4), { all: "metal" }, { fit: true });
  b.box(px(4.5, 23, -2.5), px(5.3, 26, 2.4), { all: "metal" }, { fit: true, tint: linear("#ffcf6b") });
  // Name plate hung on the post
  b.box(px(-6, 6, 1.5), px(6, 11, 2.4), { all: "planks" }, PLATE);
  return b.build();
});

export const mailboxDoor = once(() => {
  const b = new QuadBuilder();
  b.box(px(-4.5, 0, 0), px(4.5, 8, 0.8), { all: "redPaint" }, { tint: [1.15, 1.1, 1.1] });
  b.box(px(-1, 5.6, 0.8), px(1, 6.8, 1.6), { all: "metal" }, { fit: true });
  return b.build();
});

export const mailboxHull = once(() =>
  hull([[[-4.5, 14, -7], [4.5, 23.5, 7.8]], [[-6, 6, 1.5], [6, 11, 2.4]]], 0.7)
);

export const signBoard = once(() => {
  const b = new QuadBuilder();
  for (const x of [-9, 7]) b.box(px(x, 0, -1), px(x + 2, 21, 1), { all: "darkPlanks", ny: false });
  b.box(px(-11.5, 9, 1), px(11.5, 19.5, 2.4), { all: "planks" }, PLATE);
  b.box(px(-12, 19.5, 0.6), px(12, 20.7, 2.8), { all: "darkPlanks" });
  b.box(px(-12, 7.8, 0.6), px(12, 9, 2.8), { all: "darkPlanks" });
  return b.build();
});

export const signHull = once(() => hull([[[-12, 7.8, -1], [12, 20.7, 2.8]]], 0.7));

function hull(boxes, grow) {
  const b = new QuadBuilder();
  for (const [from, to] of boxes)
    b.box(px(...from.map((v) => v - grow)), px(...to.map((v) => v + grow)), { all: "paper" });
  return b.build();
}

/** A 16px sprite given a pixel of thickness, like a dropped item. */
export function itemGeometry(layer) {
  const b = new QuadBuilder();
  const s = 0.5;
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * 0.018;
    b.quad([[-s, -s, z], [s, -s, z], [s, s, z], [-s, s, z]], [0, 0, 1], {
      layer,
      glow: 0.35,
      tint: i === 0 || i === 3 ? [1, 1, 1] : [0.7, 0.7, 0.7],
    });
  }
  return b.build();
}

/** Painted lettering for signs and name plates. */
export function createLabelTexture(text, onReady) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = NearestFilter;
  texture.anisotropy = 4;
  const draw = () => {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, 256, 96);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let size = 70;
    do ctx.font = `600 ${size}px "Pixelify Sans", monospace`;
    while (ctx.measureText(text).width > 240 && --size > 20);
    ctx.fillStyle = "#1c0c04";
    ctx.fillText(text, 128, 50);
    texture.needsUpdate = true;
  };
  draw();
  document.fonts?.load('600 40px "Pixelify Sans"').then(() => {
    draw();
    onReady?.();
  });
  return texture;
}
