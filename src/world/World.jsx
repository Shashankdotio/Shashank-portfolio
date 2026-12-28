import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { SECTIONS } from "../constants/sections";
import { subscribeHover } from "../lib/hover";
import { nextPaint, report } from "../lib/loading";
import { QUALITY } from "../lib/quality";
import { Ambience } from "./Ambience";
import { CameraRig } from "./CameraRig";
import { Foreground } from "./Foreground";
import { FramePacer } from "./FramePacer";
import { Canopy, Meadow, Terrain } from "./Garden";
import { Moon } from "./Moon";
import { Pond } from "./Pond";
import { getLayout, layoutName } from "./layouts";
import { createLook } from "./materials";
import { hangMoon, tickLook } from "./motion";
import { RenderPipeline } from "./RenderPipeline";
import { Chest } from "./objects/Chest";
import { ContactSign } from "./objects/ContactSign";
import { Mailbox } from "./objects/Mailbox";

const OBJECTS = { chest: Chest, mailbox: Mailbox, sign: ContactSign };
const PARTS = 4; // terrain, canopy, meadow, everything else

function Scene({ quality, preset, activeId, hotspots, reducedMotion, live, onReady, onLost }) {
  const look = useMemo(() => createLook(quality), [quality]);
  const water = useRef(null);
  useEffect(() => () => look.uniforms.uMap.value.dispose(), [look]);
  const invalidate = useThree((s) => s.invalidate);
  const name = useThree((s) => layoutName(s.size.width / s.size.height));
  const layout = getLayout(name);

  // Build one part per paint, so the loading screen keeps moving
  const [parts, setParts] = useState(0);
  useEffect(() => {
    report("textures");
    report("planting", parts / PARTS);
    if (parts === PARTS) return;
    let stop = false;
    nextPaint().then(() => !stop && setParts(parts + 1));
    return () => {
      stop = true;
    };
  }, [parts]);

  useEffect(() => {
    hangMoon(look, layout.moon);
  }, [layout, look]);

  // Runs before every other frame callback: mounted first
  useFrame((_, delta) => tickLook(look, reducedMotion || !live ? 0 : Math.min(delta, 0.1)));

  // With reduced motion nothing renders on its own, so ask for a frame
  // whenever something the visitor did needs to show.
  useEffect(() => {
    invalidate();
  }, [activeId, layout, live, invalidate]);
  useEffect(() => subscribeHover(() => invalidate()), [invalidate]);

  return (
    <>
      <CameraRig layout={layout} activeId={activeId} hotspots={hotspots} reducedMotion={reducedMotion} live={live} />
      {parts > 0 && (
        <>
          <Terrain look={look} />
          <Moon look={look} />
          <Pond ref={water} look={look} />
        </>
      )}
      {parts > 1 && <Canopy look={look} layout={layout} />}
      {parts > 2 && <Meadow look={look} layout={layout} />}
      {parts > 3 && (
        <>
          {SECTIONS.map(({ id, label, object, icon }) => {
            const Model = OBJECTS[object];
            return (
              <Model
                key={id}
                label={label.toUpperCase()}
                icon={icon}
                spot={layout.objects[id]}
                look={look}
                id={id}
                open={activeId === id}
                reducedMotion={reducedMotion}
              />
            );
          })}
          <Ambience look={look} budget={quality.budget} />
          <Foreground look={look} layout={layout} />
          <RenderPipeline
            look={look}
            quality={quality}
            preset={preset}
            layout={layout}
            water={water}
            live={live}
            focused={Boolean(activeId)}
            reducedMotion={reducedMotion}
            onReady={onReady}
            onLost={onLost}
          />
        </>
      )}
    </>
  );
}

/**
 * The single 3D scene. Loaded lazily; the page works without it. It prepares
 * itself as soon as it mounts, calls onReady, and holds still until `entered`,
 * and again whenever it is `paused`.
 */
export default function World({ preset, activeId, reducedMotion, entered, paused, onReady, onLost, ...scene }) {
  // Settled during preparation, then fixed for the visit
  const [profile, setProfile] = useState(null);
  const live = entered && profile !== null;

  const handleReady = useCallback(
    (settled) => {
      setProfile(settled);
      onReady();
    },
    [onReady]
  );

  // Unmounting releases the WebGL context too; that isn't a loss to report
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Reading a panel doesn't need 60 frames of petals a second
  const fps = !live || paused || reducedMotion ? 0 : activeId ? Math.min(profile.fps, 40) : profile.fps;

  return (
    <Canvas
      flat
      // Canvas re-applies this on every render, so the settled value must live here
      dpr={profile?.scale}
      frameloop={reducedMotion ? "demand" : "never"}
      gl={{ antialias: false, alpha: false, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: 40, near: 0.1, far: 90 }}
      onCreated={({ gl }) =>
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          if (mounted.current) onLost();
        })
      }
      aria-hidden="true"
    >
      <Scene
        quality={QUALITY[preset]}
        preset={preset}
        activeId={activeId}
        reducedMotion={reducedMotion}
        live={live}
        onReady={handleReady}
        onLost={onLost}
        {...scene}
      />
      <FramePacer fps={fps} />
    </Canvas>
  );
}
