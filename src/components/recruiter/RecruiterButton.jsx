/** Always on screen, even while the world loads: the quick way to the facts. */
export function RecruiterButton({ onClick }) {
  return (
    <button type="button" className="recruiter-button" onClick={onClick} aria-haspopup="dialog">
      <svg viewBox="0 0 16 16" width="18" height="18" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true">
        <path d="M5 2h6v1h1v2h3v4H9V8H7v1H1V5h3V3h1zM6 4v1h4V4zM1 10h6v1h2v-1h6v4H1z" />
      </svg>
      Recruiter View
      <svg className="recruiter-button-arrow" viewBox="0 0 10 10" width="10" height="10" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true">
        <path d="M3 1h6v6H8V3H7V2H3zM6 3h1v1H6zM5 4h1v1H5zM4 5h1v1H4zM3 6h1v1H3zM2 7h1v1H2zM1 8h1v1H1z" />
      </svg>
    </button>
  );
}
