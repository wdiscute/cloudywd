/*
 * Artisan Machines extras for the wiki data (used by build-wiki-data.mjs --wiki artisan-machines).
 *
 * Reads the mod's generated data maps (plain JSON, in src/generated/resources/data/artisan_machines/data_maps/)
 * and turns them into "sections" on item pages: headings with paragraphs and tables.
 * {{item id}} inside the text becomes a clickable item on the wiki.
 *
 *   artisan_upgrades  (item)              -> upgrade items: which machines, what they do
 *   machine_settings  (block_entity_type) -> machines: upgrade slots, built-in modifiers
 *   tapper            (block)             -> Tapper: which logs give what
 *   mushroom_log      (block)             -> Mushroom Log: which blocks grow what
 *   hopper_fuel       (item)              -> both hoppers: what fuels them
 */
import fs from "node:fs";
import path from "node:path";

const NS = "artisan_machines";

function readMap(mod, kind, name) {
  const f = path.join(mod, "src/generated/resources/data", NS, "data_maps", kind, name + ".json");
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")).values || {} : {};
}

export function readArtisanMaps(mod) {
  return {
    upgrades: readMap(mod, "item", "artisan_upgrades"),
    settings: readMap(mod, "block_entity_type", "machine_settings"),
    tapper: readMap(mod, "block", "tapper"),
    mushroom: readMap(mod, "block", "mushroom_log"),
    fuel: readMap(mod, "item", "hopper_fuel")
  };
}

// Every item id the data maps mention (so they get names and icons on the wiki)
export function artisanItemIds(maps) {
  const ids = new Set();
  const collect = v => {
    if (!v || typeof v !== "object") return;
    if (Array.isArray(v)) return v.forEach(collect);
    for (const k of ["item", "id", "identifier"]) if (typeof v[k] === "string" && v[k].includes(":")) ids.add(v[k]);
    for (const [k, x] of Object.entries(v)) if (k !== "data_components_patch" && k !== "components") collect(x); // not potion ids etc.
  };
  collect(maps);
  for (const m of [maps.upgrades, maps.tapper, maps.mushroom, maps.fuel]) Object.keys(m).forEach(k => ids.add(k));
  Object.values(maps.upgrades).forEach(u => (u.machines || []).forEach(m => ids.add(m)));
  return ids;
}

/* ---------- words ---------- */
const pct = c => Math.round(c * 1000) / 10 + "%";
export function hoursText(h) {
  const d = Math.floor(h / 24), r = h % 24;
  if (d && r) return `${d} day${d > 1 ? "s" : ""} ${r} hour${r > 1 ? "s" : ""}`;
  if (d) return `${d} day${d > 1 ? "s" : ""}`;
  return `${h} hour${h === 1 ? "" : "s"}`;
}
// A stack: {identifier|id, count, data_components_patch|components}
function stackText(s) {
  const id = s.identifier || s.id || s.item;
  const count = s.count > 1 ? " ×" + s.count : "";
  const patch = s.data_components_patch || s.components || {};
  const named = patch["minecraft:custom_name"];
  return `{{item ${id}}}` + count + (named ? ` named “${String(named).replace(/^"|"$/g, "")}”` : "");
}
// One chanced stack's items: {stacks: stack or [stacks]} (older packs: {stack})
function chancedStacks(c) {
  const stacks = c.stacks || c.stack || [];
  return Array.isArray(stacks) ? stacks : [stacks];
}
const chanceOf = c => typeof c.chance === "number" ? c.chance : 1;
// A list of chanced stacks: "{{item a}}, 50% chance of {{item b}} and {{item c}}"
// stop_on_success: when it rolls, the entries after it aren't rolled
function chancedText(chanced) {
  return chanced.map((c, i) => {
    const chance = chanceOf(c);
    const stop = c.stop_on_success && i < chanced.length - 1 ? " (if it rolls, nothing after it is rolled)" : "";
    return (chance < 1 ? pct(chance) + " chance of " : "") + list(chancedStacks(c).map(stackText)) + stop;
  }).join(", ");
}
function ingredientText(ing) {
  if (Array.isArray(ing)) return ing.map(ingredientText).join(" or ");
  if (ing.tag) return "anything in <code>#" + ing.tag + "</code>";
  return `{{item ${ing.item}}}`;
}
function list(items) {
  return items.length < 2 ? items.join("") : items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
}

// The quality upgrade in words, e.g. "the output gets the lowest quality of the inputs, with a 25% chance of +1 level"
function qualityText(u) {
  const from = {
    lowest: "the output gets the lowest quality of the inputs",
    highest: "the output gets the highest quality of the inputs",
    average: "the output gets the average quality of the inputs",
    first: "the output gets the quality of the first input",
    fixed: "the output gets quality level " + (u.level || 0),
    result: "the output keeps its own quality"
  }[u.source || "lowest"] || "the output's quality changes";
  if (!u.modifier) return from;
  const chance = u.modifier_chance === undefined || u.modifier_chance >= 1 ? "" : pct(u.modifier_chance) + " chance of ";
  const levels = Math.abs(u.modifier) === 1 ? " level" : " levels";
  return from + ", with " + (chance ? "a " + chance : "") + (u.modifier > 0 ? "+" : "") + u.modifier + levels;
}

