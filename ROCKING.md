# #rocking (scroll rock effect)

Mike's shorthand: **#rocking** = make this object rock when the page scrolls.

- Scroll **down**: the object tips one way, swings back past centre and settles.
- Scroll **up**: the same, mirrored.
- Nothing moves for visitors with "reduce motion" switched on.

## Use it anywhere
1. Make sure the page loads `pnp-rocking.js` (`<script src="pnp-rocking.js?v=1" defer></script>`).
2. Add `data-rocking` to the object (an `<svg>`, `<img>` or any block):

    <img src="..." data-rocking>
    <svg data-rocking="1.5" data-rocking-origin="50% 85%"> ... </svg>

- `data-rocking="1.5"` = strength (1 normal, 0.5 half, 2 double).
- `data-rocking-origin="50% 85%"` = the pivot point (default `50% 60%`; use a low value for things that sit on a surface, like a cup).
- Feel is set at the top of the file: `DAMP` (lower = more wobble), `STIFF`, `KICK` (how hard a scroll pushes), `MAX` (largest tilt in degrees).

Currently used on: the phone and coffee cup icons in "Before You Visit". Icon files: `assets/icons/`.

Objects added to the page later (for example the Schedule tab, which builds itself after sign-in): call `window.PNPRocking && PNPRocking.add(element)` after adding `data-rocking` to it. Also used on the guide document graphic in the Schedule tab.
