// Makes a real HTML file for every wiki article and mod item page, so opening one doesn't
// use up a Worker request. Runs by itself on every deploy ("build" in wrangler.jsonc).
// The files aren't in git. To run it by hand:
//   node tools/build-wiki-pages.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { wikiPage, readConfig } from "../src/wiki.mjs";

const PUBLIC = fileURLToPath(new URL("../public/", import.meta.url));

// Site path to file contents, read once each
const files = {};
function read(path) {
    const file = join(PUBLIC, path.endsWith("/") ? path + "index.html" : path);
    if (!(file in files)) files[file] = existsSync(file) ? readFileSync(file, "utf8") : null;
    return files[file];
}

let count = 0;
for (const mod of readdirSync(join(PUBLIC, "mods"))) {
    const base = `/mods/${mod}/wiki/`;
    const dir = join(PUBLIC, base);
    const config = read(base + "config.js");
    if (config === null) continue;

    // Clear the last run's pages, so removed articles and items don't stay around
    for (const f of readdirSync(dir)) if (f.endsWith(".html") && f !== "index.html") rmSync(join(dir, f));
    rmSync(join(dir, "item"), { recursive: true, force: true });

    const { ns, pages } = readConfig(config);
    const paths = Object.keys(pages);
    const items = JSON.parse(read(base + "data/items.json") || "{}");
    // Only the mod's own items: other ids have a ":", which can't be in a Windows file name
    for (const id of Object.keys(items)) if (id.startsWith(ns + ":")) paths.push("item/" + id.slice(ns.length + 1));

    if (paths.some(p => p.startsWith("item/"))) mkdirSync(join(dir, "item"));
    for (const path of paths) {
        const html = await wikiPage(read, base, path);
        if (html === null) {
            console.warn("no page made for " + base + path);
            continue;
        }
        writeFileSync(join(dir, path + ".html"), html);
        count++;
    }
}
console.log(count + " wiki pages made");
