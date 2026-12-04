/* ============================================================
   Let Me Cook — storage API (recipe photos + cooksnap uploads)
   Supabase Storage in live mode, downscaled data URLs in demo.
   ============================================================ */
(function () {
  "use strict";

  var db = window.LMC.db;
  var client = db.client;

  var MAX_EDGE = 1280;   // longest side after downscale
  var QUALITY = 0.82;    // jpeg quality

  /** Downscale + compress an image File into a JPEG data URL. */
  function compress(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) {
        reject(new Error("Please choose an image file."));
        return;
      }

      var reader = new FileReader();
      reader.onerror = function () { reject(new Error("Could not read the file.")); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error("That image could not be decoded.")); };
        img.onload = function () {
          var w = img.naturalWidth;
          var h = img.naturalHeight;
          var scale = Math.min(1, MAX_EDGE / Math.max(w, h));
          var cw = Math.round(w * scale);
          var ch = Math.round(h * scale);

          var canvas = document.createElement("canvas");
          canvas.width = cw;
          canvas.height = ch;
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, cw, ch);

          try {
            resolve({ dataUrl: canvas.toDataURL("image/jpeg", QUALITY), width: cw, height: ch });
          } catch (e) {
            reject(new Error("Could not compress the image."));
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function dataUrlToBlob(dataUrl) {
    var parts = dataUrl.split(",");
    var mime = parts[0].match(/:(.*?);/)[1];
    var bin = atob(parts[1]);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }

  function randomName(ext) {
    return (
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2, 8) +
      "." +
      (ext || "jpg")
    );
  }

  /**
   * Upload a File. Returns { url, error }.
   * Live mode: Supabase Storage under <uid>/<filename>.
   * Demo mode: compressed data URL held in memory/localStorage.
   */
  async function upload(file, userId) {
    var compressed;
    try {
      compressed = await compress(file);
    } catch (e) {
      return { url: null, error: { message: e.message } };
    }

    if (db.isDemo) {
      return { url: compressed.dataUrl, error: null, demo: true };
    }

    if (!userId) return { url: null, error: { message: "Not signed in." } };

    var blob = dataUrlToBlob(compressed.dataUrl);
    var path = userId + "/" + randomName("jpg");

    var up = await client.storage
      .from(db.config.STORAGE_BUCKET)
      .upload(path, blob, { contentType: "image/jpeg", upsert: false });

    if (up.error) return { url: null, error: up.error };

    var pub = client.storage.from(db.config.STORAGE_BUCKET).getPublicUrl(path);
    return { url: pub.data.publicUrl, error: null, path: path };
  }

  /* --------------------------------------------------- avatars */

  var AVATAR_EDGE = 512;   // square output, in pixels
  var AVATAR_QUALITY = 0.85;

  /**
   * Turn any image File into a square JPEG data URL, centre-cropped.
   * A profile photo is always shown in a circle, so a square source
   * avoids the browser having to guess which part to keep.
   */
  function compressAvatar(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) {
        reject(new Error("Please choose an image file."));
        return;
      }

      var reader = new FileReader();
      reader.onerror = function () { reject(new Error("Could not read the file.")); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error("That image could not be decoded.")); };
        img.onload = function () {
          var w = img.naturalWidth;
          var h = img.naturalHeight;
          if (!w || !h) { reject(new Error("That image has no size.")); return; }

          /* Largest centred square inside the source. */
          var side = Math.min(w, h);
          var sx = Math.round((w - side) / 2);
          var sy = Math.round((h - side) / 2);

          var canvas = document.createElement("canvas");
          canvas.width = AVATAR_EDGE;
          canvas.height = AVATAR_EDGE;
          var ctx = canvas.getContext("2d");
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_EDGE, AVATAR_EDGE);

          try {
            resolve({
              dataUrl: canvas.toDataURL("image/jpeg", AVATAR_QUALITY),
              width: AVATAR_EDGE,
              height: AVATAR_EDGE,
            });
          } catch (e) {
            reject(new Error("Could not compress the image."));
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Upload an avatar. Returns { url, error }.
   * Live mode: <uid>/avatar-<timestamp>-<rand>.jpg in the public bucket.
   * Demo mode: the square data URL, kept in localStorage.
   */
  async function uploadAvatar(file, userId) {
    var compressed;
    try {
      compressed = await compressAvatar(file);
    } catch (e) {
      return { url: null, error: { message: e.message } };
    }

    if (db.isDemo) {
      return { url: compressed.dataUrl, error: null, demo: true };
    }

    if (!userId) return { url: null, error: { message: "Not signed in." } };

    var blob = dataUrlToBlob(compressed.dataUrl);
    var path = userId + "/avatar-" + randomName("jpg");

    var up = await client.storage
      .from(db.config.STORAGE_BUCKET)
      .upload(path, blob, { contentType: "image/jpeg", upsert: false });

    if (up.error) return { url: null, error: up.error };

    var pub = client.storage.from(db.config.STORAGE_BUCKET).getPublicUrl(path);
    return { url: pub.data.publicUrl, error: null, path: path };
  }

  window.LMC.api = window.LMC.api || {};
  window.LMC.api.storage = {
    upload: upload,
    uploadAvatar: uploadAvatar,
    compress: compress,
    compressAvatar: compressAvatar,
    MAX_EDGE: MAX_EDGE,
    AVATAR_EDGE: AVATAR_EDGE,
  };
})();
