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

  var useState = React.useState;
  var useMemo = React.useMemo;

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

  window.LMC = window.LMC || {};
  window.LMC.ui.ProfileEditForm = ProfileEditForm;
})();