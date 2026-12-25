// The site's sound, on every page: small soft taps made right here, and one of Corvo's own
// built-in songs. Off until the button in the notch is pressed; the choice is kept.
// The song isn't downloaded before that.
const KEY = "corvo.sound";
const SONG = "/audio/echoes-in-blue.m4a";
const VOLUME = 0.28;
const btn = document.getElementById("snd");
let on = false;
try {
  on = localStorage.getItem(KEY) === "on";
} catch {}

/** Puts a line in the notch for a moment (or until the next one, with ms = 0). */
const live = document.getElementById("live");
let hush = 0;
export function say(text, ms = 3600) {
  if (!live) return;
  clearTimeout(hush);
  if (text) live.querySelector("span").textContent = text;
  live.classList.toggle("on", !!text);
  if (text && ms) hush = setTimeout(() => live.classList.remove("on"), ms);
}

// ---------- taps ----------
let ctx = null, out;
function ready() {
  if (!on) return false;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    out = ctx.createGain();
    out.gain.value = 0.5;
    out.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx.state === "running";
}
/** One soft note: a pitch that may slide, gone within `dur` seconds. */
function note(from, to, dur, vol, wait = 0, type = "sine") {
  const t = ctx.currentTime + wait;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}
const PLAY = {
  hover: () => note(880, 920, 0.05, 0.05),
  tap: () => note(420, 210, 0.09, 0.28, 0, "triangle"),
  listen: () => (note(520, 540, 0.12, 0.14), note(780, 800, 0.16, 0.14, 0.09)),
  done: () => (note(784, 784, 0.22, 0.13), note(1175, 1175, 0.36, 0.13, 0.1)),
  snap: () => note(190, 90, 0.12, 0.4, 0, "triangle"),
  whoosh: () => note(260, 900, 0.5, 0.07),
  day: () => [523, 659, 784].forEach((f, i) => note(f, f, 0.4, 0.09, i * 0.07)),
  night: () => [784, 587, 440].forEach((f, i) => note(f, f, 0.5, 0.09, i * 0.09)),
};
export const sfx = (name) => {
  if (ready()) PLAY[name]();
};

// ---------- the song ----------
let song = null, fade = 0;
function toward(v, then) {
  clearInterval(fade);
  fade = setInterval(() => {
    const d = v - song.volume;
    if (Math.abs(d) < 0.012) {
      song.volume = v;
      clearInterval(fade);
      then?.();
    } else song.volume = Math.max(0, Math.min(1, song.volume + d * 0.14));
  }, 40);
}
async function play() {
  if (!song) {
    song = new Audio(SONG);
    song.loop = true;
    song.volume = 0;
    // It carries on from page to page.
    try {
      song.currentTime = Number(sessionStorage.getItem("corvo.song")) || 0;
    } catch {}
    addEventListener("pagehide", () => {
      try {
        sessionStorage.setItem("corvo.song", String(song.currentTime));
      } catch {}
    });
  }
  await song.play();
  toward(VOLUME);
}

function label() {
  btn?.setAttribute("aria-pressed", String(on));
  document.documentElement.classList.toggle("sound-on", on);
  for (const b of document.querySelectorAll("[data-sound]")) b.textContent = on ? "Turn the sound off" : "Turn the sound on";
}
label();

export function setSound(next) {
  on = next;
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {}
  label();
  if (on) {
    ready();
    play()
      .then(() => say("Echoes in Blue, by Tokyo Music Walker"))
      .catch(() => say("The song couldn't play here"));
  } else {
    say("Sound off", 1600);
    if (song) toward(0, () => song.pause());
  }
}
btn?.addEventListener("click", () => setSound(!on));
for (const b of document.querySelectorAll("[data-sound]")) b.addEventListener("click", () => setSound(!on));

// On last time: browsers often wait for a click or key on the new page before any sound.
if (on) {
  const first = () => {
    removeEventListener("pointerdown", first);
    removeEventListener("keydown", first);
    if (on) play().catch(() => {});
  };
  play().catch(() => {
    addEventListener("pointerdown", first);
    addEventListener("keydown", first);
  });
}
document.addEventListener("visibilitychange", () => {
  if (!song || !on) return;
  if (document.hidden) song.pause();
  else song.play().catch(() => {});
});

// ---------- what makes a tap ----------
const PRESSABLE = "a, button, summary, .sp-kind";
document.addEventListener("click", (e) => {
  const el = e.target.closest?.(PRESSABLE);
  if (el && el !== btn && !el.dataset.quiet) sfx("tap");
});
if (matchMedia("(hover: hover)").matches)
  document.addEventListener("pointerover", (e) => {
    const el = e.target.closest?.(PRESSABLE);
    if (el && !el.contains(e.relatedTarget)) sfx("hover");
  });
addEventListener("corvo:theme", () => sfx(document.documentElement.dataset.theme === "dark" ? "night" : "day"));
