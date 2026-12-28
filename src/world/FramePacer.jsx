import { useEffect } from "react";
import { useThree } from "@react-three/fiber";

/**
 * Draws at a steady frame rate, or not at all with `fps` 0. Pair with
 * frameloop="never": going through invalidate() here would cost every other
 * frame.
 */
export function FramePacer({ fps }) {
  const advance = useThree((s) => s.advance);

  useEffect(() => {
    if (!fps) return;
    let raf;
    let last = 0;
    const interval = 1000 / fps - 3; // tolerance for vsync jitter
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (now - last < interval) return;
      last = now;
      advance(now / 1000);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [fps, advance]);

  return null;
}
