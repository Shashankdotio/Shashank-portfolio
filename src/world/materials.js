import {
  AdditiveBlending,
  BackSide,
  Color,
  DataTexture,
  DoubleSide,
  FrontSide,
  LinearFilter,
  Matrix4,
  RedFormat,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
} from "three";
import { buildDepthMap, LAMP_RANGE, WATER_AREA } from "./gardenData";
import { createMoonTexture } from "./moonTexture";
import { createTextureArray, LAYER } from "./textures";

export const LAMP_COUNT = 8;
/** How many lamps, nearest first, may cast shadows. */
export const SHADOW_LAMPS = 4;

export const PALETTE = {
  zenith: "#070b1f",
  horizon: "#2c2a58",
  skylight: "#5a69b8",
  bounce: "#4a4a35",
  moonlight: "#93a9ff",
  lamp: "#ffa552",
};

/**
 * The chests face the visitor, away from the moon and most lanterns. This is
 * the lantern light that would reach them back off the ground in front: soft,
 * warm, stronger near a lantern. Raise the numbers gently; 0 switches it off.
 */
export const CHEST_LIGHT = {
  color: "#ffbe85",
  strength: 0.13, // on the front and lid, wherever the chest stands
  nearLanterns: 0.08, // extra, in proportion to the lanterns close by
  shadow: 0.7, // how dark the ground gets where a chest touches it
};

// How each surface answers light: [gloss, translucency, relief]
const SURFACE = {
  leaves: [0.12, 0.7, 0.3],
  leafFluff: [0.1, 1, 0],
  hangingBlossom: [0.1, 1, 0],
  tuft: [0.16, 0.6, 0],
  tallGrass: [0.2, 0.65, 0],
  flowerPink: [0.12, 0.9, 0],
  flowerWhite: [0.12, 0.9, 0],
  flowerRed: [0.12, 0.7, 0],
  bambooLeaf: [0.25, 0.6, 0],
  bambooStalk: [0.5, 0, 0.3],
  lilyPad: [0.55, 0.25, 0.3],
  grassTop: [0.06, 0, 0.7],
  grassSide: [0.04, 0, 0.8],
  dirt: [0.03, 0, 0.9],
  path: [0.1, 0, 0.9],
  stone: [0.32, 0, 1],
  moss: [0.05, 0, 0.9],
  bark: [0.12, 0, 1],
  logTop: [0.12, 0, 0.6],
  planks: [0.28, 0, 0.6],
  darkPlanks: [0.24, 0, 0.6],
  chestSide: [0.36, 0, 0.7],
  chestLid: [0.36, 0, 0.7],
  chestTop: [0.36, 0, 0.7],
  metal: [0.85, 0, 0.3],
  redPaint: [0.5, 0, 0.25],
  paper: [0.15, 0.5, 0],
  lotus: [0.2, 0.7, 0],
};

/**
 * Everything the garden's materials share: one write per frame drives them all.
 * `shadows` only sets how finely shadows are sampled. Nothing about the light,
 * the colours or the fog may depend on the quality preset.
 */
export function createLook({ shadows }) {
  const surface = Array.from({ length: Object.keys(LAYER).length }, () => new Vector3(0.1, 0, 0.3));
  for (const [name, v] of Object.entries(SURFACE)) surface[LAYER[name]].set(...v);
  const moon = new Color(PALETTE.moonlight);

  return {
    defines: { SURFACES: surface.length, MOON_TAPS: shadows.moonTaps },
    uniforms: {
      uMap: { value: createTextureArray() },
      uTime: { value: 0 },
      uWind: { value: 1 },
      uFlame: { value: 1 }, // shared flicker for pre-lit plants
      uCubeLod: { value: Math.log2(shadows.lampSize / 256) },
      uLamps: { value: Array.from({ length: LAMP_COUNT }, () => new Vector4()) },
      uLampColor: { value: new Color(PALETTE.lamp) },
      uSurface: { value: surface },
      uSkylight: { value: new Color(PALETTE.skylight) },
      uBounce: { value: new Color(PALETTE.bounce) },
      uMoonlight: { value: moon },
      uFog: { value: new Color(PALETTE.horizon) },
      uZenith: { value: new Color(PALETTE.zenith) },
      uMoonDir: { value: new Vector3() }, // the disc, set per layout
      uMoonRadius: { value: 0.038 }, // half its width, in radians
      uMoonRay: { value: new Vector3(0, 1, 0) }, // where its light comes from
      uMoonShadow: { value: null },
      uMoonMatrix: { value: new Matrix4() },
      uLampCube0: { value: null },
      uLampCube1: { value: null },
      uLampCube2: { value: null },
      uLampCube3: { value: null },
    },
  };
}

