import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { getHover } from "../../lib/hover";
import { ease } from "../motion";
import { createContactShadowMaterial, createOutlineMaterial } from "../materials";
import { createLabelTexture } from "./models";

/**
 * What every clickable object has in common: where it stands, a contact
 * shadow, and a warm outline when hovered or focused. Pointer, touch and
 * keyboard input all arrive through the DOM button laid over it.
 */
export function Interactive({ id, spot, hull, open, reducedMotion, shadow, darkness, children }) {
  const outline = useRef(null);
  const outlineMaterial = useMemo(() => createOutlineMaterial(), []);
  const shadowMaterial = useMemo(() => createContactShadowMaterial(darkness), [darkness]);

  useFrame((_, delta) => {
    const u = outline.current.material.uniforms.uOpacity;
    u.value = ease(u.value, getHover() === id && !open ? 0.95 : 0, 12, delta, reducedMotion);
    outline.current.visible = u.value > 0.01;
  });

  return (
    <group position={spot.position} rotation-y={spot.rotation} scale={spot.scale}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.03} scale={shadow} material={shadowMaterial}>
        <planeGeometry />
      </mesh>
      <mesh ref={outline} geometry={hull} material={outlineMaterial} visible={false} renderOrder={2} />
      {children}
    </group>
  );
}

/** Painted text on a name plate. */
export function Label({ text, position, width }) {
  const invalidate = useThree((s) => s.invalidate);
  const texture = useMemo(() => createLabelTexture(text, invalidate), [text, invalidate]);
  return (
    <mesh position={position} scale={[width, width * 0.375, 1]}>
      <planeGeometry />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
