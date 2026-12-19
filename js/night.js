// Night Crow: the home page's effects. Plain JavaScript, no build.
// - a faint trail of cipher characters behind the mouse
// - text on buttons and links decodes itself when pointed at; titles decode as they scroll in
// - sound: soft clicks and blips, and quiet music made right here (no files to download)
// - Nova's orb: a sphere of points in 3D that ripples while Nova "listens"
// - the crow on the notch watches the pointer; the notch plays what you could say
// - lite mode: slow PCs (or anyone who picks it) get none of the costly parts.

const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(pointer: fine)").matches;
const isLite = () => root.classList.contains("lite");
const pick = (s) => s[(Math.random() * s.length) | 0];
const GLYPHS = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホ0123456789ABCDEF#$%&*+=<>/\\{}[]";
const SCRAMBLE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+=<>/";

// ---------- sound ----------
// Everything is synthesised with Web Audio. Off until switched on; the choice is kept.
const sound = (() => {
  let ctx = null, master, sfx, music, on = false, timer = 0, nextT = 0, step = 0;
  try { on = localStorage.getItem("corvo.sound") === "on"; } catch {}
  const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
  // A minor, slow: Am9, Fmaj9, Cadd9, G6 (8 seconds each).
  const CHORDS = [
    { bass: 45, pad: [57, 60, 64, 67, 71] },
    { bass: 41, pad: [53, 57, 60, 64, 67] },
    { bass: 48, pad: [55, 60, 62, 64, 67] },
    { bass: 43, pad: [55, 59, 62, 64, 69] },
  ];
  const PENTA = [69, 72, 74, 76, 79, 81, 84];

  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    // A reverb from decaying noise, so the music sounds like a room at night.
    const verb = ctx.createConvolver();
    const len = ctx.sampleRate * 3.2;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    verb.buffer = buf;
    const wet = ctx.createGain();
    wet.gain.value = 0.5;
    verb.connect(wet).connect(master);
    sfx = ctx.createGain();
    sfx.gain.value = 1;
    sfx.connect(master);
    music = ctx.createGain();
    music.gain.value = 0.32;
    music.connect(master);
    music.connect(verb);
    return true;
  }
  const live = () => on && ctx && ctx.state === "running";

  function blip(f1, f2, dur, vol, type = "sine") {
    if (!live()) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(sfx);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function pad(chord, t) {
    const len = 9.5;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(500, t);
    lp.frequency.linearRampToValueAtTime(1100, t + 4);
    lp.frequency.linearRampToValueAtTime(600, t + len);
    lp.Q.value = 0.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.02, t + 2.6);
    g.gain.setValueAtTime(0.02, t + 6.5);
    g.gain.linearRampToValueAtTime(0, t + len);
    lp.connect(g).connect(music);
    for (const n of chord.pad)
      for (const det of [-7, 7]) {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = midi(n);
        o.detune.value = det;
        o.connect(lp);
        o.start(t);
        o.stop(t + len + 0.1);
      }
    // a soft sine under it
    const b = ctx.createOscillator(), bg = ctx.createGain();
    b.type = "sine";
    b.frequency.value = midi(chord.bass);
    bg.gain.setValueAtTime(0, t);
    bg.gain.linearRampToValueAtTime(0.09, t + 1.5);
    bg.gain.linearRampToValueAtTime(0, t + len);
    b.connect(bg).connect(music);
    b.start(t);
    b.stop(t + len + 0.1);
  }
  function pluck(n, t, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = "triangle";
    o.frequency.value = midi(n);
    lp.type = "lowpass";
    lp.frequency.value = 2400;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    o.connect(lp).connect(g).connect(music);
    o.start(t);
    o.stop(t + 1.2);
  }
  // Eighth notes at 60 bpm, scheduled a little ahead.
  function schedule() {
    while (nextT < ctx.currentTime + 0.35) {
      if (step % 16 === 0) pad(CHORDS[(step / 16) % CHORDS.length], nextT);
      if (step % 16 !== 0 && Math.random() < 0.38) pluck(pick(PENTA), nextT, 0.045 + Math.random() * 0.03);
      nextT += 0.5;
      step++;
    }
  }
  function start() {
    if (!init()) return;
    ctx.resume().then(() => {
      if (!on) return;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.85, ctx.currentTime, 0.5);
      if (!timer) {
        nextT = ctx.currentTime + 0.1;
        step = 0;
        timer = setInterval(schedule, 100);
      }
    });
  }
  function stop() {
    if (!ctx) return;
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
    clearInterval(timer);
    timer = 0;
    setTimeout(() => !on && ctx.suspend(), 900);
  }
  const btn = document.getElementById("snd");
  const label = () => {
    if (!btn) return;
    btn.setAttribute("aria-pressed", String(on));
    btn.setAttribute("aria-label", on ? "Turn sound off" : "Turn sound on");
    const txt = btn.querySelector(".snd-txt");
    if (txt) txt.textContent = on ? "Sound on" : "Sound";
  };
  label();
  btn?.addEventListener("click", () => {
    on = !on;
    try { localStorage.setItem("corvo.sound", on ? "on" : "off"); } catch {}
    label();
    on ? start() : stop();
    if (on) setTimeout(() => blip(660, 990, 0.12, 0.05, "triangle"), 60);
  });
  // Browsers only allow sound after a click or key: if it was on last time, it starts then.
  if (on) {
    const first = () => {
      removeEventListener("pointerdown", first);
      removeEventListener("keydown", first);
      start();
    };
    addEventListener("pointerdown", first);
    addEventListener("keydown", first);
  }
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (on) ctx.resume();
  });
  return {
    hover: () => blip(2300, 3200, 0.04, 0.022),
    click: () => {
      blip(540, 170, 0.15, 0.09, "triangle");
      blip(1800, 1100, 0.05, 0.012, "square");
    },
    tick: () => blip(3900, 3700, 0.018, 0.008, "square"),
  };
})();

