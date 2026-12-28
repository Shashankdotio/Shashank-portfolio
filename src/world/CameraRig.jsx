import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3 } from "three";
import { aimCamera, hotbarClearance, placeHotspots } from "./motion";
import { HOTSPOT_BOXES } from "./objects/models";

export function CameraRig({ layout, activeId, hotspots, reducedMotion, live }) {
  // Compare numbers, not the size object: React Three Fiber hands out a new,
  // identical one whenever Canvas re-renders, which must not reset the camera
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const size = useMemo(() => ({ width, height }), [width, height]);
  const clearance = useMemo(() => hotbarClearance(layout, size), [layout, size]);
  const pointer = useRef({ x: 0, y: 0 });
  const rig = useRef({ ready: false, time: 0, intro: 1, position: new Vector3(), look: new Vector3(), shift: { x: 0, y: 0 } });

  useEffect(() => {
    if (reducedMotion) return;
    // Mouse: follow it. Touch: a slow sideways swipe across the scene looks
    // around a little, then settles back when the finger lifts.
    const aim = (x, y, reach) => {
      pointer.current.x = ((x / window.innerWidth) * 2 - 1) * reach;
      pointer.current.y = -((y / window.innerHeight) * 2 - 1) * reach;
    };
    const onMove = (e) => {
      if (e.pointerType === "mouse") aim(e.clientX, e.clientY, 1);
      else if (!e.target.closest?.(".panel, .hotbar, .loader")) aim(e.clientX, e.clientY, 0.8);
    };
    const onLift = (e) => {
      if (e.pointerType !== "mouse") pointer.current.x = pointer.current.y = 0;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onLift);
    window.addEventListener("pointercancel", onLift);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onLift);
      window.removeEventListener("pointercancel", onLift);
    };
  }, [reducedMotion]);

  useEffect(() => {
    rig.current.ready = false; // cut, don't glide, when the layout changes
  }, [layout, size]);

  useFrame(({ camera }, delta) => {
    rig.current.time += Math.min(delta, 0.1);
    aimCamera(camera, rig.current, {
      layout,
      focus: activeId ? layout.objects[activeId] : null,
      size,
      clearance,
      pointer: pointer.current,
      delta,
      time: rig.current.time,
      live,
      snap: reducedMotion,
    });
    placeHotspots(camera, hotspots.current, layout, HOTSPOT_BOXES, size);
  });

  return null;
}
