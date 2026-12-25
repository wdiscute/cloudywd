const SITE = "https://cloudywd.dev";

export default {
    async fetch(request, env) {
        const url = new URL(request.url);

        // Feedback form (public/feedback/) posts here, and it's sent on to Discord
        if (url.pathname === "/api/feedback") return feedback(request, env);

        // The mod's in-game update checker reads this
        if (url.pathname === "/mods/starcatcher/updates.json") return updates("starcatcher");

        // Try to serve the requested static file
        const response = await env.ASSETS.fetch(request);
        if (response.status !== 404) return response;

        // Wiki pages (/mods/<mod>/wiki/<page>) aren't files: they're the wiki's
        // index.html with the right title and description for that page
        const wiki = url.pathname.match(/^(\/mods\/[a-z0-9-]+\/wiki\/)(.+)$/);
        if (wiki) {
            const page = await wikiPage(request, env, wiki[1], wiki[2]);
            if (page) return page;
        }

        // Anything else that's missing gets the 404 page (public/404.html)
        return response;
    }
};

// The browser's cache headers are left out: on a refresh it asks "changed since <ETag>?",
// and passing that on would make the file come back as an empty 304 instead of the file
async function asset(env, request, path) {
    const headers = new Headers(request.headers);
    for (const h of ["If-None-Match", "If-Modified-Since", "If-Match", "If-Unmodified-Since", "If-Range", "Range"]) headers.delete(h);
    return env.ASSETS.fetch(new Request(new URL(path, request.url), { headers }));
}

