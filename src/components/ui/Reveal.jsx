import { useRef } from "react";
import { playClick } from "../../lib/audio";

/** Content that slides open and shut. Closed, it is out of reach as well as out
 * of sight: nothing inside can be tabbed to or read aloud. */
export function Reveal({ id, open, children }) {
  return (
    <div id={id} className="reveal" data-open={open ? "" : undefined} inert={!open}>
      <div>{children}</div>
    </div>
  );
}

/** The small stone button that opens and closes one or more Reveals. */
export function MoreButton({ open, onToggle, more, less, controls }) {
  const ref = useRef(null);

  const toggle = () => {
    playClick();
    onToggle(!open);
    // Folding up can carry the button off screen; bring it back with the reader
    if (open) setTimeout(() => ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 420);
  };

  return (
    <button ref={ref} type="button" className="more-button" onClick={toggle} aria-expanded={open} aria-controls={controls}>
      {open ? less : more}
      <svg viewBox="0 0 10 6" width="15" height="9" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true">
        <path d="M0 0h2v2H0zM2 2h2v2H2zM4 4h2v2H4zM6 2h2v2H6zM8 0h2v2H8z" />
      </svg>
    </button>
  );
}
