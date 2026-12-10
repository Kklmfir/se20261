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

  /* The mode can be forced from the URL:
       ?mode=demo  runs the application on the local sample store even
                   when Supabase credentials are present
       ?mode=live  requires Supabase credentials
     Useful for demonstrating the sample data on a live deployment and
     for the end-to-end test suite. */
  var MODE_OVERRIDE = "";
  try {
    var requested = new URLSearchParams(window.location.search).get("mode");
    if (requested === "demo" || requested === "live") MODE_OVERRIDE = requested;
  } catch (e) { /* no URLSearchParams, ignore */ }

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

  if (MODE_OVERRIDE === "demo" && !IS_DEMO) {
    client = null;
    IS_DEMO = true;
  } else if (MODE_OVERRIDE === "live" && IS_DEMO) {
    console.warn("[Let Me Cook] ?mode=live requested but no Supabase credentials are configured.");
  }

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
        category: "Nasi & Mie",
        status: "published",
        cook_minutes: 20,
        servings: 2,
        like_count: 148,
        comment_count: 2,
        created_at: "2026-11-28T09:12:00Z",
        ingredients: [
          ["Nasi putih dingin", "2 piring"],
          ["Telur ayam", "2 butir"],
          ["Ayam suwir", "100 g"],
          ["Kecap manis", "2 sdm"],
          ["Bawang putih", "3 siung"],
          ["Bawang merah", "4 butir"],
          ["Cabai merah", "2 buah"],
          ["Garam", "1/2 sdt"],
        ],
        steps: [
          "Haluskan bawang merah, bawang putih, dan cabai.",
          "Tumis bumbu halus sampai harum dan matang.",
          "Masukkan ayam suwir, aduk rata.",
          "Masukkan nasi, lalu kecap manis dan garam. Aduk cepat dengan api besar.",
          "Sajikan dengan telur mata sapi dan kerupuk.",
        ],
      },
      {
        id: 2,
        user_id: "demo-siti",
        title: "Spaghetti Carbonara Creamy",
        description: "Pasta lembut dengan saus keju, telur, dan smoked beef. Tanpa krim, tetap creamy — kuncinya air pasta.",
        description_en: "Silky pasta with cheese, egg, and smoked beef. No cream, still creamy. Pasta water is the secret.",
        image_url: "https://images.unsplash.com/photo-1612874742237-6526221588e3?auto=format&fit=crop&q=80&w=900",
        author: "Siti Rahma",
        category: "Pasta",
        status: "published",
        cook_minutes: 25,
        servings: 3,
        like_count: 233,
        comment_count: 1,
        created_at: "2026-11-27T14:30:00Z",
        ingredients: [
          ["Spaghetti", "250 g"],
          ["Smoked beef", "100 g"],
          ["Keju parmesan", "60 g"],
          ["Telur kuning", "3 butir"],
          ["Bawang putih", "2 siung"],
          ["Lada hitam", "1 sdt"],
          ["Garam", "secukupnya"],
        ],
        steps: [
          "Rebus spaghetti sampai al dente, sisakan satu cangkir air rebusan.",
          "Tumis bawang putih dan smoked beef dengan sedikit minyak.",
          "Kocok kuning telur dengan keju parut dan lada hitam.",
          "Angkat pasta dari api, lalu campur dengan telur dan air pasta sedikit demi sedikit.",
          "Aduk cepat sampai saus mengental, taburi keju di atasnya.",
        ],
      },
      {
        id: 3,
        user_id: "demo-dewi",
        title: "Sup Tomat Panggang",
        description: "Sup tomat yang dipanggang dulu supaya manisnya keluar, diblender halus, lalu disiram krim.",
        description_en: "Roasted tomato soup, blended smooth and finished with a swirl of cream.",
        image_url: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&q=80&w=900",
        author: "Dewi Lestari",
        category: "Sup",
        status: "published",
        cook_minutes: 45,
        servings: 4,
        like_count: 97,
        comment_count: 0,
        created_at: "2026-11-26T07:05:00Z",
        ingredients: [
          ["Tomat matang", "700 g"],
          ["Bawang bombai", "1 buah"],
          ["Bawang putih", "4 siung"],
          ["Kaldu sayur", "500 ml"],
          ["Krim segar", "100 ml"],
          ["Minyak zaitun", "2 sdm"],
        ],
        steps: [
          "Belah tomat dan bawang, lalu panggang dengan minyak zaitun selama 25 menit.",
          "Didihkan kaldu, masukkan sayur panggang.",
          "Blender halus, lalu saring bila ingin tekstur lembut.",
          "Bumbui, sajikan dengan krim dan daun segar.",
        ],
      },
      {
        id: 4,
        user_id: "demo-rizky",
        title: "Pancake Pisang Madu",
        description: "Camilan sore simpel: pisang kepok diadon dalam adonan tepung, disajikan bertumpuk dengan madu.",
        description_en: "An easy afternoon snack: saba banana folded into batter, served stacked with honey.",
        image_url: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&q=80&w=900",
        author: "Rizky Pratama",
        category: "Camilan",
        status: "published",
        cook_minutes: 15,
        servings: 6,
        like_count: 71,
        comment_count: 0,
        created_at: "2026-11-25T16:45:00Z",
        ingredients: [
          ["Pisang kepok", "4 buah"],
          ["Tepung terigu", "150 g"],
          ["Telur", "1 butir"],
          ["Susu", "150 ml"],
          ["Madu", "3 sdm"],
          ["Baking powder", "1/2 sdt"],
        ],
        steps: [
          "Lumatkan pisang, campur dengan telur dan susu.",
          "Masukkan tepung dan baking powder, aduk sampai rata.",
          "Dadar di atas wajan anti lengket sampai kedua sisi keemasan.",
          "Susun bertumpuk dan siram madu.",
        ],
      },
      {
        id: 5,
        user_id: "demo-aisyah",
        title: "Rendang Daging Sapi",
        description: "Dimasak perlahan dengan santan dan rempah hingga kuah menyusut dan berwarna gelap. Sabar adalah bumbunya.",
        description_en: "Slow-cooked in coconut milk and spices until the sauce reduces and darkens. Patience is the seasoning.",
        image_url: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&q=80&w=900",
        author: "Nur Aisyah",
        category: "Daging",
        status: "published",
        cook_minutes: 180,
        servings: 6,
        like_count: 312,
        comment_count: 1,
        created_at: "2026-11-24T11:20:00Z",
        ingredients: [
          ["Daging sapi", "1 kg"],
          ["Santan kental", "800 ml"],
          ["Cabai merah", "15 buah"],
          ["Bawang merah", "12 butir"],
          ["Bawang putih", "6 siung"],
          ["Lengkuas", "3 cm"],
          ["Serai", "3 batang"],
          ["Daun jeruk", "6 lembar"],
        ],
        steps: [
          "Haluskan cabai, bawang, lengkuas, dan rempah lain.",
          "Masak santan dengan bumbu halus sampai mengeluarkan minyak.",
          "Masukkan daging, masak dengan api kecil.",
          "Aduk sesekali selama 2–3 jam sampai kuah menyusut dan berwarna gelap.",
        ],
      },
      {
        id: 6,
        user_id: "demo-yuna",
        title: "Es Teh Lemon Mint",
        description: "Teh hitam dingin dengan lemon segar dan daun mint, penyelamat siang bolong.",
        description_en: "Iced black tea with fresh lemon and mint, a midday lifesaver.",
        image_url: "https://images.unsplash.com/photo-1499638673689-79a0b5115d87?auto=format&fit=crop&q=80&w=900",
        author: "Yuna Kartika",
        category: "Minuman",
        status: "published",
        cook_minutes: 5,
        servings: 2,
        like_count: 54,
        comment_count: 0,
        created_at: "2026-11-23T13:00:00Z",
        ingredients: [
          ["Teh hitam", "2 kantong"],
          ["Lemon", "1 buah"],
          ["Daun mint", "6 lembar"],
          ["Madu", "2 sdm"],
          ["Es batu", "secukupnya"],
        ],
        steps: [
          "Seduh teh dengan air panas, diamkan sampai dingin.",
          "Peras lemon, masukkan madu.",
          "Tuang ke gelas berisi es, tambahkan daun mint.",
        ],
      },
      {
        id: 7,
        user_id: "demo-almer",
        title: "Tumis Kangkung Terasi",
        description: "Kangkung renyah dengan bumbu terasi dan cabai. Lima menit jadi.",
        description_en: "Crisp water spinach with shrimp paste and chilli. Five minutes, done.",
        image_url: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=900",
        author: "Almer",
        category: "Sayur",
        status: "published",
        cook_minutes: 10,
        servings: 3,
        like_count: 38,
        comment_count: 0,
        created_at: "2026-11-22T10:15:00Z",
        ingredients: [
          ["Kangkung", "2 ikat"],
          ["Terasi", "1 sdt"],
          ["Cabai rawit", "8 buah"],
          ["Bawang merah", "4 butir"],
          ["Bawang putih", "2 siung"],
        ],
        steps: [
          "Tumis bawang dan cabai sampai harum.",
          "Masukkan terasi, aduk sebentar.",
          "Masukkan kangkung, masak dengan api besar sebentar saja.",
        ],
      },
      {
        id: 8,
        user_id: "demo-siti",
        title: "Ayam Bakar Madu",
        description: "Ayam yang diungkep bumbu lalu dibakar dengan olesan madu sampai mengkilap.",
        description_en: "Chicken braised in spices, then grilled with a honey glaze until glossy.",
        image_url: "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?auto=format&fit=crop&q=80&w=900",
        author: "Siti Rahma",
        category: "Ayam",
        status: "published",
        cook_minutes: 50,
        servings: 4,
        like_count: 126,
        comment_count: 0,
        created_at: "2026-11-21T18:40:00Z",
        ingredients: [
          ["Ayam", "1 ekor"],
          ["Madu", "3 sdm"],
          ["Kecap manis", "4 sdm"],
          ["Bawang putih", "5 siung"],
          ["Ketumbar", "1 sdt"],
          ["Serai", "2 batang"],
        ],
        steps: [
          "Ungkep ayam dengan bumbu halus dan sedikit air sampai air menyusut.",
          "Campur madu dan kecap untuk olesan.",
          "Bakar ayam sambil diolesi, balik sesekali sampai kecoklatan.",
        ],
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
                cooksnap_video_url: null,
                created_at: "2026-11-29T10:02:00Z",
      },
      {
        id: 902,
        recipe_id: 1,
        user_id: "demo-rizky",
        author: "Rizky Pratama",
        content: "Nasi dinginnya beneran ngaruh. Nggak lengket sama sekali.",
        cooksnap_image_url: null,
        created_at: "2026-11-29T18:40:00Z",
      },
      {
        id: 903,
        recipe_id: 2,
        user_id: "demo-dewi",
        author: "Dewi Lestari",
        content: "Baru tahu kalau air pasta itu wajib. Hasilnya jauh lebih enak.",
        cooksnap_image_url: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&q=80&w=600",
        created_at: "2026-11-28T20:15:00Z",
      },
      {
        id: 904,
        recipe_id: 5,
        user_id: "demo-budi",
        author: "Budi Santoso",
        content: "Masak 3 jam, habis 10 menit. Kisah klasik rendang.",
        cooksnap_image_url: null,
        created_at: "2026-11-27T12:10:00Z",
      },
    ],
    likes: [
      { recipe_id: 1, user_id: "demo-almer" },
      { recipe_id: 2, user_id: "demo-almer" },
      { recipe_id: 5, user_id: "demo-almer" },
    ],
    bookmarks: [
      { recipe_id: 2, user_id: "demo-almer" },
      { recipe_id: 5, user_id: "demo-almer" },
    ],
    ingredients: [
      "Bawang merah", "Bawang putih", "Cabai merah", "Kemiri", "Jahe",
      "Lengkuas", "Serai", "Daun salam", "Daun jeruk", "Kunyit",
      "Ketumbar", "Garam", "Gula pasir", "Kecap manis", "Santan",
      "Telur", "Ayam", "Daging sapi", "Beras", "Tepung terigu",
      "Tepung beras", "Minyak goreng", "Tomat", "Kentang", "Wortel",
      "Bawang bombai", "Keju", "Susu",
    ],
    /* Sample notifications for the demo account, so the notification
       list and the unread badge are not empty on first run. */
    notifications: [
      {
        id: 1,
        user_id: "demo-almer",
        actor_id: "demo-budi",
        actor_name: "Budi Santoso",
        type: "comment",
        recipe_id: 2,
        comment_id: null,
        message: "Budi Santoso commented on your recipe.",
        recipe_title: "Spaghetti Carbonara Creamy",
        is_read: false,
        created_at: "2026-12-04T09:20:00Z",
      },
      {
        id: 2,
        user_id: "demo-almer",
        actor_id: "demo-siti",
        actor_name: "Siti Nurhaliza",
        type: "like",
        recipe_id: 2,
        comment_id: null,
        message: "Siti Nurhaliza liked your recipe.",
        recipe_title: "Spaghetti Carbonara Creamy",
        is_read: false,
        created_at: "2026-12-03T14:05:00Z",
      },
      {
        id: 3,
        user_id: "demo-almer",
        actor_id: "demo-dewi",
        actor_name: "Dewi Lestari",
        type: "comment",
        recipe_id: 5,
        comment_id: null,
        message: "Dewi Lestari commented on your recipe.",
        recipe_title: "Ayam Bakar Madu",
        is_read: true,
        created_at: "2026-11-30T18:40:00Z",
      },
    ],
  };

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.recipes) {
          // A store written by an earlier version has no notifications
          // array; add it so the notification API always finds a list.
          if (!parsed.notifications) parsed.notifications = [];
          return parsed;
        }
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
              if (c.cooksnap_video_url && c.cooksnap_video_url.indexOf("data:") === 0) {
                c.cooksnap_video_url = null;
                dropped++;
              }
            });
            stripped.recipes.forEach(function (r, i) {
              if (i > 1 && r.image_url && r.image_url.indexOf("data:") === 0) {
                r.image_url = "https://images.unsplash.com/photo-1556909212-d5b604d0c90d?auto=format&fit=crop&q=80&w=900";
                dropped++;
              }
              if (r.video_url && r.video_url.indexOf("data:") === 0) {
                r.video_url = null;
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
