/* ============================================================
   Let Me Cook — Supabase client, config merge, demo dataset
   ------------------------------------------------------------
   Loaded after config.js. Exposes window.LMC.db.*
   When credentials are blank the app runs in DEMO mode: every
   screen works from an in-memory + localStorage seeded store,
   so the project is demonstrable before Supabase is wired up.
   ============================================================ */
(function () {
  "use strict";

  var CONFIG = Object.assign(
    { SUPABASE_URL: "", SUPABASE_ANON_KEY: "", STORAGE_BUCKET: "recipe-images" },
    window.LMC_CONFIG || {}
  );

  var client = null;
  var hasCreds = !!(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);

  if (hasCreds && typeof window.supabase !== "undefined") {
    try {
      client = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
    } catch (e) {
      console.warn("[Let Me Cook] Supabase init failed, using demo mode:", e);
      client = null;
    }
  }

  var IS_DEMO = !client;

  /* ------------------------------------------------------------
     DEMO STORE — mirrors the real schema closely enough that the
     UI code path is identical in both modes.
     ------------------------------------------------------------ */
  var STORE_KEY = "lmc:demo-store-v1";

  var SEED = {
    recipes: [
      {
        id: 1,
        user_id: "demo-budi",
        title: "Nasi Goreng Spesial Ala Rumah",
        description: "Nasi goreng gurih dengan telur mata sapi, ayam suwir, dan kecap manis yang pas. Rahasianya: nasi dingin semalam.",
        description_en: "Savory fried rice with a sunny-side egg, shredded chicken, and just enough sweet soy. The trick: day-old rice.",
        image_url: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&q=80&w=900",
        author: "Budi Santoso",
        status: "published",
        cook_minutes: 20,
        servings: 2,
        like_count: 148,
        comment_count: 2,
        created_at: "2026-11-20T09:12:00Z",
      },
      {
        id: 2,
        user_id: "demo-siti",
        title: "Spaghetti Carbonara Creamy",
        description: "Pasta lembut dengan saus keju, telur, dan smoked beef. Tanpa krim, tetap creamy — kuncinya air pasta.",
        description_en: "Silky pasta with cheese, egg, and smoked beef. No cream, still creamy — pasta water is the secret.",
        image_url: "https://images.unsplash.com/photo-1612874742237-6526221588e3?auto=format&fit=crop&q=80&w=900",
        author: "Siti Rahma",
        status: "published",
        cook_minutes: 25,
        servings: 3,
        like_count: 233,
        comment_count: 1,
        created_at: "2026-11-19T14:30:00Z",
      },
      {
        id: 3,
        user_id: "demo-dewi",
        title: "Soto Ayam Kampung",
        description: "Kuah bening berempah dengan kunyit, serai, dan taburan bawang goreng. Paling nikmat disantap hangat.",
        description_en: "Clear spiced broth with turmeric, lemongrass, and crispy shallots on top. Best served hot.",
        image_url: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&q=80&w=900",
        author: "Dewi Lestari",
        status: "published",
        cook_minutes: 45,
        servings: 4,
        like_count: 97,
        comment_count: 0,
        created_at: "2026-11-18T07:05:00Z",
      },
      {
        id: 4,
        user_id: "demo-rizky",
        title: "Pisang Goreng Crispy",
        description: "Camilan sore simpel: pisang kepok, adonan tepung beras, garing di luar lembut di dalam.",
        description_en: "An easy afternoon snack: saba banana in rice-flour batter, crisp outside and soft inside.",
        image_url: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&q=80&w=900",
        author: "Rizky Pratama",
        status: "published",
        cook_minutes: 15,
        servings: 6,
        like_count: 71,
        comment_count: 0,
        created_at: "2026-11-17T16:45:00Z",
      },
      {
        id: 5,
        user_id: "demo-aisyah",
        title: "Rendang Daging Sapi",
        description: "Dimasak perlahan dengan santan dan rempah hingga kuah menyusut dan berwarna gelap. Sabar adalah bumbunya.",
        description_en: "Slow-cooked in coconut milk and spices until the sauce reduces and darkens. Patience is the seasoning.",
        image_url: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&q=80&w=900",
        author: "Nur Aisyah",
        status: "published",
        cook_minutes: 180,
        servings: 6,
        like_count: 312,
        comment_count: 1,
        created_at: "2026-11-16T11:20:00Z",
      },
      {
        id: 6,
        user_id: "demo-yuna",
        title: "Es Teh Lemon Mint",
        description: "Teh hitam dingin dengan lemon segar dan daun mint — penyelamat siang bolong.",
        description_en: "Iced black tea with fresh lemon and mint — a midday lifesaver.",
        image_url: "https://images.unsplash.com/photo-1499638673689-79a0b5115d87?auto=format&fit=crop&q=80&w=900",
        author: "Yuna Kartika",
        status: "published",
        cook_minutes: 5,
        servings: 2,
        like_count: 54,
        comment_count: 0,
        created_at: "2026-11-15T13:00:00Z",
      },
    ],
    comments: [
      {
        id: 901,
        recipe_id: 1,
        user_id: "demo-siti",
        author: "Siti Rahma",
        content: "Cooksnap-ku jadi juga! Aku tambahin sedikit terasi, mantap.",
        cooksnap_image_url: "https://images.unsplash.com/photo-1516684732162-798a0062be99?auto=format&fit=crop&q=80&w=600",
        created_at: "2026-11-21T10:02:00Z",
      },
      {
        id: 902,
        recipe_id: 1,
        user_id: "demo-rizky",
        author: "Rizky Pratama",
        content: "Nasi dinginnya beneran ngaruh. Nggak lengket sama sekali.",
        cooksnap_image_url: null,
        created_at: "2026-11-21T18:40:00Z",
      },
      {
        id: 903,
        recipe_id: 2,
        user_id: "demo-dewi",
        author: "Dewi Lestari",
        content: "Baru tahu kalau air pasta itu wajib. Hasilnya jauh lebih enak.",
        cooksnap_image_url: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&q=80&w=600",
        created_at: "2026-11-20T20:15:00Z",
      },
      {
        id: 904,
        recipe_id: 5,
        user_id: "demo-budi",
        author: "Budi Santoso",
        content: "Masak 3 jam, habis 10 menit. Kisah klasik rendang.",
        cooksnap_image_url: null,
        created_at: "2026-11-18T12:10:00Z",
      },
    ],
    likes: [],
    bookmarks: [],
    ingredients: [
      "Bawang merah", "Bawang putih", "Cabai merah", "Kemiri", "Jahe",
      "Lengkuas", "Serai", "Daun salam", "Daun jeruk", "Kunyit",
      "Ketumbar", "Garam", "Gula pasir", "Kecap manis", "Santan",
      "Telur", "Ayam", "Daging sapi", "Beras", "Tepung terigu",
      "Tepung beras", "Minyak goreng", "Tomat", "Kentang", "Wortel",
      "Bawang bombai", "Keju", "Susu",
    ],
  };

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.recipes) return parsed;
      }
    } catch (e) {}
    return JSON.parse(JSON.stringify(SEED));
  }

  var store = loadStore();

  /* localStorage tops out around 5 MB. Demo-mode photos are data URLs,
     so once the quota is hit we drop the oldest embedded images instead
     of silently losing the whole store. */
  function saveStore() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
      return true;
    } catch (e) {
      var stripped = JSON.parse(JSON.stringify(store));
      var dropped = 0;
      // newest first: strip embedded images from the oldest entries
      stripped.comments.forEach(function (c) {
        if (c.cooksnap_image_url && c.cooksnap_image_url.indexOf("data:") === 0) {
          c.cooksnap_image_url = null;
          dropped++;
        }
      });
      stripped.recipes.forEach(function (r, i) {
        if (i > 1 && r.image_url && r.image_url.indexOf("data:") === 0) {
          r.image_url = "https://images.unsplash.com/photo-1556909212-d5b604d0c90d?auto=format&fit=crop&q=80&w=900";
          dropped++;
        }
      });
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(stripped));
        store = stripped;
        if (dropped) {
          console.warn("[Let Me Cook] Demo storage was full; cleared " + dropped + " embedded photo(s).");
        }
        return true;
      } catch (e2) {
        store = stripped;
        console.warn("[Let Me Cook] Demo storage is full; running from memory only.", e2);
        return false;
      }
    }
  }

  function resetStore() {
    store = JSON.parse(JSON.stringify(SEED));
    saveStore();
  }

  /* ------------------------------------------------------------
     DEMO SESSION — a fake auth user persisted in localStorage
     ------------------------------------------------------------ */
  var SESSION_KEY = "lmc:demo-session";

  function readSession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function writeSession(user) {
    try {
      if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }

  window.LMC = window.LMC || {};
  window.LMC.db = {
    config: CONFIG,
    client: client,
    isDemo: IS_DEMO,
    /* demo internals — used by api-*.js in demo mode */
    demo: {
      store: function () { return store; },
      save: saveStore,
      reset: resetStore,
      readSession: readSession,
      writeSession: writeSession,
    },
  };
})();
