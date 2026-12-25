// The light / dark switch in the header, on every page.
// Light until it's pressed, then the one picked (kept in this browser).
const themeBtn = document.getElementById("theme");
export const isDark = () => document.documentElement.dataset.theme === "dark";

function label() {
  themeBtn?.setAttribute("aria-label", isDark() ? "Switch to light mode" : "Switch to dark mode");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", isDark() ? "#1A2127" : "#FDFAF3");
}
label();

/** Changes the theme; the new one spreads out from `from` (the switch that was pressed). */
export function setTheme(next, from) {
  const apply = () => {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("corvo.theme", next);
    } catch {}
    label();
    dispatchEvent(new Event("corvo:theme"));
  };
  if (!from || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
  const r = from.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const root = document.documentElement;
  root.classList.add("spreading");
  const t = document.startViewTransition(apply);
  t.ready
    .then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 700, easing: "cubic-bezier(0.4, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" }))
    .catch(() => {});
  t.finished.finally(() => root.classList.remove("spreading"));
}
themeBtn?.addEventListener("click", () => setTheme(isDark() ? "light" : "dark", themeBtn));

// The notch folds to its short form going down the page, and opens again going up
// (or when it's pointed at, or a link in it has the focus: that part is in the stylesheet).
const header = document.querySelector("header.top");
if (header) {
  let last = scrollY;
  const mark = () => {
    if (Math.abs(scrollY - last) < 6) return;
    header.classList.toggle("short", scrollY > last && scrollY > 160);
    last = scrollY;
  };
  addEventListener("scroll", mark, { passive: true });
}

// Phones: the header's links fold into a menu button that drops a sheet under the bar.
const mainNav = header?.querySelector("nav");
if (header && mainNav) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "round menu-btn";
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-controls", "menu-sheet");
  btn.setAttribute("aria-label", "Open the menu");
  btn.innerHTML = "<span></span><span></span><span></span>";
  const sheet = document.createElement("nav");
  sheet.id = "menu-sheet";
  sheet.className = "menu-sheet";
  sheet.setAttribute("aria-label", "Menu");
  for (const a of mainNav.querySelectorAll("a")) sheet.append(a.cloneNode(true));
  header.querySelector(".isle-row").append(btn);
  header.querySelector(".isle").append(sheet);
  const isOpen = () => sheet.classList.contains("open");
  const set = (open) => {
    sheet.classList.toggle("open", open);
    header.classList.toggle("menu-open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Close the menu" : "Open the menu");
  };
  btn.addEventListener("click", () => set(!isOpen()));
  sheet.addEventListener("click", (e) => {
    if (e.target.closest("a")) set(false);
  });
  document.addEventListener("click", (e) => {
    if (isOpen() && !e.target.closest(".isle")) set(false);
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) {
      set(false);
      btn.focus();
    }
  });
  matchMedia("(min-width: 941px)").addEventListener("change", (m) => m.matches && set(false));
}