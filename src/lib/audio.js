// The one place sound happens. Three recordings from src/audio, each fetched
// and decoded once, then played from memory:
//
//   Subwoofer Lullaby   background music, looped
//   Chest Opening       two takes in one file: the lid opening, then closing
//   Click               buttons, tiles, the mailbox and the contact board
//
// Music and effects have their own volume, behind one mute switch.

// Collected by pattern so that a missing recording is silence, not a crash
const FILES = import.meta.glob("../audio/*.mp3", { eager: true, query: "?url", import: "default" });
const URLS = {
  music: FILES["../audio/Minecraft_-_Subwoofer_Lullaby-640212-mobiles24.mp3"],
  chest: FILES["../audio/Minecraft Chest Opening - QuickSounds.com.mp3"],
  click: FILES["../audio/Minecraft Click - QuickSounds.com.mp3"],
};

const MUSIC_VOLUME = 0.28; // quiet, but enough to carry the soft opening bars
const EFFECTS_VOLUME = 0.42;

// Where each sound sits inside its recording, in seconds
const CHEST_OPEN = { from: 0.742, until: 1.28 };
const CHEST_CLOSE = { from: 2.288, until: 2.82 };
/** How far into the closing take the lid is heard to shut. */
const CLOSE_THUD = 2.585 - CHEST_CLOSE.from;
const CLICK = { from: 0.604, until: 0.7 }; // 0.6 s of silence comes first

// The lullaby fades in quietly and dies away at the end. Overlapping the two
// makes one continuous piece.
const MUSIC = { from: 0.11, until: 67.7, overlap: 3.2 };

const MUTED = "sakura-muted";
const readMuted = () => {
  try {
    return sessionStorage.getItem(MUTED) === "yes";
  } catch {
    return false;
  }
};

let muted = readMuted();
const listeners = new Set();

let context = null;
let music = null; // { bus, playing }
let effects = null;
let inside = false; // the visitor has entered the world
let hushed = false; // something quiet is open over the world
let gestured = false; // and has clicked, tapped or typed something
let resting; // timer that suspends the context once a mute has faded out
const buffers = {}; // name -> Promise<AudioBuffer | null>

// ---------------------------------------------------------------- Loading

/** Decodes without an AudioContext, which browsers only allow after a gesture. */
async function fetchBuffer(name) {
  try {
    if (!URLS[name]) throw new Error("file not found");
    const response = await fetch(URLS[name]);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const decoder = new OfflineAudioContext(2, 1, 44100);
    return await decoder.decodeAudioData(await response.arrayBuffer());
  } catch (error) {
    console.warn(`Sound "${name}" is unavailable:`, error.message);
    return null;
  }
}

const load = (name) => (buffers[name] ??= fetchBuffer(name).then((b) => (buffers[name].ready = b)));

/** Fetches the short sounds, so the very first click can be heard on time. */
export function preloadEffects() {
  load("click");
  load("chest");
}

/** Gets the music and the engine ready, once the heavy 3D loading is over. */
export function preloadMusic() {
  if (muted) return;
  load("music");
  prepare();
}

// ---------------------------------------------------------------- Engine

/**
 * Builds the engine, silent and suspended. Doing this before the first click
 * matters: opening the audio device can take over a tenth of a second, which
 * would otherwise land between the click and its sound.
 */
function prepare() {
  const Context = window.AudioContext ?? window.webkitAudioContext;
  if (context || !Context) return;
  context = new Context();
  const bus = (volume) => {
    const gain = context.createGain();
    gain.gain.value = volume;
    gain.connect(context.destination);
    return gain;
  };
  music = { bus: bus(0), playing: false };
  effects = bus(EFFECTS_VOLUME);
}

/**
 * Tells iOS what kind of sound this is. Left alone it files web audio under
 * "ambient", which the silent switch on the side of an iPhone mutes entirely;
 * "playback" is what music apps use. Handed back when muted, so the visitor's
 * own music is only ever interrupted while the garden is actually playing.
 */
