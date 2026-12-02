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
    setBusy(true); $("so-review").classList.add("hidden");
    say(rejected.length ? "Scrapped. Making a different version… (about 30 seconds)" : "Making your post… (about 30 seconds)");
    try {
      var j = await call({ action: "generate", topic: topic, notes: $("so-notes").value.trim(), format: $("so-format").value, avoid: rejected });
      await fontsReady();
      if (!logoImg) { try { logoImg = await loadImage(BRAND.logo); } catch (e) { logoImg = null; } }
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
