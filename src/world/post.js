import {
  DepthTexture,
  HalfFloatType,
  LinearMipmapLinearFilter,
  Matrix4,
  NoBlending,
  ShaderMaterial,
  RGBFormat,
  UnsignedInt101111Type,
  LinearFilter,
  UnsignedIntType,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { GRADE } from "./grade";
import { LAMP_COUNT } from "./materials";

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const pass = (fragmentShader, uniforms, options) =>
  new ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: NoBlending, ...options });

/**
 * Low-resolution "air" pass. Everything that depends on scene depth happens in
 * one go: rgb is light scattered toward the camera, a is ambient occlusion.
 */
const airPass = (look) =>
  pass(
    /* glsl */ `
      #define PI 3.14159265
      uniform highp sampler2D tDepth;
      uniform mat4 uCamWorld;
      uniform mat4 uProj;
      uniform vec2 uTexel;
      uniform float uTime;
      uniform int uSlices;
      uniform int uAoSteps;
      uniform int uMarch;
      uniform float uShafts;
      uniform vec4 uLamps[${LAMP_COUNT}];
      uniform vec3 uLampColor;
      uniform vec3 uMoonlight;
      uniform vec3 uMoonRay;
      uniform vec3 uFog;
      uniform vec3 uMoonOnScreen; // uv, and whether it is ahead of us
      uniform highp sampler2DShadow uMoonShadow;
      uniform mat4 uMoonMatrix;
      varying vec2 vUv;

      // Closed-form unprojection (uProj carries the frame's off-centre shift)
      vec3 viewAt(vec2 uv) {
        float z = uProj[3][2] / (1.0 - 2.0 * texture2D(tDepth, uv).r - uProj[2][2]);
        return vec3((1.0 - 2.0 * uv - vec2(uProj[2][0], uProj[2][1])) * z / vec2(uProj[0][0], uProj[1][1]), z);
      }
      float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

      // Ground-truth ambient occlusion: per slice, find how high the horizon
      // rises on each side and integrate the sky left between them
      float occlusion(vec3 P, float noise) {
        vec3 r = viewAt(vUv + vec2(uTexel.x, 0.0)) - P, l = P - viewAt(vUv - vec2(uTexel.x, 0.0));
        vec3 u = viewAt(vUv + vec2(0.0, uTexel.y)) - P, d = P - viewAt(vUv - vec2(0.0, uTexel.y));
        vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
        vec3 V = -normalize(P);
        const float radius = 0.85;
        float reach = min(radius * uProj[1][1] * 0.5 / -P.z, 0.16);
        float aspect = uTexel.x / uTexel.y;
        float sum = 0.0;
        for (int s = 0; s < uSlices; s++) {
          float phi = (float(s) + noise) * PI / float(uSlices);
          vec2 dir = vec2(cos(phi), sin(phi));
          vec3 dv = vec3(dir, 0.0);
          vec3 axis = normalize(cross(dv, V));
          vec3 pn = N - axis * dot(N, axis);
          float len = max(length(pn), 1e-4);
          float cosN = clamp(dot(pn, V) / len, 0.0, 1.0);
          float n = sign(dot(dv - V * dot(dv, V), pn)) * acos(cosN);
          float arc = 0.0;
          for (int k = 0; k < 2; k++) {
            float side = k == 0 ? -1.0 : 1.0;
            float low = cos(n + side * PI * 0.5);
            float horizon = low;
            for (int j = 0; j < uAoSteps; j++) {
              float t = (float(j) + fract(noise * 7.13 + 0.35)) / float(uAoSteps);
              vec2 uv = vUv + side * dir * vec2(aspect, 1.0) * (t * t * reach + uTexel.y * 1.3);
              vec3 D = viewAt(uv) - P;
              float dist = length(D);
              horizon = max(horizon, mix(low, dot(D / dist, V), clamp(1.6 - dist / radius * 1.6, 0.0, 1.0)));
            }
            float h = n + clamp(side * acos(clamp(horizon, -1.0, 1.0)) - n, -PI * 0.5, PI * 0.5);
            arc += 0.25 * (-cos(2.0 * h - n) + cosN + 2.0 * h * sin(n));
          }
          sum += len * arc;
        }
        return clamp(sum / float(uSlices), 0.0, 1.0);
      }

      float mist(vec3 p) {
        vec2 q = p.xz * 0.23 + vec2(uTime * 0.035, uTime * 0.012);
        float n = sin(q.x * 1.7 + sin(q.y * 1.3 + 1.0) * 1.4) * sin(q.y * 1.9 + sin(q.x * 0.9) * 1.2) * 0.5 + 0.5;
        // Pools over water and low ground, thickening into the woods
        float pool = exp(-max(p.y + 0.2, 0.0) * 1.15) * (0.25 + n) * smoothstep(3.0, -10.0, p.z);
        return 0.42 + pool * 2.2;
      }

      void main() {
        float raw = texture2D(tDepth, vUv).r;
        vec3 P = viewAt(vUv);
        float noise = ign(gl_FragCoord.xy);
        float ao = raw < 1.0 ? occlusion(P, noise) : 1.0;
        ao = mix(ao, 1.0, smoothstep(16.0, 30.0, -P.z));

        vec3 eye = uCamWorld[3].xyz;
        vec3 ray = (uCamWorld * vec4(P, 0.0)).xyz;
        float far = min(length(ray), 46.0);
        ray = normalize(ray);

        // Lantern haze has an exact integral along the ray: no marching needed
        float haze = 0.0;
        for (int i = 0; i < 6; i++) {
          vec3 q = eye - uLamps[i].xyz;
          float b = -dot(q, ray);
          float d = sqrt(max(dot(q, q) - b * b, 0.03));
          haze += uLamps[i].w * max((atan((far - b) / d) + atan(b / d)) / d - 0.22, 0.0);
        }

        // Moonlight has to be marched: the canopy decides where it gets through
        float shafts = 0.0, veil = 0.0;
        float stride = (min(far, 34.0) - 1.5) / float(uMarch);
        for (int i = 0; i < uMarch; i++) {
          vec3 p = eye + ray * (1.5 + (float(i) + noise) * stride);
          vec3 s = (uMoonMatrix * vec4(p, 1.0)).xyz;
          // Without shafts, assume the share of moonlight the canopy lets by, so
          // the air is just as thick at every quality
          float lit = uShafts > 0.5 ? texture(uMoonShadow, vec3(s.xy, s.z - 0.001)) : 0.25;
          float m = mist(p);
          // Beams only read as beams against a dark backdrop: gather them over
          // the pond clearing, not along the whole line of sight
          float clearing = smoothstep(-17.0, -9.0, p.z) * smoothstep(5.0, 0.0, p.z);
          shafts += lit * (0.12 + clearing) * (0.6 + 0.4 * m) * smoothstep(9.5, 4.0, p.y);
          veil += m - 0.42;
        }
        float toward = dot(ray, uMoonRay);
        float phase = 0.35 + 1.1 * pow(max(toward * 0.5 + 0.5, 0.0), 5.0);

        // Rays fanning out from the moon itself: walk toward it across the
        // screen and count how much of the way is open sky. Branches in the
        // path carve the fan into separate beams.
        float fan = 0.0;
        if (uShafts > 0.5 && uMoonOnScreen.z > 0.5) {
          vec2 aspect = vec2(uTexel.y / uTexel.x, 1.0);
          vec2 path = uMoonOnScreen.xy - vUv;
          float away = length(path * aspect);
          if (away < 0.62) {
            for (int i = 0; i < 12; i++) {
              vec2 q = vUv + path * (float(i) + noise) / 12.0;
              float open = step(1.0, texture2D(tDepth, q).r);
              fan += open * exp(-length((uMoonOnScreen.xy - q) * aspect) * 9.0);
            }
            float fade = 1.0 - away / 0.62;
            // Spill over what stands in front; leave the disc itself clear
            fan *= fade * fade / 12.0 * (raw < 1.0 ? 1.0 : 0.22);
          }
        }

        vec3 air = uLampColor * haze * 0.0085
          + uMoonlight * (pow(shafts * stride * 0.105, 2.0) * phase * 0.62 + fan * 0.58)
          + uFog * veil * stride * 0.0075;
        gl_FragColor = vec4(air, ao);
      }
    `,
    {
      ...look.uniforms,
      tDepth: { value: null },
      uProj: { value: new Matrix4() },
      uCamWorld: { value: new Matrix4() },
      uTexel: { value: new Vector2() },
      uSlices: { value: 2 },
      uAoSteps: { value: 3 },
      uMarch: { value: 14 },
      uShafts: { value: 1 },
      uMoonOnScreen: { value: new Vector3() },
    }
  );

