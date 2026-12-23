# Yathish Poojary — Portfolio

Personal portfolio website hosted on GitHub Pages at [yathishpoojary1998.github.io](https://yathishpoojary1998.github.io/).

No build step required — pure static HTML, CSS, and vanilla JavaScript.

## Structure

- `index.html` — Semantic markup, Open Graph / Twitter Card metadata, and JSON-LD `Person` schema.
- `styles.css` — Design tokens, light/dark theme support, responsive layout, and reduced-motion styles.
- `app.js` — Interactive features:
  - Kannada Sandhi splitter demo (click, toggle, prev/next, keyboard arrows, transliteration & rules)
  - Translation benchmark switcher (`BLEU`, `ChrF`, `COMET`)
  - Live project search (`/` shortcut), dynamic category counts, and empty state
  - Publication year filter (`All`, `2026`, `2025`)
  - Accurate day-aware experience duration counter
  - Scroll progress bar, `IntersectionObserver` scroll-spy, and animated gain bars
  - One-click copy (email & patent number), clickable `Phone` link (without displaying digits), and dark/light theme toggle
- `img/` — Optimized portrait (`profile.jpg`), favicons (`favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`), and Open Graph card (`og-image.jpg`).
- `site.webmanifest`, `robots.txt`, `sitemap.xml` — Web app manifest and SEO files.

## Local Preview

Serve the folder with any static server, e.g.:

```bash
npx serve .
```

Or open `index.html` directly in a browser.

## Deployment

Hosted automatically by GitHub Pages from the repository's default branch (`main`).
