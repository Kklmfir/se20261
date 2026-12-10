/* ============================================================
   Let Me Cook — comments + cooksnap API
   A cooksnap is a comment that also carries one photo of the
   dish the reader actually cooked.
   ============================================================ */
(function () {
  "use strict";

  var db = window.LMC.db;
  var client = db.client;

  function delay(ms) {
    return new Promise(function (r) { setTimeout(r, ms || 180); });
  }

  async function list(recipeId) {
    if (db.isDemo) {
      await delay(150);
      var s = db.demo.store();
      return {
        data: s.comments
          .filter(function (c) { return String(c.recipe_id) === String(recipeId); })
          .slice()
          .sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); }),
        error: null,
      };
    }

    var res = await client
      .from("comments")
      .select("id, recipe_id, user_id, content, cooksnap_image_url, cooksnap_video_url, created_at, profiles!comments_user_id_fkey(username, avatar_url)")
      .eq("recipe_id", recipeId)
      .order("created_at", { ascending: false });

    if (res.error) return { data: [], error: res.error };

    return {
      data: (res.data || []).map(function (row) {
        return {
          id: row.id,
          recipe_id: row.recipe_id,
          user_id: row.user_id,
          author: row.profiles ? row.profiles.username : "—",
          avatar_url: row.profiles ? row.profiles.avatar_url : null,
          content: row.content,
          cooksnap_image_url: row.cooksnap_image_url,
          cooksnap_video_url: row.cooksnap_video_url || null,
          created_at: row.created_at,
        };
      }),
      error: null,
    };
  }

  async function create(recipeId, userId, username, content, cooksnapUrl, cooksnapVideoUrl) {
    if (db.isDemo) {
      await delay(200);
      if (!content || !content.trim()) {
        return { data: null, error: { message: "Comment cannot be empty." } };
      }
      var s = db.demo.store();
      var row = {
        id: Date.now(),
        recipe_id: recipeId,
        user_id: userId,
        author: username,
        content: content.trim(),
        cooksnap_image_url: cooksnapUrl || null,
        cooksnap_video_url: cooksnapVideoUrl || null,
        created_at: new Date().toISOString(),
      };
      s.comments.push(row);
      var rec = s.recipes.find(function (r) { return String(r.id) === String(recipeId); });
      if (rec) rec.comment_count = (rec.comment_count || 0) + 1;
      db.demo.save();
      return { data: row, error: null };
    }

    var res = await client
      .from("comments")
      .insert({
        recipe_id: recipeId,
        user_id: userId,
        content: content.trim(),
        cooksnap_image_url: cooksnapUrl || null,
        cooksnap_video_url: cooksnapVideoUrl || null,
      })
      .select("id, recipe_id, user_id, content, cooksnap_image_url, cooksnap_video_url, created_at")
      .single();

    if (res.error) return { data: null, error: res.error };
    return { data: Object.assign({ author: username }, res.data), error: null };
  }

  async function remove(commentId) {
    if (db.isDemo) {
      await delay(120);
      var s = db.demo.store();
      var target = s.comments.find(function (c) { return String(c.id) === String(commentId); });
      s.comments = s.comments.filter(function (c) { return String(c.id) !== String(commentId); });
      if (target) {
        var rec = s.recipes.find(function (r) { return String(r.id) === String(target.recipe_id); });
        if (rec) rec.comment_count = Math.max(0, (rec.comment_count || 0) - 1);
      }
      db.demo.save();
      return { error: null };
    }
    var res = await client.from("comments").delete().eq("id", commentId);
    return { error: res.error };
  }

  /**
   * The signed-in user's own comment history, newest first.
   * Each entry carries the recipe it belongs to, so the list can show
   * context without a second round trip.
   */
  async function myComments(userId) {
    if (db.isDemo) {
      await delay(120);
      var s = db.demo.store();
      var byId = {};
      s.recipes.forEach(function (r) { byId[r.id] = r; });

      return {
        data: s.comments
          .filter(function (c) { return c.user_id === userId; })
          .slice()
          .sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); })
          .map(function (c) {
            var r = byId[c.recipe_id];
            return Object.assign({}, c, {
              recipe_title: r ? r.title : "",
              recipe_image_url: r ? r.image_url : null,
            });
          }),
        error: null,
      };
    }

    var res = await client
      .from("comments")
      .select("id, recipe_id, user_id, content, cooksnap_image_url, cooksnap_video_url, created_at, recipes(title, image_url)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(100);

    if (res.error) return { data: [], error: res.error };

    return {
      data: (res.data || []).map(function (row) {
        return {
          id: row.id,
          recipe_id: row.recipe_id,
          user_id: row.user_id,
          content: row.content,
          cooksnap_image_url: row.cooksnap_image_url,
          cooksnap_video_url: row.cooksnap_video_url || null,
          recipe_title: row.recipes ? row.recipes.title : "",
          recipe_image_url: row.recipes ? row.recipes.image_url : null,
          created_at: row.created_at,
        };
      }),
      error: null,
    };
  }

  window.LMC.api = window.LMC.api || {};
  window.LMC.api.comments = {
    list: list,
    create: create,
    remove: remove,
    myComments: myComments,
  };
})();