/** Edge-aware blur that hides the low-resolution noise, plus the bloom gather. */
const BLOOM_LEVELS = 5;
const smoothPass = () =>
  pass(
    /* glsl */ `
      uniform sampler2D tAir;
      uniform sampler2D tBright;
      uniform vec2 uBrightTexel;
      uniform highp sampler2D tDepth;
      uniform vec2 uTexel;
      uniform vec2 uClip;
      varying vec2 vUv;
      float linear(vec2 uv) {
        float z = texture2D(tDepth, uv).r * 2.0 - 1.0;
        return 2.0 * uClip.x * uClip.y / (uClip.y + uClip.x - z * (uClip.y - uClip.x));
      }
      void main() {
        float here = linear(vUv);
        vec4 sum = vec4(0.0);
        float total = 0.0;
        for (int y = -2; y <= 1; y++)
          for (int x = -2; x <= 1; x++) {
            vec2 uv = vUv + (vec2(float(x), float(y)) + 0.5) * uTexel;
            float w = exp(-abs(linear(uv) - here) / (0.04 * here + 0.05)) + 0.001;
            sum += texture2D(tAir, uv) * w;
            total += w;
          }
        vec4 air = sum / total;

        vec3 bloom = vec3(0.0);
        float strength = 1.0;
        for (int i = 0; i < ${BLOOM_LEVELS}; i++) {
          float lod = float(i);
          vec2 o = uBrightTexel * exp2(lod);
          vec3 c = textureLod(tBright, vUv, lod).rgb * 2.0;
          c += textureLod(tBright, vUv + o, lod).rgb + textureLod(tBright, vUv - o, lod).rgb;
          c += textureLod(tBright, vUv + vec2(o.x, -o.y), lod).rgb + textureLod(tBright, vUv + vec2(-o.x, o.y), lod).rgb;
          bloom += c / 6.0 * strength;
          strength *= 0.84;
        }
        gl_FragColor = vec4(air.rgb + bloom * 0.12, air.a);
      }
    `,
    { tAir: { value: null }, tBright: { value: null }, tDepth: { value: null }, uTexel: { value: new Vector2() }, uBrightTexel: { value: new Vector2() }, uClip: { value: new Vector2(0.1, 90) } }
  );