// ---------- decoding text ----------
// The text nodes of an element run through random characters and settle left to right.
const decoding = new WeakSet();
function decode(el, dur = 420) {
  if (calm || decoding.has(el)) return;
  const nodes = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeValue.trim() && !n.parentElement.closest("svg, .btn-tag, .snd-bars") ? 1 : 2),
  });
  while (walk.nextNode()) nodes.push(walk.currentNode);
  if (!nodes.length) return;
  for (const n of nodes) n.__final ??= n.nodeValue;
  const finals = nodes.map((n) => n.__final);
  const total = finals.reduce((a, s) => a + s.length, 0);
  // Keep the element's width while it scrambles, so nothing around it jumps.
  const inline = getComputedStyle(el).display === "inline";
  const keep = el.style.minWidth;
  if (!inline) el.style.minWidth = `${el.getBoundingClientRect().width}px`;
  decoding.add(el);
  const t0 = performance.now();
  let lastSwap = 0;
  const frame = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    if (now - lastSwap > 38 || p === 1) {
      lastSwap = now;
      let k = 0;
      nodes.forEach((n, i) => {
        const s = finals[i];
        let out = "";
        for (let j = 0; j < s.length; j++, k++) {
          const c = s[j];
          out += c === " " || k / total < p ? c : pick(SCRAMBLE);
        }
        n.nodeValue = out;
      });
    }
    if (p < 1) requestAnimationFrame(frame);
    else {
      nodes.forEach((n, i) => (n.nodeValue = finals[i]));
      if (!inline) el.style.minWidth = keep;
      decoding.delete(el);
    }
  };
  requestAnimationFrame(frame);
}

