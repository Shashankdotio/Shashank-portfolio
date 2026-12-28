import {
  CubeCamera,
  DepthTexture,
  HalfFloatType,
  LessEqualCompare,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  NearestFilter,
  OrthographicCamera,
  UnsignedIntType,
  Vector3,
  WebGLCubeRenderTarget,
  WebGLRenderTarget,
} from "three";
import { LAMP_RANGE, LAMPS } from "./gardenData";
import { createCasterMaterial, SHADOW_LAMPS } from "./materials";

// Trees, terrain and lanterns never move, so shadows are drawn once per layout
// and simply looked up afterwards. Real shadows, no per-frame shadow passes.

const FOCUS = new Vector3(0, 0, -6);
const BIAS = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

export function createShadows(look, { moonSize, lampSize }) {
  const casters = { solid: createCasterMaterial(look, false), cutout: createCasterMaterial(look, true) };
  const from = (v) => Object.values(casters).forEach((m) => m.uniforms.uFrom.value.copy(v));

  const depthTexture = new DepthTexture(moonSize, moonSize, UnsignedIntType);
  depthTexture.compareFunction = LessEqualCompare;
  depthTexture.minFilter = depthTexture.magFilter = LinearFilter;
  const moon = new WebGLRenderTarget(moonSize, moonSize, { depthTexture, minFilter: NearestFilter, magFilter: NearestFilter });
  const cubes = Array.from(
    { length: SHADOW_LAMPS },
    () =>
      new WebGLCubeRenderTarget(lampSize, {
        type: HalfFloatType,
        generateMipmaps: true,
        minFilter: LinearMipmapLinearFilter,
        magFilter: LinearFilter,
      })
  );

  /** Runs `draw` with every caster swapped for its depth-only twin. */
  const withCasters = (scene, draw) => {
    const restore = [];
    scene.traverse((o) => {
      if (!o.isMesh && !o.isPoints) return;
      const kind = o.material.userData?.caster;
      restore.push([o, o.material, o.visible]);
      if (kind && !o.userData.noShadow) o.material = casters[kind];
      else o.visible = false;
    });
    draw();
    for (const [o, material, visible] of restore) {
      o.material = material;
      o.visible = visible;
    }
  };

  const drawMoon = (gl, scene) => {
    const ray = look.uniforms.uMoonRay.value;
    const camera = new OrthographicCamera(-22, 22, 20, -20, 1, 70);
    camera.position.copy(FOCUS).addScaledVector(ray, 36);
    camera.lookAt(FOCUS);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    gl.setRenderTarget(moon);
    gl.clear();
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    look.uniforms.uMoonMatrix.value.copy(BIAS).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
    look.uniforms.uMoonShadow.value = moon.depthTexture;
  };

  const drawLamp = (gl, scene, i) => {
    // The near plane skips the lantern's own housing
    const camera = new CubeCamera(0.36, LAMP_RANGE, cubes[i]);
    camera.position.set(LAMPS[i][0], LAMPS[i][1], LAMPS[i][2]);
    camera.updateMatrixWorld();
    from(camera.position);
    camera.update(gl, scene);
    gl.setRenderTarget(null);
    look.uniforms[`uLampCube${i}`].value = cubes[i].texture;
  };

  return {
    /** One job per light, so loading can breathe between them. */
    tasks: (gl, scene) => [
      () => withCasters(scene, () => drawMoon(gl, scene)),
      ...cubes.map((_, i) => () => withCasters(scene, () => drawLamp(gl, scene, i))),
    ],
    dispose() {
      moon.depthTexture.dispose();
      moon.dispose();
      cubes.forEach((c) => c.dispose());
    },
  };
}
