import { useEffect, useState } from "react";

/** Keeps the last value mounted for `ms` after it clears, for exit motion. */
export function usePresence(value, ms) {
  const [shown, setShown] = useState(value);
  if (value && value !== shown) setShown(value);
  const leaving = !value && Boolean(shown);

  useEffect(() => {
    if (!leaving) return;
    const id = setTimeout(() => setShown(null), ms);
    return () => clearTimeout(id);
  }, [leaving, ms]);

  return [shown, leaving];
}
