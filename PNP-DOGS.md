# Paws n' Play named dog badges

A pink circle with a dog masked inside it and a gentle scroll parallax. Reusable anywhere on the site.

| Name | What it is |
|------|------------|
| `orange` | Orange Poodle |
| `purple` | Purple Poodle |
| `green` | Green Pup (St. Bernard) |
| `yellow` | Yellow Spotted Dog |

## Use it

Add the script once to a page: `<script src="pnp-dogs.js?v=5"></script>`

Then put this wherever the dog should appear:

    <span data-pnp-dog="orange"></span>
    <span data-pnp-dog="purple" data-size="90" data-bg="white"></span>

Options (all optional): `data-size` (circle width in px), `data-bg` (`pink`, `white`, `purple` or any CSS colour), `data-parallax` (`0` off, `1` normal, `2` stronger).

Parallax is switched off automatically for people who have "reduce motion" turned on.

Files: `pnp-dogs.js`, `pet-orange.png`, `pet-purple.png`, `pet-green.png`, `pet-yellow.png`. Used today on the homepage referral band (yellow) and the Staff Area Today page (orange in the greeting bar, purple in "See another week").

Framing: each dog is auto-fitted so it sits fully inside the circle at rest (centred on its visual centre). Parallax: the dog glides up and down and tilts slightly with scroll, against the scroll direction (it trails the page), and everything eases toward the scroll position so it stays smooth.
