// Pixel art for the loading screen's grass block and backdrop, and for the
// credits sign. Small and free
// of three.js, because it has to appear before anything else has loaded.
const S = 16;
const GRASS = ["#5f9650", "#56894a", "#689f55", "#4c7d40", "#73ab5e"];
const OAK = ["#b98a50", "#b0824a", "#c09358", "#a97b45"];
const DIRT = ["#6b4a33", "#5d3f2b", "#7a563c", "#533725", "#644530"];

function randomFrom(seed) {
  let a = seed;
  return () => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    return a / 4294967296;
  };
}

function paint(seed, color) {
  const rand = randomFrom(seed);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d");
  for (let x = 0; x < S; x++) {
    const depth = 3 + Math.floor(rand() * 3);
    for (let y = 0; y < S; y++) {
      ctx.fillStyle = color(pick, y, depth);
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return `url(${canvas.toDataURL()})`;
}

export const createBlockArt = () => ({
  "--block-top": paint(7, (pick) => pick(GRASS)),
  "--block-side": paint(21, (pick, y, depth) => pick(y < depth ? GRASS : DIRT)),
  "--block-dirt": paint(42, (pick) => pick(DIRT)),
});

/** Oak planks, for the credits sign. */
export const createPlankArt = () => ({
  "--planks": paint(63, (pick, y) => (y % 8 === 7 ? "#7b5529" : pick(OAK))),
});
