# Blendy — real fruit smoothies

A four-flavour smoothie site built around an animated hero. Each flavour has its own
product page with ingredients, tasting notes, nutrition and reviews.

## Pages

| Page | What's on it |
| --- | --- |
| `index.html` | Animated hero, flavour line-up, story, label, reviews, newsletter, footer |
| `berry.html` | Berry — blueberry / raspberry / blackberry |
| `kiwi.html` | Kiwi — kiwi / green apple / lime / green tea |
| `banana.html` | Banana — banana / natural yogurt / honey |
| `strawberry.html` | Strawberry — strawberry / banana / apple |

## Run locally

No build step. Serve the folder over HTTP so the fonts and relative links behave:

```sh
npx serve .
```

Opening `index.html` directly also works, but a local server is closer to production.

## How it's built

- Plain HTML, CSS and JavaScript — no framework.
- `assets/site.css` holds the design tokens and every section style.
- `assets/site.js` holds the flavour artwork crops, bag drawer, quantity steppers,
  scroll reveals, newsletter and review form behaviour.
- Fonts are self-hosted in `assets/fonts` (Poppins 500/600/700, Baloo 2 800).
- Fruit and bottle artwork comes from four 2048² master sheets, cropped in the browser
  with `background-position`/`background-size` so no image slicing is needed.
- The bag is stored in `localStorage` under `blendy-bag-v1` (demo checkout only).
- Motion respects `prefers-reduced-motion` everywhere except the hero, which is the
  centrepiece and animates by design.

Deployed with [Vercel](https://vercel.com).