const LAMP_LIGHT = /* glsl */ `
  uniform vec4 uLamps[${LAMP_COUNT}];
  float lampFalloff(float d2) {
    float edge = max(1.0 - d2 / ${(LAMP_RANGE * LAMP_RANGE).toFixed(1)}, 0.0);
    return edge * edge / (1.0 + 0.36 * d2);
  }
  float lampLight(vec3 p, vec3 n, float wrap) {
    float sum = 0.0;
    for (int i = 0; i < ${LAMP_COUNT}; i++) {
      vec3 d = uLamps[i].xyz - p;
      float d2 = dot(d, d);
      sum += uLamps[i].w * lampFalloff(d2) * mix(max(dot(n, d) * inversesqrt(d2 + 0.01), 0.0), 1.0, wrap);
    }
    return sum;
  }
`;

const DEPTH_FOG = /* glsl */ `
  float depthFog(vec3 p) {
    float back = smoothstep(-6.0, -34.0, p.z);
    float side = smoothstep(13.0, 28.0, abs(p.x)) * 0.5;
    float low = exp(-max(p.y, 0.0) * 0.35) * 0.3 * smoothstep(-5.0, -16.0, p.z);
    return clamp(back * 0.92 + side + low, 0.0, 0.96);
  }
`;

const MOON_SHADOW = /* glsl */ `
  uniform highp sampler2DShadow uMoonShadow;
  uniform mat4 uMoonMatrix;
  float moonTap(vec3 p) {
    vec3 s = (uMoonMatrix * vec4(p, 1.0)).xyz;
    if (min(min(s.x, s.y), min(1.0 - s.x, 1.0 - s.y)) < 0.0) return 1.0;
    return texture(uMoonShadow, vec3(s.xy, s.z - 0.0012));
  }
`;

/**
 * Shadowed lantern and moon light at a point. Solid surfaces run it per pixel.
 * One-off cut-outs (bamboo, lilies) run it per vertex. The thousands of leaves
 * and plants skip it: their light is baked per instance in gardenData.js.
 */
const LIGHTING = /* glsl */ `
  ${LAMP_LIGHT}
  ${MOON_SHADOW}
  uniform vec3 uMoonRay;
    float moonlight(vec3 p, vec3 n) {
      vec3 lifted = p + n * 0.06 + uMoonRay * 0.05;
      float sum = 0.0;
      for (int i = 0; i < MOON_TAPS; i++) {
        float a = float(i) * 2.399 + 0.6;
        float r = sqrt((float(i) + 0.5) / float(MOON_TAPS)) * 0.17;
        sum += moonTap(lifted + vec3(cos(a) * r, 0.0, sin(a) * r));
      }
      return sum / float(MOON_TAPS);
    }
    uniform float uCubeLod;
    uniform samplerCube uLampCube0;
    uniform samplerCube uLampCube1;
    uniform samplerCube uLampCube2;
    uniform samplerCube uLampCube3;
    // Variance shadows: softer the further the shadow falls from its caster
    float lampShadow(int i, vec3 toLamp, float dist) {
      if (i >= ${SHADOW_LAMPS}) return 1.0;
      vec3 dir = -toLamp;
      float lod = max(clamp(dist * 0.42, 0.6, 3.2) + uCubeLod, 0.0);
      vec2 m;
      if (i == 0) m = textureLod(uLampCube0, dir, lod).xy;
      else if (i == 1) m = textureLod(uLampCube1, dir, lod).xy;
      else if (i == 2) m = textureLod(uLampCube2, dir, lod).xy;
      else m = textureLod(uLampCube3, dir, lod).xy;
      float here = 1.0 - dist / ${LAMP_RANGE.toFixed(1)} + 0.006;
      if (here >= m.x) return 1.0;
      float variance = max(m.y - m.x * m.x, 0.00002);
      float d = m.x - here;
      return smoothstep(0.22, 1.0, variance / (variance + d * d));
    }
  // x direct, y shining through from behind, z unshadowed bounce, w highlight
  vec4 lanterns(vec3 p, vec3 N, vec3 V, float wrap, float gloss) {
    vec4 sum = vec4(0.0);
    float power = mix(6.0, 110.0, gloss * gloss);
    for (int i = 0; i < ${LAMP_COUNT}; i++) {
      vec3 d = uLamps[i].xyz - p;
      float d2 = dot(d, d);
      float reach = uLamps[i].w * lampFalloff(d2);
      if (reach < 0.004) continue;
      float dist = sqrt(d2);
      vec3 L = d / dist;
      sum.z += reach;
      if (reach > 0.02) reach *= lampShadow(i, d, dist);
      float facing = max(dot(N, L), 0.0);
      sum.x += reach * mix(facing, 0.55, wrap * 0.55);
      sum.y += reach * pow(max(dot(-V, L), 0.0), 3.0);
      if (gloss > 0.0 && facing > 0.001) sum.w += reach * pow(max(dot(N, normalize(L + V)), 0.0), power);
    }
    return sum;
  }
`;