function claimSpeaker(claim) {
  try {
    if (navigator.audioSession) navigator.audioSession.type = claim ? "playback" : "auto";
  } catch {
    // Not every version allows changing it
  }
}

/** Lets sound out. Browsers only accept this inside a click, tap or key press. */
function wake() {
  if (muted || document.hidden) return;
  gestured = true;
  claimSpeaker(true);
  prepare();
  clearTimeout(resting);
  // iOS has a third state, "interrupted", after a call or a locked screen
  if (!context || context.state === "running") return;
  context.resume().catch(() => {});
  // Older iPhones stay locked until something is played inside the tap itself
  const silence = context.createBufferSource();
  silence.buffer = context.createBuffer(1, 1, context.sampleRate);
  silence.connect(context.destination);
  silence.start(0);
}

function glide(param, value, seconds) {
  const now = context.currentTime;
  param.cancelScheduledValues(now);
  param.setValueAtTime(param.value, now);
  param.setTargetAtTime(value, now, seconds / 3);
}

/**
 * Blends the fading end of the track into its quiet beginning, in place, and
 * loops from just after the beginning. The loop is part of the sound itself, so
 * no timer can be late for it.
 */
function closeLoop(buffer) {
  const rate = buffer.sampleRate;
  const start = Math.floor(MUSIC.from * rate);
  const end = Math.min(buffer.length, Math.floor(MUSIC.until * rate));
  const overlap = Math.floor(MUSIC.overlap * rate);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < overlap; i++) {
      const t = (i / overlap) * (Math.PI / 2);
      const at = end - overlap + i;
      data[at] = data[at] * Math.cos(t) + data[start + i] * Math.sin(t);
    }
  }
  return { loopStart: (start + overlap) / rate, loopEnd: end / rate };
}

const musicVolume = () => (hushed ? 0 : MUSIC_VOLUME);

/** Starts the music the first time; afterwards only its volume ever changes. */
async function playMusic() {
  if (!context || !inside || !gestured || muted) return;
  glide(music.bus.gain, musicVolume(), 3.5);
  if (music.playing) return;
  music.playing = true;
  const buffer = await load("music");
  if (!buffer || !context) return;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  Object.assign(source, closeLoop(buffer));
  source.connect(music.bus);
  source.start(0, MUSIC.from);
  // Fade in from when it actually starts, not from when it was asked for
  music.bus.gain.cancelScheduledValues(0);
  music.bus.gain.value = 0;
  if (!muted) glide(music.bus.gain, musicVolume(), 3.5);
}

/** Plays part of an effect. The buffer is shared; the node is throwaway. */
function playPart(name, { from, until }, { skip = 0, delay = 0, volume = 1 } = {}) {
  const buffer = buffers[name]?.ready;
  // Never queue while silent, or it would all burst out on waking
  if (!buffer || muted || !context || context.state === "closed") return null;
  // On a struggling device it can come so late that the moment has passed
  if (from + skip >= until - 0.02) return null;
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = buffer;
  gain.gain.value = volume;
  source.connect(gain).connect(effects);
  source.onended = () => gain.disconnect();
  source.start(context.currentTime + delay, from + skip, until - from - skip);
  return {
    stop() {
      gain.gain.setTargetAtTime(0, context.currentTime, 0.012);
      source.stop(context.currentTime + 0.06);
    },
  };
}

// ---------------------------------------------------------------- Effects

let clickedAt = -Infinity;

/** The interface click. One interaction makes one click, however many events. */
export function playClick() {
  const now = performance.now();
  if (now - clickedAt < 80) return;
  clickedAt = now;
  wake();
  playPart("click", CLICK);
}

// All four chests share one voice: a new sound replaces the last, so sweeping
// across them can never pile up.
const chest = { owner: null, kind: null, at: -Infinity, sound: null, waiting: null };
const BREATH = 170; // ms a chest keeps the voice before another may take it

