/* ============================================================
   Let Me Cook — Theme & Language bootstrap
   Runs BEFORE first paint (no React, no build step) so the page
   never flashes the wrong theme.
   ============================================================ */
(function () {
  var root = document.documentElement;
  try {
    var savedTheme = localStorage.getItem("lmc:theme") || "system";
    var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    var isDark = savedTheme === "dark" || (savedTheme === "system" && prefersDark);
    root.setAttribute("data-theme", isDark ? "dark" : "light");

    var savedLang = localStorage.getItem("lmc:lang");
    if (savedLang === "id" || savedLang === "en") {
      root.setAttribute("lang", savedLang);
    } else {
      // Auto-detect from device/browser settings.
      var nav = navigator.language || navigator.userLanguage || "en";
      var tz = "";
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
      var isIndonesian =
        /^id(-|$)/i.test(nav) ||
        (nav === "in" || /^in(-|$)/i.test(nav)) ||
        /^Asia\/(Jakarta|Pontianak|Makassar|Jayapura)$/i.test(tz);
      root.setAttribute("lang", isIndonesian ? "id" : "en");
    }
  } catch (e) {
    root.setAttribute("data-theme", "light");
    root.setAttribute("lang", "en");
  }
})();
