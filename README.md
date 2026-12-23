# longroadsoftware.com

The company site of Long Road Software LLC, served by GitHub Pages from `main` (custom domain in `CNAME`).

Plain static files, no build step (`.nojekyll`):

- `index.html` and `404.html` (GitHub Pages serves `404.html` for missing pages; it is `noindex`)
- `site.css`, `favicon.svg`
- `theme.js`, the light/dark switch in the menu; the site follows the computer's setting until a visitor presses it, and the choice stays in that browser only
- Menu item **Updates** (on every page) links straight to https://mediaflowswift.com/changes/, the release list generated from the MediaFlowSwift CHANGELOG; there is no separate updates page here
- `robots.txt`, `sitemap.xml` and `llms.txt` for search engines and assistants; update `lastmod` in `sitemap.xml` when a page changes
- `images/og-image.png` (1200×630, the preview shown when the site is shared) and `images/logo.png`, drawn by `tools/make_images.swift`
- `images/mediaflowswift-icon.png`, taken from MediaFlowSwift's app icon
- `about/` and `faq/`, the About and FAQ pages. The menu on every page links to both, except the Proof Copy checkout pages (`proof-copy/key.html`, `proof-copy/thanks.html`) and `proof-copy/privacy/`, which still point at `/#about` because changes there are held for Hermes. The footers of `/`, `/about/` and `/faq/` link to them too
- `tools/pages-path-test.mjs` walks a visitor's path through `/`, `/about/` and `/faq/`: menu and footer clicks, every link to its final answer, the sitemap and `llms.txt`. It also checks every other page's menu links to `/about/` and `/faq/`, and that the FAQ's search-engine answers match the page word for word. Run `node tools/pages-path-test.mjs` (add `--offline` to skip links off this site) after changing those pages or their links

The other registered names (`.net`, `.info`, `.store`) forward to `https://longroadsoftware.com/` at the registrar.
