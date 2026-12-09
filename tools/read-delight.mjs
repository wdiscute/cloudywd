/*
 * Starcatcher's Delight extras for the wiki data (used by build-wiki-data.mjs --wiki starcatchers-delight).
 *
 * Reads what each dish does when eaten straight from the mod's code and adds it to its
 * item page as an "When eaten" section (hunger, saturation, effects):
 *   SDItems.java      which nutrition each item uses (specialFood / genericFood)
 *   SDNutrition.java  hunger, saturation and effects of each nutrition
 *   FoodItem.java     the bonus each rarity adds on top (see RARITY_BONUS below)
 */
import fs from "node:fs";
import path from "node:path";

const JAVA = "src/main/java/com/wdiscute/starcatcher_delight/registry";
const RARITIES = ["common", "uncommon", "rare", "epic", "legendary"];
// FoodItem.generic() adds this much hunger and saturation for each rarity. It adds it to the
// shared nutrition, so it stacks: uncommon gets +1, rare +1+2, epic +1+2+3, legendary +1+2+3+5.
const RARITY_BONUS = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 5 };
// ...and legendary dishes also give Absorption V for 5 minutes
const LEGENDARY_EFFECT = { effect: "MobEffects.ABSORPTION", ticks: 6000, amp: 4 };
// Vanilla MobEffects fields whose id isn't just the name in lowercase
const VANILLA_IDS = { CONFUSION: "nausea", MOVEMENT_SPEED: "speed", MOVEMENT_SLOWDOWN: "slowness", DIG_SPEED: "haste",
  DIG_SLOWDOWN: "mining_fatigue", DAMAGE_BOOST: "strength", HEAL: "instant_health", HARM: "instant_damage",
  JUMP: "jump_boost", DAMAGE_RESISTANCE: "resistance" };

// SDNutrition.java: NAME -> { nutrition, saturation, effects: [{effect, ticks, amp}] }
function readNutrition(mod) {
  const src = fs.readFileSync(path.join(mod, JAVA, "SDNutrition.java"), "utf8");
  const out = {};
  // Each one runs until the next one (their onEat code has ";" inside, so ";" can't end them)
  const parts = src.split(/public static final SDNutrition (\w+) = new SDNutrition\(\)/);
  for (let i = 1; i < parts.length; i += 2) {
    const body = parts[i + 1].split(/\n\s*public (?!static final SDNutrition)/)[0];
    const num = k => { const x = body.match(new RegExp("\\." + k + "\\((\\d+)\\)")); return x ? +x[1] : 1; };
    const effects = [];
    for (const e of body.matchAll(/new MobEffectInstance\(([\w.]+),\s*(\d+),\s*(\d+)\)/g))
      effects.push({ effect: e[1], ticks: +e[2], amp: +e[3] });
    out[parts[i]] = { nutrition: num("nutrition"), saturation: num("saturation"), effects };
  }
  return out;
}

// SDItems.java: item path -> { nutrition: NAME, generic: true/false }
function readItems(mod) {
  const src = fs.readFileSync(path.join(mod, JAVA, "SDItems.java"), "utf8");
  const out = {};
  for (const m of src.matchAll(/(specialFood|genericFood)\("([a-z0-9_]+)",\s*SDNutrition\.(\w+)/g))
    out[m[2]] = { nutrition: m[3], generic: m[1] === "genericFood" };
  return out;
}

const roman = n => ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"][n] || String(n + 1);
const time = ticks => { const s = Math.round(ticks / 20); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

function effectHtml(e, lang, base) {
  const [owner, field] = e.effect.split(".");
  let name, href = null;
  if (owner === "SDEffects") {
    const id = field.toLowerCase();
    name = lang["effect.starcatcher_delight." + id] || id;
    href = base + "effects/" + id.replace(/_/g, "-"); // its heading on the Effects article
  } else {
    const id = VANILLA_IDS[field] || field.toLowerCase();
    name = lang["effect.minecraft." + id] || id;
    href = "https://minecraft.wiki/w/" + encodeURIComponent(name.replace(/ /g, "_"));
  }
  const label = name + (e.amp > 0 ? " " + roman(e.amp) : "");
  const link = href.startsWith("http") ? `<a href="${href}" target="_blank" rel="noopener">${label}</a>` : `<a href="${href}">${label}</a>`;
  return link + " (" + time(e.ticks) + ")";
}

export function addDelightSections(items, mod, lang, base) {
  const nutrition = readNutrition(mod);
  for (const [p, info] of Object.entries(readItems(mod))) {
    const nut = nutrition[info.nutrition];
    if (!nut) { console.warn("! No nutrition found for " + p + " (" + info.nutrition + ")"); continue; }
    const variants = info.generic ? RARITIES.map(r => [p + "_" + r, r]) : [[p, null]];
    let bonus = 0;
    for (const [id, rarity] of variants) {
      if (rarity) bonus += RARITY_BONUS[rarity];
      const it = items["starcatcher_delight:" + id];
      if (!it) continue;
      const effects = nut.effects.concat(rarity === "legendary" ? [LEGENDARY_EFFECT] : []);
      it.sections = (it.sections || []).concat([{
        title: "When eaten",
        table: {
          head: ["Hunger", "Saturation", "Effects"],
          rows: [[String(nut.nutrition + bonus), String(nut.saturation + bonus),
                  effects.length ? effects.map(e => effectHtml(e, lang, base)).join("<br>") : "None"]]
        }
      }]);
    }
  }
}
