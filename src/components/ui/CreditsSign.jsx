import { useEffect, useRef, useState } from "react";
import { credits } from "../../constants/data";
import { playClick } from "../../lib/audio";
import { createPlankArt } from "../../lib/blockArt";

/**
 * A little wooden sign tucked into a corner. Reading it swaps the word
 * "Credits" for the credits themselves, on a board of the same wood.
 */
export function CreditsSign() {
  const [open, setOpen] = useState(false);
  const [wood] = useState(createPlankArt);
  const root = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e) => !root.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <aside ref={root} className="credits" style={wood} aria-label="Credits">
      <button
        type="button"
        className="credits-sign"
        aria-expanded={open}
        aria-controls="credits-board"
        onClick={() => {
          playClick();
          setOpen(!open);
        }}
      >
        <span>Credits</span>
      </button>
      {open && (
        <div id="credits-board" className="credits-board">
          <dl>
            {credits.entries.map(({ role, name, detail }) => (
              <div key={role}>
                <dt>{role}</dt>
                <dd>
                  {name} — {detail}
                </dd>
              </div>
            ))}
          </dl>
          <p>{credits.notice}</p>
        </div>
      )}
    </aside>
  );
}
