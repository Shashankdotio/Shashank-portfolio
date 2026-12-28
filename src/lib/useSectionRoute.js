import { useCallback, useEffect, useRef, useState } from "react";
import { RECRUITER, isSection } from "../constants/sections";

const fromHash = () => {
  const id = window.location.hash.slice(1);
  return isSection(id) || id === RECRUITER ? id : null;
};

/**
 * The open section (or the Recruiter View) lives in the URL hash, so /#projects is shareable and the
 * phone's back button closes a panel instead of leaving the site.
 */
export function useSectionRoute() {
  const [activeId, setActiveId] = useState(fromHash);
  const goingBack = useRef(false);

  useEffect(() => {
    const sync = () => {
      goingBack.current = false;
      setActiveId(fromHash());
    };
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  const open = useCallback((id) => {
    if (fromHash()) history.replaceState(history.state, "", `#${id}`);
    else history.pushState({ panel: true }, "", `#${id}`);
    setActiveId(id);
  }, []);

  const close = useCallback(() => {
    // Going back takes a moment; asking twice would leave the site altogether
    if (!fromHash() || goingBack.current) return;
    if (history.state?.panel) {
      goingBack.current = true;
      history.back();
    } else history.replaceState(null, "", window.location.pathname + window.location.search);
    setActiveId(null);
  }, []);

  return [activeId, open, close];
}