/** `offset` is where in the take to begin; negative means wait that long. */
function chestSay(owner, kind, part, offset = 0) {
  if (!gestured || context?.state !== "running") return;
  clearTimeout(chest.waiting);
  const asked = performance.now();
  const start = () => {
    chest.waiting = null;
    chest.sound?.stop();
    // If it had to wait, join in where the lid has got to by now
    const from = offset + (performance.now() - asked) / 1000;
    const sound = playPart("chest", part, { skip: Math.max(0, from), delay: Math.max(0, -from) });
    Object.assign(chest, { owner, kind, at: performance.now(), sound });
  };
  const hold = BREATH - (asked - chest.at);
  // During a quick sweep only the chests you pause on get to speak
  if (hold > 0 && chest.owner !== owner) chest.waiting = setTimeout(start, hold);
  else start();
}

/** A chest's lid has started to open. */
export function playChestOpen(owner) {
  const now = performance.now();
  // Hovering and then clicking straight away is one opening, already sounding
  if (chest.owner === owner && chest.kind === "open" && now - chest.at < 450) return;
  chestSay(owner, "open", CHEST_OPEN);
}

/**
 * A chest's lid has started to fall and will shut in `lands` seconds. The take
 * is entered part-way, or held back, so its thud falls on that moment.
 */
export function playChestClose(owner, lands) {
  const since = performance.now() - chest.at;
  // Gliding from one chest to the next: the one being opened is what you hear
  if (chest.owner !== owner && chest.kind === "open" && since < 300) return;
  // Still on its way down from a moment ago: one fall, one sound
  if (chest.owner === owner && chest.kind === "close" && since < 450) return;
  // Sound leaves the speakers a little after it is played; allow for that too
  const latency = Math.min(0.05, context?.outputLatency || context?.baseLatency || 0);
  chestSay(owner, "close", CHEST_CLOSE, CLOSE_THUD - lands + latency);
}

// ---------------------------------------------------------------- Controls

/** The visitor has entered: let the music begin. */
export function enterWorld() {
  inside = true;
  playMusic();
}

/** Fades the music out, or back in from where it has got to. */
export function hushMusic(quiet) {
  if (quiet === hushed) return;
  hushed = quiet;
  if (context && music.playing && !muted) glide(music.bus.gain, musicVolume(), quiet ? 0.6 : 2);
}

export function toggleMuted() {
  muted = !muted;
  try {
    sessionStorage.setItem(MUTED, muted ? "yes" : "no");
  } catch {
    // Fine: it just won't be remembered
  }
  if (!muted) {
    wake();
    if (context) {
      glide(effects.gain, EFFECTS_VOLUME, 0.05);
      playMusic();
    }
  } else if (context) {
    glide(music.bus.gain, 0, 0.7);
    glide(effects.gain, 0, 0.1);
    // Suspending holds the music's place, so unmuting picks up where it was
    clearTimeout(resting);
    resting = setTimeout(() => {
      context?.suspend();
      claimSpeaker(false);
    }, 1200);
  }
  listeners.forEach((notify) => notify());
}

export const isMuted = () => muted;
export const subscribeMuted = (notify) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

/**
 * Keeps sound alive for as long as the page is: resumes it on the next gesture
 * if the browser refused or interrupted it (a phone call, a deep link straight
 * into a section), and goes quiet in a background tab. Returns a cleanup.
 */
export function attachAudio() {
  const onGesture = () => {
    // Some browsers allow sound from the start, so running isn't proof of music
    if (!inside || muted || (context?.state === "running" && music.playing)) return;
    wake();
    playMusic();
  };
  const onVisibility = () => {
    if (!context || muted) return;
    if (document.hidden) context.suspend();
    else if (gestured) wake();
  };
  // pointerup and click are the gestures iOS accepts; keydown is for keyboards
  const gestures = ["pointerup", "click", "keydown"];
  gestures.forEach((type) => window.addEventListener(type, onGesture, true));
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    gestures.forEach((type) => window.removeEventListener(type, onGesture, true));
    document.removeEventListener("visibilitychange", onVisibility);
    clearTimeout(resting);
    clearTimeout(chest.waiting);
    context?.close();
    context = music = effects = null;
    chest.sound = chest.owner = chest.kind = null;
  };
}