async function wikiPage(request, env, base, rest) {
    const configRes = await asset(env, request, base + "config.js");
    if (!configRes.ok) return null;
    const config = await configRes.text();
    const wikiName = (config.match(/name:\s*"([^"]*)"/) || [])[1] || "Wiki";
    const ns = (config.match(/ns:\s*"([^"]*)"/) || [])[1] || "";
    const home = (config.match(/home:\s*"([^"]*)"/) || [])[1] || "items";
    const pages = {};
    for (const m of config.matchAll(/slug:\s*"([^"]+)",\s*title:\s*"([^"]+)"/g)) pages[m[1]] = m[2];
    const modName = wikiName.replace(/\s*Wiki.*$/, "");
    const link = slug => SITE + (slug === home ? base : base + slug);

    let path;
    try { path = decodeURIComponent(rest).replace(/\/+$/, ""); } catch { return null; }
    let title, description, canonical, image, body = "";

    if (path.startsWith("item/")) {
        // Item pages: item/<id>, ids without a namespace are the mod's own
        const id = path.slice(5);
        const itemsRes = await asset(env, request, base + "data/items.json");
        if (!itemsRes.ok) return null;
        const items = await itemsRes.json();
        const item = items[id.includes(":") ? id : ns + ":" + id];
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
        canonical = link(slug);
        if (slug === "items") {
            description = `Every item in the ${modName} Minecraft mod, with recipes and uses, on the official ${modName} wiki.`;
        } else {
            const mdRes = await asset(env, request, base + "pages/" + slug + ".md");
            if (!mdRes.ok) return null;
            description = summary(await mdRes.text()) || `${title} on the official ${modName} wiki.`;
        }
    }

    const index = await asset(env, request, base);
    if (!index.ok) return null;
    const fullTitle = `${title} – ${wikiName}`;
    const set = (attr, value) => ({ element(el) { el.setAttribute(attr, value); } });
    const rewriter = new HTMLRewriter();
    if (image) {
        // The JSON-LD can arrive in pieces: it's collected and swapped in whole at the end
        let json = "";
        rewriter
            .on('link[rel="icon"]', set("href", image))
            .on('meta[property="og:image"]', set("content", image))
            .on('script[type="application/ld+json"]', { text(t) {
                json += t.text;
                if (!t.lastInTextNode) return t.remove();
                t.replace(json.replace(/("image":\s*")[^"]*"/, `$1${image}"`), { html: true });
            } });
    }
    return rewriter
        .on("title", { element(el) { el.setInnerContent(fullTitle); } })
        .on('link[rel="canonical"]', set("href", canonical))
        .on('meta[name="description"]', set("content", description))
        .on('meta[property="og:url"]', set("content", canonical))
        .on('meta[property="og:title"]', set("content", fullTitle))
        .on('meta[property="og:description"]', set("content", description))
        .on("article.wiki-page", { element(el) { if (body) el.setInnerContent(body, { html: true }); } })
        .transform(new Response(index.body, { status: 200, headers: index.headers }));
}

//common slurs, only when typed out in full as their own word (plurals too)
const SLURS = /\b(nigg(?:er|a|ers|as|az)|faggots?|fags?|dykes?|trann(?:y|ies)|retard(?:s|ed)?|chinks?|spics?|kikes?|wetbacks?|gooks?)\b/gi;

//each letter of a slur becomes a *, escaped so discord shows it instead of reading it as italics
function censor(text) {
    return text.replace(SLURS, o => "\\*".repeat(o.length));
}

// The webhook URL is the DISCORD_WEBHOOK secret (.dev.vars locally, wrangler secret on the live site)
async function feedback(request, env) {
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
    let data;
    try { data = await request.json(); } catch { return Response.json({ error: "Bad request" }, { status: 400 }); }
    const field = (key, max) => String(data[key] || "").trim().slice(0, max);

    // "website" is a hidden field only bots fill in: they're told it worked and nothing is sent
    if (field("website", 200)) return Response.json({ ok: true });

    const message = censor(field("message", 3000));
    if (!message) return Response.json({ error: "The message is empty." }, { status: 400 });
    const type = field("type", 40) || "Feedback";
    const mod = field("mod", 60) || "cloudywd.dev";
    const name = censor(field("name", 80));
    const contact = censor(field("contact", 150));
    //embed colour per mod (same as the header's MODS colours in public/mods/header.js)
    const colors = {
        "cloudywd.dev": 0xc8ccd6,
        "Starcatcher": 0x8fd0ff,
        "Timeless Echoes": 0xb48cff,
        "Artisan Machines": 0xff9a8f,
        "Fancy Tab Sections": 0xffd35c,
        "wd's Selling Bin": 0x7fdcc6,
        "Starcatcher's Delight": 0xff9a6b,
        "Starcatcher Lite": 0x8fd6d6,
        "LibTooltips": 0xb4a5e6,
        "wd's Utils": 0x5fd98a,
        "Laicaps": 0x7cc4ff
    };

    //name, message and contact, skipping empty ones
    const parts = [];
    if (name) parts.push(`**Name**\n${name}`);
    parts.push(`**Message**\n${message}`);
    if (contact) parts.push(`**Contact**\n${contact}`);
    const res = await fetch(env.DISCORD_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            username: "cloudywd feedback",
            // Nothing in the message can ping anyone (@everyone, roles, users)
            allowed_mentions: { parse: [] },
            embeds: [{
                title: `${type} - ${mod}`,
                description: parts.join("\n\n"),
                color: colors[mod] || 0xc8ccd6,
                timestamp: new Date().toISOString()
            }]
        })
    });
    if (!res.ok) return Response.json({ error: "Couldn't send it right now. Try again in a bit." }, { status: 502 });
    return Response.json({ ok: true });
}

// Update file for the game's mod list, built from the mod's Modrinth releases
async function updates(slug) {
    const res = await fetch(`https://api.modrinth.com/v2/project/${slug}/version`, {
        headers: { "User-Agent": "mod-update-checker" },
        // Modrinth is asked at most once every 15 minutes
        cf: { cacheTtlByStatus: { "200-299": 900 }, cacheEverything: true }
    });
    if (!res.ok) return Response.json({ error: "Couldn't reach Modrinth." }, { status: 502 });

    const json = { homepage: `https://modrinth.com/mod/${slug}/changelog`, promos: {} };
    // Newest first
    for (const version of await res.json()) {
        if (version.version_type !== "release") continue;
        for (const mc of version.game_versions) {
            if (!json[mc]) {
                json[mc] = {};
                json.promos[`${mc}-latest`] = version.version_number;
                json.promos[`${mc}-recommended`] = version.version_number;
            }
            // Last 10 versions for each Minecraft version
            if (Object.keys(json[mc]).length < 10) json[mc][version.version_number] = changelog(version.changelog);
        }
    }
    return Response.json(json, { headers: { "Cache-Control": "public, max-age=900" } });
}

// A markdown changelog as plain text, cut at a line break if it's long
function changelog(md) {
    let text = (md || "")
        .replace(/\r/g, "")
        .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/<[^>\n]+>/g, "")
        .replace(/^#+\s*/gm, "")
        .replace(/^(\s*)[*+] /gm, "$1- ")
        .replace(/\*\*|__|`/g, "")
        .replace(/\n\s*\n\s*\n/g, "\n\n")
        .trim();
    if (!text) return "No changelog for this version.";
    if (text.length > 1500) text = text.slice(0, 1500).replace(/\n[^\n]*$/, "").trim() + "\n\nRead the rest on Modrinth.";
    return "\n" + text;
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
