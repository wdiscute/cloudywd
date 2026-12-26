// Wiki pages (/mods/<mod>/wiki/<page>): the wiki's index.html with the right title and
// description for that page. tools/build-wiki-pages.mjs makes them all on every deploy,
// and the Worker (src/index.js) makes the ones that aren't files, like links to a heading.
const SITE = "https://cloudywd.dev";

// read(path) gives a file's text, or null if there isn't one.
// Returns the page's HTML, or null if the wiki has no such page.
export async function wikiPage(read, base, rest) {
    const config = await read(base + "config.js");
    if (config === null) return null;
    const { wikiName, ns, home, pages } = readConfig(config);
    const modName = wikiName.replace(/\s*Wiki.*$/, "");

    let path;
    try { path = decodeURIComponent(rest).replace(/\/+$/, ""); } catch { return null; }
    let title, description, canonical, image, body = "";

    if (path.startsWith("item/")) {
        // Item pages: item/<id>, ids without a namespace are the mod's own
        const id = path.slice(5);
        const items = await read(base + "data/items.json");
        if (items === null) return null;
        const item = JSON.parse(items)[id.includes(":") ? id : ns + ":" + id];
        if (!item) return null;
        title = item.name;
        description = `${item.name} from the ${modName} Minecraft mod. See how to get it, its recipes and what it's used for on the official ${modName} wiki.`;
        canonical = SITE + base + "item/" + id;
        // The item's own sprite is the page's icon and search image
        if (item.icon) image = SITE + base + "data/icons/" + item.icon;
        // The item's own text goes into the page so each one reads differently before
        // wiki.js runs (wiki.js replaces it with the full page once it loads)
        body = `<h1>${esc(item.name)}</h1>`;
        if (item.desc) body += `<p>${esc(item.desc)}</p>`;
        if (item.where && item.where.length) {
            body += "<ul>" + item.where.map(w => `<li>${esc(w.kind)} ${esc(w.text)}</li>`).join("") + "</ul>";
        }
    } else {
        // Articles: <slug> or <slug>/<heading>, plus items/<section> on the All Items page
        const slug = path.split("/")[0];
        if (!pages[slug]) return null;
        title = pages[slug];
        canonical = SITE + (slug === home ? base : base + slug);
        if (slug === "items") {
            description = `Every item in the ${modName} Minecraft mod, with recipes and uses, on the official ${modName} wiki.`;
        } else {
            const md = await read(base + "pages/" + slug + ".md");
            if (md === null) return null;
            description = summary(md) || `${title} on the official ${modName} wiki.`;
        }
    }

    let html = await read(base);
    if (html === null) return null;
    const fullTitle = `${title} – ${wikiName}`;
    // Puts a value between the start and end of the first match
    const put = (regex, value) => { html = html.replace(regex, (all, start, end) => start + value + end); };
    put(/(<title>)[^<]*(<\/title>)/, esc(fullTitle));
    put(/(<link rel="canonical" href=")[^"]*(")/, esc(canonical));
    put(/(<meta name="description" content=")[^"]*(")/, esc(description));
    put(/(<meta property="og:url" content=")[^"]*(")/, esc(canonical));
    put(/(<meta property="og:title" content=")[^"]*(")/, esc(fullTitle));
    put(/(<meta property="og:description" content=")[^"]*(")/, esc(description));
    if (image) {
        put(/(<link rel="icon" href=")[^"]*(")/, esc(image));
        put(/(<meta property="og:image" content=")[^"]*(")/, esc(image));
        put(/(<script type="application\/ld\+json">[^<]*?"image":\s*")[^"]*(")/, image);
    }
    if (body) put(/(<article class="wiki-page">)(<\/article>)/, body);
    return html;
}

// The parts of a wiki's config.js that its pages need
export function readConfig(config) {
    const pages = {};
    for (const m of config.matchAll(/slug:\s*"([^"]+)",\s*title:\s*"([^"]+)"/g)) pages[m[1]] = m[2];
    return {
        wikiName: (config.match(/name:\s*"([^"]*)"/) || [])[1] || "Wiki",
        ns: (config.match(/ns:\s*"([^"]*)"/) || [])[1] || "",
        home: (config.match(/home:\s*"([^"]*)"/) || [])[1] || "items",
        pages
    };
}

function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// The first paragraph of a markdown article as plain text, for its search description
function summary(md) {
    const para = md.split(/\n\s*\n/).map(p => p.trim())
        .find(p => p && !/^(#|!\[|\{\{|\||<|>|-|\*)/.test(p));
    if (!para) return "";
    const text = para
        .replace(/\{\{\s*item\s+([^}]+?)\s*\}\}/g, (all, id) =>
            id.split(":").pop().split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" "))
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/[*_`]/g, "")
        .replace(/\s+/g, " ").trim();
    return text.length > 160 ? text.slice(0, 157).replace(/\s+\S*$/, "") + "…" : text;
}
