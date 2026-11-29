/* ============================================================
   Let Me Cook — auth API
   Supabase Auth (email + password) with a demo-mode session so
   the whole authenticated UI is testable without credentials.
   ============================================================ */
(function () {
  "use strict";

  var db = window.LMC.db;
  var client = db.client;

  function delay(ms) {
    return new Promise(function (r) { setTimeout(r, ms || 220); });
  }

  function demoUserFrom(email, username) {
    var handle = username || String(email).split("@")[0];
    return {
      id: "demo-" + handle.toLowerCase().replace(/[^a-z0-9]/g, ""),
      email: email,
      username: handle,
      role: "user",
      is_demo: true,
    };
  }

  async function getUser() {
    if (db.isDemo) {
      return { data: db.demo.readSession(), error: null };
    }
    var res = await client.auth.getUser();
    var user = res.data ? res.data.user : null;
    if (!user) return { data: null, error: res.error || null };

    // merge the profile row so callers get username/role too
    var prof = await client
      .from("profiles")
      .select("username, role, avatar_url")
      .eq("id", user.id)
      .maybeSingle();

    var profile = prof.data;

    // Safety net: the handle_new_user trigger normally creates this row.
    // If it is missing (trigger disabled, user created before the schema
    // was applied), create it here so foreign keys never fail later.
    if (!profile) {
      var base = (user.email || "cook").split("@")[0];
      var made = await client
        .from("profiles")
        .insert({
          id: user.id,
          username: base,
          email: user.email || "",
          role: "user",
        })
        .select("username, role, avatar_url")
        .maybeSingle();
      profile = made.data || { username: base, role: "user", avatar_url: null };
    }

    return {
      data: {
        id: user.id,
        email: user.email,
        username: profile.username,
        role: profile.role,
        avatar_url: profile.avatar_url,
      },
      error: null,
    };
  }

  async function signUp(email, password, username) {
    if (db.isDemo) {
      await delay();
      if (!email || !password) {
        return { data: null, error: { message: "Email and password are required." } };
      }
      if (String(password).length < 6) {
        return { data: null, error: { message: "Password must be at least 6 characters." } };
      }
      var u = demoUserFrom(email, username);
      db.demo.writeSession(u);
      return { data: { user: u, needsConfirmation: false }, error: null };
    }

    var res = await client.auth.signUp({
      email: email,
      password: password,
      options: { data: { username: username || undefined } },
    });
    if (res.error) return { data: null, error: res.error };

    return {
      data: {
        user: res.data.user,
        needsConfirmation: !!(res.data.user && !res.data.session),
      },
      error: null,
    };
  }

  async function signIn(email, password) {
    if (db.isDemo) {
      await delay();
      if (!email || !password) {
        return { data: null, error: { message: "Email and password are required." } };
      }
      var u = demoUserFrom(email);
      db.demo.writeSession(u);
      return { data: { user: u }, error: null };
    }

    var res = await client.auth.signInWithPassword({ email: email, password: password });
    if (res.error) return { data: null, error: res.error };
    return { data: { user: res.data.user }, error: null };
  }

  async function signOut() {
    if (db.isDemo) {
      db.demo.writeSession(null);
      return { error: null };
    }
    var res = await client.auth.signOut();
    return { error: res.error || null };
  }

  /** Subscribe to auth changes. Returns an unsubscribe function. */
  function onChange(callback) {
    if (db.isDemo) return function () {};
    var sub = client.auth.onAuthStateChange(function (_event, _session) {
      callback();
    });
    return function () {
      if (sub && sub.data && sub.data.subscription) sub.data.subscription.unsubscribe();
    };
  }

  window.LMC.api = window.LMC.api || {};
  window.LMC.api.auth = {
    getUser: getUser,
    signUp: signUp,
    signIn: signIn,
    signOut: signOut,
    onChange: onChange,
  };
})();
