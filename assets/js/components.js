/* ============================================================
   Let Me Cook — UI components
   Templates use htm (tagged-template JSX) bound to React.createElement,
   so there is no build step and everything works from a static host.
   ============================================================ */
(function () {
  "use strict";

  var React = window.React;
  var html = window.htm.bind(React.createElement);
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useRef = React.useRef;

  /* ---------------------------------------------------------- Icons */
  var ICON_PATHS = {
    search: html`<circle cx="11" cy="11" r="7"></circle><path d="m20.5 20.5-4.2-4.2"></path>`,
    plus: html`<path d="M12 5v14M5 12h14"></path>`,
    bookmark: html`<path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1Z"></path>`,
    heart: html`<path d="M12 20s-7-4.5-7-9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7 3.5C19 15.5 12 20 12 20Z"></path>`,
    sun: html`<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"></path>`,
    moon: html`<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"></path>`,
    settings: html`<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"></path>`,
    globe: html`<circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3c2.4 2.4 3.6 5.6 3.6 9S14.4 18.6 12 21C9.6 18.6 8.4 15.4 8.4 12S9.6 5.4 12 3Z"></path>`,
    user: html`<circle cx="12" cy="8" r="3.5"></circle><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"></path>`,
    clock: html`<circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path>`,
    close: html`<path d="M6 6l12 12M18 6L6 18"></path>`,
    check: html`<path d="M20 6L9 17l-5-5"></path>`,
    edit: html`<path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path>`,
    chef: html`<path d="M6 20h12M7 20v-3M17 20v-3M6 9a3 3 0 1 1 2-5.2A3.5 3.5 0 0 1 12 2a3.5 3.5 0 0 1 4 1.8A3 3 0 1 1 18 9v8H6V9Z"></path>`,
    back: html`<path d="M15 5l-7 7 7 7"></path>`,
    camera: html`<path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"></path><circle cx="12" cy="13.5" r="3.2"></circle>`,
    refresh: html`<path d="M20 12a8 8 0 1 1-2.3-5.7"></path><path d="M20 4v5h-5"></path>`,
        play: html`<path d="M8 5.5v13l11-6.5-11-6.5Z"></path>`,
        stop: html`<rect x="7" y="7" width="10" height="10" rx="1.5"></rect>`,
    trash: html`<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"></path>`,
    send: html`<path d="M21 3 10.5 13.5M21 3l-6.5 18-5-8-8-5L21 3Z"></path>`,
    comment: html`<path d="M20 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2Z"></path>`,
    logout: html`<path d="M15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3M10 8l-4 4 4 4M6 12h9"></path>`,
    chevronDown: html`<path d="m6 9 6 6 6-6"></path>`,
    chevronLeft: html`<path d="m15 5-7 7 7 7"></path>`,
    chevronRight: html`<path d="m9 5 7 7-7 7"></path>`,
    menu: html`<path d="M4 6h16M4 12h16M4 18h16"></path>`,
    grid: html`<rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect>`,
    flame: html`<path d="M12 22a6 6 0 0 0 6-6c0-4-3-5-3-9 0 0-3 2-3 5 0-2-2-4-2-4s-2 3-2 6a4 4 0 0 0 4 8Z"></path>`,
    chart: html`<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"></path>`,
    users: html`<circle cx="9" cy="8" r="3"></circle><path d="M3 19c0-3 2.7-5 6-5s6 2 6 5"></path><path d="M17 11a3 3 0 1 0 0-6"></path><path d="M21 19c0-2.4-1.4-4.2-3.5-4.8"></path>`,
    bell: html`<path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"></path><path d="M10.5 20a2 2 0 0 0 3 0"></path>`,
    book: html`<path d="M4 5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-2V5Z"></path><path d="M8 3v18"></path>`,
    tag: html`<path d="M3 12V5a2 2 0 0 1 2-2h7l9 9-9 9-9-9Z"></path><circle cx="8" cy="8" r="1.4"></circle>`,
    utensils: html`<path d="M5 3v7a2 2 0 0 0 4 0V3M7 10v11"></path><path d="M17 3c-1.5 1.5-2 3-2 5s.5 3 2 3 2-1 2-3-.5-3.5-2-5ZM17 11v10"></path>`,
    google: html`<path d="M21 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.1a4.4 4.4 0 0 1-1.9 2.9v2.4h3.1c1.8-1.7 2.7-4.1 2.7-7.2Z" fill="currentColor" stroke="none"></path><path d="M12 21c2.4 0 4.4-.8 5.9-2.2l-3.1-2.4c-.9.6-2 .9-3.2.9-2.5 0-4.6-1.7-5.4-4H3v2.5A9 9 0 0 0 12 21Z" fill="currentColor" stroke="none" opacity=".8"></path><path d="M6.6 13.3a5.4 5.4 0 0 1 0-3.2V7.6H3a9 9 0 0 0 0 8.2l3.6-2.5Z" fill="currentColor" stroke="none" opacity=".6"></path><path d="M12 6.4c1.3 0 2.5.5 3.4 1.3l2.6-2.5A8.6 8.6 0 0 0 12 3a9 9 0 0 0-7.6 4.2l3.6 2.7A5.8 5.8 0 0 1 12 6.4Z" fill="currentColor" stroke="none"></path>`,
    eye: html`<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle>`,
    eyeOff: html`<path d="M3 3l18 18"></path><path d="M10.6 5.2A9.9 9.9 0 0 1 12 5c6.4 0 10 7 10 7a17.7 17.7 0 0 1-3.4 4.3"></path><path d="M6.2 6.4A17.4 17.4 0 0 0 2 12s3.6 7 10 7a9.8 9.8 0 0 0 4-.8"></path><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"></path>`,
  };

  function Icon(props) {
    var size = props.size || 18;
    return html`<svg xmlns="http://www.w3.org/2000/svg" width=${size} height=${size} viewBox="0 0 24 24"
        fill="none" stroke="currentColor" strokeWidth=${props.filled ? 0 : 1.8}
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
        style=${{ fill: props.filled ? "currentColor" : "none", display: "block" }}>
      ${ICON_PATHS[props.name] || null}
    </svg>`;
  }

  /* ------------------------------------------------------- Avatar
     One avatar component for the whole app: a photo when the profile
     has one (cropped to a circle by CSS), otherwise the first initial
     of the display name. `className` may override the default size. */
  function Avatar(props) {
    var name = props.name || "";
    var url = props.url || "";
    var cls = props.className || "avatar";
    var initial = (name.trim().charAt(0) || "?").toUpperCase();
    if (url) {
      return html`<span className=${cls + " avatar--photo"}>
          <img src=${url} alt=${name} loading="lazy" />
        </span>`;
    }
    return html`<span className=${cls} aria-hidden="true">${initial}</span>`;
  }

  /* ------------------------------------------------- Settings popover */
  function SettingsPopover(props) {
    var t = props.t;
    var theme = props.theme, setTheme = props.setTheme;
    var lang = props.lang, setLang = props.setLang;
    var open = props.open, onClose = props.onClose;
    var ref = React.useRef(null);

    useEffect(function () {
      if (!open) return;
      function onDocClick(e) {
        if (ref.current && !ref.current.contains(e.target)) onClose();
      }
      function onKey(e) { if (e.key === "Escape") onClose(); }
      document.addEventListener("mousedown", onDocClick);
      document.addEventListener("keydown", onKey);
      return function () {
        document.removeEventListener("mousedown", onDocClick);
        document.removeEventListener("keydown", onKey);
      };
    }, [open, onClose]);

    if (!open) return null;

    function Segmented(group, options, value, onChange) {
      return html`<div className="segmented" role="group" aria-label=${group}>
        ${options.map(function (opt) {
          return html`<button key=${opt.value} type="button" className="segmented__btn"
              aria-pressed=${value === opt.value ? "true" : "false"}
              onClick=${function () { onChange(opt.value); }}>${opt.label}</button>`;
        })}
      </div>`;
    }

    return html`<div className="settings-panel" ref=${ref} role="dialog" aria-label=${t("settings.title")}>
      <div className="settings-group">
        <div className="settings-label">${t("settings.theme")}</div>
        ${Segmented(t("settings.theme"), [
          { value: "light", label: t("settings.theme.light") },
          { value: "dark", label: t("settings.theme.dark") },
          { value: "system", label: t("settings.theme.system") },
        ], theme, setTheme)}
      </div>
      <div className="settings-group">
        <div className="settings-label">${t("settings.lang")}</div>
        ${Segmented(t("settings.lang"), [
          { value: "id", label: t("settings.lang.id") },
          { value: "en", label: t("settings.lang.en") },
        ], lang, setLang)}
      </div>
    </div>`;
  }

  /* ----------------------------------------------------------- Sidebar */
  /**
   * Navigation lives here and nowhere else. Items are grouped so the list
   * stays readable as it grows; a group collapses to a heading when the
   * sidebar is narrow, and the whole sidebar collapses to icons.
   */
  function Sidebar(props) {
    var t = props.t;
    var [collapsed, setCollapsed] = useState(false);
    var count = props.counts || {};

    var groups = [
      {
        label: t("side.group.browse"),
        items: [
          { id: "home", label: t("nav.home"), icon: "chef" },
          { id: "popular", label: t("side.popular"), icon: "flame", count: count.recipes },
          { id: "categories", label: t("side.categories"), icon: "grid" },
        ],
      },
      {
        label: t("side.group.mine"),
        items: [
          { id: "write", label: t("nav.write"), icon: "plus" },
          /* The drafts belong to one account, so the item only shows
             when somebody is signed in. */
          count.drafts === undefined
            ? null
            : { id: "drafts", label: t("nav.drafts"), icon: "edit", count: count.drafts },
          { id: "saved", label: t("side.saved"), icon: "bookmark", count: count.bookmarks },
          { id: "liked", label: t("side.liked"), icon: "heart", count: count.likes },
          { id: "notifications", label: t("nav.notifications"), icon: "bell", count: count.notifications },
          { id: "my-comments", label: t("nav.myComments"), icon: "comment" },
        ],
      },
      {
        label: t("side.group.account"),
        items: [
          { id: "profile", label: t("nav.profile"), icon: "user" },
          { id: "profile-edit", label: t("profile.edit"), icon: "settings" },
          { id: "activity", label: t("side.activity"), icon: "bell" },
        ],
      },
    ];

    return html`${[
      props.mobileOpen
        ? html`<button key="backdrop" type="button" className="sidebar__backdrop"
            aria-label=${t("side.menu")}
            onClick=${function () { props.onCloseMobile && props.onCloseMobile(); }}></button>`
        : null,
      html`<aside key="sidebar" className="sidebar" data-mobile-open=${props.mobileOpen ? "true" : "false"}
        aria-label=${t("nav.home")}>
      <div className="sidebar__head">
        <button className="sidebar__brand" onClick=${function () { props.onNavigate("home"); }}
            aria-label=${t("brand.name")}>
          <span className="sidebar__mark" aria-hidden="true">LC</span>
          <span className="sidebar__name">${t("brand.name")}</span>
        </button>
        <button type="button" className="sidebar__collapse"
            title=${collapsed ? t("side.expand") : t("side.collapse")}
            aria-label=${collapsed ? t("side.expand") : t("side.collapse")}
            aria-expanded=${collapsed ? "false" : "true"}
            onClick=${function () {
              setCollapsed(function (v) {
                var next = !v;
                props.onToggleCollapse(next);
                return next;
              });
            }}>
          <${Icon} name=${collapsed ? "chevronRight" : "chevronLeft"} size=${15} />
        </button>
      </div>

      ${groups.map(function (group) {
        return html`<div className="nav-group" key=${group.label}>
          <div className="nav-group__label">${group.label}</div>
          ${group.items.filter(Boolean).map(function (item) {
            var active = props.activeTab === item.id;
            return html`<button key=${item.id} type="button" className="nav-item"
                aria-current=${active ? "page" : "false"}
                title=${item.label}
                onClick=${function () {
                  props.onNavigate(item.id);
                  props.onCloseMobile && props.onCloseMobile();
                }}>
              <span className="nav-item__icon"><${Icon} name=${item.icon} size=${16} /></span>
              <span className="nav-item__label">${item.label}</span>
              ${item.count ? html`<span className="nav-item__count">${item.count}</span>` : null}
            </button>`;
          })}
        </div>`;
      })}
      </aside>`,
    ]}`;
  }

  /* ------------------------------------------------------------ Topbar */
  function Topbar(props) {
    var t = props.t;
    var [openSettings, setOpenSettings] = useState(false);

    return html`<header className="topbar">
      <button type="button" className="icon-btn topbar__menu"
          aria-label=${t("side.menu")}
          onClick=${props.onToggleMobile}>
        <${Icon} name="menu" size=${18} />
      </button>

      <div className="topbar__search">
        <div className="search-bar">
          <span className="search-bar__icon"><${Icon} name="search" size=${16} /></span>
          <input className="search-bar__input" type="search"
              value=${props.query || ""}
              placeholder=${t("search.placeholder")}
              aria-label=${t("search.placeholder")}
              onInput=${function (e) { props.onSearch(e.target.value); }} />
        </div>
      </div>

      <div className="topbar__actions">
        <button type="button" className="btn btn--primary btn--sm"
            onClick=${function () { props.onNavigate("write"); }}>
          <${Icon} name="plus" size=${14} />
          <span>${t("nav.write")}</span>
        </button>

        ${props.user
          ? html`<${AccountMenu} t=${t} user=${props.user}
                onNavigate=${props.onNavigate} onSignOut=${props.onSignOut} />`
          : html`<button type="button" className="btn btn--outline btn--sm"
                onClick=${props.onRequestAuth}>${t("auth.signin")}</button>`}

        <div className="settings-wrap">
          <button type="button" className="icon-btn" title=${t("settings.open")}
              aria-label=${t("settings.open")}
              aria-expanded=${openSettings ? "true" : "false"}
              onClick=${function () { setOpenSettings(function (v) { return !v; }); }}>
            <${Icon} name=${props.effectiveTheme === "dark" ? "moon" : "sun"} size=${16} />
          </button>
          <${SettingsPopover} t=${t} theme=${props.theme} setTheme=${props.setTheme}
              lang=${props.lang} setLang=${props.setLang}
              open=${openSettings} onClose=${function () { setOpenSettings(false); }} />
        </div>
      </div>
    </header>`;
  }

  /* ------------------------------------------------------- Account menu */
  function AccountMenu(props) {
    var t = props.t;
    var u = props.user;

    return html`<div className="menu menu--end">
      <button type="button" className="menu__trigger" aria-haspopup="true">
        <${Avatar} name=${u.username} url=${u.avatar_url} />
        <span>${u.username}</span>
        <span className="menu__chevron"><${Icon} name="chevronDown" size=${13} /></span>
      </button>

      <div className="menu__panel" role="menu">
        <div className="menu__group">
          <div className="menu__group-label">${u.email}</div>
          <button type="button" className="menu__item" role="menuitem"
              onClick=${function () { props.onNavigate("profile"); }}>
            <${Icon} name="user" size=${15} /> ${t("nav.profile")}
          </button>
          <button type="button" className="menu__item" role="menuitem"
              onClick=${function () { props.onNavigate("profile-edit"); }}>
            <${Icon} name="settings" size=${15} /> ${t("profile.edit")}
          </button>
          <button type="button" className="menu__item" role="menuitem"
              onClick=${function () { props.onNavigate("write"); }}>
            <${Icon} name="plus" size=${15} /> ${t("nav.write")}
          </button>
        </div>
        <div className="menu__group">
          <button type="button" className="menu__item" role="menuitem"
              onClick=${function () { props.onNavigate("saved"); }}>
            <${Icon} name="bookmark" size=${15} /> ${t("side.saved")}
          </button>
          <button type="button" className="menu__item" role="menuitem"
              onClick=${function () { props.onNavigate("liked"); }}>
            <${Icon} name="heart" size=${15} /> ${t("side.liked")}
          </button>
        </div>
        <div className="menu__group">
          <button type="button" className="menu__item" role="menuitem"
              onClick=${props.onSignOut}>
            <${Icon} name="logout" size=${15} /> ${t("profile.action.logout")}
          </button>
        </div>
      </div>
    </div>`;
  }

  /* --------------------------------------------------------- Recipe card */
  function RecipeCard(props) {
    var r = props.recipe;
    var t = props.t;
    var saved = props.saved;
    var description = (props.lang === "en" && r.description_en) ? r.description_en : r.description;

    return html`<article className="recipe-card">
      <div className="recipe-card__media" style=${{ cursor: "pointer" }}
           onClick=${function () { props.onOpen(r.id); }}>
        ${r.image_url
          ? html`<img className="recipe-card__img" src=${r.image_url} alt=${r.title} loading="lazy" />`
          : html`<div className="recipe-card__img recipe-card__img--empty" aria-hidden="true">
              <${Icon} name="chef" size=${28} />
            </div>`}
        ${r.status === "draft" ? html`<span className="recipe-card__badge">${t("card.draft")}</span>` : null}
        ${props.onEdit
          ? html`<button type="button" className="recipe-card__edit"
              aria-label=${t("card.editDraft")} title=${t("card.editDraft")}
              onClick=${function (e) { e.stopPropagation(); props.onEdit(r.id); }}>
            <${Icon} name="edit" size=${15} />
          </button>`
          : null}
        ${r.status === "draft"
          ? null
          : html`<button type="button" className="recipe-card__bookmark"
              aria-label=${t("card.bookmark")} aria-pressed=${saved ? "true" : "false"}
              title=${t("card.bookmark")}
              onClick=${function (e) { e.stopPropagation(); props.onToggleSave(r.id); }}>
            <${Icon} name="bookmark" size=${16} filled=${saved} />
          </button>`}
      </div>
      <div className="recipe-card__body">
        <h3 className="recipe-card__title"
            onClick=${function () { props.onOpen(r.id); }}>${r.title}</h3>
        <p className="recipe-card__desc">${description}</p>
        <div className="recipe-card__meta">
          <span className="recipe-card__author">
            <${Avatar} name=${r.author} url=${r.avatar_url} />
            <span>${r.author}</span>
          </span>
          <span className="recipe-card__stats">
            <span className="stat-inline" title=${t("comments.count", { n: r.comments || 0 })}>
              <${Icon} name="comment" size=${12} />
              ${r.comments || 0}
            </span>
            <span className="stat-inline">
              <${Icon} name="heart" size=${12} filled=${true} />
              ${r.likes}
            </span>
          </span>
        </div>
      </div>
    </article>`;
  }

  /* ------------------------------------------------ Video recorder */
  /**
   * Records a short clip from the camera + microphone and hands the
   * resulting Blob to onDone. The user sees a live preview while
   * recording and a playable clip afterwards. Used for recipe video and
   * comment cooksnaps; profile avatars never use this (image only).
   */
  function VideoRecorder(props) {
      var t = props.t;
      var maxSeconds = props.maxSeconds || 60;
      var maxMB = props.maxMB || 80;
      var onDone = props.onDone || function () {};

      var [busy, setBusy] = useState(false);
      var [recording, setRecording] = useState(false);
      var [elapsed, setElapsed] = useState(0);
      var [preview, setPreview] = useState(null);
      var [err, setErr] = useState("");
      var [live, setLive] = useState(null);
      var [silent, setSilent] = useState(false);

      var recorderRef = React.useRef(null);
      var streamRef = React.useRef(null);
      var fallbackRef = React.useRef(null);
      var timerRef = React.useRef(null);

      /* The recorder holds the camera too, and it gives it up when the
         photo camera takes over. */
      var holder = {
        stop: function () {
          if (recorderRef.current && recorderRef.current.stop) recorderRef.current.stop();
          if (streamRef.current) streamRef.current.getTracks().forEach(function (tr) { tr.stop(); });
          streamRef.current = null;
          setLive(null);
        },
      };

      useEffect(function () {
        return function () {
          if (timerRef.current) clearInterval(timerRef.current);
          if (streamRef.current) streamRef.current.getTracks().forEach(function (tr) { tr.stop(); });
          releaseCamera(holder);
        };
      }, []);

      /* The live preview needs the stream on the element itself. React
         cannot set srcObject as an attribute, so it goes on by hand. */
      var liveRef = React.useRef(null);
      useEffect(function () {
        if (live && liveRef.current) liveRef.current.srcObject = live;
      }, [live]);

      async function start() {
        setErr("");
        setBusy(true);
        /* The previous holder gives up the camera first: a browser serves
           the camera to one thing at a time. */
        claimCamera(holder);
        var handle = window.LMC.api.storage.createVideoRecorder({
          maxSeconds: maxSeconds,
          maxMB: maxMB,
          onStream: function (s) {
            streamRef.current = s;
            setLive(s);
          },
        });
        if (handle.error) {
          setErr(t("video.unavailable"));
          setBusy(false);
          return;
        }
        recorderRef.current = handle;
        setRecording(true);
        setElapsed(0);
        timerRef.current = setInterval(function () {
          setElapsed(function (e) { return e + 1; });
        }, 1000);

        try {
          var blob = await handle.promise;
          /* The microphone was refused, but the camera worked: the
             recording goes on without the sound. */
          setSilent(!!handle.silent);
          var url = URL.createObjectURL(blob);
          setPreview(url);
          onDone(blob);
        } catch (e) {
          var reason = describeMediaError(e);
          if (reason === "denied") {
            var blocked = await isBlocked("camera");
            if (blocked) reason = "blocked";
          }
          setErr(t("video." + reason));
        } finally {
          setRecording(false);
          if (timerRef.current) clearInterval(timerRef.current);
          releaseCamera(holder);
          setBusy(false);
        }
      }

      function stop() {
        if (recorderRef.current) recorderRef.current.stop();
      }

      function retake() {
        if (preview) { URL.revokeObjectURL(preview); setPreview(null); }
      }

      var mm = Math.floor(elapsed / 60);
      var ss = String(elapsed % 60).padStart(2, "0");

      /* The compact form is a single button, for a place that already
         carries other buttons of its own. */
      if (props.compact && !live && !preview) {
        return html`<button type="button" className="btn btn--outline btn--sm"
            disabled=${busy} onClick=${start}>
          <${Icon} name="camera" size=${14} /> ${t("video.record")}
        </button>`;
      }

      return html`<div className="video-recorder">
        ${live ? html`<video className="video-recorder__live" ref=${liveRef}
            autoPlay muted playsInline></video>` : null}

        ${preview
          ? html`<video className="video-recorder__preview" controls preload="metadata"
                src=${preview}></video>`
          : html`<div className="video-recorder__hint">
              <${Icon} name="camera" size=${16} />
              ${recording ? t("video.recording", { n: mm + ":" + ss }) : t("video.recordHint")}
            </div>`}

        ${silent ? html`<p className="form-note">${t("video.silent")}</p>` : null}

        ${err ? html`<div className="form-error" role="alert">
            <span>${err}</span>
            <button type="button" className="link-btn" onClick=${start}>
              ${t("video.retry")}
            </button>
          </div>` : null}

        ${err
          ? html`<label className="link-btn video-recorder__fallback">
              ${t("video.fallback")}
              <input ref=${fallbackRef} type="file" accept="video/*" capture="user" hidden
                  onChange=${function (e) {
                    var f = e.target.files && e.target.files[0];
                    if (fallbackRef.current) fallbackRef.current.value = "";
                    if (f) {
                      var url = URL.createObjectURL(f);
                      setPreview(url);
                      onDone(f);
                    }
                  }} />
            </label>`
          : null}

        <div className="video-recorder__actions">
          ${!preview
            ? html`<button type="button" className="btn btn--outline btn--sm"
                  disabled=${busy || recording}
                  onClick=${start}>
                <${Icon} name="camera" size=${14} />
                ${recording ? t("video.stop") : t("video.record")}
              </button>`
            : html`<button type="button" className="btn btn--outline btn--sm"
                  onClick=${retake}>
                <${Icon} name="refresh" size=${14} />
                ${t("video.retake")}
              </button>`}
          ${recording ? html`<button type="button" className="btn btn--danger btn--sm"
                onClick=${stop}>
                <${Icon} name="stop" size=${14} />
                ${t("video.stop")}
              </button>` : null}
        </div>
      </div>`;
    }

  /* ------------------------------------------------- Photo capture */
  /* The camera can only serve one thing at a time. A browser gives it
     to the first one that asks and refuses the second, so whoever asks
     now shuts the previous one down. */
  var cameraHolder = null;

  function claimCamera(holder) {
    if (cameraHolder && cameraHolder !== holder && cameraHolder.stop) {
      try { cameraHolder.stop(); } catch (e) { /* the other one closes itself */ }
    }
    cameraHolder = holder;
  }

  function releaseCamera(holder) {
    if (cameraHolder === holder) cameraHolder = null;
  }

  /* A browser that the user told "no" once keeps saying no for that
     site, and it stops asking. That case needs a different answer than
     a permission the user simply dismissed. */
  function isBlocked(name) {
    if (!navigator.permissions || !navigator.permissions.query) return Promise.resolve(false);
    return navigator.permissions.query({ name: name }).then(function (s) {
      return s.state === "denied";
    }).catch(function () { return false; });
  }

  /* The reason the browser gave for refusing the camera. The storage API
     knows the names; a local copy keeps this file independent. */
  function describeMediaError(err) {
    if (window.LMC.api.storage && window.LMC.api.storage.describeMediaError) {
      return window.LMC.api.storage.describeMediaError(err);
    }
    var name = (err && err.name) || "";
    if (name === "NotAllowedError" || name === "SecurityError") return "denied";
    if (name === "NotFoundError" || name === "OverconstrainedError") return "missing";
    if (name === "NotReadableError" || name === "AbortError") return "busy";
    return "unknown";
  }

  /**
   * Takes a photo with the device camera and hands the resulting File to
   * onDone. A file input with the capture attribute only opens the camera
   * on a phone; on a desktop the browser falls back to the file manager.
   * This component opens the camera itself, the same way the video
   * recorder does, so the shutter works everywhere.
   */
  function PhotoCapture(props) {
    var t = props.t;
    var onDone = props.onDone || function () {};

    var [busy, setBusy] = useState(false);
    var [live, setLive] = useState(null);
    var [err, setErr] = useState("");

    var videoRef = React.useRef(null);
    var streamRef = React.useRef(null);
    var fallbackRef = React.useRef(null);

    function stopStream() {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(function (tr) { tr.stop(); });
        streamRef.current = null;
      }
      releaseCamera(holder);
    }

    var holder = { stop: function () { setLive(null); stopStream(); } };

    useEffect(function () {
      return function () { stopStream(); };
    }, []);

    /* The stream is attached once the video element is on the page. */
    useEffect(function () {
      if (live && videoRef.current) videoRef.current.srcObject = live;
    }, [live]);

    async function open() {
      setErr("");
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setErr(t("camera.unavailable"));
        return;
      }
      setErr("");
      setBusy(true);
      /* The previous holder gives up the camera first: a browser serves
         the camera to one thing at a time. */
      claimCamera(holder);
      try {
        /* The back camera takes the better picture of a dish. */
        var s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        streamRef.current = s;
        setLive(s);
      } catch (e) {
        /* A refused permission and a busy camera need different
           answers, so the reason is kept. */
        var reason = describeMediaError(e);
        if (reason === "denied") {
          var blocked = await isBlocked("camera");
          if (blocked) reason = "blocked";
        }
        setErr(t("camera." + reason));
      }
      setBusy(false);
    }

    function close() {
      stopStream();
      setLive(null);
    }

    function shoot() {
      var v = videoRef.current;
      if (!v || !v.videoWidth) { setErr(t("camera.failed")); return; }
      var canvas = document.createElement("canvas");
      canvas.width = v.videoWidth;
      canvas.height = v.videoHeight;
      canvas.getContext("2d").drawImage(v, 0, 0);
      canvas.toBlob(function (blob) {
        if (!blob) { setErr(t("camera.failed")); return; }
        var file = new File([blob], "camera-" + Date.now() + ".jpg", { type: "image/jpeg" });
        close();
        onDone(file);
      }, "image/jpeg", 0.92);
    }

    return html`<div className="photo-capture">
      ${live
        ? html`<video className="photo-capture__live" ref=${videoRef}
              autoPlay muted playsInline></video>`
        : null}

      ${err ? html`<div className="form-error" role="alert">
          <span>${err}</span>
          <button type="button" className="link-btn" onClick=${open}
              disabled=${busy}>${t("camera.retry")}</button>
        </div>` : null}

      <div className="photo-capture__actions">
        ${live
          ? html`<button type="button" className="btn btn--primary btn--sm" onClick=${shoot}>
                <${Icon} name="camera" size=${14} /> ${t("camera.shot")}
              </button>
              <button type="button" className="btn btn--outline btn--sm" onClick=${close}>
                ${t("write.action.cancel")}
              </button>`
          : html`<button type="button" className="btn btn--outline btn--sm"
                disabled=${busy} onClick=${open}>
              <${Icon} name="camera" size=${14} /> ${t("camera.open")}
            </button>`}
      </div>

      ${err
        ? html`<label className="link-btn photo-capture__fallback">
            ${t("camera.fallback")}
            <input ref=${fallbackRef} type="file" accept="image/*" capture="user" hidden
                onChange=${function (e) {
                  var f = e.target.files && e.target.files[0];
                  if (fallbackRef.current) fallbackRef.current.value = "";
                  if (f) onDone(f);
                }} />
          </label>`
        : null}

      ${live || props.compact
        ? null
        : html`<p className="photo-capture__hint">${t("camera.hint")}</p>`}
    </div>`;
  }

  /* -------------------------------------------------------- Write form */
  /* The categories a recipe can be filed under. Kept in one place so the
     write form and the category tiles agree on the same vocabulary. */
  var CATEGORY_OPTIONS = [
    "Nasi & Mie",
    "Sup",
    "Ayam",
    "Daging",
    "Ikan & Seafood",
    "Sayur",
    "Camilan",
    "Manisan",
    "Minuman",
    "Lainnya",
  ];

  function WriteRecipeForm(props) {
    var t = props.t;
    /* `props.recipe` is set when editing an existing recipe. The form then
       pre-fills every field and submits through `props.onSave`. */
    var editing = !!props.recipe;
    var initial = props.recipe || {};
    /* A draft that is being edited can be published or kept as a draft. */
    var editingDraft = editing && initial.status === "draft";

    var [title, setTitle] = useState(initial.title || "");
    var [description, setDescription] = useState(initial.description || "");
    var [imageUrl, setImageUrl] = useState(initial.image_url || "");
    var [minutes, setMinutes] = useState(String(initial.cook_minutes || ""));
    var [servings, setServings] = useState(initial.servings != null ? String(initial.servings) : "");
    var [preview, setPreview] = useState(null);
    var [file, setFile] = useState(null);
    var [busy, setBusy] = useState(false);
    var [err, setErr] = useState("");
    var [category, setCategory] = useState(initial.category || "");
    var [stepsText, setStepsText] = useState((initial.steps || []).join("\n"));
    var [ingredients, setIngredients] = useState(initial.ingredients || []);
    var [newIngredientName, setNewIngredientName] = useState("");
    var [newIngredientQty, setNewIngredientQty] = useState("");
    var [vocabulary, setVocabulary] = useState([]);
    var inputRef = React.useRef(null);
    var videoInputRef = React.useRef(null);
    var [videoFile, setVideoFile] = useState(null);
    var [videoPreview, setVideoPreview] = useState(initial.video_url || null);
    var [videoKey, setVideoKey] = useState(0);

    /* The shared ingredient vocabulary, used for the autocomplete. */
    React.useEffect(function () {
      var cancelled = false;
      window.LMC.api.recipes.ingredientNames().then(function (res) {
        if (!cancelled && res && res.data) setVocabulary(res.data);
      });
      return function () { cancelled = true; };
    }, []);

    /* Switching to another recipe resets the form to that recipe's values. */
    React.useEffect(function () {
      setTitle(initial.title || "");
      setDescription(initial.description || "");
      setImageUrl(initial.image_url || "");
      setMinutes(String(initial.cook_minutes || ""));
      setServings(initial.servings != null ? String(initial.servings) : "");
      setCategory(initial.category || "");
      setStepsText((initial.steps || []).join("\n"));
      setIngredients(initial.ingredients || []);
      setPreview(null);
      setFile(null);
      setVideoFile(null);
      setVideoPreview(initial.video_url || null);
      setNewIngredientName("");
      setNewIngredientQty("");
    }, [initial.id]);

    function addIngredient(name, quantity) {
      var clean = String(name || "").trim();
      if (!clean) return;
      setIngredients(function (list) {
        var exists = list.some(function (i) {
          return i.name.toLowerCase() === clean.toLowerCase();
        });
        if (exists) return list;
        return list.concat([{ name: clean, quantity: String(quantity || "").trim() }]);
      });
    }

    function updateIngredient(index, patch) {
      setIngredients(function (list) {
        return list.map(function (item, i) {
          if (i !== index) return item;
          return Object.assign({}, item, patch);
        });
      });
    }

    function removeIngredient(index) {
      setIngredients(function (list) {
        return list.filter(function (_, i) { return i !== index; });
      });
    }

    function pickVideo(e) {
          var f = e.target.files && e.target.files[0];
          if (videoInputRef.current) videoInputRef.current.value = "";
          if (!f) return;
          setErr("");
          if (!window.LMC.api.storage.isVideo(f)) {
            setErr(t("write.video.invalid"));
            return;
          }
          if (videoPreview) URL.revokeObjectURL(videoPreview);
          setVideoFile(f);
          setVideoPreview(URL.createObjectURL(f));
        }

        function clearVideo() {
          if (videoPreview) URL.revokeObjectURL(videoPreview);
          setVideoFile(null);
          setVideoPreview(null);
          setVideoKey(function (k) { return k + 1; });
        }

    async function pickFile(e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      await usePhotoFile(f);
    }

    /* A photo can come from the file manager or straight from the
       camera; both end up here. */
    async function usePhotoFile(f) {
      if (!f) return;
      setErr("");
      try {
        var c = await window.LMC.api.storage.compress(f);
        setPreview(c.dataUrl);
        setFile(f);
      } catch (ex) {
        setErr(ex.message || t("toast.error"));
      }
    }

    function buildPayload(status) {
          return {
            title: title.trim(),
            description: description.trim(),
            image_url: imageUrl.trim() || null,
            video_url: videoPreview && !videoFile ? videoPreview : null,
            cook_minutes: Number(minutes) || 0,
            servings: Number(servings) || null,
            category: category.trim() || null,
            steps: stepsText
              .split("\n")
              .map(function (line) { return line.trim(); })
              .filter(Boolean),
            ingredients: ingredients,
            status: status,
          };
        }

        async function submit(status, event) {
          if (event) event.preventDefault();
          if (!title.trim() || !description.trim() || busy) return;

          if (!props.user) {
            props.onRequestAuth();
            return;
          }

          setBusy(true);
          setErr("");
          try {
            var payload = buildPayload(status);

            // an uploaded photo wins over a pasted URL
            if (file) {
              var up = await window.LMC.api.storage.upload(file, props.user.id);
              if (up.error) {
                setErr(up.error.message || t("toast.error"));
                return;
              }
              payload.image_url = up.url;
            }

            if (videoFile) {
              var vu = await window.LMC.api.storage.upload(videoFile, props.user.id);
              if (vu.error) {
                setErr(vu.error.message || t("toast.error"));
                return;
              }
              payload.video_url = vu.url;
            }

        if (editing) {
          props.onSave(props.recipe.id, payload);
          return;
        }

        props.onCreate(payload);
                setTitle(""); setDescription(""); setImageUrl("");
                setMinutes(""); setServings(""); setPreview(null); setFile(null);
                setCategory(""); setStepsText(""); setIngredients([]);
                clearVideo();
                if (inputRef.current) inputRef.current.value = "";
                if (videoInputRef.current) videoInputRef.current.value = "";
      } finally {
        setBusy(false);
      }
    }

    return html`<section className="panel">
      <h2 className="panel__title">${editing ? t("write.editTitle") : t("write.title")}</h2>
      <p className="panel__hint">${editing ? t("write.editHint") : t("write.hint")}</p>

      ${!props.user ? html`<div className="signin-prompt">
        <p>${t("profile.guest.note")}</p>
        <button type="button" className="btn btn--primary btn--sm" onClick=${props.onRequestAuth}>
          ${t("auth.signin")}
        </button>
      </div>` : null}

      ${err ? html`<div className="form-error" role="alert">${err}</div>` : null}

      <form onSubmit=${function (e) { submit("published", e); }}>
        <div className="field">
          <label className="field__label" htmlFor="recipe-title">${t("write.field.title")}</label>
          <input id="recipe-title" className="field__input" type="text" required
              value=${title} placeholder=${t("write.field.title.ph")}
              onInput=${function (e) { setTitle(e.target.value); }} />
        </div>

        <div className="field">
          <label className="field__label" htmlFor="recipe-desc">${t("write.field.desc")}</label>
          <textarea id="recipe-desc" className="field__textarea" required rows="6"
              value=${description} placeholder=${t("write.field.desc.ph")}
              onInput=${function (e) { setDescription(e.target.value); }}></textarea>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="recipe-image">${t("write.field.image")}</label>
          <input id="recipe-image" className="field__input" type="url"
              value=${imageUrl} placeholder=${t("write.field.image.ph")}
              onInput=${function (e) { setImageUrl(e.target.value); }} />
        </div>

        <div className="field">
          <label className="field__label" htmlFor="recipe-category">${t("write.field.category")}</label>
          <input id="recipe-category" className="field__input" type="text"
              value=${category} placeholder=${t("write.field.category.ph")}
              list="recipe-category-options"
              onInput=${function (e) { setCategory(e.target.value); }} />
          <datalist id="recipe-category-options">
            ${CATEGORY_OPTIONS.map(function (c) { return html`<option key=${c} value=${c}></option>`; })}
          </datalist>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="recipe-ingredients">${t("write.field.ingredients")}</label>
          <p className="panel__hint">${t("write.field.ingredients.hint")}</p>

          ${ingredients.length ? html`<ul className="ingredient-editor">
            ${ingredients.map(function (item, i) {
              return html`<li key=${i} className="ingredient-editor__row">
                <span className="ingredient-editor__name">${item.name}</span>
                <input className="field__input ingredient-editor__qty" type="text"
                    value=${item.quantity} placeholder=${t("write.field.quantity.ph")}
                    aria-label=${t("write.field.quantity")}
                    onInput=${function (e) { updateIngredient(i, { quantity: e.target.value }); }} />
                <button type="button" className="link-btn" aria-label=${t("write.field.ingredients.remove")}
                    onClick=${function () { removeIngredient(i); }}>${t("write.action.cancel")}</button>
              </li>`;
            })}
          </ul>` : null}

          <div className="ingredient-editor__add">
            <input className="field__input" type="text" list="recipe-ingredient-vocabulary"
                value=${newIngredientName} placeholder=${t("write.field.ingredients.ph")}
                aria-label=${t("write.field.ingredients")}
                onInput=${function (e) { setNewIngredientName(e.target.value); }} />
            <datalist id="recipe-ingredient-vocabulary">
              ${vocabulary.map(function (name) { return html`<option key=${name} value=${name}></option>`; })}
            </datalist>
            <input className="field__input ingredient-editor__qty" type="text"
                value=${newIngredientQty} placeholder=${t("write.field.quantity.ph")}
                aria-label=${t("write.field.quantity")}
                onInput=${function (e) { setNewIngredientQty(e.target.value); }} />
            <button type="button" className="btn btn--outline btn--sm"
                onClick=${function () {
                  addIngredient(newIngredientName, newIngredientQty);
                  setNewIngredientName("");
                  setNewIngredientQty("");
                }}>${t("write.field.ingredients.add")}</button>
          </div>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="recipe-steps">${t("write.field.steps")}</label>
          <p className="panel__hint">${t("write.field.steps.hint")}</p>
          <textarea id="recipe-steps" className="field__textarea" rows="5"
              value=${stepsText} placeholder=${t("write.field.steps.ph")}
              onInput=${function (e) { setStepsText(e.target.value); }}></textarea>
        </div>

        <div className="field">
          <label className="field__label">${t("write.field.photo")}</label>
          <p className="panel__hint">${t("write.field.photo.hint")}</p>
          <div className="photo-picker">
            <label className="upload-btn">
              <${Icon} name="plus" size=${14} />
              ${t("write.photo.upload")}
              <input ref=${inputRef} type="file" accept="image/*" hidden onChange=${pickFile} />
            </label>
            <${PhotoCapture}
              t=${t}
              onDone=${function (f) { usePhotoFile(f); }} />
          </div>
          ${preview ? html`<div className="composer__preview">
            <img src=${preview} alt="recipe preview" />
            <button type="button" className="composer__preview-remove" aria-label=${t("write.action.cancel")}
                onClick=${function () {
                  setPreview(null); setFile(null);
                  if (inputRef.current) inputRef.current.value = "";
                }}><${Icon} name="close" size=${12} /></button>
          </div>` : null}
        </div>

        <div className="field">
                    <label className="field__label">${t("write.field.video")}</label>
                    <p className="panel__hint">${t("write.field.video.hint")}</p>
                    <div style=${{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center" }}>
                      <label className="upload-btn">
                        <${Icon} name="plus" size=${14} />
                        ${t("write.video.upload")}
                        <input ref=${videoInputRef} type="file" accept="video/*" hidden onChange=${pickVideo} />
                      </label>
                      ${videoFile ? html`<span className="video-recorder__file">
                        <${Icon} name="play" size=${13} />
                        ${t("video.attached")}
                        <button type="button" className="link-btn" onClick=${clearVideo}>
                          ${t("write.action.cancel")}
                        </button>
                      </span>` : null}
                    </div>
                    <${VideoRecorder}
                      key=${videoKey}
                      t=${t}
                      maxSeconds=${60}
                      maxMB=${window.LMC.api.storage.MAX_VIDEO_MB || 80}
                      onDone=${function (blob) {
                        if (videoPreview) URL.revokeObjectURL(videoPreview);
                        setVideoFile(blob);
                        setVideoPreview(URL.createObjectURL(blob));
                      }} />
                    ${videoPreview ? html`<div className="composer__preview composer__preview--video">
                        <video src=${videoPreview} controls preload="metadata"></video>
                        <button type="button" className="composer__preview-remove" aria-label=${t("write.action.cancel")}
                            onClick=${clearVideo}><${Icon} name="close" size=${12} /></button>
                      </div>` : null}
                  </div>

        <div className="field-row">
          <div className="field" style=${{ marginBottom: 0 }}>
            <label className="field__label" htmlFor="recipe-time">${t("write.field.time")}</label>
            <input id="recipe-time" className="field__input" type="number" min="0"
                value=${minutes} placeholder="30"
                onInput=${function (e) { setMinutes(e.target.value); }} />
          </div>
          <div className="field" style=${{ marginBottom: 0 }}>
            <label className="field__label" htmlFor="recipe-servings">${t("write.field.portions")}</label>
            <input id="recipe-servings" className="field__input" type="number" min="1"
                value=${servings} placeholder="4"
                onInput=${function (e) { setServings(e.target.value); }} />
          </div>
        </div>

        <div style=${{ display: "flex", gap: "0.6rem", marginTop: "1.4rem", flexWrap: "wrap" }}>
          ${editing
            ? html`${editingDraft
                ? [
                  /* A draft can be published or kept as a draft. */
                  html`<button key="publish" type="submit" className="btn btn--primary" disabled=${busy}
                      style=${{ opacity: busy ? 0.7 : 1 }}>
                    ${busy ? html`<span className="spinner"></span>` : html`<${Icon} name="plus" size=${15} />`}
                    ${t("write.action.publish")}
                  </button>`,
                  html`<button key="draft" type="button" className="btn btn--outline" disabled=${busy}
                      onClick=${function () { submit("draft"); }}>
                    ${t("write.action.draft")}
                  </button>`,
                ]
                : [
                  html`<button key="save" type="submit" className="btn btn--primary" disabled=${busy}
                      style=${{ opacity: busy ? 0.7 : 1 }}>
                    ${busy ? html`<span className="spinner"></span>` : html`<${Icon} name="check" size=${15} />`}
                    ${t("write.action.save")}
                  </button>`,
                ]}${[
              html`<button key="cancel" type="button" className="btn btn--outline" disabled=${busy}
                  onClick=${props.onCancel}>${t("write.action.cancelEdit")}</button>`,
            ]}`
            : html`${[
              html`<button key="publish" type="submit" className="btn btn--primary" disabled=${busy}
                  style=${{ opacity: busy ? 0.7 : 1 }}>
                ${busy ? html`<span className="spinner"></span>` : html`<${Icon} name="plus" size=${15} />`}
                ${t("write.action.publish")}
              </button>`,
              html`<button key="draft" type="button" className="btn btn--outline" disabled=${busy}
                  onClick=${function () { submit("draft"); }}>
                ${t("write.action.draft")}
              </button>`,
            ]}`}
        </div>
      </form>
    </section>`;
  }

  /* ------------------------------------------------------------ Profile */
  function ProfilePanel(props) {
    var t = props.t;
    var user = props.user;
    var name = user ? user.username : t("profile.guest");
    var location = user && user.city
      ? [user.city, user.province].filter(Boolean).join(", ")
      : "";

    /* Outbound links (max 3), shown under the bio. Each row is the
       human label plus the clickable URL. */
    return html`<section className="panel profile-card">
      <div className="profile-head">
        <${Avatar} name=${name} url=${user ? user.avatar_url : ""}
            className="profile-avatar" />
        <div>
          <h2 className="profile-name">${name}</h2>
          <p className="profile-email">${user ? user.email : t("profile.email")}</p>
          ${location ? html`<p className="profile-location">
            <${Icon} name="globe" size=${13} /> ${location}
          </p>` : null}
        </div>
        ${user ? html`<button type="button" className="btn btn--outline btn--sm"
            style=${{ marginLeft: "auto" }}
            onClick=${props.onEditProfile}>
          <${Icon} name="settings" size=${14} /> ${t("profile.edit")}
        </button>` : null}
      </div>

      ${user && user.bio ? html`<p className="profile-bio">${user.bio}</p>` : null}

      ${user && Array.isArray(user.links) && user.links.length
        ? html`<ul className="profile-links">
            ${user.links.map(function (link, i) {
              return html`<li key=${i}>
                  <a className="profile-link" href=${link.url}
                      target="_blank" rel="noopener noreferrer">
                    <span className="profile-links__name">${link.name}</span>
                    <span className="profile-links__url">${link.url}</span>
                  </a>
                </li>`;
            })}
          </ul>`
        : null}

      <div className="profile-stats">
        <div><span className="stat__value">${props.stats.recipes}</span><span className="stat__label">${t("profile.recipes")}</span></div>
        <div><span className="stat__value">${props.stats.bookmarks}</span><span className="stat__label">${t("profile.bookmarks")}</span></div>
        <div><span className="stat__value">${props.stats.likes}</span><span className="stat__label">${t("profile.likes")}</span></div>
      </div>

      ${user
        ? html`<div style=${{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
            <button type="button" className="btn btn--outline"
                onClick=${props.onSignOut}>
              <${Icon} name="logout" size=${14} /> ${t("profile.action.logout")}
            </button>
          </div>`
        : html`<div>
            <p className="panel__hint">${t("profile.guest.note")}</p>
            <button type="button" className="btn btn--primary"
                onClick=${props.onAuth}>
              ${t("profile.action.login")}
            </button>
          </div>`}
    </section>`;
  }

  /* ------------------------------------------------------------- Footer */
  /* Every link in the footer leads somewhere: the ones that belong to
     the app walk to their page, the ones that belong to the project
     open the repository. */
  var REPO_URL = "https://github.com/Kklmfir/se20261";
  var LICENSE_URL = REPO_URL + "/blob/main/LICENSE";

  function Footer(props) {
    var t = props.t;
    var year = new Date().getFullYear();
    var navigate = props.onNavigate || function () {};

    var columns = [
      {
        title: t("footer.explore"),
        links: [
          { label: t("nav.home"), page: "home" },
          { label: t("side.popular"), page: "popular" },
          { label: t("side.categories"), page: "categories" },
        ],
      },
      {
        title: t("footer.account"),
        links: [
          { label: t("nav.write"), page: "write" },
          { label: t("side.saved"), page: "saved" },
          { label: t("side.liked"), page: "liked" },
        ],
      },
      {
        title: t("footer.about"),
        links: [
          { label: t("footer.tag"), href: REPO_URL },
          { label: "MIT License", href: LICENSE_URL },
        ],
      },
    ];

    return html`<footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          ${columns.map(function (col) {
            return html`<div className="footer-col" key=${col.title}>
              <div className="footer-col__title">${col.title}</div>
              <ul className="footer-col__list">
                ${col.links.map(function (link, i) {
                  return html`<li key=${i}>
                    ${link.href
                      ? html`<a href=${link.href} target="_blank" rel="noopener noreferrer">${link.label}</a>`
                      : html`<a href="#" onClick=${function (e) {
                          e.preventDefault();
                          navigate(link.page);
                        }}>${link.label}</a>`}
                  </li>`;
                })}
              </ul>
            </div>`;
          })}
        </div>

        <div className="site-footer__inner">
          <span>© ${year} ${t("brand.name")} — ${t("footer.tag")}</span>
          <a href=${REPO_URL} target="_blank" rel="noopener noreferrer">${t("footer.rights")}</a>
        </div>
      </div>
    </footer>`;
  }

  /* Relative time label, matching the format used on the recipe detail. */
  function timeAgo(iso, lang) {
    var then = new Date(iso).getTime();
    if (isNaN(then)) return "";
    var diff = Math.max(0, Date.now() - then) / 1000;
    var id = lang === "id";
    if (diff < 60) return id ? "baru saja" : "just now";
    if (diff < 3600) {
      var m = Math.floor(diff / 60);
      return id ? m + " menit lalu" : m + " min ago";
    }
    if (diff < 86400) {
      var h = Math.floor(diff / 3600);
      return id ? h + " jam lalu" : h + " h ago";
    }
    if (diff < 604800) {
      var d = Math.floor(diff / 86400);
      return id ? d + " hari lalu" : d + " d ago";
    }
    return new Date(iso).toLocaleDateString(id ? "id-ID" : "en-US", {
      day: "numeric", month: "short", year: "numeric",
    });
  }

  /* ----------------------------------------------------- Notifications */
  /** Lists likes and comments other people left on the user's recipes. */
  function NotificationsPanel(props) {
    var t = props.t;
    var [items, setItems] = useState([]);
    var [loading, setLoading] = useState(true);

    React.useEffect(function () {
      var cancelled = false;
      window.LMC.api.notifications.list().then(function (res) {
        if (cancelled) return;
        setItems(res.data || []);
        setLoading(false);
      });
      return function () { cancelled = true; };
    }, [props.reloadKey]);

    async function markAll() {
      await window.LMC.api.notifications.markAllRead();
      setItems(function (list) {
        return list.map(function (n) { return Object.assign({}, n, { is_read: true }); });
      });
      if (props.onChanged) props.onChanged();
    }

    async function markOne(id) {
      await window.LMC.api.notifications.markRead(id);
      setItems(function (list) {
        return list.map(function (n) {
          return String(n.id) === String(id) ? Object.assign({}, n, { is_read: true }) : n;
        });
      });
      if (props.onChanged) props.onChanged();
    }

    var unread = items.filter(function (n) { return !n.is_read; }).length;

    return html`<div>
      <div className="page__head">
        <div>
          <h1 className="page__title">${t("notif.title")}</h1>
          <p className="page__subtitle">${t("notif.subtitle", { n: items.length })}</p>
        </div>
        ${unread ? html`<button type="button" className="btn btn--outline btn--sm"
            onClick=${markAll}>${t("notif.markAll")}</button>` : null}
      </div>

      ${loading
        ? html`<div className="empty-state"><span className="spinner"></span></div>`
        : items.length === 0
          ? html`<div className="empty-state"><p>${t("notif.empty")}</p></div>`
          : html`<ul className="notif-list">
              ${items.map(function (n) {
                return html`<li key=${n.id} className=${
                  "notif-item" + (n.is_read ? "" : " notif-item--unread")
                }>
                  <span className="notif-item__icon">
                    <${Icon} name=${n.type === "like" ? "heart" : "comment"} size=${15} filled=${!n.is_read} />
                  </span>
                  <div className="notif-item__body">
                    <p className="notif-item__text">
                      <strong>${n.actor_name}</strong> ${t("notif." + n.type)}
                      ${n.recipe_title ? html`<span className="notif-item__recipe"> — ${n.recipe_title}</span>` : null}
                    </p>
                    <span className="notif-item__time">${timeAgo(n.created_at, props.lang)}</span>
                  </div>
                  ${n.is_read
                    ? null
                    : html`<button type="button" className="link-btn"
                        onClick=${function () { markOne(n.id); }}>${t("notif.markRead")}</button>`}
                </li>`;
              })}
            </ul>`}
    </div>`;
  }

  /* ------------------------------------------------------ My comments */
  /** The user's own comment history across every recipe. */
  function MyCommentsPanel(props) {
    var t = props.t;
    var [items, setItems] = useState([]);
    var [loading, setLoading] = useState(true);

    React.useEffect(function () {
      var cancelled = false;
      window.LMC.api.comments.myComments(props.user.id).then(function (res) {
        if (cancelled) return;
        setItems(res.data || []);
        setLoading(false);
      });
      return function () { cancelled = true; };
    }, [props.user.id, props.reloadKey]);

    return html`<div>
      <h1 className="page__title">${t("myComments.title")}</h1>
      <p className="page__subtitle">${t("myComments.subtitle", { n: items.length })}</p>

      ${loading
        ? html`<div className="empty-state"><span className="spinner"></span></div>`
        : items.length === 0
          ? html`<div className="empty-state"><p>${t("myComments.empty")}</p></div>`
          : html`<ul className="my-comment-list">
              ${items.map(function (c) {
                return html`<li key=${c.id} className="my-comment">
                  <div className="my-comment__head">
                    <button type="button" className="my-comment__recipe"
                        onClick=${function () { props.onOpenRecipe(c.recipe_id); }}>
                      ${c.recipe_title || t("myComments.unknownRecipe")}
                    </button>
                    <span className="my-comment__time">${timeAgo(c.created_at, props.lang)}</span>
                  </div>
                  <p className="my-comment__content">${c.content}</p>
                  ${c.cooksnap_image_url
                    ? html`<div className="my-comment__media">
                        <img src=${c.cooksnap_image_url} alt="cooksnap" loading="lazy" />
                      </div>`
                    : null}
                  ${c.cooksnap_video_url
                    ? html`<div className="my-comment__media">
                        <video src=${c.cooksnap_video_url} controls preload="metadata"></video>
                      </div>`
                    : null}
                </li>`;
              })}
            </ul>`}
    </div>`;
  }

  /* -------------------------------------------------------------- Toast */
  function Toast(props) {
    if (!props.message) return null;
    return html`<div role="status" style=${{
      position: "fixed", bottom: "1.4rem", left: "50%", transform: "translateX(-50%)",
      background: "var(--text-primary)", color: "var(--bg-app)",
      padding: "0.7rem 1.1rem", borderRadius: "999px",
      fontFamily: "var(--font-heading)", fontSize: "0.85rem", fontWeight: 600,
      boxShadow: "var(--shadow-lg)", zIndex: 200,
    }}>${props.message}</div>`;
  }

  /* ------------------------------------------------------- PasswordField */
  /**
   * A password box with a button that reveals what has been typed.
   *
   * The text starts hidden and only the user can decide to look at it,
   * so a typo can be spotted without leaving the password exposed on
   * screen. The button is a toggle: press it again to hide the text.
   *
   * props:
   *   t           the translate function
   *   id          the id of the input, for its label
   *   value       what has been typed
   *   onInput     called with the new text
   *   placeholder optional
   *   required    optional, default true
   *   minlength   optional
   *   autocomplete optional
   */
  function PasswordField(props) {
    var [shown, setShown] = useState(false);
    var label = shown ? props.t("password.hide") : props.t("password.show");

    return html`<div className="field__with-action">
      <input
        id=${props.id}
        className="field__input field__input--revealable"
        type=${shown ? "text" : "password"}
        required=${props.required !== false}
        minlength=${props.minlength}
        autocomplete=${props.autocomplete}
        value=${props.value}
        placeholder=${props.placeholder}
        onInput=${function (e) { props.onInput(e.target.value); }}
      />
      <button
        type="button"
        className="field__action"
        aria-pressed=${shown ? "true" : "false"}
        aria-label=${label}
        title=${label}
        onClick=${function () { setShown(!shown); }}
      >
        <${Icon} name=${shown ? "eyeOff" : "eye"} size=${16} />
      </button>
    </div>`;
  }

  /* ------------------------------------------------------------ Auth modal */
  /* ============================================================
     AuthModal — the full sign-in / sign-up / recovery flow.

     Screens (props.t drives every string):
       in      email + password + picture -> session
       up      username + email + pw + picture -> session
       google  first time: no password   -> picture -> set password
               returning: signed in already -> session
       forgot  email + picture            -> ticket
       reset   new password (after picture) -> session
       set     new password (Google-first) -> session
       newpass new password (recovery link) -> session
     ============================================================ */
  function AuthModal(props) {
    var t = props.t;
    var seed = props.seed || null;
    var [screen, setScreen] = useState(seed && seed.screen ? seed.screen : "in");
    var [email, setEmail] = useState(seed && seed.email ? seed.email : "");
    var [password, setPassword] = useState("");
    var [passwordRepeat, setPasswordRepeat] = useState("");
    var [username, setUsername] = useState("");
    /* The ticket is the receipt of a solved picture: it buys a new
       password once. Nothing is shown on screen. */
    var [ticket, setTicket] = useState("");
    var [busy, setBusy] = useState(false);
    var [error, setError] = useState("");
    var [notice, setNotice] = useState("");
    var isSignup = screen === "up";
    /* Which providers the project has enabled. Google is hidden until it is
       actually on, so nobody meets "Unsupported provider". Re-checked every
       time the modal opens, because the owner may flip it on in the
       dashboard while the tab is still open. */
    var [providers, setProviders] = useState(null);
    var providerKey = props.providerKey;
    /* The drawn picture. `challenge` is { id, svg }, `capAnswer` is what
       the user typed. The picture is the proof that replaces the e-mail
       code, so it has to be solved before anything else happens. */
    var [challenge, setChallenge] = useState(null);
    var [capAnswer, setCapAnswer] = useState("");
    var [capError, setCapError] = useState("");
    var [capBusy, setCapBusy] = useState(false);

    useEffect(function () {
      LMC.api.auth.providers(true).then(function (res) {
        setProviders(res.data || { google: false, email: true });
      });
    }, [providerKey]);

    /* Draw a fresh picture for every screen that asks for one. */
    useEffect(function () {
      if (screen !== "in" && screen !== "up" && screen !== "forgot" && screen !== "set") return;
      var alive = true;
      setCapBusy(true);
      setCapError("");
      setCapAnswer("");
      window.LMC.captchaImage.load().then(
        function (ch) {
          if (!alive) return;
          setChallenge(ch);
          setCapBusy(false);
        },
        function (err) {
          if (!alive) return;
          setCapBusy(false);
          setCapError(captchaError(err));
        }
      );
      return function () {
        alive = false;
      };
    }, [screen]);

    function captchaError(err) {
      var m = (err && err.message) || "";
      if (m === "captcha_missing") return t("auth.captcha.missing");
      return m || t("auth.captcha.failed");
    }

    /* Another picture, on request. */
    function refreshCaptcha() {
      setCapBusy(true);
      setCapError("");
      setCapAnswer("");
      window.LMC.captchaImage.load().then(
        function (ch) {
          setChallenge(ch);
          setCapBusy(false);
        },
        function (err) {
          setCapBusy(false);
          setCapError(captchaError(err));
        }
      );
    }

    useEffect(function () {
      function onKey(e) { if (e.key === "Escape") props.onClose(); }
      document.addEventListener("keydown", onKey);
      return function () { document.removeEventListener("keydown", onKey); };
    }, [props.onClose]);

    function clearMsg() { setError(""); setNotice(""); }

    /* The API hands back a code for the captcha errors; the wording lives
       in the translation file so it follows the language of the page. */
    function authError(res) {
      var code = res && res.error && res.error.code;
      if (code === "captcha_wrong") return t("auth.captcha.wrong");
      if (code === "captcha_required") return t("auth.captcha.required");
      if (code === "captcha_failed") return t("auth.captcha.failed");
      if (code === "captcha_expired") return t("auth.captcha.expired");
      if (code === "no_account") return t("auth.error.no_account");
      if (code === "account_deleted") return t("auth.error.account_deleted");
      if (code === "too_many") return t("auth.error.too_many");
      if (code === "ticket_invalid") return t("auth.error.ticket_invalid");
      if (code === "wrong_password") return t("auth.error.wrong_password");
      if (code === "weak_password") return t("auth.error.weak_password");
      return (res && res.error && res.error.message) || t("toast.error");
    }

    /* A picture is good for one try only, so it is thrown away after
       every submit. */
    function spendCaptcha() {
      setCapAnswer("");
      setChallenge(null);
    }

    function go(next) {
      clearMsg();
      setPassword("");
      setPasswordRepeat("");
      if (next !== "reset") setTicket("");
      spendCaptcha();
      setScreen(next);
    }

    /* Every successful path ends here. */
    function finish() { props.onSuccess(); }

    async function submit(e) {
      if (e) e.preventDefault();
      clearMsg();
      setBusy(true);
      try {
        /* ---- email + password (sign in) ---- */
        if (screen === "in") {
          if (!capAnswer.trim()) { setError(t("auth.captcha.required")); return; }
          var res = await LMC.api.auth.signIn(email, password, {
            challenge: challenge,
            answer: capAnswer,
          });
          if (res.error) {
            setError(authError(res));
            refreshCaptcha();
            return;
          }
          spendCaptcha();
          finish();
          return;
        }

        /* ---- register ---- */
        if (screen === "up") {
          if (!capAnswer.trim()) { setError(t("auth.captcha.required")); return; }
          var up = await LMC.api.auth.signUp(email, password, username, {
            challenge: challenge,
            answer: capAnswer,
          });
          if (up.error) {
            setError(authError(up));
            refreshCaptcha();
            return;
          }
          spendCaptcha();
          finish();
          return;
        }

        /* ---- from a reset link: set a new password ---- */
        if (screen === "newpass") {
          var np = await LMC.api.auth.setPassword(password);
          if (np.error) { setError(np.error.message || t("toast.error")); return; }
          finish();
          return;
        }

        /* ---- Google, first time: set the initial password ---- */
        if (screen === "set") {
          if (!capAnswer.trim()) { setError(t("auth.captcha.required")); return; }
          var sp = await LMC.api.auth.setInitialPassword(email, password, {
            challenge: challenge,
            answer: capAnswer,
          });
          if (sp.error) {
            setError(authError(sp));
            refreshCaptcha();
            return;
          }
          spendCaptcha();
          finish();
          return;
        }

        /* ---- forgot: e-mail + picture -> ticket ---- */
        if (screen === "forgot") {
          if (!capAnswer.trim()) { setError(t("auth.captcha.required")); return; }
          var rp = await LMC.api.auth.beginPasswordReset(email, {
            challenge: challenge,
            answer: capAnswer,
          });
          if (rp.error) {
            setError(authError(rp));
            refreshCaptcha();
            return;
          }
          spendCaptcha();
          setTicket(rp.data && rp.data.ticket ? rp.data.ticket : "");
          setNotice(t("auth.reset.verified"));
          setScreen("reset");
          return;
        }

        /* ---- reset: ticket + new password ---- */
        if (screen === "reset") {
          if (!password || password.length < 6) {
            setError(t("auth.error.weak_password"));
            return;
          }
          if (password !== passwordRepeat) {
            setError(t("auth.reset.match"));
            return;
          }
          var cp = await LMC.api.auth.finishPasswordReset(ticket, password);
          if (cp.error) { setError(authError(cp)); return; }
          setNotice(t("auth.reset.done"));
          go("in");
          return;
        }
      } finally {
        setBusy(false);
      }
    }

    /* Google: demo has no OAuth, so ask for the email it would return. */
    async function doGoogle() {
      clearMsg();
      setBusy(true);
      try {
        var g = await LMC.api.auth.signInWithGoogle();
        if (g.error) { setError(g.error.message || t("toast.error")); return; }
        if (g.data && g.data.redirected) return; /* real OAuth is navigating */
        var mail = g.data && g.data.email ? g.data.email : "";
        var needs = g.data && g.data.needsPassword;
        setEmail(mail);
        if (needs) {
          setNotice(t("auth.set.sub"));
          setScreen("set");
        } else {
          /* Signed in already: there is nothing left to confirm. */
          finish();
        }
      } finally {
        setBusy(false);
      }
    }

    var title = {
      in: t("auth.title.in"), up: t("auth.title.up"),
      set: t("auth.set.title"), forgot: t("auth.forgot.title"),
      reset: t("auth.reset.title"), newpass: t("auth.newpass.title"),
    }[screen] || t("auth.title.in");

    var sub = {
      in: t("auth.sub.in"), up: t("auth.sub.up"),
      set: t("auth.set.sub"), forgot: t("auth.forgot.sub"),
      reset: t("auth.reset.sub"), newpass: t("auth.newpass.sub"),
    }[screen] || "";

    return html`<div className="modal-backdrop" onMouseDown=${function (e) {
        if (e.target === e.currentTarget) props.onClose();
      }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label=${title}>
        <div className="modal__head">
          <div>
            <h2 className="modal__title">${title}</h2>
            ${sub ? html`<p className="modal__sub">${sub}</p>` : null}
          </div>
          <button type="button" className="modal__close" aria-label=${t("settings.title")}
              onClick=${props.onClose}><${Icon} name="close" size=${16} /></button>
        </div>

        ${screen === "in" || screen === "up"
          ? html`<div className="tabs-switch" role="group">
              <button type="button" className="tabs-switch__btn"
                  aria-pressed=${screen === "in" ? "true" : "false"}
                  onClick=${function () { go("in"); }}>${t("auth.signin")}</button>
              <button type="button" className="tabs-switch__btn"
                  aria-pressed=${screen === "up" ? "true" : "false"}
                  onClick=${function () { go("up"); }}>${t("auth.signup")}</button>
            </div>`
          : null}

        ${error ? html`<div className="form-error" role="alert">${error}</div>` : null}
        ${notice ? html`<div className="form-note">${notice}</div>` : null}

        <form onSubmit=${submit}>
          ${screen === "up" ? html`<div className="field">
            <label className="field__label" htmlFor="auth-username">${t("auth.username")}</label>
            <input id="auth-username" className="field__input" type="text" required
                value=${username} placeholder=${t("auth.username.ph")} autocomplete="nickname"
                onInput=${function (e) { setUsername(e.target.value); }} />
          </div>` : null}

          ${screen !== "reset" && screen !== "set" && screen !== "newpass"
            ? html`<div className="field">
                <label className="field__label" htmlFor="auth-email">${t("auth.email")}</label>
                <input id="auth-email" className="field__input" type="email" required
                    value=${email} placeholder=${t("auth.email.ph")} autocomplete="email"
                    onInput=${function (e) { setEmail(e.target.value); }} />
              </div>`
            : null}

          ${screen === "in" || screen === "up" || screen === "set" || screen === "reset"
            || screen === "newpass"
            ? html`<div className="field">
                <label className="field__label" htmlFor="auth-password">
                  ${screen === "set" ? t("auth.set.submit")
                    : screen === "reset" ? t("auth.reset.title")
                    : screen === "newpass" ? t("auth.newpass.title")
                    : t("auth.password")}
                </label>
                <${LMC.ui.PasswordField}
                    t=${t}
                    id="auth-password"
                    value=${password}
                    placeholder=${t("auth.password.ph")}
                    minlength="6"
                    autocomplete=${screen === "in" ? "current-password" : "new-password"}
                    onInput=${function (v) { setPassword(v); }} />
                ${screen === "in"
                  ? html`<button type="button" className="link-btn"
                        onClick=${function () { go("forgot"); }}>${t("auth.forgot")}</button>`
                  : null}
              </div>`
            : null}

          ${screen === "reset"
            ? html`<div className="field">
                <label className="field__label" htmlFor="auth-password-repeat">
                  ${t("auth.reset.repeat")}</label>
                <${LMC.ui.PasswordField}
                  t=${t}
                  id="auth-password-repeat"
                  value=${passwordRepeat}
                  placeholder=${t("auth.password.ph")}
                  minlength="6"
                  autocomplete="new-password"
                  onInput=${function (v) { setPasswordRepeat(v); }} />
              </div>`
            : null}

          ${screen === "in" || screen === "up" || screen === "forgot" || screen === "set"
            ? html`<${LMC.ui.CaptchaField}
                t=${t}
                challenge=${challenge}
                value=${capAnswer}
                onChange=${function (v) { setCapAnswer(v); }}
                onRefresh=${refreshCaptcha}
                error=${capError}
                busy=${capBusy} />`
            : null}

            <button type="submit" className="btn btn--primary btn--block" disabled=${busy}
              style=${{ opacity: busy ? 0.7 : 1 }}>
            ${busy ? html`<span className="spinner"></span>` : null}
            ${busy ? t("auth.busy")
              : screen === "in" ? t("auth.submit.in")
              : screen === "up" ? t("auth.submit.up")
              : screen === "set" ? t("auth.set.submit")
              : screen === "forgot" ? t("auth.forgot.submit")
              : screen === "reset" ? t("auth.reset.submit")
              : screen === "newpass" ? t("auth.newpass.submit")
              : t("auth.submit.in")}
          </button>
        </form>

        ${screen === "in" || screen === "up"
          ? html`<div className="auth-or"><span>${t("auth.or")}</span></div>
              ${providers && providers.google
                ? html`<button type="button" className="btn btn--ghost btn--block"
                    disabled=${busy} onClick=${doGoogle}>
                    <${Icon} name="google" size=${16} /> ${t("auth.google")}
                  </button>`
                : null}
              ${providers && !providers.google
                ? html`<p className="form-note">${t("auth.google.disabled")}</p>`
                : null}`
          : null}

          ${screen === "set"
            ? html`<div className="auth-foot">
                <button type="button" className="link-btn"
                    onClick=${function () { go("in"); }}>${t("auth.back")}</button>
              </div>`
            : null}

        ${screen === "reset"
          ? html`<div className="auth-foot">
              <button type="button" className="link-btn"
                  onClick=${function () { go("forgot"); }}>${t("auth.back")}</button>
            </div>`
          : null}

        ${screen === "forgot"
          ? html`<div className="auth-foot">
              <button type="button" className="link-btn"
                  onClick=${function () { go("in"); }}>${t("auth.back")}</button>
            </div>`
          : null}

        ${LMC.db.isDemo && (screen === "in" || screen === "up")
          ? html`<p className="form-note">${t("auth.demo.note")}</p>` : null}
      </div>
    </div>`;
  }

  window.LMC = window.LMC || {};
  /* Merge, do not replace: other files add their components to the same
     object, and a plain assignment would drop them. */
  window.LMC.ui = Object.assign(window.LMC.ui || {}, {
    html: html,
    Icon: Icon,
    Avatar: Avatar,
    Sidebar: Sidebar,
    Topbar: Topbar,
    AccountMenu: AccountMenu,
    RecipeCard: RecipeCard,
    WriteRecipeForm: WriteRecipeForm,
        VideoRecorder: VideoRecorder,
        PhotoCapture: PhotoCapture,
        ProfilePanel: ProfilePanel,
    NotificationsPanel: NotificationsPanel,
    MyCommentsPanel: MyCommentsPanel,
    PasswordField: PasswordField,
    AuthModal: AuthModal,
    Footer: Footer,
    Toast: Toast,
  });
})();
