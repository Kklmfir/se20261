/* ============================================================
   Let Me Cook — combobox
   A text field that also offers a scrollable, clickable list.

   Used for every location level (country, province, city, district,
   postal code) so the database holds one canonical spelling per
   place instead of whatever the user happened to type.

   Props
     value       current string
     options     [{ value, hint? }]  — already filtered by the caller
     onChange    called with the chosen value ("" while the text is
                 not a canonical pick)
     onText      optional, called with the raw text on every keystroke
     placeholder, emptyText, id, ariaLabel
   ============================================================ */
(function () {
  "use strict";

  var React = window.React;
  var html = window.LMC.ui.html;
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useMemo = React.useMemo;
  var useRef = React.useRef;

  function Combobox(props) {
    var options = props.options || [];
    var [text, setText] = useState(props.value || "");
    var [open, setOpen] = useState(false);
    var [active, setActive] = useState(-1);
    var wrapRef = useRef(null);
    var listRef = useRef(null);
    /* The value this combobox last reported to its parent. The parent
       clears its own value on every keystroke to mark the entry as
       non-canonical, so a plain "sync text from props" effect would
       erase what the user is typing. Syncing only when the incoming
       value differs from what we last emitted fixes that, while still
       letting the parent reset the field (e.g. city cleared when the
       province changes). */
    var emitted = useRef(props.value || "");

    useEffect(function () {
      var incoming = props.value || "";
      if (incoming === emitted.current) return;
      emitted.current = incoming;
      setText(incoming);
      setOpen(false);
    }, [props.value]);

    // close on outside click
    useEffect(function () {
      if (!open) return;
      function onDoc(e) {
        if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
      }
      document.addEventListener("mousedown", onDoc);
      return function () { document.removeEventListener("mousedown", onDoc); };
    }, [open]);

    // keep the highlighted row in view while arrowing
    useEffect(function () {
      if (!open || active < 0 || !listRef.current) return;
      var node = listRef.current.children[active];
      if (node && node.scrollIntoView) node.scrollIntoView({ block: "nearest" });
    }, [active, open]);

    var shown = useMemo(function () {
      if (!open) return [];
      var q = String(text || "").trim().toLowerCase();
      if (!q) return options;
      // match on the value, and on the hint when present
      return options.filter(function (o) {
        return String(o.value).toLowerCase().indexOf(q) !== -1 ||
          (o.hint && String(o.hint).toLowerCase().indexOf(q) !== -1);
      });
    }, [text, open, options]);

    function choose(opt) {
      emitted.current = opt.value;
      setText(opt.value);
      setOpen(false);
      setActive(-1);
      props.onChange(opt.value);
    }

    function onKeyDown(e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!open) { setOpen(true); return; }
        setActive(function (i) { return Math.min(i + 1, shown.length - 1); });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive(function (i) { return Math.max(i - 1, 0); });
      } else if (e.key === "Enter") {
        if (open && active >= 0 && shown[active]) {
          e.preventDefault();
          choose(shown[active]);
        }
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }

    return html`<div className="autocomplete" ref=${wrapRef}>
      <input className="field__input" type="text" role="combobox"
          id=${props.id}
          aria-expanded=${open ? "true" : "false"}
          aria-autocomplete="list"
          aria-label=${props.ariaLabel}
          autocomplete="off"
          value=${text}
          placeholder=${props.placeholder}
          onFocus=${function () { setOpen(true); }}
          onClick=${function () { setOpen(true); }}
          onInput=${function (e) {
            setText(e.target.value);
            setOpen(true);
            setActive(-1);
            /* An edited value is no longer canonical until re-picked.
               Record that we are the ones clearing it, so the sync
               effect does not wipe the text mid-typing. */
            emitted.current = "";
            props.onChange("");
            if (props.onText) props.onText(e.target.value);
          }}
          onKeyDown=${onKeyDown} />

      ${open
        ? html`<ul className="autocomplete__list" role="listbox" ref=${listRef}>
            ${shown.length === 0
              ? html`<li className="autocomplete__empty">${props.emptyText}</li>`
              : shown.map(function (opt, i) {
                  return html`<li key=${opt.value} role="option"
                      aria-selected=${i === active ? "true" : "false"}
                      className=${"autocomplete__option" + (i === active ? " is-active" : "")}
                      onMouseDown=${function (e) { e.preventDefault(); choose(opt); }}>
                    <span>${opt.value}</span>
                    ${opt.hint ? html`<span className="autocomplete__hint">${opt.hint}</span>` : null}
                  </li>`;
                })}
          </ul>`
        : null}
    </div>`;
  }

  window.LMC = window.LMC || {};
  window.LMC.ui.Combobox = Combobox;
})();