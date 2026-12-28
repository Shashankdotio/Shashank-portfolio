import { Analytics } from '@vercel/analytics/react';
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { PANELS } from "./components/panels";
import { RecruiterButton } from "./components/recruiter/RecruiterButton";
import { RecruiterView } from "./components/recruiter/RecruiterView";
import { CreditsSign } from "./components/ui/CreditsSign";
import { Hotbar } from "./components/ui/Hotbar";
import { Hotspots } from "./components/ui/Hotspots";
import { Loader } from "./components/ui/Loader";
import { Panel } from "./components/ui/Panel";
import { SoundToggle } from "./components/ui/SoundToggle";
import { Tip } from "./components/ui/Tip";
import { WorldBoundary } from "./components/ui/WorldBoundary";
import { profile } from "./constants/data";
import { RECRUITER, SECTIONS, isSection } from "./constants/sections";
import { hushMusic, playClick } from "./lib/audio";
import { report } from "./lib/loading";
import { detectQuality } from "./lib/quality";
import { useMediaQuery } from "./lib/useMediaQuery";
import { usePresence } from "./lib/usePresence";
import { useSectionRoute } from "./lib/useSectionRoute";
import { useSound } from "./lib/useSound";

const loadWorld = () => import("./world/World");
const World = lazy(loadWorld);

export default function App() {
  const [route, open, close] = useSectionRoute();
  const recruiting = route === RECRUITER;
  const activeId = recruiting ? null : route;
  const [preset, setPreset] = useState(detectQuality); // null: no 3D
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(false); // finished frames exist
  const [entered, setEntered] = useState(false); // the visitor is inside
  const [origin, setOrigin] = useState(null);
  const [explored, setExplored] = useState(Boolean(activeId)); // has opened something
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [shownId, leaving] = usePresence(activeId, reducedMotion ? 0 : 260);
  const [showRecruiter, recruiterLeaving] = usePresence(recruiting, reducedMotion ? 0 : 220);
  const hotspots = useRef({});
  const scene = useRef(null);

  // A lost GPU context gets one fresh start; after that, the still image stays
  const onLost = useCallback(() => {
    setReady(false);
    setAttempt((n) => n + 1);
  }, []);
  const has3d = preset !== null && attempt < 2;
  // Without 3D there is nothing to wait for
  const inside = entered || !has3d;
  const [showLoader, loaderLeaving] = usePresence(!inside, reducedMotion ? 0 : 950);
  const [sound, toggleSound] = useSound({ ready, inside });

  useEffect(() => {
    if (!has3d) return;
    loadWorld().then(() => report("world"), () => setPreset(null));
    const fonts = ['500 40px "Pixelify Sans"', '400 16px "Hanken Grotesk"'];
    Promise.allSettled(fonts.map((f) => document.fonts.load(f))).then(() => report("assets"));
  }, [has3d]);

  // Someone following a link to a section wants the section, not a door
  const onReady = useCallback(() => {
    setReady(true);
    if (isSection(window.location.hash.slice(1))) setEntered(true);
  }, []);

  // Its sound button is out of reach under the Recruiter View, so go quiet there
  useEffect(() => hushMusic(recruiting), [recruiting]);

  const enter = useCallback(() => {
    playClick(); // inside the click itself, which is what lets browsers play sound
    setEntered(true);
    // The button is about to vanish: carry on from the scene, not the page top
    requestAnimationFrame(() => scene.current?.focus({ preventScroll: true }));
  }, []);

  const select = useCallback(
    (id) => {
      setExplored(true);
      if (id === activeId) return close();
      const box = hotspots.current[id]?.getBoundingClientRect();
      setOrigin(box ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : null);
      open(id);
    },
    [activeId, open, close]
  );

  const panel = shownId && inside && PANELS[shownId];
  const icon = SECTIONS.find((s) => s.id === shownId)?.icon;

  return (
    <div className="stage" data-ready={ready && has3d ? "" : undefined} data-panel={activeId ?? undefined}>
      <div className="world" onClick={activeId ? close : undefined}>
        <picture className="world-still">
          <source media="(max-aspect-ratio: 66/100)" srcSet="/optimized/world-portrait.webp" />
          <img src="/optimized/world-wide.webp" alt="" />
        </picture>
        {has3d && (
          <WorldBoundary key={attempt} onError={onLost}>
            <Suspense fallback={null}>
              <World
                preset={preset}
                activeId={inside ? activeId : null}
                hotspots={hotspots}
                reducedMotion={reducedMotion}
                entered={inside}
                paused={recruiting}
                onReady={onReady}
                onLost={onLost}
              />
            </Suspense>
          </WorldBoundary>
        )}
      </div>

      <RecruiterButton onClick={() => open(RECRUITER)} />

      <div className="interface" inert={!inside}>
        <header className="title">
          <h1>{profile.name}</h1>
          <p>{profile.tagline}</p>
          <Tip inside={inside} dismissed={explored}>
            {has3d ? "Choose a chest to explore" : "Choose a section to explore"}
          </Tip>
        </header>

        <main ref={scene} tabIndex={-1}>
          {has3d && (
            <Hotspots
              elements={hotspots}
              activeId={activeId}
              onSelect={select}
            />
          )}
          {panel && (
            <Panel
              key={shownId}
              id={shownId}
              title={panel.title}
              icon={icon}
              variant={panel.variant}
              leaving={leaving}
              origin={origin}
              onClose={close}
            >
              <panel.Content />
            </Panel>
          )}
        </main>

        <Hotbar activeId={activeId} onSelect={select} />
        <CreditsSign />
        <SoundToggle on={sound} onToggle={toggleSound} />
      </div>

      {showLoader && (
        <Loader
          ready={ready}
          leaving={loaderLeaving}
          sound={sound}
          onToggleSound={toggleSound}
          onEnter={enter}
        />
      )}

      {showRecruiter && <RecruiterView leaving={recruiterLeaving} onClose={close} />}
      <Analytics />
    </div>
  );
}
