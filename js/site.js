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

// The newest version's number and size, from GitHub (the button always gets the newest).
fetch("https://api.github.com/repos/corvodesktop/corvo-releases/releases/latest")
  .then((r) => (r.ok ? r.json() : null))
  .then((rel) => {
    const exe = rel?.assets?.find((a) => a.name === "corvo-setup.exe");
    if (!rel || !exe) return;
    const mb = Math.max(1, Math.round(exe.size / 1_000_000));
    document.getElementById("version").textContent = `Version ${rel.tag_name.replace(/^v/, "")}, ${mb} MB. Free, for Windows 10 and 11. It updates itself after that.`;
  })
  .catch(() => {});
