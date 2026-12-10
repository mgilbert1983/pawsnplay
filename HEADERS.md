# Paws n' Play named headers

Page-top banners you can place on any page by name.

| Name | What it is | File |
|------|-----------|------|
| `HEADER001` | The original "Now Open!" hero: parallax banner with two animated party poppers. **Archived** 2026-12-10. | `pnp-header001.js` |
| `HEADER002` | Six full-width banners that glide left to right, each with a floating sticker. **Live on the home page.** | `pnp-headers.js` |

## Put one on a page

    <div data-pnp-header="HEADER002"></div>
    <script src="pnp-headers.js"></script>
    <script src="pnp-header001.js"></script>   <!-- only if you use HEADER001 -->

Swap the name to `HEADER001` to bring the old hero back anywhere (it needs the page's normal fonts; its background picture loads from the web).

## Change a HEADER002 banner

Open `pnp-headers.js` and edit the `SLIDES` list at the top. Each banner has: `img` (background picture), `title`, `sub` (small line), `link` (where a click goes), `sticker` (`bone`, `paw`, `ball`, `heart`, or your own PNG file), `pos` (`left` or `right`), `size`, `turn` (tilt in degrees) and `bg` (placeholder colour, only used while there is no `img`).

Recommended banner picture size: 2400 x 1000 pixels, keep faces and words away from the left and right edges (the arrows sit there). Stickers work best as PNGs with a see-through background; they get a white sticker edge automatically.

## How it behaves

- Banners glide left to right with a slow-in, slow-out ease. Stickers travel slightly faster than the banner and settle with a small bounce.
- Sticker parallax: as the page scrolls, each sticker moves up or down by at most 10% of the banner height, so it stays pinned to its banner.
- Rotates every 6.5 seconds. It pauses on hover, keyboard focus, when off screen, in a hidden tab, or with the pause button. The active dot fills as a timer.
- Arrows, dots, keyboard arrow keys and swiping all work. "Reduce motion" turns off sliding and auto rotation.
- Settings at the top of the file: `SECONDS`, `SLIDE_MS`, and `FLOW` (`1` = left to right, `-1` = the usual right to left).
