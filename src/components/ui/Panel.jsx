import { useEffect, useRef } from "react";
import { spriteUrl } from "../../lib/sprites";

/**
 * The shell around every section. It knows nothing about its content; all of
 * its look lives in styles/panel.css behind a handful of custom properties.
 */
export function Panel({ id, title, icon, variant, leaving, origin, onClose, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const opener = document.activeElement;
    const panel = ref.current;
    panel.focus({ preventScroll: true });
    return () => {
      // Hand focus back only if it was still inside the panel
      if (!document.activeElement || document.activeElement === document.body || panel.contains(document.activeElement))
        opener?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <section
      ref={ref}
      id={`panel-${id}`}
      className={`panel${variant ? ` panel--${variant}` : ""}`}
      data-leaving={leaving ? "" : undefined}
      role="dialog"
      aria-labelledby={`panel-title-${id}`}
      tabIndex={-1}
      style={origin && { "--origin-x": `${origin.x}px`, "--origin-y": `${origin.y}px` }}
    >
      <header className="panel-header">
        <img src={spriteUrl(icon)} alt="" width="32" height="32" />
        <h2 id={`panel-title-${id}`}>{title}</h2>
        <button type="button" className="panel-close" onClick={onClose} aria-label={`Close ${title}`}>
          <svg viewBox="0 0 12 12" width="18" height="18" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true">
            <path d="M1 1h2v2H1zM3 3h2v2H3zM5 5h2v2H5zM7 7h2v2H7zM9 9h2v2H9zM9 1h2v2H9zM7 3h2v2H7zM3 7h2v2H3zM1 9h2v2H1z" />
          </svg>
        </button>
      </header>
      <div className="panel-body">{children}</div>
    </section>
  );
}

/** Text link with a drawn arrow; external links open in a new tab. */
export function PanelLink({ href, children, download }) {
  const external = href.startsWith("http");
  return (
    <a
      className="panel-link"
      href={href}
      download={download}
      {...(external && { target: "_blank", rel: "noopener noreferrer" })}
    >
      {children}
      {external && (
        <>
          <svg viewBox="0 0 10 10" width="10" height="10" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true">
            <path d="M3 1h6v6H8V3H7V2H3zM6 3h1v1H6zM5 4h1v1H5zM4 5h1v1H4zM3 6h1v1H3zM2 7h1v1H2zM1 8h1v1H1z" />
          </svg>
          <span className="visually-hidden"> (opens in a new tab)</span>
        </>
      )}
    </a>
  );
}
