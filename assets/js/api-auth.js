/* ============================================================
   Let Me Cook — auth API
   ------------------------------------------------------------
   One surface for the whole login/register flow. Two backends:

     Supabase  real auth + the SECURITY DEFINER functions in schema.sql
     demo      window.LMC.authEngine, same semantics, local only

   Passwords never live in this layer in clear text. The demo engine
   hashes with PBKDF2-SHA256 (120k iterations); Supabase stores its
   own bcrypt hashes and this file never sees them.

   Flow summary
     register       captcha -> account -> session
     sign in        captcha -> password -> session
     forgot         captcha -> ticket -> new password
     change         current password -> new password
                    (forgotten -> the forgot flow)
     delete         password -> tombstone + orphan public content

   The code that used to arrive by e-mail is gone. Supabase's built-in
   SMTP only delivers to project team members, so for everybody else the
   code never showed up and registration was impossible. A drawn picture
   (window.LMC.captchaImage) takes its place: the answer is checked
   before any credential is looked at.
   ============================================================ */
(function () {
  "use strict";

  var db = window.LMC.db;
  var client = db.client;
  var engine = window.LMC.authEngine;

  function config() {
    return window.LMC_CONFIG || {};
  }

  var PROFILE_FIELDS =
    "id, username, email, role, avatar_url, bio, country, province, city, district, address, postal_code, auth_provider, email_verified, links";

  var DEMO_DB_KEY = "lmc:demo-auth-v1";

  function delay(ms) {
    return new Promise(function (r) { setTimeout(r, ms || 200); });
  }

  function demoRaw() {
    try {
      return JSON.parse(localStorage.getItem(DEMO_DB_KEY) || "{}");
    } catch (e) {
      return {};
    }
  }

  function demoSaveRaw(raw) {
    try {
      localStorage.setItem(DEMO_DB_KEY, JSON.stringify(raw));
    } catch (e) {}
  }

  function demoFindByEmail(email) {
    var raw = demoRaw();
    var want = String(email || "").trim().toLowerCase();
    if (!raw.users) return null;
    for (var i = 0; i < raw.users.length; i++) {
      if (String(raw.users[i].email).toLowerCase() === want) return raw.users[i];
    }
    return null;
  }

  /* --------------------------------------------------- providers */
  /**
   * Which login providers the Supabase project actually has enabled.
   * A disabled provider makes signInWithOAuth fail with a raw
   * "Unsupported provider" message, so the UI asks first and hides
   * the button instead of letting the user hit a dead end.
   */
  var providerCache = null;

  async function providers(force) {
    if (db.isDemo) return { data: { google: true, email: true }, error: null };
    if (providerCache && !force) return { data: providerCache, error: null };

    try {
      var res = await fetch(
        (config().SUPABASE_URL || "").replace(/\/+$/, "") + "/auth/v1/settings",
        { headers: { apikey: config().SUPABASE_ANON_KEY || "" } }
      );
      var json = await res.json();
      providerCache = {
        google: !!(json.external && json.external.google),
        email: !!(json.external && json.external.email),
      };
      return { data: providerCache, error: null };
    } catch (e) {
      /* Unknown state: report nothing enabled rather than guessing. */
      providerCache = { google: false, email: true };
      return { data: providerCache, error: null };
    }
  }

  /* ------------------------------------------------------ session */
  async function getUser() {
    if (db.isDemo) {
      return { data: engine.readSession(), error: null };
    }

    var res = await client.auth.getUser();
    var user = res.data ? res.data.user : null;
    if (!user) return { data: null, error: res.error || null };

    var prof = await client.from("profiles").select(PROFILE_FIELDS).eq("id", user.id).maybeSingle();

    // Safety net: the handle_new_user trigger normally creates this row.
    if (!prof.data) {
      var base = (user.email || "cook").split("@")[0];
      var made = await client
        .from("profiles")
        .insert({ id: user.id, username: base, email: user.email || "", role: "user" })
        .select(PROFILE_FIELDS)
        .maybeSingle();
      prof.data = made.data || { username: base, role: "user", avatar_url: null };
    }

    return {
      data: Object.assign({ id: user.id, email: user.email }, prof.data),
      error: null,
    };
  }

  function onChange(callback) {
    if (db.isDemo) return function () {};
    /* The event is passed on: "PASSWORD_RECOVERY" is how a reset link
       announces that a new password may be set. */
    var sub = client.auth.onAuthStateChange(function (event) { callback(event); });
    return function () {
      if (sub && sub.data && sub.data.subscription) sub.data.subscription.unsubscribe();
    };
  }

  async function signOut() {
    if (db.isDemo) {
      engine.writeSession(null);
      return { error: null };
    }
    var res = await client.auth.signOut();
    return { error: res.error || null };
  }

  /* ------------------------------------------------------- captcha */
  /**
   * The drawn picture is the gate. It is checked here, in the API layer,
   * so no screen can skip it: a caller without a solved picture never
   * reaches a credential check.
   */
  async function checkCaptcha(captcha) {
    if (!captcha || !captcha.challenge || !captcha.answer) {
      return { error: { message: "captcha", code: "captcha_required" } };
    }
    var ok = false;
    try {
      ok = await window.LMC.captchaImage.verify(captcha.challenge, captcha.answer);
    } catch (e) {
      return { error: { message: "captcha", code: "captcha_failed" } };
    }
    if (!ok) {
      return { error: { message: "captcha", code: "captcha_wrong" } };
    }
    return { error: null };
  }

  /* Postgres raises exceptions by name. The page needs something a
     person can act on, and the interface translates by code. */
  var ERROR_CODES = {
    INVALID_PASSWORD: { code: "wrong_password", message: "The current password is incorrect." },
    WEAK_PASSWORD: { code: "weak_password", message: "Password must be at least 6 characters." },
    NOT_AUTHENTICATED: { code: "not_authenticated", message: "Sign in again to continue." },
    CAPTCHA_WRONG: { code: "captcha_wrong", message: "That code does not match the picture." },
    CAPTCHA_INVALID: { code: "captcha_expired", message: "The picture is no longer valid. Draw a new one." },
    CAPTCHA_REQUIRED: { code: "captcha_required", message: "Solve the picture first." },
    ACCOUNT_DELETED: { code: "account_deleted", message: "This email belongs to a permanently deleted account." },
    NO_ACCOUNT: { code: "no_account", message: "No account uses this email address." },
    NO_EMAIL: { code: "no_account", message: "No account uses this email address." },
    TOO_MANY_RESETS: { code: "too_many", message: "Too many attempts. Try again later." },
    BAD_TICKET: { code: "ticket_invalid", message: "The reset ticket is no longer valid. Start again." },
    NO_TICKET: { code: "ticket_invalid", message: "The reset ticket is no longer valid. Start again." },
  };

  function friendly(err) {
    var raw = String((err && err.message) || "");
    var name = raw.trim().toUpperCase();
    if (ERROR_CODES[name]) {
      return { code: ERROR_CODES[name].code, message: ERROR_CODES[name].message };
    }
    return { code: (err && err.code) || "error", message: raw || "Something went wrong." };
  }

  /* --------------------------------------------------- register */
  /**
   * Manual registration. Creates the account and issues an email code;
   * the caller shows the code screen and then calls verifySignUp.
   */
  async function signUp(email, password, username, captcha) {
    // A burned address is refused first: there is no point in making the
    // user solve a picture for an account that cannot exist.
    if (db.isDemo) {
      if (engine.isEmailDeleted(email)) {
        return {
          data: null,
          error: {
            message:
              "This email belongs to a permanently deleted account and cannot be used again.",
          },
        };
      }
    } else {
      var burned = await client.rpc("email_is_deleted", { p_email: email });
      if (burned.data === true) {
        return {
          data: null,
          error: {
            message:
              "This email belongs to a permanently deleted account and cannot be used again.",
          },
        };
      }
    }

    var gate = await checkCaptcha(captcha);
    if (gate.error) return { data: null, error: gate.error };

    if (db.isDemo) {
      await delay();
      return engine.register(email, password, username);
    }

    var res = await client.auth.signUp({
      email: email,
      password: password,
      options: {
        data: { username: username || undefined },
        emailRedirectTo: window.location.origin,
      },
    });
    if (res.error) return { data: null, error: res.error };

    // The account exists now, so trade the password for a session right
    // away. Nothing is mailed: the picture was the proof.
    var signInRes = await client.auth.signInWithPassword({
      email: email,
      password: password,
    });
    if (signInRes.error) {
      return { data: null, error: { message: signInRes.error.message } };
    }
    return {
      data: { user: signInRes.data.user, session: signInRes.data.session },
      error: null,
    };
  }

  /** The picture first, then the password. Nothing is mailed. */
  async function signIn(email, password, captcha) {
    var gate = await checkCaptcha(captcha);
    if (gate.error) return { data: null, error: gate.error };

    if (db.isDemo) {
      await delay();
      return engine.signIn(email, password);
    }

    var res = await client.auth.signInWithPassword({
      email: email,
      password: password,
    });
    if (res.error) return { data: null, error: res.error };

    return { data: { user: res.data.user, session: res.data.session }, error: null };
  }

  /* -------------------------------------------------- google SSO */
  /**
   * Google sign-in. A first-time Google user arrives with no password, so
   * the caller shows the "set a password" screen (verified by a code).
   */
  async function signInWithGoogle() {
    if (db.isDemo) {
      await delay();
      // Demo has no OAuth, so use a fixed Google identity to exercise the branch.
      var demo = await engine.signInWithGoogle("almer.google@lmc.test", "almer");
      if (demo.error) return demo;
      return {
        data: {
          email: "almer.google@lmc.test",
          user: demo.data.user,
          needsPassword: demo.data.needsPassword,
          code: demo.data.code,
        },
        error: null,
      };
    }

    /* Ask the project first: a disabled provider otherwise surfaces as
       "Unsupported provider: google", which tells the user nothing. */
    var avail = await providers();
    if (avail.data && !avail.data.google) {
      return {
        error: {
          message:
            "Google sign-in is not enabled for this project yet. " +
            "Ask the owner to turn it on in Supabase → Authentication → Providers → Google.",
        },
      };
    }

    var res = await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (res.error) return { error: res.error };
    return { data: { redirected: true, url: res.data.url }, error: null };
  }

  /**
   * After any sign-in, decide whether the account still needs a password.
   * A Google-first account has none, so the caller opens the "set a
   * password" screen. Safe to call on every SIGNED_IN event: it only
   * returns needsPassword for a Google account with no hash.
   *
   * No redirect marker is used, because Supabase only honours a
   * `redirectTo` that matches the project's Site URL / allow list —
   * a custom query string would be silently dropped.
   */
  async function needsPassword(u) {
    if (db.isDemo || !u) return { needsPassword: false, email: "" };
    if (u.app_metadata && u.app_metadata.provider !== "google") {
      return { needsPassword: false, email: u.email || "" };
    }
    try {
      var has = await client.rpc("has_password", { p_user_id: u.id });
      return { needsPassword: has.data !== true, email: u.email || "" };
    } catch (e) {
      /* has_password missing (schema.sql not applied yet): do not block. */
      return { needsPassword: false, email: u.email || "" };
    }
  }

  /**
   * Give a Google-first account its first password.
   *
   * The Google session already proves who this is, so the picture is the
   * only gate. There is no code to ask for and no mail to wait for.
   */
  async function setInitialPassword(email, newPassword, captcha) {
    var gate = await checkCaptcha(captcha);
    if (gate.error) return { data: null, error: gate.error };

    if (db.isDemo) {
      await delay();
      return engine.setPassword(email, newPassword);
    }

    var res = await client.auth.updateUser({ password: newPassword });
    if (res.error) return { error: res.error };
    return { data: { user: res.data ? res.data.user : null, set: true }, error: null };
  }

  /* ------------------------------------------------ forgot password */
  /**
   * The picture is the proof, so it takes the place of the e-mail code
   * that never arrived: address + picture -> ticket -> new password.
   *
   * Live mode hands the picture to the server, which checks it there.
   * The client must not check it first: checking spends the challenge,
   * and the server would find nothing left to check.
   */
  async function beginPasswordReset(email, captcha) {
    if (!captcha || !captcha.challenge || !captcha.answer) {
      return { data: null, error: { message: "captcha", code: "captcha_required" } };
    }

    if (db.isDemo) {
      var gate = await checkCaptcha(captcha);
      if (gate.error) return { data: null, error: gate.error };
      await delay();
      return engine.beginPasswordReset(email);
    }

    var res = await client.rpc("begin_password_reset", {
      p_email: email,
      p_captcha_id: captcha.challenge.id,
      p_answer: captcha.answer,
    });
    if (res.error) return { data: null, error: friendly(res.error) };
    /* The server answers with { error: "CODE" } in the body. It has to
       be that way: an exception would roll the whole transaction back,
       and the attempt counter would go back with it. */
    if (res.data && res.data.error) {
      return { data: null, error: friendly({ message: res.data.error }) };
    }
    return { data: res.data, error: null };
  }

  /** The ticket buys the new password. It works once and only once. */
  async function finishPasswordReset(ticket, newPassword) {
    if (!newPassword || String(newPassword).length < 6) {
      return {
        data: null,
        error: { code: "weak_password", message: "Password must be at least 6 characters." },
      };
    }

    if (db.isDemo) {
      await delay();
      return engine.finishPasswordReset(ticket, newPassword);
    }

    var res = await client.rpc("finish_password_reset", {
      p_ticket: ticket,
      p_new: newPassword,
    });
    if (res.error) return { data: null, error: friendly(res.error) };
    /* Juga dalam bentuk { error: "CODE" } di body, alasannya sama. */
    if (res.data && res.data.error) {
      return { data: null, error: friendly({ message: res.data.error }) };
    }
    return { data: res.data, error: null };
  }

  /**
   * Set a new password from a recovery link. Supabase hands out a session
   * for the account that opened the link, so this is the only place the
   * new password is accepted.
   */
  async function setPassword(password) {
    if (db.isDemo) {
      return { error: { message: "Password recovery is not available in demo mode." } };
    }
    if (!password || String(password).length < 6) {
      return { error: { message: "Password must be at least 6 characters." } };
    }
    var res = await client.auth.updateUser({ password: password });
    if (res.error) return { error: res.error };
    return { data: { user: res.data ? res.data.user : null }, error: null };
  }

  /* ----------------------------------------------- change password */
  async function changePassword(userId, current, next) {
    if (db.isDemo) {
      await delay();
      return engine.changePassword(userId, current, next);
    }

    var res = await client.rpc("change_my_password", {
      p_current: current,
      p_new: next,
    });
    if (res.error) return { data: null, error: friendly(res.error) };
    return { data: res.data, error: null };
  }

  async function hasPassword(userId) {
    if (db.isDemo) return { data: engine.hasPassword(userId), error: null };
    var res = await client.rpc("has_password", { p_user_id: userId });
    return { data: res.data === true, error: null };
  }

  /* ------------------------------------------------------- profile */
  var MAX_LINKS = 3;

  /**
   * Normalise the link list. Each entry is { name, url }.
   * Rules: at most MAX_LINKS, both fields required, url must be http(s).
   * Returns { links, error }.
   */
  function cleanLinks(input) {
    if (input === null || input === undefined) return { links: null, error: null };
    if (!Array.isArray(input)) {
      return { links: null, error: { message: "Links must be a list." } };
    }

    var out = [];
    for (var i = 0; i < input.length; i++) {
      var item = input[i] || {};
      var name = String(item.name || "").trim();
      var url = String(item.url || "").trim();

      /* An empty row is "not filled in" — drop it silently. */
      if (!name && !url) continue;
      if (!name) return { links: null, error: { message: "Every link needs a name." } };
      if (!url) return { links: null, error: { message: "Every link needs a URL." } };

      if (!/^https?:\/\/[^\s]+$/i.test(url)) {
        return {
          links: null,
          error: { message: "URLs must start with http:// or https://." },
        };
      }

      out.push({ name: name.slice(0, 40), url: url.slice(0, 500) });
      if (out.length > MAX_LINKS) {
        return {
          links: null,
          error: { message: "At most " + MAX_LINKS + " links are allowed." },
        };
      }
    }

    /* Keep the column sparse: an empty list is stored as NULL. */
    return { links: out.length ? out : null, error: null };
  }

  async function getProfile(userId) {
    if (db.isDemo) {
      return { data: engine.getProfile(userId), error: null };
    }
    var res = await client.from("profiles").select(PROFILE_FIELDS).eq("id", userId).maybeSingle();
    return { data: res.data || null, error: res.error };
  }

  async function updateProfile(userId, patch) {
    var clean = {};
    var fields = [
      "username", "email", "bio", "country", "province", "city",
      "district", "address", "postal_code", "avatar_url",
    ];

    fields.forEach(function (key) {
      if (patch[key] === undefined) return;
      var value = patch[key];
      clean[key] = value === null ? null : String(value).trim();
    });

    /* Links go through their own validator: the column is jsonb, not text. */
    if (patch.links !== undefined) {
      var norm = cleanLinks(patch.links);
      if (norm.error) return { data: null, error: norm.error };
      clean.links = norm.links;
    }

    if (clean.username !== undefined && !clean.username) {
      return { data: null, error: { message: "Username is required." } };
    }
    if (clean.email !== undefined && !clean.email) {
      return { data: null, error: { message: "Email is required." } };
    }

    /* An avatar_url is only ever written by the storage layer, which
       already produced a public URL — reject anything else. */
    if (clean.avatar_url !== undefined && clean.avatar_url !== null) {
      if (!/^https?:\/\/[^\s]+$/i.test(clean.avatar_url) && !/^data:image\//i.test(clean.avatar_url)) {
        return { data: null, error: { message: "Invalid avatar URL." } };
      }
    }

    var anyLocation =
      clean.country || clean.province || clean.city ||
      clean.district || clean.address || clean.postal_code;
    if (anyLocation) {
      if (!clean.country) return { data: null, error: { message: "Country is required when a location is set." } };
      if (!clean.province) return { data: null, error: { message: "Province is required when a location is set." } };
      if (!clean.city) return { data: null, error: { message: "City or regency is required when a location is set." } };
    }

    if (db.isDemo) {
      return engine.updateProfile(userId, clean);
    }

    var res = await client.from("profiles").update(clean).eq("id", userId).select(PROFILE_FIELDS).single();
    if (res.error) return { data: null, error: res.error };

    if (clean.email) {
      await client.auth.updateUser({ email: clean.email });
    }
    return { data: res.data, error: null };
  }

  /* ------------------------------------------------------ deletion */
  /**
   * Permanently delete the account, now. Option C:
   *   recipes/comments survive with a NULL author, personal data does not.
   */
  async function deleteAccount(userId, password) {
    if (db.isDemo) {
      await delay(320);
      return engine.deleteAccount(userId, password);
    }

    var res = await client.rpc("delete_my_account", {
      p_password: password === undefined ? null : password,
    });
    if (res.error) return { error: res.error };

    // Local trace must go too, whatever the server did.
    try {
      localStorage.removeItem("lmc:demo-session");
    } catch (e) {}

    return { data: res.data, error: null };
  }

  window.LMC.api = window.LMC.api || {};
  window.LMC.api.auth = {
    providers: providers,
    needsPassword: needsPassword,
    getUser: getUser,
    getProfile: getProfile,
    updateProfile: updateProfile,
    signUp: signUp,
    signIn: signIn,
    signInWithGoogle: signInWithGoogle,
    setInitialPassword: setInitialPassword,
    beginPasswordReset: beginPasswordReset,
    finishPasswordReset: finishPasswordReset,
    setPassword: setPassword,
    changePassword: changePassword,
    hasPassword: hasPassword,
    deleteAccount: deleteAccount,
    signOut: signOut,
    onChange: onChange,
  };
})();