// Buttons and links: their name stays readable for screen readers while they scramble.
const HOVERED = ".btn, .top nav a, .menu-sheet a, .foot nav a, .snd, .n-fx, .n-explain > summary, .faq summary";
for (const el of document.querySelectorAll(HOVERED)) {
  if (!el.hasAttribute("aria-label") && el.matches("a, button")) el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
}
document.addEventListener("pointerover", (e) => {
  const el = e.target.closest?.(HOVERED);
  if (!el || el.contains(e.relatedTarget)) return;
  decode(el, isLite() ? 280 : 420);
  sound.hover();
});
document.addEventListener("focusin", (e) => {
  const el = e.target.closest?.(HOVERED);
  if (el && e.target.matches(":focus-visible")) decode(el, 360);
});
document.addEventListener("click", (e) => {
  if (e.target.closest?.("a, button, summary")) sound.click();
});

// Titles decode once as they come into view.
const titles = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      titles.unobserve(e.target);
      decode(e.target, 900);
      sound.tick();
    }
  },
  { rootMargin: "0px 0px -15% 0px" },
);
document.querySelectorAll("main h2").forEach((h) => {
  // (screen readers get the real words while it scrambles)
  if (!h.hasAttribute("aria-label")) h.setAttribute("aria-label", h.textContent.replace(/\s+/g, " ").trim());
  titles.observe(h);
});
document.querySelectorAll("[data-decode-in]").forEach((el, i) => setTimeout(() => decode(el, 1000 + i * 250), 150 + i * 220));

// ---------- the cipher trail ----------
// Faint characters drop off the mouse and fade. Draws only while there's something to draw.
(function trail() {
  if (calm || !fine) return;
  const cv = document.createElement("canvas");
  cv.className = "n-cipher";
  cv.setAttribute("aria-hidden", "true");
  document.body.append(cv);
  const ctx = cv.getContext("2d");
  let w = 0, h = 0, raf = 0, last = 0, lx = null, ly = null;
  const parts = [];
  const size = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    w = innerWidth;
    h = innerHeight;
    cv.width = w * dpr;
    cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
  };
  size();
  addEventListener("resize", size);
  const spawn = (x, y) => {
    parts.push({
      x: x + (Math.random() - 0.5) * 30,
      y: y + (Math.random() - 0.5) * 30,
      vx: (Math.random() - 0.5) * 14,
      vy: 10 + Math.random() * 22,
      c: pick(GLYPHS),
      life: 0,
      max: 0.65 + Math.random() * 0.6,
      s: 10 + ((Math.random() * 6) | 0),
      next: 0,
      cyan: Math.random() < 0.12,
    });
    if (parts.length > 170) parts.shift();
  };
  const draw = (now) => {
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt;
      if (p.life >= p.max) {
        parts.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (now > p.next) {
        p.c = pick(GLYPHS);
        p.next = now + 60 + Math.random() * 110;
      }
      const a = 0.34 * (1 - p.life / p.max) * Math.min(1, p.life * 14);
      ctx.font = `${p.s}px Consolas, "Cascadia Mono", ui-monospace, monospace`;
      ctx.fillStyle = p.cyan ? `rgba(60,242,222,${a})` : `rgba(255,255,255,${a})`;
      ctx.fillText(p.c, p.x, p.y);
    }
    if (parts.length) raf = requestAnimationFrame(draw);
    else {
      raf = 0;
      last = 0;
    }
  };
  addEventListener(
    "pointermove",
    (e) => {
      if (isLite() || e.pointerType !== "mouse") return;
      const x = e.clientX, y = e.clientY;
      if (lx === null) (lx = x), (ly = y);
      const d = Math.hypot(x - lx, y - ly);
      let n = Math.min(6, Math.floor(d / 10));
      if (!n && Math.random() < 0.2) n = 1;
      for (let i = 0; i < n; i++) spawn(lx + ((x - lx) * i) / n, ly + ((y - ly) * i) / n);
      if (d >= 10) (lx = x), (ly = y);
      if (n && !raf) raf = requestAnimationFrame(draw);
    },
    { passive: true },
  );
})();

// ---------- the stage: Nova's orb, the notch, the crow ----------
const stage = document.getElementById("stage");
const voice = { level: 0.15, target: 0.15 };
let tiltX = 0, tiltY = 0;

