import { useEffect, useSyncExternalStore } from "react";
import { attachAudio, enterWorld, isMuted, preloadEffects, preloadMusic, subscribeMuted, toggleMuted } from "./audio";

/** Connects the audio manager to the page. Returns [is sound on, toggle]. */
export function useSound({ ready, inside }) {
  const muted = useSyncExternalStore(subscribeMuted, isMuted);

  useEffect(() => {
    preloadEffects();
    return attachAudio();
  }, []);

  useEffect(() => {
    if (ready || inside) preloadMusic();
  }, [ready, inside]);

  useEffect(() => {
    if (inside) enterWorld();
  }, [inside]);

  return [!muted, toggleMuted];
}
