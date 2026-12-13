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

    /* ------------------------------------------------------------ media */

    var MAX_VIDEO_MB = 80;
    var MAX_DEMO_VIDEO_MB = 3;

    function isVideo(file) {
      return !!(file && /^video\//.test(file.type));
    }

    function extFromMime(type) {
      return (
        {
          "video/webm": "webm",
          "video/mp4": "mp4",
          "video/ogg": "ogv",
          "video/x-matroska": "mkv",
        }[type] || "webm"
      );
    }

    function fileToDataURL(file) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onerror = function () { reject(new Error("Could not read the file.")); };
        reader.onload = function () { resolve(reader.result); };
        reader.readAsDataURL(file);
      });
    }

    /**
     * Upload a video File/Blob. Live mode stores the original in the public
     * bucket (client-side transcoding is not reliable across browsers);
     * demo mode stores a data URL, capped because localStorage is small.
     */
    function uploadVideo(file, userId) {
      if (!file || !isVideo(file)) {
        return Promise.resolve({
          url: null,
          error: { message: "Please choose a video file." },
        });
      }
      var limit = db.isDemo ? MAX_DEMO_VIDEO_MB : MAX_VIDEO_MB;
      if (file.size > limit * 1024 * 1024) {
        return Promise.resolve({
          url: null,
          error: {
            message: db.isDemo
              ? "Video too large for demo (max " + MAX_DEMO_VIDEO_MB + " MB)."
              : "Video too large (max " + MAX_VIDEO_MB + " MB).",
          },
        });
      }

      if (db.isDemo) {
        return fileToDataURL(file).then(function (url) {
          return { url: url, error: null, demo: true };
        });
      }

      if (!userId) {
        return Promise.resolve({ url: null, error: { message: "Not signed in." } });
      }

      var path = userId + "/video-" + randomName(extFromMime(file.type));
      return client.storage
        .from(db.config.STORAGE_BUCKET)
        .upload(path, file, { contentType: file.type, upsert: false })
        .then(function (up) {
          if (up.error) return { url: null, error: up.error };
          var pub = client.storage.from(db.config.STORAGE_BUCKET).getPublicUrl(path);
          return { url: pub.data.publicUrl, error: null, path: path };
        });
    }

    function pickVideoMime() {
      if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return "";
      var candidates = [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
        "video/mp4",
      ];
      for (var i = 0; i < candidates.length; i++) {
        try {
          if (MediaRecorder.isTypeSupported(candidates[i])) return candidates[i];
        } catch (e) { /* ignore */ }
      }
      return "";
    }

    /**
     * The browser refuses a camera for a handful of reasons, and they
     * need different answers: the permission was refused, the device is
     * missing, or another app holds it. The name of the error says which.
     */
    function describeMediaError(err) {
      var name = (err && err.name) || "";
      if (name === "NotAllowedError" || name === "SecurityError") return "denied";
      if (name === "NotFoundError" || name === "OverconstrainedError") return "missing";
      if (name === "NotReadableError" || name === "AbortError") return "busy";
      return "unknown";
    }

    /**
     * Record a short clip from the camera + microphone and resolve with a Blob.
     * Returns a handle: { promise, stop(), stream(), error }.
     * The UI shows the live stream (stream()) and a timer while recording.
     *
     * A machine without a microphone, or one where the microphone is
     * refused, still has a camera worth recording from. When the sound
     * is the part that fails, the recording continues without it and the
     * handle says so.
     */
    function createVideoRecorder(opts) {
      opts = opts || {};
      var maxSeconds = opts.maxSeconds || 60;
      var maxMB = opts.maxMB || MAX_VIDEO_MB;
      var stream = null;
      var recorder = null;
      var chunks = [];
      var timer = null;
      var mime = "";

      var resolveFn;
      var rejectFn;
      var promise = new Promise(function (res, rej) { resolveFn = res; rejectFn = rej; });

      var handle = {
        promise: promise,
        stream: function () { return stream; },
        stop: function () {
          if (recorder && recorder.state !== "inactive") {
            try { recorder.stop(); } catch (e) { /* already stopped */ }
          }
        },
      };

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        handle.error = new Error("Camera/microphone is not available.");
        return handle;
      }
      if (typeof MediaRecorder === "undefined") {
        handle.error = new Error("Video recording is not supported on this device.");
        return handle;
      }

      var wantSound = opts.audio !== false;

      function begin(s) {
          stream = s;
          if (opts.onStream) {
            try { opts.onStream(s); } catch (e) { /* non-fatal */ }
          }
          mime = pickVideoMime();
          recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
          chunks = [];
          recorder.ondataavailable = function (e) {
            if (e.data && e.data.size) chunks.push(e.data);
          };
          recorder.onstop = function () {
            if (timer) clearTimeout(timer);
            if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
            var blob = new Blob(chunks, {
              type: recorder.mimeType || mime || "video/webm",
            });
            if (blob.size > maxMB * 1024 * 1024) {
              rejectFn(new Error("Video too large (max " + maxMB + " MB)."));
              return;
            }
            resolveFn(blob);
          };
          recorder.start(250);
          if (maxSeconds > 0) {
            timer = setTimeout(function () { handle.stop(); }, maxSeconds * 1000);
          }
      }

      /* "ideal" and not an exact constraint: a desktop webcam or a
         virtual camera does not always call itself "user", and an exact
         constraint makes the browser refuse the whole request. */
      var video = { facingMode: { ideal: "user" } };

      navigator.mediaDevices
        .getUserMedia({ video: video, audio: wantSound })
        .then(begin)
        .catch(function (err) {
          /* The sound is the part that failed: go on without it. */
          if (!wantSound) {
            rejectFn(err || new Error("Could not access the camera."));
            return;
          }
          navigator.mediaDevices
            .getUserMedia({ video: video, audio: false })
            .then(function (s) {
              handle.silent = true;
              begin(s);
            })
            .catch(function () {
              rejectFn(err || new Error("Could not access camera/microphone."));
            });
        });

      return handle;
    }

    /**
     * Upload a File. Returns { url, error }.
     * Images are downscaled/compressed; videos are uploaded as-is.
     * Live mode: Supabase Storage under <uid>/<filename>.
     * Demo mode: data URL held in memory/localStorage.
     */
    async function upload(file, userId) {
          if (isVideo(file)) return uploadVideo(file, userId);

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
      uploadVideo: uploadVideo,
      createVideoRecorder: createVideoRecorder,
      describeMediaError: describeMediaError,
      compress: compress,
      compressAvatar: compressAvatar,
      isVideo: isVideo,
      MAX_VIDEO_MB: MAX_VIDEO_MB,
      MAX_EDGE: MAX_EDGE,
      AVATAR_EDGE: AVATAR_EDGE,
    };
})();
