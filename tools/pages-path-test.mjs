/* Customer-path check for the home, About and FAQ pages (LRS-9257, review of #44). No install:
     node tools/pages-path-test.mjs             (from the repo root; follows mediaflowswift.com links live)
     node tools/pages-path-test.mjs --offline   (site links only, nothing off this repo is fetched)

   Serves the repo over HTTP the way GitHub Pages does (a folder answers with its index.html, a folder asked
   for without its slash is redirected to it, anything missing gets 404.html with a 404). Then, as a visitor:
   opens /, clicks the About and FAQ items in the menu and the footer, and checks each lands on that page
   (a 200, the right address and heading, the menu marking it as the current page). On /, /about/ and /faq/
   it follows every link to its final answer: redirects followed, a 200, and the element a #link names.
   Links to mediaflowswift.com are followed live unless --offline. Reddit links are not opened (company
   rule); the test only checks they point at r/MediaFlowSwift. Also checks the styles and scripts each page
   loads answer 200, that the "no usage data" promise on / and /about/ leads to the live
   privacy page (LRS-9728), that sitemap.xml and llms.txt list the new pages, that every other page's menu (bar
   MENU_HELD) links to them, and that the FAQ's JSON-LD answers match the visible ones word for word.
   Exit 0 = all passed. */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const ROOT = process.cwd(), SITE = "https://longroadsoftware.com";
const offline = process.argv.includes("--offline");
const PAGES = { "/": "Dependable software, starting on the Mac.", "/about/": "We make software that does one job carefully.", "/faq/": "FAQ" };
const NEW = ["/about/", "/faq/"];
// Pages whose menu still points at the old /#about anchor: checkout and legal pages, held for Hermes; their own change.
const MENU_HELD = ["proof-copy/key.html", "proof-copy/thanks.html", "proof-copy/privacy/index.html"];
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml",
  ".png": "image/png", ".txt": "text/plain", ".xml": "application/xml", ".pdf": "application/pdf" };

let pass = 0, fail = 0, skipped = 0;
const ok = (name, cond, more = "") => { if (cond) pass++; else { fail++; console.log("FAIL:", name, more); } };

// GitHub Pages, as far as these pages need it.
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  let file = path.join(ROOT, decodeURIComponent(url.pathname));
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!url.pathname.endsWith("/")) { res.writeHead(301, { Location: url.pathname + "/" + url.search }).end(); return; }
    file = path.join(file, "index.html");
  }
  if (!fs.existsSync(file)) { res.writeHead(404, { "Content-Type": "text/html" }).end(fs.readFileSync(path.join(ROOT, "404.html"))); return; }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" }).end(fs.readFileSync(file));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const LOCAL = `http://127.0.0.1:${server.address().port}`;

