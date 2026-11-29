/* ============================================================
   Let Me Cook — Theme & Language manager (React)
   - theme: "light" | "dark" | "system"  (persisted, system = follow device)
   - lang : "id" | "en"                  (persisted, auto-detected first run)
   ============================================================ */
(function () {
  "use strict";

  var STORAGE_THEME = "lmc:theme";
  var STORAGE_LANG = "lmc:lang";
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function safeSet(key, value) {
    try {
      if (value == null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch (e) {}
  }

  function readTheme() {
    var v = safeGet(STORAGE_THEME);
    return v === "light" || v === "dark" || v === "system" ? v : "system";
  }

  function resolveTheme(pref) {
    if (pref === "light" || pref === "dark") return pref;
    return mq && mq.matches ? "dark" : "light";
  }

  function applyTheme(pref) {
    var effective = resolveTheme(pref);
    document.documentElement.setAttribute("data-theme", effective);
    return effective;
  }

  function applyLang(lang) {
    document.documentElement.setAttribute("lang", lang);
    var dict = window.LMC.i18n.dictionaries[lang] || {};
    if (dict["meta.title"]) document.title = dict["meta.title"];
    return lang;
  }

  /**
   * useThemeLang() → { theme, effectiveTheme, lang, setTheme, setLang, t }
   */
  function useThemeLang() {
    var React = window.React;
    var i18n = window.LMC.i18n;

    var themeState = React.useState(readTheme);
    var theme = themeState[0];
    var setThemeState = themeState[1];

    var langState = React.useState(function () {
      var saved = safeGet(STORAGE_LANG);
      if (saved === "id" || saved === "en") return saved;
      return i18n.detectLanguage();
    });
    var lang = langState[0];
    var setLangState = langState[1];

    var effState = React.useState(function () { return resolveTheme(readTheme()); });
    var effectiveTheme = effState[0];
    var setEffectiveTheme = effState[1];

    // Apply on mount and whenever the preference changes.
    React.useEffect(function () {
      var effective = applyTheme(theme);
      setEffectiveTheme(effective);
      safeSet(STORAGE_THEME, theme === "system" ? null : theme);
    }, [theme]);

    // Follow the device when using "system".
    React.useEffect(function () {
      if (!mq) return;
      function onChange() {
        if (theme === "system") setEffectiveTheme(applyTheme("system"));
      }
      if (mq.addEventListener) mq.addEventListener("change", onChange);
      else if (mq.addListener) mq.addListener(onChange);
      return function () {
        if (mq.removeEventListener) mq.removeEventListener("change", onChange);
        else if (mq.removeListener) mq.removeListener(onChange);
      };
    }, [theme]);

    // Apply language.
    React.useEffect(function () {
      applyLang(lang);
      safeSet(STORAGE_LANG, lang);
    }, [lang]);

    var setTheme = React.useCallback(function (next) { setThemeState(next); }, []);
    var setLang = React.useCallback(function (next) { setLangState(next); }, []);

    var t = React.useCallback(
      function (key, vars) { return i18n.translate(lang, key, vars); },
      [lang]
    );

    return {
      theme: theme,
      effectiveTheme: effectiveTheme,
      lang: lang,
      setTheme: setTheme,
      setLang: setLang,
      t: t,
    };
  }

  window.LMC = window.LMC || {};
  window.LMC.theme = {
    readTheme: readTheme,
    resolveTheme: resolveTheme,
    applyTheme: applyTheme,
    applyLang: applyLang,
    useThemeLang: useThemeLang,
  };
})();