/**
 * Light sources and highlights at quarter resolution. Hardware mipmaps then
 * give every wider blur for free, where a classic bloom needs a pass for each.
 */
const brightPass = () =>
  pass(
    /* glsl */ `
      uniform sampler2D tScene;
      uniform vec2 uTexel;
      varying vec2 vUv;
      void main() {
        vec3 sum = vec3(0.0);
        for (int y = 0; y < 4; y++)
          for (int x = 0; x < 4; x++) {
            if ((x == 0 || x == 3) && (y == 0 || y == 3)) continue;
            vec3 c = min(texture2D(tScene, vUv + (vec2(float(x), float(y)) - 1.5) * 2.0 * uTexel).rgb, 12.0);
            float peak = max(c.r, max(c.g, c.b));
            sum += c * smoothstep(0.35, 1.5, peak) / (1.0 + peak * 0.22);
          }
        gl_FragColor = vec4(sum / 12.0, 1.0);
      }
    `,
    { tScene: { value: null }, uTexel: { value: new Vector2() } }
  );

/** Softens the foreground layer into large, round, out-of-focus shapes. */
const defocusPass = () =>
  pass(
    /* glsl */ `
      uniform sampler2D tNear;
      uniform vec2 uTexel;
      varying vec2 vUv;
      void main() {
        vec4 sum = vec4(0.0);
        for (int i = 0; i < 28; i++) {
          float r = sqrt((float(i) + 0.5) / 28.0) * 6.5;
          float a = float(i) * 2.39996;
          sum += texture2D(tNear, vUv + vec2(cos(a), sin(a)) * r * uTexel);
        }
        gl_FragColor = sum / 28.0; // colour stays premultiplied by coverage
      }
    `,
    { tNear: { value: null }, uTexel: { value: new Vector2() } }
  );

