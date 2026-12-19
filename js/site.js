// The Transfer demo (drag a file onto the phone, or tap it) and the download size.
// Plain JavaScript: no build needed. (The theme switch is in theme.js.)

const phone = document.getElementById("phone");
const list = document.getElementById("phone-list");
const empty = document.getElementById("phone-empty");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

function send(file) {
  if (file.classList.contains("sent")) return;
  file.classList.add("sent");
  file.setAttribute("aria-disabled", "true");
  empty.hidden = true;
  const li = document.createElement("li");
  li.innerHTML = `<span></span><span class="bar"><i></i></span><span class="done">Sending…</span>`;
  li.firstChild.textContent = file.dataset.name;
  list.append(li);
  const bar = li.querySelector(".bar i");
  requestAnimationFrame(() => requestAnimationFrame(() => (bar.style.width = "100%")));
  setTimeout(() => (li.querySelector(".done").textContent = "Saved to your phone"), calm ? 0 : 950);
}

// Dragging with the pointer (mouse, pen or finger). A tap without moving sends it too.
for (const file of document.querySelectorAll(".file")) {
  let ghost = null;
  let start = null;
  file.addEventListener("click", () => send(file));
  file.addEventListener("pointerdown", (e) => {
    if (file.classList.contains("sent")) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  file.addEventListener("pointermove", (e) => {
    if (!start || e.pointerId !== start.id) return;
    if (!ghost && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return;
    if (!ghost) {
      file.setPointerCapture(e.pointerId);
      ghost = file.cloneNode(true);
      ghost.classList.add("dragging");
      document.body.append(ghost);
      file.style.visibility = "hidden";
    }
    ghost.style.left = `${e.clientX - ghost.offsetWidth / 2}px`;
    ghost.style.top = `${e.clientY - ghost.offsetHeight / 2}px`;
    phone.classList.toggle("over", over(e));
  });
  const end = (e) => {
    if (!start) return;
    start = null;
    if (!ghost) return;
    const dropped = over(e);
    ghost.remove();
    ghost = null;
    file.style.visibility = "";
    phone.classList.remove("over");
    if (dropped) send(file);
    // (The click that follows a drag isn't a second send.)
    file.addEventListener("click", (c) => c.stopImmediatePropagation(), { once: true, capture: true });
  };
  file.addEventListener("pointerup", end);
  file.addEventListener("pointercancel", end);
}
function over(e) {
  const r = phone.getBoundingClientRect();
  return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
}

// Things rise in as they come into view (once), and the little scenes in place of
// screenshots only play while they're on screen.
document.querySelectorAll("[data-reveal-kids]").forEach((list) => [...list.children].forEach((kid, i) => kid.style.setProperty("--i", String(i))));
const reveal = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("in");
      reveal.unobserve(e.target);
    }
  },
  { rootMargin: "0px 0px -12% 0px" },
);
document.querySelectorAll("[data-reveal], [data-reveal-kids]").forEach((el) => reveal.observe(el));
const scenes = new IntersectionObserver((entries) => {
  for (const e of entries) e.target.classList.toggle("in", e.isIntersecting);
});
document.querySelectorAll(".shot:has(.mock)").forEach((el) => scenes.observe(el));

// The hero's light follows the pointer a little.
const hero = document.querySelector(".hero");
if (hero && !calm && matchMedia("(pointer: fine)").matches) {
  let frame = 0;
  hero.addEventListener("pointermove", (e) => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const r = hero.getBoundingClientRect();
      hero.style.setProperty("--mx", `${e.clientX - r.left}px`);
      hero.style.setProperty("--my", `${e.clientY - r.top}px`);
      hero.style.setProperty("--lit", "1");
    });
  });
  hero.addEventListener("pointerleave", () => hero.style.setProperty("--lit", "0"));
}

// ---------- winter ----------


