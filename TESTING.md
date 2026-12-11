# Manual Test Checklist — Let Me Cook

SE20261 final project · President University

The automated suite in [`scripts/e2e-test.js`](scripts/e2e-test.js) covers
the main flows. This checklist covers what a script cannot judge: visual
quality, responsive behaviour, and the states that only appear with real
data.

Run it before every deployment, and after any change to the schema, the
authentication flow, or the upload path.

---

## How to run it

1. Start the application:

   ```bash
   npm run dev
   ```

2. Open `http://localhost:5173` for demo mode, or
   `http://localhost:5173/?mode=live` for live mode.

3. Work through the sections below in order.

4. Record the result of every item: **pass**, **fail**, or **not
   applicable**.

A **fail** on any item blocks deployment.

---

## 1. The feed

| # | Check | Expected |
|---|---|---|
| 1.1 | The home page loads | The welcome banner and the recipe grid appear |
| 1.2 | The recipe count is shown | The count matches the number of cards |
| 1.3 | Cards show an image, a title, an author, and a description | No card is missing a photo or text |
| 1.4 | Cards are ordered newest first | The newest recipe is first |
| 1.5 | The grid is even | Cards are the same height in a row |
| 1.6 | Loading state | A spinner appears briefly while data loads |
| 1.7 | Empty state | With no recipes, a dashed empty message appears instead of a broken grid |

## 2. Search

| # | Check | Expected |
|---|---|---|
| 2.1 | Typing a recipe title narrows the list | Only matching recipes remain |
| 2.2 | Typing an ingredient name finds recipes | Recipes using that ingredient appear |
| 2.3 | Typing a cooking-step phrase finds recipes | The step text is searched |
| 2.4 | Two words narrow further than one | Every word has to match |
| 2.5 | A nonsense query returns nothing | The empty state appears, not a stale list |
| 2.6 | Clearing the box restores the list | All recipes come back |
| 2.7 | The search field keeps its value across navigation | Coming back preserves the query |

## 3. Filters

| # | Check | Expected |
|---|---|---|
| 3.1 | The three filter chips render | Semua, Populer, Cepat |
| 3.2 | **Populer** orders by likes | The most-liked recipe is first |
| 3.3 | **Cepat** shows only recipes of 30 minutes or less | No recipe takes longer |
| 3.4 | The ingredient row appears | One chip per ingredient in use |
| 3.5 | Clicking an ingredient chip narrows the list | Only recipes using it remain |
| 3.6 | The selected chip is highlighted | The chip shows the pressed state |
| 3.7 | Clicking **Semua bahan** clears it | The full list comes back |
| 3.8 | Clicking the selected chip again clears it | The filter is removed |
| 3.9 | The category page lists every category | Tiles show a name and a count |
| 3.10 | Clicking a category searches for it | The feed shows that category |

## 4. Recipe detail

| # | Check | Expected |
|---|---|---|
| 4.1 | Clicking a card opens the detail page | The title, author, and description are shown |
| 4.2 | The ingredient list appears | Each ingredient shows its name and amount |
| 4.3 | The cooking steps appear | Numbered, in order |
| 4.4 | The cover image fills the hero area | No letterboxing or distortion |
| 4.5 | A recipe with video only shows a player | The player works, with controls |
| 4.6 | A recipe with both shows the photo and the video | Both are visible and playable |
| 4.7 | The like count and comment count are shown | They match the actual counts |
| 4.8 | The back button returns to the feed | The previous scroll position is kept |
| 4.9 | A recipe that does not exist shows the empty state | No crash, with a way back |

## 5. Writing a recipe

| # | Check | Expected |
|---|---|---|
| 5.1 | The form opens | Title, description, category, ingredients, steps, and media fields are present |
| 5.2 | Title and description are required | The form refuses to submit without them |
| 5.3 | The category field suggests existing categories | The list opens while typing |
| 5.4 | An ingredient can be added | It appears in the list with its amount |
| 5.5 | The ingredient name suggests known ingredients | Suggestions appear while typing |
| 5.6 | The same ingredient cannot be added twice | The second attempt is ignored |
| 5.7 | An ingredient can be removed | The link next to it removes it |
| 5.8 | Steps are entered one per line | Blank lines are ignored |
| 5.9 | A photo can be chosen from the device | The preview appears |
| 5.10 | A photo can be taken with the camera | The browser asks for permission, then the preview appears |
| 5.11 | The preview can be removed | The **×** clears it |
| 5.12 | A video can be chosen from the device | The preview appears with a player |
| 5.13 | A video can be recorded with camera and microphone | The permission prompt appears, recording starts, the timer runs |
| 5.14 | Recording can be stopped | The clip is playable and can be removed |
| 5.15 | **Publikasikan** publishes the recipe | It appears in the feed for everybody |
| 5.16 | **Simpan sebagai draf** keeps it private | It does not appear in the feed |
| 5.17 | The form clears after publishing | Every field is empty again |