const finalPass = () =>
  pass(
    /* glsl */ `
      uniform sampler2D tScene;
      uniform highp sampler2D tDepth;
      uniform sampler2D tAir;
      uniform sampler2D tNear;
      uniform float uNear;
      uniform vec2 uTexel;
      varying vec2 vUv;
      ${GRADE}
      vec3 at(vec2 o) { return min(texture2D(tScene, vUv + o * uTexel).rgb, 8.0); }
      float tone(vec3 c) { float l = dot(c, vec3(0.299, 0.587, 0.114)); return sqrt(l / (1.0 + l)); }
      // 1 / distance: straight across flat surfaces, broken at silhouettes
      float near(vec2 o) { return 1.0 - texture2D(tDepth, vUv + o * uTexel).r; }
      /**
       * FXAA, but only along silhouettes. Everywhere else a pixel passes through
       * untouched, so the blocks' own textures keep their hard texel edges.
       */
      vec3 antialiased() {
        vec3 mid = at(vec2(0.0));
        float d = near(vec2(0.0));
        float l = near(vec2(-1.0, 0.0)), r = near(vec2(1.0, 0.0)), b = near(vec2(0.0, -1.0)), t = near(vec2(0.0, 1.0));
        float bend = max(abs(l + r - 2.0 * d), abs(b + t - 2.0 * d));
        if (bend < max(d, 0.0004) * 0.012) return mid;

        float nw = tone(at(vec2(-1.0, 1.0))), ne = tone(at(vec2(1.0, 1.0)));
        float sw = tone(at(vec2(-1.0, -1.0))), se = tone(at(vec2(1.0, -1.0)));
        float m = tone(mid);
        float lo = min(m, min(min(nw, ne), min(sw, se))), hi = max(m, max(max(nw, ne), max(sw, se)));
        if (hi - lo < max(0.03, hi * 0.11)) return mid;
        vec2 dir = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
        float scale = 1.0 / (min(abs(dir.x), abs(dir.y)) + max((nw + ne + sw + se) * 0.03, 0.008));
        dir = clamp(dir * scale, -3.0, 3.0);
        return 0.5 * (at(dir * -0.1667) + at(dir * 0.1667));
      }
      void main() {
        vec3 c = antialiased();
        vec4 air = texture2D(tAir, vUv);
        // Occlusion belongs to ambient light, so let it fade where lamps are strong
        float lit = smoothstep(0.12, 0.9, max(c.r, c.g));
        c *= mix(pow(air.a, 1.15), 1.0, lit * 0.6);
        c += air.rgb;
        vec4 front = texture2D(tNear, vUv) * uNear;
        c = c * (1.0 - front.a) + front.rgb;
        c = grade(c);
        vec2 v = (vUv - vec2(0.5, 0.47)) * vec2(1.0, 0.92);
        c *= 1.0 - smoothstep(0.36, 0.9, length(v)) * 0.34;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        // Half a step of noise keeps the night sky from banding
        gl_FragColor.rgb += (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) - 0.5) / 255.0;
      }
    `,
    {
      tScene: { value: null },
      tDepth: { value: null },
      tAir: { value: null },
      tNear: { value: null },
      uNear: { value: 1 },
      uTexel: { value: new Vector2() },
    }
  );

/** Objects on this layer sit right in front of the lens and are never in focus. */
export const NEAR_LAYER = 1;

/**
 * scene (HDR) -> bright + air -> smooth -> grade -> screen, with the foreground
 * layer drawn small, defocused and laid over the top.
 */
