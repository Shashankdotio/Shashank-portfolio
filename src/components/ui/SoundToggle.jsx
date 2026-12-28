export function SoundIcon({ on }) {
  return (
    <svg viewBox="0 0 16 16" width="22" height="22" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true">
      <path d="M2 6h2v4H2zM4 5h1v6H4zM5 4h1v8H5zM6 3h1v10H6zM7 2h1v12H7z" />
      {on ? (
        <path d="M9 6h1v4H9zM11 5h1v6h-1zM13 3h1v10h-1z" />
      ) : (
        <path d="M10 6h1v1h-1zM11 7h1v2h-1zM12 7h1v2h-1zM10 9h1v1h-1zM13 6h1v1h-1zM13 9h1v1h-1z" />
      )}
    </svg>
  );
}

export function SoundToggle({ on, onToggle }) {
  return (
    <button
      type="button"
      className="sound-toggle"
      onClick={onToggle}
      aria-pressed={on}
      aria-label="Ambient sound"
      title={on ? "Mute garden sounds" : "Play garden sounds"}
    >
      <SoundIcon on={on} />
    </button>
  );
}
