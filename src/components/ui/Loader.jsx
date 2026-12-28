import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createBlockArt } from "../../lib/blockArt";
import { getProgress, subscribe } from "../../lib/loading";
import { SoundIcon } from "./SoundToggle";

/**
 * Stage one shows real preparation work; stage two waits for the visitor.
 * `ready` is only true once finished frames of the garden have been drawn.
 */
export function Loader({ ready, leaving, sound, onToggleSound, onEnter }) {
  const { percent, label } = useSyncExternalStore(subscribe, getProgress);
  const [art] = useState(createBlockArt);
  const enter = useRef(null);

  useEffect(() => {
    if (ready) enter.current?.focus({ preventScroll: true });
  }, [ready]);

  return (
    <div className="loader" style={art} data-ready={ready ? "" : undefined} data-leaving={leaving ? "" : undefined}>
      <div className="loader-block" aria-hidden="true">
        <div className="block">
          <i className="block-top" />
          <i className="block-bottom" />
          <i />
          <i />
          <i />
          <i />
        </div>
        <span className="block-shadow" />
      </div>

      {ready ? (
        <div className="loader-stage" key="ready">
          <h2>WORLD READY</h2>
          <button ref={enter} type="button" className="mc-button" onClick={onEnter} disabled={leaving}>
            ENTER WORLD
          </button>
          <button type="button" className="loader-sound" onClick={onToggleSound} aria-pressed={sound}>
            <SoundIcon on={sound} />
            Garden sounds: {sound ? "on" : "off"}
          </button>
        </div>
      ) : (
        <div className="loader-stage" key="loading">
          <h2>Preparing world</h2>
          <p role="status">{label}</p>
          <div className="loader-bar" role="progressbar" aria-label="Loading the world" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
            <span style={{ transform: `scaleX(${percent / 100})` }} />
          </div>
          <p className="loader-percent">{percent}%</p>
        </div>
      )}
    </div>
  );
}
