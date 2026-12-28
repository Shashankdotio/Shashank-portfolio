import { useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { InstancedBufferAttribute, InstancedBufferGeometry, MathUtils, Matrix4, PlaneGeometry, Vector3 } from "three";
import { QuadBuilder } from "./geometry";
import { buildLeafGeometry, buildPlantGeometry, buildStrandGeometry } from "./gardenData";
import { createBlockMaterial, createPetalMaterial } from "./materials";
import { restingView } from "./motion";
import { LAYER } from "./textures";
import { NEAR_LAYER } from "./post";
import { createRandom } from "./random";

// Things right in front of the lens: real objects in the real garden, so the
// camera's drift slides them past the rest far faster than anything else. They
// are placed by where they should appear: [across, up] in -1..1 of the frame,
// and a distance from the lens, so they frame every screen shape alike.

// Blossom hanging into the top corners: [across, up, distance, blocks, spread]
const SPRAYS = [
  [-1.06, 1.02, 2.6, 15, 0.27],
  [-0.74, 1.2, 3.1, 9, 0.28],
  [1.09, 1.05, 2.3, 13, 0.22],
  [0.84, 1.22, 2.9, 7, 0.26],
];
// The boughs they grow on: from, to, thickness
const BOUGHS = [
  [[-1.4, 0.96, 2.6], [-0.7, 1.13, 3.1], 0.07],
  [[1.45, 1.02, 2.3], [0.84, 1.14, 2.9], 0.06],
];
// Grass and flowers under the lens: [across, up, distance, size, kind]
const SPRIGS = [
  [-1.04, -1.12, 2.3, 0.56, "tallGrass"], [-0.9, -1.2, 2.0, 0.4, "flowerPink"], [-1.12, -1.08, 2.0, 0.5, "tallGrass"], [-0.76, -1.22, 2.4, 0.42, "tuft"],
  [1.06, -1.2, 2.2, 0.5, "tallGrass"], [0.95, -1.3, 1.9, 0.36, "flowerWhite"], [1.14, -1.12, 2.5, 0.52, "tallGrass"], [0.84, -1.24, 2.4, 0.4, "tuft"],
];
// Close to the lens and away from the lanterns: mostly silhouette
const DIM = 0.42;

function lens(layout, aspect) {
  const { position, look, fov } = restingView(layout, aspect);
  const ahead = look.clone().sub(position).normalize();
  const right = new Vector3().crossVectors(ahead, new Vector3(0, 1, 0)).normalize();
  const up = new Vector3().crossVectors(right, ahead);
  const half = Math.tan(MathUtils.degToRad(fov / 2));
  return (across, rise, distance) =>
    position
      .clone()
      .addScaledVector(ahead, distance)
      .addScaledVector(right, across * half * aspect * distance)
      .addScaledVector(up, rise * half * distance);
}

function compose(layout, aspect) {
  const at = lens(layout, aspect);
  // Narrow screens have less room at the sides, so everything shrinks a little
  const fit = Math.min(1, 0.45 + aspect * 0.55);
  const rand = createRandom(404);
  const leaves = [];
  const strands = [];
  for (const [across, rise, distance, count, spread] of SPRAYS) {
    const heart = at(across, rise, distance);
    for (let i = 0; i < count; i++) {
      const p = heart.clone().add(new Vector3((rand() + rand() - 1) * spread * 2.1, (rand() - 0.5) * spread, (rand() - 0.5) * spread));
      const shade = (0.75 + rand() * 0.4) * DIM;
      leaves.push({ p, size: (0.15 + rand() * 0.07) * fit, yaw: rand() * 6.3, tint: [shade, shade * 0.97, shade], layer: null });
      if (rand() < 0.5) strands.push({ p, size: 0.2 * fit, tall: (0.2 + rand() * 0.34) * fit, yaw: rand() * 3.1, tint: [shade, shade, shade], layer: "hangingBlossom" });
    }
  }
  const sprigs = SPRIGS.map(([across, rise, distance, size, layer], i) => ({ p: at(across, rise - (1 - fit) * 0.25, distance), size: size * fit ** 2, yaw: i * 0.8, tint: [DIM, DIM, DIM * 0.9], layer }));

  const wood = new QuadBuilder();
  for (const [from, to, thick] of BOUGHS) {
    const [a, b] = [at(...from), at(...to)];
    // A blocky branch: short square lengths stepping from one end to the other
    for (let i = 0; i < 7; i++) {
      const c = a.clone().lerp(b, i / 6);
      const l = a.distanceTo(b) / 11;
      wood.box([c.x - l, c.y - thick / 2, c.z - thick / 2], [c.x + l, c.y + thick / 2, c.z + thick / 2], { all: "bark" });
    }
  }

  // Petals drifting by at arm's length
  const plane = new PlaneGeometry(1, 1);
  const petals = new InstancedBufferGeometry();
  petals.setIndex(plane.index);
  petals.setAttribute("position", plane.attributes.position);
  petals.setAttribute("uv", plane.attributes.uv);
  const origin = [];
  const seed = [];
  for (let i = 0; i < 26; i++) {
    const p = at(rand() * 2.6 - 1.5, 0, 1.6 + rand() * 1.8);
    origin.push(p.x, rand() * 8.5, p.z);
    seed.push(rand(), rand(), rand(), rand() * 0.6);
  }
  petals.setAttribute("aOrigin", new InstancedBufferAttribute(new Float32Array(origin), 3));
  petals.setAttribute("aSeed", new InstancedBufferAttribute(new Float32Array(seed), 4));
  petals.instanceCount = 26;
  return { leaves, strands, sprigs, wood: wood.build(), petals };
}

function place(mesh, items) {
  const m = new Matrix4();
  const scale = new Matrix4();
  const tint = new Float32Array(items.length * 3);
  const layer = new Float32Array(items.length);
  items.forEach(({ p, size, tall, yaw, tint: c, layer: name }, i) => {
    mesh.setMatrixAt(i, m.makeRotationY(yaw).multiply(scale.makeScale(size, tall ?? size, size)).setPosition(p));
    tint.set(c, i * 3);
    layer[i] = LAYER[name] ?? 0;
  });
  mesh.geometry.setAttribute("aTint", new InstancedBufferAttribute(tint, 3));
  if (items[0].layer) mesh.geometry.setAttribute("aLayer", new InstancedBufferAttribute(layer, 1));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.layers.set(NEAR_LAYER);
}

function Cluster({ geometry, material, items }) {
  const ref = useRef(null);
  const args = useMemo(() => [geometry, undefined, items.length], [geometry, items]);
  useLayoutEffect(() => place(ref.current, items), [args, items]);
  return <instancedMesh ref={ref} args={args} material={material} frustumCulled={false} />;
}

const onNearLayer = (mesh) => {
  mesh?.layers.set(NEAR_LAYER);
};

/** Out-of-focus blossom, petals and grass between the visitor and the garden. */
export function Foreground({ look, layout }) {
  const aspect = useThree((s) => s.size.width / s.size.height);
  const parts = useMemo(() => compose(layout, aspect), [layout, aspect]);
  const cutout = useMemo(() => createBlockMaterial(look, { cutout: true }), [look]);
  const bark = useMemo(() => createBlockMaterial(look), [look]);
  const petal = useMemo(() => createPetalMaterial(look), [look]);
  const leaf = useMemo(() => buildLeafGeometry(), []);
  const strand = useMemo(() => buildStrandGeometry(), []);
  const plant = useMemo(() => buildPlantGeometry(), []);

  return (
    <>
      <Cluster geometry={leaf} material={cutout} items={parts.leaves} />
      <Cluster geometry={strand} material={cutout} items={parts.strands} />
      <Cluster geometry={plant} material={cutout} items={parts.sprigs} />
      <mesh ref={onNearLayer} geometry={parts.wood} material={bark} frustumCulled={false} />
      <mesh ref={onNearLayer} geometry={parts.petals} material={petal} frustumCulled={false} />
    </>
  );
}
