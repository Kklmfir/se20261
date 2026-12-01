/* ============================================================
   Let Me Cook — profile editor
   Location is typed freely and resolved against the local region
   table, so the user picks a real province and city instead of
   inventing one. Country, province and city are required whenever
   any location detail is supplied; everything else is optional.
   ============================================================ */
(function () {
  "use strict";

  var React = window.React;
  var html = window.LMC.ui.html;
  var Icon = window.LMC.ui.Icon;
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useMemo = React.useMemo;
  var useRef = React.useRef;

  var DEFAULT_COUNTRY = "Indonesia";

  /* ------------------------------------------------ region helpers */
  function regions() {
    return window.LMC_REGIONS || { provinces: [], regencies: [] };
  }

  function provinceName(id) {
    var p = regions().provinces.find(function (x) { return x.id === String(id); });
    return p ? p.name : "";
  }

  /**
   * Match typed text against regency names, tolerating the common
   * abbreviations: "bekasi" finds both Kabupaten and Kota Bekasi.
   */
  function searchCities(term, provinceId, limit) {
    var q = String(term || "").trim().toLowerCase();
    if (!q) return [];
    var list = regions().regencies.filter(function (r) {
      if (provinceId && r.p !== String(provinceId)) return false;
      return r.name.toLowerCase().indexOf(q) !== -1;
    });
    // exact-prefix hits first, then alphabetical
    list.sort(function (a, b) {
      var ap = a.name.toLowerCase().indexOf(q) === 0 ? 0 : 1;
      var bp = b.name.toLowerCase().indexOf(q) === 0 ? 0 : 1;
      if (ap !== bp) return ap - bp;
      return a.name.localeCompare(b.name);
    });
    return list.slice(0, limit || 8);
  }

  /* -------------------------------------------------- city picker */
  function CityPicker(props) {
    var value = props.value || "";
    var [text, setText] = useState(value);
    var [open, setOpen] = useState(false);
    var [active, setActive] = useState(-1);
    var wrapRef = useRef(null);

    useEffect(function () { setText(value); }, [value]);

    var matches = useMemo(function () {
      if (!open) return [];
      return searchCities(text, props.provinceId, 8);
    }, [text, open, props.provinceId]);

    useEffect(function () {
      if (!open) return;
      function onDoc(e) {
        if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
      }
      document.addEventListener("mousedown", onDoc);
      return function () { document.removeEventListener("mousedown", onDoc); };
    }, [open]);

    function choose(city) {
      setText(city.name);
      setOpen(false);
      setActive(-1);
      props.onChange(city.name);
    }

    function onKeyDown(e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setOpen(true);
        setActive(function (i) { return Math.min(i + 1, matches.length - 1); });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive(function (i) { return Math.max(i - 1, 0); });
      } else if (e.key === "Enter" && open && active >= 0 && matches[active]) {
        e.preventDefault();
        choose(matches[active]);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }

    return html`<div className="autocomplete" ref=${wrapRef}>
      <input className="field__input" type="text" role="combobox"
          aria-expanded=${open ? "true" : "false"}
          aria-autocomplete="list"
          autocomplete="off"
          value=${text}
          placeholder=${props.placeholder}
          onFocus=${function () { setOpen(true); }}
          onInput=${function (e) {
            setText(e.target.value);
            setOpen(true);
            setActive(-1);
            props.onChange("");
          }}
          onKeyDown=${onKeyDown} />

      ${open && text.trim()
        ? html`<ul className="autocomplete__list" role="listbox">
            ${matches.length === 0
              ? html`<li className="autocomplete__empty">${props.emptyText}</li>`
              : matches.map(function (city, i) {
                  return html`<li key=${city.id} role="option"
                      aria-selected=${i === active ? "true" : "false"}
                      className=${"autocomplete__option" + (i === active ? " is-active" : "")}
                      onMouseDown=${function (e) { e.preventDefault(); choose(city); }}>
                    <span>${city.name}</span>
                    <span className="autocomplete__hint">${provinceName(city.p)}</span>
                  </li>`;
                })}
          </ul>`
        : null}
    </div>`;
  }

  /* ------------------------------------------------- profile form */
  function ProfileEditForm(props) {
    var t = props.t;
    var initial = props.profile || {};

    var [username, setUsername] = useState(initial.username || "");
    var [email, setEmail] = useState(initial.email || "");
    var [bio, setBio] = useState(initial.bio || "");

    var [country, setCountry] = useState(initial.country || DEFAULT_COUNTRY);
    var [provinceId, setProvinceId] = useState(function () {
      var p = regions().provinces.find(function (x) { return x.name === initial.province; });
      return p ? p.id : "";
    });
    var [city, setCity] = useState(initial.city || "");

    var [district, setDistrict] = useState(initial.district || "");
    var [address, setAddress] = useState(initial.address || "");
    var [postal, setPostal] = useState(initial.postal_code || "");

    var [busy, setBusy] = useState(false);
    var [error, setError] = useState("");
    var [note, setNote] = useState("");

    var provinceValue = provinceId ? provinceName(provinceId) : "";

    async function submit(e) {
      if (e) e.preventDefault();
      setError("");
      setNote("");

      if (!username.trim()) { setError(t("profile.err.username")); return; }
      if (!email.trim()) { setError(t("profile.err.email")); return; }

      var hasLocation = Boolean(
        country || provinceValue || city || district || address || postal
      );
      if (hasLocation) {
        if (!country) { setError(t("profile.err.country")); return; }
        if (!provinceValue) { setError(t("profile.err.province")); return; }
        if (!city) { setError(t("profile.err.city")); return; }
      }

      setBusy(true);
      try {
        var res = await window.LMC.api.auth.updateProfile(props.userId, {
          username: username.trim(),
          email: email.trim(),
          bio: bio.trim() || null,
          country: hasLocation ? country : null,
          province: hasLocation ? provinceValue : null,
          city: hasLocation ? city : null,
          district: district.trim() || null,
          address: address.trim() || null,
          postal_code: postal.trim() || null,
        });

        if (res.error) {
          setError(res.error.message || t("toast.error"));
          return;
        }
        setNote(t("profile.saved"));
        props.onSaved(res.data);
      } finally {
        setBusy(false);
      }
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
          <input id="pf-country" className="field__input" type="text"
              value=${country} autocomplete="country-name"
              onInput=${function (e) { setCountry(e.target.value); }} />
          <span className="field__help">${t("profile.edit.location.help")}</span>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="pf-province">
            ${t("profile.edit.province")} <span className="req">*</span>
          </label>
          <select id="pf-province" className="field__input"
              value=${provinceId}
              onChange=${function (e) {
                setProvinceId(e.target.value);
                setCity("");
              }}>
            <option value="">${t("profile.edit.province.ph")}</option>
            ${regions().provinces.map(function (p) {
              return html`<option key=${p.id} value=${p.id}>${p.name}</option>`;
            })}
          </select>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="pf-city">
            ${t("profile.edit.city")} <span className="req">*</span>
          </label>
          <${CityPicker}
              value=${city}
              provinceId=${provinceId}
              placeholder=${t("profile.edit.city.ph")}
              emptyText=${t("profile.edit.city.empty")}
              onChange=${setCity} />
          <span className="field__help">${t("profile.edit.city.help")}</span>
        </div>

        <div className="divider"></div>

        <div className="field">
          <label className="field__label" htmlFor="pf-district">
            ${t("profile.edit.district")} <span className="opt">${t("profile.edit.optional")}</span>
          </label>
          <input id="pf-district" className="field__input" type="text"
              value=${district}
              onInput=${function (e) { setDistrict(e.target.value); }} />
        </div>

        <div className="field">
          <label className="field__label" htmlFor="pf-address">
            ${t("profile.edit.address")} <span className="opt">${t("profile.edit.optional")}</span>
          </label>
          <input id="pf-address" className="field__input" type="text"
              value=${address}
              onInput=${function (e) { setAddress(e.target.value); }} />
        </div>

        <div className="field">
          <label className="field__label" htmlFor="pf-postal">
            ${t("profile.edit.postal")} <span className="opt">${t("profile.edit.optional")}</span>
          </label>
          <input id="pf-postal" className="field__input" type="text" inputMode="numeric"
              value=${postal}
              onInput=${function (e) { setPostal(e.target.value); }} />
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
  window.LMC.ui.CityPicker = CityPicker;
  window.LMC.ui.searchCities = searchCities;
})();