import { useEffect, useState } from "react";
import { spriteUrl } from "../../lib/sprites";

const SEEN = "sakura-tip-seen";
const SHOW_AFTER = 1100; // once the loading screen has finished fading
const SHOW_FOR = 6000;
const FADE = 450;

const alreadySeen = () => {
  try {
    return sessionStorage.getItem(SEEN) === "yes";
  } catch {
    return false;
  }
};

/**
 * A tutorial tip, like the ones a new world greets you with. It appears once
 * per visit, a moment after entering, and leaves on its own or as soon as
 * `dismissed` says the visitor has worked it out.
 */
export function Tip({ inside, dismissed, children }) {
  const [phase, setPhase] = useState(() => (alreadySeen() ? "done" : "waiting"));

  // Whatever ends it, it stays ended
  if (dismissed && phase === "waiting") setPhase("done");
  if (dismissed && phase === "showing") setPhase("leaving");

  useEffect(() => {
    if (!inside || phase === "done") return;
    const next = { waiting: ["showing", SHOW_AFTER], showing: ["leaving", SHOW_FOR], leaving: ["done", FADE] }[phase];
    const timer = setTimeout(setPhase, next[1], next[0]);
    return () => clearTimeout(timer);
  }, [inside, phase]);

  useEffect(() => {
    if (phase === "waiting") return;
    try {
      sessionStorage.setItem(SEEN, "yes");
    } catch {
      // Then it may greet them again after a refresh; no harm done
    }
  }, [phase]);

  return (
    <div className="tip-area" role="status">
      {(phase === "showing" || phase === "leaving") && (
        <div className="tip" data-leaving={phase === "leaving" ? "" : undefined}>
          <img src={spriteUrl("chest")} alt="" width="32" height="32" />
          <span>{children}</span>
        </div>
      )}
    </div>
  );
}
