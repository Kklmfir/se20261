/* ============================================================
   Let Me Cook — recipes API (list, create, like, bookmark)
   Dual-mode: Supabase queries or the demo store.
   ============================================================ */
(function () {
  "use strict";

  var db = window.LMC.db;
  var client = db.client;

  function delay(ms) {
    return new Promise(function (r) { setTimeout(r, ms || 200); });
  }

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
        });
      });
  }

  async function list() {
    if (db.isDemo) {
      await delay();
      return { data: demoList(), error: null };
    }

    var res = await client
      .from("recipes")
      .select("id, title, description, image_url, video_url, status, cook_minutes, servings, like_count, comment_count, created_at, user_id, profiles(username, avatar_url)")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(60);

    if (res.error) return { data: [], error: res.error };

    var data = (res.data || []).map(function (row) {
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
        author: row.profiles ? row.profiles.username : "—",
        avatar_url: row.profiles ? row.profiles.avatar_url : null,
        likes: row.like_count || 0,
        comments: row.comment_count || 0,
        created_at: row.created_at,
      };
    });

    return { data: data, error: null };
  }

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
      })
      .select()
      .single();

    return res;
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
    create: create,
    remove: remove,
    toggleLike: toggleLike,
    myLikes: myLikes,
    toggleBookmark: toggleBookmark,
    myBookmarks: myBookmarks,
  };
})();
