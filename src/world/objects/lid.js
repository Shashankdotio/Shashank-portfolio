import { playChestClose, playChestOpen } from "../../lib/audio";
import { spring } from "../motion";

/** Runs the lid's own spring ahead of time to see when it will come to rest. */
function timeToLand(lid, target, stiffness, damping) {
  const ahead = { x: lid.x, v: lid.v };
  for (let frame = 1; frame <= 60; frame++)
    // The lid takes its first step in this very frame, hence the minus one
    if (spring(ahead, target, 1 / 60, false, stiffness, damping) >= target - 0.02) return (frame - 1) / 60;
  return 0.25;
}

/**
 * Gives a chest lid its voice. Called with the lid's live position whenever it
 * is told to go somewhere new, so what you hear is what the lid really does: a
 * lid caught half open and sent back down closes from there.
 *
 * Angles are negative when open.
 */
export function voiceLid(id, lid, target, { still, stiffness, damping }) {
  const travel = target - lid.x;
  if (travel < -0.05) playChestOpen(id);
  else if (travel > 0.05) playChestClose(id, still ? 0 : timeToLand(lid, target, stiffness, damping));
}