// The notch plays a few things you could say, and Nova's answers.
(function notch() {
  const box = document.getElementById("notch");
  const said = document.getElementById("said");
  if (!box || !said) return;
  const LINES = [
    ["“Spotify left, Discord right”", "Done. Side by side."],
    ["“Stream mode”", "OBS, Discord, Spotify. All set."],
    ["“Set a timer for ten minutes”", "Timer set. 10:00"],
    ["“What's my brother's name?”", "Ali. You told me last week."],
    ["“How's my PC doing?”", "CPU 12%, RAM 41%. All good."],
  ];
  let i = 0;
  const show = (text, state) => {
    said.textContent = text;
    said.__final = undefined;
    for (const n of said.childNodes) n.__final = undefined;
    box.classList.toggle("listening", state === "listening");
    box.classList.toggle("done", state === "done");
    voice.target = state === "listening" ? 1 : 0.15;
    decode(said, state === "listening" ? 800 : 500);
  };
  if (calm) return show(LINES[0][1], "done");
  const run = () => {
    const [q, a] = LINES[i++ % LINES.length];
    show(q, "listening");
    setTimeout(() => {
      show(a, "done");
      sound.tick();
    }, 2300);
  };
  run();
  setInterval(run, 5200);
})();

// The crow's eye follows the pointer, it blinks now and then, and the rig tilts a little.
(function crow() {
  const crowEl = document.getElementById("crow");
  const eye = crowEl?.querySelector(".n-crow-eye");
  const rig = document.getElementById("rig");
  if (!crowEl || !rig) return;
  if (!calm)
    setInterval(() => {
      crowEl.classList.add("blink");
      setTimeout(() => crowEl.classList.remove("blink"), 200);
    }, 4200 + Math.random() * 2000);
  if (calm || !fine) return;
  let frame = 0;
  addEventListener(
    "pointermove",
    (e) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const r = crowEl.getBoundingClientRect();
        const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width * 0.75)) / 500));
        const dy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.3)) / 400));
        if (eye) eye.style.transform = `translate(${(dx * 22).toFixed(1)}px, ${(dy * 12).toFixed(1)}px)`;
        if (isLite()) return;
        const s = stage.getBoundingClientRect();
        const sx = Math.max(-1, Math.min(1, (e.clientX - (s.left + s.width / 2)) / (s.width * 1.2)));
        const sy = Math.max(-1, Math.min(1, (e.clientY - (s.top + s.height / 2)) / (s.height * 1.2)));
        tiltX = sy;
        tiltY = sx;
        rig.style.setProperty("--rx", (-sy * 10).toFixed(2));
        rig.style.setProperty("--ry", (sx * 14).toFixed(2));
      });
    },
    { passive: true },
  );
})();

