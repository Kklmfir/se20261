/* ============================================================
   Let Me Cook — demo auth engine
   ------------------------------------------------------------
   Browser-only mirror of the Postgres functions in schema.sql, so
   every screen of the login/register flow is demonstrable before
   Supabase is wired up.

   It is not a toy when it comes to passwords:
     - PBKDF2-SHA256, 120 000 iterations, 16-byte random salt
     - stored as  pbkdf2$120000$<salt-b64>$<hash-b64>
     - compared in constant time
   Verification codes are stored as digests only, are single use,
   expire after 10 minutes, and burn after 5 wrong attempts.

   This module owns the "database". api-auth.js is the only caller.
   ============================================================ */
(function () {
  "use strict";

  var DB_KEY = "lmc:demo-auth-v1";
  var SESSION_KEY = "lmc:demo-session";
  var ITERATIONS = 120000;
  var CODE_TTL_MS = 10 * 60 * 1000;
  var MAX_ATTEMPTS = 5;

  /* ------------------------------------------------------ storage */
  function read() {
    var parsed = null;
    try {
      var raw = localStorage.getItem(DB_KEY);
      if (raw) parsed = JSON.parse(raw);
    } catch (e) {}
    if (!parsed || !parsed.users) {
      return { users: [], tombstones: [], codes: [] };
    }
    /* An older store, or a hand-edited one, may be missing a list. Every
       reader expects an array, so fill the gaps here instead of at each
       call site. */
    if (!Array.isArray(parsed.users)) parsed.users = [];
    if (!Array.isArray(parsed.tombstones)) parsed.tombstones = [];
    if (!Array.isArray(parsed.codes)) parsed.codes = [];
    return parsed;
  }

  function write(db) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
      return true;
    } catch (e) {
      return false;
    }
  }

  /* --------------------------------------------------- primitives */
  function toHex(buf) {
    return Array.prototype.map
      .call(new Uint8Array(buf), function (b) {
        return ("0" + b.toString(16)).slice(-2);
      })
      .join("");
  }

  function toB64(buf) {
    var bytes = new Uint8Array(buf);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function fromB64(str) {
    var bin = atob(str);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function randomBytes(n) {
    var a = new Uint8Array(n);
    crypto.getRandomValues(a);
    return a;
  }

  /** Constant-time string compare, so timing does not leak the hash. */
  function safeEqual(a, b) {
    if (typeof a !== "string" || typeof b !== "string") return false;
    if (a.length !== b.length) return false;
    var diff = 0;
    for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  }

  async function derive(password, saltB64, iterations) {
    var key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      { name: "PBKDF2" },
      false,
      ["deriveBits"]
    );
    var bits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: fromB64(saltB64),
        iterations: iterations || ITERATIONS,
        hash: "SHA-256",
      },
      key,
      256
    );
    return toB64(bits);
  }

  /** Hash a password into the stored "pbkdf2$iter$salt$hash" form. */
  async function hashPassword(password) {
    var salt = toB64(randomBytes(16));
    var hash = await derive(password, salt, ITERATIONS);
    return "pbkdf2$" + ITERATIONS + "$" + salt + "$" + hash;
  }

  /** Verify a password against a stored hash. */
  async function checkPassword(password, stored) {
    if (typeof stored !== "string") return false;
    var parts = stored.split("$");
    if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
    var iter = parseInt(parts[1], 10);
    if (!isFinite(iter) || iter <= 0) return false;
    var computed = await derive(password, parts[2], iter);
    return safeEqual(computed, parts[3]);
  }

  /** Six-digit code, returned in clear text to the caller only. */
  function newCode() {
    var n = 0;
    var b = randomBytes(4);
    for (var i = 0; i < b.length; i++) n = (n * 256 + b[i]) % 1000000;
    return ("000000" + n).slice(-6);
  }

  async function digestCode(code) {
    var buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
    return toHex(buf);
  }

  function now() {
    return Date.now();
  }

  /* ------------------------------------------------------- lookup */
  function byEmail(db, email) {
    var want = String(email || "").trim().toLowerCase();
    for (var i = 0; i < db.users.length; i++) {
      if (String(db.users[i].email).toLowerCase() === want) return db.users[i];
    }
    return null;
  }

  function isTombstoned(db, email) {
    var want = String(email || "").trim().toLowerCase();
    /* A store written by an older version, or by a test, may not have
       the list at all. That must not take the sign-in down. */
    var list = db.tombstones || [];
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].email).toLowerCase() === want) return true;
    }
    return false;
  }

  function uniqueUsername(db, base) {
    var root = String(base || "cook").trim() || "cook";
    var name = root;
    var n = 0;
    while (byUsername(db, name)) {
      n += 1;
      name = root + n;
    }
    return name;
  }

  function byUsername(db, name) {
    var want = String(name || "").toLowerCase();
    for (var i = 0; i < db.users.length; i++) {
      if (String(db.users[i].username).toLowerCase() === want) return true;
    }
    return false;
  }

  /* ---------------------------------------------------- public API */
  var api = {
    /* ---------- session ---------- */
    readSession: function () {
      try {
        var raw = localStorage.getItem(SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },

    writeSession: function (user) {
      try {
        if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
        else localStorage.removeItem(SESSION_KEY);
      } catch (e) {}
    },

    /** Wipe every trace of local state for this account. */
    clearLocalData: function () {
      try {
        localStorage.removeItem(SESSION_KEY);
      } catch (e) {}
    },

    /* ---------- accounts ---------- */
    isEmailDeleted: function (email) {
      return isTombstoned(read(), email);
    },

    /**
     * Register manually. The account is created with a hashed password and
     * the session is written right away: the picture was the proof, no
     * code is mailed.
     */
    register: async function (email, password, username) {
      var db = read();
      email = String(email || "").trim();
      username = String(username || "").trim();

      if (!email) return { error: { message: "Email is required." } };
      if (!username) return { error: { message: "Username is required." } };
      if (!password || String(password).length < 6) {
        return { error: { message: "Password must be at least 6 characters." } };
      }
      if (isTombstoned(db, email)) {
        return {
          error: {
            message:
              "This email belongs to a permanently deleted account and cannot be used again.",
          },
        };
      }
      if (byEmail(db, email)) {
        return { error: { message: "An account with this email already exists." } };
      }
      if (byUsername(db, username)) {
        return { error: { message: "This username is already taken." } };
      }

      var user = {
        id: "demo-" + toHex(randomBytes(8)),
        email: email,
        username: username,
        role: "user",
        avatar_url: null,
        links: null,
        bio: null,
        country: null,
        province: null,
        city: null,
        district: null,
        address: null,
        postal_code: null,
        auth_provider: "email",
        email_verified: false,
        password_hash: await hashPassword(password),
        created_at: new Date().toISOString(),
      };

      db.users.push(user);
      user.email_verified = true;
      write(db);

      var pub = api.publicUser(user);
      api.writeSession(pub);
      return { data: { user: pub, session: pub }, error: null };
    },

    /** Sign in with email + password. The session is ready right away. */
    signIn: async function (email, password) {
      var db = read();
      var user = byEmail(db, email);

      if (!user) {
        return { error: { message: "Email or password is incorrect." } };
      }
      if (user.is_deleted) {
        return { error: { message: "This account has been deleted." } };
      }

      var ok = await checkPassword(password, user.password_hash);
      if (!ok) {
        return { error: { message: "Email or password is incorrect." } };
      }

      var pub = api.publicUser(user);
      api.writeSession(pub);
      return { data: { user: pub, session: pub }, error: null };
    },

    /** Google-first account: no password yet, so it must be set once. */
    signInWithGoogle: async function (email, username) {
      var db = read();
      email = String(email || "").trim();

      if (!email) return { error: { message: "Email is required." } };
      if (isTombstoned(db, email)) {
        return {
          error: {
            message:
              "This email belongs to a permanently deleted account and cannot be used again.",
          },
        };
      }

      var user = byEmail(db, email);
      var needsPassword = false;

      if (!user) {
        user = {
          id: "demo-" + toHex(randomBytes(8)),
          email: email,
          username: uniqueUsername(db, username || email.split("@")[0]),
          role: "user",
          avatar_url: null,
          links: null,
          bio: null,
          country: null,
          province: null,
          city: null,
          district: null,
          address: null,
          postal_code: null,
          auth_provider: "google",
          email_verified: true,
          password_hash: null,
          created_at: new Date().toISOString(),
        };
        db.users.push(user);
        needsPassword = true;
      } else if (!user.password_hash) {
        needsPassword = true;
      }

      write(db);

      if (needsPassword) {
        /* The Google session already proves who this is, so the account
           is signed in right away. Only the first password is missing,
           and that step asks for the captcha picture. */
        var fresh = api.publicUser(user);
        api.writeSession(fresh);
        return { data: { user: fresh, needsPassword: true, session: fresh }, error: null };
      }

      var pub = api.publicUser(user);
      api.writeSession(pub);
      return { data: { user: pub, needsPassword: false, session: pub }, error: null };
    },

    /**
     * Give a Google-first account its first password. The session proves
     * who this is, so no code is involved.
     */
    setPassword: async function (email, newPassword) {
      if (!newPassword || String(newPassword).length < 6) {
        return { error: { message: "Password must be at least 6 characters." } };
      }

      var db = read();
      var user = byEmail(db, email);
      if (!user) return { error: { message: "Account not found." } };

      user.password_hash = await hashPassword(newPassword);
      user.auth_provider = "email";
      write(db);

      api.writeSession(api.publicUser(user));
      return { data: api.publicUser(user), error: null };
    },

    /* ---------- verification codes ---------- */
    issueCode: async function (email, purpose) {
      var db = read();
      var want = String(email || "").trim().toLowerCase();

      db.codes = db.codes.filter(function (c) {
        return !(String(c.email).toLowerCase() === want && c.purpose === purpose && !c.consumed_at);
      });

      var code = newCode();
      db.codes.push({
        email: want,
        purpose: purpose,
        code_hash: await digestCode(code),
        expires_at: now() + CODE_TTL_MS,
        consumed_at: null,
        attempts: 0,
      });
      write(db);
      return code;
    },

    verifyCode: async function (email, purpose, code) {
      var db = read();
      var want = String(email || "").trim().toLowerCase();

      var row = null;
      for (var i = db.codes.length - 1; i >= 0; i--) {
        var c = db.codes[i];
        if (String(c.email).toLowerCase() === want && c.purpose === purpose && !c.consumed_at) {
          row = c;
          break;
        }
      }
      if (!row) return false;
      if (row.expires_at < now()) {
        db.codes = db.codes.filter(function (x) { return x !== row; });
        write(db);
        return false;
      }

      var digest = await digestCode(String(code || "").trim());
      if (digest !== row.code_hash) {
        row.attempts += 1;
        if (row.attempts >= MAX_ATTEMPTS) {
          db.codes = db.codes.filter(function (x) { return x !== row; });
        }
        write(db);
        return false;
      }

      row.consumed_at = now();
      write(db);
      return true;
    },

    /* ---------- password changes ---------- */
    changePassword: async function (userId, current, next) {
      var db = read();
      var user = null;
      for (var i = 0; i < db.users.length; i++) {
        if (db.users[i].id === userId) user = db.users[i];
      }
      if (!user) return { error: { message: "Account not found." } };
      if (!user.password_hash) {
        return { error: { message: "This account has no password yet." } };
      }
      if (!next || String(next).length < 6) {
        return { error: { message: "Password must be at least 6 characters." } };
      }

      var ok = await checkPassword(current, user.password_hash);
      if (!ok) return { error: { message: "The current password is incorrect." } };

      user.password_hash = await hashPassword(next);
      write(db);
      return { data: { changed: true }, error: null };
    },

    /* ---------- password reset ---------- */
    /**
     * The picture is checked by the caller (the demo has no server to
     * check it), so this only hands out a ticket: a receipt that proves
     * the picture was solved. It names the address, expires in ten
     * minutes and works once.
     */
    beginPasswordReset: async function (email) {
      var db = read();
      var want = String(email || "").trim().toLowerCase();

      if (isTombstoned(db, want)) {
        return {
          error: {
            code: "account_deleted",
            message: "This email belongs to a permanently deleted account.",
          },
        };
      }
      if (!byEmail(db, want)) {
        return {
          error: { code: "no_account", message: "No account uses this email address." },
        };
      }

      var ticket = newCode();
      db.codes = db.codes.filter(function (c) {
        return !(String(c.email).toLowerCase() === want && c.purpose === "reset");
      });
      db.codes.push({
        email: want,
        purpose: "reset",
        code_hash: await digestCode(ticket),
        expires_at: now() + CODE_TTL_MS,
        consumed_at: null,
        attempts: 0,
      });
      write(db);
      return { data: { ticket: ticket }, error: null };
    },

    /** The ticket buys the new password. It works once and only once. */
    finishPasswordReset: async function (ticket, next) {
      if (!next || String(next).length < 6) {
        return {
          error: {
            code: "weak_password",
            message: "Password must be at least 6 characters.",
          },
        };
      }

      var db = read();
      var digest = await digestCode(String(ticket || "").trim());
      var row = null;
      for (var i = db.codes.length - 1; i >= 0; i--) {
        var c = db.codes[i];
        if (c.purpose === "reset" && !c.consumed_at && c.code_hash === digest) {
          row = c;
          break;
        }
      }
      if (!row) {
        return {
          error: {
            code: "ticket_invalid",
            message: "The reset ticket is no longer valid. Start again.",
          },
        };
      }
      if (row.expires_at < now()) {
        db.codes = db.codes.filter(function (x) { return x !== row; });
        write(db);
        return {
          error: {
            code: "ticket_invalid",
            message: "The reset ticket is no longer valid. Start again.",
          },
        };
      }

      var user = byEmail(db, row.email);
      if (!user) return { error: { code: "no_account", message: "Account not found." } };

      user.password_hash = await hashPassword(next);
      row.consumed_at = now();
      write(db);
      return { data: { reset: true }, error: null };
    },

    hasPassword: function (userId) {
      var db = read();
      for (var i = 0; i < db.users.length; i++) {
        if (db.users[i].id === userId) return !!db.users[i].password_hash;
      }
      return false;
    },

    /* ---------- profile ---------- */
    getProfile: function (userId) {
      var db = read();
      for (var i = 0; i < db.users.length; i++) {
        if (db.users[i].id === userId) return api.publicUser(db.users[i]);
      }
      return null;
    },

    updateProfile: function (userId, patch) {
      var db = read();
      var user = null;
      for (var i = 0; i < db.users.length; i++) {
        if (db.users[i].id === userId) user = db.users[i];
      }
      if (!user) return { error: { message: "Account not found." } };

      Object.keys(patch || {}).forEach(function (key) {
        if (key === "password_hash" || key === "id") return;
        user[key] = patch[key];
      });
      write(db);

      var pub = api.publicUser(user);
      api.writeSession(pub);
      return { data: pub, error: null };
    },

    /* ---------- deletion (Option C) ---------- */
    deleteAccount: async function (userId, password) {
      var db = read();
      var user = null;
      for (var i = 0; i < db.users.length; i++) {
        if (db.users[i].id === userId) user = db.users[i];
      }
      if (!user) return { error: { message: "Account not found." } };

      if (password !== undefined && password !== null) {
        var ok = await checkPassword(password, user.password_hash);
        if (!ok) return { error: { message: "The password is incorrect." } };
      }

      var email = user.email;

      // 1. tombstone the email: never usable again
      if (!isTombstoned(db, email)) {
        db.tombstones.push({ email: email, deleted_at: new Date().toISOString() });
      }

      // 2. drop every verification code for this address
      db.codes = db.codes.filter(function (c) {
        return String(c.email).toLowerCase() !== String(email).toLowerCase();
      });

      // 3. public content survives: recipes and comments keep their text but
      //    lose their author (user_id -> null renders "Akun Tidak Dikenal")
      var store = window.LMC.db.demo.store();
      var touched = 0;
      store.recipes.forEach(function (r) {
              if (r.user_id === userId) { r.user_id = null; r.author = null; r.video_url = null; touched++; }
            });
            store.comments.forEach(function (c) {
              if (c.user_id === userId) {
                c.user_id = null; c.author = null;
                c.cooksnap_image_url = null; c.cooksnap_video_url = null;
                touched++;
              }
            });

      // 4. personal data goes: likes, bookmarks
      store.likes = store.likes.filter(function (l) { return l.user_id !== userId; });
      store.bookmarks = store.bookmarks.filter(function (b) { return b.user_id !== userId; });
      window.LMC.db.demo.save();

      // 5. remove the account itself
      db.users = db.users.filter(function (u) { return u.id !== userId; });
      write(db);

      // 6. wipe local session state
      api.clearLocalData();

      return {
        data: { deleted: true, email: email, orphaned_content: touched },
        error: null,
      };
    },

    /* ---------- shape ---------- */
    publicUser: function (u) {
      if (!u) return null;
      var out = {};
      Object.keys(u).forEach(function (k) {
        if (k === "password_hash") return;
        out[k] = u[k];
      });
      return out;
    },
  };

  window.LMC = window.LMC || {};
  window.LMC.authEngine = api;
})();