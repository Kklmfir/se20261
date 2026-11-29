/* ============================================================
   Let Me Cook — application shell
   Session, routing, feed, detail view, and cross-cutting state.
   ============================================================ */
(function () {
  "use strict";

  var React = window.React;
  var ReactDOM = window.ReactDOM;
  var LMC = window.LMC;
  var html = LMC.ui.html;
  var Icon = LMC.ui.Icon;

  var useState = React.useState;
  var useEffect = React.useEffect;
  var useMemo = React.useMemo;
  var useCallback = React.useCallback;

  function App() {
    /* ---------------- settings: theme + language ---------------- */
    var tl = LMC.theme.useThemeLang();
    var t = tl.t;

    /* ------------------------- session -------------------------- */
    var [user, setUser] = useState(null);
    var [authOpen, setAuthOpen] = useState(false);

    var refreshUser = useCallback(async function () {
      var res = await LMC.api.auth.getUser();
      setUser(res.data || null);
    }, []);

    useEffect(function () {
      refreshUser();
      var unsub = LMC.api.auth.onChange(refreshUser);
      return unsub;
    }, [refreshUser]);

    /* ------------------------- routing -------------------------- */
    var [route, setRoute] = useState({ name: "home", id: null });

    var navigate = useCallback(function (name, id) {
      setRoute({ name: name, id: id || null });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, []);

    /* --------------------------- data ---------------------------- */
    var [recipes, setRecipes] = useState([]);
    var [loading, setLoading] = useState(true);
    var [query, setQuery] = useState("");
    var [sort, setSort] = useState("all");
    var [likeIds, setLikeIds] = useState([]);
    var [savedIds, setSavedIds] = useState([]);
    var [toast, setToast] = useState("");

    var showToast = useCallback(function (msg) {
      setToast(msg);
      window.clearTimeout(showToast._timer);
      showToast._timer = window.setTimeout(function () { setToast(""); }, 2600);
    }, []);

    var loadFeed = useCallback(function () {
      return LMC.api.recipes.list().then(function (res) {
        setRecipes(res.data || []);
        setLoading(false);
        if (res.error) console.error("[Let Me Cook] feed:", res.error);
      });
    }, []);

    var loadUserCollections = useCallback(function (u) {
      if (!u) { setLikeIds([]); setSavedIds([]); return; }
      Promise.all([
        LMC.api.recipes.myLikes(u.id),
        LMC.api.recipes.myBookmarks(u.id),
      ]).then(function (out) {
        setLikeIds(out[0].data || []);
        setSavedIds(out[1].data || []);
      });
    }, []);

    useEffect(function () { loadFeed(); }, [loadFeed]);
    useEffect(function () { loadUserCollections(user); }, [user, loadUserCollections]);

    /* ---------------------- auth guard helper -------------------- */
    function requireUser(action) {
      if (!user) {
        setAuthOpen(true);
        showToast(t("toast.loginNeeded"));
        return false;
      }
      return true;
    }

    /* ------------------------- interactions --------------------- */
    var toggleSave = useCallback(async function (id) {
      if (!requireUser()) return;
      var res = await LMC.api.recipes.toggleBookmark(id, user.id);
      if (res.error) { showToast(t("toast.error")); return; }
      setSavedIds(function (prev) {
        return res.saved ? prev.concat([id]) : prev.filter(function (x) { return x !== id; });
      });
    }, [user, t, showToast]);

    var toggleLike = useCallback(async function (id) {
      if (!requireUser()) return;
      var wasLiked = likeIds.indexOf(id) !== -1;
      // optimistic
      setLikeIds(function (prev) {
        return wasLiked ? prev.filter(function (x) { return x !== id; }) : prev.concat([id]);
      });
      setRecipes(function (prev) {
        return prev.map(function (r) {
          if (String(r.id) !== String(id)) return r;
          return Object.assign({}, r, { likes: Math.max(0, (r.likes || 0) + (wasLiked ? -1 : 1)) });
        });
      });

      var res = await LMC.api.recipes.toggleLike(id, user.id);
      if (res.error) {
        // rollback
        setLikeIds(function (prev) {
          return wasLiked ? prev.concat([id]) : prev.filter(function (x) { return x !== id; });
        });
        showToast(t("toast.error"));
      }
    }, [user, likeIds, t, showToast]);

    var createRecipe = useCallback(async function (payload) {
      if (!requireUser()) return;
      var res = await LMC.api.recipes.create(payload);
      if (res.error) { showToast(t("toast.error")); return; }

      if (payload.status === "published") {
        showToast(t("write.toast.published"));
        await loadFeed();
        if (res.data && res.data.id) navigate("detail", String(res.data.id));
      } else {
        showToast(t("write.toast.draft"));
        navigate("home");
      }
    }, [user, t, showToast, loadFeed, navigate]);

    var deleteRecipe = useCallback(async function (id) {
      if (!window.confirm(t("detail.delete.confirm"))) return;
      var res = await LMC.api.recipes.remove(id);
      if (res.error) { showToast(t("toast.error")); return; }
      showToast(t("toast.deleted"));
      navigate("home");
      loadFeed();
    }, [t, showToast, navigate, loadFeed]);

    async function signOut() {
      await LMC.api.auth.signOut();
      setUser(null);
      navigate("home");
    }

    /* -------------------------- filtering ------------------------ */
    var visible = useMemo(function () {
      var q = query.trim().toLowerCase();
      var list = recipes.slice();
      if (q) {
        list = list.filter(function (r) {
          return (r.title + " " + (r.description || "") + " " + (r.author || "")).toLowerCase().indexOf(q) !== -1;
        });
      }
      if (sort === "popular") list.sort(function (a, b) { return (b.likes || 0) - (a.likes || 0); });
      if (sort === "quick") {
        list = list.filter(function (r) { return (r.cook_minutes || 0) <= 30; });
        list.sort(function (a, b) { return (a.cook_minutes || 0) - (b.cook_minutes || 0); });
      }
      return list;
    }, [recipes, query, sort]);

    var stats = {
      recipes: recipes.filter(function (r) {
        return r.status !== "draft" && user && r.user_id === user.id;
      }).length,
      bookmarks: savedIds.length,
      likes: likeIds.length,
    };

    /* ---------------------------- views -------------------------- */
    function HomeView() {
      var filters = [
        { id: "all", label: t("feed.filter.all") },
        { id: "popular", label: t("feed.filter.popular") },
        { id: "quick", label: t("feed.filter.quick") },
      ];

      return html`<div>
        <section className="hero">
          <span className="hero__eyebrow">${t("hero.eyebrow")}</span>
          <h1 className="hero__title">
            ${t("hero.title.a")} <span className="grad">${t("hero.title.b")}</span>
          </h1>
          <p className="hero__subtitle">${t("hero.subtitle")}</p>

          <div className="search-bar">
            <span className="search-bar__icon"><${Icon} name="search" size=${18} /></span>
            <input className="search-bar__input" type="search"
                value=${query} placeholder=${t("search.placeholder")}
                aria-label=${t("search.placeholder")}
                onInput=${function (e) { setQuery(e.target.value); }} />
          </div>
        </section>

        <div className="section-head">
          <div>
            <h2 className="section-head__title">${t("feed.title")}</h2>
            <span className="section-head__count">${t("feed.subtitle", { n: visible.length })}</span>
          </div>
          <div style=${{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
            ${filters.map(function (f) {
              return html`<button key=${f.id} type="button"
                  className=${"btn btn--sm " + (sort === f.id ? "btn--outline btn--active" : "btn--ghost")}
                  aria-pressed=${sort === f.id ? "true" : "false"}
                  onClick=${function () { setSort(f.id); }}>${f.label}</button>`;
            })}
          </div>
        </div>

        ${loading
          ? html`<div className="empty-state"><span className="empty-state__emoji">🍲</span>Loading…</div>`
          : visible.length === 0
            ? html`<div className="empty-state">
                <span className="empty-state__emoji">🔍</span>
                <strong style=${{ fontFamily: "var(--font-heading)" }}>${t("search.empty.title")}</strong>
                <p>${t("search.empty.body")}</p>
              </div>`
            : html`<div className="recipe-grid">
                ${visible.map(function (r) {
                  return html`<${LMC.ui.RecipeCard} key=${r.id} recipe=${r} t=${t} lang=${tl.lang}
                      saved=${savedIds.indexOf(r.id) !== -1}
                      onToggleSave=${toggleSave}
                      onOpen=${function (id) { navigate("detail", String(id)); }} />`;
                })}
              </div>`}
      </div>`;
    }

    function DetailRoute() {
      var id = route.id;
      var recipe = recipes.find(function (r) { return String(r.id) === String(id); });
      if (!recipe) {
        return html`<div className="empty-state" style=${{ marginTop: "2rem" }}>
          <span className="empty-state__emoji">🍽️</span>
          <p>${t("search.empty.title")}</p>
          <button type="button" className="btn btn--outline btn--sm"
              style=${{ marginTop: "0.8rem" }}
              onClick=${function () { navigate("home"); }}>${t("detail.back")}</button>
        </div>`;
      }

      return html`<${LMC.ui.DetailView}
        recipe=${recipe}
        user=${user}
        t=${t}
        lang=${tl.lang}
        liked=${likeIds.indexOf(recipe.id) !== -1}
        saved=${savedIds.indexOf(recipe.id) !== -1}
        onBack=${function () { navigate("home"); }}
        onToggleLike=${function () { toggleLike(recipe.id); }}
        onToggleSave=${function () { toggleSave(recipe.id); }}
        onDelete=${function () { deleteRecipe(recipe.id); }}
        onRequestAuth=${function () { setAuthOpen(true); }}
        onCommentAdded=${function () {
          setRecipes(function (prev) {
            return prev.map(function (r) {
              if (String(r.id) !== String(recipe.id)) return r;
              return Object.assign({}, r, { comments: (r.comments || 0) + 1 });
            });
          });
        }}
        toast=${showToast} />`;
    }

    return html`<div className="app-shell">
      <${LMC.ui.Header}
        t=${t}
        user=${user}
        activeTab=${route.name === "detail" ? "home" : route.name}
        onNavigate=${navigate}
        onRequestAuth=${function () { setAuthOpen(true); }}
        theme=${tl.theme} setTheme=${tl.setTheme}
        lang=${tl.lang} setLang=${tl.setLang}
        effectiveTheme=${tl.effectiveTheme} />

      <main className="main">
        <div className="container">
          ${route.name === "home" ? html`<${HomeView} />` : null}
          ${route.name === "detail" ? html`<${DetailRoute} />` : null}
          ${route.name === "write" ? html`<${LMC.ui.WriteRecipeForm} t=${t} onCreate=${createRecipe}
              user=${user} onRequestAuth=${function () { setAuthOpen(true); }} />` : null}
          ${route.name === "profile" ? html`<${LMC.ui.ProfilePanel} t=${t} user=${user} stats=${stats}
              onAuth=${function () { setAuthOpen(true); }} onSignOut=${signOut} />` : null}
        </div>
      </main>

      <${LMC.ui.Footer} t=${t} />
      <${LMC.ui.Toast} message=${toast} />
      ${authOpen ? html`<${LMC.ui.AuthModal} t=${t}
          onClose=${function () { setAuthOpen(false); }}
          onSuccess=${async function () {
            setAuthOpen(false);
            await refreshUser();
            showToast(t("auth.signed.in.as", { name: (await LMC.api.auth.getUser()).data?.username || "" }));
          }} />` : null}
    </div>`;
  }

  ReactDOM.createRoot(document.getElementById("root")).render(html`<${App} />`);
})();
