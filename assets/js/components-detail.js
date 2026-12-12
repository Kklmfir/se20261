/* ============================================================
   Let Me Cook — recipe detail view (comments + cooksnap)
   ============================================================ */
(function () {
  "use strict";

  var React = window.React;
  var html = window.LMC.ui.html;
  var Avatar = window.LMC.ui.Avatar;
  var Icon = window.LMC.ui.Icon;
  var VideoRecorder = window.LMC.ui.VideoRecorder;
  var PhotoCapture = window.LMC.ui.PhotoCapture;
  var useState = React.useState;
  var useEffect = React.useEffect;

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
    return new Date(iso).toLocaleDateString(lang === "id" ? "id-ID" : "en-US", {
      day: "numeric", month: "short", year: "numeric",
    });
  }

  /* ------------------------------------------------ comment composer */
  function Composer(props) {
    var t = props.t;
    var [text, setText] = useState("");
    var [preview, setPreview] = useState(null);   // data URL preview
    var [file, setFile] = useState(null);
    var [busy, setBusy] = useState(false);
    var [err, setErr] = useState("");
        var inputRef = React.useRef(null);
        var videoInputRef = React.useRef(null);
        var [videoFile, setVideoFile] = useState(null);
        var [videoPreview, setVideoPreview] = useState(null);
        var [videoKey, setVideoKey] = useState(0);

        function pickVideo(e) {
          var f = e.target.files && e.target.files[0];
          if (videoInputRef.current) videoInputRef.current.value = "";
          if (!f) return;
          setErr("");
          if (!window.LMC.api.storage.isVideo(f)) {
            setErr(t("comments.video.invalid"));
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
        setErr(ex.message || t("comments.upload.failed"));
      }
    }

    async function submit(e) {
      if (e) e.preventDefault();
      if (!text.trim() || busy) return;
      setBusy(true);
      setErr("");
      try {
        var cooksnapUrl = null;
                var cooksnapVideoUrl = null;
                if (file) {
                  var up = await window.LMC.api.storage.upload(file, props.user.id);
                  if (up.error) {
                    setErr(up.error.message || t("comments.upload.failed"));
                    return;
                  }
                  cooksnapUrl = up.url;
                }
                if (videoFile) {
                  var vu = await window.LMC.api.storage.upload(videoFile, props.user.id);
                  if (vu.error) {
                    setErr(vu.error.message || t("comments.upload.failed"));
                    return;
                  }
                  cooksnapVideoUrl = vu.url;
                }
                var res = await window.LMC.api.comments.create(
                  props.recipeId, props.user.id, props.user.username, text,
                  cooksnapUrl, cooksnapVideoUrl
                );
                if (res.error) {
                  setErr(res.error.message || t("toast.error"));
                  return;
                }
                setText(""); setPreview(null); setFile(null);
                clearVideo();
                if (inputRef.current) inputRef.current.value = "";
                if (videoInputRef.current) videoInputRef.current.value = "";
                props.onPosted(res.data);
      } finally {
        setBusy(false);
      }
    }

    return html`<form className="composer" onSubmit=${submit}>
      ${err ? html`<div className="form-error" role="alert">${err}</div>` : null}
      <textarea className="field__textarea" value=${text}
          placeholder=${t("comments.placeholder")}
          aria-label=${t("comments.placeholder")}
          onInput=${function (e) { setText(e.target.value); }}></textarea>

      ${preview ? html`<div className="composer__preview">
        <img src=${preview} alt="cooksnap preview" />
        <button type="button" className="composer__preview-remove" aria-label=${t("comments.remove")}
            onClick=${function () {
              setPreview(null); setFile(null);
              if (inputRef.current) inputRef.current.value = "";
            }}><${Icon} name="close" size=${12} /></button>
      </div>` : null}

      <div className="composer__bar">
        <div style=${{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
          <label className="upload-btn">
                      <${Icon} name="camera" size=${14} />
                      ${t("comments.attach")}
                      <input ref=${inputRef} type="file" accept="image/*" hidden
                          onChange=${pickFile} />
                    </label>
                    <${PhotoCapture}
                      t=${t}
                      onDone=${function (f) { usePhotoFile(f); }} />
                    <label className="upload-btn">
                      <${Icon} name="play" size=${14} />
                      ${t("comments.video.upload")}
                      <input ref=${videoInputRef} type="file" accept="video/*" hidden
                          onChange=${pickVideo} />
                    </label>
                    <span className="composer__hint">${t("comments.attach.hint")}</span>
                  </div>

                  ${videoFile ? html`<div className="composer__preview composer__preview--video">
                      <video src=${videoPreview} controls preload="metadata"></video>
                      <button type="button" className="composer__preview-remove" aria-label=${t("comments.remove")}
                          onClick=${clearVideo}><${Icon} name="close" size=${12} /></button>
                    </div>` : null}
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

        <button type="submit" className="btn btn--primary btn--sm"
            disabled=${busy || !text.trim()}
            style=${{ opacity: busy || !text.trim() ? 0.6 : 1 }}>
          ${busy ? html`<span className="spinner"></span>` : html`<${Icon} name="send" size=${14} />`}
          ${busy ? t("comments.sending") : t("comments.send")}
        </button>
      </div>
    </form>`;
  }

  /* -------------------------------------------------- comment item */
  function CommentItem(props) {
    var c = props.comment;
    var t = props.t;
    var canDelete = props.user && (props.user.id === c.user_id || props.user.role === "admin");

    return html`<article className="comment">
      <${Avatar} name=${c.author} url=${c.avatar_url} />
      <div className="comment__body">
        <div className="comment__head">
          <span className="comment__author">${c.author}</span>
          <span className="comment__time">${timeAgo(c.created_at, props.lang)}</span>
          ${c.cooksnap_image_url || c.cooksnap_video_url
                      ? html`<span className="comment__tag">
                          <${Icon} name=${c.cooksnap_video_url ? "play" : "camera"} size=${10} />
                          ${c.cooksnap_video_url ? t("comments.videoTag") : t("comments.cooksnapTag")}
                        </span>`
                      : null}
                    ${canDelete ? html`<button type="button" className="comment__delete"
                        onClick=${function () { props.onDelete(c.id); }}>${t("comments.remove")}</button>` : null}
                  </div>
                  <p className="comment__content">${c.content}</p>
                  ${c.cooksnap_video_url ? html`<div className="comment__cooksnap comment__cooksnap--video">
                      <video src=${c.cooksnap_video_url} controls preload="metadata"
                          onClick=${function () { props.onZoom(c.cooksnap_video_url); }}></video>
                    </div>` : null}
                  ${c.cooksnap_image_url ? html`<div className="comment__cooksnap">
                    <img src=${c.cooksnap_image_url} alt=${"cooksnap by " + c.author} loading="lazy"
                        onClick=${function () { props.onZoom(c.cooksnap_image_url); }} />
                  </div>` : null}
      </div>
    </article>`;
  }

  /* ------------------------------------------------------ detail view */
  function DetailView(props) {
    var t = props.t;
    var recipe = props.recipe;
    var user = props.user;
    var [comments, setComments] = useState([]);
    var [loading, setLoading] = useState(true);
    var [lightbox, setLightbox] = useState(null);

    useEffect(function () {
      setLoading(true);
      window.LMC.api.comments.list(recipe.id).then(function (res) {
        setComments(res.data || []);
        setLoading(false);
      });
    }, [recipe.id]);

    function onPosted(row) {
      setComments(function (prev) { return [row].concat(prev); });
      props.onCommentAdded();
      props.toast(t("comments.toast.posted"));
    }

    async function onDelete(id) {
      var res = await window.LMC.api.comments.remove(id);
      if (res.error) { props.toast(t("toast.error")); return; }
      setComments(function (prev) { return prev.filter(function (c) { return c.id !== id; }); });
    }

    var liked = props.liked;
    var saved = props.saved;
    var isOwner = user && recipe.user_id && user.id === recipe.user_id;

    return html`<div className="detail">
      <button type="button" className="back-btn" onClick=${props.onBack}>
        <${Icon} name="back" size=${16} /> ${t("detail.back")}
      </button>

      ${recipe.status === "draft" ? html`<div className="detail__draft-notice">
        <${Icon} name="edit" size=${15} /> ${t("detail.draftNotice")}
      </div>` : null}

      <div className="detail__hero">
              ${recipe.video_url && !recipe.image_url
                ? html`<video src=${recipe.video_url} controls preload="metadata"></video>`
                : recipe.image_url
                  ? html`<img src=${recipe.image_url} alt=${recipe.title} />`
                  : html`<div className="detail__hero-empty">
                      <${Icon} name="chef" size=${40} />
                    </div>`}
            </div>
            ${recipe.video_url && recipe.image_url
              ? html`<div className="detail__video">
                  <video src=${recipe.video_url} controls preload="metadata"></video>
                </div>`
              : null}

      <h1 className="detail__title">${recipe.title}</h1>

      <div className="detail__meta">
        <span className="detail__meta-item">
          <${Avatar} name=${recipe.author} url=${recipe.avatar_url} />
          ${t("detail.by", { name: recipe.author })}
        </span>
        ${recipe.cook_minutes ? html`<span className="detail__meta-item">
          <${Icon} name="clock" size=${13} /> ${t("detail.minutes", { n: recipe.cook_minutes })}
        </span>` : null}
        ${recipe.servings ? html`<span className="detail__meta-item">
          <${Icon} name="chef" size=${13} /> ${t("detail.servings", { n: recipe.servings })}
        </span>` : null}
        <span className="detail__meta-item">
          <${Icon} name="heart" size=${13} /> ${recipe.likes || 0}
        </span>
        <span className="detail__meta-item">
          <${Icon} name="comment" size=${13} /> ${comments.length}
        </span>
      </div>

      <p className="detail__desc">${recipe.description}</p>

      ${recipe.ingredients && recipe.ingredients.length
        ? html`<section>
            <h2 className="detail__section-title">${t("detail.ingredients")}</h2>
            <ul className="ingredient-list">
              ${recipe.ingredients.map(function (item, i) {
                return html`<li key=${i}>
                  <span>${item.name}</span>
                  <span className="ingredient-list__qty">${item.quantity}</span>
                </li>`;
              })}
            </ul>
          </section>`
        : null}

      ${recipe.steps && recipe.steps.length
        ? html`<section>
            <h2 className="detail__section-title">${t("detail.steps")}</h2>
            <ol className="step-list">
              ${recipe.steps.map(function (step, i) {
                return html`<li key=${i}>${step}</li>`;
              })}
            </ol>
          </section>`
        : null}

      <div className="detail__actions">
        <button type="button"
            className=${"btn " + (liked ? "btn--liked" : "btn--outline")}
            aria-pressed=${liked ? "true" : "false"}
            onClick=${function () { props.onToggleLike(); }}>
          <${Icon} name="heart" size=${15} filled=${liked} />
          ${liked ? t("detail.liked") : t("detail.like")}
        </button>

        <button type="button"
            className=${"btn " + (saved ? "btn--liked" : "btn--outline")}
            aria-pressed=${saved ? "true" : "false"}
            onClick=${function () { props.onToggleSave(); }}>
          <${Icon} name="bookmark" size=${15} filled=${saved} />
          ${saved ? t("detail.saved") : t("detail.save")}
        </button>

        ${isOwner ? html`${[
          recipe.status === "draft"
            ? html`<button key="publish" type="button" className="btn btn--primary"
                style=${{ marginLeft: "auto" }}
                onClick=${function () { if (props.onPublish) props.onPublish(); }}>
              <${Icon} name="plus" size=${15} /> ${t("write.action.publish")}
            </button>`
            : null,
          html`<button key="edit" type="button" className="btn btn--outline"
              style=${{ marginLeft: recipe.status === "draft" ? "0" : "auto" }}
              onClick=${function () { props.onEdit(); }}>
            <${Icon} name="edit" size=${15} /> ${t("detail.edit")}
          </button>`,
          html`<button key="delete" type="button" className="btn btn--ghost"
              style=${{ color: "var(--text-muted)" }}
              onClick=${function () { props.onDelete(); }}>
            <${Icon} name="trash" size=${15} /> ${t("detail.delete")}
          </button>`,
        ]}` : null}
      </div>

      <div className="comments-head">
        <h2 className="comments-head__title">${t("comments.title")}</h2>
        <span className="comments-head__count">${t("comments.count", { n: comments.length })}</span>
      </div>

      ${user
        ? html`<${Composer} t=${t} user=${user} recipeId=${recipe.id}
            onPosted=${onPosted} />`
        : html`<div className="signin-prompt">
            <p>${t("comments.signinPrompt")}</p>
            <button type="button" className="btn btn--primary btn--sm" onClick=${props.onRequestAuth}>
              ${t("auth.signin")}
            </button>
          </div>`}

      ${loading
        ? html`<div className="empty-state"><span className="spinner"></span></div>`
        : comments.length === 0
          ? html`<div className="empty-state">
              <p>${t("comments.empty")}</p>
            </div>`
          : html`<div className="comment-list">
              ${comments.map(function (c) {
                return html`<${CommentItem} key=${c.id} comment=${c} t=${t} lang=${props.lang}
                    user=${user} onDelete=${onDelete}
                    onZoom=${function (url) { setLightbox(url); }} />`;
              })}
            </div>`}

      ${lightbox ? html`<div className="lightbox" onClick=${function () { setLightbox(null); }}>
        <img src=${lightbox} alt="cooksnap" />
      </div>` : null}
    </div>`;
  }

  window.LMC.ui.DetailView = DetailView;
})();
