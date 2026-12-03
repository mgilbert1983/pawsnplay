/* =========================================================
   PAWS N' PLAY: Staff Area > Social posts (admins only)
   1. Type a topic, press Generate: Gemini writes the copy and paints the artwork.
   2. This page puts the real logo, brand colours and brand fonts on top.
   3. Yes = save to GitHub (posts/...), which publishes to Instagram and Facebook.
      No  = scrap it and make a different one.
   The keys for Gemini, GitHub and Meta never touch this page: they live in the
   Apps Script (SOCIAL_API) and in GitHub's secret settings.
========================================================= */
(function () {
  "use strict";
  var cfg = window.PNP_CONFIG || {};
  var API = cfg.SOCIAL_API || "";
  var $ = function (id) { return document.getElementById(id); };
  if (!$("p-social")) return;

  var BRAND = {
    purple: "#7b68ee", deep: "#5b47cf", pink: "#fad4fc", sun: "#ffd23f", white: "#ffffff",
    display: "'League Spartan', system-ui, sans-serif", body: "'Josefin Sans', system-ui, sans-serif",
    logo: "paws-dog-email.png", site: "pawsnplay.ca"
  };
  /* brand graphics that can be placed on the picture (files in the repo root) */
  var GRAPHICS = [
    { id: "badge", label: "Logo badge (pawsnplay.ca)", src: "paws-dog-email.png", on: true, badge: true },
    { id: "poodle", label: "Orange poodle", src: "paws-dog-email.png" },
    { id: "blue", label: "Blue dog", src: "BLUE_DOG.png" },
    { id: "red", label: "Red dog", src: "RED_DOG.png" },
    { id: "green", label: "Green dogs", src: "GREEN_DOGS.png" }
  ];
  var MAX_DOGS = 2, MAX_REFS = 3;

  var sb = null, cur = null, rejected = [], busy = false, logoImg = null, refs = [], gImgs = {};
  function client() { if (!sb && window.supabase && cfg.SUPABASE_URL) sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY); return sb; }
  function say(t, bad) { var m = $("so-msg"); m.textContent = t || ""; m.style.color = bad ? "var(--bad)" : ""; }
  function setBusy(b) { busy = b; ["so-go", "so-yes", "so-no"].forEach(function (id) { $(id).disabled = b; }); }

  async function call(payload) {
    if (!API) throw new Error("Social posts are not switched on yet: SOCIAL_API is empty in pnp-config.js (see SOCIAL-SETUP.md).");
    var s = await client().auth.getSession();
    var sess = s && s.data && s.data.session;
    if (!sess) throw new Error("You were signed out. Please sign in again.");
    payload.token = sess.access_token;
    var res = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(payload) });
    var j; try { j = JSON.parse(await res.text()); } catch (e) { throw new Error("The social post script gave an unexpected reply. It probably needs deploying again (Apps Script > Deploy > Manage deployments > New version)."); }
    if (!j.ok) throw new Error(j.error || "The request was refused.");
    return j;
  }

  function loadImage(src) {
    return new Promise(function (ok, bad) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { bad(new Error("Could not load a picture.")); }; i.src = src; });
  }
  async function fontsReady() {
    if (!document.fonts || !document.fonts.load) return;
    try { await Promise.all([document.fonts.load("900 80px 'League Spartan'"), document.fonts.load("800 40px 'League Spartan'"), document.fonts.load("700 40px 'Josefin Sans'")]); } catch (e) { /* system font fallback */ }
  }

  /* ----- drawing ----- */
  function wrapLines(ctx, text, maxW, maxLines) {
    var words = String(text || "").split(/\s+/).filter(Boolean), lines = [], line = "";
    words.forEach(function (w) { var t = line ? line + " " + w : w; if (ctx.measureText(t).width <= maxW || !line) line = t; else { lines.push(line); line = w; } });
    if (line) lines.push(line);
    return lines.length <= maxLines ? lines : null;
  }
  function fitText(ctx, text, font, weight, maxW, maxLines, start, min) {
    for (var size = start; size >= min; size -= 4) {
      ctx.font = weight + " " + size + "px " + font;
      var lines = wrapLines(ctx, text, maxW, maxLines);
      if (lines) return { size: size, lines: lines };
    }
    ctx.font = weight + " " + min + "px " + font;
    return { size: min, lines: (wrapLines(ctx, text, maxW, 99) || [text]).slice(0, maxLines) };
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /* every approved post is saved in all of these sizes; "posted" is the one sent to the feeds */
  var OUTPUTS = [
    { id: "square", canvas: "so-canvas", w: 1080, h: 1080, file: "image.jpg", label: "Square 1:1 (posted to the feeds)" },
    { id: "portrait", canvas: "so-canvas-pt", w: 1080, h: 1440, file: "image-portrait.jpg", label: "Tall 3:4 (ads)" },
    { id: "highlight", canvas: "so-canvas-hl", w: 400, h: 400, file: "image-highlight.jpg", label: "Highlight cover 400\u00d7400" }
  ];

  function draw() {
    if (!cur || !cur.bg) return;
    OUTPUTS.forEach(function (o) { var c = $(o.canvas); if (!c) return; if (o.id === "highlight") drawHighlight(c, o.w, o.h); else drawPost(c, o.w, o.h); });
  }

  function drawPost(c, W, H) {
    var ctx = c.getContext("2d");
    c.width = W; c.height = H;
    var k = W / 1080;                                           // everything is laid out for 1080 wide
    // artwork, cover-fit
    var bg = cur.bg, s = Math.max(W / bg.width, H / bg.height), bw = bg.width * s, bh = bg.height * s;
    ctx.drawImage(bg, (W - bw) / 2, (H - bh) / 2, bw, bh);

    var pad = 56 * k, top = 56 * k, boxW = W - pad * 2, tall = H / W > 1.1;
    // headline + subline on a deep purple card (a little smaller on the square)
    var head = fitText(ctx, $("so-head").value.trim().toUpperCase(), BRAND.display, 900, boxW - 80 * k, 2, Math.round((tall ? 104 : 92) * k), Math.round(52 * k));
    var sub = $("so-sub").value.trim() ? fitText(ctx, $("so-sub").value.trim(), BRAND.body, 700, boxW - 80 * k, 2, Math.round((tall ? 46 : 40) * k), Math.round(28 * k)) : null;
    var lh = head.size * 1.02, sh = sub ? sub.size * 1.2 : 0;
    var boxH = 40 * k + head.lines.length * lh + (sub ? 16 * k + sub.lines.length * sh : 0) + 32 * k;
    ctx.save(); ctx.globalAlpha = 0.92; ctx.fillStyle = BRAND.deep; roundRect(ctx, pad, top, boxW, boxH, 36 * k); ctx.fill(); ctx.restore();
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    var y = top + 40 * k;
    ctx.fillStyle = BRAND.white; ctx.font = "900 " + head.size + "px " + BRAND.display;
    head.lines.forEach(function (l) { ctx.fillText(l, W / 2, y); y += lh; });
    if (sub) { y += 16 * k; ctx.fillStyle = BRAND.sun; ctx.font = "700 " + sub.size + "px " + BRAND.body; sub.lines.forEach(function (l) { ctx.fillText(l, W / 2, y); y += sh; }); }

    // chosen dog graphics, bottom corners (drawn before the badge so the badge sits on top)
    var bottom = 48 * k;
    var dogs = GRAPHICS.filter(function (g) { return !g.badge && g.on && gImgs[g.id]; });
    dogs.forEach(function (g, i) {
      var im = gImgs[g.id], h = Math.round(H * (tall ? 0.25 : 0.27)), w = im.width * h / im.height;
      if (w > W * 0.36) { w = W * 0.36; h = im.height * w / im.width; }
      var x = i === 0 ? 24 * k : W - w - 24 * k;
      ctx.save(); ctx.shadowColor = "rgba(0,0,0,.25)"; ctx.shadowBlur = 18 * k; ctx.shadowOffsetY = 6 * k;
      ctx.drawImage(im, x, H - bottom - h + 30 * k, w, h); ctx.restore();
    });
    if (!GRAPHICS[0].on) return;
    // logo badge, bottom centre
    var bH = 112 * k, lg = 88 * k;
    ctx.font = "800 " + Math.round(46 * k) + "px " + BRAND.display;
    var tw = ctx.measureText(BRAND.site).width, bW = 24 * k + lg + 18 * k + tw + 34 * k, bx = (W - bW) / 2, by = H - bottom - bH;
    ctx.fillStyle = BRAND.white; roundRect(ctx, bx, by, bW, bH, bH / 2); ctx.fill();
    ctx.lineWidth = 6 * k; ctx.strokeStyle = BRAND.sun; ctx.stroke();
    if (logoImg) ctx.drawImage(logoImg, bx + 24 * k, by + 12 * k, lg, lg);
    ctx.fillStyle = BRAND.deep; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(BRAND.site, bx + 24 * k + lg + 18 * k, by + bH / 2 + 3 * k);
  }

  /* Instagram highlight cover: shown in a circle, so logo + short headline on brand purple, nothing near the edges */
  function drawHighlight(c, W, H) {
    var ctx = c.getContext("2d");
    c.width = W; c.height = H;
    var g = ctx.createRadialGradient(W / 2, H / 2, W * 0.1, W / 2, H / 2, W * 0.72);
    g.addColorStop(0, BRAND.purple); g.addColorStop(1, BRAND.deep);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = BRAND.pink; ctx.beginPath(); ctx.arc(W / 2, H * 0.4, W * 0.2, 0, Math.PI * 2); ctx.fill();
    if (logoImg) { var L = W * 0.32; ctx.drawImage(logoImg, (W - L) / 2, H * 0.4 - L / 2, L, L); }
    var word = ($("so-head").value.trim().split(/\s+/).slice(0, 2).join(" ") || "Paws n' Play").toUpperCase();
    var t = fitText(ctx, word, BRAND.display, 900, W * 0.6, 2, 52, 28), y0 = H * 0.71 - (t.lines.length - 1) * t.size * 0.52;
    ctx.fillStyle = BRAND.sun; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "900 " + t.size + "px " + BRAND.display;
    t.lines.forEach(function (l, i) { ctx.fillText(l, W / 2, y0 + i * t.size * 1.04); });
  }

  function fullCaption() { return $("so-cap").value.trim(); }

  /* ----- actions ----- */
  async function generate() {
    if (busy) return;
    var topic = $("so-topic").value.trim();
    if (!topic) { say("Type a topic first, for example “Holiday grooming special”.", true); $("so-topic").focus(); return; }
    setBusy(true); $("so-review").classList.add("hidden");
    say(rejected.length ? "Scrapped. Making a different version… (about 30 seconds)" : "Making your post… (about 30 seconds)");
    try {
      var j = await call({ action: "generate", topic: topic, notes: $("so-notes").value.trim(), format: "portrait", avoid: rejected,
        refs: refs.map(function (r) { return { mime: r.mime, data: r.data }; }), refMode: $("so-refmode").value });
      await fontsReady();
      if (!logoImg) { try { logoImg = await loadImage(BRAND.logo); } catch (e) { logoImg = null; } }
      await loadGraphics();
      var bg = await loadImage("data:" + (j.imageMime || "image/png") + ";base64," + j.imageBase64);
      cur = { bg: bg, headline: j.headline, subline: j.subline, scene: j.scene };
      $("so-head").value = j.headline || ""; $("so-sub").value = j.subline || "";
      $("so-cap").value = (j.caption || "") + ((j.hashtags || []).length ? "\n\n" + j.hashtags.join(" ") : "");
      draw();
      $("so-review").classList.remove("hidden");
      say("Here it is. Check the picture and caption, then choose Yes or No.");
    } catch (e) { say(e.message || "Something went wrong. Try again.", true); }
    setBusy(false);
  }

  async function approve() {
    if (busy || !cur) return;
    if (!fullCaption()) { say("The caption is empty.", true); return; }
    if (!$("so-ig").checked && !$("so-fb").checked) { say("Tick Instagram, Facebook or both.", true); return; }
    setBusy(true); say("Saving to the website’s posts folder…");
    try {
      draw();
      var when = $("so-when").value ? new Date($("so-when").value).toISOString() : "";
      var j = await call({
        action: "approve", imageJpegBase64: $("so-canvas").toDataURL("image/jpeg", 0.9),
        extraImages: OUTPUTS.slice(1).map(function (o) { return { size: o.id, file: o.file, data: $(o.canvas).toDataURL("image/jpeg", 0.92) }; }),
        caption: fullCaption(), headline: $("so-head").value.trim(), subline: $("so-sub").value.trim(),
        topic: $("so-topic").value.trim(), format: "square", publishAt: when,
        instagram: $("so-ig").checked, facebook: $("so-fb").checked
      });
      $("so-review").classList.add("hidden"); cur = null; rejected = [];
      $("so-topic").value = ""; $("so-notes").value = ""; $("so-when").value = ""; refs = []; renderThumbs();
      $("so-msg").style.color = ""; $("so-msg").textContent = "";
      var a = document.createElement("a"); a.href = j.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = "see it in GitHub";
      $("so-msg").append("Saved! It will go out " + (when ? "at the time you picked" : "within a few minutes") + " (", a, ").");
    } catch (e) { say(e.message || "Could not save. Try again.", true); }
    setBusy(false);
  }

  function decline() {
    if (busy || !cur) return;
    rejected.push(($("so-head").value.trim() || cur.headline || "") + " | " + String(cur.scene || "").slice(0, 160));
    cur = null;
    generate();
  }

  /* ----- reference pictures: shrunk in the browser to 1024px JPEG before sending ----- */
  function shrink(file) {
    return new Promise(function (ok, bad) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var s = Math.min(1, 1024 / Math.max(im.width, im.height)), c = document.createElement("canvas");
        c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
        var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var d = c.toDataURL("image/jpeg", 0.85); ok({ mime: "image/jpeg", data: d.split(",")[1], url: d, name: file.name });
      };
      im.onerror = function () { URL.revokeObjectURL(url); bad(new Error(file.name + " could not be opened. Try a JPG or PNG.")); };
      im.src = url;
    });
  }
  function renderThumbs() {
    var box = $("so-thumbs"); box.textContent = "";
    refs.forEach(function (r, i) {
      var f = document.createElement("div"); f.style.cssText = "position:relative;width:72px;height:72px";
      var im = document.createElement("img"); im.src = r.url; im.alt = r.name; im.style.cssText = "width:72px;height:72px;object-fit:cover;border-radius:10px";
      var x = document.createElement("button"); x.type = "button"; x.className = "link"; x.textContent = "\u00d7"; x.setAttribute("aria-label", "Remove " + r.name);
      x.style.cssText = "position:absolute;top:-6px;right:-6px;width:24px;height:24px;border-radius:50%;background:#fff;color:var(--deep);border:2px solid var(--purple);padding:0;line-height:18px;font-weight:700";
      x.onclick = function () { refs.splice(i, 1); renderThumbs(); };
      f.append(im, x); box.append(f);
    });
    $("so-refmode-row").classList.toggle("hidden", !refs.length);
  }
  $("so-files").addEventListener("change", async function () {
    var files = Array.prototype.slice.call(this.files || []); this.value = "";
    for (var i = 0; i < files.length; i++) {
      if (refs.length >= MAX_REFS) { say("Up to " + MAX_REFS + " reference pictures.", true); break; }
      try { refs.push(await shrink(files[i])); } catch (e) { say(e.message, true); }
    }
    renderThumbs();
  });

  /* ----- brand graphics picker ----- */
  async function loadGraphics() {
    await Promise.all(GRAPHICS.map(async function (g) { if (!gImgs[g.id]) { try { gImgs[g.id] = await loadImage(g.src); } catch (e) { /* skip */ } } }));
  }
  function renderGraphics() {
    var box = $("so-glist"); box.textContent = "";
    GRAPHICS.forEach(function (g) {
      var l = document.createElement("label"); l.style.cssText = "display:flex;align-items:center;gap:6px;background:#fff;border-radius:12px;padding:6px 10px";
      var cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = !!g.on;
      var im = document.createElement("img"); im.src = g.src; im.alt = ""; im.style.cssText = "width:34px;height:34px;object-fit:contain";
      cb.onchange = function () {
        if (cb.checked && !g.badge && GRAPHICS.filter(function (x) { return !x.badge && x.on; }).length >= MAX_DOGS) { cb.checked = false; say("Pick up to " + MAX_DOGS + " dogs.", true); return; }
        g.on = cb.checked; say(""); draw();
      };
      l.append(cb, im, document.createTextNode(g.label)); box.append(l);
    });
  }
  renderGraphics();

  $("so-go").onclick = function () { rejected = []; generate(); };
  $("so-yes").onclick = approve;
  $("so-no").onclick = decline;
  ["so-head", "so-sub"].forEach(function (id) { $(id).addEventListener("input", draw); });
  if (!API) say("Not switched on yet: an admin needs to finish SOCIAL-SETUP.md (add SOCIAL_API to pnp-config.js).", true);
})();
