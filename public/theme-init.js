// Run before the app paints so a saved light preference never flashes dark.
(() => {
  let theme = "dark";
  try {
    const saved = localStorage.getItem("aldeia-theme");
    if (saved === "light" || saved === "dark") theme = saved;
  } catch {
    /* Storage may be unavailable in private browsing. */
  }
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme === "light" ? "#f6f2e9" : "#142431");
})();
