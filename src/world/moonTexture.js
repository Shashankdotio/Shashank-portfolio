import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat } from "three";
import { createRandom, noise2 } from "./random";

// The near side of the moon, computed once from a fixed seed. Red and green
// hold the surface slope, blue the brightness of the ground.

const SIZE = 256;

const fbm = (x, y, octaves) => {
  let sum = 0;
  let amp = 0.5;
  let total = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise2(x, y) * amp;
    total += amp;
    amp *= 0.5;
    [x, y] = [x * 2.03 + 11.3, y * 2.03 + 5.7];
  }
  return sum / total;
};
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function createMoonTexture() {
  const rand = createRandom(1969);
  const height = new Float32Array(SIZE * SIZE);
  const ground = new Float32Array(SIZE * SIZE);
  const point = (i, j) => {
    const x = ((i + 0.5) / SIZE) * 2 - 1;
    const y = ((j + 0.5) / SIZE) * 2 - 1;
    return [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))];
  };

  for (let j = 0; j < SIZE; j++)
    for (let i = 0; i < SIZE; i++) {
      const [x, y, z] = point(i, j);
      // Unwrap toward the limb so features foreshorten as on a globe
      const k = 1 + (1 - z) * 0.45;
      const [u, v] = [x * k + 7.1, y * k + 3.4];
      // Lava seas: broad, ragged, gathered on the upper left
      const seas = smooth(0.47, 0.6, fbm(u * 1.7, v * 1.7, 5) + (0.12 * (y - x * 0.7)) * z);
      const highland = 0.74 + (fbm(u * 9, v * 9, 3) - 0.5) * 0.34;
      ground[j * SIZE + i] = highland * (1 - seas) + (0.36 + (fbm(u * 6, v * 6, 2) - 0.5) * 0.14) * seas;
      height[j * SIZE + i] = (fbm(u * 14, v * 14, 2) - 0.5) * 0.012 * (1 - seas * 0.7);
    }

  /** Stamps one crater: bowl, raised rim, bright ejecta if young. */
  const crater = (cx, cy, radius, fresh) => {
    const cz = Math.sqrt(Math.max(0, 1 - cx * cx - cy * cy));
    const reach = radius * (fresh ? 9 : 1.7);
    const lo = (c) => Math.max(0, Math.floor(((c - reach + 1) / 2) * SIZE));
    const hi = (c) => Math.min(SIZE - 1, Math.ceil(((c + reach + 1) / 2) * SIZE));
    const turn = rand() * 6.28;
    for (let j = lo(cy); j <= hi(cy); j++)
      for (let i = lo(cx); i <= hi(cx); i++) {
        const [x, y, z] = point(i, j);
        const d = Math.hypot(x - cx, y - cy, z - cz) / radius;
        const n = j * SIZE + i;
        if (d < 1.7) {
          const rim = smooth(0.72, 1, d) * smooth(1.7, 1, d);
          height[n] += (rim * 0.3 - smooth(1, 0.35, d) * 0.34) * radius;
          ground[n] += rim * 0.07 - smooth(0.9, 0.2, d) * 0.03;
        }
        if (fresh && d < 9) {
          const a = Math.atan2(y - cy, x - cx) + turn;
          const rays = smooth(0.5, 0.78, noise2(Math.cos(a) * 4 + 9, Math.sin(a) * 4 + 9)) * smooth(9, 1, d);
          ground[n] += rays * 0.2 + smooth(2.2, 0.8, d) * 0.16;
        }
      }
  };

  for (let n = 0; n < 420; n++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 0.97;
    // Many small, few large, as impacts really are
    crater(Math.cos(a) * r, Math.sin(a) * r, 0.013 + 0.1 * rand() ** 5, false);
  }
  crater(-0.14, -0.62, 0.05, true);
  crater(-0.4, 0.14, 0.034, true);
  crater(0.52, 0.3, 0.022, true);

  const data = new Uint8Array(SIZE * SIZE * 4);
  const at = (i, j) => height[Math.min(SIZE - 1, Math.max(0, j)) * SIZE + Math.min(SIZE - 1, Math.max(0, i))];
  const pack = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255);
  for (let j = 0; j < SIZE; j++)
    for (let i = 0; i < SIZE; i++) {
      const o = (j * SIZE + i) * 4;
      data[o] = pack(0.5 + ((at(i + 1, j) - at(i - 1, j)) * SIZE) / 8);
      data[o + 1] = pack(0.5 + ((at(i, j + 1) - at(i, j - 1)) * SIZE) / 8);
      data[o + 2] = pack(ground[j * SIZE + i]);
      data[o + 3] = 255;
    }
  const texture = new DataTexture(data, SIZE, SIZE, RGBAFormat);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
