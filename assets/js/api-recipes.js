/* ============================================================
   Let Me Cook — recipes API (list, create, update, like, bookmark)
   Dual-mode: Supabase queries or the demo store.

   Recipe content is split across three places:
     - public.recipes            : title, description, media, category, steps
     - public.ingredients        : the shared ingredient vocabulary
     - public.recipe_ingredients : which recipe uses which ingredient, how much

   The API always returns one flat shape, so the UI never has to know
   whether it reads live or demo data:
     {
       id, user_id, title, description, image_url, video_url,
       status, cook_minutes, servings, category, steps,
       ingredients: [{ name, quantity }],
       author, avatar_url, likes, comments, created_at
     }
   ============================================================ */
(function () {
  "use strict";

  var db = window.LMC.db;
  var client = db.client;

  function delay(ms) {
    return new Promise(function (r) { setTimeout(r, ms || 200); });
  }

  /* Demo recipes store ingredients as [name, quantity] pairs. Live recipes
     keep them in the junction table. Both reach the UI as objects. */
  function normaliseIngredients(raw) {
    if (!raw || !Array.isArray(raw)) return [];
    return raw
      .map(function (item) {
        if (Array.isArray(item)) {
          return { name: String(item[0] || "").trim(), quantity: String(item[1] || "").trim() };
        }
        if (item && typeof item === "object") {
          return {
            name: String(item.name || "").trim(),
            quantity: String(item.quantity || item.ingredient || "").trim(),
          };
        }
        return null;
      })
      .filter(function (item) { return item && item.name; });
  }

  /* ------------------------------------------------------- demo list */
  function demoList() {
    var s = db.demo.store();
    return s.recipes
      .filter(function (r) { return r.status === "published"; })
      .slice()
      .sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); })
      .map(function (r) {
        return Object.assign({}, r, {
          likes: r.like_count || 0,
          comments: r.comment_count || 0,
          ingredients: normaliseIngredients(r.ingredients),
        });
      });
  }

  /* ------------------------------------------------------- live list */
  /** Loads the ingredient rows for a set of recipes in one query. */
  async function loadIngredients(recipeIds) {
    if (!recipeIds.length) return { data: {}, error: null };

    var res = await client
      .from("recipe_ingredients")
      .select("recipe_id, quantity, ingredient_id, ingredients(name)")
      .in("recipe_id", recipeIds);

    if (res.error) return { data: {}, error: res.error };

    var byRecipe = {};
    (res.data || []).forEach(function (row) {
      var name = row.ingredients ? row.ingredients.name : "";
      if (!name) return;
      if (!byRecipe[row.recipe_id]) byRecipe[row.recipe_id] = [];
      byRecipe[row.recipe_id].push({ name: name, quantity: row.quantity || "" });
    });

    return { data: byRecipe, error: null };
  }

  /** Turns a database row into the flat shape the UI expects. */
  function toRecipe(row, ingredients) {
    return {
      id: row.id,
      user_id: row.user_id,
      title: row.title,
      description: row.description,
      image_url: row.image_url,
      video_url: row.video_url || null,
      status: row.status,
      cook_minutes: row.cook_minutes,
      servings: row.servings,
      category: row.category || null,
      steps: row.steps || [],
      ingredients: (ingredients && ingredients[row.id]) || [],
      author: row.profiles ? row.profiles.username : "—",
      avatar_url: row.profiles ? row.profiles.avatar_url : null,
      likes: row.like_count || 0,
      comments: row.comment_count || 0,
      created_at: row.created_at,
    };
  }

  var RECIPE_FIELDS =
    "id, title, description, image_url, video_url, status, cook_minutes, servings," +
    " category, steps, like_count, comment_count, created_at, user_id," +
    " profiles!recipes_user_id_fkey(username, avatar_url)";

  async function list() {
    if (db.isDemo) {
      await delay();
      return { data: demoList(), error: null };
    }

    var res = await client
      .from("recipes")
      .select(RECIPE_FIELDS)
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(60);

    if (res.error) return { data: [], error: res.error };

    var rows = res.data || [];
    var ing = await loadIngredients(rows.map(function (r) { return r.id; }));

    return { data: rows.map(function (row) { return toRecipe(row, ing.data); }), error: null };
  }

  /**
   * The recipes one account owns, drafts included. The read policy gives
   * a draft only to its owner, so this list is the way the profile page
   * reaches a recipe that is not in the feed.
   */
  async function myRecipes(userId) {
    if (db.isDemo) {
      await delay();
      var s = db.demo.store();
      var mine = s.recipes
        .filter(function (r) { return String(r.user_id) === String(userId); })
        .sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); })
        .map(function (r) {
          return Object.assign({}, r, {
            likes: r.like_count || 0,
            comments: r.comment_count || 0,
            ingredients: normaliseIngredients(r.ingredients),
          });
        });
      return { data: mine, error: null };
    }

    var res = await client
      .from("recipes")
      .select(RECIPE_FIELDS)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(60);

    if (res.error) return { data: [], error: res.error };

    var rows = res.data || [];
    var ing = await loadIngredients(rows.map(function (r) { return r.id; }));

    return { data: rows.map(function (row) { return toRecipe(row, ing.data); }), error: null };
  }

  /* --------------------------------------------- ingredient vocabulary */
  /** The shared ingredient vocabulary, for the picker and the filter. */
  async function ingredientNames() {
    if (db.isDemo) {
      var s = db.demo.store();
      var seen = {};
      s.recipes.forEach(function (r) {
        normaliseIngredients(r.ingredients).forEach(function (i) { seen[i.name] = true; });
      });
      return { data: Object.keys(seen).sort(), error: null };
    }

    var res = await client.from("ingredients").select("name").order("name");
    if (res.error) return { data: [], error: res.error };
    return {
      data: (res.data || []).map(function (r) { return r.name; }).filter(Boolean),
      error: null,
    };
  }

  /**
   * Links a recipe to its ingredients, creating vocabulary entries that do
   * not exist yet. Expects: [{ name, quantity }]
   */
  async function linkIngredients(recipeId, items) {
    var clean = normaliseIngredients(items);
    if (!recipeId || !clean.length) return { error: null };

    var names = clean.map(function (i) { return i.name; });
    var unique = names.filter(function (n, i) { return names.indexOf(n) === i; });

    var existing = await client.from("ingredients").select("id,name").in("name", unique);
    if (existing.error) return { error: existing.error };

    var ids = {};
    (existing.data || []).forEach(function (row) { ids[row.name] = row.id; });

    var missing = unique.filter(function (n) { return !ids[n]; });
    if (missing.length) {
      var ins = await client
        .from("ingredients")
        .insert(missing.map(function (n) { return { name: n }; }))
        .select("id,name");
      if (ins.error) return { error: ins.error };
      (ins.data || []).forEach(function (row) { ids[row.name] = row.id; });
    }

    var rows = clean.map(function (item) {
      return {
        recipe_id: recipeId,
        ingredient_id: ids[item.name],
        quantity: item.quantity || "1",
      };
    }).filter(function (row) { return row.ingredient_id; });

    if (!rows.length) return { error: null };

    var link = await client.from("recipe_ingredients").insert(rows);
    return { error: link.error };
  }

  /* ------------------------------------------------------- create */
  async function create(payload) {
    if (db.isDemo) {
      await delay();
      var s = db.demo.store();
      var session = db.demo.readSession();
      var row = {
        id: Date.now(),
        user_id: session ? session.id : "demo-anon",
        title: payload.title,
        description: payload.description,
        image_url: payload.image_url ||
          "https://images.unsplash.com/photo-1556909212-d5b604d0c90d?auto=format&fit=crop&q=80&w=900",
        video_url: payload.video_url || null,
        status: payload.status || "published",
        cook_minutes: payload.cook_minutes || 0,
        servings: payload.servings || null,
        category: payload.category || null,
        steps: payload.steps || [],
        ingredients: normaliseIngredients(payload.ingredients),
        author: session ? session.username : "Kamu",
        like_count: 0,
        comment_count: 0,
        created_at: new Date().toISOString(),
      };
      s.recipes.unshift(row);
      db.demo.save();
      if (row.status !== "published") return { data: row, error: null, draft: true };
      return { data: row, error: null };
    }

    var userRes = await client.auth.getUser();
    var user = userRes.data ? userRes.data.user : null;
    if (!user) return { data: null, error: { message: "Not signed in." } };

    var res = await client
      .from("recipes")
      .insert({
        user_id: user.id,
        title: payload.title,
        description: payload.description,
        image_url: payload.image_url,
        video_url: payload.video_url || null,
        status: payload.status || "published",
        cook_minutes: payload.cook_minutes || 0,
        servings: payload.servings || null,
        category: payload.category || null,
        steps: payload.steps || [],
      })
      .select("id")
      .single();

    if (res.error) return res;

    var link = await linkIngredients(res.data.id, payload.ingredients);
    if (link.error) return { data: res.data, error: link.error };

    return { data: res.data, error: null };
  }

  /* ------------------------------------------------------- update */
  /** Updates a recipe owned by the caller. Same field set as create(). */
  async function update(recipeId, payload) {
    if (db.isDemo) {
      await delay();
      var s = db.demo.store();
      var target = s.recipes.find(function (r) { return String(r.id) === String(recipeId); });
      if (!target) return { data: null, error: { message: "Recipe not found." } };

      if (payload.title != null) target.title = payload.title;
      if (payload.description != null) target.description = payload.description;
      if (payload.image_url !== undefined) target.image_url = payload.image_url || null;
      if (payload.video_url !== undefined) target.video_url = payload.video_url || null;
      if (payload.status != null) target.status = payload.status;
      if (payload.cook_minutes != null) target.cook_minutes = Number(payload.cook_minutes) || 0;
      if (payload.servings !== undefined) target.servings = payload.servings;
      if (payload.category !== undefined) target.category = payload.category || null;
      if (payload.steps !== undefined) target.steps = payload.steps || [];
      if (payload.ingredients !== undefined) target.ingredients = normaliseIngredients(payload.ingredients);

      db.demo.save();
      return { data: target, error: null };
    }

    var userRes = await client.auth.getUser();
    var user = userRes.data ? userRes.data.user : null;
    if (!user) return { data: null, error: { message: "Not signed in." } };

    var patch = {};
    if (payload.title != null) patch.title = payload.title;
    if (payload.description != null) patch.description = payload.description;
    if (payload.image_url !== undefined) patch.image_url = payload.image_url || null;
    if (payload.video_url !== undefined) patch.video_url = payload.video_url || null;
    if (payload.status != null) patch.status = payload.status;
    if (payload.cook_minutes != null) patch.cook_minutes = Number(payload.cook_minutes) || 0;
    if (payload.servings !== undefined) patch.servings = payload.servings;
    if (payload.category !== undefined) patch.category = payload.category || null;
    if (payload.steps !== undefined) patch.steps = payload.steps || [];

    var res = await client.from("recipes").update(patch).eq("id", recipeId).select().single();
    if (res.error) return res;

    if (payload.ingredients !== undefined) {
      await client.from("recipe_ingredients").delete().eq("recipe_id", recipeId);
      var link = await linkIngredients(recipeId, payload.ingredients);
      if (link.error) return { data: res.data, error: link.error };
    }

    return { data: res.data, error: null };
  }

  async function toggleLike(recipeId, userId) {
    if (db.isDemo) {
      await delay(120);
      var s = db.demo.store();
      var idx = s.likes.findIndex(function (l) {
        return l.recipe_id === recipeId && l.user_id === userId;
      });
      var rec = s.recipes.find(function (r) { return String(r.id) === String(recipeId); });
      if (idx === -1) {
        s.likes.push({ recipe_id: recipeId, user_id: userId });
        if (rec) rec.like_count = (rec.like_count || 0) + 1;
      } else {
        s.likes.splice(idx, 1);
        if (rec) rec.like_count = Math.max(0, (rec.like_count || 0) - 1);
      }
      db.demo.save();
      return { liked: idx === -1, count: rec ? rec.like_count : 0, error: null };
    }

    var existing = await client
      .from("likes")
      .select("recipe_id")
      .eq("recipe_id", recipeId)
      .eq("user_id", userId)
      .maybeSingle();

    if (existing.data) {
      var del = await client.from("likes").delete()
        .eq("recipe_id", recipeId).eq("user_id", userId);
      return { liked: false, error: del.error };
    }

    var ins = await client.from("likes").insert({ recipe_id: recipeId, user_id: userId });
    return { liked: true, error: ins.error };
  }

  async function myLikes(userId) {
    if (db.isDemo) {
      var s = db.demo.store();
      return {
        data: s.likes.filter(function (l) { return l.user_id === userId; })
          .map(function (l) { return l.recipe_id; }),
        error: null,
      };
    }
    var res = await client.from("likes").select("recipe_id").eq("user_id", userId);
    return {
      data: (res.data || []).map(function (r) { return r.recipe_id; }),
      error: res.error,
    };
  }

  async function toggleBookmark(recipeId, userId) {
    if (db.isDemo) {
      await delay(100);
      var s = db.demo.store();
      var i = s.bookmarks.findIndex(function (b) {
        return b.recipe_id === recipeId && b.user_id === userId;
      });
      if (i === -1) s.bookmarks.push({ recipe_id: recipeId, user_id: userId });
      else s.bookmarks.splice(i, 1);
      db.demo.save();
      return { saved: i === -1, error: null };
    }

    var existing = await client
      .from("bookmarks")
      .select("recipe_id")
      .eq("recipe_id", recipeId)
      .eq("user_id", userId)
      .maybeSingle();

    if (existing.data) {
      var del = await client.from("bookmarks").delete()
        .eq("recipe_id", recipeId).eq("user_id", userId);
      return { saved: false, error: del.error };
    }

    var ins = await client.from("bookmarks").insert({ recipe_id: recipeId, user_id: userId });
    return { saved: true, error: ins.error };
  }

  async function myBookmarks(userId) {
    if (db.isDemo) {
      var s = db.demo.store();
      return {
        data: s.bookmarks.filter(function (b) { return b.user_id === userId; })
          .map(function (b) { return b.recipe_id; }),
        error: null,
      };
    }
    var res = await client.from("bookmarks").select("recipe_id").eq("user_id", userId);
    return {
      data: (res.data || []).map(function (r) { return r.recipe_id; }),
      error: res.error,
    };
  }

  async function remove(recipeId) {
    if (db.isDemo) {
      await delay(150);
      var s = db.demo.store();
      s.recipes = s.recipes.filter(function (r) { return String(r.id) !== String(recipeId); });
      s.comments = s.comments.filter(function (c) { return String(c.recipe_id) !== String(recipeId); });
      db.demo.save();
      return { error: null };
    }
    var res = await client.from("recipes").delete().eq("id", recipeId);
    return { error: res.error };
  }

  window.LMC.api = window.LMC.api || {};
  window.LMC.api.recipes = {
    list: list,
    myRecipes: myRecipes,
    create: create,
    update: update,
    remove: remove,
    ingredientNames: ingredientNames,
    toggleLike: toggleLike,
    myLikes: myLikes,
    toggleBookmark: toggleBookmark,
    myBookmarks: myBookmarks,
  };
})();