// One modifier in words
export function modifierText(u) {
  const type = (u.type || "").replace(NS + ":", "");
  switch (type) {
    case "multiply_output":
      return `Multiplies everything the machine gives by ${u.multiplier === undefined ? 2 : u.multiplier} when harvested.`;
    case "processing_time_multiplier":
      return u.multiplier < 1
        ? `Recipes finish faster: they take ${pct(u.multiplier)} of their usual time.`
        : `Recipes take ${pct(u.multiplier)} of their usual time.`;
    case "add_all_to_output": {
      const what = [...(u.stacks || []).map(stackText), ...(u.tags || []).map(t => t.startsWith("#") ? "everything in <code>" + t + "</code>" : `{{item ${t}}}`)];
      return `${u.chance >= 1 ? "Always" : pct(u.chance) + " chance to"} also give${u.chance >= 1 ? "s" : ""} ${list(what)} when harvested.`;
    }
    case "add_random_to_output": {
      const what = [...(u.stacks || []).map(stackText), ...(u.tags || []).map(t => t.startsWith("#") ? "anything in <code>" + t + "</code>" : `{{item ${t}}}`)];
      return `${pct(u.chance)} chance to also give one random item from ${list(what)} when harvested.`;
    }
    case "transmute_output":
      return (u.transmutations || []).map(t =>
        `${t.chance >= 1 ? "Turns" : pct(t.chance) + " chance to turn"} ${ingredientText(t.original)} in the harvest into ${stackText(t.transmuted)}.`).join(" ");
    case "infinite_craft":
      return `Makes the machine produce ${chancedText(u.output)} every ${hoursText(u.processing_hours)} on its own, with no input needed.`;
    case "start_recipe":
      return `While idle, it has a ${pct(u.chance_to_start)} chance each check${u.during_storm_only ? " during thunderstorms" : ""} to be struck by lightning, ` +
        `which starts it making ${chancedText(u.output)} over ${hoursText(u.processing_hours)}.`;
    case "preserve_quality":
    case "quality":
      return "With the Quality Food mod installed, " + qualityText(u) + ".";
    case "empty":
      return "Does nothing on its own. It's used to unlock recipes that require it.";
    default:
      return "Modifier: <code>" + u.type + "</code>.";
  }
}

/* ---------- sections for item pages ---------- */
// Adds item.sections = [{ title, warn, p: [text], table: { head: [], rows: [[]] } }]
// warn: a warning box under the heading
const EXAMPLE_WARN = name => "These are the examples that come with the mod. Modpacks change them, so check JEI in game to see what " + name + " does in the pack you're playing.";
const CHARGING_ROD_WARN = "By default, the Charging Rod starts working on its own during thunderstorms, when lightning strikes it. Modpacks can change this, so it may work differently in the pack you're playing.";
export function addArtisanSections(items, maps, recipes) {
  const add = (id, s) => { if (items[id]) (items[id].sections = items[id].sections || []).push(s); };

  // Upgrade items and machines get no upgrade info: which machines upgrades fit, what they
  // do, upgrade slots and built-in modifiers are placeholders in the mod that modpacks replace.

  // Tapper
  const tap = Object.entries(maps.tapper);
  if (tap.length) add(NS + ":tapper", {
    title: "What it taps",
    warn: EXAMPLE_WARN("the Tapper"),
    p: ["Tappers may only be placed on the side of blocks which produce a result. Breaking that block will always break the tapper."],
    table: { head: ["Block", "Gives", "Time"], rows: tap.map(([b, t]) => [`{{item ${b}}}`, chancedText(t.result), hoursText(t.processing_hours)]) }
  });

  // Mushroom Log
  const mush = Object.entries(maps.mushroom).sort((a, b) => b[1].priority - a[1].priority);
  if (mush.length) add(NS + ":mushroom_log", {
    title: "What it grows",
    warn: EXAMPLE_WARN("the Mushroom Log"),
    p: ["Each of these blocks near the log adds its chance to that harvest. Harvests with a higher priority are rolled first, and every one that succeeds grows. A harvest that stops on success keeps the ones below it from being rolled when it grows."],
    table: { head: ["Nearby block", "Grows", "Chance per block", "Priority", "Stops on success"], rows: mush.map(([b, m]) => [`{{item ${b}}}`,
      list(chancedStacks(m.result).map(stackText)), pct(chanceOf(m.result)), String(m.priority), m.result.stop_on_success ? "Yes" : "No"]) }
  });

  // Charging Rod: a warning with no heading (its storm start is a built-in modifier modpacks can change)
  add(NS + ":charging_rod", { warn: CHARGING_ROD_WARN });

  // Hopper fuel
  const fuel = Object.entries(maps.fuel);
  if (fuel.length) for (const h of [NS + ":hopper", NS + ":mini_hopper"]) add(h, {
    title: "Fuel",
    warn: "This is the fuel that comes with the mod. Modpacks can change it. Check JEI in game to see what fuels hoppers in the pack you're playing.",
    p: ["Each time the hopper fills or harvests a machine, it uses one charge."],
    table: { head: ["Fuel", "Charges"], rows: fuel.map(([f, n]) => [`{{item ${f}}}`, String(n)]) }
  });
}

// Tags made up for the wiki (not real tags in the game): used to sort the All Items page
// (added to tags.json too, so pages can use {{items #wiki:upgrades}})
export function addArtisanWikiTags(items, maps, tags) {
  const tag = (id, t) => {
    if (!items[id]) return;
    (items[id].tags = items[id].tags || []).push(t);
    (tags[t] = tags[t] || []).push(id);
  };
  Object.keys(maps.upgrades).forEach(id => tag(id, "wiki:upgrades"));
  [NS + ":hopper", NS + ":mini_hopper"].forEach(id => tag(id, "wiki:hoppers"));
}
