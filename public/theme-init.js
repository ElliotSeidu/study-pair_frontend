/* FOUC guard: apply a stored theme override before first paint. Served as a file (not inline) so the CSP can forbid inline scripts. */
(function () {
  try {
    var d = document.documentElement;
    var m = document.querySelector('meta[name="color-scheme"]');
    var s = localStorage.getItem("studypair-theme");
    if (s === "dark" || s === "light") m.content = s;
    var dark = s ? s === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    d.dataset.theme = dark ? "dark" : "light";
    if (s) document.querySelectorAll('meta[name="theme-color"]').forEach(function (t) { t.content = dark ? "#000000" : "#0e7490"; });
  } catch (e) {}
})();
