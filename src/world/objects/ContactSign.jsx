import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { getHover } from "../../lib/hover";
import { createBlockMaterial } from "../materials";
import { ease } from "../motion";
import { Interactive, Label } from "./Interactive";
import { signBoard, signHull } from "./models";

export function ContactSign({ id, label, spot, look, open, reducedMotion }) {
  const board = useRef(null);
  const tilt = useRef(null);
  const time = useRef(0);
  const material = useMemo(() => createBlockMaterial(look), [look]);

  useFrame((_, delta) => {
    const hovered = getHover() === id;
    time.current += delta;
    const { uHover } = board.current.material.uniforms;
    uHover.value = ease(uHover.value, hovered || open ? 0.6 : 0, 10, delta, reducedMotion);
    const sway = hovered && !reducedMotion ? Math.sin(time.current * 4) * 0.025 : 0;
    tilt.current.rotation.z = ease(tilt.current.rotation.z, sway, 10, delta, reducedMotion);
  });

  return (
    <Interactive id={id} spot={spot} hull={signHull()} open={open} reducedMotion={reducedMotion} shadow={[1.9, 0.8, 1]}>
      <group ref={tilt}>
        <mesh ref={board} geometry={signBoard()} material={material} />
        <Label text={label} position={[0, 0.89, 0.156]} width={1.25} />
      </group>
    </Interactive>
  );
}
