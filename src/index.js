import { wikiPage } from "./wiki.mjs";

// Files in public/ are served without the Worker: it only runs for addresses that aren't files
export default {
    async fetch(request, env) {
        const url = new URL(request.url);

        // Feedback form (public/feedback/) posts here, and it's sent on to Discord
        if (url.pathname === "/api/feedback") return feedback(request, env);

        // Wiki addresses without a file of their own: links to a heading (<page>/<heading>)
        // and items from other mods (item/<mod>:<id>)
        const wiki = url.pathname.match(/^(\/mods\/[a-z0-9-]+\/wiki\/)(.+)$/);
        if (wiki) {
            const read = async path => {
                const res = await env.ASSETS.fetch(new URL(path, url));
                return res.ok ? res.text() : null;
            };
            const page = await wikiPage(read, wiki[1], wiki[2]);
            if (page) return html(page, 200);
        }

        // Anything else gets the 404 page (public/404.html)
        const missing = await env.ASSETS.fetch(new URL("/404", url));
        return html(missing.body, 404);
    }
};

function html(body, status) {
    return new Response(body, { status, headers: { "Content-Type": "text/html; charset=utf-8" } });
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
