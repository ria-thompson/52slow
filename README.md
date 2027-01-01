# 52slow

A personal journal documenting one creative endeavor a week for 52 weeks, beginning January 1, 2027. The archive can be viewed as a grid, by month, by season, or as a timeline.

## Run locally

The site uses plain HTML, CSS and JavaScript. No runtime dependencies, framework, API key or build step are required.

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. A local HTTP server is needed to load the project data reliably.

## Source map

- `index.html` — archive markup and canonical read-me content.
- `week.html` — standalone weekly project page, generated from `index.html` to avoid inconsistent copy.
- `style.css` — design tokens, components, responsive layout and reduced-motion styles.
- `calendar.js` — project dates, availability, all four layouts, and shuffle ordering; pure functions with no DOM dependencies.
- `script.js` — tile rendering, transitions, read-me interaction and project navigation.
- `ticker.js` — a single time-based motion clock for the footer, including resizing, visibility changes and reduced motion.
- `logo.svg` / `logo-mobile.svg` — desktop and filter-free mobile engraved wordmarks.
- `projects.json` — weekly project content.

## Add a project

Add an entry under its week number in `projects.json`. Images can be local paths or URLs.

```json
{
  "1": {
    "title": "Project title",
    "description": "What I made or learned.",
    "madeWith": "Materials, tools or place",
    "image": "images/week-01.webp",
    "details": ["images/week-01-detail.webp"]
  }
}
```

The current week animates between grey and blue until a project is added; future weeks still respond to the archive's shape interactions but cannot navigate. The archive remains usable if the project data has no entries.

## Editing and checking changes

Edit the read-me in `index.html`, then run `npm run sync` to update the static week page. Run `npm test` before committing; the tests check page synchronization, date boundaries, layout geometry, shuffle groups, ticker speed and suspension. Node.js 18 or later is enough, with no packages to install.

For a visual check, use a phone and a desktop viewport: switch every archive view, shuffle and restore order, open and close the read-me, then test the footer on a fresh visit and after backgrounding the page. Check the mobile logo on iOS Safari specifically. Keep the CSS/JS URL versions in both pages in sync when changing assets (the sync command handles the second page).