// Nova's orb: about 600 points on a sphere, turned in 3D and drawn with depth. It
// ripples with "voice" while the notch listens, and leans toward the pointer.
const orb = (() => {
  const cv = document.getElementById("orb");
  if (!cv || calm) return { start() {}, stop() {} };
  const ctx = cv.getContext("2d");
  const N = 600;
  const pts = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
  }
  const ring = [];
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    ring.push([Math.cos(a) * 1.45, 0, Math.sin(a) * 1.45]);
  }
  let w = 0, h = 0, running = false, visible = false, last = 0, spin = 0, ax = 0, ay = 0;
  const size = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    w = cv.clientWidth;
    h = cv.clientHeight;
    cv.width = w * dpr;
    cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  new ResizeObserver(size).observe(cv);
  size();
  const draw = (now) => {
    if (!running) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    const t = now / 1000;
    voice.level += (voice.target - voice.level) * Math.min(1, dt * 4);
    spin += dt * 0.22;
    ax += (tiltX * 0.5 - ax) * Math.min(1, dt * 3);
    ay += (tiltY * 0.6 - ay) * Math.min(1, dt * 3);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    const cx = w / 2, cy = h * 0.44, R = Math.min(w, h) * 0.3, f = 3.2;
    const cY = Math.cos(spin + ay), sY = Math.sin(spin + ay);
    const cX = Math.cos(0.35 + ax), sX = Math.sin(0.35 + ax);
    const lvl = voice.level;
    const project = (p, bump) => {
      let [x, y, z] = p;
      const k = 1 + bump;
      x *= k; y *= k; z *= k;
      const x1 = x * cY + z * sY, z1 = -x * sY + z * cY;
      const y2 = y * cX - z1 * sX, z2 = y * sX + z1 * cX;
      const s = f / (f - z2);
      return [cx + x1 * R * s, cy + y2 * R * s, z2, s];
    };
    for (const p of pts) {
      const bump = (Math.sin(p[1] * 9 + t * 5) * 0.5 + Math.sin(p[0] * 7 - t * 3.3) * 0.5) * 0.09 * lvl;
      const [x, y, z, s] = project(p, bump);
      const front = (z + 1.2) / 2.4;
      const a = 0.12 + front * 0.75;
      const warm = p[1] > 0.15 ? 1 - front : 0.3 * (1 - front);
      ctx.fillStyle = warm > 0.45 ? `rgba(255,106,43,${a * 0.8})` : `rgba(${(190 - 130 * lvl * front) | 0},${(235 + 7 * lvl) | 0},${(240 - 18 * lvl) | 0},${a})`;
      const d = 1.1 + s * 1.1 * front;
      ctx.fillRect(x - d / 2, y - d / 2, d, d);
    }
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i];
      const [x, y, z] = project([p[0], p[1] + Math.sin(i * 0.3 + t) * 0.02, p[2]], 0);
      const a = 0.08 + ((z + 1.5) / 3) * 0.5;
      ctx.fillStyle = `rgba(255,138,74,${a})`;
      ctx.fillRect(x - 0.9, y - 0.9, 1.8, 1.8);
    }
    ctx.globalCompositeOperation = "source-over";
    requestAnimationFrame(draw);
  };
  const start = () => {
    if (running || isLite() || !visible) return;
    running = true;
    last = 0;
    requestAnimationFrame(draw);
  };
  const stop = () => (running = false);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    visible && !document.hidden ? start() : stop();
  }).observe(cv);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  return { start, stop };
})();

// ---------- lite mode ----------
// Picked in the footer (kept), or chosen for you when the page runs slowly here.
const fxBtn = document.getElementById("fx");
const fxLabel = () => {
  if (!fxBtn) return;
  fxBtn.querySelector("b").textContent = isLite() ? "Lite" : "Full";
  fxBtn.setAttribute("aria-label", isLite() ? "Effects: lite. Switch to full" : "Effects: full. Switch to lite");
};
function setLite(lite, keep) {
  root.classList.toggle("lite", lite);
  if (keep) try { localStorage.setItem("corvo.fx", lite ? "lite" : "full"); } catch {}
  lite ? orb.stop() : orb.start();
  fxLabel();
}
fxLabel();
fxBtn?.addEventListener("click", () => setLite(!isLite(), true));

// A quick check after load: if frames take too long here, drop to lite by itself.
(function probe() {
  let saved = null;
  try { saved = localStorage.getItem("corvo.fx"); } catch {}
  if (saved || isLite() || calm) return;
  setTimeout(() => {
    if (document.hidden) return;
    let n = 0, t0 = 0, slow = 0, prev = 0;
    const tick = (now) => {
      if (!t0) t0 = prev = now;
      else {
        if (now - prev > 40) slow++;
        prev = now;
        n++;
      }
      if (now - t0 < 1500) return requestAnimationFrame(tick);
      const avg = (now - t0) / Math.max(1, n);
      // (Only when it's clearly slow: a busy first second on a fast PC isn't.)
      if (avg > 34 && slow > n * 0.4) setLite(true, false);
    };
    requestAnimationFrame(tick);
  }, 2500);
})();
