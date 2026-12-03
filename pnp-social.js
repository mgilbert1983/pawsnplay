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
  var SIZES = { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920] };

  var sb = null, cur = null, rejected = [], busy = false, logoImg = null;
  var refs = [], chosen = "", MAX_REFS = 4;   // chosen: "lib:<file>" or "up:<n>" = the picture used as the post background
  var BUILTIN = [
    { file: "paws-dog-email.png", label: "Logo" }, { file: "BLUE_DOG.png", label: "Blue dog" },
    { file: "RED_DOG.png", label: "Red dog" }, { file: "GREEN_DOGS.png", label: "Green dogs" }
  ];
  var library = BUILTIN.slice();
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


  /* ----- reference pictures: upload (drag/drop) + saved library ----- */
  function mk(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function renderLib() {
    var box = $("so-lib"); box.innerHTML = "";
    library.forEach(function (it) {
      var t = mk("div", "so-tile"), b = mk("button", "pick"); b.type = "button";
      b.setAttribute("aria-pressed", chosen === "lib:" + it.file ? "true" : "false"); b.title = it.label;
      var im = mk("img"); im.alt = it.label; im.src = it.file; b.append(im);
      b.onclick = function () {
        chosen = chosen === "lib:" + it.file ? "" : "lib:" + it.file;
        renderLib(); renderRefs();
      };
      t.append(b, mk("div", "lbl", it.label)); box.append(t);
    });
  }
  function renderRefs() {
    var box = $("so-refs"); box.innerHTML = "";
    refs.forEach(function (r, i) {
      var t = mk("div", "so-tile"), w = mk("button", "pick"); w.type = "button"; w.title = r.name;
      w.setAttribute("aria-pressed", chosen === "up:" + r.id ? "true" : "false");
      var im = mk("img"); im.alt = r.name; im.src = r.url; w.append(im);
      w.onclick = function () { chosen = chosen === "up:" + r.id ? "" : "up:" + r.id; renderLib(); renderRefs(); };
      var rm = mk("button", "alt sm mini", "Remove"); rm.type = "button"; rm.onclick = function () { if (chosen === "up:" + r.id) chosen = ""; refs.splice(i, 1); renderLib(); renderRefs(); };
      t.append(w, mk("div", "lbl", r.name));
      var row = mk("div"); row.append(rm);
      if (API) {
        var sv = mk("button", "act sm mini", r.saved ? "Saved" : "Save for reuse"); sv.type = "button"; sv.disabled = !!r.saved;
        sv.title = "Keeps it in the saved pictures above so anyone on the team can reuse it. Saved pictures are public on the website's code page, so only save brand artwork, never customer photos.";
        sv.onclick = function () { saveAsset(r, sv); }; row.append(" ", sv);
      }
      t.append(row); box.append(t);
    });
  }
  function readAsImage(file) {
    return new Promise(function (ok, bad) {
      var fr = new FileReader();
      fr.onerror = function () { bad(new Error("Could not read " + file.name + ".")); };
      fr.onload = function () { loadImage(fr.result).then(function (img) { ok(img); }, function () { bad(new Error(file.name + " is not a picture the browser can open.")); }); };
      fr.readAsDataURL(file);
    });
  }
  async function addFiles(list) {
    var files = Array.prototype.slice.call(list || []), problems = [];
    for (var i = 0; i < files.length; i++) {
      var f = files[i], ext = (f.name.split(".").pop() || "").toLowerCase();
      if (["jpg", "jpeg", "png", "gif"].indexOf(ext) < 0 || !/^image\/(jpeg|png|gif)$/.test(f.type || "image/" + (ext === "jpg" ? "jpeg" : ext))) { problems.push(f.name + " is not a .jpg, .png or .gif"); continue; }
      if (f.size > 12 * 1024 * 1024) { problems.push(f.name + " is over 12 MB"); continue; }
      if (refs.length >= MAX_REFS) { problems.push("only " + MAX_REFS + " pictures at a time"); break; }
      try {
        var img = await readAsImage(f), sc = Math.min(1, 2000 / Math.max(img.width, img.height));
        var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(img.width * sc)); c.height = Math.max(1, Math.round(img.height * sc));
        var cx = c.getContext("2d"), keepAlpha = ext === "png" || ext === "gif", mime = keepAlpha ? "image/png" : "image/jpeg";
        if (!keepAlpha) { cx.fillStyle = "#fff"; cx.fillRect(0, 0, c.width, c.height); }
        cx.drawImage(img, 0, 0, c.width, c.height);
        var url = c.toDataURL(mime, 0.88);
        var rid = String(Date.now()) + refs.length; refs.push({ id: rid, name: f.name.replace(/\.[^.]+$/, "").slice(0, 40) || "picture", mime: mime, data: url.split(",")[1], url: url, saved: false }); chosen = "up:" + rid;
      } catch (e) { problems.push(e.message); }
    }
    renderLib(); renderRefs();
    say(problems.length ? "Skipped: " + problems.join("; ") + "." : "", problems.length > 0);
  }
  async function saveAsset(r, btn) {
    btn.disabled = true; btn.textContent = "Saving…";
    try {
      var j = await call({ action: "saveAsset", name: r.name, mime: r.mime, imageBase64: r.data });
      r.saved = true; library.push({ file: j.file, label: j.label || r.name }); if (chosen === "up:" + r.id) chosen = "lib:" + j.file;
      renderLib(); renderRefs(); say("Saved. It now shows in the saved pictures for everyone (it can take a minute to appear on other devices).");
    } catch (e) { btn.disabled = false; btn.textContent = "Save for reuse"; say(e.message || "Could not save it.", true); }
  }
  async function loadLibrary() {
    try {
      var res = await fetch("brand/library/library.json?t=" + Date.now(), { cache: "no-store" });
      if (!res.ok) return;
      var arr = await res.json();
      (arr || []).forEach(function (it) { if (it && /^brand\/library\/[a-z0-9-]+\.(png|jpg)$/.test(it.file || "") && !library.some(function (l) { return l.file === it.file; })) library.push({ file: it.file, label: String(it.label || "Saved").slice(0, 40) }); });
    } catch (e) { /* no saved pictures yet */ }
    renderLib();
  }
  (function wireDrop() {
    var dz = $("so-drop"), inp = $("so-file");
    dz.onclick = function () { inp.click(); };
    dz.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inp.click(); } };
    inp.onchange = function () { addFiles(inp.files); inp.value = ""; };
    ["dragenter", "dragover"].forEach(function (n) { dz.addEventListener(n, function (e) { e.preventDefault(); dz.classList.add("over"); }); });
    ["dragleave", "drop"].forEach(function (n) { dz.addEventListener(n, function (e) { e.preventDefault(); dz.classList.remove("over"); }); });
    dz.addEventListener("drop", function (e) { addFiles(e.dataTransfer && e.dataTransfer.files); });
    // a miss-drop elsewhere on the page should not navigate away to the picture
    ["dragover", "drop"].forEach(function (n) { $("p-social").addEventListener(n, function (e) { if (e.target !== dz && !dz.contains(e.target)) e.preventDefault(); }); });
  })();
  renderLib(); renderRefs(); loadLibrary();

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

  function draw() {
    if (!cur || !cur.bg) return;
    var fmt = $("so-format").value, W = SIZES[fmt][0], H = SIZES[fmt][1];
    var c = $("so-canvas"), ctx = c.getContext("2d");
    c.width = W; c.height = H;
    // artwork, cover-fit
    var bg = cur.bg, s = Math.max(W / bg.width, H / bg.height), bw = bg.width * s, bh = bg.height * s;
    ctx.drawImage(bg, (W - bw) / 2, (H - bh) / 2, bw, bh);

    var pad = 56, top = fmt === "story" ? 150 : 56, boxW = W - pad * 2;
    // headline + subline on a deep purple card
    var head = fitText(ctx, $("so-head").value.trim().toUpperCase(), BRAND.display, 900, boxW - 80, 2, 104, 56);
    var sub = $("so-sub").value.trim() ? fitText(ctx, $("so-sub").value.trim(), BRAND.body, 700, boxW - 80, 2, 46, 30) : null;
    var lh = head.size * 1.02, sh = sub ? sub.size * 1.2 : 0;
    var boxH = 44 + head.lines.length * lh + (sub ? 18 + sub.lines.length * sh : 0) + 36;
    ctx.save(); ctx.globalAlpha = 0.92; ctx.fillStyle = BRAND.deep; roundRect(ctx, pad, top, boxW, boxH, 36); ctx.fill(); ctx.restore();
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    var y = top + 44;
    ctx.fillStyle = BRAND.white; ctx.font = "900 " + head.size + "px " + BRAND.display;
    head.lines.forEach(function (l) { ctx.fillText(l, W / 2, y); y += lh; });
    if (sub) { y += 18; ctx.fillStyle = BRAND.sun; ctx.font = "700 " + sub.size + "px " + BRAND.body; sub.lines.forEach(function (l) { ctx.fillText(l, W / 2, y); y += sh; }); }

    // logo badge, bottom centre
    var bH = 112, bottom = fmt === "story" ? 200 : 48;
    ctx.font = "800 46px " + BRAND.display;
    var tw = ctx.measureText(BRAND.site).width, bW = 24 + 88 + 18 + tw + 34, bx = (W - bW) / 2, by = H - bottom - bH;
    ctx.fillStyle = BRAND.white; roundRect(ctx, bx, by, bW, bH, bH / 2); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = BRAND.sun; ctx.stroke();
    if (logoImg) ctx.drawImage(logoImg, bx + 24, by + 12, 88, 88);
    ctx.fillStyle = BRAND.deep; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(BRAND.site, bx + 24 + 88 + 18, by + bH / 2 + 3);
  }

  function fullCaption() { return $("so-cap").value.trim(); }

  /* ----- actions ----- */
  async function generate() {
    if (busy) return;
    var topic = $("so-topic").value.trim();
    if (!topic) { say("Type a topic first, for example “Holiday grooming special”.", true); $("so-topic").focus(); return; }
    var bgSrc = chosen.indexOf("lib:") === 0 ? chosen.slice(4) : (refs.filter(function (r) { return chosen === "up:" + r.id; })[0] || {}).url || "";
    var useAI = !bgSrc && cfg.SOCIAL_AI_ART === true;
    if (!bgSrc && !useAI) { say("Choose a picture first: tap a saved one, or drag your own into the box. (Make it free in the Gemini app, then drop it in.)", true); return; }
    setBusy(true); $("so-review").classList.add("hidden");
    say(rejected.length ? "Scrapped. Making a different version… (about 30 seconds)" : "Making your post… (about 30 seconds)");
    try {
      var j = await call({ action: "generate", topic: topic, notes: $("so-notes").value.trim(), format: $("so-format").value, avoid: rejected, useAI: useAI });
      await fontsReady();
      if (!logoImg) { try { logoImg = await loadImage(BRAND.logo); } catch (e) { logoImg = null; } }
      var bg = await loadImage(bgSrc || ("data:" + (j.imageMime || "image/png") + ";base64," + j.imageBase64));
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
        caption: fullCaption(), headline: $("so-head").value.trim(), subline: $("so-sub").value.trim(),
        topic: $("so-topic").value.trim(), format: $("so-format").value, publishAt: when,
        instagram: $("so-ig").checked, facebook: $("so-fb").checked
      });
      $("so-review").classList.add("hidden"); cur = null; rejected = [];
      $("so-topic").value = ""; $("so-notes").value = ""; $("so-when").value = "";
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

  $("so-go").onclick = function () { rejected = []; generate(); };
  $("so-yes").onclick = approve;
  $("so-no").onclick = decline;
  ["so-head", "so-sub"].forEach(function (id) { $(id).addEventListener("input", draw); });
  $("so-format").addEventListener("change", function () { if (cur) draw(); });
  if (!API) say("Not switched on yet: an admin needs to finish SOCIAL-SETUP.md (add SOCIAL_API to pnp-config.js).", true);
})();
