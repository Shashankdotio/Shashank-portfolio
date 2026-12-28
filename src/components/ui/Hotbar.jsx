import { SECTIONS } from "../../constants/sections";
import { playClick } from "../../lib/audio";
import { setHover } from "../../lib/hover";
import { spriteUrl } from "../../lib/sprites";

/** Direct navigation, laid out like an inventory hotbar. */
export function Hotbar({ activeId, onSelect }) {
  return (
    <nav className="hotbar" aria-label="Portfolio sections">
      <ul>
        {SECTIONS.map(({ id, label, icon }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              className="hotbar-slot"
              aria-current={activeId === id ? "true" : undefined}
              onClick={(e) => {
                e.preventDefault();
                playClick();
                onSelect(id);
              }}
              onPointerEnter={(e) => e.pointerType === "mouse" && setHover(id)}
              onPointerLeave={() => setHover(null)}
              onFocus={(e) => e.target.matches(":focus-visible") && setHover(id)}
              onBlur={() => setHover(null)}
            >
              <img src={spriteUrl(icon)} alt="" width="32" height="32" draggable="false" />
              <span>{label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
