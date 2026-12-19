// The light / dark switch in the header, on every page.
// Light until the button is pressed, then the one picked (remembered).
const themeBtn = document.getElementById("theme");
const isDark = () => document.documentElement.dataset.theme === "dark";
const labelTheme = () => themeBtn?.setAttribute("aria-label", isDark() ? "Switch to light mode" : "Switch to dark mode");
labelTheme();
themeBtn?.addEventListener("click", () => {
  const next = isDark() ? "light" : "dark";
  const apply = () => {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("corvo.theme", next);
    } catch {}
    labelTheme();
  };
  // The new theme grows in a circle out of the button, where the browser can do it.
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
  const r = themeBtn.getBoundingClientRect();
  document.documentElement.style.setProperty("--vt-x", `${r.left + r.width / 2}px`);
  document.documentElement.style.setProperty("--vt-y", `${r.top + r.height / 2}px`);
  document.startViewTransition(apply);
});


// The header (it stays at the top) turns to frosted glass once the page moves under it.
const header = document.querySelector("header.top");
if (header) {
  const mark = () => header.classList.toggle("stuck", scrollY > 24);
  addEventListener("scroll", mark, { passive: true });
  mark();
}

// Phones: the header's links fold into a menu button that drops a sheet under the bar.
const mainNav = header?.querySelector("nav");
if (header && mainNav) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "menu-btn";
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-controls", "menu-sheet");
  btn.setAttribute("aria-label", "Open the menu");
  btn.innerHTML = "<span></span><span></span><span></span>";
  const sheet = document.createElement("nav");
  sheet.id = "menu-sheet";
  sheet.className = "menu-sheet";
  sheet.setAttribute("aria-label", "Menu");
  for (const a of mainNav.querySelectorAll("a")) sheet.append(a.cloneNode(true));
  header.querySelector(".top-row").append(btn);
  header.append(sheet);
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
    if (isOpen() && !header.contains(e.target)) set(false);
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) {
      set(false);
      btn.focus();
    }
  });
  matchMedia("(min-width: 941px)").addEventListener("change", (m) => m.matches && set(false));
}