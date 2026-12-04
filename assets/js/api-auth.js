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
     register       manual  -> account + signup code -> verify -> session
                    google  -> account (no password) -> set password -> session
     sign in        manual  -> password -> signin code -> session
                    google  -> password OR signin code -> session
     forgot         email -> reset code -> new password
     change         current password -> new password
                    (forgotten -> the forgot flow)
     delete         password -> tombstone + orphan public content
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
    var sub = client.auth.onAuthStateChange(function () { callback(); });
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

  /* --------------------------------------------------- register */
  /**
   * Manual registration. Creates the account and issues an email code;
   * the caller shows the code screen and then calls verifySignUp.
   */
  async function signUp(email, password, username, captchaToken) {
    if (db.isDemo) {
      await delay();
      return engine.register(email, password, username);
    }

    // Burned address? Refuse before Supabase even tries.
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

    var res = await client.auth.signUp({
      email: email,
      password: password,
      options: {
        data: { username: username || undefined },
        emailRedirectTo: window.location.origin,
        captchaToken: captchaToken || undefined,
      },
    });
    if (res.error) return { data: null, error: res.error };

    // Supabase sends its own confirmation mail; we also issue a code so the
    // in-app code screen works without depending on the mail provider.
    var code = null;
    try {
      var issued = await client.rpc("issue_auth_code", {
        p_email: email,
        p_purpose: "signup",
      });
      code = issued.data || null;
    } catch (e) {}

    return {
      data: { user: res.data.user, code: code, needsConfirmation: !res.data.session },
      error: null,
    };
  }

  /** Finish registration by verifying the emailed code. */
  async function verifySignUp(email, code, password) {
    if (db.isDemo) {
      await delay();
      var ok = await engine.verifyCode(email, "signup", code);
      if (!ok) {
        return { error: { message: "The verification code is invalid or expired." } };
      }

      var target = demoFindByEmail(email);
      if (!target) return { error: { message: "Account not found." } };

      var raw = demoRaw();
      target.email_verified = true;
      demoSaveRaw(raw);

      var pub = engine.publicUser(target);
      engine.writeSession(pub);
      return { data: pub, error: null };
    }

    var res = await client.rpc("verify_auth_code", {
      p_email: email,
      p_purpose: "signup",
      p_code: code,
    });
    if (res.error) return { error: res.error };
    if (res.data !== true) {
      return { error: { message: "The verification code is invalid or expired." } };
    }

    // The code proved the address; now trade the password for a session.
    var signInRes = await client.auth.signInWithPassword({ email: email, password: password });
    if (signInRes.error) {
      return {
        data: null,
        error: { message: "The code is valid. Please sign in with your password." },
      };
    }
    return { data: { user: signInRes.data.user }, error: null };
  }

  /* ------------------------------------------------------ sign in */
  /** Step 1: check the password, then demand an email code. */
  async function signIn(email, password, captchaToken) {
    if (db.isDemo) {
      await delay();
      return engine.signIn(email, password);
    }

    var res = await client.auth.signInWithPassword({
      email: email,
      password: password,
      options: { captchaToken: captchaToken || undefined },
    });
    if (res.error) return { data: null, error: res.error };

    var code = null;
    try {
      var issued = await client.rpc("issue_auth_code", { p_email: email, p_purpose: "signin" });
      code = issued.data || null;
    } catch (e) {}

    // Keep the session: the code is a second factor, not a replacement.
    return { data: { user: res.data.user, code: code, session: res.data.session }, error: null };
  }

  /** Step 2: verify the sign-in code. */
  async function verifySignIn(email, code) {
    if (db.isDemo) {
      await delay();
      var ok = await engine.verifyCode(email, "signin", code);
      if (!ok) {
        return { error: { message: "The verification code is invalid or expired." } };
      }

      var target = demoFindByEmail(email);
      if (!target) return { error: { message: "Account not found." } };

      var pub = engine.publicUser(target);
      engine.writeSession(pub);
      return { data: pub, error: null };
    }

    var res = await client.rpc("verify_auth_code", {
      p_email: email,
      p_purpose: "signin",
      p_code: code,
    });
    if (res.error) return { error: res.error };
    if (res.data !== true) {
      return { error: { message: "The verification code is invalid or expired." } };
    }

    var got = await client.auth.getUser();
    return { data: { user: got.data ? got.data.user : null }, error: null };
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
      var demo = await engine.signInWithGoogle("almer.google@gmail.com", "almer");
      if (demo.error) return demo;
      return {
        data: {
          email: "almer.google@gmail.com",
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

  /** Give a Google-first account its first password. */
  async function setInitialPassword(email, code, newPassword) {
    if (db.isDemo) {
      await delay();
      return engine.setPassword(email, code, newPassword);
    }

    var res = await client.rpc("reset_my_password", {
      p_email: email,
      p_code: code,
      p_new: newPassword,
    });
    if (res.error) return { error: res.error };

    var signInRes = await client.auth.signInWithPassword({ email: email, password: newPassword });
    if (signInRes.error) return { data: { set: true }, error: null };
    return { data: { user: signInRes.data.user, set: true }, error: null };
  }

  /* ------------------------------------------------ forgot password */
  async function requestPasswordReset(email, captchaToken) {
    if (db.isDemo) {
      await delay();
      if (engine.isEmailDeleted(email)) {
        return {
          error: { message: "This email belongs to a permanently deleted account." },
        };
      }
      var code = await engine.issueCode(email, "reset");
      return { data: { code: code }, error: null };
    }

    var burned = await client.rpc("email_is_deleted", { p_email: email });
    if (burned.data === true) {
      return {
        error: { message: "This email belongs to a permanently deleted account." },
      };
    }

    var issued = await client.rpc("issue_auth_code", { p_email: email, p_purpose: "reset" });
    if (issued.error) return { error: issued.error };

    // Supabase's own reset mail is the primary channel in production.
    await client.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + "/?reset=1",
      captchaToken: captchaToken || undefined,
    });

    return { data: { code: issued.data || null }, error: null };
  }

  async function confirmPasswordReset(email, code, newPassword) {
    if (db.isDemo) {
      await delay();
      return engine.resetPassword(email, code, newPassword);
    }

    var res = await client.rpc("reset_my_password", {
      p_email: email,
      p_code: code,
      p_new: newPassword,
    });
    if (res.error) return { error: res.error };
    return { data: { reset: true }, error: null };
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
    if (res.error) return { error: res.error };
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
    verifySignUp: verifySignUp,
    signIn: signIn,
    verifySignIn: verifySignIn,
    signInWithGoogle: signInWithGoogle,
    setInitialPassword: setInitialPassword,
    requestPasswordReset: requestPasswordReset,
    confirmPasswordReset: confirmPasswordReset,
    changePassword: changePassword,
    hasPassword: hasPassword,
    deleteAccount: deleteAccount,
    signOut: signOut,
    onChange: onChange,
  };
})();