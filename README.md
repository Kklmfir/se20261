<div align="center">

# 🍳 Let Me Cook

**Platform berbagi resep masakan dengan komunitas cooksnap**

Temukan resep rumahan, simpan favoritmu, lalu bagikan hasil masakanmu — lengkap dengan foto.

[![Repo](https://img.shields.io/badge/github-Kklmfir%2FSE20261-181717?logo=github)](https://github.com/Kklmfir/SE20261)
![Lisensi](https://img.shields.io/badge/lisensi-MIT-d00000)
![Tanpa Build Step](https://img.shields.io/badge/build_step-none-e85d04)

</div>

---

## 📖 Tentang Web Ini

**Let Me Cook** adalah aplikasi web untuk berbagi dan menemukan resep masakan. Berbeda dari
situs resep biasa, setiap resep bisa ditanggapi dengan **cooksnap** — foto hasil masakanmu
sendiri sebagai bukti "aku sudah coba dan begini jadinya". Inilah inti komunitasnya:
resep bukan dokumen mati, tapi sesuatu yang dikerjakan bersama.

Aplikasi ini dibuat untuk proyek akhir mata kuliah **Software Engineering (SE20261)**,
Program Studi Informatika, President University.

### Kenapa dibuat tanpa build step?

Sengaja. Tidak ada `npm install`, tidak ada `node_modules`, tidak ada bundler. Seluruh
aplikasi berjalan langsung dari file statis: **React 18 + htm** dimuat via CDN, backend
memakai **Supabase**. Konsekuensinya:

- **Bisa dibuka dengan dobel-klik `index.html`** — tidak perlu menyiapkan toolchain.
- **Deploy cukup unggah folder** ke Vercel/Netlify/GitHub Pages.
- **Source mudah dibaca** oleh dosen, revisor, atau recruiter — tidak ada kode hasil transpile.
- **Sumber tetap terpisah rapi** per tanggung jawab (lihat [Struktur Proyek](#-struktur-proyek)).

Untuk demo dan proyek akademik ini pilihan yang tepat; untuk aplikasi produksi berskala besar
dengan SSR dan tim, framework seperti Next.js lebih sesuai.

---

## ✨ Fitur

| Fitur | Keterangan | Status |
|-------|-----------|:------:|
| **Jelajah resep** | Feed resep terbaru dengan foto, penulis, jumlah suka & komentar | ✅ |
| **Pencarian** | Cari berdasarkan judul, deskripsi, atau nama penulis | ✅ |
| **Filter** | Semua · Populer (urut suka) · Cepat (≤30 menit) | ✅ |
| **Detail resep** | Foto besar, waktu masak, porsi, deskripsi lengkap | ✅ |
| **Like** | Optimistic UI — langsung berubah sebelum server merespons | ✅ |
| **Simpan / bookmark** | Simpan resep untuk dikerjakan nanti | ✅ |
| **Tulis resep** | Judul, deskripsi, waktu, porsi, foto (upload atau URL) | ✅ |
| **Simpan sebagai draf** | Simpan tanpa mempublikasikan ke feed | ✅ |
| **Komentar** | Diskusi di bawah setiap resep | ✅ |
| **Cooksnap** | Lampirkan foto hasil masakan pada komentar + lightbox | ✅ |
| **Autentikasi** | Email + password (Supabase Auth), profil otomatis | ✅ |
| **Tema** | Terang · Gelap · **Otomatis** mengikuti perangkat | ✅ |
| **Dua bahasa** | Indonesia / English, deteksi otomatis, bisa diubah manual | ✅ |
| **Responsif** | Mobile-first, 1 kolom di ponsel | ✅ |
| **Panel admin** | Kelola bahan & moderasi konten | 🚧 |

### Detail yang mungkin terlewat

- **Tanpa flash tema** — skrip kecil di `<head>` menetapkan tema & bahasa sebelum paint pertama,
  jadi tidak ada kedipan putih saat membuka mode gelap.
- **Deteksi bahasa** memakai `navigator.language` **dan** zona waktu (`Asia/Jakarta`,
  `Asia/Makassar`, dst.), sehingga perangkat berbahasa Inggris di Indonesia tetap mendapat
  versi Indonesia.
- **Gambar otomatis dikompres** di browser (sisi terpanjang ≤1280 px, JPEG q=0.82) sebelum
  diunggah — foto 4 MB dari ponsel jadi ~150 KB.
- **Demo mode** — tanpa kredensial Supabase, aplikasi memakai penyimpanan lokal berisi 6 resep
  contoh, jadi seluruh UI bisa dipresentasikan sebelum backend disiapkan.

---

## 🧱 Tech Stack

| Lapisan | Pilihan | Alasan |
|---------|---------|--------|
| **UI** | [React 18](https://react.dev) via CDN | Komponen reaktif tanpa bundler |
| **Templating** | [htm 3](https://github.com/developit/htm) | Template mirip JSX tanpa transpile |
| **Styling** | CSS murni + design token | Kontrol penuh, tema via CSS variable |
| **Font** | [Poppins](https://fonts.google.com/specimen/Poppins) (heading) + [EB Garamond](https://fonts.google.com/specimen/EB+Garamond) (body) | Keduanya SIL Open Font License |
| **Database** | [Supabase](https://supabase.com) — PostgreSQL | SQL relasional, cocok dengan ERD |
| **Auth** | Supabase Auth | Email + password, RLS terintegrasi |
| **Storage** | Supabase Storage | Bucket publik `recipe-images` |
| **Hosting** | [Vercel](https://vercel.com) | Deploy statis dari GitHub |

### Palet warna

Diambil dari [Coolors `03071e → ffba08`](https://coolors.co/03071e-370617-6a040f-9d0208-d00000-dc2f02-e85d04-f48c06-faa307-ffba08):

| Token | Light | Dark |
|-------|-------|------|
| Brand | `#d00000` | `#ff5a2b` |
| Accent | `#faa307` | `#ffba08` |
| Background | `#fffaf5` | `#03071e` |
| Surface | `#ffffff` | `#0d1026` |
| Border | `#eddfd0` | `#2a1c33` |

Warna brand sengaja berbeda per mode: `#d00000` gagal kontras di atas latar gelap,
`#ff5a2b` gagal kontras di atas latar terang.

---

## 📁 Struktur Proyek

```
SE20261/
├── index.html                    # Shell: meta, font, script tags
├── schema.sql                    # Skema Supabase (idempotent, 356 baris)
├── package.json                  # Metadata + script `npm run dev`
├── README.md
├── .gitignore
├── assets/
│   ├── css/
│   │   └── style.css             # Design token + semua komponen
│   └── js/
│       ├── theme-bootstrap.js    # Anti-flash tema & bahasa (blokir, sebelum paint)
│       ├── config.js             # ⚠️ Kredensial Supabase — satu-satunya file yang kamu isi
│       ├── i18n.js               # Kamus id/en (106 key)
│       ├── theme-manager.js      # Hook useThemeLang() + persistensi
│       ├── supabase-client.js    # Client + demo store (fallback)
│       ├── api-auth.js           # signUp / signIn / signOut / getUser
│       ├── api-recipes.js        # list / create / like / bookmark / delete
│       ├── api-comments.js       # komentar + cooksnap
│       ├── api-storage.js        # Kompres & unggah foto
│       ├── components.js         # Header, Card, Form, Profile, AuthModal
│       ├── components-detail.js  # Detail resep, composer, lightbox
│       └── app.js                # Shell, routing, state
└── Software_Engineer_IT3_20261.drawio   # Diagram perancangan
```

**Urutan muat penting** — modul berikutnya bergantung pada yang sebelumnya:

```
config → i18n → theme-manager → supabase-client → api-* → components → app
```

---

## 🚀 Cara Install

### Opsi A — Coba langsung (paling cepat)

```bash
git clone https://github.com/Kklmfir/SE20261.git
cd SE20261
```

Buka `index.html` di browser. Selesai — aplikasi jalan dalam **demo mode** dengan data contoh.

### Opsi B — Dengan server lokal (disarankan)

Supabase Auth memakai callback URL yang butuh origin `http`, jadi server lokal lebih aman
untuk menguji alur login:

```bash
# tanpa instalasi apa pun
npx serve .

# atau Python
python3 -m http.server 5173

# atau Node
npm run dev
```

Buka `http://localhost:3000` (atau `5173`).

### Opsi C — Menyambungkan ke Supabase kamu sendiri

1. **Buat project** di [supabase.com](https://supabase.com) (gratis).

2. **Jalankan skema.** Buka **SQL Editor** → tempel seluruh isi `schema.sql` → **Run**.
   Skrip ini idempotent (aman diulang) dan sekaligus membuat:

   - 7 tabel: `profiles`, `ingredients`, `recipes`, `recipe_ingredients`,
     `comments`, `bookmarks`, `likes`
   - Index + trigger penjaga counter (`like_count`, `comment_count`)
   - Trigger `handle_new_user` — profil otomatis dibuat saat ada yang mendaftar
   - 23 RLS policy (baca publik, tulis hanya milik sendiri, admin untuk bahan)
   - Bucket Storage `recipe-images` + policy unggah per folder pengguna
   - Seed 28 bahan masakan

3. **Ambil kredensial.** **Project Settings → API** → salin `Project URL` dan `anon public key`.

4. **Isi `assets/js/config.js`:**

   ```js
   window.LMC_CONFIG = {
     SUPABASE_URL: "https://xxxxxxxxxxxx.supabase.co",
     SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
     STORAGE_BUCKET: "recipe-images",
   };
   ```

5. **Muat ulang halaman.** Aplikasi otomatis beralih dari demo mode ke Supabase.

> **Keamanan:** `anon key` memang dirancang publik dan aman ditaruh di browser — yang
> membatasi akses adalah Row Level Security. **Jangan pernah** menaruh `service_role` key
> di repo ini; kunci itu melewati seluruh RLS.

> **Tips presentasi:** di **Authentication → Providers → Email**, matikan *Confirm email*
> agar pengguna langsung masuk setelah mendaftar tanpa menunggu verifikasi.

### Opsi D — Deploy ke Vercel

1. Push repo ke GitHub (atau fork).
2. Vercel → **Add New Project** → import repo.
3. **Framework Preset: Other**, Build Command kosong, Output Directory `.` (atau kosong).
4. **Deploy**. Setiap `git push` ke `main` otomatis ter-deploy ulang.

---

## 📖 Cara Penggunaan

### Untuk pengunjung (tanpa akun)

1. **Jelajah** — beranda menampilkan resep terbaru dalam grid kartu.
2. **Cari** — ketik di kolom pencarian; hasil menyaring saat kamu mengetik.
3. **Filter** — pilih **Populer** untuk urut jumlah suka, atau **Cepat** untuk resep ≤30 menit.
4. **Buka detail** — klik foto atau judul resep.
5. **Baca komentar & cooksnap** — foto hasil masakan pengguna lain tampil di bawah komentar;
   klik untuk memperbesar.

### Untuk pengguna terdaftar

1. **Daftar** — klik **Masuk** di kanan atas → tab **Daftar**. Isi nama pengguna, email, dan
   kata sandi (minimal 6 karakter).
2. **Suka resep** — tombol hati di halaman detail. Perubahan langsung terlihat (optimistic UI);
   klik lagi untuk batal.
3. **Simpan resep** — tombol bookmark di kartu atau halaman detail. Daftar tersimpan tampil
   di halaman **Profil**.
4. **Tulis resep** — menu **Tulis Resep**:
   - isi judul dan langkah memasak (wajib),
   - unggah foto (otomatis dikompres) **atau** tempel URL gambar,
   - isi waktu masak dan porsi (opsional),
   - **Publikasikan** untuk langsung tampil, atau **Simpan sebagai draf** untuk menyimpan dulu.
5. **Beri komentar + cooksnap** — di halaman detail, tulis pengalamanmu lalu klik
   **Lampirkan cooksnap** untuk mengunggah foto hasil masakanmu. Foto tampil sebagai badge
   **COOKSNAP** pada komentar.
6. **Hapus** — komentar milikmu bisa dihapus lewat tautan **Hapus**; resep milikmu lewat
   tombol **Hapus resep**.

### Pengaturan tema & bahasa

Klik ikon **matahari/bulan** di kanan atas:

- **Tema:** Terang · Gelap · **Otomatis** — mode otomatis mengikuti setelan sistem operasi
  dan berubah seketika saat sistem berganti mode.
- **Bahasa:** Indonesia · English — pilihan disimpan, dan bila belum pernah memilih,
  aplikasi mendeteksi dari bahasa perangkat serta zona waktu.

Kedua preferensi tersimpan di `localStorage` sehingga bertahan setelah halaman ditutup.

---

## 🔐 Model Keamanan (RLS)

Supabase tidak membatasi apa pun lewat anon key — **seluruh kontrol ada di Row Level Security**.

| Tabel | Baca | Tulis |
|-------|------|-------|
| `profiles` | semua orang | hanya baris milik sendiri |
| `recipes` | `published` atau milik sendiri | hanya milik sendiri (hapus: pemilik atau admin) |
| `comments` | semua orang | hanya milik sendiri (hapus: pemilik atau admin) |
| `likes` | semua orang | hanya milik sendiri |
| `bookmarks` | **hanya milik sendiri** | hanya milik sendiri |
| `ingredients` | semua orang | **hanya admin** |
| `recipe_ingredients` | semua orang | pemilik resepnya saja |
| Storage | publik (baca) | folder `<uid>/` milik sendiri |

Peran admin diperiksa oleh fungsi SQL `public.is_admin()`, sehingga aturan admin tidak bisa
dipalsukan dari sisi klien.

---

## 🗄️ Skema Database

```
profiles ──┬─< recipes ──┬─< recipe_ingredients >── ingredients
 (auth)    │             ├─< comments
           │             ├─< bookmarks
           │             └─< likes
           └─< comments/bookmarks/likes (user_id)
```

| Tabel | Kolom penting |
|-------|--------------|
| `profiles` | `id` (uuid → `auth.users`), `username` unik, `role` (`user`/`admin`) |
| `recipes` | `user_id`, `title`, `description`, `image_url`, `status` (`draft`/`published`), `cook_minutes`, `servings`, `like_count`, `comment_count` |
| `comments` | `user_id`, `recipe_id`, `content`, `cooksnap_image_url` |
| `bookmarks` / `likes` | PK gabungan `(user_id, recipe_id)` — otomatis mencegah duplikat |
| `recipe_ingredients` | PK gabungan `(recipe_id, ingredient_id)` + `quantity` |

Counter `like_count` dan `comment_count` dijaga trigger PostgreSQL, bukan dihitung di klien,
sehingga feed tetap ringan tanpa `COUNT(*)` pada setiap permintaan.

---

## ⌨️ Preferensi Tersimpan

| Preferensi | Key `localStorage` | Nilai |
|-----------|-------------------|-------|
| Tema | `lmc:theme` | `light` · `dark` · *(kosong = otomatis)* |
| Bahasa | `lmc:lang` | `id` · `en` |
| Demo store | `lmc:demo-store-v1` | resep, komentar, like, bookmark |
| Demo session | `lmc:demo-session` | pengguna palsu saat demo mode |

Untuk mengulang demo dari awal: buka DevTools → **Application → Local Storage → Clear**.

---

## 🧪 Catatan Pengujian

Setiap fitur diverifikasi di browser sungguhan (Chrome via CDP), bukan hanya diasumsikan:

- 6 kartu resep render, pencarian "soto" → 1 hasil, kata kunci acak → empty state
- Daftar akun → header berubah jadi inisial + username
- Guest menekan like → modal auth muncul + toast peringatan
- Like → tombol berubah "Disukai", counter 148 → 149
- Komentar + cooksnap → tersimpan, badge COOKSNAP, gambar ter-render
- Hapus komentar sendiri → jumlah berkurang
- Reload → sesi, like, bookmark, komentar, dan foto tetap ada
- Kredensial diisi tapi API tidak terjangkau → **tidak white-screen**, jatuh ke demo mode
- 12 modul JS lolos `node --check`; 106 key i18n id = 106 key en
- `schema.sql` lolos parser PostgreSQL (`pglast`): 85 statement, 0 error

---

## 🗺️ Peta Jalan

- [x] Skema database + RLS + Storage
- [x] Feed, pencarian, filter, detail resep
- [x] Autentikasi email/password
- [x] Like, bookmark, komentar, cooksnap
- [x] Tema terang/gelap/otomatis + dwibahasa
- [ ] Panel admin (kelola bahan, moderasi resep & pengguna)
- [ ] Daftar bahan terstruktur per resep (`recipe_ingredients`) di form tulis
- [ ] Filter berdasarkan bahan
- [ ] Edit resep
- [ ] Notifikasi komentar

---

## 🤝 Kontribusi

Proyek akademik. Diskusi dan masukan tetap diterima lewat
[Issues](https://github.com/Kklmfir/SE20261/issues).

```bash
git checkout -b fitur/nama-fitur
git commit -m "feat: menambahkan ..."
git push origin fitur/nama-fitur
```

---

## 👥 Tim

**OOVP 2026** — Software Engineering (SE20261)
Program Studi Informatika, President University

---

## 📄 Lisensi

Kode dirilis di bawah [MIT License](https://opensource.org/licenses/MIT).
Font Poppins & EB Garamond di bawah
[SIL Open Font License 1.1](https://openfontlicense.org/).

<div align="center">

Dibuat dengan React, Supabase, dan banyak nasi goreng. 🍚

</div>
