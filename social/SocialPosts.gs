/**
 * PAWS N' PLAY: Social post maker (Google Apps Script web app)
 *
 * What it does
 *   action "generate": asks Gemini for a headline, caption and artwork for a topic.
 *   action "approve":  saves the finished (branded) image and caption into the
 *                      GitHub repo at posts/<date-time-slug>/. A GitHub Action then
 *                      publishes it to Instagram and Facebook.
 *
 * Only signed-in Paws n' Play admins can use it: every request carries the
 * person's Supabase sign-in token, which is checked here.
 *
 * Settings live in Project Settings > Script properties (never in this file):
 *   GEMINI_API_KEY      required  from Google AI Studio
 *   GITHUB_TOKEN        required  fine-grained token, this repo only, Contents: read and write
 *   SUPABASE_URL        required  same as pnp-config.js
 *   SUPABASE_ANON_KEY   required  same as pnp-config.js (the public key)
 *   GITHUB_REPO         optional  default mgilbert1983/pawsnplay
 *   GITHUB_BRANCH       optional  default main
 *   ALLOWED_ROLES       optional  default admin   (comma list, e.g. admin,staff)
 *   GEMINI_TEXT_MODEL   optional  default gemini-flash-latest
 *   GEMINI_IMAGE_MODEL  optional  default gemini-3.1-flash-image
 *   SITE_URL            optional  default https://pawsnplay.ca  (used to fetch the style reference dogs)
 *
 * Deploy: Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone.
 * Paste the /exec address into pnp-config.js as SOCIAL_API.
 */

var BRAND = {
  name: "Paws n' Play",
  city: "Vancouver",
  address: "261 Keefer Street, Vancouver",
  website: "pawsnplay.ca",
  services: "dog café (coffee for people, treats and an off-leash play gym for dogs), dog grooming, dog walking, birthday parties, and a dog shop",
  colours: "lavender purple #7b68ee, deep purple #5b47cf, soft pink #fad4fc, sunshine yellow #ffd23f, and white",
  voice: "warm, playful, upbeat and local; light dog puns are welcome but never more than one per caption",
  styleRefs: ["BLUE_DOG.png", "RED_DOG.png", "GREEN_DOGS.png", "paws-dog-email.png"]
};

function doGet() { return json_({ ok: true, service: "pnp-social" }); }

function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var user = verifyUser_(body.token);
    if (body.action === "generate") return json_(generate_(body));
    if (body.action === "approve") return json_(approve_(body, user));
    return json_({ ok: false, error: "Unknown action." });
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  }
}

/* ---------------- sign-in check ---------------- */
function verifyUser_(token) {
  if (!token) throw new Error("You are signed out. Please sign in again.");
  var url = prop_("SUPABASE_URL", true).replace(/\/+$/, ""), key = prop_("SUPABASE_ANON_KEY", true);
  var h = { apikey: key, Authorization: "Bearer " + token };
  var u = UrlFetchApp.fetch(url + "/auth/v1/user", { headers: h, muteHttpExceptions: true });
  if (u.getResponseCode() !== 200) throw new Error("Your sign-in has expired. Please sign in again.");
  var user = JSON.parse(u.getContentText());
  var r = UrlFetchApp.fetch(url + "/rest/v1/profiles?select=role&id=eq." + encodeURIComponent(user.id), { headers: h, muteHttpExceptions: true });
  var rows = r.getResponseCode() === 200 ? JSON.parse(r.getContentText()) : [];
  var role = rows[0] && rows[0].role;
  var allowed = String(prop_("ALLOWED_ROLES") || "admin").split(",").map(function (s) { return s.trim(); });
  if (allowed.indexOf(role) < 0) throw new Error("Only an admin can make social posts.");
  return { id: user.id, email: user.email, role: role };
}

/* ---------------- generate ---------------- */
function generate_(b) {
  var topic = clip_(b.topic, 400), notes = clip_(b.notes, 400);
  if (!topic) throw new Error("Type a topic first.");
  var avoid = (b.avoid || []).slice(-6).map(function (x) { return clip_(x, 200); });
  var refs = cleanRefs_(b.refs), mode = b.refMode === "keep" ? "keep" : "inspire";
  var copy = writeCopy_(topic, notes, avoid, refs);
  var art = makeArt_(copy.scene, b.format || "portrait", refs, mode);
  return {
    ok: true,
    headline: copy.headline, subline: copy.subline,
    caption: copy.caption, hashtags: copy.hashtags,
    scene: copy.scene, imageBase64: art.data, imageMime: art.mime
  };
}

