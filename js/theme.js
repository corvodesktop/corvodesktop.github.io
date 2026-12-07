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
