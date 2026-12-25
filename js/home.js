// The home page's moving parts. Each one answers something you do; nothing here is needed
// to read the page.
import { isDark, setTheme } from "./theme.js";
import { say, sfx } from "./sound.js";

const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const press = (all, one) => {
  for (const b of all) b.setAttribute("aria-pressed", String(b === one));
};
/** Runs `fn` once, when `el` is well in view. */
const onSight = (el, fn, threshold = 0.45) =>
  new IntersectionObserver((seen, watch) => {
    if (!seen.some((e) => e.isIntersecting)) return;
    watch.disconnect();
    fn();
  }, { threshold }).observe(el);

// ---------- the first screen: the question in the notch, the eagle, the real switch ----------
{
  const mode = $("mode"), bubble = $("bubble"), guide = $("guide");
  const show = () => {
    mode.setAttribute("aria-checked", String(isDark()));
    bubble.textContent = isDark() ? "There you go" : "Click Dark mode";
  };
  show();
  addEventListener("corvo:theme", () => {
    show();
    say(isDark() ? "Dark mode is on" : "Dark mode is off");
  });
  mode.addEventListener("click", () => setTheme(isDark() ? "light" : "dark", mode));
  guide.classList.add("fly");
  setTimeout(() => {
    if (scrollY < 200 && !isDark()) say("“How do I turn on dark mode?”", 6000);
  }, calm ? 0 : 700);
  // The other theme's wallpaper, fetched once the page has settled, so the switch is instant.
  addEventListener("load", () => setTimeout(() => (new Image().src = `/img/${isDark() ? "day" : "night"}.webp`), 1500));
}

// ---------- things you can say ----------
{
  const stage = $("stage"), notch = $("notch-say"), line = notch.querySelector("span"), count = $("count");
  const all = document.querySelectorAll("[data-ask]");
  let timers = [], tick = 0;
  const later = (ms, fn) => timers.push(setTimeout(fn, calm ? 0 : ms));
  const run = (b) => {
    timers.forEach(clearTimeout);
    timers = [];
    clearInterval(tick);
    press(all, b);
    stage.classList.remove("go");
    stage.dataset.on = b.dataset.ask;
    notch.classList.add("hearing");
    line.textContent = b.querySelector("b").textContent;
    count.textContent = "10:00";
    later(120, () => sfx("listen"));
    later(1300, () => {
      notch.classList.remove("hearing");
      line.textContent = b.dataset.answer;
      stage.classList.add("go");
      sfx("done");
      if (b.dataset.ask === "split") later(380, () => sfx("snap"));
      if (b.dataset.ask === "stream") [150, 500, 850].forEach((ms) => later(ms, () => sfx("snap")));
      if (b.dataset.ask === "timer") {
        let left = 600;
        tick = setInterval(() => {
          left--;
          count.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
        }, 1000);
      }
    });
  };
  for (const b of all) b.addEventListener("click", () => run(b));
  onSight(stage, () => stage.classList.contains("go") || notch.classList.contains("hearing") || run(all[0]));
}

// ---------- the notch opens ----------
{
  const SHOTS = {
    home: ["Corvo's notch opened: the time and weather, what's playing, and CPU, GPU and RAM filling up like glasses", 924, 400],
    music: ["The Music tab: Corvo's own music next to Spotify, and a playback line that moves to the song", 924, 400],
    news: ["The News tab: top stories by topic, from the country you pick", 924, 400],
  };
  const stage = $("panel-stage"), shot = $("shot"), box = shot.parentElement;
  const picks = document.querySelectorAll("[data-shot]");
  if (!calm) {
    stage.classList.add("shut");
    onSight(stage, () => {
      stage.classList.remove("shut");
      sfx("whoosh");
    }, 0.4);
  }
  for (const b of picks)
    b.addEventListener("click", async (e) => {
      const [alt, w, h] = SHOTS[b.dataset.shot];
      press(picks, b);
      // (Clicked with the mouse: no keyboard outline left around it.)
      if (e.detail) b.blur();
      const next = new Image();
      next.src = `/img/notch-${b.dataset.shot}.webp`;
      await next.decode().catch(() => {});
      if (b.getAttribute("aria-pressed") !== "true") return;
      const old = shot.cloneNode();
      old.removeAttribute("id");
      old.alt = "";
      old.classList.add("leaving");
      if (!calm) box.append(old);
      setTimeout(() => old.remove(), 350);
      Object.assign(shot, { src: next.src, alt, width: w, height: h });
      box.style.aspectRatio = `${w} / ${h}`;
    });
}

