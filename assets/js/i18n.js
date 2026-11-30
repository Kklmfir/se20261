/* ============================================================
   Let Me Cook — i18n dictionary (id / en)
   Auto-detects device language, user can override (persisted).
   ============================================================ */
(function () {
  "use strict";

  var DICT = {
    id: {
      "meta.title": "Let Me Cook — Temukan & Bagikan Resep Favoritmu",
      "brand.name": "Let Me Cook",
      "brand.tagline": "Masak apa hari ini?",
      "nav.home": "Beranda",
      "nav.write": "Tulis Resep",
      "nav.profile": "Profil",
      "nav.bookmarks": "Simpanan",

      "hero.eyebrow": "Komunitas resep",
      "hero.title.a": "Masak apa",
      "hero.title.b": "hari ini?",
      "hero.subtitle": "Temukan resep rumahan, simpan favoritmu, lalu bagikan hasil masakanmu ke komunitas.",
      "search.placeholder": "Cari resep, bahan, atau nama masakan…",
      "search.empty.title": "Resep tidak ditemukan",
      "search.empty.body": "Coba kata kunci lain, atau tulis resepmu sendiri.",

      "feed.title": "Resep Terbaru",
      "feed.subtitle": "{n} resep tersedia",
      "feed.filter.all": "Semua",
      "feed.filter.popular": "Populer",
      "feed.filter.quick": "Cepat",

      "card.by": "oleh {name}",
      "card.likes": "{n} suka",
      "card.bookmark": "Simpan resep",
      "card.draft": "Draf",

      "write.title": "Tulis Resep Baru",
      "write.hint": "Bagikan resepmu — kamu bisa menyimpannya sebagai draf dulu.",
      "write.field.title": "Judul resep",
      "write.field.title.ph": "cth. Ayam Goreng Mentega",
      "write.field.desc": "Deskripsi & langkah memasak",
      "write.field.desc.ph": "Tuliskan bahan dan langkah memasakmu…",
      "write.field.image": "URL foto masakan",
      "write.field.image.ph": "https://…",
      "write.field.portions": "Porsi",
      "write.field.time": "Waktu memasak (menit)",
      "write.action.publish": "Publikasikan",
      "write.action.draft": "Simpan sebagai draf",
      "write.action.cancel": "Batal",
      "write.toast.published": "Resep berhasil dipublikasikan!",
      "write.toast.draft": "Resep disimpan sebagai draf.",

      "profile.title": "Profil Saya",
      "profile.email": "mahasiswa@presuniv.ac.id",
      "profile.recipes": "Resep",
      "profile.bookmarks": "Simpanan",
      "profile.likes": "Suka",
      "profile.action.login": "Masuk / Daftar",
      "profile.action.logout": "Keluar",
      "profile.action.edit": "Ubah Profil",
      "profile.guest": "Tamu",
      "profile.guest.note": "Masuk untuk menulis resep, menyimpan, dan memberi komentar.",

      "auth.signin": "Masuk",
      "auth.signup": "Daftar",
      "auth.title.in": "Masuk ke akunmu",
      "auth.title.up": "Buat akun baru",
      "auth.sub.in": "Lanjutkan menyimpan dan membagikan resep.",
      "auth.sub.up": "Gratis, dan kamu bisa langsung mulai memasak.",
      "auth.email": "Email",
      "auth.email.ph": "nama@email.com",
      "auth.password": "Kata sandi",
      "auth.password.ph": "Minimal 6 karakter",
      "auth.username": "Nama pengguna",
      "auth.username.ph": "cth. almer",
      "auth.submit.in": "Masuk",
      "auth.submit.up": "Buat akun",
      "auth.busy": "Memproses…",
      "auth.confirm": "Cek emailmu untuk konfirmasi, lalu masuk.",
      "auth.demo.note": "Mode demo: sesi disimpan di browser ini saja.",
      "auth.signed.in.as": "Masuk sebagai {name}",

      "detail.back": "Kembali",
      "detail.minutes": "{n} menit",
      "detail.servings": "{n} porsi",
      "detail.by": "oleh {name}",
      "detail.like": "Suka",
      "detail.liked": "Disukai",
      "detail.save": "Simpan",
      "detail.saved": "Tersimpan",
      "detail.delete": "Hapus resep",
      "detail.delete.confirm": "Hapus resep ini? Tindakan ini tidak bisa dibatalkan.",
      "detail.signin.toInteract": "Masuk untuk menyukai, menyimpan, dan berkomentar.",

      "comments.title": "Komentar & Cooksnap",
      "comments.count": "{n} komentar",
      "comments.empty": "Belum ada komentar. Jadi yang pertama mencoba resep ini!",
      "comments.placeholder": "Bagaimana hasil masakanmu? Tulis di sini…",
      "comments.attach": "Lampirkan cooksnap",
      "comments.attach.hint": "JPG/PNG, otomatis dikompres",
      "comments.send": "Kirim",
      "comments.sending": "Mengirim…",
      "comments.remove": "Hapus",
      "comments.cooksnapTag": "Cooksnap",
      "comments.signinPrompt": "Masuk untuk menulis komentar dan mengunggah cooksnap.",
      "comments.toast.posted": "Komentar terkirim!",
      "comments.upload.failed": "Gagal mengunggah foto.",

      "toast.copied": "Tautan disalin",
      "toast.loginNeeded": "Masuk dulu untuk melakukan ini.",
      "toast.deleted": "Resep dihapus.",
      "toast.error": "Terjadi kesalahan. Coba lagi.",
      "toast.demoReset": "Data demo dikembalikan ke awal.",


      "settings.title": "Pengaturan",
      "settings.theme": "Tema",
      "settings.theme.light": "Terang",
      "settings.theme.dark": "Gelap",
      "settings.theme.system": "Otomatis",
      "settings.lang": "Bahasa",
      "settings.lang.id": "Indonesia",
      "settings.lang.en": "English",
      "settings.open": "Buka pengaturan",

      "footer.tag": "Proyek Software Engineering · President University",
      "footer.rights": "Dibuat oleh Group 5 SE IT3-2025",
    },

    en: {
      "meta.title": "Let Me Cook — Find & Share Your Favorite Recipes",
      "brand.name": "Let Me Cook",
      "brand.tagline": "What are we cooking today?",
      "nav.home": "Home",
      "nav.write": "Write Recipe",
      "nav.profile": "Profile",
      "nav.bookmarks": "Saved",

      "hero.eyebrow": "Recipe community",
      "hero.title.a": "What are we cooking",
      "hero.title.b": "today?",
      "hero.subtitle": "Discover home-style recipes, save your favorites, and share how yours turned out with the community.",
      "search.placeholder": "Search recipes, ingredients, or dishes…",
      "search.empty.title": "No recipes found",
      "search.empty.body": "Try another keyword, or write your own recipe.",

      "feed.title": "Latest Recipes",
      "feed.subtitle": "{n} recipes available",
      "feed.filter.all": "All",
      "feed.filter.popular": "Popular",
      "feed.filter.quick": "Quick",

      "card.by": "by {name}",
      "card.likes": "{n} likes",
      "card.bookmark": "Save recipe",
      "card.draft": "Draft",

      "write.title": "Write a New Recipe",
      "write.hint": "Share your recipe — you can save it as a draft first.",
      "write.field.title": "Recipe title",
      "write.field.title.ph": "e.g. Butter Fried Chicken",
      "write.field.desc": "Description & cooking steps",
      "write.field.desc.ph": "Write down your ingredients and steps…",
      "write.field.image": "Dish photo URL",
      "write.field.image.ph": "https://…",
      "write.field.portions": "Servings",
      "write.field.time": "Cooking time (minutes)",
      "write.action.publish": "Publish",
      "write.action.draft": "Save as draft",
      "write.action.cancel": "Cancel",
      "write.toast.published": "Recipe published!",
      "write.toast.draft": "Recipe saved as a draft.",

      "profile.title": "My Profile",
      "profile.email": "student@presuniv.ac.id",
      "profile.recipes": "Recipes",
      "profile.bookmarks": "Saved",
      "profile.likes": "Likes",
      "profile.action.login": "Sign In / Sign Up",
      "profile.action.logout": "Sign Out",
      "profile.action.edit": "Edit Profile",
      "profile.guest": "Guest",
      "profile.guest.note": "Sign in to write recipes, save them, and leave comments.",

      "auth.signin": "Sign In",
      "auth.signup": "Sign Up",
      "auth.title.in": "Welcome back",
      "auth.title.up": "Create your account",
      "auth.sub.in": "Pick up where you left off saving and sharing recipes.",
      "auth.sub.up": "Free, and you can start cooking right away.",
      "auth.email": "Email",
      "auth.email.ph": "you@email.com",
      "auth.password": "Password",
      "auth.password.ph": "At least 6 characters",
      "auth.username": "Username",
      "auth.username.ph": "e.g. almer",
      "auth.submit.in": "Sign In",
      "auth.submit.up": "Create Account",
      "auth.busy": "Working…",
      "auth.confirm": "Check your email to confirm, then sign in.",
      "auth.demo.note": "Demo mode: this session lives in your browser only.",
      "auth.signed.in.as": "Signed in as {name}",

      "detail.back": "Back",
      "detail.minutes": "{n} min",
      "detail.servings": "{n} servings",
      "detail.by": "by {name}",
      "detail.like": "Like",
      "detail.liked": "Liked",
      "detail.save": "Save",
      "detail.saved": "Saved",
      "detail.delete": "Delete recipe",
      "detail.delete.confirm": "Delete this recipe? This cannot be undone.",
      "detail.signin.toInteract": "Sign in to like, save, and comment.",

      "comments.title": "Comments & Cooksnaps",
      "comments.count": "{n} comments",
      "comments.empty": "No comments yet. Be the first to cook this one!",
      "comments.placeholder": "How did yours turn out? Tell us…",
      "comments.attach": "Attach cooksnap",
      "comments.attach.hint": "JPG/PNG, compressed automatically",
      "comments.send": "Post",
      "comments.sending": "Posting…",
      "comments.remove": "Delete",
      "comments.cooksnapTag": "Cooksnap",
      "comments.signinPrompt": "Sign in to write comments and upload cooksnaps.",
      "comments.toast.posted": "Comment posted!",
      "comments.upload.failed": "Could not upload the photo.",

      "toast.copied": "Link copied",
      "toast.loginNeeded": "Please sign in first.",
      "toast.deleted": "Recipe deleted.",
      "toast.error": "Something went wrong. Try again.",
      "toast.demoReset": "Demo data reset.",

      "settings.title": "Settings",
      "settings.theme": "Theme",
      "settings.theme.light": "Light",
      "settings.theme.dark": "Dark",
      "settings.theme.system": "Auto",
      "settings.lang": "Language",
      "settings.lang.id": "Indonesia",
      "settings.lang.en": "English",
      "settings.open": "Open settings",

      "footer.tag": "Software Engineering Project · President University",
      "footer.rights": "Built by Group 5 SE IT3-2025",
    },
  };

  function detectLanguage() {
    var saved = null;
    try { saved = localStorage.getItem("lmc:lang"); } catch (e) {}
    if (saved === "id" || saved === "en") return saved;

    var nav = (navigator.language || navigator.userLanguage || "en").toLowerCase();
    var tz = "";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}

    if (nav.indexOf("id") === 0 || nav.indexOf("in") === 0) return "id";
    if (/^asia\/(jakarta|pontianak|makassar|jayapura)$/i.test(tz)) return "id";
    return "en";
  }

  function translate(lang, key, vars) {
    var table = DICT[lang] || DICT.en;
    var str = table[key] != null ? table[key] : (DICT.en[key] != null ? DICT.en[key] : key);
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        str = str.replace(new RegExp("\\{" + k + "\\}", "g"), vars[k]);
      });
    }
    return str;
  }

  window.LMC = window.LMC || {};
  window.LMC.i18n = {
    dictionaries: DICT,
    detectLanguage: detectLanguage,
    translate: translate,
  };
})();