export function createPost(look) {
  const target = (options) => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false, ...options });
  // 32-bit HDR where alpha isn't needed: half the bandwidth of half-float
  const compact = { format: RGBFormat, type: UnsignedInt101111Type };
  const scene = target({
    ...compact,
    depthBuffer: true,
    depthTexture: new DepthTexture(1, 1, UnsignedIntType),
  });
  const air = target();
  const smooth = target();
  const bright = target({ ...compact, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
  const near = target({ depthBuffer: true });
  const soft = target();
  const materials = {
    air: airPass(look),
    smooth: smoothPass(),
    bright: brightPass(),
    defocus: defocusPass(),
    final: finalPass(),
  };
  const quad = new FullScreenQuad();
  const size = new Vector2();
  const known = new Vector2();
  const moon = new Vector3();
  let knownAir = 0;

  const resize = (gl, airPixels) => {
    gl.getDrawingBufferSize(size);
    if (size.equals(known) && airPixels === knownAir) return;
    known.copy(size);
    knownAir = airPixels;
    scene.setSize(size.x, size.y);
    // Soft effects get a fixed pixel budget; dense screens don't need more
    const s = Math.min(0.5, Math.sqrt(airPixels / (size.x * size.y)));
    const [w, h] = [Math.ceil(size.x * s), Math.ceil(size.y * s)];
    air.setSize(w, h);
    smooth.setSize(w, h);
    bright.setSize(size.x >> 2, size.y >> 2);
    const n = Math.min(0.25, 300 / size.y);
    near.setSize(Math.ceil(size.x * n), Math.ceil(size.y * n));
    soft.setSize(near.width, near.height);
  };

  const draw = (gl, material, to) => {
    quad.material = material;
    gl.setRenderTarget(to);
    quad.render(gl);
  };

  return {
    /** Every full-screen shader, so they can be compiled ahead of time. */
    materials: Object.values(materials),
    /** The target the garden is drawn into: compiling needs its format. */
    scene,
    /** Waits for the GPU to finish everything sent so far. */
    sync(gl) {
      gl.readRenderTargetPixels(soft, 0, 0, 1, 1, new Uint16Array(4));
    },
    /** `foreground` fades the out-of-focus layer, 0..1. */
    render(gl, world, camera, budget, foreground = 1) {
      resize(gl, budget.airPixels);
      const autoClear = gl.autoClear;
      gl.setRenderTarget(scene);
      gl.clear();
      gl.render(world, camera);
      gl.autoClear = false;

      const a = materials.air.uniforms;
      a.tDepth.value = scene.depthTexture;
      a.uProj.value.copy(camera.projectionMatrix);
      a.uCamWorld.value.copy(camera.matrixWorld);
      a.uTexel.value.set(1 / air.width, 1 / air.height);
      a.uSlices.value = budget.aoSlices;
      a.uAoSteps.value = budget.aoSteps;
      a.uMarch.value = budget.marchSteps;
      a.uShafts.value = budget.shafts ? 1 : 0;
      moon.copy(look.uniforms.uMoonDir.value).multiplyScalar(60).add(camera.position).project(camera);
      a.uMoonOnScreen.value.set(moon.x * 0.5 + 0.5, moon.y * 0.5 + 0.5, moon.z < 1 ? 1 : 0);
      draw(gl, materials.air, air);

      const b = materials.bright.uniforms;
      b.tScene.value = scene.texture;
      b.uTexel.value.set(1 / scene.width, 1 / scene.height);
      draw(gl, materials.bright, bright);

      const s = materials.smooth.uniforms;
      s.tAir.value = air.texture;
      s.tBright.value = bright.texture;
      s.tDepth.value = scene.depthTexture;
      s.uTexel.value.copy(a.uTexel.value);
      s.uBrightTexel.value.set(1 / bright.width, 1 / bright.height);
      draw(gl, materials.smooth, smooth);

      if (foreground > 0.01) {
        gl.setRenderTarget(near);
        gl.setClearAlpha(0);
        gl.clear();
        gl.setClearAlpha(1);
        camera.layers.set(NEAR_LAYER);
        gl.render(world, camera);
        camera.layers.set(0);
        const n = materials.defocus.uniforms;
        n.tNear.value = near.texture;
        n.uTexel.value.set(1 / near.width, 1 / near.height);
        draw(gl, materials.defocus, soft);
      }

      const f = materials.final.uniforms;
      f.tDepth.value = scene.depthTexture;
      f.tNear.value = soft.texture;
      f.uNear.value = foreground > 0.01 ? foreground : 0;
      f.tScene.value = scene.texture;
      f.tAir.value = smooth.texture;
      f.uTexel.value.set(1 / scene.width, 1 / scene.height);
      draw(gl, materials.final, null);
      gl.autoClear = autoClear;
    },
    dispose() {
      scene.depthTexture.dispose();
      [scene, air, smooth, bright, near, soft].forEach((t) => t.dispose());
      Object.values(materials).forEach((m) => m.dispose());
      quad.dispose();
    },
  };
}
