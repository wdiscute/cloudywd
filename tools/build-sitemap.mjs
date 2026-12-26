// Rebuilds public/sitemap.xml: every page's canonical address, plus every wiki
// article and mod item page. Run it after adding or removing a page:
//   node tools/build-sitemap.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const SITE = "https://cloudywd.dev";
const PUBLIC = new URL("../public/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

function htmlFiles(dir) {
    return readdirSync(dir, { withFileTypes: true }).flatMap(e =>
        e.isDirectory() ? htmlFiles(join(dir, e.name)) : e.name.endsWith(".html") ? [join(dir, e.name)] : []);
}

const urls = [];
const add = (loc, priority) => { if (!urls.some(u => u.loc === loc)) urls.push({ loc, priority }); };

for (const file of htmlFiles(PUBLIC)) {
    // Pages made by build-wiki-pages.mjs are added from their wiki's config below
    if (/[\\/]wiki[\\/](?!index\.html$)/.test(file)) continue;
    const html = readFileSync(file, "utf8");
    if (/name="robots" content="noindex/.test(html)) continue;
    const loc = (html.match(/rel="canonical" href="([^"]+)"/) || [])[1];
    if (!loc) continue;
    const path = relative(PUBLIC, file).replace(/\\/g, "/");
    const priority = loc === SITE + "/mods/starcatcher/wiki/" ? "1.0"
        : loc === SITE + "/" || loc === SITE + "/mods/" ? "0.9"
        : /datapack-generator|translating/.test(path) ? "0.5" : "0.8";
    add(loc, priority);

    // A wiki: add its articles and item pages too
    const config = join(file, "..", "config.js");
    if (path.endsWith("wiki/index.html") && existsSync(config)) {
        const js = readFileSync(config, "utf8");
        const ns = (js.match(/ns:\s*"([^"]*)"/) || [])[1];
        const home = (js.match(/home:\s*"([^"]*)"/) || [])[1] || "items";
        for (const m of js.matchAll(/slug:\s*"([^"]+)",\s*title:/g))
            if (m[1] !== home) add(loc + m[1], "0.7");
        const items = join(file, "..", "data", "items.json");
        if (ns && existsSync(items))
            for (const id of Object.keys(JSON.parse(readFileSync(items, "utf8"))).sort())
                if (id.startsWith(ns + ":")) add(loc + "item/" + id.slice(ns.length + 1), "0.6");
    }
}

urls.sort((a, b) => b.priority - a.priority || a.loc.localeCompare(b.loc));
writeFileSync(join(PUBLIC, "sitemap.xml"),
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(u => `  <url><loc>${u.loc}</loc><priority>${u.priority}</priority></url>`).join("\n") + "\n</urlset>\n");
console.log(urls.length + " pages in sitemap.xml");