const decode = (s) => s.replace(/&amp;/g, "&").replace(/&mdash;/g, "—").replace(/&middot;/g, "·").replace(/&rsquo;/g, "’");
const plain = (s) => decode(s.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
const h1Of = (html) => plain((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [, ""])[1]);
const linksOf = (html) => [...html.matchAll(/<a\s[^>]*?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)]
  .map((m) => ({ tag: m[0], href: decode(m[1]), text: plain(m[2]) }));
const part = (html, tag) => (html.match(new RegExp(`<${tag}[\\s>][\\s\\S]*?</${tag}>`)) || [""])[0];
const hasId = (html, id) => new RegExp(`\\sid="${id}"`).test(html);

// Open an address the way a browser does: our own pages from the local copy, the rest live.
const cache = new Map();
async function land(href, from = "/") {
  const abs = new URL(href, SITE + from);
  const own = abs.origin === SITE;
  const fetchUrl = own ? LOCAL + abs.pathname + abs.search : abs.href;
  const key = fetchUrl.split("#")[0];
  if (!cache.has(key)) {
    cache.set(key, (async () => {
      const r = await fetch(key, { redirect: "follow", headers: { "User-Agent": "lrs-site-path-test" } });
      const url = new URL(r.url);
      return { status: r.status, path: own ? url.pathname : url.href, html: await r.text() };
    })().catch((e) => ({ status: 0, path: "", html: "", error: String(e) })));
  }
  return { ...(await cache.get(key)), hash: abs.hash.slice(1), own };
}

try {
  const pages = {};
  for (const [where, h1] of Object.entries(PAGES)) {
    const p = await land(where);
    pages[where] = p.html;
    ok(`${where}: loads`, p.status === 200 && p.path === where, `${p.status} ${p.path}`);
    ok(`${where}: heading "${h1}"`, h1Of(p.html) === h1, `"${h1Of(p.html)}"`);
    for (const m of p.html.matchAll(/<(?:link rel="stylesheet"|script) [^>]*(?:href|src)="(\/[^"]+)"/g)) {
      const a = await land(m[1], where);
      ok(`${where}: loads ${m[1]}`, a.status === 200, String(a.status));
    }
  }

  // The customer's path: from the home page, the menu and footer items to each new page, and between them.
  for (const from of Object.keys(PAGES)) {
    for (const [area, label] of [["header", "menu"], ["footer", "footer"]]) {
      for (const to of NEW) {
        const name = to === "/about/" ? "About" : "FAQ";
        const link = linksOf(part(pages[from], area)).find((l) => l.text === name);
        if (from === to && area === "footer") continue;  // a page's footer leaves out itself
        ok(`${from} ${label}: has "${name}"`, !!link);
        if (!link) continue;
        const p = await land(link.href, from);
        ok(`${from} ${label} "${name}" -> ${to}`, p.status === 200 && p.path === to && h1Of(p.html) === PAGES[to],
          `${p.status} ${p.path} "${h1Of(p.html)}"`);
        const current = linksOf(part(p.html, "header")).find((l) => l.text === name);
        ok(`${to}: menu marks "${name}" as the current page`, !!current && /aria-current="page"/.test(current.tag));
      }
    }
  }

  // Every other page's menu also has About and FAQ, pointing at the new pages.
  const htmlFiles = fs.readdirSync(ROOT, { recursive: true }).filter((f) => f.endsWith(".html") && !f.startsWith(".git"));
  for (const f of htmlFiles.filter((f) => !MENU_HELD.includes(f))) {
    const menu = linksOf(part(fs.readFileSync(path.join(ROOT, f), "utf8"), "header"));
    if (!menu.some((l) => l.text === "Updates")) continue;  // pages without the shared menu
    for (const to of NEW) {
      const name = to === "/about/" ? "About" : "FAQ";
      ok(`${f} menu: "${name}" -> ${to}`, menu.some((l) => l.text === name && l.href === to));
    }
  }

  // The FAQ's search-engine answers say word for word what the page shows.
  const ld = JSON.parse(pages["/faq/"].match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const faq = (ld["@graph"] || [ld]).find((n) => n["@type"] === "FAQPage").mainEntity;
  const shown = [...pages["/faq/"].matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map((m) => [plain(m[1]), plain(m[2])]);
  ok("faq: as many search-engine answers as answers shown", faq.length === shown.length, `${faq.length} vs ${shown.length}`);
  faq.forEach((q, i) => ok(`faq: "${q.name}" matches the page`, shown[i]?.[0] === q.name && shown[i]?.[1] === q.acceptedAnswer.text,
    JSON.stringify(shown[i])));

  // Every link on the three pages, to its final answer.
  const seen = new Set();
  for (const from of Object.keys(PAGES)) {
    for (const { href, text } of linksOf(pages[from])) {
      const label = `${from} "${text}" -> ${href}`;
      if (href.startsWith("mailto:")) { ok(label, /^mailto:[^@\s]+@[a-z0-9.-]+\.[a-z]+$/.test(href)); continue; }
      const abs = new URL(href, SITE + from);
      if (/(^|\.)reddit\.com$/.test(abs.hostname)) { ok(label, abs.href === "https://www.reddit.com/r/MediaFlowSwift/"); continue; }
      if (abs.origin !== SITE && offline) { skipped++; continue; }
      if (seen.has(abs.href)) continue;
      seen.add(abs.href);
      const p = await land(href, from);
      ok(label, p.status === 200, `${p.status} ${p.path} ${p.error || ""}`);
      if (p.hash) ok(`${label}: #${p.hash} is on the page`, hasId(p.html, p.hash));
    }
  }

  // "No account, no usage data" on / and /about/ sends the reader to the privacy page, which has to be there.
  for (const from of ["/", "/about/"]) {
    const promise = [...pages[from].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]).find((li) => li.includes("No account, no usage data.")) || "";
    const link = linksOf(promise).find((l) => l.text === "privacy page");
    ok(`${from}: the "no usage data" promise links to the privacy page`, !!link && link.href.startsWith("https://mediaflowswift.com/privacy.html"));
    if (!link || offline) continue;
    const p = await land(link.href, from);
    ok(`${from} "privacy page": lands on the live privacy page with a 200`, p.status === 200 && /<h1[^>]*>[^<]*privacy/i.test(p.html), String(p.status));
  }

  // Search engines and assistants are told about the new pages, and can fetch both files.
  const sitemap = await land("/sitemap.xml"), llms = await land("/llms.txt");
  ok("sitemap.xml and llms.txt answer 200", sitemap.status === 200 && llms.status === 200);
  for (const to of NEW) {
    ok(`sitemap.xml lists ${to}`, sitemap.html.includes(`<loc>${SITE}${to}</loc>`));
    ok(`llms.txt lists ${to}`, llms.html.includes(`${SITE}${to} `));
  }

  // A page that isn't there still gets the site's 404 page.
  const missing = await land("/no-such-page/");
  ok("a missing page answers 404 with the site's 404 page", missing.status === 404 && /noindex/.test(missing.html));
} finally {
  server.close();
}

console.log(`${pass} passed, ${fail} failed${skipped ? `, ${skipped} links off this site not fetched (--offline)` : ""}`);
process.exit(fail ? 1 : 0);