// ---------- wallpapers ----------
{
  const stage = $("wall-stage"), all = document.querySelectorAll("[data-wall]");
  let seen = false;
  const put = async (b) => {
    press(all, b);
    const id = b.dataset.wall, moves = "moves" in b.dataset && !calm && !navigator.connection?.saveData;
    let el;
    if (moves) {
      el = Object.assign(document.createElement("video"), { src: `/img/walls/${id}.mp4`, poster: `/img/walls/${id}.webp`, muted: true, loop: true, playsInline: true });
      el.setAttribute("aria-hidden", "true");
      await new Promise((r) => {
        el.addEventListener("loadeddata", r, { once: true });
        el.addEventListener("error", r, { once: true });
        setTimeout(r, 4000);
      });
      el.play().catch(() => {});
      watch.observe(el);
    } else {
      el = new Image();
      el.src = `/img/walls/${id}.webp`;
      el.alt = `The ${b.textContent.replace(", it moves", "")} wallpaper`;
      await el.decode().catch(() => {});
    }
    if (b.getAttribute("aria-pressed") !== "true") return;
    const old = [...stage.querySelectorAll("img, video")];
    old.at(-1).after(el);
    setTimeout(() => old.forEach((o) => o.remove()), calm ? 0 : 900);
  };
  // A moving one stops while it's out of view.
  const watch = new IntersectionObserver((list) => {
    for (const { target, isIntersecting } of list) isIntersecting ? target.play().catch(() => {}) : target.pause();
  });
  for (const b of all) b.addEventListener("click", () => ((seen = true), put(b)));
  onSight(stage, () => seen || put(all[0]), 0.2);
  const clock = $("clock");
  const time = () => (clock.textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
  time();
  setInterval(time, 10000);
}

// ---------- a file hops to the phone ----------
{
  const hop = $("hop"), send = $("send");
  send.addEventListener("click", () => {
    if (hop.classList.contains("go")) {
      hop.classList.remove("go");
      send.textContent = "Send beach.jpg";
      return;
    }
    hop.classList.add("go");
    send.disabled = true;
    send.textContent = "Sending";
    sfx("whoosh");
    setTimeout(() => {
      send.disabled = false;
      send.textContent = "It's on the phone. Again?";
      sfx("done");
    }, calm ? 0 : 950);
  });
}

// ---------- hold to talk ----------
{
  const key = $("key"), mic = $("mic"), text = mic.querySelector("span"), card = $("private");
  const set = (on) => {
    if (key.classList.contains("down") === on) return;
    key.classList.toggle("down", on);
    mic.classList.toggle("on", on);
    text.textContent = on ? "Mic on, for as long as you hold" : "Mic off. Hold the key.";
    sfx(on ? "listen" : "tap");
  };
  key.addEventListener("pointerdown", (e) => {
    key.setPointerCapture(e.pointerId);
    set(true);
  });
  for (const ev of ["pointerup", "pointercancel", "blur"]) key.addEventListener(ev, () => set(false));
  key.addEventListener("contextmenu", (e) => e.preventDefault());
  // The real Left Ctrl works too while the card is in view, and Space or Enter on the button.
  let near = false;
  new IntersectionObserver(([e]) => (near = e.isIntersecting), { threshold: 0.4 }).observe(card);
  const mine = (e) => (e.code === "ControlLeft" && near) || (e.target === key && (e.code === "Space" || e.code === "Enter"));
  addEventListener("keydown", (e) => {
    if (mine(e)) set(true);
    else if (e.ctrlKey) set(false); // a shortcut, as in Corvo
  });
  addEventListener("keyup", (e) => mine(e) && set(false));
  addEventListener("blur", () => set(false));
}
