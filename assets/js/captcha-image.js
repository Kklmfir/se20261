/* ============================================================
   Let Me Cook — image captcha
   ------------------------------------------------------------
   The e-mail code step is gone: Supabase's built-in SMTP only
   delivers to project team members, so for everybody else the code
   never arrived and signing up was impossible. A drawn picture takes
   its place.

   Live  the picture is drawn by the database (public.captcha_new),
         which returns the SVG plus a challenge id. The answer never
         leaves the server: it lives in public.captcha_challenges as a
         bcrypt hash, and the SVG is made of <rect> elements only, so
         there is no text in the markup to scrape.
   Demo  the very same picture is drawn here in the browser. It is a
         prop, not a guard: the demo has no server to guard.

   The module is deliberately small: load() hands out a challenge,
   paint() puts it on screen, verify() checks the answer.
   ============================================================ */
(function () {
  "use strict";

  var db = window.LMC.db || {};
  var client = db.client;

  var ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  var PALETTE = ["#1f2937", "#7c2d12", "#1e3a8a", "#166534", "#7e22ce", "#b91c1c"];

  /* The 5x7 bitmap font, the same one the database uses. */
  var GLYPHS = {
    2: ".###.|#...#|....#|...#.|..#..|.#...|#####",
    3: "#####|...#.|..#..|...#.|....#|#...#|.###.",
    4: "...#.|..##.|.#.#.|#..#.|#####|...#.|...#.",
    5: "#####|#....|####.|....#|....#|#...#|.###.",
    6: "..##.|.#...|#....|####.|#...#|#...#|.###.",
    7: "#####|....#|...#.|..#..|.#...|.#...|.#...",
    8: ".###.|#...#|#...#|.###.|#...#|#...#|.###.",
    9: ".###.|#...#|#...#|.####|....#|...#.|.##..",
    A: ".###.|#...#|#...#|#####|#...#|#...#|#...#",
    B: "####.|#...#|#...#|####.|#...#|#...#|####.",
    C: ".###.|#...#|#....|#....|#....|#...#|.###.",
    D: "####.|#...#|#...#|#...#|#...#|#...#|####.",
    E: "#####|#....|#....|####.|#....|#....|#####",
    F: "#####|#....|#....|####.|#....|#....|#....",
    G: ".###.|#...#|#....|#.###|#...#|#...#|.###.",
    H: "#...#|#...#|#...#|#####|#...#|#...#|#...#",
    J: "..###|...#.|...#.|...#.|...#.|#..#.|.##..",
    K: "#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#",
    L: "#....|#....|#....|#....|#....|#....|#####",
    M: "#...#|##.##|#.#.#|#...#|#...#|#...#|#...#",
    N: "#...#|##..#|#.#.#|#..##|#...#|#...#|#...#",
    P: "####.|#...#|#...#|####.|#....|#....|#....",
    Q: ".###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#",
    R: "####.|#...#|#...#|####.|#.#..|#..#.|#...#",
    S: ".####|#....|#....|.###.|....#|....#|####.",
    T: "#####|..#..|..#..|..#..|..#..|..#..|..#..",
    U: "#...#|#...#|#...#|#...#|#...#|#...#|.###.",
    V: "#...#|#...#|#...#|#...#|#...#|.#.#.|..#..",
    W: "#...#|#...#|#...#|#...#|#.#.#|##.##|#...#",
    X: "#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#",
    Y: "#...#|#...#|.#.#.|..#..|..#..|..#..|..#..",
    Z: "#####|....#|...#.|..#..|.#...|#....|#####",
  };

  function randInt(n) {
    return Math.floor(Math.random() * n);
  }

  function randomCode() {
    var out = "";
    for (var i = 0; i < 5; i++) out += ALPHABET.charAt(randInt(ALPHABET.length));
    return out;
  }

  /** Draw one character as a grid of little rectangles. */
  function drawChar(code, index) {
    var glyph = GLYPHS[code.charAt(index)] || "";
    var rot = randInt(36) - 18;
    var color = PALETTE[randInt(PALETTE.length)];
    var out = '<g transform="rotate(' + rot + " " + (index * 64 + 30) + ' 35)">';

    for (var r = 1; r <= 7; r++) {
      var row = glyph.split("|")[r - 1] || "";
      for (var c = 1; c <= 5; c++) {
        if (row.charAt(c - 1) === "#") {
          out +=
            '<rect x="' + (index * 64 + (c - 1) * 11 + (randInt(3) - 1)) +
            '" y="' + ((r - 1) * 9 + (randInt(3) - 1) + 2) +
            '" width="9" height="8" fill="' + color + '"/>';
        }
      }
    }
    return out + "</g>";
  }

  /** Build the whole picture. Identical layout to the SQL version. */
  function buildSvg(code) {
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="70" viewBox="0 0 320 70" role="img" aria-label="verification code">' +
      '<rect width="320" height="70" fill="#f1f5f9"/>';

    for (var n = 0; n < 4; n++) {
      svg +=
        '<line x1="' + randInt(320) + '" y1="' + randInt(70) + '" x2="' + randInt(320) +
        '" y2="' + randInt(70) + '" stroke="' + PALETTE[randInt(PALETTE.length)] +
        '" stroke-width="1" opacity="0.45"/>';
    }

    for (var i = 0; i < 5; i++) svg += drawChar(code, i);

    for (var d = 0; d < 40; d++) {
      svg += '<rect x="' + randInt(318) + '" y="' + randInt(68) +
        '" width="2" height="2" fill="#64748b" opacity="0.35"/>';
    }

    return svg + "</svg>";
  }

  /**
   * Get a challenge to show.
   * Returns { id, svg }.
   */
  async function load() {
    if (db.isDemo || !client) {
      var code = randomCode();
      return { id: "demo-" + code, svg: buildSvg(code), demo: true, answer: code };
    }

    var res = await client.rpc("captcha_new");
    if (res.error || !res.data || !res.data.id) {
      /* The function is missing when the migration has not been applied
         yet. Say so, instead of failing with a bare network error. */
      var message = String((res.error && res.error.message) || "");
      if (/captcha_new|does not exist|404|PGRST202/i.test(message)) {
        throw new Error("captcha_missing");
      }
      throw new Error("The verification picture could not be loaded.");
    }
    return { id: res.data.id, svg: res.data.svg, demo: false };
  }

  /**
   * Check the answer.
   * Returns true when the answer is right.
   */
  async function verify(challenge, code) {
    var answer = String(code || "").trim();
    if (!challenge || !answer) return false;

    if (challenge.demo) {
      return answer.toUpperCase() === challenge.answer;
    }

    var res = await client.rpc("captcha_verify", {
      p_id: challenge.id,
      p_code: answer,
    });
    return res.data === true;
  }

  /** Put the picture into a container element. */
  function paint(el, challenge) {
    if (!el) return;
    el.innerHTML = challenge && challenge.svg ? challenge.svg : "";
  }

  window.LMC = window.LMC || {};
  window.LMC.captchaImage = {
    load: load,
    verify: verify,
    paint: paint,
    buildSvg: buildSvg,
  };
})();
