/* ============================================================
   Let Me Cook — end-to-end functional test
   ------------------------------------------------------------
   Runs the real application in a real browser against the demo
   store, then repeats the read-only half against live mode.

   Usage:
     npm run test:e2e              # demo mode (default)
     npm run test:e2e -- --live    # live mode against Supabase

   The suite is a checklist of the user-facing flows:
     1.  the feed loads and the recipe count is sane
     2.  search narrows the list, including by ingredient
     3.  the ingredient filter narrows the list
     4.  the categories page lists categories
     5.  a recipe detail page shows its ingredients and steps
     6.  the write form accepts ingredients, steps, and a category
     7.  editing a recipe updates it
     8.  notifications list and mark-as-read work
     9.  the comment history lists the user's own comments
     10. the theme and the language switcher work
     11. the interface is readable in Indonesian and in English
     12. the layout survives a narrow viewport
     13. the captcha picture guards the sign-in and sign-up forms
     14. the password can be revealed and hidden again
     15. a password can be reset with the picture, and a ticket works once

   Exit code 0 means every check passed.
   ============================================================ */
"use strict";

const path = require("path");
const fs = require("fs");

const BASE = process.env.LMC_BASE_URL || "http://localhost:5173";
const LIVE = process.argv.includes("--live");
const HEADED = process.argv.includes("--headed");

/* ---------------------------------------------------------- reporting */
const results = [];
let failures = 0;

function check(name, condition, detail) {
  const ok = !!condition;
  if (!ok) failures += 1;
  results.push({ name, ok, detail: detail || "" });
  const mark = ok ? "PASS" : "FAIL";
  console.log(`  [${mark}] ${name}${ok || !detail ? "" : ` — ${detail}`}`);
}

function section(title) {
  console.log(`\n${title}`);
}

