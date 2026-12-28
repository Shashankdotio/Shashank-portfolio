// Which object is under the cursor or focused. Kept outside React state: the 3D
// scene reads it inside its own frame loop, so moving the mouse across the
// chests never re-renders the canvas or touches the camera.

let current = null;
let leaving;
const listeners = new Set();

function change(id) {
  if (id === current) return;
  current = id;
  listeners.forEach((notify) => notify());
}

/**
 * Sets the hovered section, or null for none. Letting go waits a moment, so an
 * object drifting under a still cursor's edge doesn't flicker.
 */
export function setHover(id) {
  clearTimeout(leaving);
  if (id) change(id);
  else leaving = setTimeout(change, 90, null);
}

export const getHover = () => current;
export const subscribeHover = (notify) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};
