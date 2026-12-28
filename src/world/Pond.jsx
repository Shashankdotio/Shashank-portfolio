import { useMemo } from "react";
import { WATER_AREA, WATER_Y } from "./gardenData";
import { createWaterMaterial } from "./materials";

const [X, Z, WIDTH, DEPTH] = WATER_AREA;

/** The water surface. Its reflection is drawn by the RenderPipeline. */
export function Pond({ ref, look }) {
  const material = useMemo(() => createWaterMaterial(look), [look]);
  return (
    <mesh
      ref={ref}
      material={material}
      position={[X + WIDTH / 2, WATER_Y, Z + DEPTH / 2]}
      rotation-x={-Math.PI / 2}
    >
      <planeGeometry args={[WIDTH, DEPTH]} />
    </mesh>
  );
}