const wind = /* glsl */ `
  vec3 blow(vec3 p, float amount) {
    float gust = sin(uTime * 0.45 + p.x * 0.18) * 0.5 + sin(uTime * 0.19 + p.z * 0.11) * 0.25 + 0.75;
    float phase = p.x * 0.9 + p.z * 0.7;
    amount *= uWind * gust;
    p.x += sin(uTime * 1.25 + phase) * 0.075 * amount;
    p.z += cos(uTime * 0.95 + phase * 1.3) * 0.045 * amount;
    return p;
  }
`;

const blockVertex = /* glsl */ `
  attribute float aLayer;
  attribute vec3 aTint;
  attribute vec3 aFx;
  attribute vec3 aSoft;
  uniform float uTime;
  uniform float uWind;
  uniform float uWrap;
  varying vec2 vUv;
  varying float vLayer;
  varying vec3 vTint;
  varying vec3 vWorld;
  varying vec3 vNormal2;
  varying vec2 vLight; // occlusion, emissive
  varying float vFace;
  ${wind}
  #ifdef CUTOUT
    varying vec4 vLamps;
    varying float vMoon;
  #endif
  #ifdef PRELIT
    attribute vec3 aLit;
    attribute vec3 aGlow;
    uniform float uFlame;
  #elif defined(CUTOUT)
    ${LIGHTING}
  #endif
  void main() {
    vec4 world = vec4(position, 1.0);
    vec3 n = normal;
    #ifdef USE_INSTANCING
      world = instanceMatrix * world;
      n = mat3(instanceMatrix) * n;
    #endif
    world = modelMatrix * world;
    n = normalize(mat3(modelMatrix) * n);
    vFace = n.y > 0.5 ? 1.0 : n.y < -0.5 ? 0.62 : abs(n.z) > 0.5 ? 0.88 : 0.76;
    // Blossom borrows the rounded normal of the cloud it belongs to
    float soft = step(0.01, dot(aSoft, aSoft));
    n = normalize(mix(n, aSoft, soft * 0.72));
    world.xyz = blow(world.xyz, aFx.y);

    vUv = uv;
    vLayer = aLayer;
    vTint = aTint;
    vWorld = world.xyz;
    vNormal2 = n;
    vLight = aFx.xz;
    #ifdef PRELIT
      float pull = length(aGlow);
      vec3 toward = aGlow / max(pull, 0.001);
      float direct = aLit.x * (0.78 + 0.44 * max(dot(n, toward), 0.0));
      float behind = max(dot(normalize(world.xyz - cameraPosition), toward), 0.0);
      vLamps = vec4(direct, behind * behind * behind * pull, aLit.y, 0.0) * uFlame;
      vMoon = aLit.z;
    #elif defined(CUTOUT)
      vLamps = lanterns(world.xyz, n, normalize(cameraPosition - world.xyz), uWrap, 0.0);
      vMoon = moonlight(world.xyz, n);
    #endif
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const blockFragment = /* glsl */ `
  uniform sampler2DArray uMap;
  uniform float uTime;
  uniform float uEmit;
  uniform float uHover;
  uniform float uWrap;
  uniform vec3 uSkylight;
  uniform vec3 uBounce;
  uniform vec3 uMoonlight;
  uniform vec3 uLampColor;
  uniform vec3 uFog;
  #ifdef REFLECTED
    uniform vec3 uReflected;
    uniform vec2 uReflect; // strength, and how much more near lanterns
  #endif
  varying vec2 vUv;
  varying float vLayer;
  varying vec3 vTint;
  varying vec3 vWorld;
  varying vec3 vNormal2;
  varying vec2 vLight;
  varying float vFace;
  ${DEPTH_FOG}
  uniform vec3 uSurface[SURFACES];
  #ifndef CUTOUT
    ${LIGHTING}
  #else
    uniform vec3 uMoonRay;
    uniform vec3 uMoonDir;
    varying vec4 vLamps;
    varying float vMoon;
  #endif
  float luma(vec3 c) { return dot(c, vec3(0.3, 0.6, 0.1)); }

  void main() {
    int layer = int(vLayer + 0.5);
    vec4 tex = texture(uMap, vec3(vUv, float(layer)));
    #ifdef CUTOUT
      if (tex.a < 0.42) discard;
    #endif
    vec3 albedo = tex.rgb * vTint;
    vec3 N = normalize(vNormal2);
    vec3 V = normalize(cameraPosition - vWorld);
    float ao = vLight.x * vFace;
    #ifdef CUTOUT
      ao = mix(ao, 1.0, 0.35); // light leaks through thin things
    #endif

    vec3 surface = uSurface[layer];
    #ifndef CUTOUT
        // Texel edges catch the light: relief read straight from the texture
        float relief = surface.z * smoothstep(20.0, 6.0, distance(cameraPosition, vWorld));
        if (relief > 0.0) {
          float h = luma(tex.rgb);
          vec2 slope = vec2(
            luma(texture(uMap, vec3(vUv + vec2(0.034, 0.0), float(layer))).rgb) - h,
            luma(texture(uMap, vec3(vUv + vec2(0.0, 0.034), float(layer))).rgb) - h);
          vec3 px = dFdx(vWorld), py = dFdy(vWorld);
          vec2 ux = dFdx(vUv), uy = dFdy(vUv);
          vec3 T = normalize(px * uy.y - py * ux.y + 1e-6);
          vec3 B = normalize(py * ux.x - px * uy.x + 1e-6);
          N = normalize(N - (T * slope.x + B * slope.y) * relief * 3.2);
        }
    #endif

    // --- Moon: cool, from behind and to the right
    #ifdef CUTOUT
      float moonVis = vMoon;
    #else
      float moonVis = moonlight(vWorld, normalize(vNormal2));
    #endif
    float moonFacing = mix(max(dot(N, uMoonRay), 0.0), 0.6, uWrap * 0.6);
    float moonThrough = pow(max(dot(-V, uMoonRay), 0.0), 3.0) * surface.y;
    // Petals pass on a rosier light than they receive, so blossom stays pink
    vec3 moonTint = mix(uMoonlight, vec3(0.62, 0.5, 0.62), surface.y * 0.8);
    vec3 light = moonTint * moonVis * (moonFacing * 1.35 + moonThrough * 1.7) * mix(1.0, 0.62, surface.y) * mix(vLight.x, 1.0, 0.4);

    #ifdef CUTOUT
      // Blossom hanging in front of the moon is lit through from behind
      light += uMoonlight * surface.y * pow(max(dot(-V, uMoonDir), 0.0), 110.0) * 1.15;
    #endif

    // --- Ambient: sky from above, a little earth from below
    light += mix(uBounce * 0.5, uSkylight, N.y * 0.5 + 0.5) * ao * 0.62;

    // --- Lanterns
    vec3 shine = vec3(0.0);
      #ifdef CUTOUT
        vec4 lit = vLamps;
      #else
        vec4 lit = lanterns(vWorld, N, V, uWrap, surface.x);
      #endif
      // Blossom scatters lamplight toward pink instead of taking on its orange
      vec3 lamp = mix(uLampColor, vec3(1.0, 0.6, 0.56), surface.y * 0.75);
      light += lamp * (lit.x * mix(vLight.x, 1.0, 0.55) * mix(1.7, 1.05, surface.y) + lit.z * ao * 0.2);
      light += lamp * lit.y * surface.y * 1.5;
      #ifndef CUTOUT
        shine = uLampColor * lit.w * surface.x * 0.75;
        shine += uMoonlight * moonVis * pow(max(dot(N, normalize(uMoonRay + V)), 0.0), mix(6.0, 110.0, surface.x * surface.x)) * surface.x * 0.3;
      #endif

    #ifdef REFLECTED
      // From low in front and a little above, wrapping softly round the sides
      float facing = max(dot(N, vec3(0.0, 0.5, 0.866)) * 0.8 + 0.2, 0.0);
      light += uReflected * (uReflect.x + uReflect.y * min(lit.z, 2.0)) * facing * mix(vLight.x, 1.0, 0.3);
    #endif

    light += vec3(1.0, 0.72, 0.42) * uHover * 0.5;
    vec3 color = albedo * light + shine;
    // Under 0.25 is a faint self-light (name plates); above it, a real flame
    color += albedo * min(vLight.y, 0.25) * 1.25 + tex.rgb * tex.rgb * max(vLight.y - 0.25, 0.0) * uEmit * 1.6;
    color = mix(color, uFog * 0.42, depthFog(vWorld) * (1.0 - min(vLight.y, 1.0) * 0.8));
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

/** The one material family behind terrain, trees, plants, chests and props. */
export function createBlockMaterial(look, { cutout = false, prelit = false, wrap, emit = 1, reflected } = {}) {
  const material = new ShaderMaterial({
    vertexShader: blockVertex,
    fragmentShader: blockFragment,
    side: cutout ? DoubleSide : FrontSide,
    defines: {
      ...look.defines,
      // Interpolating between vertices already softens foliage shadows
      ...(cutout && { CUTOUT: 1, MOON_TAPS: 1 }),
      ...(prelit && { PRELIT: 1 }),
      ...(reflected && { REFLECTED: 1 }),
    },
    uniforms: {
      ...look.uniforms,
      uWrap: { value: wrap ?? (cutout ? 1 : 0) },
      uEmit: { value: emit },
      uHover: { value: 0 },
      ...(reflected && {
        uReflected: { value: new Color(reflected.color) },
        uReflect: { value: new Vector2(reflected.strength, reflected.nearLanterns) },
      }),
    },
  });
  material.userData.caster = cutout ? "cutout" : "solid";
  return material;
}

/** Draws casters into shadow maps as distance moments from uFrom. */
export function createCasterMaterial(look, cutout) {
  return new ShaderMaterial({
    side: cutout ? DoubleSide : FrontSide,
    defines: cutout ? { CUTOUT: 1 } : {},
    uniforms: { uMap: look.uniforms.uMap, uFrom: { value: new Vector3() } },
    vertexShader: /* glsl */ `
      attribute float aLayer;
      varying vec2 vUv;
      varying float vLayer;
      varying vec3 vWorld;
      void main() {
        vec4 world = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          world = instanceMatrix * world;
        #endif
        world = modelMatrix * world;
        vUv = uv;
        vLayer = aLayer;
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2DArray uMap;
      uniform vec3 uFrom;
      varying vec2 vUv;
      varying float vLayer;
      varying vec3 vWorld;
      void main() {
        #ifdef CUTOUT
          if (texture(uMap, vec3(vUv, floor(vLayer + 0.5))).a < 0.42) discard;
        #endif
        // Stored near = 1, far = 0, so an empty texel means "nothing there"
        float m = max(1.0 - distance(vWorld, uFrom) / ${LAMP_RANGE.toFixed(1)}, 0.0);
        gl_FragColor = vec4(m, m * m, 0.0, 1.0);
      }
    `,
  });
}

/** Warm outline drawn around whichever object is hovered or focused. */
export function createOutlineMaterial() {
  return new ShaderMaterial({
    side: BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: { uOpacity: { value: 0 }, uColor: { value: new Color("#ffd9a0") } },
    vertexShader: /* glsl */ `
      void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, uOpacity);
        #include <colorspace_fragment>
      }
    `,
  });
}

/** Camera-facing additive halo. Stands in for bloom at a fraction of the cost. */
export function createGlowMaterial(color = PALETTE.lamp, opacity = 0.5) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uOpacity: { value: opacity }, uColor: { value: new Color(color) } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv - 0.5;
        vec3 origin = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float s = length(modelMatrix[0].xyz);
        vec4 mv = viewMatrix * vec4(origin, 1.0);
        mv.xy += position.xy * s;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float r = length(vUv) * 2.0;
        float a = pow(max(1.0 - r, 0.0), 2.6) + 0.55 * pow(max(1.0 - r * 2.6, 0.0), 2.0);
        gl_FragColor = vec4(uColor * a * uOpacity, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

/** The moon: a lit sphere with seas, craters and ray systems (moonTexture.js). */
export function createMoonMaterial(look) {
  return new ShaderMaterial({
    transparent: true, // for a clean, anti-aliased edge
    depthWrite: false,
    uniforms: { ...look.uniforms, uMoonMap: { value: createMoonTexture() } },
    vertexShader: /* glsl */ `
      uniform vec3 uMoonDir;
      uniform float uMoonRadius;
      varying vec3 vSurface; // on the unit sphere, z toward the viewer
      void main() {
        vec3 right = normalize(cross(uMoonDir, vec3(0.0, 1.0, 0.0)));
        vec3 up = cross(right, uMoonDir);
        vSurface = position;
        vec3 p = uMoonDir + (right * position.x + up * position.y - uMoonDir * position.z) * uMoonRadius;
        gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0)).xyww;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMoonMap;
      varying vec3 vSurface;
      void main() {
        vec3 N = normalize(vSurface);
        vec3 map = texture2D(uMoonMap, N.xy * 0.5 + 0.5).rgb;
        vec3 bumped = normalize(N - vec3((map.rg - 0.5) * 1.15, 0.0));

        // Just past full: the sun sits over the viewer's right shoulder. Lunar
        // dust scatters evenly, so the disc stays bright almost to its edge.
        vec3 sun = normalize(vec3(0.55, 0.28, 0.79));
        float lit = max(dot(bumped, sun), 0.0) * smoothstep(-0.02, 0.22, dot(N, sun));
        float view = max(N.z, 0.0);
        float shade = lit * mix(1.0, 1.7 / (lit + view + 0.35), 0.45);

        // Pale, faintly warm highlands; cooler, darker seas of basalt
        float ground = map.b;
        vec3 albedo = pow(ground, 1.7) * mix(vec3(0.70, 0.80, 1.0), vec3(1.0, 0.955, 0.87), smoothstep(0.3, 0.75, ground));
        vec3 color = albedo * shade * 0.88;
        color += vec3(0.055, 0.068, 0.12) * (0.6 + ground * 0.8);      // its own soft glow, dark limb included
        color += vec3(0.16, 0.20, 0.34) * pow(1.0 - view, 2.6) * 0.55; // light caught in the air at its rim
        float r = length(vSurface.xy);
        gl_FragColor = vec4(color, 1.0 - smoothstep(1.0 - fwidth(r) * 1.6, 1.0, r));
        #include <colorspace_fragment>
      }
    `,
  });
}

export function createSkyMaterial(look) {
  return new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: look.uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uFog;
      uniform vec3 uZenith;
      uniform vec3 uMoonDir;
      uniform float uMoonRadius;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      void main() {
        vec3 d = normalize(vDir);
        vec3 color = mix(uFog * 0.46, uZenith, smoothstep(-0.02, 0.48, d.y));

        // Square stars on a coarse angular grid
        vec2 g = vec2(atan(d.x, -d.z), asin(d.y)) * 46.0;
        vec2 cell = floor(g);
        float h = hash(cell);
        vec2 f = abs(fract(g) - 0.5);
        float twinkle = 0.65 + 0.35 * sin(uTime * (0.6 + h * 2.0) + h * 40.0);
        float star = step(0.93, h) * step(max(f.x, f.y), 0.05 + 0.05 * hash(cell + 7.0));
        color += vec3(0.8, 0.84, 1.0) * star * twinkle * smoothstep(0.02, 0.3, d.y);

        // Air lit by the moon: a tight corona inside a wide, faint glow
        float away = acos(clamp(dot(d, uMoonDir), -1.0, 1.0));
        color += vec3(0.30, 0.36, 0.56) * exp(-max(away - uMoonRadius, 0.0) * 24.0) * 0.36;
        color += vec3(0.15, 0.19, 0.38) * exp(-away * 5.5) * 0.5;
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

function createDepthTexture() {
  const { data, width, height } = buildDepthMap();
  const texture = new DataTexture(data, width, height, RedFormat);
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

/** The pond: a mirrored render of the garden, rippled, over dark depths. */
export function createWaterMaterial(look) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    defines: look.defines,
    uniforms: {
      ...look.uniforms,
      uReflection: { value: null },
      uReflectionMatrix: { value: new Matrix4() },
      uDepth: { value: createDepthTexture() },
      uArea: { value: new Vector4(...WATER_AREA) },
    },
    vertexShader: /* glsl */ `
      uniform mat4 uReflectionMatrix;
      varying vec3 vWorld;
      varying vec4 vReflect;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vReflect = uReflectionMatrix * world;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uReflection;
      uniform sampler2D uDepth;
      uniform vec4 uArea;
      uniform float uTime;
      uniform vec3 uFog;
      uniform vec3 uZenith;
      uniform vec3 uLampColor;
      uniform vec3 uMoonlight;
      uniform vec3 uMoonRay;
      varying vec3 vWorld;
      varying vec4 vReflect;
      ${DEPTH_FOG}
      ${LAMP_LIGHT}
      ${MOON_SHADOW}

      vec2 hash2(vec2 p) {
        p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
        return fract(sin(p) * 43758.5453) * 2.0 - 1.0;
      }
      // Gradient noise returning its slope, so waves need only one lookup each
      vec2 ripple(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
        vec2 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
        vec2 a = hash2(i), b = hash2(i + vec2(1, 0)), c = hash2(i + vec2(0, 1)), d = hash2(i + vec2(1, 1));
        float va = dot(a, f), vb = dot(b, f - vec2(1, 0)), vc = dot(c, f - vec2(0, 1)), vd = dot(d, f - vec2(1, 1));
        return a + u.x * (b - a) + u.y * (c - a) + u.x * u.y * (a - b - c + d)
          + du * (u.yx * (va - vb - vc + vd) + vec2(vb, vc) - va);
      }

      void main() {
        float depth = texture2D(uDepth, (vWorld.xz - uArea.xy) / uArea.zw).r;
        vec2 p = vWorld.xz;
        vec2 slope = ripple(p * 0.75 + vec2(uTime * 0.09, uTime * 0.05)) * 0.6
          + ripple(p * vec2(1.9, 2.5) - vec2(uTime * 0.07, uTime * 0.13)) * 0.32
          + ripple(p * 6.5 + vec2(-uTime * 0.21, uTime * 0.17)) * 0.13;
        slope *= mix(0.4, 1.0, depth) * 0.062; // calmer in the shallows
        vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
        vec3 V = normalize(cameraPosition - vWorld);
        float facing = max(dot(N, V), 0.0);
        float fresnel = 0.24 + 0.76 * pow(1.0 - facing, 2.2);

          // Rough water smears reflections along the line of sight
          vec2 uv = vReflect.xy / vReflect.w + slope * vec2(0.42, 0.95);
          float smear = 0.0045 + 0.02 * length(slope);
          vec3 mirror = vec3(0.0);
          for (int i = -2; i <= 2; i++)
            mirror += texture2D(uReflection, clamp(uv + vec2(0.0, float(i) * smear), 0.002, 0.998)).rgb
              * (i == 0 ? 0.34 : abs(i) == 1 ? 0.22 : 0.11);

        // Body colour: green over the sandy shallows, falling to midnight blue
        vec3 body = mix(vec3(0.022, 0.048, 0.044), vec3(0.007, 0.017, 0.044), smoothstep(0.0, 0.75, depth));
        body += uLampColor * lampLight(vWorld, vec3(0.0, 1.0, 0.0), 0.3) * vec3(0.012, 0.022, 0.02);
        vec3 color = mix(body, mirror * 1.7, fresnel);

        // Glints: each lantern draws its own broken column of light
        float glint = 0.0;
        for (int i = 0; i < 6; i++) {
          vec3 d = uLamps[i].xyz - vWorld;
          float d2 = dot(d, d);
          float h = max(dot(N, normalize(d * inversesqrt(d2) + V)), 0.0);
          glint += uLamps[i].w * lampFalloff(d2) * (pow(h, 900.0) * 7.0 + pow(h, 120.0) * 0.55);
        }
        color += uLampColor * glint;
        float moonVis = moonTap(vWorld);
        color += uMoonlight * moonVis * (pow(max(dot(N, normalize(uMoonRay + V)), 0.0), 70.0) * 0.3 + fresnel * 0.03);

        color = mix(color, uFog * 0.42, depthFog(vWorld));
        float alpha = clamp(mix(0.42, 0.95, smoothstep(0.0, 0.55, depth)) + fresnel * 0.5 + glint, 0.0, 1.0);
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
}

/** Falling petals: position, tumble and light all solved on the GPU. */
export function createPetalMaterial(look) {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: look.uniforms,
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      attribute vec3 aOrigin;
      uniform float uTime;
      uniform float uWind;
      uniform vec3 uMoonRay;
      uniform vec3 uLampColor;
      varying vec3 vColor;
      varying vec2 vUv;
      ${LAMP_LIGHT}
      mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
      void main() {
        float top = 8.5;
        // Some drop, some dawdle, a few get carried sideways or back up a little
        float speed = mix(0.2, 0.78, aSeed.x * aSeed.x);
        float t = uTime * mix(0.35, 1.25, aSeed.y) + aSeed.z * 40.0;
        float fall = mod(aOrigin.y - uTime * speed + sin(t * 0.7) * 0.22, top);
        float heading = mix(-0.5, 1.5, aSeed.w);
        vec3 p = vec3(aOrigin.x, fall - 0.1, aOrigin.z);
        p.x += sin(t) * mix(0.2, 0.9, aSeed.z) * uWind + (top - fall) * 0.17 * heading;
        p.z += cos(t * 0.8) * mix(0.2, 0.6, aSeed.w) * uWind + (top - fall) * 0.07 * (aSeed.z - 0.3);

        vec3 q = position * mix(0.06, 0.12, aSeed.w);
        q.xy = rot(t * 1.3 + aSeed.w * 6.0) * q.xy;
        q.yz = rot(t * mix(0.6, 1.7, aSeed.x)) * q.yz;
        q.xz = rot(aSeed.z * 6.28 + t * 0.4) * q.xz;
        // Shrink in and out at the ends of the fall so nothing pops
        q *= smoothstep(0.0, 0.5, fall) * smoothstep(top, top - 0.8, fall);
        p += q;

        // Thin enough to glow when a lantern or the moon is behind them
        vec3 V = normalize(cameraPosition - p);
        float lamp = 0.0;
        for (int i = 0; i < ${LAMP_COUNT}; i++) {
          vec3 d = uLamps[i].xyz - p;
          float d2 = dot(d, d);
          float back = max(dot(-V, d * inversesqrt(d2 + 0.01)), 0.0);
          lamp += uLamps[i].w * lampFalloff(d2) * (0.75 + back * back * back * 2.6);
        }
        float moon = pow(max(dot(-V, uMoonRay), 0.0), 2.0);
        vec3 pink = mix(vec3(0.62, 0.17, 0.34), vec3(0.95, 0.6, 0.74), aSeed.w);
        vColor = pink * (vec3(0.13, 0.15, 0.3) + vec3(0.3, 0.36, 0.7) * moon + uLampColor * min(lamp, 3.0));
        vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying vec2 vUv;
      void main() {
        vec2 g = floor(vUv * 4.0);
        if ((g.x == 0.0 && g.y == 3.0) || (g.x == 3.0 && g.y == 0.0)) discard;
        gl_FragColor = vec4(vColor, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

/** Fireflies: wandering square points that blink on and off. */
export function createFireflyMaterial(look) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { ...look.uniforms, uHeight: { value: 800 } },
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      uniform float uTime;
      uniform float uHeight;
      varying float vBlink;
      void main() {
        float t = uTime * mix(0.16, 0.34, aSeed.x) + aSeed.y * 60.0;
        vec3 p = position;
        p.x += sin(t) * 1.1 + sin(t * 2.3) * 0.35;
        p.y += sin(t * 1.4 + 2.0) * 0.4;
        p.z += cos(t * 0.9) * 0.9;
        vBlink = smoothstep(0.1, 0.9, sin(uTime * mix(0.5, 1.1, aSeed.z) + aSeed.w * 30.0));
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uHeight * projectionMatrix[1][1] * 0.17 / -mv.z, 4.0, 40.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vBlink;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float core = step(max(abs(c.x), abs(c.y)), 0.09);
        float halo = pow(max(1.0 - length(c) * 2.0, 0.0), 2.4) * 0.45;
        gl_FragColor = vec4(vec3(0.95, 0.9, 0.36) * (core * 1.7 + halo * 0.6) * vBlink, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

/** Soft contact shadow under each interactive object. */
export function createContactShadowMaterial(darkness = 0.62) {
  return new ShaderMaterial({
    uniforms: { uDarkness: { value: darkness } },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv - 0.5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uDarkness;
      varying vec2 vUv;
      void main() {
        vec2 d = max(abs(vUv) * 2.0 - 0.42, 0.0) / 0.58;
        gl_FragColor = vec4(0.01, 0.012, 0.03, uDarkness * pow(max(1.0 - length(d), 0.0), 1.6));
      }
    `,
  });
}
