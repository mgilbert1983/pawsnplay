# Paws n' Play named headers

Page-top banners you can place on any page by name.

| Name | What it is | File |
|------|-----------|------|
| `HEADER001` | The original "Now Open!" hero: parallax banner with two animated party poppers. **Archived** 2026-12-10. | `pnp-header001.js` |
| `HEADER002` | Five full-width banners (waiver, coffee referral, Uber Eats, no booking needed, no dog? no problem) that glide left to right, each with a floating sticker. **Live on the home page.** | `pnp-headers.js` |

## Put one on a page

    <div data-pnp-header="HEADER002"></div>
    <script src="pnp-headers.js"></script>
    <script src="pnp-header001.js"></script>   <!-- only if you use HEADER001 -->

Swap the name to `HEADER001` to bring the old hero back anywhere (it needs the page's normal fonts; its background picture loads from the web).

## Change a HEADER002 banner

Open `pnp-headers.js` and edit the `SLIDES` list at the top. Each banner has: `img` (background picture), `title`, `sub` (small line), `link` (where a click goes), `sticker` (`bone`, `paw`, `ball`, `heart`, `clipboard`, `bag`, `tickets`, or your own PNG file), `pos` (`left` or `right`), `size`, `turn` (tilt in degrees) and `bg` (`pink`, `purple`, `light`, `deep`, `sky`; only used while there is no `img`) and `frame` (dashed replace-me frame).

Recommended banner picture size: 2400 x 1000 pixels, keep faces and words away from the left and right edges (the arrows sit there). Stickers work best as PNGs with a see-through background; they get a white sticker edge automatically.

## How it behaves

- Never stops: each banner rests for 1.5 seconds so it can be read, then the next glides in from the left with a quick ease-in and ease-out (about 0.85 seconds), over and over. Hovering does not pause it. It only waits while it is off screen or the browser tab is hidden.
- Stickers travel slightly faster than their banner and settle with a small bounce. They carry a white sticker edge and a tight, soft drop shadow.
- Sticker parallax: as the page scrolls, each sticker moves up or down by at most 10% of the banner height, so it stays pinned to its banner.
- Controls: just two thin flattened chevrons at the edges (no circles, no outlines, no dots). Keyboard arrow keys and swiping work too.
- People whose device is set to "reduce motion" get banners that change only when they use the arrows.
- Settings at the top of `pnp-headers.js`: `HOLD_SECONDS`, `SLIDE_MS`, `EASE`, and `FLOW` (`1` = left to right, `-1` = the usual right to left).