// Christmas lights strung under the header, sagging between hooks (only in the season).
const lights = document.getElementById("lights");
const COLORS = ["#ff4b4b", "#ffc93c", "#3ddc84", "#4fc3ff", "#ff7ad9"];
function string() {
  if (!lights || !document.documentElement.classList.contains("festive")) return;
  const w = lights.clientWidth || innerWidth;
  const ns = "http://www.w3.org/2000/svg";
  lights.setAttribute("viewBox", `0 0 ${w} 64`);
  lights.replaceChildren();
  const swags = Math.max(2, Math.round(w / 260));
  const span = w / swags;
  let d = "M 0 4";
  const bulbs = [];
  for (let s = 0; s < swags; s++) {
    const x0 = s * span;
    d += ` Q ${x0 + span / 2} 46 ${x0 + span} 4`;
    const per = 6;
    for (let k = 1; k < per; k++) {
      const t = k / per;
      // a point on the quadratic curve, and the way the wire runs there
      const x = x0 + span * t;
      const y = (1 - t) * (1 - t) * 4 + 2 * (1 - t) * t * 46 + t * t * 4;
      const slope = (2 * (1 - t) * (46 - 4) + 2 * t * (4 - 46)) / span;
      bulbs.push({ x, y, a: (Math.atan(slope) * 180) / Math.PI });
    }
  }
  const wire = document.createElementNS(ns, "path");
  wire.setAttribute("class", "wire");
  wire.setAttribute("d", d);
  lights.append(wire);
  bulbs.forEach((b, i) => {
    const g = document.createElementNS(ns, "g");
    g.setAttribute("class", "bulb");
    g.setAttribute("transform", `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.a.toFixed(1)})`);
    g.style.color = COLORS[i % COLORS.length];
    g.style.setProperty("--d", `${((i * 0.37) % 2.6).toFixed(2)}s`);
    g.innerHTML = `<rect x="-4" y="4" width="8" height="13" rx="4"/><rect class="cap" x="-3" y="1" width="6" height="5" rx="1"/>`;
    lights.append(g);
  });
}
string();
let stringFrame = 0;
addEventListener("resize", () => {
  cancelAnimationFrame(stringFrame);
  stringFrame = requestAnimationFrame(string);
});

// Snow: three depths of flakes (small, slow and soft far away; bigger and quicker up
// close), swaying in a light wind, and nudged aside by the pointer. Each canvas only
// runs while it's on screen. Off in summer, and for people who'd rather not have motion.
function snow(canvas) {
  const ctx = canvas.getContext("2d");
  const host = canvas.parentElement;
  let w = 0, h = 0, flakes = [], running = false, last = 0, mx = -1e4, my = -1e4;
  const depths = [
    { r: [0.8, 1.6], v: [14, 26], a: 0.55, n: 0.5 },
    { r: [1.6, 2.6], v: [26, 44], a: 0.75, n: 0.32 },
    { r: [2.6, 4.2], v: [44, 70], a: 0.9, n: 0.18 },
  ];
  const rnd = (a, b) => a + Math.random() * (b - a);
  function size() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    w = host.clientWidth;
    h = host.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const soft = canvas.dataset.snow === "soft";
    const total = Math.min(220, Math.round((w * h) / (soft ? 26000 : 9000)));
    flakes = [];
    for (const d of depths)
      for (let i = 0; i < total * d.n; i++)
        flakes.push({ x: rnd(0, w), y: rnd(0, h), r: rnd(...d.r) * (soft ? 0.75 : 1), v: rnd(...d.v), a: d.a * (soft ? 0.55 : 1), p: rnd(0, 6.28), s: rnd(0.4, 1.2), dx: 0 });
  }
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);
    const t = now / 1000;
    for (const f of flakes) {
      f.y += f.v * dt;
      f.x += (Math.sin(t * f.s + f.p) * 12 + 8) * dt * (f.r / 2);
      const ddx = f.x - mx, ddy = f.y - my, dist = Math.hypot(ddx, ddy);
      if (dist < 90) f.dx += (ddx / (dist || 1)) * (90 - dist) * 0.9 * dt;
      f.dx *= 0.94;
      f.x += f.dx;
      if (f.y > h + 6) { f.y = -6; f.x = rnd(0, w); }
      if (f.x > w + 6) f.x = -6;
      if (f.x < -6) f.x = w + 6;
      ctx.globalAlpha = f.a;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 6.283);
      ctx.fillStyle = "#fff";
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  size();
  new ResizeObserver(size).observe(host);
  if (matchMedia("(pointer: fine)").matches)
    host.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
    });
  host.addEventListener("pointerleave", () => (mx = my = -1e4));
  new IntersectionObserver(([e]) => {
    running = e.isIntersecting && !document.hidden;
    last = 0;
    if (running) requestAnimationFrame(frame);
  }).observe(canvas);
}
if (document.documentElement.classList.contains("snowy") && !calm) document.querySelectorAll("canvas[data-snow]").forEach(snow);

