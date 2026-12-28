import { useSyncExternalStore } from "react";
import { SECTIONS } from "../../constants/sections";
import { playClick } from "../../lib/audio";
import { getHover, setHover, subscribeHover } from "../../lib/hover";

const ACTION = { chest: "Open the", mailbox: "Open the", sign: "Read the" };
const NOUN = { chest: "chest", mailbox: "mailbox", sign: "sign" };

/**
 * Invisible buttons the 3D scene positions over its objects. Using real
 * buttons gives every object hover, touch, keyboard and screen-reader support.
 */
export function Hotspots({ elements, activeId, onSelect }) {
  const hoveredId = useSyncExternalStore(subscribeHover, getHover);
  return (
    <div className="hotspots" data-panel-open={activeId ? "" : undefined}>
      {SECTIONS.map(({ id, label, object }) => (
        <button
          key={id}
          ref={(el) => {
            elements.current[id] = el;
            return () => {
              elements.current[id] = null;
            };
          }}
          type="button"
          className="hotspot"
          data-hovered={hoveredId === id ? "" : undefined}
          aria-label={`${ACTION[object]} ${label} ${NOUN[object]}`}
          aria-expanded={activeId === id}
          onClick={(e) => {
            e.stopPropagation();
            if (object !== "chest") playClick(); // chests speak through their lids
            onSelect(id);
          }}
          onPointerEnter={(e) => e.pointerType === "mouse" && setHover(id)}
          onPointerLeave={() => setHover(null)}
          onFocus={(e) => e.target.matches(":focus-visible") && setHover(id)}
          onBlur={() => setHover(null)}
        >
          <span className="hotspot-tag">{label}</span>
        </button>
      ))}
    </div>
  );
}
