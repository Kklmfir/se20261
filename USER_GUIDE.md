# User Manual - How to Use

*Let Me Cook* — SE20261 final project · President University

*Let Me Cook* is a community recipe book. Anyone can browse recipes
without an account; signing in lets you publish your own recipes, comment
on other people's cooking, and manage your profile.

This manual explains how to use the application, screen by screen. It is
written for the everyday user, not for developers. If you want to run the
application yourself, read **User Manual - How to Install** instead.

## Document control

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 11 December 2026 | Keefi Almer Firdaus | First release for the final project |

| Document distribution | Copies | Description |
|---|---|---|
| Course group archive | 1 set | Working copy for the team |
| Lecturer review | 1 set | Review copy for the final assessment |

## Table of contents

1. [Getting started](#1-getting-started)
2. [Browsing recipes](#2-browsing-recipes)
3. [Reading a recipe](#3-reading-a-recipe)
4. [Writing a recipe](#4-writing-a-recipe)
5. [Editing and deleting a recipe](#5-editing-and-deleting-a-recipe)
6. [Commenting and sharing your cooking](#6-commenting-and-sharing-your-cooking)
7. [Notifications](#7-notifications)
8. [Your profile](#8-your-profile)
9. [Saving and liking](#9-saving-and-liking)
10. [Appearance and language](#10-appearance-and-language)
11. [Privacy and permissions](#11-privacy-and-permissions)
12. [Common questions](#12-common-questions)
13. [Getting help](#13-getting-help)

---

## 1. Getting started

### 1.1 Opening the application

Visit **[https://se20261.vercel.app/](https://se20261.vercel.app/)**, or run
a local copy and open `http://localhost:5173`.

You do not need an account to read anything. The whole application is in
Indonesian or English, in light or dark mode, and works on a phone as well
as on a desktop.

| Step | Action / Procedure |
|---|---|
| 1 | Open the deployment URL, or start a local copy and open `http://localhost:5173`. |
| 2 | Wait for the feed to load. No account is requested to browse. |
| 3 | Pick **Bahasa Indonesia** or **English**, and light or dark mode, from the top bar. |

### 1.2 The layout

| Area | What it holds |
|---|---|
| Left sidebar | Navigation, grouped into **Jelajahi** (browse), **Resep Saya** (my recipes), and **Akun** (account) |
| Top bar | The search box, the theme switch, and the language switch |
| Main area | The current screen |
| Footer | Shortcuts and project information |

On a narrow screen the sidebar collapses into a drawer. Open it with the
menu button in the top bar.

| Step | Action / Procedure |
|---|---|
| 1 | Look at the left sidebar on a wide screen, or at the menu button on a narrow one. |
| 2 | Open the drawer to reach the same navigation. |

### 1.3 Creating an account

| Step | Action / Procedure |
|---|---|
| 1 | Click **Masuk** in the top bar, then **Daftar**. |
| 2 | Fill in a username, an email address, and a password of at least six characters. |
| 3 | Type the five characters shown in the **Kode keamanan** picture into the box next to it. |
| 4 | Submit. |

You are signed in straight away. There is no e-mail step: the picture is
the proof, so no confirmation mail has to arrive first.

If the characters are hard to read, click **Ganti gambar** to get a new
picture. The picture is good for five minutes and five tries.

### 1.4 Signing in

| Step | Action / Procedure |
|---|---|
| 1 | Click **Masuk**. |
| 2 | Enter your email address and password. |
| 3 | Type the characters from the **Kode keamanan** picture. |
| 4 | Submit. |

Next to every password box there is an eye button. The password is hidden
by default; press the button to see what you typed, so a typo is easy to
spot, and press it again to hide it. The same button is on the password
page in **Edit Profil**.

**Lanjutkan dengan Google** appears as a separate button when the project
has Google enabled. Accounts created that way have no password yet, so the
first sign-in asks you to set one: type a new password and the characters
from the **Kode keamanan** picture. There is no code to wait for — Google
already proved who you are.

### 1.5 Deleting your account

Deleting an account is permanent. The address is written to a blacklist,
so it can never register again, and the profile disappears. Your recipes
and comments stay, but they lose your name.

| Step | Action / Procedure |
|---|---|
| 1 | Sign in and open **Edit Profil**. |
| 2 | Choose the delete option and read the warning. |
| 3 | Confirm. The profile and the address are removed. |

If you deleted an account while testing and want the address back, the
project owner can remove the blacklist entry for it.

### 1.6 Forgot your password

There is no reset link and no code by e-mail: the e-mail never arrives.
The **Kode keamanan** picture is the proof instead.

| Step | Action / Procedure |
|---|---|
| 1 | Click **Lupa kata sandi** on the sign-in form. |
| 2 | Enter your email address. |
| 3 | Type the five characters from the **Kode keamanan** picture. |
| 4 | Press **Verifikasi captcha**. The screen turns into **Kata sandi baru**. |
| 5 | Type the new password, repeat it, and press **Ganti kata sandi**. |

The same flow is in **Edit Profil → Ubah kata sandi → Lupa kata sandi
lama**, except the address is already filled in for you.

Two things are worth knowing:

- The picture is checked on the server, and it is good for one try. A wrong
  answer asks for a new picture.
- After a reset from the sign-in form, every session of that account is
  closed, so you sign in again with the new password. A reset started from
  **Edit Profil** keeps the session that made the request.

The number of pictures one address may ask for is limited to five per
hour, so the picture cannot be ground down by a script.

### 1.7 Signing out

| Step | Action / Procedure |
|---|---|
| 1 | Open the account menu in the top bar. |
| 2 | Choose **Keluar**. |

---

## 2. Browsing recipes

### 2.1 The home feed

The home page opens with a short welcome and the most recent recipes below
it. The **Resep Terbaru** section shows every published recipe, newest first.

### 2.2 Searching

Type into the search box at the top. The list narrows as you type.

Search looks through the title, the description, the author, the category,
the ingredient names and amounts, and the cooking steps. Every word you
type has to appear somewhere, so `nasi goreng` finds a recipe called
"Nasi Goreng Spesial" that also uses goreng, while `nasi pacto` finds
nothing. Clear the box to bring the full list back.

| Step | Action / Procedure |
|---|---|
| 1 | Type in the search box at the top. |
| 2 | Read the narrowed list; add another word to narrow it further. |
| 3 | Clear the box to restore the full list. |

### 2.3 Filter chips

Under **Resep Terbaru** there are three chips:

| Chip | Shows |
|---|---|
| **Semua** | Every recipe |
| **Populer** | Recipes ordered by how many people liked them |
| **Cepat** | Recipes that take 30 minutes or less |

| Step | Action / Procedure |
|---|---|
| 1 | Click a chip to change the ordering or the limit. |
| 2 | Click **Semua** to go back to everything. |

### 2.4 Filtering by ingredient

Below the chips, a row of ingredient chips appears when the loaded recipes
use ingredients. The number in the tooltip is how many recipes use that
ingredient.

Click a chip to show only the recipes that use it. Click it again, or click
**Semua bahan**, to clear the filter. The row only lists ingredients that
appear in the recipes currently loaded. Search a specific ingredient if you
cannot find its chip.

| Step | Action / Procedure |
|---|---|
| 1 | Look at the ingredient row under the chips. |
| 2 | Click an ingredient to filter. Click it again, or **Semua bahan**, to clear. |

### 2.5 Categories and popular recipes

**Kategori** in the sidebar shows every category in use, with a count.
Click a category to search for it. **Resep Populer** in the sidebar lists
the most-liked recipes of all time.

| Step | Action / Procedure |
|---|---|
| 1 | Open **Kategori** or **Resep Populer** in the sidebar. |
| 2 | Click an entry to see its recipes. |

---

## 3. Reading a recipe

Click any recipe card to open its detail page. It shows:

- the cover photo, or the video when the recipe has one
- the title, the author, the cooking time, and the number of servings
- the description
- the **Bahan** list, with the amount for each ingredient
- the **Langkah** list, in order
- the like and save buttons
- the comment thread

### 3.1 Playing a recipe video

Recipes can carry a short video instead of, or as well as, a photo. The
video plays inline with the usual player controls. Use the picture to
pause and seek.

| Step | Action / Procedure |
|---|---|
| 1 | Open a recipe that has a video. |
| 2 | Press play, and use the player controls to pause or seek. |

---

## 4. Writing a recipe

Click **Tulis Resep** in the sidebar, or the button on the welcome banner.

### 4.1 The form

| Field | Notes |
|---|---|
| **Judul resep** | Required |
| **Deskripsi & langkah memasak** | Required. Free text |
| **URL foto masakan** | Optional. A link to an image |
| **Kategori** | Optional. Pick from the list or type your own |
| **Foto Masakan** | Optional. Upload a file or take one with the camera |
| **Bahan** | Optional. See below |
| **Langkah memasak** | Optional. One step per line |
| **Waktu memasak** | Minutes |
| **Porsi** | Number of servings |

### 4.2 Adding a photo

Under **Foto Masakan** there are two ways to bring in a picture:

- **Pilih Foto** opens the file manager or gallery so you can choose an
  existing image.
- **Ambil dari Kamera** opens the camera inside the page, so you can take a
  new photo straight away. A live preview of the camera appears, and you
  press **Ambil Foto** to take the shot. **Batal** closes the camera again.

The camera is opened by the page itself, not by the operating system, so it
works the same way on a computer as on a phone. The browser asks for
permission the first time.

Photos are resized and compressed before they are uploaded, so a large
camera picture does not slow the site down. A preview appears next to the
buttons. Click the small **×** to remove the photo again.

| Step | Action / Procedure |
|---|---|
| 1 | Click **Pilih Foto** or **Ambil dari Kamera**. |
| 2 | Choose a file, or press **Ambil Foto** in front of the live preview. |
| 3 | Check the preview, and press **×** to remove it. |

### 4.3 Adding a video

Under **Video resep (opsional)**:

- **Pilih video** opens the file manager so you can choose a video file.
- **Rekam video** opens the camera and the microphone. A live preview
  appears while you record, with a timer counting up. Click **Berhenti** to
  finish, or **Rekam ulang** to start over.

Recordings stop automatically after one minute. You can watch the result
before you attach it, and remove it with the small **×**.

| Step | Action / Procedure |
|---|---|
| 1 | Click **Pilih video** or **Rekam video**. |
| 2 | Choose a file, or record and stop with **Berhenti**. |
| 3 | Watch the preview, then attach it or press **×** to remove it. |

### 4.4 Adding ingredients and steps

Type the ingredient name in the first box and the amount in the second, then
click **Tambah bahan**. The ingredient joins the list below. The first box
suggests names that other cooks have already used; start typing and pick one
of the suggestions, or type a new name. An ingredient can only appear once
in a recipe. Use the small link next to an entry to remove it.

For steps, type one step per line. Blank lines are ignored, and the order
you write them in is the order they are shown in.

| Step | Action / Procedure |
|---|---|
| 1 | Type the ingredient name and amount, then **Tambah bahan**. |
| 2 | Repeat for every ingredient, using a suggestion or a new name. |
| 3 | Remove an entry with the small link if you made a mistake. |
| 4 | Type one cooking step per line, in order. |

### 4.5 Publishing

- **Publikasikan** publishes the recipe. It becomes visible to everyone
  immediately.
- **Simpan sebagai draf** keeps it private to you. Drafts do not show up in
  the feed.

The form clears itself after a successful publish and takes you to the new
recipe.

| Step | Action / Procedure |
|---|---|
| 1 | Fill in the title, the description, and anything else you want. |
| 2 | Choose **Publikasikan** or **Simpan sebagai draf**. |
| 3 | Check the result: the new recipe, or your recipe list as a draft. |

---

## 5. Editing and deleting a recipe

Open a recipe you wrote and look at the buttons below its description.

### 5.1 Editing

Click **Edit resep**. The form opens with everything already filled in.
Change whatever you need and click **Simpan perubahan**. The updated recipe
replaces the old one straight away, and you return to its page.
**Batal edit** leaves the recipe untouched.

Only the author of a recipe can edit it. An administrator can edit any
recipe.

| Step | Action / Procedure |
|---|---|
| 1 | Open your recipe and click **Edit resep**. |
| 2 | Change the fields, ingredients, steps, or media. |
| 3 | Click **Simpan perubahan**, or **Batal edit** to discard. |

### 5.2 Deleting

Click **Hapus resep** and confirm. The recipe and its comments are removed.
This cannot be undone.

| Step | Action / Procedure |
|---|---|
| 1 | Open your recipe and click **Hapus resep**. |
| 2 | Confirm the deletion. |
| 3 | Check the feed: the recipe is gone. |

---

## 6. Commenting and sharing your cooking

### 6.1 Writing a comment

Scroll to the comment box on a recipe page and write your comment. You can
attach your own photo or video, the same way you attach media to a recipe:

- **Lampirkan cooksnap** opens the gallery or file manager
- **Ambil dari Kamera** opens the camera in the page, shows a live preview,
  and takes the photo when you press **Ambil Foto**
- **Unggah video** picks a video file
- **Rekam video** records one with the camera and the microphone, again
  with a live preview

The camera and the microphone need the permission of the browser. When the
permission was refused, the message says so and offers a way out:

- **Coba lagi** asks for the camera again.
- **Atau ambil foto dari kamera perangkat** opens the camera of the phone
  instead, which is handy on a phone.
- A recording that had no microphone still works, and it says so.

The camera serves one thing at a time. Starting a recording closes the
photo camera, and the other way round.

Your photo or video appears as a **cooksnap** underneath your comment.

| Step | Action / Procedure |
|---|---|
| 1 | Open a recipe and write in the comment box. |
| 2 | Attach a photo, a video, or a recording if you want one. |
| 3 | Send the comment. |

### 6.2 Removing a comment

Your own comments have a **Hapus** link. Click it and the comment
disappears. Administrators can remove any comment.

| Step | Action / Procedure |
|---|---|
| 1 | Find your comment on a recipe. |
| 2 | Click **Hapus** and confirm. |

### 6.3 Your comment history

**Komentar Saya** in the sidebar lists every comment you have written,
newest first, with the recipe it belongs to. Click the recipe name to jump
back to it. You need to be signed in to see this page.

| Step | Action / Procedure |
|---|---|
| 1 | Open **Komentar Saya** in the sidebar. |
| 2 | Click a recipe name to open that recipe. |

---

## 7. Notifications

**Notifikasi** in the sidebar tells you when somebody likes one of your
recipes or comments on it.

- A highlighted row with a coloured icon is unread.
- **Tandai dibaca** marks a single notification as read.
- **Tandai semua dibaca** clears them all at once.

The number next to **Notifikasi** in the sidebar is how many unread
notifications you have. Clicking a notification opens the recipe it refers
to.

| Step | Action / Procedure |
|---|---|
| 1 | Open **Notifikasi** in the sidebar. |
| 2 | Mark one item with **Tandai dibaca**, or all with **Tandai semua dibaca**. |
| 3 | Click a row to open the recipe it refers to. |

---

## 8. Your profile

### 8.1 Viewing it

Click **Profil** in the sidebar. You see your avatar, your name, your bio,
your location, and three statistics: how many recipes you published, how
many you saved, and how many you liked.

Under the card, the **Resep Saya** section lists the recipes you wrote, newest
first. Click a card to open the recipe, or the bookmark mark on its picture to
save it. When you have written nothing, the section says so and offers a button
that opens the write form.

Three buttons above the list narrow it down:

| Button | Shows |
|---|---|
| **Semua** | Every recipe you wrote |
| **Terbit** | Only the recipes other people can see |
| **Draf** | Only the drafts |

### 8.2 Finding a draft

A recipe you saved as a draft is not in the feed. Only you can see it, and it
carries a **Draf** mark on its card.

There are two ways to reach your drafts:

| Where | How |
|---|---|
| The sidebar | The **Draf** entry, right under **Tulis Resep**. The number next to it is how many drafts you have. |
| Your profile | **Profil**, then the **Draf** button above the list of your recipes. |

Both show the same drafts. The sidebar entry only appears when you are signed
in, because a guest has no drafts.

### 8.3 Working on a draft

| Step | Action / Procedure |
|---|---|
| 1 | Open the **Draf** page from the sidebar. |
| 2 | Press the pencil button on the draft card, or click the card to open it first. |
| 3 | Edit the recipe as usual. The editor now offers two buttons: **Publikasikan** puts the recipe in the feed for everybody to see, **Simpan sebagai draf** keeps it private. |
| 4 | Press **Batal edit** to leave the editor without changing anything. |

A draft can also be published from its own page. Open the draft, press
**Publikasikan**, and it moves into the feed straight away.

### 8.4 Editing it

Click **Edit Profil**.

| Field | Notes |
|---|---|
| **Nama pengguna** | Required, must be unique |
| **Email** | Required |
| **Tentang saya** | Optional. Shown on your profile |
| **Negara** | Optional |
| **Provinsi** | Optional. Pick from the list |
| **Kota / Kabupaten** | Optional. Type and pick from the suggestions |
| **Kecamatan** | Optional |
| **Alamat lengkap** | Optional |
| **Kode pos** | Optional |

If you fill in a location, the country, province, and city are all required
as well.

**Avatar.** The avatar button on the profile opens two choices: take a photo
with the camera, or choose an existing one from your device. The picture is
cropped square and resized before it is uploaded.

**Links.** You can add up to three links, each with a name such as Instagram
or YouTube, so other cooks can find your other work.

Click **Simpan perubahan** to keep your edits, or **Batal** to discard them.

| Step | Action / Procedure |
|---|---|
| 1 | Open **Edit Profil**. |
| 2 | Change the fields, the avatar, or the links (up to three). |
| 3 | Click **Simpan perubahan**, or **Batal** to discard. |

### 8.5 Deleting your account

Open **Edit Profil** and use the delete option. Read the warning carefully:
the account and its private data are removed permanently.

Your recipes and comments stay on the site so the community keeps them, but
your name is replaced with **Akun Tidak Dikenal**. Your email address is
blocked from registering again. This cannot be undone.

| Step | Action / Procedure |
|---|---|
| 1 | Open **Edit Profil** and choose the delete option. |
| 2 | Read the warning and confirm. |
| 3 | Sign in again to check that the address is refused at registration. |

---

## 9. Saving and liking

### 9.1 Saving a recipe

Open a recipe and click **Simpan**. It appears under **Disimpan** in the
sidebar. Click the button again to remove it.

### 9.2 Liking a recipe

Open a recipe and click **Suka**. It appears under **Disukai** in the
sidebar, and the owner is notified. Click the button again to take the like
back.

| Step | Action / Procedure |
|---|---|
| 1 | Open a recipe and click **Simpan** or **Suka**. |
| 2 | Check **Disimpan** or **Disukai** in the sidebar. |
| 3 | Click the button again to undo it. |

---

## 9b. The footer

The footer holds three columns of links, and every one of them leads
somewhere.

| Column | Link | Where it goes |
|---|---|---|
| Jelajahi | Beranda | The home feed |
| Jelajahi | Resep Populer | The most liked recipes |
| Jelajahi | Kategori | The categories |
| Akun | Tulis Resep | The write form |
| Akun | Disimpan | The recipes you saved |
| Akun | Disukai | The recipes you liked |
| Tentang | Proyek Software Engineering · President University | The repository on GitHub |
| Tentang | MIT License | The license file on GitHub |

The line at the very bottom, **Dibuat oleh Group 5 SE IT3-2025**, opens
the repository as well. The two links to GitHub open in a new tab.

---

## 10. Appearance and language

### 10.1 Theme and language

The button in the top bar switches between the light, dark, and system
theme. The system option follows your device's own setting. Your choice is
remembered on this device. The button next to it switches between
**Bahasa Indonesia** and **English**. Every screen, including validation
messages, follows the language you picked.

| Step | Action / Procedure |
|---|---|
| 1 | Use the theme button to pick light, dark, or system. |
| 2 | Use the language button to pick Indonesian or English. |
| 3 | Reload the page to confirm the choice was remembered. |

### 10.2 Reading on a phone

The layout adapts automatically: the sidebar becomes a drawer, grids collapse
to a single column, and forms stack vertically. Nothing is hidden on a small
screen.

---

## 11. Privacy and permissions

The application asks your browser for permission before it uses anything that
needs it:

| Permission | Used for |
|---|---|
| **Camera** | Taking a profile photo, a recipe photo, or a cooksnap; recording a video |
| **Microphone** | Recording the sound of a recipe video |
| **Files and gallery** | Choosing a photo or a video you already have |

Permission is requested the first time you use the feature, and you can
withdraw it at any time in your browser's site settings. Declining one
permission never blocks the rest of the application.

Photos and videos are uploaded to the project's Supabase storage bucket under
your own account folder. Only people who can see the recipe can see its media.

---

## 12. Common questions

**Why can I not see my published recipe in the feed?**
Recipes published as a draft stay private. Open your profile and check that
its status is published.

**Why is the ingredient filter row empty?**
The row only lists ingredients used by the recipes currently loaded. Clear
the search box to load the full list.

**Why does the camera not open?**
The browser only grants camera and microphone access on a secure origin.
`http://localhost` is treated as secure, but `http://192.168.x.x` is not.
Use `localhost`, or use the hosted site.

**My photo upload failed.**
Check that you are signed in, and that your connection is stable. Very large
videos are rejected; keep recordings short.

**I forgot which recipes I commented on.**
Open **Komentar Saya** in the sidebar.

**How do I restore the sample data in demo mode?**
Clear the site's local storage in the browser developer tools, or run
`window.LMC.db.demo.reset()` in the console.

---

## 13. Getting help

| I need | Look at |
|---|---|
| To install or run the application | [User Manual - How to Install](INSTALLATION.md) |
| Environment variables and keys | [CONFIGURATION.md](CONFIGURATION.md) |
| To change the code | [DEVELOPER.md](DEVELOPER.md) |
| An overview of the project | [README.md](README.md) |

---

## Document approval

By signing this document, the authorised parties confirm that the described
procedures were checked against the running application.

| Name | Project role | Date | Signed |
|---|---|---|---|
| Keefi Almer Firdaus | Full-Stack | 11 December 2026 |  |
|  |  |  |  |  |