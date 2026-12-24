/*
 * Each fish's minigame, from the fish files the mod's datagen writes:
 *   src/generated/resources/data/<starcatcher or minecraft>/starcatcher/fish/*.json
 * The Create add-on fish have no files there, so theirs is copied from a fish registered with the same difficulty.
 *
 * Returns { "starcatcher:elderscale": { hp: 100, speed: 7, penalty: 5, decay: 1,
 *           spots: [{ name: "normal", type: "normal", count: 2, reward: 15, vanishing: 0.1, moving: 0 }],
 *           gimmicks: ["Missing sets your handle and a sweet-spot on fire", ...] }, ... }
 * name is the sweet-spot's texture, type how it behaves; identical sweet-spots are counted together.
 * Sweet-spots that a modifier adds during the minigame have random: true instead of a count.
 * gimmicks are the fish's other modifiers, worded with the mod's own tooltips.
 */
import fs from "node:fs";
import path from "node:path";
import { stripComments, balanced, itemId, registryNames } from "./read-modifiers.mjs";

const FISH = ["starcatcher", "minecraft"].map(ns => "src/generated/resources/data/" + ns + "/starcatcher/fish");
const JAVA = "src/main/java/com/wdiscute/starcatcher";

// Only decoration
const SKIP = ["falling_snow", "falling_cherry_leaves", "falling_spores", "fireflies", "mycelium_particles"];
// Gimmicks whose tooltip doesn't match what they do on a fish
const TEXT = {
  deep_dark: "Hitting sculk sweet-spots covers your screen in darkness",
  mycelium: "Hitting claws grows mycelium on your handle, slowing it down. Hitting legs removes it"
};
// The add_leaves_spots modifier's sweet-spot (Difficulty.SweetSpot.LEAF)
const LEAF = { name: "leaf", type: "leaf", random: true, reward: 15, vanishing: 0, moving: 0 };

const readSpot = s => ({ name: path.posix.basename(s.texture_path, ".png"), type: s.sweetspot_type.split(":")[1],
                         reward: s.reward, vanishing: +s.vanishing_rate.toFixed(4), moving: s.moving_rate });

export function readMinigames(modDir, lang) {
  const files = [];
  for (const dir of FISH.map(d => path.join(modDir, d))) {
    if (!fs.existsSync(dir)) { console.warn("No minigames: " + dir + " not found"); continue; }
    files.push(...fs.readdirSync(dir).filter(f => f.endsWith(".json")).map(f => path.join(dir, f)));
  }
  const out = {};
  for (const f of files) {
    const fish = JSON.parse(fs.readFileSync(f, "utf8"));
    const id = fish.catch_info?.item?.identifier, d = fish.difficulty;
    if (!id || !d || fish.skips_minigame) continue;
    const spots = [], gimmicks = [];
    // cloud_1, cloud_2... are the same sweet-spot with different textures, and so are thin and normal mirages
    const key = o => [o.type === "mirage" || o.name.replace(/_\d+$/, ""), o.type, o.random, o.reward, o.vanishing, Math.abs(o.moving)].join();
    const add = spot => {
      const same = spots.find(o => key(o) === key(spot));
      if (!same) spots.push(spot); else if (!spot.random) same.count++;
    };
    for (const s of d.sweetspots) add({ ...readSpot(s), count: 1 });
    for (const m of d.modifiers) {
      const type = m.type.split(":")[1];
      if (SKIP.includes(type)) continue;
      if (type === "spawn_sweetspots") add({ ...readSpot(m.sweetspot), random: true });
      else if (type === "add_leaves_spots") add(LEAF);
      else {
        const text = TEXT[type] || lang["tooltip.modifier.starcatcher." + type];
        if (text) gimmicks.push(text); else console.warn("Minigame: no text for " + type + " (" + id + ")");
      }
    }
    out[id] = { hp: d.hp, speed: d.speed, penalty: d.missPenalty, decay: d.decay, spots };
    if (gimmicks.length) out[id].gimmicks = gimmicks;
  }
  addCreateFish(modDir, out);
  return out;
}

// Fish registered in a datagen class: { "starcatcher:coggill": "Difficulty.MEDIUM" }, with " lava" added for
// the ones caught in lava (FishRegistration gives those the burn_on_miss modifier)
function readDifficulties(modDir, rel, names) {
  const file = path.join(modDir, JAVA, rel);
  if (!fs.existsSync(file)) return {};
  const src = stripComments(fs.readFileSync(file, "utf8"));
  const out = {};
  for (const m of src.matchAll(/\bFishRegistration\.register(?:Raw)?\(/g)) {
    const body = balanced(src, m.index + m[0].length - 1);
    const fish = body.match(/\.withFish\(/), dif = body.match(/\.withDifficulty\(/);
    const id = fish && itemId(balanced(body, fish.index + fish[0].length - 1), names);
    if (id && dif) out[id] = balanced(body, dif.index + dif[0].length - 1).replace(/\s+/g, "") + (/PresetRestrictions\.\w*Lava\(/.test(body) ? " lava" : "");
  }
  return out;
}

function addCreateFish(modDir, out) {
  const names = registryNames(path.join(modDir, JAVA, "registry"));
  const own = readDifficulties(modDir, "datagen/fish/DGStarcatcherFishes.java", names);
  for (const [id, dif] of Object.entries(readDifficulties(modDir, "datagen/fish/compat/DGCreateFishes.java", names))) {
    if (out[id]) continue;
    const like = Object.keys(own).find(o => own[o] === dif && out[o]);
    if (like) out[id] = out[like]; else console.warn("Minigame: no fish like " + id + " (" + dif + ")");
  }
}
