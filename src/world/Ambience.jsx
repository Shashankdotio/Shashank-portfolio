import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BufferAttribute,
  BufferGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  PlaneGeometry,
} from "three";
import { MOST_FIREFLIES, MOST_PETALS } from "../lib/quality";
import { createRandom } from "./random";
import { createFireflyMaterial, createPetalMaterial } from "./materials";

const seeds = (count, rand) =>
  new Float32Array(count * 4).map(() => rand());

function petalGeometry() {
  const count = MOST_PETALS;
  const rand = createRandom(71);
  const plane = new PlaneGeometry(1, 1);
  const g = new InstancedBufferGeometry();
  g.setIndex(plane.index);
  g.setAttribute("position", plane.attributes.position);
  g.setAttribute("uv", plane.attributes.uv);
  const origin = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    // Denser toward the middle so narrow screens still see plenty
    const x = (rand() + rand() - 1) * 11;
    origin.set([x - 0.8, rand() * 8.5, -13 + rand() * 21], i * 3);
  }
  g.setAttribute("aOrigin", new InstancedBufferAttribute(origin, 3));
  g.setAttribute("aSeed", new InstancedBufferAttribute(seeds(count, rand), 4));
  return g;
}

function fireflyGeometry() {
  const count = MOST_FIREFLIES;
  const rand = createRandom(313);
  const g = new BufferGeometry();
  const position = new Float32Array(count * 3);
  for (let i = 0; i < count; i++)
    position.set([(rand() + rand() - 1) * 9, 0.6 + rand() * 2.4, -9 + rand() * 13], i * 3);
  g.setAttribute("position", new BufferAttribute(position, 3));
  g.setAttribute("aSeed", new BufferAttribute(seeds(count, rand), 4));
  return g;
}

/** Everything that keeps moving when nobody is touching anything. */
export function Ambience({ look, budget }) {
  const petals = useMemo(() => petalGeometry(), []);
  const petalMaterial = useMemo(() => createPetalMaterial(look), [look]);
  const flies = useMemo(() => fireflyGeometry(), []);
  const flyMaterial = useMemo(() => createFireflyMaterial(look), [look]);
  const petalRef = useRef(null);
  const flyRef = useRef(null);

  useLayoutEffect(() => {
    petalRef.current.geometry.instanceCount = budget.petals;
    flyRef.current.geometry.setDrawRange(0, budget.fireflies);
  }, [budget]);

  useFrame(({ gl }) => {
    flyRef.current.material.uniforms.uHeight.value = gl.domElement.height;
  });

  return (
    <>
      <mesh ref={petalRef} geometry={petals} material={petalMaterial} frustumCulled={false} />
      <points ref={flyRef} geometry={flies} material={flyMaterial} frustumCulled={false} />
    </>
  );
}
