// PAWS N' PLAY: publish approved posts from posts/<folder>/ to Instagram and Facebook.
// Run by .github/workflows/publish-social.yml. Node 20+, no packages needed.
//
// A post is published once: afterwards a published.json is written next to it.
// Posts approved more than STALE_HOURS before Meta was ready are marked "skipped",
// so test posts never flood the accounts the day Meta is switched on.
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const env = process.env;
const GRAPH = `https://graph.facebook.com/${env.META_GRAPH_VERSION || "v23.0"}`;
const PAGE_ID = env.META_PAGE_ID, PAGE_TOKEN = env.META_PAGE_TOKEN, IG_ID = env.META_IG_USER_ID;
const REPO = env.GITHUB_REPOSITORY, SHA = env.GITHUB_SHA;
const STALE_HOURS = Number(env.STALE_HOURS || 48);
const DRY = env.DRY_RUN === "true";

if (!PAGE_TOKEN || (!PAGE_ID && !IG_ID)) {
  console.log("::notice::Meta is not set up yet (META_PAGE_TOKEN plus META_PAGE_ID and/or META_IG_USER_ID). Nothing was published. See SOCIAL-SETUP.md.");
  process.exit(0);
}

async function graph(path, params) {
  const body = new URLSearchParams({ ...params, access_token: PAGE_TOKEN });
  const res = await fetch(`${GRAPH}/${path}`, { method: "POST", body });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.error) throw new Error(`${path}: ${(j.error && j.error.message) || res.status}`);
  return j;
}
async function graphGet(path, fields) {
  const res = await fetch(`${GRAPH}/${path}?fields=${fields}&access_token=${encodeURIComponent(PAGE_TOKEN)}`);
  return res.json();
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function toInstagram(imageUrl, caption) {
  const c = await graph(`${IG_ID}/media`, { image_url: imageUrl, caption });
  for (let i = 0; i < 20; i++) {            // wait until Instagram has fetched the picture
    const s = await graphGet(c.id, "status_code");
    if (s.status_code === "FINISHED") break;
    if (s.status_code === "ERROR") throw new Error("Instagram could not process the picture.");
    await sleep(3000);
  }
  const p = await graph(`${IG_ID}/media_publish`, { creation_id: c.id });
  return p.id;
}
async function toFacebook(imageUrl, caption) {
  const p = await graph(`${PAGE_ID}/photos`, { url: imageUrl, message: caption, published: "true" });
  return p.post_id || p.id;
}

const root = "posts";
const folders = existsSync(root) ? readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort() : [];
let failures = 0;

for (const name of folders) {
  const dir = join(root, name), postFile = join(dir, "post.json"), doneFile = join(dir, "published.json");
  if (!existsSync(postFile) || existsSync(doneFile)) continue;
  let post;
  try { post = JSON.parse(readFileSync(postFile, "utf8")); } catch { console.log(`::warning::${dir}/post.json is not valid JSON, skipped.`); continue; }
  const due = new Date(post.publishAt || post.approvedAt || 0);
  const now = new Date();
  if (due > now) { console.log(`${name}: scheduled for ${due.toISOString()}, not yet.`); continue; }
  if (now - due > STALE_HOURS * 3600e3) {
    console.log(`${name}: older than ${STALE_HOURS}h, marked skipped.`);
    if (!DRY) writeFileSync(doneFile, JSON.stringify({ status: "skipped", reason: "stale", at: now.toISOString() }, null, 2) + "\n");
    continue;
  }
  const imageUrl = `https://raw.githubusercontent.com/${REPO}/${SHA}/${dir}/${post.image || "image.jpg"}`;
  const result = { status: "published", at: now.toISOString(), instagram: null, facebook: null, errors: [] };
  const want = post.platforms || { instagram: true, facebook: true };
  console.log(`${name}: publishing ${imageUrl}`);
  if (DRY) { console.log("  (dry run)"); continue; }
  if (want.instagram !== false && IG_ID) {
    try { result.instagram = await toInstagram(imageUrl, post.caption); }
    catch (e) {
      // Instagram's API can be stricter about tall pictures than the app is: fall back to the square version
      const sq = post.sizes && post.sizes.square;
      if (sq) {
        try { result.instagram = await toInstagram(`https://raw.githubusercontent.com/${REPO}/${SHA}/${dir}/${sq}`, post.caption); result.instagramUsed = "square"; }
        catch (e2) { result.errors.push(`instagram: ${e.message}; square: ${e2.message}`); }
      } else result.errors.push(`instagram: ${e.message}`);
    }
  }
  if (want.facebook !== false && PAGE_ID) { try { result.facebook = await toFacebook(imageUrl, post.caption); } catch (e) { result.errors.push(`facebook: ${e.message}`); } }
  if (result.errors.length && !result.instagram && !result.facebook) {
    failures++; console.log(`::error::${name}: ${result.errors.join("; ")}`);   // nothing went out: leave it to retry next run
    continue;
  }
  if (result.errors.length) { result.status = "partial"; console.log(`::warning::${name}: ${result.errors.join("; ")}`); }
  writeFileSync(doneFile, JSON.stringify(result, null, 2) + "\n");
}
process.exit(failures ? 1 : 0);
