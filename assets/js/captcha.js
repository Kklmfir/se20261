/* ============================================================
   Let Me Cook — captcha gate
   ------------------------------------------------------------
   hCaptcha, free tier (hcaptcha.com/pricing — free for any
   domain, unlimited requests). Only the SITE key is public and
   belongs in config.js; the SECRET key goes to Supabase
   (Authentication -> Settings -> Captcha), never to the browser.

   Behaviour
     configured   a widget renders and auth submit is blocked
                  until hCaptcha returns a token
     unconfigured the gate is skipped, so demo mode and local
                  development still work with no keys at all

   The token is handed to Supabase as `captchaToken`; Supabase
   verifies it server-side against the secret key. Nothing here
   is a substitute for that check — this file only collects.
   ============================================================ */
(function () {
  "use strict";

  var SCRIPT_ID = "lmc-hcaptcha-script";
  var SCRIPT_URL = "https://js.hcaptcha.com/1/api.js?render=explicit";

  var siteKey = "";
  var widgetId = null;
  var pending = null; /* { el, callback } while the API loads */
  var scriptPromise = null;

  function config() {
    return window.LMC_CONFIG || {};
  }

  /** Is a captcha site key configured? */
  function enabled() {
    return !!(config().HCAPTCHA_SITE_KEY || siteKey);
  }

  /** Load the hCaptcha script once. Resolves with the global. */
  function load() {
    if (window.hcaptcha) return Promise.resolve(window.hcaptcha);
    if (scriptPromise) return scriptPromise;

    scriptPromise = new Promise(function (resolve, reject) {
      var existing = document.getElementById(SCRIPT_ID);
      if (existing) {
        existing.addEventListener("load", function () {
          resolve(window.hcaptcha);
        });
        existing.addEventListener("error", function () {
          reject(new Error("hcaptcha script failed to load"));
        });
        return;
      }
      var s = document.createElement("script");
      s.id = SCRIPT_ID;
      s.src = SCRIPT_URL;
      s.async = true;
      s.defer = true;
      s.onload = function () {
        resolve(window.hcaptcha);
      };
      s.onerror = function () {
        scriptPromise = null;
        reject(new Error("hcaptcha script failed to load"));
      };
      document.head.appendChild(s);
    });

    return scriptPromise;
  }

  /**
   * Render a widget into `el`. `callback(token)` fires on success.
   * Returns a handle with reset()/remove().
   */
  function render(el, callback) {
    if (!enabled() || !el) {
      return { reset: function () {}, remove: function () {} };
    }

    var handle = { reset: function () {}, remove: function () {} };

    load()
      .then(function (hc) {
        if (!hc || typeof hc.render !== "function") return;
        var id = hc.render(el, {
          sitekey: config().HCAPTCHA_SITE_KEY || siteKey,
          size: "normal",
          theme: document.documentElement.getAttribute("data-theme") === "dark"
            ? "dark"
            : "light",
          callback: function (token) {
            callback(token);
          },
          "expired-callback": function () {
            callback("");
          },
          "error-callback": function () {
            callback("");
          },
        });
        widgetId = id;
        handle.reset = function () {
          if (window.hcaptcha && id !== null) window.hcaptcha.reset(id);
          callback("");
        };
        handle.remove = function () {
          if (window.hcaptcha && id !== null) window.hcaptcha.remove(id);
          widgetId = null;
        };
        if (pending && pending.el === el) {
          pending = null;
        }
      })
      .catch(function () {
        /* No captcha available: fail open so auth is never bricked
           by a blocked third-party script. Supabase still enforces
           its own settings server-side. */
        callback("");
      });

    return handle;
  }

  /** Programmatic execute, for invisible mode. */
  function execute() {
    if (window.hcaptcha && widgetId !== null) window.hcaptcha.execute(widgetId);
  }

  /** Test helper: forget the loaded state. */
  function _reset() {
    widgetId = null;
    pending = null;
    scriptPromise = null;
    siteKey = "";
  }

  window.LMC = window.LMC || {};
  window.LMC.captcha = {
    enabled: enabled,
    load: load,
    render: render,
    execute: execute,
    _reset: _reset,
  };
})();