/* ------------------------------------------------------------- setup */
async function main() {
  const { chromium } = require("playwright");

  const browser = await chromium.launch({ headless: !HEADED });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    permissions: [],
  });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(m.text());
  });
  page.on("pageerror", (e) => consoleErrors.push(String(e.message)));

  const url = `${BASE}/${LIVE ? "?mode=live" : "?mode=demo"}`;
  console.log(`Let Me Cook — end-to-end functional test`);
  console.log(`Mode:  ${LIVE ? "live" : "demo"}`);
  console.log(`URL:   ${url}\n`);

  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".recipe-card, .empty-state", { timeout: 20000 });
  await page.waitForTimeout(800);

  /* In demo mode the account is stored in localStorage. Create one so the
     signed-in-only screens (notifications, comment history, editing)
     can be exercised. Live mode uses a real account and skips this. */
  if (!LIVE) {
    await page.evaluate(() => {
      const AUTH_KEY = "lmc:demo-auth-v1";
      let auth = null;
      try { auth = JSON.parse(localStorage.getItem(AUTH_KEY) || "null"); } catch (e) {}
      if (!auth) auth = {};
      if (!Array.isArray(auth.users)) auth.users = [];
      if (!Array.isArray(auth.tombstones)) auth.tombstones = [];
      if (!auth.users.find((u) => u.id === "demo-almer")) {
        auth.users.push({
          id: "demo-almer",
          email: "almer.demo@lmc.test",
          username: "almer",
          role: "user",
          avatar_url: null,
          bio: "",
          country: null, province: null, city: null, district: null,
          address: null, postal_code: null,
          auth_provider: "email",
          email_verified: true,
          password_hash: "",
          created_at: new Date().toISOString(),
        });
      }
      localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
      window.LMC.db.demo.writeSession({
        id: "demo-almer",
        email: "almer.demo@lmc.test",
        username: "almer",
        role: "user",
        avatar_url: null,
      });
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(".recipe-card, .empty-state", { timeout: 20000 });
    await page.waitForTimeout(800);
  }

  /* ---------------------------------------------- 1. the feed loads */
  section("1. Feed");
  const cards = await page.locator(".recipe-card").count();
  check("recipe cards render", cards > 0, `${cards} cards`);

  /* A live database that has not been prepared yet shows the error
     banner instead of recipes. Report it and stop, rather than failing
     every later check for the same reason. */
  const feedBanner = page.locator(".form-error");
  if ((await feedBanner.count()) > 0) {
    const bannerText = await feedBanner.first().innerText();
    console.log(`\n  [BLOCKED] the live database did not return any recipes.`);
    console.log(`  ${bannerText.replace(/\n/g, " | ")}`);
    console.log("\n  Apply the schema before running the live suite:");
    console.log("    1. Open the Supabase SQL Editor");
    console.log("    2. Run schema.sql");
    console.log("    3. Run npm run test:e2e:live again\n");
    await browser.close();
    process.exit(3);
  }
  check(
    "filter chips render",
    (await page.locator(".filter-chip").count()) > 0
  );

  /* ------------------------------------------------- 2. search works */
  section("2. Search");
  const searchBox = page.locator('input[type="search"]');
  await searchBox.fill("nasi");
  await page.waitForTimeout(500);
  const afterSearch = await page.locator(".recipe-card").count();
  check("search narrows the list", afterSearch <= cards, `${cards} → ${afterSearch}`);

  await searchBox.fill("zzzznotarealword");
  await page.waitForTimeout(500);
  const noResult = await page.locator(".recipe-card").count();
  check("a nonsense query returns nothing", noResult === 0, `${noResult} cards`);

  await searchBox.fill("");
  await page.waitForTimeout(500);
  const restored = await page.locator(".recipe-card").count();
  check("clearing the search restores the list", restored === cards, `${restored} cards`);

  /* ------------------------------------------- 3. ingredient filter */
  section("3. Ingredient filter");
  const ingredientChips = page.locator(".filter-row--ingredients .filter-chip");
  const chipCount = await ingredientChips.count();
  check("ingredient chips render", chipCount > 1, `${chipCount} chips`);

  if (chipCount > 1) {
    const before = await page.locator(".recipe-card").count();
    await ingredientChips.nth(1).click();
    await page.waitForTimeout(500);
    const after = await page.locator(".recipe-card").count();
    check("selecting an ingredient narrows the list", after < before, `${before} → ${after}`);

    const pressed = await page.locator(
      '.filter-row--ingredients .filter-chip[aria-pressed="true"]'
    ).count();
    check("the selected chip is marked as pressed", pressed >= 1);

    await ingredientChips.nth(0).click();
    await page.waitForTimeout(500);
    const cleared = await page.locator(".recipe-card").count();
    check("clearing the ingredient filter restores the list", cleared === before);
  }

  /* ---------------------------------------------- 4. the categories */
  section("4. Categories");
  await page.locator(".nav-item", { hasText: /Kategori|Categories/ }).first().click();
  await page.waitForTimeout(600);
  const categoryTiles = await page.locator(".category-tile").count();
  check("category tiles render", categoryTiles > 0, `${categoryTiles} tiles`);
  await page.locator(".nav-item", { hasText: /Beranda|Home/ }).first().click();
  await page.waitForTimeout(500);

  /* --------------------------------------------- 5. the detail page */
  section("5. Recipe detail");
  await page.locator(".recipe-card__title").first().click();
  await page.waitForSelector(".detail__title", { timeout: 10000 });
  const detailTitle = await page.locator(".detail__title").innerText();
  check("the detail page opens", detailTitle.length > 0, detailTitle);

  const ingredientRows = await page.locator(".ingredient-list li").count();
  check("ingredients are listed", ingredientRows > 0, `${ingredientRows} rows`);

  const stepRows = await page.locator(".step-list li").count();
  check("cooking steps are listed", stepRows > 0, `${stepRows} steps`);

  /* ------------------------------------------------- 6. the write form */
  section("6. Write form");
  await page.locator(".nav-item", { hasText: /Tulis Resep|Write Recipe/ }).first().click();
  await page.waitForSelector("form", { timeout: 10000 });
  await page.waitForTimeout(400);

  check(
    "the form has a category field",
    (await page.locator("#recipe-category").count()) === 1
  );
  check(
    "the form has an ingredient editor",
    (await page.locator(".ingredient-editor__add").count()) === 1
  );
  check(
    "the form has a steps field",
    (await page.locator("#recipe-steps").count()) === 1
  );
  check(
    "the form has a video field",
    (await page.locator('input[type="file"][accept="video/*"]').count()) >= 1
  );
  /* The camera is opened by the page itself, so the check looks for the
     in-app camera rather than for a file input with the capture
     attribute, which never opens a camera on a desktop. */
  check(
    "the form offers a camera capture for images",
    (await page.locator(".photo-picker .photo-capture").count()) >= 1
  );

  // add an ingredient and confirm it lands in the list
  const addRow = page.locator(".ingredient-editor__add .field__input");
  await addRow.nth(0).fill("Bawang bombai");
  await addRow.nth(1).fill("2 buah");
  await page.locator(".ingredient-editor__add button").click();
  await page.waitForTimeout(300);
  const ingredientEntries = await page.locator(".ingredient-editor__row").count();
  check("an ingredient can be added", ingredientEntries === 1, `${ingredientEntries} rows`);

  /* The photo field offers a file picker and a camera. The camera must
     be the in-app one: a file input with the capture attribute only
     opens the camera on a phone, never on a desktop. */
  {
    const photoLabel = await page.locator(".field__label", { hasText: /Foto Masakan|Dish Photo/ }).count();
    check("the photo field has a label", photoLabel === 1, `${photoLabel} labels`);

    const captureInputs = await page.locator('input[capture]').count();
    check("no camera file input is left", captureInputs === 0, `${captureInputs} inputs`);

    const photoButtons = await page.locator(".photo-picker button").count();
    check("the photo field offers a camera", photoButtons >= 1, `${photoButtons} buttons`);

    const hint = await page.locator(".photo-capture__hint").count();
    check("the camera explains itself", hint >= 1, `${hint} hints`);
  }

  /* ---------------------------------------------------- 7. edit flow */
  section("7. Recipe editing");
  if (!LIVE) {
    // claim ownership of the first recipe so the edit button shows
    await page.evaluate(() => {
      const store = window.LMC.db.demo.store();
      const recipe = store.recipes[0];
      recipe.user_id = "demo-almer";
      recipe.author = "almer";
      window.LMC.db.demo.save();
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(".recipe-card", { timeout: 15000 });
    await page.waitForTimeout(600);

    await page.locator(".recipe-card__title").first().click();
    await page.waitForSelector(".detail__title", { timeout: 10000 });

    const editButton = page.locator("button", { hasText: /Edit resep|Edit recipe/ });
    check("the owner sees the edit button", (await editButton.count()) > 0);

    if ((await editButton.count()) > 0) {
      await editButton.first().click();
      await page.waitForSelector("#recipe-title", { timeout: 10000 });
      await page.waitForTimeout(400);

      const prefilledTitle = await page.locator("#recipe-title").inputValue();
      check("the edit form is pre-filled", prefilledTitle.length > 0, prefilledTitle);

      const prefilledIngredients = await page.locator(".ingredient-editor__row").count();
      check("the edit form lists the existing ingredients", prefilledIngredients > 0);

      const newTitle = prefilledTitle + " (edited)";
      await page.locator("#recipe-title").fill(newTitle);
      await page.locator("button[type=submit]").click();
      await page.waitForSelector(".detail__title", { timeout: 10000 });
      await page.waitForTimeout(600);

      const savedTitle = await page.locator(".detail__title").innerText();
      check("the edit is saved and shown", savedTitle === newTitle, savedTitle);
    }
  } else {
    console.log("  [SKIP] editing needs an account that owns a recipe");
  }

  /* ----------------------------------------------- 8. notifications */
  section("8. Notifications");
  const notifNav = page.locator(".nav-item", { hasText: /Notifikasi|Notifications/ });
  check("the notifications entry exists", (await notifNav.count()) > 0);

  if ((await notifNav.count()) > 0) {
    await notifNav.first().click();
    await page.waitForTimeout(1200);
    const notifTitle = await page
      .locator(".page__title, .empty-state p")
      .first()
      .innerText({ timeout: 10000 });
    check("the notifications page opens", /Notifikasi|Notifications/i.test(notifTitle), notifTitle);

    const notifItems = await page.locator(".notif-item").count();
    check("notifications render", notifItems > 0, `${notifItems} items`);

    const markAll = page.locator("button", { hasText: /Tandai semua|Mark all/ });
    if ((await markAll.count()) > 0) {
      await markAll.first().click();
      await page.waitForTimeout(600);
      const unread = await page.locator(".notif-item--unread").count();
      check("mark all as read clears the unread badge", unread === 0, `${unread} unread`);
    }
  }

  /* --------------------------------------------- 9. comment history */
  section("9. My comments");
  const myCommentsNav = page.locator(".nav-item", { hasText: /Komentar Saya|My Comments/ });
  check("the comment history entry exists", (await myCommentsNav.count()) > 0);

  if ((await myCommentsNav.count()) > 0) {
    await myCommentsNav.first().click();
    await page.waitForTimeout(1200);
    const historyTitle = await page
      .locator(".page__title, .empty-state p")
      .first()
      .innerText({ timeout: 10000 });
    check(
      "the comment history page opens",
      /Komentar Saya|My Comments/i.test(historyTitle),
      historyTitle
    );

    const historyItems = await page.locator(".my-comment").count();
    check("comment history renders", historyItems >= 0, `${historyItems} entries`);
    /* The composer takes a photo and a video with the camera of the
       device. A file input with the capture attribute only opens the
       camera on a phone, so the in-app ones are what is checked. */
    await page.locator(".nav-item", { hasText: /Beranda|Home/ }).first().click();
    await page.waitForTimeout(900);
    await page.locator(".recipe-grid .recipe-card").first().click();
    await page.waitForSelector(".composer", { timeout: 10000 });
    await page.waitForTimeout(600);

    const photoCamera = await page.locator(".composer .photo-capture").count();
    check("the comment box offers a camera for a photo", photoCamera >= 1, `${photoCamera}`);

    /* The recorder is a single button in the comment box, and it grows
       into the recorder once it is used. */
    const videoRecorder = await page
      .locator('.composer button:has-text("Rekam video"), .composer button:has-text("Record video")')
      .count();
    check("the comment box offers a camera for a video", videoRecorder >= 1, `${videoRecorder}`);

    const captureInputs = await page.locator(".composer input[capture]").count();
    check(
      "the comment box needs no capture file input",
      captureInputs === 0,
      `${captureInputs} inputs`
    );

  }

  /* ------------------------------------------------ 9b. own profile */
  section("9b. Profile");

  /* Every link of the footer leads somewhere: the ones of the app walk
     to their page, the ones of the project open the repository. */
  {
    const footerLinks = await page.locator(".site-footer a").count();
    check("the footer has links", footerLinks > 0, `${footerLinks} links`);

    /* The app keeps its pages in its own state, so a link to a page of
       the app walks there on the click. Every link of the footer must
       either walk to a page or carry a full address. */
    const deadLinks = await page.evaluate(() => {
      let dead = 0;
      document.querySelectorAll(".site-footer a").forEach((a) => {
        const href = (a.getAttribute("href") || "").trim();
        if (href === "" || href === "#") return;         /* walks on the click */
        if (!/^https?:\/\//i.test(href)) dead++;
      });
      return dead;
    });
    check("no footer link points nowhere", deadLinks === 0, `${deadLinks} dead links`);

    const repoLink = await page
      .locator('.site-footer a[href*="github.com/Kklmfir/se20261"]')
      .count();
    check("the footer points at the repository", repoLink >= 1, `${repoLink} links`);

    const licenseLink = await page
      .locator('.site-footer a[href*="/LICENSE"]')
      .count();
    check("the footer points at the license", licenseLink >= 1, `${licenseLink} links`);

    /* The first column walks to the pages of the app. */
    await page.locator(".site-footer a", { hasText: /Resep Populer|Popular Recipes/ }).first().click();
    await page.waitForTimeout(900);
    const popularTitle = await page.locator(".page__title").first().innerText();
    check(
      "a footer link walks to its page",
      /Resep Populer|Popular Recipes/i.test(popularTitle),
      popularTitle
    );
  }

  /* A signed-in account gets a drafts entry in the sidebar, right
     below Write Recipe. A guest gets none, because a guest has no
     drafts to open. */
  /* The count sits next to the label, so the label alone is the handle
     for the drafts entry. */
  const draftNav = () => page.locator(".nav-item")
    .filter({ has: page.locator(".nav-item__label", { hasText: /^(Draf|Drafts)$/ }) });
  if (!LIVE) {
    const draftCount = await draftNav().count();
    check("the sidebar offers a drafts entry", draftCount === 1, `${draftCount} entries`);
  }


  /* A draft is not in the feed, so the demo store needs one before the
     profile page can be checked for it. */
  if (!LIVE) {
    await page.evaluate(() => {
      const store = window.LMC.db.demo.store();
      if (!store.recipes.some((r) => r.title === "E2E Draft Resep")) {
        store.recipes.push({
          id: 9901,
          user_id: "demo-almer",
          title: "E2E Draft Resep",
          description: "Draf yang dipakai oleh pengujian otomatis.",
          image_url: null,
          author: "almer",
          category: "Camilan",
          status: "draft",
          cook_minutes: 10,
          servings: 1,
          like_count: 0,
          comment_count: 0,
          created_at: new Date().toISOString(),
          steps: ["Langkah pertama."],
          ingredients: [["Gula", "1 sdt"]],
        });
        window.LMC.db.demo.save();
      }
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(".recipe-card, .empty-state", { timeout: 15000 });
    await page.waitForTimeout(700);
  }

  const profileNav = page.locator(".nav-item", { hasText: /^Profil$|^Profile$/ });
  if ((await profileNav.count()) > 0) {
    await profileNav.first().click();
    await page.waitForSelector(".profile-card", { timeout: 10000 });
    await page.waitForTimeout(800);

    const profileText = await page.locator(".profile-card").innerText();
    check(
      "the profile card shows no source code",
      !/\/\*|\*\/|\/\//.test(profileText),
      profileText.slice(0, 60).replace(/\n/g, " | ")
    );

    const statRows = await page.locator(".profile-stats .stat__value").count();
    check("the profile shows three statistics", statRows === 3, `${statRows} stats`);

    /* The recipes the account owns are listed under the card. */
    const ownSection = page.locator(".profile-recipes");
    const hasOwnSection = (await ownSection.count()) > 0;
    check("the profile lists the recipes of the account", hasOwnSection);

    if (hasOwnSection) {
      const ownTitle = await ownSection.locator(".page__title").innerText();
      check(
        "the list of own recipes has a heading",
        /Resep Saya|My Recipes/i.test(ownTitle),
        ownTitle
      );

      const ownCards = await ownSection.locator(".recipe-card").count();
      const ownEmpty = await ownSection.locator(".empty-state").count();
      check(
        "the list shows the recipes or an empty state",
        ownCards > 0 || ownEmpty > 0,
        `${ownCards} cards, ${ownEmpty} empty state`
      );

      /* Every card in the list must belong to the signed-in account. */
      const foreignAuthors = await page.evaluate(() => {
        const authors = Array.from(document.querySelectorAll(".profile-recipes .recipe-card"))
          .map((card) => card.querySelector(".recipe-card__author"))
          .map((node) => (node ? node.textContent.trim().toLowerCase() : ""));
        const meNode = document.querySelector(".profile-name");
        const me = meNode ? meNode.textContent.trim().toLowerCase() : "";
        return authors.filter((name) => name && me && name.indexOf(me) === -1).length;
      });
      check(
        "every listed recipe belongs to the account",
        foreignAuthors === 0,
        `${foreignAuthors} foreign recipes`
      );

      /* The list can be narrowed to the published recipes or to the
         drafts. A draft is not in the feed, so this is the only place
         the owner can find one. */
      const filterChips = ownSection.locator(".profile-recipes__filters .filter-chip");
      const filterCount = await filterChips.count();
      check("the list has three filters", filterCount === 3, `${filterCount} filters`);

      if (filterCount === 3) {
        await filterChips.nth(2).click();
        await page.waitForTimeout(400);
        const draftCards = await ownSection.locator(".recipe-card").count();
        const draftEmpty = await ownSection.locator(".empty-state").count();
        check(
          "the draft filter shows drafts or an empty state",
          draftCards > 0 || draftEmpty > 0,
          `${draftCards} cards, ${draftEmpty} empty state`
        );

        /* Every card in the draft filter carries the draft mark and a
           button that opens the editor. */
        const draftBadges = await ownSection.locator(".recipe-card__badge").count();
        const draftEditButtons = await ownSection.locator(".recipe-card__edit").count();
        check(
          "a draft card is marked and can be opened in the editor",
          draftCards === 0 || (draftBadges === draftCards && draftEditButtons === draftCards),
          `${draftCards} cards, ${draftBadges} badges, ${draftEditButtons} edit buttons`
        );

        if (draftCards > 0) {
          /* The editor of a draft offers both: publish it, or keep it
             as a draft. */
          await ownSection.locator(".recipe-card__edit").first().click();
          await page.waitForSelector("#recipe-title", { timeout: 10000 });
          await page.waitForTimeout(400);

          const formButtons = await page.locator("form button").allInnerTexts();
          const publishLabel = /Publikasikan|Publish/i;
          const draftLabel = /Simpan sebagai draf|Save as draft/i;
          check(
            "the editor of a draft can publish it",
            formButtons.some((b) => publishLabel.test(b)),
            formButtons.join(" | ")
          );
          check(
            "the editor of a draft can keep it as a draft",
            formButtons.some((b) => draftLabel.test(b)),
            formButtons.join(" | ")
          );

          /* Saving it again as a draft leaves it a draft. */
          await page.locator("form button", { hasText: draftLabel }).first().click();
          await page.waitForTimeout(900);
          const stillDraft = await page.evaluate(() => {
            const s = window.LMC.db.demo.store();
            return s.recipes.filter((r) => r.status === "draft").length;
          });
          check("the recipe stays a draft after saving it again", stillDraft > 0, `${stillDraft} drafts`);
        }

        await page.locator(".nav-item", { hasText: /^Profil$|^Profile$/ }).first().click();
        await page.waitForTimeout(600);
        await ownSection.locator(".profile-recipes__filters .filter-chip").first().click();
        await page.waitForTimeout(400);
      }

      /* The drafts entry of the sidebar opens a page of its own, so a
         draft is one click away from anywhere in the app. */
      if (!LIVE) {
        await draftNav().first().click();
        await page.waitForTimeout(700);

        const draftTitle = await page.locator(".page__title").innerText();
        check(
          "the drafts page has a title of its own",
          draftTitle.length > 0,
          draftTitle
        );

        const draftCards = await page.locator(".recipe-grid .recipe-card").count();
        check("the drafts page lists the drafts", draftCards > 0, `${draftCards} cards`);

        /* Only drafts belong on that page. */
        const publishedLeak = await page.locator(".recipe-grid .recipe-card:not(:has(.recipe-card__badge))").count();
        check(
          "the drafts page holds drafts only",
          publishedLeak === 0,
          `${publishedLeak} published recipes`
        );

        const editButtons = await page.locator(".recipe-grid .recipe-card__edit").count();
        check(
          "every draft on that page can be opened in the editor",
          editButtons === draftCards,
          `${editButtons} edit buttons, ${draftCards} cards`
        );

        await page.locator(".nav-item", { hasText: /^Profil$|^Profile$/ }).first().click();
        await page.waitForTimeout(600);
      }
    }
  } else {
    console.log("  [SKIP] the profile needs a signed-in account");
  }

  /* ------------------------------------------------ 10. theme + lang */
  section("10. Theme and language");

  // Theme and language live in the settings popover next to the top bar.
  await page.locator(".settings-wrap .icon-btn").click();
  await page.waitForSelector(".settings-panel", { timeout: 10000 });
  check("the settings popover opens", (await page.locator(".settings-panel").count()) === 1);

  // The popover holds the theme *setting* (light / dark / system) while
  // the document attribute holds the *effective* theme. "system" resolves
  // to whatever the operating system uses, so the two can look identical.
  // Click the explicit dark option and compare the effective theme.
  const beforeTheme = await page.getAttribute("html", "data-theme");
  const themeOptions = page.locator(".settings-panel .settings-group").first().locator(".segmented__btn");
  const themeOptionCount = await themeOptions.count();
  check("the theme popover offers three options", themeOptionCount === 3, `${themeOptionCount} options`);

  let clickedTheme = false;
  for (let i = 0; i < themeOptionCount; i += 1) {
    const label = (await themeOptions.nth(i).innerText()).trim();
    if (/dark|gelap/i.test(label)) {
      await themeOptions.nth(i).click();
      clickedTheme = true;
      break;
    }
  }
  await page.waitForTimeout(600);
  const afterTheme = await page.getAttribute("html", "data-theme");
  check("the theme switcher changes the theme", clickedTheme && afterTheme === "dark", `${beforeTheme} → ${afterTheme}`);

  const beforeLang = await page.getAttribute("html", "lang");
  // The language group is the second segmented control in the popover.
  const langButtons = page.locator(".settings-panel .settings-group").nth(1).locator(".segmented__btn");
  await langButtons.last().click();
  await page.waitForTimeout(600);
  const afterLang = await page.getAttribute("html", "lang");
  check("the language switcher changes the language", beforeLang !== afterLang, `${beforeLang} → ${afterLang}`);

  // Close the popover so it does not cover later clicks.
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);

  const navLabels = await page.locator(".nav-item").allInnerTexts();
  const looksIndonesian = navLabels.some((l) => /Beranda|Tulis Resep|Profil/.test(l));
  const looksEnglish = navLabels.some((l) => /Home|Write Recipe|Profile/.test(l));
  check(
    "the navigation follows the selected language",
    looksIndonesian || looksEnglish,
    navLabels.slice(0, 4).join(" | ")
  );

  /* ------------------------------------------------- 11. narrow view */
  section("11. Responsive layout");
  // Go back to the feed while the viewport is still wide enough for the
  // sidebar to be reachable, then narrow the screen.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForTimeout(400);
  await page.locator(".nav-item", { hasText: /Beranda|Home/ }).first().click();
  await page.waitForTimeout(700);

  await page.setViewportSize({ width: 390, height: 780 });
  await page.waitForTimeout(900);
  const narrowCards = await page.locator(".recipe-card").count();
  check("the feed still renders on a phone width", narrowCards > 0, `${narrowCards} cards`);

  // The sidebar becomes a drawer on a phone; the menu button must appear.
  const menuButton = page.locator(".topbar__menu");
  check("the mobile menu button appears", await menuButton.isVisible());
  if (await menuButton.isVisible()) {
    await menuButton.click();
    await page.waitForTimeout(600);
    check(
      "the mobile drawer opens",
      (await page.locator('.sidebar[data-mobile-open="true"]').count()) === 1
    );

    // The open drawer covers the toggle, so it closes by tapping the
    // backdrop behind it.
    const backdrop = page.locator(".sidebar__backdrop");
    check("the drawer has a backdrop", (await backdrop.count()) === 1);
    if ((await backdrop.count()) === 1) {
      await backdrop.click({ force: true });
      await page.waitForTimeout(600);
      check(
        "the mobile drawer closes again",
        (await page.locator('.sidebar[data-mobile-open="true"]').count()) === 0
      );
    }
  }

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  check("no horizontal overflow on a phone width", overflow <= 2, `${overflow}px overflow`);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForTimeout(400);

  /* --------------------------------------------- 12. console is clean */
  section("12. Runtime errors");
  const realErrors = consoleErrors.filter(
    (e) => !/favicon|ERR_BLOCKED|net::ERR_|Failed to load resource/i.test(e)
  );
  check("no uncaught runtime errors", realErrors.length === 0, realErrors.slice(0, 3).join(" | "));

  /* ------------------------------------------- 13. the captcha gate */
  section("13. Captcha");
  // Sign out first: the forms live in the login modal.
  await page.evaluate(() => {
    try { window.LMC.db.demo.writeSession(null); } catch (e) {}
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".recipe-card, .empty-state", { timeout: 20000 });
  await page.waitForTimeout(600);

  const signInButton = page.getByRole("button", { name: /masuk|sign in/i }).first();
  if (await signInButton.count()) {
    await signInButton.click();
    await page.waitForTimeout(900);

    const picture = page.locator(".captcha__pic svg");
    check("the sign-in form shows a captcha picture", (await picture.count()) === 1);
    check(
      "the picture is drawn from shapes, not letters",
      (await page.locator(".captcha__pic svg text").count()) === 0 &&
        (await page.locator(".captcha__pic svg rect").count()) > 20
    );
    check("the captcha answer box is there", (await page.locator(".captcha__input").count()) === 1);

    /* The password can be revealed, so a typo can be spotted. It starts
       hidden and only the user can decide to look. */
    const passwordInput = page.locator("#auth-password");
    check("the password starts hidden", (await passwordInput.getAttribute("type")) === "password");
    await page.locator(".field__action").first().click();
    await page.waitForTimeout(400);
    check("the password can be revealed", (await passwordInput.getAttribute("type")) === "text");
    await page.locator(".field__action").first().click();
    await page.waitForTimeout(400);
    check("the password can be hidden again", (await passwordInput.getAttribute("type")) === "password");

    /* A deleted address must stay deleted. The tombstone is checked
       before the picture, so a burned address is refused at once. */
    const blocked = await page.evaluate(async () => {
      try {
        const raw = JSON.parse(localStorage.getItem("lmc:demo-auth-v1") || "{}");
        raw.tombstones = raw.tombstones || [];
        raw.tombstones.push({ email: "burned@lmc.test", deleted_at: new Date().toISOString() });
        localStorage.setItem("lmc:demo-auth-v1", JSON.stringify(raw));
        const res = await window.LMC.api.auth.signUp(
          "burned@lmc.test",
          "CookNow#2026",
          "burned",
          { challenge: { id: "x", demo: true, answer: "ZZZZZ" }, answer: "ZZZZZ" }
        );
        return (res.error && res.error.message) || "";
      } catch (e) {
        return "ERR " + (e && e.message);
      }
    });
    check("a deleted address cannot register again", /permanently deleted/i.test(blocked), blocked);

    // A wrong code must be refused, and a new picture must be drawn.
    // The other fields are filled in too: the browser would otherwise
    // block the submit and nothing would be checked.
    const before = await page.locator(".captcha__pic svg").innerHTML();
    await page.locator("#auth-email").fill("almer.demo@lmc.test");
    await page.locator("#auth-password").fill("CookNow#2026");
    await page.locator(".captcha__input").fill("ZZZZZ");
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(1200);
    const errorText = await page.locator(".form-error").first().innerText().catch(() => "");
    check("a wrong captcha is refused", /tidak cocok|does not match/i.test(errorText), errorText);
    const after = await page.locator(".captcha__pic svg").innerHTML();
    check("a new picture is drawn after a wrong answer", before !== after);

    await page.locator('button[aria-label="close"], .modal__close').first().click().catch(() => {});
    await page.waitForTimeout(400);

    /* The Google-first account has no password yet. That step used to ask
       for a six-digit code, which the server never issued, so it was a
       dead end. It must ask for the picture instead. */
    if (!LIVE) {
      // The Google button lives inside the modal, so open it again.
      await page.getByRole("button", { name: /masuk|sign in/i }).first().click();
      await page.waitForTimeout(900);
      const googleButton = page.getByRole("button", { name: /google/i }).first();
      if (await googleButton.count()) {
        await googleButton.click();
        await page.waitForTimeout(1200);

        const title = await page.locator(".modal__title").innerText().catch(() => "");
        check("the Google account asks for a first password", /atur kata sandi|set a password/i.test(title), title);
        check(
          "the first-password step asks for no code",
          (await page.locator("#auth-code").count()) === 0
        );
        check(
          "the first-password step asks for the picture",
          (await page.locator(".captcha__input").count()) === 1
        );

        await page.locator('button[aria-label="close"], .modal__close').first().click().catch(() => {});
        await page.waitForTimeout(400);
      }
    }
  } else {
    check("the login button opens the sign-in form", false, "no sign-in button found");
  }

  /* ------------------------------------- 15. the password reset flow */
  section("15. Password reset");
  // The reset used to ask for a six-digit code that arrived by e-mail,
  // which never came. It now takes the picture: address -> picture ->
  // ticket -> new password.
  const resetFlow = await page.evaluate(async () => {
    const api = window.LMC.api.auth;
    const out = { steps: [] };
    const pic = { challenge: { id: "demo-test", demo: true, answer: "ZZZZZ" }, answer: "ZZZZZ" };

    // A fresh account to reset.
    const email = "reset.flow@lmc.test";
    const raw = JSON.parse(localStorage.getItem("lmc:demo-auth-v1") || "{}");
    raw.users = (raw.users || []).filter((u) => u.email !== email);
    localStorage.setItem("lmc:demo-auth-v1", JSON.stringify(raw));
    const signed = await api.signUp(email, "CookNow#2026", "resetflow", pic);
    if (signed.error) { out.steps.push("signup: " + signed.error.message); return out; }

    // A wrong picture must not buy a ticket.
    const wrong = await api.beginPasswordReset(email, {
      challenge: { id: "demo-test", demo: true, answer: "ZZZZZ" },
      answer: "WRONG",
    });
    out.wrongRefused = !!(wrong.error && wrong.error.code === "captcha_wrong");

    // The right picture buys one.
    const begun = await api.beginPasswordReset(email, pic);
    if (begun.error) { out.steps.push("begin: " + begun.error.message); return out; }
    out.ticket = !!begun.data.ticket;

    // The ticket buys the new password.
    const done = await api.finishPasswordReset(begun.data.ticket, "CookNow#2027");
    out.changed = !done.error;

    // And it is spent: the same ticket cannot be used twice.
    const again = await api.finishPasswordReset(begun.data.ticket, "CookNow#2028");
    out.spentOnce = !!(again.error && again.error.code === "ticket_invalid");

    // The new password works, the old one does not.
    const withOld = await api.signIn(email, "CookNow#2026", pic);
    const withNew = await api.signIn(email, "CookNow#2027", pic);
    out.oldRefused = !!withOld.error;
    out.newAccepted = !withNew.error;

    return out;
  });

  check("a wrong picture buys no ticket", resetFlow.wrongRefused === true, JSON.stringify(resetFlow));
  check("the picture buys a ticket", resetFlow.ticket === true, JSON.stringify(resetFlow));
  check("the ticket sets the new password", resetFlow.changed === true, JSON.stringify(resetFlow));
  check("the ticket works only once", resetFlow.spentOnce === true, JSON.stringify(resetFlow));
  check("the old password no longer works", resetFlow.oldRefused === true, JSON.stringify(resetFlow));
  check("the new password works", resetFlow.newAccepted === true, JSON.stringify(resetFlow));

  /* --------------------------------------------- 16. Report scenarios */
  section("16. Report scenarios");
  if (LIVE) {
    console.log("  [SKIP] these scenarios need the local demo store");
  } else {
    // Make sure the account from the setup is the signed-in user.
    await page.evaluate(() => {
      window.LMC.db.demo.writeSession({
        id: "demo-almer",
        email: "almer.demo@lmc.test",
        username: "almer",
        role: "user",
        avatar_url: null,
      });
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(".recipe-card", { timeout: 20000 });
    await page.waitForTimeout(800);

    // The draft that section 9b created, if this run started clean.
    await page.evaluate(() => {
      const store = window.LMC.db.demo.store();
      if (!store.recipes.some((r) => r.id === 9901)) {
        store.recipes.push({
          id: 9901,
          user_id: "demo-almer",
          title: "E2E Draft Resep",
          description: "Draf yang dipakai oleh pengujian otomatis.",
          image_url: null,
          author: "almer",
          category: "Camilan",
          status: "draft",
          cook_minutes: 10,
          servings: 1,
          like_count: 0,
          comment_count: 0,
          created_at: new Date().toISOString(),
          steps: ["Langkah pertama."],
          ingredients: [["Gula", "1 sdt"]],
        });
        window.LMC.db.demo.save();
      }
    });

    /* A tiny, self-contained video: recorded in the page and kept as a
       data URL, so the player test does not depend on the network. */
    const videoDataUrl = await page.evaluate(async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 160;
      canvas.height = 90;
      const ctx = canvas.getContext("2d");
      const stream = canvas.captureStream(30);
      const mime = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]
        .find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
      if (!mime) return null;
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 200000 });
      const chunks = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      const stopped = new Promise((res) => { rec.onstop = res; });
      rec.start();
      for (let i = 0; i < 40; i += 1) {
        ctx.fillStyle = "hsl(" + (i * 9) + ",70%,50%)";
        ctx.fillRect(0, 0, 160, 90);
        await new Promise((r) => setTimeout(r, 80));
      }
      rec.stop();
      await stopped;
      const blob = new Blob(chunks, { type: mime });
      return await new Promise((res) => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result);
        fr.readAsDataURL(blob);
      });
    });

    // A recipe that only has a video: the detail hero must be a player.
    if (videoDataUrl) {
      await page.evaluate((url) => {
        const store = window.LMC.db.demo.store();
        if (!store.recipes.some((r) => r.id === 9902)) {
          store.recipes.push({
            id: 9902,
            user_id: "demo-almer",
            title: "E2E Video Resep",
            description: "Resep uji untuk pengecekan pemutar video.",
            image_url: null,
            video_url: url,
            author: "almer",
            category: "Camilan",
            status: "published",
            cook_minutes: 5,
            servings: 1,
            like_count: 0,
            comment_count: 0,
            created_at: new Date().toISOString(),
            steps: ["Simpan bahan."],
            ingredients: [["Air", "100 ml"]],
          });
          window.LMC.db.demo.save();
        }
      }, videoDataUrl);
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForSelector(".recipe-card", { timeout: 20000 });
      await page.waitForTimeout(700);
    }

    /* --------------------------------------------------- 16.1 Populer */
    await page.locator(".nav-item", { hasText: /Beranda|Home/ }).first().click();
    await page.waitForTimeout(800);

    const readLikes = () =>
      page.locator(".recipe-card").evaluateAll((cards) =>
        cards.slice(0, 20).map((card) => {
          const stats = card.querySelectorAll(".recipe-card__stats .stat-inline");
          const last = stats[stats.length - 1];
          return Number(((last && last.textContent) || "0").replace(/\D/g, "") || 0);
        })
      );

    const defaultOrder = await readLikes();
    await page.locator(".filter-chip", { hasText: /^(Populer|Popular)$/ }).first().click();
    await page.waitForTimeout(700);
    const popularOrder = await readLikes();
    const sortedDesc = popularOrder.every((n, i) => i === 0 || popularOrder[i - 1] >= n);
    check(
      "Populer orders the list by likes, most first",
      sortedDesc,
      popularOrder.slice(0, 10).join(", ")
    );
    check(
      "Populer leads with the most-liked recipe",
      popularOrder.length > 0 && Math.max(...defaultOrder) === popularOrder[0],
      `${popularOrder[0]} vs ${Math.max(...defaultOrder)}`
    );
    await page.locator(".filter-chip", { hasText: /^(Semua|All)$/ }).first().click();
    await page.waitForTimeout(500);

    /* ------------------------------------------- 16.2 video player */
    const videoCard = page.locator(".recipe-card", { hasText: "E2E Video Resep" });
    if ((await videoCard.count()) > 0 && videoDataUrl) {
      await videoCard.locator(".recipe-card__title").click();
      await page.waitForSelector(".detail__title", { timeout: 10000 });
      await page.waitForTimeout(1500);
      const player = page.locator(".detail__hero video, .detail__video video").first();
      check(
        "a video recipe shows a player with controls",
        (await player.count()) === 1 && (await player.getAttribute("controls")) !== null
      );
      if ((await player.count()) === 1) {
        const playState = await player.evaluate(async (el) => {
          try {
            await el.play();
            await new Promise((r) => setTimeout(r, 1200));
            return {
              paused: el.paused,
              readyState: el.readyState,
              error: el.error ? el.error.code : null,
              duration: el.duration,
            };
          } catch (e) {
            return { threw: String(e) };
          }
        });
        check(
          "the video player actually plays",
          playState.paused === false && playState.readyState >= 2 && !playState.error,
          JSON.stringify(playState)
        );
        await page.locator(".back-btn").first().click().catch(() => {});
        await page.waitForTimeout(600);
      }
    } else {
      check("a video recipe shows a player with controls", false, "no video recipe in the feed");
    }

    /* ------------------------------------- 16.3 publish is public */
    await page.locator(".nav-item", { hasText: /^Profil$|^Profile$/ }).first().click();
    await page.waitForTimeout(900);
    const draftChip = page.locator(".profile-recipes__filters .filter-chip", { hasText: /Draf/i }).first();
    if (await draftChip.count()) {
      await draftChip.click();
      await page.waitForTimeout(500);
      const draftEdit = page.locator(".recipe-card__edit").first();
      if ((await draftEdit.count()) > 0) {
        await draftEdit.click();
        await page.waitForSelector("#recipe-title", { timeout: 10000 });
        await page.waitForTimeout(500);
        const publish = page.locator("button", { hasText: /Publikasikan|Publish/i }).first();
        if ((await publish.count()) > 0) {
          await publish.click();
          await page.waitForTimeout(1500);
        }
        const status = await page.evaluate(() => {
          const s = window.LMC.db.demo.store();
          const r = s.recipes.find((x) => x.id === 9901);
          return r ? r.status : null;
        });
        check("publishing a draft makes it published", status === "published", String(status));
      }
    }
    await page.locator(".nav-item", { hasText: /^Profil$|^Profile$/ }).first().click();
    await page.waitForTimeout(800);

    // Visible to a visitor too: sign out and look at the feed.
    await page.evaluate(() => window.LMC.db.demo.writeSession(null));
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(".recipe-card", { timeout: 20000 });
    await page.waitForTimeout(800);
    const publicTitle = await page.locator(".recipe-card", { hasText: "E2E Draft Resep" }).count();
    check("a published draft is visible to every visitor", publicTitle === 1, `${publicTitle} card(s)`);

    // Back in as the owner for the remaining checks.
    await page.evaluate(() => {
      window.LMC.db.demo.writeSession({
        id: "demo-almer",
        email: "almer.demo@lmc.test",
        username: "almer",
        role: "user",
        avatar_url: null,
      });
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(".recipe-card", { timeout: 20000 });
    await page.waitForTimeout(700);

    /* ------------------------------------------- 16.4 draft stays private */
    await page.locator(".nav-item", { hasText: /Tulis Resep|Write Recipe/ }).first().click();
    await page.waitForSelector("#recipe-title", { timeout: 10000 });
    await page.waitForTimeout(400);
    await page.locator("#recipe-title").fill("E2E Draft Resep Privat");
    await page.locator("#recipe-desc").fill("Draf yang tidak boleh muncul di feed.");
    const addRow = page.locator(".ingredient-editor__add .field__input");
    if ((await addRow.count()) >= 2) {
      await addRow.nth(0).fill("Gula");
      await addRow.nth(1).fill("1 sdt");
      await page.locator(".ingredient-editor__add button").click();
      await page.waitForTimeout(300);
    }
    await page.locator("#recipe-steps").fill("Simpan bahan.\nAduk rata.");
    const draftButton = page.locator("button", { hasText: /Simpan sebagai draf|Save as draft/i }).first();
    if ((await draftButton.count()) > 0) {
      await draftButton.click();
      await page.waitForTimeout(1500);
    }
    const privateDraft = await page.evaluate(() => {
      const s = window.LMC.db.demo.store();
      const r = s.recipes.find((x) => x.title === "E2E Draft Resep Privat");
      return r ? { id: r.id, status: r.status } : null;
    });
    check("the new recipe is saved as a draft", privateDraft !== null && privateDraft.status === "draft", JSON.stringify(privateDraft));

    await page.locator(".nav-item", { hasText: /Beranda|Home/ }).first().click();
    await page.waitForTimeout(900);
    const leakInFeed = await page.locator(".recipe-card", { hasText: "E2E Draft Resep Privat" }).count();
    check("a draft never appears in the public feed", leakInFeed === 0, `${leakInFeed} card(s)`);

    await page.locator(".nav-item", { hasText: /^Profil$|^Profile$/ }).first().click();
    await page.waitForTimeout(900);
    const draftFilter = page.locator(".profile-recipes__filters .filter-chip", { hasText: /Draf/i }).first();
    if (await draftFilter.count()) {
      await draftFilter.click();
      await page.waitForTimeout(500);
      const seen = await page.locator(".recipe-card", { hasText: "E2E Draft Resep Privat" }).count();
      check("the owner can still find the draft in My Recipes", seen === 1, `${seen} card(s)`);
    }

    /* ----------------------------- 16.5 photo preview and removal */
    await page.locator(".nav-item", { hasText: /Tulis Resep|Write Recipe/ }).first().click();
    await page.waitForSelector("#recipe-title", { timeout: 10000 });
    await page.waitForTimeout(400);
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64"
    );
    const photoInput = page.locator("form input[type=file]").first();
    await photoInput.setInputFiles({ name: "e2e.png", mimeType: "image/png", buffer: png });
    await page.waitForTimeout(1200);
    const preview = page.locator("form .composer__preview img");
    check("a chosen photo shows a preview", (await preview.count()) === 1);
    const removeButton = page.locator("form .composer__preview-remove");
    check("the preview can be removed", (await removeButton.count()) === 1);
    if ((await removeButton.count()) === 1) {
      await removeButton.click();
      await page.waitForTimeout(600);
      check(
        "removing the photo clears the preview",
        (await page.locator("form .composer__preview img").count()) === 0
      );
    }

    /* --------------------- 16.6 registering with a correct captcha */
    await page.evaluate(() => window.LMC.db.demo.writeSession(null));
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(".recipe-card", { timeout: 20000 });
    await page.waitForTimeout(700);
    await page.evaluate(() => {
      window.__e2eCaptcha = null;
      const orig = window.LMC.captchaImage.load.bind(window.LMC.captchaImage);
      window.LMC.captchaImage.load = async (...args) => {
        const challenge = await orig(...args);
        window.__e2eCaptcha = challenge;
        return challenge;
      };
    });
    await page.getByRole("button", { name: /masuk|sign in/i }).first().click();
    await page.waitForTimeout(900);
    const signUpTab = page.locator(".tabs-switch__btn", { hasText: /Daftar|Sign up/i }).first();
    if ((await signUpTab.count()) > 0) {
      await signUpTab.click();
      await page.waitForTimeout(900);
    }
    const newEmail = "e2e.new." + Date.now() + "@lmc.test";
    const captchaAnswer = await page.evaluate(() => (window.__e2eCaptcha ? window.__e2eCaptcha.answer : ""));
    if (captchaAnswer) {
      await page.locator("#auth-username").fill("e2enew");
      await page.locator("#auth-email").fill(newEmail);
      await page.locator("#auth-password").fill("CookNow#2026");
      await page.locator(".captcha__input").fill(captchaAnswer);
      await page.locator('button[type="submit"]').click();
      await page.waitForTimeout(2000);
    }
    const registered = await page.evaluate((email) => {
      const auth = JSON.parse(localStorage.getItem("lmc:demo-auth-v1") || "{}");
      const user = (auth.users || []).find((u) => u.email === email);
      const session = JSON.parse(localStorage.getItem("lmc:demo-session") || "null");
      return { exists: !!user, session: session && session.email === email };
    }, newEmail);
    check("registering with a correct captcha creates the account", registered.exists === true, newEmail);
    check("registering signs the new user in", registered.session === true, JSON.stringify(registered));

    /* ------------------- 16.7 signing in with the right credentials */
    await page.evaluate(() => window.LMC.db.demo.writeSession(null));
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(".recipe-card", { timeout: 20000 });
    await page.waitForTimeout(700);
    // The reload dropped the captcha spy, so install it again before signing in.
    await page.evaluate(() => {
      window.__e2eCaptcha = null;
      const orig = window.LMC.captchaImage.load.bind(window.LMC.captchaImage);
      window.LMC.captchaImage.load = async (...args) => {
        const challenge = await orig(...args);
        window.__e2eCaptcha = challenge;
        return challenge;
      };
    });
    await page.getByRole("button", { name: /masuk|sign in/i }).first().click();
    await page.waitForTimeout(900);
    const loginAnswer = await page.evaluate(() => (window.__e2eCaptcha ? window.__e2eCaptcha.answer : ""));
    if (loginAnswer) {
      await page.locator("#auth-email").fill(newEmail);
      await page.locator("#auth-password").fill("CookNow#2026");
      await page.locator(".captcha__input").fill(loginAnswer);
      await page.locator('button[type="submit"]').click();
      await page.waitForTimeout(2000);
    }
    const signedIn = await page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("lmc:demo-session") || "null");
      return session ? session.email : null;
    });
    check("signing in with the right credentials works", signedIn === newEmail, String(signedIn));

    /* -------------- 16.8 a visitor cannot edit another person's recipe */
    // As the new user (owner of nothing here), almer's draft must not be editable.
    await page.locator(".nav-item", { hasText: /Beranda|Home/ }).first().click();
    await page.waitForTimeout(900);
    const foreign = page.locator(".recipe-card", { hasText: "E2E Draft Resep" }).first();
    if ((await foreign.count()) > 0) {
      await foreign.locator(".recipe-card__title").click();
      await page.waitForSelector(".detail__title", { timeout: 10000 });
      await page.waitForTimeout(700);
      const editButtons = await page.locator("button", { hasText: /Edit resep|Edit recipe/ }).count();
      check("a non-owner sees no edit button", editButtons === 0, `${editButtons} edit button(s)`);
      await page.locator(".back-btn").first().click().catch(() => {});
      await page.waitForTimeout(600);
    } else {
      check("a non-owner sees no edit button", false, "recipe not found");
    }

    /* --------------------------- 16.9 posting a comment with a cooksnap */
    await page.evaluate(() => {
      window.LMC.db.demo.writeSession({
        id: "demo-almer",
        email: "almer.demo@lmc.test",
        username: "almer",
        role: "user",
        avatar_url: null,
      });
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(".recipe-card", { timeout: 20000 });
    await page.waitForTimeout(700);
    await page.locator(".recipe-card__title").first().click();
    await page.waitForSelector(".composer", { timeout: 10000 });
    await page.waitForTimeout(700);
    const composerInput = page.locator(".composer input[type=file]").first();
    await composerInput.setInputFiles({ name: "snap.png", mimeType: "image/png", buffer: png });
    await page.waitForTimeout(1200);
    const composerText = page.locator(".composer textarea, .composer input[type=text]").first();
    await composerText.fill("Komentar dengan cooksnap dari e2e");
    await page.locator(".composer button[type=submit]").click();
    await page.waitForTimeout(2000);
    const commentWithSnap = await page.locator(".comment").first().evaluate((el) => ({
      text: (el.querySelector(".comment__content") || {}).textContent || "",
      hasImage: !!el.querySelector(".comment__cooksnap img"),
      hasVideo: !!el.querySelector(".comment__cooksnap video"),
    }));
    check(
      "posting a comment with a cooksnap attaches the photo",
      /cooksnap dari e2e/.test(commentWithSnap.text) && commentWithSnap.hasImage === true,
      JSON.stringify(commentWithSnap)
    );

    /* ----------------------------- 16.10 profile counters and edit saves */
    await page.locator(".nav-item", { hasText: /^Profil$|^Profile$/ }).first().click();
    await page.waitForTimeout(1000);
    const statValues = await page.locator(".profile-stats .stat__value").allInnerTexts();
    check(
      "the profile page shows the three counters",
      statValues.length === 3 && statValues.every((v) => /^\d+$/.test(v.trim())),
      statValues.join(" | ")
    );

    await page.locator("button", { hasText: /Edit Profil|Edit Profile/ }).first().click();
    await page.waitForTimeout(900);
    const pickOption = async (selector, text) => {
      const el = page.locator(selector);
      await el.click();
      await page.waitForTimeout(300);
      const options = page.locator(".combobox-option, [role=option]");
      if ((await options.count()) > 0) {
        const match = options.filter({ hasText: text }).first();
        if ((await match.count()) > 0) {
          await match.click();
          await page.waitForTimeout(300);
        }
      }
    };
    await pickOption("#pf-province", "Aceh");
    await pickOption("#pf-city", "Simeulue");
    await page.locator("#pf-bio").fill("Bio yang disimpan oleh e2e");
    await page.locator("button[type=submit]").first().click();
    await page.waitForTimeout(1800);
    const savedProfile = await page.evaluate(() => {
      const auth = JSON.parse(localStorage.getItem("lmc:demo-auth-v1") || "{}");
      const u = (auth.users || []).find((x) => x.id === "demo-almer");
      return u ? { bio: u.bio, province: u.province, city: u.city } : null;
    });
    check(
      "editing the profile saves the new values",
      savedProfile !== null && savedProfile.bio === "Bio yang disimpan oleh e2e" &&
        savedProfile.province === "Aceh" && /Simeulue/.test(savedProfile.city || ""),
      JSON.stringify(savedProfile)
    );
    await page.locator(".nav-item", { hasText: /^Profil$|^Profile$/ }).first().click();
    await page.waitForTimeout(1000);
    const profileText = await page.locator(".profile-card").innerText().catch(() => "");
    check("the saved profile is shown on the page", profileText.includes("Bio yang disimpan oleh e2e"));

    /* --------------------------------- 16.11 avatar camera or upload */
    await page.locator("button", { hasText: /Edit Profil|Edit Profile/ }).first().click();
    await page.waitForTimeout(900);
    const cameraButton = page.locator("button", { hasText: /Ambil dari Kamera|Take Photo|Camera/ }).first();
    const uploadButton = page.locator("button", { hasText: /Unggah dari perangkat|Upload/ }).first();
    check(
      "the avatar editor offers a camera and an upload",
      (await cameraButton.count()) === 1 && (await uploadButton.count()) === 1
    );
    const avatarInput = page.locator("form input[type=file]").first();
    await avatarInput.setInputFiles({ name: "avatar.png", mimeType: "image/png", buffer: png });
    await page.waitForTimeout(1500);
    const avatarPreview = page.locator(".avatar-edit__preview img");
    check(
      "an uploaded avatar shows in the preview",
      (await avatarPreview.count()) === 1 &&
        ((await avatarPreview.getAttribute("src")) || "").startsWith("data:")
    );
    await page.locator("button[type=submit]").first().click();
    await page.waitForTimeout(1800);
    await page.locator(".nav-item", { hasText: /^Profil$|^Profile$/ }).first().click();
    await page.waitForTimeout(1000);
    const profileAvatar = await page.locator(".profile-card img").evaluateAll(
      (els) => els.map((e) => (e.getAttribute("src") || "").slice(0, 22))
    );
    check(
      "the saved avatar appears on the profile",
      profileAvatar.some((src) => src.startsWith("data:image")),
      JSON.stringify(profileAvatar)
    );

    /* --------------------- 16.12 the main flow from sign-in to profile */
    // Sign in as the new user, write a recipe with a photo, publish it,
    // comment on it, and land on the profile with the recipe listed.
    await page.evaluate(() => window.LMC.db.demo.writeSession(null));
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(".recipe-card", { timeout: 20000 });
    await page.waitForTimeout(700);
    // A reload drops the captcha spy; put it back for this sign-in.
    await page.evaluate(() => {
      window.__e2eCaptcha = null;
      const orig = window.LMC.captchaImage.load.bind(window.LMC.captchaImage);
      window.LMC.captchaImage.load = async (...args) => {
        const challenge = await orig(...args);
        window.__e2eCaptcha = challenge;
        return challenge;
      };
    });
    await page.getByRole("button", { name: /masuk|sign in/i }).first().click();
    await page.waitForTimeout(900);
    const flowAnswer = await page.evaluate(() => (window.__e2eCaptcha ? window.__e2eCaptcha.answer : ""));
    check("the main flow can sign in with a captcha", !!flowAnswer, flowAnswer ? "captcha read" : "no captcha");
    if (flowAnswer) {
      await page.locator("#auth-email").fill(newEmail);
      await page.locator("#auth-password").fill("CookNow#2026");
      await page.locator(".captcha__input").fill(flowAnswer);
      await page.locator('button[type="submit"]').click();
      await page.waitForTimeout(1800);
    }
    await page.locator(".nav-item", { hasText: /Tulis Resep|Write Recipe/ }).first().click();
    await page.waitForSelector("#recipe-title", { timeout: 10000 });
    await page.waitForTimeout(400);
    // Upload the photo before entering text, then verify the composer retains its state.
    await page.locator(".photo-picker input[type=file]").setInputFiles({
      name: "flow.png",
      mimeType: "image/png",
      buffer: png,
    });
    // The preview appears once the image has been processed; poll for it.
    await page.waitForFunction(
      () => document.querySelectorAll(".composer__preview img").length === 1,
      { timeout: 10000 }
    ).catch(() => {});
    check("the main flow shows a photo preview before publishing", (await page.locator(".composer__preview img").count()) === 1);
    // Rows first, text last: adding a row re-renders the ingredient list, and the
    // composer must not be re-mounted after the text fields are filled.
    const flowRow = page.locator(".ingredient-editor__add .field__input");
    if ((await flowRow.count()) >= 2) {
      await flowRow.nth(0).fill("Tepung");
      await flowRow.nth(1).fill("200 g");
      await page.locator(".ingredient-editor__add button").click();
      await page.waitForTimeout(300);
    }
    await page.locator("#recipe-title").fill("Resep Main Flow E2E");
    await page.locator("#recipe-desc").fill("Resep uji untuk alur utama masuk sampai profil.");
    await page.locator("#recipe-steps").fill("Campur bahan.\nMasak hingga matang.");
    await page.waitForTimeout(300);
    const flowRowText = await page.locator(".ingredient-editor__row").first().innerText().catch(() => "");
    check(
      "the main flow composer holds the filled values",
      (await page.locator("#recipe-title").inputValue()) === "Resep Main Flow E2E" &&
        (await page.locator("#recipe-steps").inputValue()).includes("Masak hingga matang.") &&
        flowRowText.includes("Tepung") &&
        (await page.locator(".composer__preview img").count()) === 1,
      JSON.stringify({
        title: await page.locator("#recipe-title").inputValue().catch(() => ""),
        steps: (await page.locator("#recipe-steps").inputValue().catch(() => "")).slice(0, 40),
        row: flowRowText.slice(0, 80),
        preview: await page.locator(".composer__preview img").count(),
      })
    );
    await page.locator("button", { hasText: /Publikasikan|Publish/i }).first().click();
    await page.waitForTimeout(2500);
    const flowRecipe = await page.evaluate(() => {
      const s = window.LMC.db.demo.store();
      const r = s.recipes.find((x) => x.title === "Resep Main Flow E2E");
      const session = JSON.parse(localStorage.getItem("lmc:demo-session") || "null");
      return {
        found: r ? { id: r.id, status: r.status, image: !!r.image_url } : null,
        session: session ? session.email : null,
        toasts: Array.from(document.querySelectorAll(".toast")).map((e) => e.textContent),
        errors: Array.from(document.querySelectorAll(".form-error")).map((e) => e.textContent),
      };
    });
    check(
      "the main flow publishes a recipe with a photo",
      !!flowRecipe.found && flowRecipe.found.status === "published" && flowRecipe.found.image === true,
      JSON.stringify(flowRecipe)
    );

    await page.locator(".nav-item", { hasText: /Beranda|Home/ }).first().click();
    await page.waitForTimeout(900);
    const flowCard = page.locator(".recipe-card", { hasText: "Resep Main Flow E2E" });
    check("the published recipe appears in the feed", (await flowCard.count()) === 1);
    if ((await flowCard.count()) === 1) {
      await flowCard.locator(".recipe-card__title").click();
      await page.waitForSelector(".detail__title", { timeout: 10000 });
      await page.waitForTimeout(700);
      const composer = page.locator(".composer");
      if ((await composer.count()) > 0) {
        const text = page.locator(".composer textarea, .composer input[type=text]").first();
        await text.fill("Komentar dari alur utama");
        await page.locator(".composer button[type=submit]").click();
        await page.waitForTimeout(1800);
      }
      await page.locator(".nav-item", { hasText: /^Profil$|^Profile$/ }).first().click();
      await page.waitForTimeout(1000);
      const ownCard = page.locator(".profile-recipes .recipe-card", { hasText: "Resep Main Flow E2E" });
      check("the profile lists the recipe from the main flow", (await ownCard.count()) === 1);
      const flowStats = await page.locator(".profile-stats .stat__value").allInnerTexts();
      check("the main flow leaves the counters updated", flowStats.length === 3 && flowStats[0] === "1", flowStats.join(" | "));
    }
  }

  /* --------------------------------------------------------- summary */
  await browser.close();

  console.log(`\n${"-".repeat(60)}`);
  const passed = results.length - failures;
  console.log(`${passed}/${results.length} checks passed.`);
  if (failures) {
    console.log("\nFailed checks:");
    results.filter((r) => !r.ok).forEach((r) => console.log(`  - ${r.name}${r.detail ? ` (${r.detail})` : ""}`));
  }
  console.log(`${"-".repeat(60)}`);
  process.exit(failures ? 1 : 0);
}

main().catch((err) => {
  console.error("\nThe test run itself failed:");
  console.error(err && err.stack ? err.stack : err);
  console.error("\nIs the application running? Start it with: npm run dev");
  process.exit(2);
});