## 6. Editing and deleting

| # | Check | Expected |
|---|---|---|
| 6.1 | The author sees **Edit resep** | The button is there, next to **Hapus resep** |
| 6.2 | A visitor does not see it | The buttons are absent |
| 6.3 | The edit form is pre-filled | Every field shows the current value |
| 6.4 | Existing ingredients are listed | They can be edited or removed |
| 6.5 | Saving shows the updated recipe | The new title appears on the detail page |
| 6.6 | **Batal edit** changes nothing | The original recipe is unchanged |
| 6.7 | Deleting asks for confirmation | The confirmation names the action |
| 6.8 | Deleting removes the recipe | It is gone from the feed |

## 7. Comments and cooksnaps

| # | Check | Expected |
|---|---|---|
| 7.1 | A signed-in user can comment | The comment appears in the thread |
| 7.2 | A photo can be attached to a comment | It shows under the comment |
| 7.3 | A video can be attached to a comment | It shows with a player |
| 7.4 | The author's own comment can be deleted | It disappears |
| 7.5 | Another user's comment cannot be deleted by a visitor | No delete link |
| 7.6 | An administrator can delete any comment | The delete link is there |
| 7.7 | **Komentar Saya** lists the user's comments | Newest first, with the recipe name |
| 7.8 | Clicking the recipe name opens that recipe | The detail page appears |
| 7.9 | A signed-out visitor is asked to sign in | No comment box, a sign-in prompt instead |

## 8. Notifications

| # | Check | Expected |
|---|---|---|
| 8.1 | A like on your recipe creates a notification | It appears in the list |
| 8.2 | A comment on your recipe creates a notification | It appears in the list |
| 8.3 | Your own actions do not notify you | No notification about your own like |
| 8.4 | The unread count shows in the sidebar | The number matches the unread rows |
| 8.5 | Unread rows are highlighted | They have the accent background |
| 8.6 | **Tandai dibaca** clears one | Only that row changes |
| 8.7 | **Tandai semua dibaca** clears all | No unread rows remain |
| 8.8 | The count disappears when everything is read | The badge is gone |

## 9. Account

| # | Check | Expected |
|---|---|---|
| 9.1 | Signing up with a short password is refused | The message says six characters |
| 9.2 | Signing up with a taken username is refused | The message explains why |
| 9.3 | The captcha picture is required | The form asks for the code in the picture |
| 9.4 | A wrong captcha code is refused | The message says so, and a new picture is drawn |
| 9.5 | A new picture can be drawn | Clicking "Ganti gambar" replaces the picture |
| 9.6 | Signing in with the wrong password is refused | The message does not leak whether the account exists |
| 9.7 | The forgot-password flow asks for the picture | No code field; the picture is there |
| 9.7b | A wrong picture buys no reset | The message says the code does not match, and a new picture is drawn |
| 9.7c | The right picture leads to a new-password screen | The screen asks for the password twice, and no code |
| 9.7d | A password reset works | The new password signs in; the old one is refused |
| 9.7e | A reset ticket works only once | Using it twice is refused |
| 9.7f | A password change works | The new password signs in; the old one is refused |
| 9.7g | A wrong current password is refused | The message says so, and no SQL error is shown |
| 9.10 | The first Google password asks for the picture | No code field, and the picture is there |
| 9.11 | The first Google password can be saved | The account gets a password |
| 9.12 | A password can be revealed | The eye button shows the text, and hides it again |
| 9.13 | A password is hidden by default | The box shows dots, not the password |
| 9.8 | Signing out works | The account menu shows a signed-out state |
| 9.9 | A signed-out visitor can still browse | The feed and the detail pages work |

## 10. Profile

