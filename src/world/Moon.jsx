import { useMemo } from "react";
import { createMoonMaterial } from "./materials";

/**
 * A real sphere among the blocks. It is drawn at sky distance, so it keeps
 * still while the garden slides past, and anything in the garden can cover it.
 */
export function Moon({ look }) {
  const material = useMemo(() => createMoonMaterial(look), [look]);
  return (
    <mesh material={material} renderOrder={6} frustumCulled={false}>
      <sphereGeometry args={[1, 64, 48]} />
    </mesh>
  );
}