function writeCopy_(topic, notes, avoid, refs) {
  var prompt = [
    "You write social media posts for " + BRAND.name + ", a business in " + BRAND.city + " offering: " + BRAND.services + ".",
    "Address: " + BRAND.address + ". Website: " + BRAND.website + ".",
    "Brand voice: " + BRAND.voice + ".",
    "",
    "Topic from the owner: " + topic,
    notes ? "Owner's notes on what to change or include: " + notes : "",
    avoid.length ? "The owner REJECTED these earlier ideas. Take a clearly different creative angle, with a different headline and a different scene:\n- " + avoid.join("\n- ") : "",
    "",
    "Rules:",
    "- Never claim to be the first, only, best, biggest, or licensed/registered anything.",
    "- Never invent prices, discounts, dates, opening hours, phone numbers or events that are not in the topic or notes.",
    "- No health or medical promises about dogs.",
    "- Caption: 1 to 3 short sentences plus a clear call to action. Max 2 emojis.",
    "- Headline: max 6 words. Subline: max 10 words. Both go on the image.",
    "- Hashtags: 4 to 6, include #PawsNPlay and #VancouverDogs.",
    "- Scene: one paragraph describing artwork for the post. It must contain NO text, letters, numbers, signs or logos.",
    "",
    refs.length ? "The owner attached " + refs.length + " reference picture(s). Look at them and make the caption and scene fit what they show (for example the real dog, room or product)." : "",
    "Reply as JSON: {\"headline\":\"\",\"subline\":\"\",\"caption\":\"\",\"hashtags\":[\"\"],\"scene\":\"\"}"
  ].filter(String).join("\n");
  var parts = [{ text: prompt }];
  refs.forEach(function (r) { parts.push({ inlineData: r }); });
  var res = gemini_(prop_("GEMINI_TEXT_MODEL") || "gemini-flash-latest", {
    contents: [{ role: "user", parts: parts }],
    generationConfig: { temperature: 1.1, responseMimeType: "application/json" }
  });
  var text = partsOf_(res).filter(function (p) { return p.text; }).map(function (p) { return p.text; }).join("");
  var j;
  try { j = JSON.parse(text.replace(/^```(json)?|```$/g, "").trim()); } catch (e) { throw new Error("Gemini sent back an unreadable caption. Press Generate again."); }
  var tags = (j.hashtags || []).map(function (t) { t = String(t).replace(/\s+/g, ""); return t.charAt(0) === "#" ? t : "#" + t; });
  return {
    headline: clip_(j.headline, 60), subline: clip_(j.subline, 90),
    caption: clip_(j.caption, 1200), hashtags: tags.slice(0, 8), scene: clip_(j.scene, 900)
  };
}

function makeArt_(scene, format, refs, mode) {
  refs = refs || [];
  var ratio = { square: "1:1", portrait: "3:4", story: "9:16" }[format] || "3:4";
  var how = !refs.length
    ? "The attached pictures are the brand's own dog illustrations: use them as a guide for the brand's look and colours, while taking creative liberties with the scene."
    : mode === "keep"
      ? "The FIRST attached picture is the owner's real photo. Keep its main subject (the dog, person, room or product) recognisable and true to life: do not change breeds, faces, markings or products. Improve and restyle the lighting, background and mood to fit the brand palette. Any further attached pictures are extra references."
      : "The first " + refs.length + " attached picture(s) are the owner's references. Use what they show (subjects, setting, products) as inspiration for new artwork, taking creative liberties. If a real dog is shown, keep its breed and colouring.";
  var parts = [{ text: [
    "Create advertising artwork for a playful dog café brand.",
    "Scene: " + scene,
    "Colour palette to lean on: " + BRAND.colours + ".",
    "Style: bright, friendly, clean, high quality. " + how,
    "Composition: aspect ratio " + ratio + ". Keep the top fifth and the bottom sixth calm and uncluttered, because a headline and a logo will be placed there later.",
    "IMPORTANT: absolutely no text, letters, numbers, words, watermarks, signs or logos anywhere in the image."
  ].join("\n") }];
  refs.forEach(function (r) { parts.push({ inlineData: r }); });
  if (!refs.length) styleRefs_().forEach(function (r) { parts.push({ inlineData: r }); });
  var res = gemini_(prop_("GEMINI_IMAGE_MODEL") || "gemini-3.1-flash-image", {
    contents: [{ role: "user", parts: parts }],
    generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: ratio } }
  });
  var img = partsOf_(res).filter(function (p) { return p.inlineData && p.inlineData.data; })[0];
  if (!img) throw new Error("Gemini did not return a picture this time. Press Generate again.");
  return { data: img.inlineData.data, mime: img.inlineData.mimeType || "image/png" };
}

/* owner's uploaded reference pictures: max 3, JPEG/PNG/WEBP, about 1.5 MB each */
function cleanRefs_(list) {
  return (Array.isArray(list) ? list : []).slice(0, 3).filter(function (r) {
    return r && /^image\/(jpeg|png|webp)$/.test(r.mime) && typeof r.data === "string" && r.data.length < 2e6 && /^[A-Za-z0-9+\/=]+$/.test(r.data);
  }).map(function (r) { return { mimeType: r.mime, data: r.data }; });
}

