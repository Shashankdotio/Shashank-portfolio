import { useLayoutEffect, useMemo, useRef } from "react";
import {
  buildFallenPetalGeometry,
  buildLeafGeometry,
  buildPlantGeometry,
  buildStaticGeometry,
  buildStrandGeometry,
  plantCanopy,
  plantGround,
  writeInstances,
} from "./gardenData";
import { createBlockMaterial, createSkyMaterial } from "./materials";

/**
 * One instanced draw call. Placement runs whenever the mesh, its geometry or
 * its items change. Everything else (material included) is a plain prop, so a
 * re-render can never recreate the mesh and leave its plants unplaced.
 */
function Instances({ geometry, material, items }) {
  const ref = useRef(null);
  const args = useMemo(() => [geometry, undefined, items.length], [geometry, items]);

  useLayoutEffect(() => writeInstances(ref.current, items), [args, items]);

  return <instancedMesh ref={ref} args={args} material={material} frustumCulled={false} />;
}

// The planted world. None of it takes a quality setting, on purpose: every
// visitor gets the same trees, grass and flowers. It comes in three parts so
// loading can build one, paint, then build the next.

export function Terrain({ look }) {
  const { solid, cutout } = useMemo(() => buildStaticGeometry(), []);
  const materials = useMemo(
    () => ({
      solid: createBlockMaterial(look),
      cutout: createBlockMaterial(look, { cutout: true }),
      sky: createSkyMaterial(look),
    }),
    [look]
  );
  return (
    <>
      {/* Last of the opaque pass, so it only fills pixels nothing else covers */}
      <mesh material={materials.sky} renderOrder={5} frustumCulled={false}>
        <sphereGeometry args={[60, 24, 16]} />
      </mesh>
      <mesh geometry={solid} material={materials.solid} />
      <mesh geometry={cutout} material={materials.cutout} />
    </>
  );
}

/**
 * Nearest first. Blossom is many see-through layers deep; when the front ones
 * are drawn first the GPU can skip whatever they hide. The camera only ever
 * drifts, so ordering once per layout is enough.
 */
const nearestFirst = (items, { camera: { position: [x, y, z] } }) => {
  const distance = (it) => (it.x - x) ** 2 + (it.y - y) ** 2 + (it.z - z) ** 2;
  return [...items].sort((a, b) => distance(a) - distance(b));
};

const usePlantMaterial = (look) => useMemo(() => createBlockMaterial(look, { cutout: true, prelit: true }), [look]);

export function Canopy({ look, layout }) {
  const material = usePlantMaterial(look);
  const { leaves, strands } = useMemo(() => {
    const canopy = plantCanopy(layout.moon.ray);
    return { leaves: nearestFirst(canopy.leaves, layout), strands: nearestFirst(canopy.strands, layout) };
  }, [layout]);
  const leaf = useMemo(() => buildLeafGeometry(), []);
  const strand = useMemo(() => buildStrandGeometry(), []);
  return (
    <>
      <Instances geometry={leaf} items={leaves} material={material} />
      <Instances geometry={strand} items={strands} material={material} />
    </>
  );
}

export function Meadow({ look, layout }) {
  const material = usePlantMaterial(look);
  const { plants, petals } = useMemo(() => {
    // Keep each object and the ground just in front of it clear
    const clearings = Object.values(layout.objects).flatMap(({ position: [x, , z], scale }) => [
      [x, z, scale * 0.8],
      [x, z + 1, scale * 0.8],
    ]);
    const ground = plantGround(clearings, layout.moon.ray);
    return { plants: nearestFirst(ground.plants, layout), petals: ground.petals };
  }, [layout]);
  const plant = useMemo(() => buildPlantGeometry(), []);
  const petal = useMemo(() => buildFallenPetalGeometry(), []);
  return (
    <>
      <Instances geometry={plant} items={plants} material={material} />
      <Instances geometry={petal} items={petals} material={material} />
    </>
  );
}
