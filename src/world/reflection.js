import { HalfFloatType, Matrix4, PerspectiveCamera, Plane, Vector3, Vector4, WebGLRenderTarget } from "three";
import { WATER_Y } from "./gardenData";

const BIAS = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const ahead = new Vector3();
const clip = new Vector4();
const corner = new Vector4();
const plane = new Plane();
const up = new Vector3(0, 1, 0);

/** Renders the garden as the pond sees it, from a camera beneath the surface. */
export function createReflection(width) {
  const target = new WebGLRenderTarget(width, Math.round(width * 0.62), { type: HalfFloatType });
  const mirror = new PerspectiveCamera();
  mirror.near = 0.1;
  mirror.far = 90;

  return {
    capture(gl, scene, camera, water) {
      mirror.fov = camera.fov + 10;
      mirror.aspect = camera.aspect;
      mirror.updateProjectionMatrix();
      mirror.position.set(camera.position.x, 2 * WATER_Y - camera.position.y, camera.position.z);
      ahead.set(0, 0, -1).applyQuaternion(camera.quaternion).add(camera.position);
      mirror.lookAt(ahead.x, 2 * WATER_Y - ahead.y, ahead.z);
      mirror.updateMatrixWorld();

      water.material.uniforms.uReflectionMatrix.value
        .copy(BIAS)
        .multiply(mirror.projectionMatrix)
        .multiply(mirror.matrixWorldInverse);

      // Oblique near plane: hide everything below the waterline
      plane.set(up, -WATER_Y).applyMatrix4(mirror.matrixWorldInverse);
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const p = mirror.projectionMatrix.elements;
      corner.set((Math.sign(clip.x) + p[8]) / p[0], (Math.sign(clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
      clip.multiplyScalar(2 / clip.dot(corner));
      p[2] = clip.x;
      p[6] = clip.y;
      p[10] = clip.z + 1;
      p[14] = clip.w;

      water.visible = false;
      gl.setRenderTarget(target);
      gl.clear();
      gl.render(scene, mirror);
      gl.setRenderTarget(null);
      water.visible = true;
      water.material.uniforms.uReflection.value = target.texture;
    },
    dispose: () => target.dispose(),
  };
}
