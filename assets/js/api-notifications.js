/* ============================================================
   Let Me Cook — notifications API
   Dual-mode: Supabase queries or the demo store.

   A notification records that somebody liked or commented on one of
   the signed-in user's recipes. Rows are created by the database
   trigger in schema.sql; the browser only ever reads and marks them
   as read.
   ============================================================ */
(function () {
  "use strict";

  var db = window.LMC.db;
  var client = db.client;

  function delay(ms) {
    return new Promise(function (r) { setTimeout(r, ms || 200); });
  }

  /* ------------------------------------------------------- demo list */
  function demoList() {
    var s = db.demo.store();
    var session = db.demo.readSession();
    if (!session) return [];

    return (s.notifications || [])
      .filter(function (n) { return n.user_id === session.id; })
      .slice()
      .sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); })
      .map(function (n) {
        return Object.assign({}, n, {
          is_read: !!n.is_read,
          recipe_title: n.recipe_title || "",
        });
      });
  }

  /**
   * The signed-in user's notifications, newest first.
   * Returns { data: [...], error: null }.
   */
  async function list() {
    if (db.isDemo) {
      await delay(120);
      return { data: demoList(), error: null };
    }

    var res = await client
      .from("notifications")
      .select("id, user_id, actor_id, actor_name, type, recipe_id, comment_id, message, is_read, created_at, recipes(title)")
      .order("created_at", { ascending: false })
      .limit(50);

    if (res.error) return { data: [], error: res.error };

    return {
      data: (res.data || []).map(function (row) {
        return {
          id: row.id,
          user_id: row.user_id,
          actor_id: row.actor_id,
          actor_name: row.actor_name || "—",
          type: row.type,
          recipe_id: row.recipe_id,
          comment_id: row.comment_id,
          message: row.message || "",
          is_read: !!row.is_read,
          recipe_title: row.recipes ? row.recipes.title : "",
          created_at: row.created_at,
        };
      }),
      error: null,
    };
  }

  /** Marks every notification as read. */
  async function markAllRead() {
    if (db.isDemo) {
      var s = db.demo.store();
      var session = db.demo.readSession();
      if (!session) return { error: null };
      (s.notifications || []).forEach(function (n) {
        if (n.user_id === session.id) n.is_read = true;
      });
      db.demo.save();
      return { error: null };
    }

    var res = await client
      .from("notifications")
      .update({ is_read: true })
      .eq("is_read", false);
    return { error: res.error };
  }

  /** Marks one notification as read. */
  async function markRead(id) {
    if (db.isDemo) {
      var s = db.demo.store();
      var target = (s.notifications || []).find(function (n) {
        return String(n.id) === String(id);
      });
      if (target) target.is_read = true;
      db.demo.save();
      return { error: null };
    }

    var res = await client.from("notifications").update({ is_read: true }).eq("id", id);
    return { error: res.error };
  }

  /** How many notifications are still unread. */
  async function unreadCount() {
    if (db.isDemo) {
      return {
        data: demoList().filter(function (n) { return !n.is_read; }).length,
        error: null,
      };
    }

    var res = await client
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("is_read", false);
    if (res.error) return { data: 0, error: res.error };
    return { data: res.count || 0, error: null };
  }

  window.LMC.api = window.LMC.api || {};
  window.LMC.api.notifications = {
    list: list,
    markRead: markRead,
    markAllRead: markAllRead,
    unreadCount: unreadCount,
  };
})();
