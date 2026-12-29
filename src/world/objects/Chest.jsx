import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { getHover } from "../../lib/hover";
import { CHEST_LIGHT, createBlockMaterial, createGlowMaterial } from "../materials";
import { ease, spring } from "../motion";
import { Interactive, Label } from "./Interactive";
import { voiceLid } from "./lid";
import { CHEST_HINGE, chestBody, chestHull, chestLid, itemGeometry } from "./models";

const OPEN = -1.95;
const AJAR = -0.2;
const LID = { stiffness: 95, damping: 10 };

export function Chest({ id, label, icon, spot, look, open, reducedMotion }) {
  const body = useRef(null);
  const lid = useRef(null);
  const item = useRef(null);
  const halo = useRef(null);
  const anim = useRef({ lid: { x: 0, v: 0 }, item: { x: 0, v: 0 }, time: 0, state: 0 });

  const material = useMemo(() => createBlockMaterial(look, { emit: 0, reflected: CHEST_LIGHT }), [look]);
  const itemMaterial = useMemo(() => createBlockMaterial(look, { cutout: true, wrap: 1 }), [look]);
  const itemMesh = useMemo(() => itemGeometry(icon), [icon]);
  const glow = useMemo(() => createGlowMaterial("#ffc46b", 0), []);

  useFrame((_, delta) => {
    const a = anim.current;
    const hovered = getHover() === id;
    a.time += delta;
    // Hovering cracks the lid; it breathes to say "I open"
    const idle = hovered && !reducedMotion ? AJAR + Math.sin(a.time * 4) * 0.045 : hovered ? AJAR : 0;
    const state = open ? 2 : hovered ? 1 : 0;
    if (state !== a.state) {
      a.state = state;
      voiceLid(id, a.lid, [0, AJAR, OPEN][state], { still: reducedMotion, ...LID });
    }
    lid.current.rotation.x = Math.min(0.02, spring(a.lid, open ? OPEN : idle, delta, reducedMotion, LID.stiffness, LID.damping));

    const lift = spring(a.item, open ? 1 : 0, delta, reducedMotion, 26, 7);
    item.current.visible = lift > 0.02;
    item.current.position.z = lift * 0.34;
    item.current.position.y = 0.4 + lift * 0.98 + (reducedMotion ? 0 : Math.sin(a.time * 1.6) * 0.04);
    item.current.rotation.y = reducedMotion ? 0 : Math.sin(a.time * 0.9) * 0.6;
    item.current.scale.setScalar(0.62 * Math.max(0.01, lift));

    const { uHover, uEmit } = body.current.material.uniforms;
    uHover.value = ease(uHover.value, hovered || open ? 0.55 : 0, 10, delta, reducedMotion);
    uEmit.value = ease(uEmit.value, open ? 1 : hovered ? 0.7 : 0, 8, delta, reducedMotion);
    const opacity = halo.current.material.uniforms.uOpacity;
    opacity.value = ease(opacity.value, open ? 0.55 : hovered ? 0.2 : 0, 6, delta, reducedMotion);
    halo.current.visible = opacity.value > 0.01;
  });

  return (
    <Interactive id={id} spot={spot} hull={chestHull()} open={open} reducedMotion={reducedMotion} shadow={[1.7, 1.6, 1]} darkness={CHEST_LIGHT.shadow}>
      <mesh ref={body} geometry={chestBody()} material={material} />
      <mesh ref={lid} geometry={chestLid()} material={material} position={CHEST_HINGE} />
      <Label text={label} position={[0, 0.25, 0.485]} width={0.68} />
      <mesh ref={item} geometry={itemMesh} material={itemMaterial} visible={false} />
      <mesh ref={halo} position={[0, 0.85, 0.1]} scale={2.9} material={glow} visible={false} renderOrder={3}>
        <planeGeometry />
      </mesh>
    </Interactive>
  );
}
