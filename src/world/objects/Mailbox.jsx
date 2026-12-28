import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { getHover } from "../../lib/hover";
import { createBlockMaterial } from "../materials";
import { ease, spring } from "../motion";
import { Interactive, Label } from "./Interactive";
import { MAILBOX_HINGE, itemGeometry, mailboxBody, mailboxDoor, mailboxHull } from "./models";

export function Mailbox({ id, label, spot, look, open, reducedMotion }) {
  const body = useRef(null);
  const door = useRef(null);
  const letter = useRef(null);
  const anim = useRef({ door: { x: 0, v: 0 }, letter: 0, time: 0 });

  const material = useMemo(() => createBlockMaterial(look, { emit: 0.6 }), [look]);
  const letterMaterial = useMemo(() => createBlockMaterial(look, { cutout: true, wrap: 1 }), [look]);
  const letterMesh = useMemo(() => itemGeometry("envelope"), []);

  useFrame((_, delta) => {
    const a = anim.current;
    const hovered = getHover() === id;
    a.time += delta;
    const target = open ? 1.75 : hovered ? 0.32 : 0;
    door.current.rotation.x = Math.max(-0.02, spring(a.door, target, delta, reducedMotion, 80, 9));

    // The letter slides out toward the viewer, then floats up
    a.letter = ease(a.letter, open ? 1 : 0, open ? 2.2 : 6, delta, reducedMotion);
    const out = Math.min(1, a.letter * 1.8);
    const up = Math.max(0, (a.letter - 0.45) / 0.55);
    letter.current.visible = a.letter > 0.02;
    letter.current.position.set(0, 1.13 + up * 0.7 + (reducedMotion ? 0 : Math.sin(a.time * 1.7) * 0.03 * up), 0.1 + out * 0.7);
    letter.current.rotation.x = -(1 - up) * 1.1;
    letter.current.scale.setScalar(0.5 + up * 0.3);

    const { uHover } = body.current.material.uniforms;
    uHover.value = ease(uHover.value, hovered || open ? 0.55 : 0, 10, delta, reducedMotion);
  });

  return (
    <Interactive id={id} spot={spot} hull={mailboxHull()} open={open} reducedMotion={reducedMotion} shadow={[1.1, 1.1, 1]}>
      <mesh ref={body} geometry={mailboxBody()} material={material} />
      <mesh ref={door} geometry={mailboxDoor()} material={material} position={MAILBOX_HINGE} />
      <Label text={label} position={[0, 0.53, 0.155]} width={0.68} />
      <mesh ref={letter} geometry={letterMesh} material={letterMaterial} visible={false} />
    </Interactive>
  );
}
