/* ============================================================
   Let Me Cook — application shell
   Session, routing, feed, detail view, and cross-cutting state.

   Layout is a sidebar beside a scrolling content column, following
   the reference the team reviewed: navigation in one place, search
   in the top bar, and the content column free of chrome.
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

function HomeView(props) {
      var ctx = props.ctx;
      var Grid = ctx.Grid;
      var categories = ctx.categories, feedError = ctx.feedError, ingredientFilter = ctx.ingredientFilter, ingredientIndex = ctx.ingredientIndex, loading = ctx.loading, navigate = ctx.navigate, setIngredientFilter = ctx.setIngredientFilter, setQuery = ctx.setQuery, setSort = ctx.setSort, sort = ctx.sort, t = ctx.t, visible = ctx.visible;
      var ctx = props.ctx;
      var filters = [
        { id: "all", label: t("feed.filter.all") },
        { id: "popular", label: t("feed.filter.popular") },
        { id: "quick", label: t("feed.filter.quick") },
      ];
      var popularSearches = categories.slice(0, 4);

      return html`<div>
        <h1 className="page__title">${t("home.greeting")}</h1>
        <p className="page__subtitle">${t("home.subtitle")}</p>

        <div className="banner">
          <div className="banner__text">
            <span className="banner__eyebrow">${t("banner.eyebrow")}</span>
            <div className="banner__title">${t("banner.title")}</div>
            <p className="banner__body">${t("banner.body")}</p>
          </div>
          <button type="button" className="btn btn--outline"
              onClick=${function () { navigate("write"); }}>
            ${t("banner.cta")}
          </button>
        </div>

        ${popularSearches.length
          ? html`<section className="section">
              <div className="section__head">
                <div>
                  <h2 className="section__title">${t("home.popularSearches")}</h2>
                </div>
                <span className="section__meta">${t("home.popularSearches.meta")}</span>
              </div>
              <div className="category-grid">
                ${popularSearches.map(function (c) {
                  return html`<button key=${c.name} type="button" className="category-tile"
                      onClick=${function () {
                        setQuery(c.name);
                        setSort("all");
                      }}>
                    <img src=${c.image} alt=${c.name} loading="lazy" />
                    <span className="category-tile__label">${c.name}</span>
                  </button>`;
                })}
              </div>
            </section>`
          : null}

        <section className="section">
          <div className="section__head">
            <div>
              <h2 className="section__title">${t("home.latest")}</h2>
              <span className="section__meta">${t("home.latest.meta", { n: visible.length })}</span>
            </div>
            <div className="filter-row" style=${{ margin: 0 }}>
              ${filters.map(function (f) {
                return html`<button key=${f.id} type="button" className="filter-chip"
                    aria-pressed=${sort === f.id ? "true" : "false"}
                    onClick=${function () { setSort(f.id); }}>${f.label}</button>`;
              })}
            </div>
          </div>

          ${ingredientIndex.length
            ? html`<div className="filter-row filter-row--ingredients">
                <span className="filter-row__label">${t("feed.filter.ingredient")}</span>
                <button type="button" className="filter-chip"
                    aria-pressed=${ingredientFilter === "" ? "true" : "false"}
                    onClick=${function () { setIngredientFilter(""); }}>${t("feed.filter.ingredient.all")}</button>
                ${ingredientIndex.map(function (i) {
                  return html`<button key=${i.name} type="button" className="filter-chip"
                      aria-pressed=${ingredientFilter === i.name ? "true" : "false"}
                      title=${t("feed.filter.ingredient.count", { n: i.count })}
                      onClick=${function () {
                        setIngredientFilter(ingredientFilter === i.name ? "" : i.name);
                      }}>${i.name}</button>`;
                })}
              </div>`
            : null}

          ${feedError ? html`<div className="form-error" role="alert">
            <strong>${t("feed.error.title")}</strong>
            <span>${t("feed.error.hint")}</span>
            ${feedError.message || feedError.code ? html`<code className="form-error__code">${feedError.code || ""} ${feedError.message || ""}</code>` : null}
          </div>` : null}

          <${Grid} items=${visible} loading=${loading} />
        </section>
      </div>`;
    }

  function CollectionView(props) {
      var ctx = props.ctx;
      var Grid = ctx.Grid;
      var byId = ctx.byId, likeIds = ctx.likeIds, loading = ctx.loading, recipes = ctx.recipes, savedIds = ctx.savedIds, sort = ctx.sort, t = ctx.t;
      var ctx = props.ctx;
      var items = props.kind === "liked" ? byId(likeIds)
        : props.kind === "saved" ? byId(savedIds)
        : recipes.slice().sort(function (a, b) { return (b.likes || 0) - (a.likes || 0); });

      var title = props.kind === "liked" ? t("page.liked.title")
        : props.kind === "saved" ? t("page.saved.title")
        : t("page.popular.title");
      var empty = props.kind === "liked" ? t("page.liked.empty")
        : props.kind === "saved" ? t("page.saved.empty")
        : t("page.popular.empty");

      return html`<div>
        <h1 className="page__title">${title}</h1>
        <p className="page__subtitle">${t("home.latest.meta", { n: items.length })}</p>
        <${Grid} items=${items} loading=${loading} emptyTitle=${empty} emptyBody=${empty} />
      </div>`;
    }

  function CategoriesView(props) {
      var ctx = props.ctx;
      var categories = ctx.categories, loading = ctx.loading, navigate = ctx.navigate, setQuery = ctx.setQuery, setSort = ctx.setSort, t = ctx.t;
      var ctx = props.ctx;
      return html`<div>
        <h1 className="page__title">${t("page.categories.title")}</h1>
        <p className="page__subtitle">${t("home.latest.meta", { n: categories.length })}</p>
        ${categories.length === 0
          ? html`<div className="empty-state"><p>${t("page.categories.empty")}</p></div>`
          : html`<div className="category-grid">
              ${categories.map(function (c) {
                return html`<button key=${c.name} type="button" className="category-tile"
                    onClick=${function () { setQuery(c.name); setSort("all"); navigate("home"); }}>
                  <img src=${c.image} alt=${c.name} loading="lazy" />
                  <span className="category-tile__label">${c.name} (${c.count})</span>
                </button>`;
              })}
            </div>`}
      </div>`;
    }

  function ActivityView(props) {
      var ctx = props.ctx;
      var list = ctx.list, recipes = ctx.recipes, t = ctx.t;
      var ctx = props.ctx;
      var recent = recipes.slice(0, 5).map(function (r) {
        return html`<article className="comment" key=${r.id}>
          <${LMC.ui.Avatar} name=${r.author} url=${r.avatar_url} />
          <div className="comment__body">
            <div className="comment__head">
              <span className="comment__author">${r.author}</span>
              <span className="comment__time">${t("home.latest")}</span>
            </div>
            <p className="comment__content">${t("card.by", { name: r.author })} — ${r.title}</p>
          </div>
        </article>`;
      });

      return html`<div>
        <h1 className="page__title">${t("page.activity.title")}</h1>
        <p className="page__subtitle">${t("home.latest.meta", { n: recent.length })}</p>
        ${recent.length === 0
          ? html`<div className="empty-state"><p>${t("page.activity.empty")}</p></div>`
          : html`<div className="comment-list">${recent}</div>`}
      </div>`;
    }

  function DetailRoute(props) {
      var ctx = props.ctx;
      var deleteRecipe = ctx.deleteRecipe, likeIds = ctx.likeIds, navigate = ctx.navigate, ownRecipes = ctx.ownRecipes, publishRecipe = ctx.publishRecipe, recipes = ctx.recipes, route = ctx.route, savedIds = ctx.savedIds, setAuthOpen = ctx.setAuthOpen, setRecipes = ctx.setRecipes, showToast = ctx.showToast, t = ctx.t, tl = ctx.tl, toast = ctx.toast, toggleLike = ctx.toggleLike, toggleSave = ctx.toggleSave, user = ctx.user;
      var ctx = props.ctx;
      /* A draft is not in the feed, so the own list is searched as well. */
      var recipe =
        recipes.find(function (r) { return String(r.id) === String(route.id); }) ||
        ownRecipes.find(function (r) { return String(r.id) === String(route.id); });
      if (!recipe) {
        return html`<div className="empty-state" style=${{ marginTop: "2rem" }}>
          <strong>${t("search.empty.title")}</strong>
          <button type="button" className="btn btn--outline btn--sm"
              style=${{ marginTop: "1rem" }}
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
        onEdit=${function () { navigate("edit", String(recipe.id)); }}
        onPublish=${function () { publishRecipe(recipe.id); }}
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

  function Body(props) {
      var ctx = props.ctx;
      var signOut = ctx.signOut;
      var categories = ctx.categories, createRecipe = ctx.createRecipe, draftCount = ctx.draftCount, navigate = ctx.navigate, notifKey = ctx.notifKey, notifications = ctx.notifications, ownFilter = ctx.ownFilter, ownFilters = ctx.ownFilters, ownRecipes = ctx.ownRecipes, profile = ctx.profile, profileStats = ctx.profileStats, recipes = ctx.recipes, refreshUser = ctx.refreshUser, route = ctx.route, savedIds = ctx.savedIds, setAuthOpen = ctx.setAuthOpen, setNotifKey = ctx.setNotifKey, setOwnFilter = ctx.setOwnFilter, setProfile = ctx.setProfile, setUser = ctx.setUser, showToast = ctx.showToast, shownOwn = ctx.shownOwn, t = ctx.t, tl = ctx.tl, toast = ctx.toast, toggleSave = ctx.toggleSave, updateRecipe = ctx.updateRecipe, user = ctx.user;
      var ctx = props.ctx;
      if (route.name === "home") return html`<${HomeView} ctx=${ctx} />`;
      if (route.name === "detail") return html`<${DetailRoute} ctx=${ctx} />`;
      if (route.name === "write") {
        return html`<${LMC.ui.WriteRecipeForm} t=${t} onCreate=${createRecipe}
            user=${user} onRequestAuth=${function () { setAuthOpen(true); }} />`;
      }
      if (route.name === "edit") {
        var target =
          recipes.find(function (r) { return String(r.id) === String(route.id); }) ||
          ownRecipes.find(function (r) { return String(r.id) === String(route.id); });
        if (!target) {
          return html`<div className="empty-state" style=${{ marginTop: "2rem" }}>
            <strong>${t("search.empty.title")}</strong>
            <button type="button" className="btn btn--outline btn--sm"
                style=${{ marginTop: "1rem" }}
                onClick=${function () { navigate("home"); }}>${t("detail.back")}</button>
          </div>`;
        }
        var owns = user && (String(user.id) === String(target.user_id) || user.role === "admin");
        if (!owns) {
          return html`<div className="empty-state" style=${{ marginTop: "2rem" }}>
            <p>${t("write.editForbidden")}</p>
            <button type="button" className="btn btn--outline btn--sm"
                style=${{ marginTop: "1rem" }}
                onClick=${function () { navigate("detail", String(target.id)); }}>${t("detail.back")}</button>
          </div>`;
        }
        return html`<${LMC.ui.WriteRecipeForm} t=${t} recipe=${target}
            user=${user} onSave=${updateRecipe}
            onCancel=${function () { navigate("detail", String(target.id)); }}
            onRequestAuth=${function () { setAuthOpen(true); }} />`;
      }
      if (route.name === "notifications") {
        if (!user) {
          return html`<div className="empty-state" style=${{ marginTop: "2rem" }}>
            <p>${t("notif.signinRequired")}</p>
            <button type="button" className="btn btn--outline btn--sm"
                style=${{ marginTop: "1rem" }}
                onClick=${function () { setAuthOpen(true); }}>${t("auth.signin")}</button>
          </div>`;
        }
        return html`<${LMC.ui.NotificationsPanel} t=${t} lang=${tl.lang} reloadKey=${notifKey}
            onChanged=${function () { setNotifKey(function (k) { return k + 1; }); }} />`;
      }
      if (route.name === "my-comments") {
        if (!user) {
          return html`<div className="empty-state" style=${{ marginTop: "2rem" }}>
            <p>${t("myComments.signinRequired")}</p>
            <button type="button" className="btn btn--outline btn--sm"
                style=${{ marginTop: "1rem" }}
                onClick=${function () { setAuthOpen(true); }}>${t("auth.signin")}</button>
          </div>`;
        }
        return html`<${LMC.ui.MyCommentsPanel} t=${t} lang=${tl.lang} user=${user} reloadKey=${notifKey}
            onOpenRecipe=${function (id) { navigate("detail", String(id)); }} />`;
      }
      if (route.name === "profile") {
        return html`<div>
          <${LMC.ui.ProfilePanel} t=${t} user=${profile || user} stats=${profileStats}
              onEditProfile=${function () { navigate("profile-edit"); }}
              onAuth=${function () { setAuthOpen(true); }} onSignOut=${signOut} />
          ${user ? html`<section className="profile-recipes">
            <h2 className="page__title">${t("profile.myRecipes.title")}</h2>
            <p className="page__subtitle">${t("profile.myRecipes.subtitle", { n: ownRecipes.length })}</p>

            <div className="filter-row profile-recipes__filters" role="group"
                aria-label=${t("profile.myRecipes.filterLabel")}>
              ${ownFilters.map(function (f) {
                return html`<button key=${f.id} type="button" className="filter-chip"
                    aria-pressed=${ownFilter === f.id ? "true" : "false"}
                    onClick=${function () { setOwnFilter(f.id); }}>
                  ${t(f.label)} (${f.count})
                </button>`;
              })}
            </div>

            ${shownOwn.length === 0
              ? html`<div className="empty-state">
                  <strong>${ownFilter === "draft" ? t("profile.myRecipes.noDraft") : t("profile.myRecipes.empty")}</strong>
                  <p>${ownFilter === "draft" ? t("profile.myRecipes.noDraft.hint") : t("profile.myRecipes.empty.hint")}</p>
                  <button type="button" className="btn btn--primary"
                      style=${{ marginTop: "1rem" }}
                      onClick=${function () { navigate("write"); }}>
                    <${Icon} name="plus" size=${15} /> ${t("nav.write")}
                  </button>
                </div>`
              : html`<div className="recipe-grid">
                  ${shownOwn.map(function (r) {
                    var isDraft = r.status === "draft";
                    return html`<${LMC.ui.RecipeCard} key=${r.id} recipe=${r} t=${t} lang=${tl.lang}
                        saved=${savedIds.indexOf(r.id) !== -1}
                        onToggleSave=${toggleSave}
                        onEdit=${isDraft ? function (id) { navigate("edit", String(id)); } : null}
                        onOpen=${function (id) { navigate("detail", String(id)); }} />`;
                  })}
                </div>`}
          </section>` : null}
        </div>`;
      }
      if (route.name === "profile-edit") {
        if (!user) {
          return html`<div className="empty-state">
            <strong>${t("auth.signin")}</strong>
            <p>${t("profile.guest.note")}</p>
          </div>`;
        }
        return html`<div className="stack-lg">
          <${LMC.ui.ProfileEditForm}
              t=${t}
              userId=${user.id}
              profile=${profile || user}
              onCancel=${function () { navigate("profile"); }}
              toast=${showToast}
              onSaved=${async function (updated) {
                if (updated) setProfile(updated);
                await refreshUser();
              }} />
          <${LMC.ui.PasswordPanel}
              t=${t}
              user=${profile || user}
              toast=${showToast} />
          <${LMC.ui.DeleteAccountPanel}
              t=${t}
              user=${profile || user}
              toast=${showToast}
              onDeleted=${async function () {
                setUser(null);
                setProfile(null);
                setAuthOpen(false);
                showToast(t("profile.del.done"));
                navigate("home");
              }} />
        </div>`;
      }
      if (route.name === "drafts") {
        if (!user) {
          return html`<div className="empty-state" style=${{ marginTop: "2rem" }}>
            <strong>${t("auth.signin")}</strong>
            <p>${t("profile.guest.note")}</p>
            <button type="button" className="btn btn--outline btn--sm"
                style=${{ marginTop: "1rem" }}
                onClick=${function () { setAuthOpen(true); }}>${t("auth.signin")}</button>
          </div>`;
        }
        return html`<div>
          <h1 className="page__title">${t("page.drafts.title")}</h1>
          <p className="page__subtitle">${t("page.drafts.subtitle", { n: draftCount })}</p>
          ${draftCount === 0
            ? html`<div className="empty-state">
                <strong>${t("page.drafts.empty")}</strong>
                <p>${t("page.drafts.empty.hint")}</p>
                <button type="button" className="btn btn--primary"
                    style=${{ marginTop: "1rem" }}
                    onClick=${function () { navigate("write"); }}>
                  <${Icon} name="plus" size=${15} /> ${t("nav.write")}
                </button>
              </div>`
            : html`<div className="recipe-grid">
                ${ownRecipes.filter(function (r) { return r.status === "draft"; }).map(function (r) {
                  return html`<${LMC.ui.RecipeCard} key=${r.id} recipe=${r} t=${t} lang=${tl.lang}
                      saved=${false}
                      onToggleSave=${toggleSave}
                      onEdit=${function (id) { navigate("edit", String(id)); }}
                      onOpen=${function (id) { navigate("detail", String(id)); }} />`;
                })}
              </div>`}
        </div>`;
      }
      if (route.name === "saved") return html`<${CollectionView} ctx=${ctx} kind="saved" />`;
      if (route.name === "liked") return html`<${CollectionView} ctx=${ctx} kind="liked" />`;
      if (route.name === "popular") return html`<${CollectionView} ctx=${ctx} kind="popular" />`;
      if (route.name === "categories") return html`<${CategoriesView} ctx=${ctx} />`;
      if (route.name === "activity") return html`<${ActivityView} ctx=${ctx} />`;
      return html`<${HomeView} ctx=${ctx} />`;
    }

  function App() {
    var tl = LMC.theme.useThemeLang();

    var t = tl.t;

    /* ------------------------- session -------------------------- */
    var [user, setUser] = useState(null);
    var [profile, setProfile] = useState(null);
    var [authOpen, setAuthOpen] = useState(false);
    /* Set when Google sends the browser back and a password is still
       missing; the modal opens on the "set" screen with the email filled. */
    var [authSeed, setAuthSeed] = useState(null);

    var refreshUser = useCallback(async function () {
      var res = await LMC.api.auth.getUser();
      setUser(res.data || null);
      return res.data || null;
    }, []);

    useEffect(function () {
      refreshUser();
      var unsub = LMC.api.auth.onChange(function (event) {
        /* A reset link landed here: open the modal straight on the
           "set a new password" screen. */
        if (event === "PASSWORD_RECOVERY") {
          setAuthSeed({ screen: "newpass" });
          setAuthOpen(true);
          return;
        }
        refreshUser().then(function (u) {
          /* A Google-first account arrives with no password. Ask for one
             once, so the account is not left permanently password-less. */
          if (!u) return;
          LMC.api.auth.needsPassword(u).then(function (out) {
            if (out && out.needsPassword) {
              setAuthSeed({ email: out.email || "", screen: "set" });
              setAuthOpen(true);
            }
          });
        });
      });
      return unsub;
    }, [refreshUser]);

    /* ------------------------- routing -------------------------- */
    var [route, setRoute] = useState({ name: "home", id: null });

    var navigate = useCallback(function (name, id) {
      setRoute({ name: name, id: id || null });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, []);

    /* --------------------- sidebar layout ----------------------- */
    var [collapsed, setCollapsed] = useState(false);
    var [mobileOpen, setMobileOpen] = useState(false);

    /* --------------------------- data ---------------------------- */
    var [recipes, setRecipes] = useState([]);
    var [loading, setLoading] = useState(true);
    var [query, setQuery] = useState("");
    var [sort, setSort] = useState("all");
    var [ingredientFilter, setIngredientFilter] = useState("");
    var [notifications, setNotifications] = useState([]);
    var [notifKey, setNotifKey] = useState(0);
    var [feedError, setFeedError] = useState(null);
    var [likeIds, setLikeIds] = useState([]);
    var [savedIds, setSavedIds] = useState([]);
    var [ownRecipes, setOwnRecipes] = useState([]);
    /* Which of the own recipes the profile page shows: all, only the
       published ones, or only the drafts. */
    var [ownFilter, setOwnFilter] = useState("all");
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
        if (res.error) {
          console.error("[Let Me Cook] feed:", res.error);
          setFeedError(res.error);
        } else {
          setFeedError(null);
        }
      });
    }, []);

    var loadUserCollections = useCallback(function (u) {
      if (!u) {
        setLikeIds([]); setSavedIds([]); setProfile(null); setOwnRecipes([]);
        return Promise.resolve();
      }
      return Promise.all([
        LMC.api.recipes.myLikes(u.id),
        LMC.api.recipes.myBookmarks(u.id),
        LMC.api.auth.getProfile(u.id),
        LMC.api.recipes.myRecipes(u.id),
      ]).then(function (out) {
        setLikeIds(out[0].data || []);
        setSavedIds(out[1].data || []);
        setProfile(out[2].data || u);
        setOwnRecipes(out[3].data || []);
      });
    }, []);

    useEffect(function () { loadFeed(); }, [loadFeed]);
    useEffect(function () { loadUserCollections(user); }, [user, loadUserCollections]);

    /* ---------------------- auth guard helper -------------------- */
    function requireUser() {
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
        loadUserCollections(user);
        if (res.data && res.data.id) navigate("detail", String(res.data.id));
      } else {
        showToast(t("write.toast.draft"));
        loadUserCollections(user);
        navigate("home");
      }
    }, [user, t, showToast, loadFeed, navigate, loadUserCollections]);

    var updateRecipe = useCallback(async function (id, payload) {
      if (!requireUser()) return;
      var res = await LMC.api.recipes.update(id, payload);
      if (res.error) { showToast(t("toast.error")); return; }
      /* A draft that was published, a draft that stayed a draft, and a
         published recipe that was changed say different things. */
      var wasDraft = ownRecipes.some(function (r) {
        return String(r.id) === String(id) && r.status === "draft";
      });
      if (payload.status === "draft") showToast(t("write.toast.draft"));
      else if (wasDraft) showToast(t("write.toast.published"));
      else showToast(t("write.toast.updated"));
      await loadFeed();
      await loadUserCollections(user);
      navigate("detail", String(id));
    }, [user, t, showToast, loadFeed, navigate, loadUserCollections, ownRecipes]);

    var publishRecipe = useCallback(async function (id) {
      if (!requireUser()) return;
      var res = await LMC.api.recipes.update(id, { status: "published" });
      if (res.error) { showToast(t("toast.error")); return; }
      showToast(t("write.toast.published"));
      await loadFeed();
      await loadUserCollections(user);
    }, [user, t, showToast, loadFeed, loadUserCollections]);

    var deleteRecipe = useCallback(async function (id) {
      if (!window.confirm(t("detail.delete.confirm"))) return;
      var res = await LMC.api.recipes.remove(id);
      if (res.error) { showToast(t("toast.error")); return; }
      showToast(t("toast.deleted"));
      navigate("home");
      loadFeed();
      loadUserCollections(user);
    }, [t, showToast, navigate, loadFeed, loadUserCollections, user]);

    async function signOut() {
      await LMC.api.auth.signOut();
      setUser(null);
      navigate("home");
    }

    /* Load the signed-in user's notifications so the sidebar badge and the
       notifications page stay in sync. */
    useEffect(function () {
      if (!user) { setNotifications([]); return; }
      var cancelled = false;
      window.LMC.api.notifications.list().then(function (res) {
        if (!cancelled) setNotifications(res.data || []);
      });
      return function () { cancelled = true; };
    }, [user, notifKey]);

    /* -------------------------- filtering ------------------------ */
    /* Search matches every word of the query, across the title, the
       description, the author, the category, the ingredient names and
       the cooking steps. An empty query matches everything. */
    function matchesWords(haystack, words) {
      var text = haystack.toLowerCase();
      return words.every(function (w) { return text.indexOf(w) !== -1; });
    }

    var visible = useMemo(function () {
      var words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
      var list = recipes.slice();

      if (words.length) {
        list = list.filter(function (r) {
          var haystack = [
            r.title || "",
            r.description || "",
            r.author || "",
            r.category || "",
            (r.steps || []).join(" "),
            (r.ingredients || []).map(function (i) { return i.name + " " + (i.quantity || ""); }).join(" "),
          ].join(" ");
          return matchesWords(haystack, words);
        });
      }

      if (ingredientFilter) {
        var wanted = ingredientFilter.toLowerCase();
        list = list.filter(function (r) {
          return (r.ingredients || []).some(function (i) {
            return i.name.toLowerCase() === wanted;
          });
        });
      }

      if (sort === "popular") list.sort(function (a, b) { return (b.likes || 0) - (a.likes || 0); });
      if (sort === "quick") {
        list = list.filter(function (r) { return (r.cook_minutes || 0) <= 30; });
        list.sort(function (a, b) { return (a.cook_minutes || 0) - (b.cook_minutes || 0); });
      }
      return list;
    }, [recipes, query, sort, ingredientFilter]);

    var byId = useCallback(function (ids) {
      return ids.map(function (id) {
        return recipes.find(function (r) { return String(r.id) === String(id); });
      }).filter(Boolean);
    }, [recipes]);

    var categories = useMemo(function () {
      var seen = {};
      recipes.forEach(function (r) {
        if (!r.category) return;
        if (!seen[r.category]) {
          seen[r.category] = { name: r.category, count: 0, image: r.image_url };
        }
        seen[r.category].count += 1;
      });
      return Object.keys(seen).map(function (k) { return seen[k]; });
    }, [recipes]);

    /* The ingredients actually used by the loaded recipes, with how many
       recipes use each one. This drives the ingredient filter. */
    var ingredientIndex = useMemo(function () {
      var seen = {};
      recipes.forEach(function (r) {
        (r.ingredients || []).forEach(function (i) {
          if (!i.name) return;
          if (!seen[i.name]) seen[i.name] = { name: i.name, count: 0 };
          seen[i.name].count += 1;
        });
      });
      return Object.keys(seen)
        .map(function (k) { return seen[k]; })
        .sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name); });
    }, [recipes]);

    /* The drafts are private, so the sidebar only offers them to a
       signed-in account. */
    var draftCount = ownRecipes.filter(function (r) { return r.status === "draft"; }).length;

    var counts = {
      recipes: recipes.length,
      bookmarks: savedIds.length,
      likes: likeIds.length,
      notifications: notifications.filter(function (n) { return !n.is_read; }).length,
      drafts: user ? draftCount : undefined,
    };

    /* The profile page counts what the person wrote, not what the whole
       site holds. */
    var profileStats = {
      recipes: ownRecipes.length,
      bookmarks: savedIds.length,
      likes: likeIds.length,
      notifications: counts.notifications,
    };

    /* The own recipes, split into the three filters of the profile page. */
    var ownFilters = useMemo(function () {
      var drafts = ownRecipes.filter(function (r) { return r.status === "draft"; });
      var published = ownRecipes.filter(function (r) { return r.status !== "draft"; });
      return [
        { id: "all", label: "profile.myRecipes.filter.all", count: ownRecipes.length },
        { id: "published", label: "profile.myRecipes.filter.published", count: published.length },
        { id: "draft", label: "profile.myRecipes.filter.draft", count: drafts.length },
      ];
    }, [ownRecipes]);

    var shownOwn = useMemo(function () {
      if (ownFilter === "draft") {
        return ownRecipes.filter(function (r) { return r.status === "draft"; });
      }
      if (ownFilter === "published") {
        return ownRecipes.filter(function (r) { return r.status !== "draft"; });
      }
      return ownRecipes;
    }, [ownRecipes, ownFilter]);

    /* ---------------------------- views -------------------------- */
    function Grid(props) {
      if (props.loading) {
        return html`<div className="empty-state"><span className="spinner"></span></div>`;
      }
      if (!props.items || props.items.length === 0) {
        return html`<div className="empty-state">
          <strong>${props.emptyTitle || t("search.empty.title")}</strong>
          <p>${props.emptyBody || t("search.empty.body")}</p>
        </div>`;
      }
      return html`<div className="recipe-grid">
        ${props.items.map(function (r) {
          return html`<${LMC.ui.RecipeCard} key=${r.id} recipe=${r} t=${t} lang=${tl.lang}
              saved=${savedIds.indexOf(r.id) !== -1}
              onToggleSave=${toggleSave}
              onOpen=${function (id) { navigate("detail", String(id)); }} />`;
        })}
      </div>`;
    }

    /* --- home --- */

  var ctx = {
    byId: byId,
    categories: categories,
    createRecipe: createRecipe,
    deleteRecipe: deleteRecipe,
    draftCount: draftCount,
    feedError: feedError,
    ingredientFilter: ingredientFilter,
    ingredientIndex: ingredientIndex,
    likeIds: likeIds,
    loading: loading,
    navigate: navigate,
    notifKey: notifKey,
    notifications: notifications,
    ownFilter: ownFilter,
    ownFilters: ownFilters,
    ownRecipes: ownRecipes,
    profile: profile,
    profileStats: profileStats,
    publishRecipe: publishRecipe,
    recipes: recipes,
    refreshUser: refreshUser,
    route: route,
    savedIds: savedIds,
    setAuthOpen: setAuthOpen,
    setIngredientFilter: setIngredientFilter,
    setNotifKey: setNotifKey,
    setOwnFilter: setOwnFilter,
    setProfile: setProfile,
    setQuery: setQuery,
    setRecipes: setRecipes,
    setSort: setSort,
    setUser: setUser,
    showToast: showToast,
    shownOwn: shownOwn,
    sort: sort,
    t: t,
    tl: tl,
    toast: toast,
    toggleLike: toggleLike,
    toggleSave: toggleSave,
    updateRecipe: updateRecipe,
    user: user,
    visible: visible,
    Grid: Grid,
    signOut: signOut
  };
    return html`<div className="app-shell">
      <div className="layout" data-collapsed=${collapsed ? "true" : "false"}>
        <${LMC.ui.Sidebar}
          t=${t}
          activeTab=${route.name}
          counts=${counts}
          mobileOpen=${mobileOpen}
          onNavigate=${navigate}
          onToggleCollapse=${setCollapsed}
          onCloseMobile=${function () { setMobileOpen(false); }} />

        <div className="main-column">
          <${LMC.ui.Topbar}
            t=${t}
            user=${user}
            query=${query}
            onSearch=${function (value) {
              setQuery(value);
              if (route.name !== "home") setRoute({ name: "home", id: null });
            }}
            onNavigate=${navigate}
            onSignOut=${signOut}
            onRequestAuth=${function () { setAuthOpen(true); }}
            onToggleMobile=${function () { setMobileOpen(function (v) { return !v; }); }}
            theme=${tl.theme} setTheme=${tl.setTheme}
            lang=${tl.lang} setLang=${tl.setLang}
            effectiveTheme=${tl.effectiveTheme} />

          <main className="content">
            <div className="container page">
              <${Body} ctx=${ctx} />
            </div>
          </main>

          <${LMC.ui.Footer} t=${t} onNavigate=${navigate} />
        </div>
      </div>

      <${LMC.ui.Toast} message=${toast} />
      ${authOpen ? html`<${LMC.ui.AuthModal} t=${t}
          seed=${authSeed}
          onClose=${function () { setAuthOpen(false); setAuthSeed(null); }}
          onSuccess=${async function () {
            setAuthOpen(false);
            setAuthSeed(null);
            await refreshUser();
            var u = await LMC.api.auth.getUser();
            showToast(t("auth.signed.in.as", { name: (u.data && u.data.username) || "" }));
          }} />` : null}
    </div>`;
  }

  ReactDOM.createRoot(document.getElementById("root")).render(html`<${App} />`);
})();
