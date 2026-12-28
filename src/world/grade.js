// The film look. Applied once, at the very end, identically at every quality.
export const GRADE = /* glsl */ `
  // ACES filmic curve (Stephen Hill's fit)
  vec3 aces(vec3 c) {
    const mat3 toAces = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
    const mat3 toSrgb = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
    c = toAces * c;
    c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
    return clamp(toSrgb * c, 0.0, 1.0);
  }
  vec3 grade(vec3 c) {
    c = aces(c * 1.85);
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    // Split tone: midnight blue-violet shadows, amber highlights
    c += vec3(0.004, 0.005, 0.019) * (1.0 - smoothstep(0.0, 0.3, l));
    c *= mix(vec3(0.94, 0.97, 1.07), vec3(1.04, 1.0, 0.93), smoothstep(0.06, 0.62, l));
    // Gentle contrast around a dark pivot
    c = mix(vec3(0.16), c, 1.05);
    return max(mix(vec3(l), c, 0.98), 0.0);
  }
`;
