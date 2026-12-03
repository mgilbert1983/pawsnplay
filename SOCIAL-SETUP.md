# Social posts: setup

The **Social posts** tab in the Staff Area (admins only) makes Instagram and Facebook posts:

1. An admin types a topic and presses **Generate**.
2. Gemini writes the headline and caption and paints the artwork (no text in the picture).
3. The page adds the real logo, the brand colours (`#5b47cf`, `#7b68ee`, `#ffd23f`, `#fad4fc`) and the brand fonts (League Spartan, Josefin Sans).
4. **Yes** saves `image.jpg` and `post.json` into `posts/<date-time-topic>/` in this repository. **No** scraps it and makes a different version.
5. The GitHub Action **Publish social posts** sends it to Instagram and the Facebook Page, then writes `published.json` next to it.

Nothing is published without an admin pressing **Yes**.

Keys never go in this repository (it is public). They live in Apps Script's Script properties and in GitHub's secret settings.

---

## Part 1: The post maker (about 15 minutes)

### 1. Get a Gemini API key
Go to Google AI Studio (aistudio.google.com) > **Get API key** > **Create API key**. Keep it somewhere safe for step 3.
Do NOT turn on billing: the post maker only asks Gemini for the words (free tier). The picture comes from you (see below), so there is no paid image step.

### 2. Make a GitHub token that can only write to this repository
GitHub > your picture > **Settings** > **Developer settings** > **Personal access tokens** > **Fine-grained tokens** > **Generate new token**.
- Repository access: **Only select repositories** > `pawsnplay`
- Permissions: **Contents: Read and write** (nothing else)
- Expiration: up to a year. Put a reminder in your calendar to renew it.

### 3. Create the Apps Script
1. Go to script.google.com > **New project**. Name it "Paws n' Play social posts".
2. Delete what is in `Code.gs` and paste in everything from `social/SocialPosts.gs`.
3. **Project Settings** (gear) > **Script properties** > add:

| Property | Value |
| --- | --- |
| `GEMINI_API_KEY` | the key from step 1 |
| `GITHUB_TOKEN` | the token from step 2 |
| `SUPABASE_URL` | same as in `pnp-config.js` |
| `SUPABASE_ANON_KEY` | same as in `pnp-config.js` |

Optional: `ALLOWED_ROLES` (default `admin`), `GEMINI_TEXT_MODEL` (default `gemini-flash-latest`), `GEMINI_IMAGE_MODEL` (default `gemini-3.1-flash-image`). If Google renames a model, change it here and no code needs to change.

4. **Deploy** > **New deployment** > type **Web app** > Execute as **Me** > Who has access **Anyone** > **Deploy**. Approve the permissions.
5. Copy the web app address that ends in `/exec`.

### 4. Switch the tab on
In `pnp-config.js`, paste the address into `SOCIAL_API: "..."` and commit. Open the Staff Area, hard-refresh (Ctrl+Shift+R), open **Social posts** and make a test post. **Yes** saves it to `posts/`. Until Part 2 is done, nothing is published.

After you change the script later: **Deploy** > **Manage deployments** > edit > **New version**, so the address stays the same.

---

## Part 2: Publishing to Instagram and Facebook

### What has to be true first
- A real **Facebook Page** for Paws n' Play (not a personal profile in professional mode), owned by the owner.
- The Instagram account is a **Business** account and is **linked to that Page** (Instagram > Settings and activity > Account type and tools; or the Page's settings > Linked accounts).

### Get the IDs and a long-lasting Page token
1. On developers.facebook.com, the **owner** creates an app (type **Business**) and adds the **Instagram** and **Facebook Login for Business** products.
2. In **Graph API Explorer**, pick the app, request `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `instagram_basic`, `instagram_content_publish`, and generate a user token.
3. Swap it for a long-lived user token (Access Token Debugger > **Extend access token**), then call `me/accounts` with it. The `access_token` shown next to Paws n' Play is the **Page token**; a Page token made from a long-lived user token does not expire unless the password changes or access is removed.
4. Call `<page-id>?fields=instagram_business_account` to get the **Instagram user ID**.

Meta may ask for app review before automated posting is allowed. While the app is in development mode it can still post to accounts owned by people with a role on the app.

### Put them in GitHub
Repository > **Settings** > **Secrets and variables** > **Actions** > **New repository secret**:

| Secret | Value |
| --- | --- |
| `META_PAGE_ID` | the Page's ID |
| `META_IG_USER_ID` | the Instagram user ID from step 4 |
| `META_PAGE_TOKEN` | the Page token from step 3 |

Optional variable (Variables tab): `META_GRAPH_VERSION`, for example `v23.0`.

### Test
**Actions** > **Publish social posts** > **Run workflow**. Approve a new post in the Staff Area and it should appear within a few minutes. Scheduled posts go out at the next hourly run after their time.

---

## Good to know
- **Safety net:** posts approved more than 48 hours before publishing worked are marked `skipped` instead of posted, so test posts never flood the accounts.
- **Failures:** if neither platform accepted a post, it is retried on the next hourly run. GitHub emails you when a run fails.
- **Undo:** to stop a scheduled post, delete its folder in `posts/` before its time. To remove one that is already live, delete it in Instagram or Facebook.
- **Cost:** each Generate (and each No) is one Gemini text call plus one image call.
- **Brand look:** colours, fonts and the logo are set at the top of `pnp-social.js`. The facts Gemini may use (address, services, voice) are at the top of `social/SocialPosts.gs`. Gemini is told never to claim "first", "only" or "licensed", and never to invent prices, dates or hours.

---

## Reference pictures and saved pictures

In **Social posts**, under *Pictures to base it on*:
- Tap the saved pictures (logo and the dog drawings come ready-made) to tell Gemini to build the post around them.
- Drag up to 4 pictures into the dashed box, or click it to choose (.jpg, .png or .gif; a GIF uses its first frame).
- **Save for reuse** on an uploaded picture keeps it in `brand/library/` in this repository so the whole team sees it next time. This repository is public, so only save brand artwork, never customer photos.

After updating `social/SocialPosts.gs`, redeploy it: Deploy > Manage deployments > edit > New version.

### Free picture workflow (default)
Make the day's picture free in the Gemini app or Google AI Studio, download it, and drag it into the Social posts tab (or tap a saved picture). The page writes the headline and caption with Gemini's free text model and puts your picture behind them with the logo. To switch on AI-painted pictures instead (this needs a paid Google account), set `SOCIAL_AI_ART: true` in `pnp-config.js`; it is off by default.
