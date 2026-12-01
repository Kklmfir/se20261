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

  /**
   * Update the signed-in user's own profile.
   *
   * Location is optional as a whole, but when supplied the three
   * primary fields are required: country, province, city.
   * District, address and postal code are always optional.
   */
  async function updateProfile(userId, patch) {
    var clean = {};
    var fields = ["username", "email", "bio", "country", "province", "city", "district", "address", "postal_code"];

    fields.forEach(function (key) {
      if (patch[key] === undefined) return;
      var value = patch[key];
      clean[key] = value === null ? null : String(value).trim();
    });

    if (clean.username !== undefined && !clean.username) {
      return { data: null, error: { message: "Username is required." } };
    }
    if (clean.email !== undefined && !clean.email) {
      return { data: null, error: { message: "Email is required." } };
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
      var session = db.demo.readSession() || {};
      var merged = Object.assign({}, session, clean, { id: userId });
      db.demo.writeSession(merged);
      return { data: merged, error: null, demo: true };
    }

    var res = await client
      .from("profiles")
      .update(clean)
      .eq("id", userId)
      .select("id, username, email, role, avatar_url, bio, country, province, city, district, address, postal_code")
      .single();

    if (res.error) return { data: null, error: res.error };

    // keep the auth email in sync so the two never drift
    if (clean.email) {
      await client.auth.updateUser({ email: clean.email });
    }

    return { data: res.data, error: null };
  }

  /** Read the current user's full profile row. */
  async function getProfile(userId) {
    if (db.isDemo) {
      return { data: db.demo.readSession() || null, error: null };
    }
    var res = await client
      .from("profiles")
      .select("id, username, email, role, avatar_url, bio, country, province, city, district, address, postal_code")
      .eq("id", userId)
      .maybeSingle();
    return { data: res.data || null, error: res.error };
  }

  window.LMC.api = window.LMC.api || {};
  window.LMC.api.auth = {
    getUser: getUser,
    getProfile: getProfile,
    updateProfile: updateProfile,
    signUp: signUp,
    signIn: signIn,
    signOut: signOut,
    onChange: onChange,
  };
})();