// The scenes tilt toward the pointer a little, with a light following it.
if (!calm && matchMedia("(pointer: fine)").matches) {
  for (const shot of document.querySelectorAll(".shot")) {
    shot.addEventListener("pointermove", (e) => {
      const r = shot.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      shot.classList.add("tilting");
      shot.style.setProperty("--tx", (-y).toFixed(3));
      shot.style.setProperty("--ty", x.toFixed(3));
      shot.style.setProperty("--ta", `${(Math.hypot(x, y) * 9).toFixed(2)}deg`);
      shot.style.setProperty("--px", `${(x + 0.5) * 100}%`);
      shot.style.setProperty("--py", `${(y + 0.5) * 100}%`);
      shot.style.setProperty("--lit", "1");
    });
    shot.addEventListener("pointerleave", () => {
      shot.classList.remove("tilting");
      shot.style.setProperty("--ta", "0deg");
      shot.style.setProperty("--lit", "0");
    });
  }
}

// ---------- Nova's brains: the cards, the light on them, the eagle ----------
const pane = document.getElementById("ai");
if (pane) {
  const cards = [...pane.querySelectorAll(".ai-card")];
  const now = document.getElementById("ai-now");
  let at = 0;
  let timer = 0;
  const light = () => {
    cards.forEach((c, i) => c.classList.toggle("lit", i === at));
    if (now) {
      now.classList.add("swap");
      setTimeout(() => {
        now.textContent = cards[at].querySelector("b").textContent.replace(/^On your PC$/, "Ollama");
        now.classList.remove("swap");
      }, 250);
    }
  };
  const step = () => {
    at = (at + 1) % cards.length;
    light();
  };
  // Dealt in once the pane is seen; then the light goes round while it's on screen.
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !pane.classList.contains("dealt")) {
      pane.classList.add("dealt");
      setTimeout(() => pane.classList.add("settled"), 1600);
      setTimeout(light, calm ? 0 : 1300);
    }
    clearInterval(timer);
    if (e.isIntersecting && !calm) timer = setInterval(step, 2600);
  }, { threshold: 0.25 }).observe(pane);
  // (Pointing at a card makes it the one lit.)
  cards.forEach((c, i) =>
    c.addEventListener("pointerenter", () => {
      at = i;
      light();
    }),
  );

  // The eagle: swoops down from the top of the page, lands on the pane, cheers once,
  // then watches the pointer.
  const eagle = document.getElementById("eagle");
  if (eagle) {
    const land = () => {
      eagle.classList.remove("swoop", "flying");
      eagle.classList.add("landed", "happy");
      setTimeout(() => eagle.classList.remove("happy"), 1200);
    };
    if (calm) land();
    else {
      setTimeout(() => {
        eagle.classList.add("swoop", "flying");
        eagle.addEventListener("animationend", (ev) => ev.animationName === "swoop" && land());
      }, 500);
      if (matchMedia("(pointer: fine)").matches) {
        let frame = 0;
        addEventListener("pointermove", (e) => {
          if (frame) return;
          frame = requestAnimationFrame(() => {
            frame = 0;
            const r = eagle.getBoundingClientRect();
            const lx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 400));
            const ly = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / 300));
            eagle.style.setProperty("--lx", lx.toFixed(2));
            eagle.style.setProperty("--ly", ly.toFixed(2));
          });
        });
      }
    }
  }
}