| # | Check | Expected |
|---|---|---|
| 10.1 | The profile shows the avatar, bio, and location | The data is correct |
| 10.2 | The statistics are right | Recipe, saved, and liked counts match |
| 10.3 | The profile can be edited | Every field saves |
| 10.4 | The username must be unique | A taken username is refused |
| 10.5 | The avatar can be taken with the camera | The permission prompt appears, then the new avatar |
| 10.6 | The avatar can be chosen from the device | The new avatar appears |
| 10.7 | The avatar is square | It is cropped, not stretched |
| 10.8 | Up to three links can be added | A fourth is refused |
| 10.9 | A location needs country, province, and city | The form explains the rule |
| 10.10 | Deleting the account asks for confirmation | The warning states what happens |

## 11. Theme and language

| # | Check | Expected |
|---|---|---|
| 11.1 | The theme button switches light, dark, and system | The page changes at once |
| 11.2 | The choice is remembered | It survives a reload |
| 11.3 | No flash of the wrong theme on load | The page never flashes |
| 11.4 | The language button switches Indonesian and English | Every screen changes |
| 11.5 | The choice is remembered | It survives a reload |
| 11.6 | Every screen is translated | No Indonesian text remains in English mode, and the other way round |
| 11.7 | Form validation messages are translated | The message follows the language |
| 11.8 | Both themes are readable | Contrast is sufficient in every screen |

## 12. Responsive layout

| # | Check | Expected |
|---|---|---|
| 12.1 | Desktop, around 1280px | Expanded sidebar, multi-column grid |
| 12.2 | Tablet, around 1024px | Icon-only sidebar, grid still multi-column |
| 12.3 | Mobile, around 700px | Drawer sidebar, single-column grid |
| 12.4 | Small phone, around 390px | Everything is reachable and readable |
| 12.5 | No horizontal scrolling | The page never scrolls sideways |
| 12.6 | No action is hidden on a small screen | Save, like, and comment stay reachable |
| 12.7 | The detail page reflows | The hero, the lists, and the comment box stack |
| 12.8 | The write form reflows | Fields stack, buttons stay reachable |
| 12.9 | The ingredient editor reflows | Name, amount, and remove stay usable |

## 13. Media permissions

| # | Check | Expected |
|---|---|---|
| 13.1 | The browser asks for camera permission | The prompt appears on the first use |
| 13.2 | The browser asks for microphone permission | The prompt appears when recording |
| 13.3 | Declining permission does not break the app | The rest keeps working |
| 13.4 | The prompt text explains the purpose | The feature names what it needs |
| 13.5 | Profile images only accept images | A video cannot be uploaded as an avatar |
| 13.6 | Recipes and comments accept images and videos | Both kinds upload |

## 14. Data safety

| # | Check | Expected |
|---|---|---|
| 14.1 | Live mode has no service-role key in the browser | `config.js` holds only the publishable key |
| 14.2 | A visitor cannot read a draft | The draft does not appear in the feed |
| 14.3 | A visitor cannot edit somebody else's recipe | No edit button, and the API refuses |
| 14.4 | A visitor cannot delete somebody else's comment | The API refuses |
| 14.5 | Deleting an account keeps the public content | The recipe stays, without a personal name |
| 14.6 | A deleted email cannot register again | The registration is refused |
| 14.7 | Uploaded files land in the user's own folder | The path starts with the account id |
| 14.8 | Verification codes are never readable from the client | `auth_codes` returns nothing to the browser |
| 14.9 | The anon key cannot reach the code functions | Calling `issue_auth_code` or `reset_my_password` with the anon key is refused |
| 14.10 | A reset ticket is never readable from the client | `reset_tickets` returns nothing to the browser |
| 14.9 | The captcha answer never reaches the browser | The picture holds shapes only, and `captcha_challenges` returns nothing |

## 15. Deployment

| # | Check | Expected |
|---|---|---|
| 15.1 | The deployed site loads | The page renders on the production origin |
| 15.2 | The deployed site has the right credentials | Live mode, not demo mode |
| 15.3 | Sign-in redirects back to the site | The redirect URL is allowed in Supabase |
| 15.4 | The deployed site works on a phone | The mobile layout is correct |
| 15.5 | The deployed site is in both languages | The language switcher works |
| 15.6 | No console errors on the deployed site | The console is clean |

---

## Recording the result

Keep a copy of this checklist with the result of each run, for example
in a `TESTING.md` file next to this one. A short summary line — the
date, the commit, and the number of failures — is enough for the
project report.

The automated suite prints the same kind of summary:

```text
------------------------------------------------------------
34/34 checks passed.
------------------------------------------------------------
```