/* one or two of the brand's dog drawings, picked at random, as a style guide */
function styleRefs_() {
  var site = (prop_("SITE_URL") || "https://pawsnplay.ca").replace(/\/+$/, "");
  var list = BRAND.styleRefs.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 2), out = [];
  list.forEach(function (f) {
    try {
      var r = UrlFetchApp.fetch(site + "/" + f, { muteHttpExceptions: true });
      if (r.getResponseCode() === 200) out.push({ mimeType: "image/png", data: Utilities.base64Encode(r.getBlob().getBytes()) });
    } catch (e) { /* the picture is only a guide; carry on without it */ }
  });
  return out;
}

function gemini_(model, payload) {
  var url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
  var r = UrlFetchApp.fetch(url, {
    method: "post", contentType: "application/json", muteHttpExceptions: true,
    headers: { "x-goog-api-key": prop_("GEMINI_API_KEY", true) },
    payload: JSON.stringify(payload)
  });
  var j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) { /* handled below */ }
  if (r.getResponseCode() !== 200) {
    var msg = (j.error && j.error.message) || ("HTTP " + r.getResponseCode());
    throw new Error("Gemini refused the request (" + model + "): " + msg);
  }
  return j;
}
function partsOf_(res) { return (res.candidates && res.candidates[0] && res.candidates[0].content && res.candidates[0].content.parts) || []; }

/* ---------------- approve: save to GitHub ---------------- */
function approve_(b, user) {
  var img = String(b.imageJpegBase64 || "").replace(/^data:image\/jpeg;base64,/, "");
  if (!img) throw new Error("No finished picture was sent.");
  if (img.length > 11 * 1024 * 1024) throw new Error("The picture is too large.");
  var caption = clip_(b.caption, 2200);
  if (!caption) throw new Error("The caption is empty.");
  var now = new Date();
  var stamp = Utilities.formatDate(now, "America/Vancouver", "yyyy-MM-dd-HHmm");
  var slug = String(b.headline || b.topic || "post").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "post";
  var folder = "posts/" + stamp + "-" + slug;
  var publishAt = b.publishAt ? new Date(b.publishAt) : now;
  if (isNaN(publishAt.getTime())) publishAt = now;
  var post = {
    topic: clip_(b.topic, 400), headline: clip_(b.headline, 60), subline: clip_(b.subline, 90),
    caption: caption, format: b.format || "square", image: "image.jpg", sizes: { square: "image.jpg" },
    platforms: { instagram: b.instagram !== false, facebook: b.facebook !== false },
    approvedBy: user.email, approvedAt: now.toISOString(), publishAt: publishAt.toISOString()
  };
  // pictures first, post.json last: the publisher only wakes up for post.json
  putFile_(folder + "/image.jpg", img, "Social post image: " + post.headline);
  var EXTRA = { portrait: "image-portrait.jpg", highlight: "image-highlight.jpg" };   // only these names are accepted
  (Array.isArray(b.extraImages) ? b.extraImages : []).slice(0, 4).forEach(function (x) {
    var name = x && EXTRA[x.size], data = String((x && x.data) || "").replace(/^data:image\/jpeg;base64,/, "");
    if (!name || !data || data.length > 11 * 1024 * 1024 || !/^[A-Za-z0-9+\/=]+$/.test(data)) return;
    putFile_(folder + "/" + name, data, "Social post image (" + x.size + "): " + post.headline);
    post.sizes[x.size] = name;
  });
  putFile_(folder + "/post.json", Utilities.base64Encode(JSON.stringify(post, null, 2) + "\n", Utilities.Charset.UTF_8), "Approved social post: " + post.headline);
  var repo = prop_("GITHUB_REPO") || "mgilbert1983/pawsnplay", branch = prop_("GITHUB_BRANCH") || "main";
  return { ok: true, folder: folder, url: "https://github.com/" + repo + "/tree/" + branch + "/" + folder };
}

function putFile_(path, base64, message) {
  var repo = prop_("GITHUB_REPO") || "mgilbert1983/pawsnplay", branch = prop_("GITHUB_BRANCH") || "main";
  var r = UrlFetchApp.fetch("https://api.github.com/repos/" + repo + "/contents/" + path.split("/").map(encodeURIComponent).join("/"), {
    method: "put", contentType: "application/json", muteHttpExceptions: true,
    headers: { Authorization: "Bearer " + prop_("GITHUB_TOKEN", true), Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
    payload: JSON.stringify({ message: message, content: base64, branch: branch })
  });
  if (r.getResponseCode() !== 201 && r.getResponseCode() !== 200) {
    var j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) { /* ignore */ }
    throw new Error("GitHub would not save the post (" + r.getResponseCode() + "): " + (j.message || "check GITHUB_TOKEN"));
  }
}

/* ---------------- helpers ---------------- */
function prop_(name, required) {
  var v = PropertiesService.getScriptProperties().getProperty(name);
  if (required && !v) throw new Error("Setup is not finished: the Script property " + name + " is missing.");
  return v;
}
function clip_(s, n) { return String(s == null ? "" : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
