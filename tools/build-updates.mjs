// Rebuilds public/mods/starcatcher/updates.json, the file the mod's in-game update
// checker reads, from the mod's Modrinth releases. Runs by itself on every deploy
// ("build" in wrangler.jsonc). To run it by hand:
//   node tools/build-updates.mjs
import { writeFileSync } from "node:fs";

const SLUG = "starcatcher";
const FILE = new URL(`../public/mods/${SLUG}/updates.json`, import.meta.url);

try {
    const res = await fetch(`https://api.modrinth.com/v2/project/${SLUG}/version`, {
        headers: { "User-Agent": "mod-update-checker" },
        signal: AbortSignal.timeout(20000)
    });
    if (!res.ok) throw new Error("Modrinth answered " + res.status);

    const json = { homepage: `https://modrinth.com/mod/${SLUG}/changelog`, promos: {} };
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
    if (!Object.keys(json.promos).length) throw new Error("Modrinth listed no releases");
    writeFileSync(FILE, JSON.stringify(json, null, 2) + "\n");
    console.log("updates.json rebuilt for " + Object.keys(json.promos).length / 2 + " Minecraft versions");
} catch (e) {
    // The deploy carries on with the copy that's already in the repo
    console.warn("updates.json not rebuilt, keeping the last copy. " + e.message);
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
