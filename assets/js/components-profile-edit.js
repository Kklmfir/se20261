/* ============================================================
   Let Me Cook — profile editor
   Every location level is a combobox: the user types to narrow
   the list, then clicks (or arrows + Enter) to pick a canonical
   value. This keeps the database free of spelling variants such
   as "Bekasi" vs "Kab. Bekasi" and makes sorting reliable.

   Required: username, email.
   Location: optional as a whole; when any part is given, country,
   province and city become required. District and postal code are
   always optional but use the same picker.
   ============================================================ */
(function () {
  "use strict";

  var React = window.React;
  var html = window.LMC.ui.html;
  var Combobox = window.LMC.ui.Combobox;
  var Icon = window.LMC.ui.Icon;
  var Avatar = window.LMC.ui.Avatar;

  var useState = React.useState;
  var useMemo = React.useMemo;
  var useEffect = React.useEffect;
  var useRef = React.useRef;

  var DEFAULT_COUNTRY = "Indonesia";

  /* ------------------------------------------------ region access */
  function regions() {
    return window.LMC_REGIONS || { provinces: [], regencies: [], postal: {} };
  }

  /* ------------------------------------------------ country list */
  var COUNTRIES = [
    "Indonesia", "Malaysia", "Singapore", "Brunei", "Thailand",
    "Vietnam", "Philippines", "Myanmar", "Cambodia", "Laos",
    "Timor Leste", "Papua New Guinea", "Australia", "New Zealand",
    "India", "China", "Japan", "South Korea", "Taiwan",
    "Saudi Arabia", "United Arab Emirates", "Qatar", "Turkey",
    "Egypt", "Morocco", "Nigeria", "Kenya", "South Africa",
    "United Kingdom", "France", "Germany", "Netherlands", "Belgium",
    "Switzerland", "Austria", "Italy", "Spain", "Portugal",
    "Greece", "Sweden", "Norway", "Denmark", "Finland",
    "Poland", "Czechia", "Hungary", "Romania", "Russia",
    "Ukraine", "United States", "Canada", "Mexico", "Brazil",
    "Argentina", "Chile", "Colombia", "Peru", "Cuba",
  ];

  /* ------------------------------------------------- profile form */
  function ProfileEditForm(props) {
    var t = props.t;
    var initial = props.profile || {};

    var [username, setUsername] = useState(initial.username || "");
    var [email, setEmail] = useState(initial.email || "");
    var [bio, setBio] = useState(initial.bio || "");

    /* Avatar: the live URL plus a busy flag while the photo is processed. */
    var [avatarUrl, setAvatarUrl] = useState(initial.avatar_url || "");
    var [avatarBusy, setAvatarBusy] = useState(false);
    var cameraRef = useRef(null);
    var uploadRef = useRef(null);

    /* Links: always edit exactly 3 rows so the cap is visible, not implied.
       A row with both fields empty is dropped on save. */
    var [links, setLinks] = useState(function () {
      var src = Array.isArray(initial.links) ? initial.links : [];
      var out = src.slice(0, 3).map(function (l) {
        return { name: l.name || "", url: l.url || "" };
      });
      while (out.length < 3) out.push({ name: "", url: "" });
      return out;
    });

    var [country, setCountry] = useState(initial.country || DEFAULT_COUNTRY);
    var [province, setProvince] = useState(initial.province || "");
    var [city, setCity] = useState(initial.city || "");
    var [district, setDistrict] = useState(initial.district || "");
    var [postal, setPostal] = useState(initial.postal_code || "");

    /* Raw text per level. A value only counts as canonical once it has been
       picked from the list; while the user is still typing we keep the text
       here so we can tell "empty" apart from "typed but not chosen". */
    var [raw, setRaw] = useState({
      country: initial.country || DEFAULT_COUNTRY,
      province: initial.province || "",
      city: initial.city || "",
      district: initial.district || "",
      postal: initial.postal_code || "",
    });

    var [busy, setBusy] = useState(false);
    var [error, setError] = useState("");
    var [note, setNote] = useState("");

    /* ---- option lists, narrowed by the level above ---- */
    var provinceOptions = useMemo(function () {
      return regions().provinces.map(function (p) { return { value: p.name }; });
    }, []);

    var cityOptions = useMemo(function () {
      var p = regions().provinces.find(function (x) { return x.name === province; });
      if (!p) return [];
      return regions().regencies
        .filter(function (r) { return r.p === p.id; })
        .map(function (r) { return { value: r.name, hint: province }; });
    }, [province]);

    var districtOptions = useMemo(function () {
      var reg = regions().regencies.find(function (r) { return r.name === city; });
      if (!reg) return [];
      var map = regions().postal[reg.id] || {};
      return Object.keys(map).map(function (d) { return { value: d, hint: city }; });
    }, [city]);

    var postalOptions = useMemo(function () {
      var reg = regions().regencies.find(function (r) { return r.name === city; });
      if (!reg) return [];
      var map = regions().postal[reg.id] || {};
      var districts = district ? [district] : Object.keys(map);
      var out = [];
      districts.forEach(function (d) {
        (map[d] || []).forEach(function (code) {
          out.push({ value: code, hint: district || d });
        });
      });
      return out;
    }, [city, district]);

    /* -------- changing a level clears everything below it -------- */
    /* Clearing a level clears everything below it, so a stale district can
       never survive a change of province. */
    var BELOW = {
      country: ["province", "city", "district", "postal"],
      province: ["city", "district", "postal"],
      city: ["district", "postal"],
      district: ["postal"],
      postal: [],
    };
    var SETTER = {
      province: setProvince, city: setCity,
      district: setDistrict, postal: setPostal,
    };

    function resetBelow(level) {
      (BELOW[level] || []).forEach(function (key) {
        SETTER[key]("");
        setRaw(function (prev) {
          var next = Object.assign({}, prev);
          next[key] = "";
          return next;
        });
      });
    }

    function onCountry(value) {
      if (value !== country) resetBelow("country");
      setCountry(value);
      setRaw(function (prev) {
        var next = Object.assign({}, prev);
        next["country"] = value;
        return next;
      });
    }
    function onProvince(value) {
      if (value !== province) resetBelow("province");
      setProvince(value);
      setRaw(function (prev) {
        var next = Object.assign({}, prev);
        next["province"] = value;
        return next;
      });
    }
    function onCity(value) {
      if (value !== city) resetBelow("city");
      setCity(value);
      setRaw(function (prev) {
        var next = Object.assign({}, prev);
        next["city"] = value;
        return next;
      });
    }
    function onDistrict(value) {
      if (value !== district) resetBelow("district");
      setDistrict(value);
      setRaw(function (prev) {
        var next = Object.assign({}, prev);
        next["district"] = value;
        return next;
      });
    }
    function onPostal(value) {
      setPostal(value);
      setRaw(function (prev) {
        var next = Object.assign({}, prev);
        next["postal"] = value;
        return next;
      });
    }

    /* Typing is not choosing: keep the canonical value empty but remember
       what was typed, so validation can ask for a pick instead of silently
       storing nothing. */
    function onText(level) {
      return function (text) {
        setRaw(function (prev) {
          var next = Object.assign({}, prev);
          next[level] = text;
          return next;
        });
      };
    }

    /* ------------------------- validation ------------------------ */
    async function submit(e) {
      if (e) e.preventDefault();
      setError("");
      setNote("");

      if (!username.trim()) { setError(t("profile.err.username")); return; }
      if (!email.trim()) { setError(t("profile.err.email")); return; }

      /* A row that is half filled is a mistake, not a blank. */
      var halfLink = links.some(function (l) {
        var hasName = l.name.trim() !== "";
        var hasUrl = l.url.trim() !== "";
        return hasName !== hasUrl;
      });
      if (halfLink) { setError(t("profile.err.link.pair")); return; }

      /* A typed value that was never picked from the list is not canonical.
         Refuse it rather than storing an unusable spelling — this check comes
         first so "typed but not chosen" is never reported as "empty". */
      var chosen = {
        country: country, province: province, city: city,
        district: district, postal: postal,
      };
      var pending = ["country", "province", "city", "district", "postal"]
        .filter(function (key) {
          return raw[key] && !raw[key].match(/^\s*$/) && !chosen[key];
        });

      /* Check the "typed but not chosen" case first: otherwise a partially
         filled form reports a missing field and hides the real problem. */
      if (pending.length) { setError(t("profile.err.pick")); return; }

      var hasLocation = Boolean(country || province || city || district || postal);
      if (hasLocation) {
        if (!country) { setError(t("profile.err.country")); return; }
        if (!province) { setError(t("profile.err.province")); return; }
        if (!city) { setError(t("profile.err.city")); return; }
      }

      setBusy(true);
      try {
        var res = await window.LMC.api.auth.updateProfile(props.userId, {
          username: username.trim(),
          email: email.trim(),
          bio: bio.trim() || null,
          avatar_url: avatarUrl || null,
          links: links.filter(function (l) {
            return l.name.trim() || l.url.trim();
          }),
          country: hasLocation ? country : null,
          province: hasLocation ? province : null,
          city: hasLocation ? city : null,
          district: hasLocation ? district.trim() || null : null,
          postal_code: hasLocation ? postal.trim() || null : null,
        });

        if (res.error) {
          setError(res.error.message || t("toast.error"));
          return;
        }
        setNote(t("profile.saved"));
        /* The host re-renders this form after a save, which remounts it and
           would drop the inline note. Mirror it to the app toast so the
           confirmation is always visible. */
        if (props.toast) props.toast(t("profile.saved"));
        props.onSaved(res.data);
      } finally {
        setBusy(false);
      }
    }

    var emptyText = t("profile.edit.empty");

    /* ---------------------- avatar handling ---------------------- */
    async function pickAvatar(file) {
      if (!file) return;
      setError("");
      setNote("");

      if (file.size > 5 * 1024 * 1024) {
        setError(t("profile.avatar.failed"));
        return;
      }

      setAvatarBusy(true);
      try {
        var up = await window.LMC.api.storage.uploadAvatar(file, props.userId);
        if (up.error) { setError(up.error.message || t("profile.avatar.failed")); return; }
        /* Show it immediately; the form save persists it. */
        setAvatarUrl(up.url);
        setNote(t("profile.avatar.change"));
      } finally {
        setAvatarBusy(false);
      }
    }

    function onCamera(e) {
      var f = e.target.files && e.target.files[0];
      pickAvatar(f);
      e.target.value = "";
    }
    function onUpload(e) {
      var f = e.target.files && e.target.files[0];
      pickAvatar(f);
      e.target.value = "";
    }

    function setLink(i, key, value) {
      setLinks(function (prev) {
        var next = prev.map(function (l) { return Object.assign({}, l); });
        next[i][key] = value;
        return next;
      });
    }

    return html`<section className="panel">
      <div className="panel__head">
        <div>
          <h2 className="panel__title">${t("profile.edit.title")}</h2>
          <p className="panel__hint">${t("profile.edit.hint")}</p>
        </div>
        ${props.onCancel
          ? html`<button type="button" className="btn btn--ghost btn--sm"
                onClick=${props.onCancel}>${t("profile.edit.cancel")}</button>`
          : null}
      </div>

      ${error ? html`<div className="form-error" role="alert">${error}</div>` : null}
      ${note ? html`<div className="form-note form-note--ok" role="status">${note}</div>` : null}

      <form onSubmit=${submit}>
        <div className="field">
          <label className="field__label">${t("profile.avatar.title")}</label>
          <div className="avatar-edit">
            <${Avatar} name=${username || email || "?"} url=${avatarUrl}
                className="profile-avatar avatar-edit__preview" />
            <div className="avatar-edit__actions">
              <button type="button" className="btn btn--outline btn--sm"
                  disabled=${avatarBusy}
                  onClick=${function () { if (cameraRef.current) cameraRef.current.click(); }}>
                <${Icon} name="camera" size=${14} /> ${t("profile.avatar.camera")}
              </button>
              <button type="button" className="btn btn--outline btn--sm"
                  disabled=${avatarBusy}
                  onClick=${function () { if (uploadRef.current) uploadRef.current.click(); }}>
                <${Icon} name="upload" size=${14} /> ${t("profile.avatar.upload")}
              </button>
              ${avatarUrl
                ? html`<button type="button" className="link-btn"
                    onClick=${function () { setAvatarUrl(""); }}>
                    ${t("profile.avatar.remove")}
                  </button>`
                : null}
              ${avatarBusy
                ? html`<span className="form-note">${t("profile.avatar.working")}</span>`
                : null}
              <span className="field__help">${t("profile.avatar.hint")}</span>
            </div>
          </div>
          <input ref=${cameraRef} type="file" accept="image/*" capture="user"
              className="visually-hidden" onChange=${onCamera} />
          <input ref=${uploadRef} type="file" accept="image/*"
              className="visually-hidden" onChange=${onUpload} />
        </div>

        <div className="field-row">
          <div className="field">
            <label className="field__label" htmlFor="pf-username">
              ${t("profile.edit.username")} <span className="req">*</span>
            </label>
            <input id="pf-username" className="field__input" type="text" required
                value=${username} autocomplete="nickname"
                onInput=${function (e) { setUsername(e.target.value); }} />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="pf-email">
              ${t("profile.edit.email")} <span className="req">*</span>
            </label>
            <input id="pf-email" className="field__input" type="email" required
                value=${email} autocomplete="email"
                onInput=${function (e) { setEmail(e.target.value); }} />
          </div>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="pf-bio">${t("profile.edit.bio")}</label>
          <textarea id="pf-bio" className="field__textarea" rows="4"
              placeholder=${t("profile.edit.bio.ph")}
              onInput=${function (e) { setBio(e.target.value); }}>${bio}</textarea>
          <span className="field__help">${t("profile.edit.bio.help")}</span>
        </div>

        <div className="field">
          <label className="field__label">${t("profile.links.title")}</label>
          <p className="panel__hint">${t("profile.links.hint")}</p>
          <div className="link-edit">
            ${links.map(function (link, i) {
              return html`<div className="link-edit__row" key=${i}>
                <div className="field">
                  <label className="field__label" htmlFor=${"pl-name-" + i}>
                    ${t("profile.links.name")}
                  </label>
                  <input id=${"pl-name-" + i} className="field__input" type="text"
                      value=${link.name}
                      placeholder=${t("profile.links.name.ph")}
                      onInput=${function (e) { setLink(i, "name", e.target.value); }} />
                </div>
                <div className="field">
                  <label className="field__label" htmlFor=${"pl-url-" + i}>
                    ${t("profile.links.url")}
                  </label>
                  <input id=${"pl-url-" + i} className="field__input" type="url"
                      value=${link.url}
                      placeholder=${t("profile.links.url.ph")}
                      onInput=${function (e) { setLink(i, "url", e.target.value); }} />
                </div>
              </div>`;
            })}
          </div>
        </div>

        <div className="divider"></div>

        <div className="field">
          <label className="field__label" htmlFor="pf-country">
            ${t("profile.edit.country")} <span className="req">*</span>
          </label>
          <${Combobox}
              id="pf-country"
              value=${country}
              options=${COUNTRIES.map(function (c) { return { value: c }; })}
              placeholder=${t("profile.edit.country.ph")}
              emptyText=${emptyText}
              onChange=${onCountry}
              onText=${onText("country")} />
          <span className="field__help">${t("profile.edit.location.help")}</span>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="pf-province">
            ${t("profile.edit.province")} <span className="req">*</span>
          </label>
          <${Combobox}
              id="pf-province"
              value=${province}
              options=${provinceOptions}
              placeholder=${t("profile.edit.province.ph")}
              emptyText=${emptyText}
              onChange=${onProvince}
              onText=${onText("province")} />
          <span className="field__help">${t("profile.edit.pick.help")}</span>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="pf-city">
            ${t("profile.edit.city")} <span className="req">*</span>
          </label>
          <${Combobox}
              id="pf-city"
              value=${city}
              options=${cityOptions}
              placeholder=${t("profile.edit.city.ph")}
              emptyText=${emptyText}
              onChange=${onCity}
              onText=${onText("city")} />
          <span className="field__help">${t("profile.edit.city.help")}</span>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="pf-district">
            ${t("profile.edit.district")} <span className="opt">${t("profile.edit.optional")}</span>
          </label>
          <${Combobox}
              id="pf-district"
              value=${district}
              options=${districtOptions}
              placeholder=${t("profile.edit.district.ph")}
              emptyText=${emptyText}
              onChange=${onDistrict}
              onText=${onText("district")} />
        </div>

        <div className="field">
          <label className="field__label" htmlFor="pf-postal">
            ${t("profile.edit.postal")} <span className="opt">${t("profile.edit.optional")}</span>
          </label>
          <${Combobox}
              id="pf-postal"
              value=${postal}
              options=${postalOptions}
              placeholder=${t("profile.edit.postal.ph")}
              emptyText=${emptyText}
              onChange=${onPostal}
              onText=${onText("postal")} />
        </div>

        <div style=${{ display: "flex", gap: "0.6rem", marginTop: "1.5rem", flexWrap: "wrap" }}>
          <button type="submit" className="btn btn--primary" disabled=${busy}>
            ${busy ? html`<span className="spinner"></span>` : null}
            ${t("profile.edit.save")}
          </button>
          ${props.onCancel
            ? html`<button type="button" className="btn btn--outline"
                onClick=${props.onCancel}>${t("profile.edit.cancel")}</button>`
            : null}
        </div>
      </form>
    </section>`;
  }

  /* ============================================================
     PasswordPanel — change password, or reset it by email code
     when the old one is forgotten.
     ============================================================ */
  function PasswordPanel(props) {
    var t = props.t;
    var user = props.user || {};

    var [mode, setMode] = useState("change"); /* change | forgot | reset */
    var [current, setCurrent] = useState("");
    var [next, setNext] = useState("");
    var [confirm, setConfirm] = useState("");
    /* The ticket is the receipt of a solved picture: it buys a new
       password once. Nothing is shown on screen. */
    var [ticket, setTicket] = useState("");
    var [busy, setBusy] = useState(false);
    var [error, setError] = useState("");
    var [note, setNote] = useState("");
    var [hasPw, setHasPw] = useState(true);
    /* The picture, for the "forgot" step. */
    var [challenge, setChallenge] = useState(null);
    var [capAnswer, setCapAnswer] = useState("");
    var [capError, setCapError] = useState("");
    var [capBusy, setCapBusy] = useState(false);

    useEffect(function () {
      LMC.api.auth.hasPassword(user.id).then(function (res) {
        setHasPw(!res.error && res.data === true);
      });
    }, [user.id]);

    function reset() {
      setCurrent(""); setNext(""); setConfirm("");
      setError(""); setNote("");
    }

    function go(next2) {
      reset();
      setTicket("");
      setCapAnswer("");
      setMode(next2);
    }

    /* A fresh picture for the "forgot" step. */
    function drawCaptcha() {
      setCapBusy(true);
      setCapError("");
      setCapAnswer("");
      window.LMC.captchaImage.load().then(
        function (ch) { setChallenge(ch); setCapBusy(false); },
        function (err) {
          setCapBusy(false);
          setCapError(String((err && err.message) || ""));
        }
      );
    }

    useEffect(function () {
      if (mode !== "forgot") return;
      drawCaptcha();
    }, [mode]);

    async function submit(e) {
      if (e) e.preventDefault();
      setError(""); setNote("");
      /* The password is only asked for in the two modes that set one. The
         "forgot" step asks for the picture instead, so the password is
         not checked there. */
      if (mode !== "forgot") {
        if (next !== confirm) { setError(t("profile.pw.mismatch")); return; }
        if (!next || next.length < 6) { setError(t("profile.pw.weak")); return; }
      }
      setBusy(true);
      try {
        if (mode === "change") {
          var a = await LMC.api.auth.changePassword(user.id, current, next);
          if (a.error) { setError(pwError(a)); return; }
          setNote(t("profile.pw.changed"));
          if (props.toast) props.toast(t("profile.pw.changed"));
          reset();
          return;
        }
        if (mode === "forgot") {
          /* The picture is the proof: e-mail + picture buys a ticket. */
          if (!capAnswer.trim()) { setError(t("auth.captcha.required")); return; }
          var b = await LMC.api.auth.beginPasswordReset(user.email, {
            challenge: challenge,
            answer: capAnswer,
          });
          if (b.error) {
            setError(pwError(b));
            drawCaptcha();
            return;
          }
          setTicket(b.data && b.data.ticket ? b.data.ticket : "");
          setNote(t("auth.reset.verified"));
          setMode("reset");
          return;
        }
        /* reset */
        var c = await LMC.api.auth.finishPasswordReset(ticket, next);
        if (c.error) { setError(pwError(c)); return; }
        setNote(t("profile.pw.changed"));
        if (props.toast) props.toast(t("profile.pw.changed"));
        go("change");
      } finally {
        setBusy(false);
      }
    }

    /* The API answers with a code; the panel translates it. */
    function pwError(res) {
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

    var title = mode === "forgot" ? t("profile.pw.forgot.title")
      : mode === "reset" ? t("profile.pw.reset.title")
      : t("profile.pw.title");
    var hint = mode === "forgot" ? t("profile.pw.forgot.hint")
      : mode === "reset" ? t("profile.pw.reset.hint")
      : t("profile.pw.hint");

    return html`<section className="panel">
      <div className="panel__head">
        <div>
          <h2 className="panel__title">${title}</h2>
          <p className="panel__hint">${hint}</p>
        </div>
      </div>

      ${error ? html`<div className="form-error" role="alert">${error}</div>` : null}
      ${note ? html`<div className="form-note form-note--ok" role="status">${note}</div>` : null}
      ${mode === "change" && !hasPw
        ? html`<p className="form-note">${t("profile.pw.google.only")}</p>`
        : null}

      <form onSubmit=${submit}>
        ${mode === "change"
          ? html`<div className="field">
              <label className="field__label" htmlFor="pw-current">${t("profile.pw.current")}</label>
              <${LMC.ui.PasswordField}
                  t=${t} id="pw-current" value=${current}
                  autocomplete="current-password"
                  onInput=${function (v) { setCurrent(v); }} />
              <button type="button" className="link-btn"
                  onClick=${function () { go("forgot"); }}>${t("auth.forgot")}</button>
            </div>`
          : null}

        ${mode === "forgot"
          ? html`<div className="field">
              <label className="field__label" htmlFor="pw-mail">${t("auth.email")}</label>
              <input id="pw-mail" className="field__input" type="email" required
                  value=${user.email || ""} readOnly
                  onInput=${function (e) { /* email is fixed to the signed-in account */ }} />
              <span className="field__help">${t("profile.pw.mail.help")}</span>
            </div>
            <${LMC.ui.CaptchaField}
              t=${t}
              challenge=${challenge}
              value=${capAnswer}
              onChange=${function (v) { setCapAnswer(v); }}
              onRefresh=${drawCaptcha}
              error=${capError}
              busy=${capBusy} />`
          : null}

        ${mode === "change" || mode === "reset"
          ? html`<div className="field">
              <label className="field__label" htmlFor="pw-next">${t("profile.pw.new")}</label>
              <${LMC.ui.PasswordField}
                  t=${t} id="pw-next" value=${next} minlength="6"
                  autocomplete="new-password"
                  placeholder=${t("auth.password.ph")}
                  onInput=${function (v) { setNext(v); }} />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="pw-confirm">${t("profile.pw.confirm")}</label>
              <${LMC.ui.PasswordField}
                  t=${t} id="pw-confirm" value=${confirm} minlength="6"
                  autocomplete="new-password"
                  onInput=${function (v) { setConfirm(v); }} />
            </div>`
          : null}

        <div style=${{ display: "flex", gap: "0.6rem", marginTop: "1.2rem", flexWrap: "wrap" }}>
          <button type="submit" className="btn btn--primary" disabled=${busy}>
            ${busy ? html`<span className="spinner"></span>` : null}
            ${mode === "forgot" ? t("auth.forgot.submit")
              : mode === "reset" ? t("auth.reset.submit")
              : t("profile.pw.save")}
          </button>
          ${mode !== "change"
            ? html`<button type="button" className="btn btn--outline"
                onClick=${function () { go("change"); }}>${t("auth.back")}</button>`
            : null}
        </div>
      </form>
    </section>`;
  }

  /* ============================================================
     DeleteAccountPanel — Option C.

     Deletion is immediate and irreversible. The account row goes,
     its email is tombstoned so it can never register again, local
     session state is wiped, and public content survives under
     "Akun Tidak Dikenal" (user_id set to null).
     ============================================================ */
  function DeleteAccountPanel(props) {
    var t = props.t;
    var user = props.user || {};

    var [confirming, setConfirming] = useState(false);
    var [password, setPassword] = useState("");
    var [phrase, setPhrase] = useState("");
    var [busy, setBusy] = useState(false);
    var [error, setError] = useState("");

    /* Demo accounts have no password to check; the real API still
       requires one, so the field is always shown. */
    var needPassword = props.requirePassword !== false;

    async function submit(e) {
      if (e) e.preventDefault();
      setError("");
      if (phrase.trim() !== "HAPUS") {
        setError(t("profile.del.phrase.err"));
        return;
      }
      setBusy(true);
      try {
        var res = await LMC.api.auth.deleteAccount(
          user.id,
          needPassword ? password : undefined
        );
        if (res.error) { setError(res.error.message || t("toast.error")); return; }
        if (props.onDeleted) props.onDeleted(res.data);
      } finally {
        setBusy(false);
      }
    }

    if (!confirming) {
      return html`<section className="panel panel--danger">
        <div className="panel__head">
          <div>
            <h2 className="panel__title">${t("profile.del.title")}</h2>
            <p className="panel__hint">${t("profile.del.hint")}</p>
          </div>
          <button type="button" className="btn btn--danger btn--sm"
              onClick=${function () { setConfirming(true); }}>
            <${Icon} name="trash" size=${14} /> ${t("profile.del.action")}
          </button>
        </div>
        <ul className="plain-list">
          <li>${t("profile.del.point.1")}</li>
          <li>${t("profile.del.point.2")}</li>
          <li>${t("profile.del.point.3")}</li>
        </ul>
      </section>`;
    }

    return html`<section className="panel panel--danger">
      <div className="panel__head">
        <div>
          <h2 className="panel__title">${t("profile.del.confirm.title")}</h2>
          <p className="panel__hint">${t("profile.del.confirm.hint")}</p>
        </div>
      </div>

      ${error ? html`<div className="form-error" role="alert">${error}</div>` : null}

      <form onSubmit=${submit}>
        ${needPassword
          ? html`<div className="field">
              <label className="field__label" htmlFor="del-password">${t("profile.pw.current")}</label>
              <${LMC.ui.PasswordField}
                  t=${t} id="del-password" value=${password}
                  autocomplete="current-password"
                  onInput=${function (v) { setPassword(v); }} />
            </div>`
          : null}

        <div className="field">
          <label className="field__label" htmlFor="del-phrase">
            ${t("profile.del.phrase.label")}
          </label>
          <input id="del-phrase" className="field__input" type="text" required
              value=${phrase} placeholder="HAPUS"
              onInput=${function (e) { setPhrase(e.target.value); }} />
          <span className="field__help">${t("profile.del.phrase.help")}</span>
        </div>

        <div style=${{ display: "flex", gap: "0.6rem", marginTop: "1.2rem", flexWrap: "wrap" }}>
          <button type="submit" className="btn btn--danger" disabled=${busy}>
            ${busy ? html`<span className="spinner"></span>` : null}
            ${t("profile.del.confirm.action")}
          </button>
          <button type="button" className="btn btn--outline"
              onClick=${function () { setConfirming(false); setPassword(""); setPhrase(""); setError(""); }}>
            ${t("profile.edit.cancel")}
          </button>
        </div>
      </form>
    </section>`;
  }

  window.LMC = window.LMC || {};
  window.LMC.ui.ProfileEditForm = ProfileEditForm;
  window.LMC.ui.PasswordPanel = PasswordPanel;
  window.LMC.ui.DeleteAccountPanel = DeleteAccountPanel;
})();