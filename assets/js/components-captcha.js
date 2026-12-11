/* ============================================================
   Let Me Cook — captcha field
   ------------------------------------------------------------
   The picture and the box the code is typed into. The picture is
   drawn by the database (live) or in the browser (demo); see
   assets/js/captcha-image.js for both.

   The SVG is put into the DOM through a ref instead of
   dangerouslySetInnerHTML: the markup only ever holds <rect>
   elements, and this way nothing can be injected even if a server
   were to return something unexpected.
   ============================================================ */
(function () {
  "use strict";

  var React = window.React;
  var html = window.htm.bind(React.createElement);
  var useEffect = React.useEffect;
  var useRef = React.useRef;

  /**
   * props:
   *   t          the translate function
   *   challenge  { id, svg } from LMC.captchaImage.load()
   *   value      what the user has typed
   *   onChange   called with the new text
   *   onRefresh  called when the picture should be redrawn
   *   error      message under the field, or ""
   *   busy       true while a new picture is being fetched
   */
  function CaptchaField(props) {
    var picRef = useRef(null);

    useEffect(
      function () {
        if (picRef.current) {
          picRef.current.innerHTML = (props.challenge && props.challenge.svg) || "";
        }
      },
      [props.challenge]
    );

    return html`<div className="field captcha-field">
      <label className="field__label" htmlFor="auth-captcha">${props.t("auth.captcha.label")}</label>

      <div className="captcha">
        <div className="captcha__pic" ref=${picRef} aria-hidden="true"></div>
        <input
          id="auth-captcha"
          className="field__input captcha__input"
          type="text"
          required
          maxlength="6"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
          value=${props.value}
          placeholder=${props.t("auth.captcha.ph")}
          onInput=${function (e) { props.onChange(e.target.value); }}
        />
      </div>

      <div className="captcha__foot">
        <button type="button" className="link-btn" disabled=${props.busy} onClick=${props.onRefresh}>
          ${props.t("auth.captcha.refresh")}
        </button>
        ${props.error ? html`<span className="captcha__error" role="alert">${props.error}</span>` : null}
      </div>
    </div>`;
  }

  window.LMC = window.LMC || {};
  window.LMC.ui = window.LMC.ui || {};
  window.LMC.ui.CaptchaField = CaptchaField;
})();
