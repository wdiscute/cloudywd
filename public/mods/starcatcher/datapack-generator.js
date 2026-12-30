/*
 * Starcatcher datapack generator.
 *
 * Everything runs in the browser. Each entry is kept as plain JS objects that
 * are (almost exactly) the JSON the mod reads, so the form edits those objects
 * directly and the download just writes them out.
 *
 * Kinds of entries and where they go in the zip (same system as the Artisan Machines generator):
 *   fish                data/<namespace>/starcatcher/fish/<name>.json                   (one file each)
 *   tag                 data/<namespace>/tags/starcatcher/fish/<name>.json              (one file each)
 *   item_modifiers      data/starcatcher/data_maps/item/modifiers.json                  (one entry per key)
 *   enchantment_modifiers  data/starcatcher/data_maps/enchantment/modifiers.json
 *   effect_modifiers    data/starcatcher/data_maps/mob_effect/modifiers.json
 *   treasure            data/starcatcher/data_maps/starcatcher/fish/treasures.json
 *   global_treasure     data/<namespace>/loot_table/starcatcher_global_treasure/<name>.json  (one each, plus a
 *                       loot modifier in loot_modifiers/ that adds it to minecraft:gameplay/fishing/treasure).
 *                       For one rarity, the folder is starcatcher_rarity_treasure/<rarity>/ and it's
 *                       added to starcatcher:gameplay/treasure/<rarity> instead
 *   box_loot            data/<namespace>/loot_table/starcatcher_mora_jai_loot/<easy|medium|hard|extras>/<name>.json  (one each, plus a
 *                       loot modifier that adds it to starcatcher:gameplay/mora_jai_box/<easy|medium|hard|extras>)
 *   star                data/starcatcher/data_maps/starcatcher/fish/star.json
 *   tackle_skin         data/starcatcher/data_maps/item/tackle_skin.json
 *   default_tackle_skin data/starcatcher/default_tackle_skin.json                       (one per pack, just the skin id)
 *   decoration          data/starcatcher/data_maps/item/aquarium_decoration.json
 *   ground              data/starcatcher/data_maps/item/aquarium_ground.json
 *   message_background  data/starcatcher/data_maps/dimension_type/message_background.json
 *   catch_default       data/<namespace>/starcatcher/default_catch_modifiers.json       (one "add" item each)
 *   minigame_default    data/<namespace>/starcatcher/default_minigame_modifiers.json
 *   dimension           data/<namespace>/starcatcher/dimension_entries.json
 *   constellation_line  data/<namespace>/starcatcher/constellation_lines.json
 *   bonemeal            data/<namespace>/starcatcher/bonemeal_interaction_drops.json
 *   fish_restrictions   data/<namespace>/starcatcher/fish_restriction_modifiers.json
 * The formats come from the mod's codecs (FishProperties, CatchInfo, Difficulty,
 * SizeAndWeight, Textures, the fish restrictions, the modifiers, Treasure, Decoration,
 * StarData, BonemealInteractionEntry, SCDataMaps and SCDataEntries). The "add" lists are wdUtils
 * DataEntry files: every namespace's file is merged, and "remove" drops items that
 * match exactly.
 */
(function () {
  "use strict";

  // Shared helpers from /mods/generator-common.js.
  var G = window.GenCommon;
  var clone = G.clone, el = G.el, withCode = G.withCode, ICONS = G.ICONS, iconButton = G.iconButton,
    removeButton = G.removeButton, addButton = G.addButton, alertSlot = G.alertSlot, flash = G.flash,
    makeRowDraggable = G.makeRowDraggable;

  // Difficulty presets, copied from the mod's Difficulty class (generic ones only).
  var PRESETS = [{"label":"Trash","difficulty":{"decay":0,"hp":100,"missPenalty":0,"modifiers":[],"speed":10,"sweetspots":[{"color_as_int":-15732736,"hitbox_size_in_pixels":22,"is_flip":false,"moving_rate":0,"reward":30,"sweetspot_type":"starcatcher:normal","texture_path":"starcatcher:textures/gui/minigame/spots/normal.png","vanishing_rate":0},{"color_as_int":-15732736,"hitbox_size_in_pixels":22,"is_flip":false,"moving_rate":0,"reward":30,"sweetspot_type":"starcatcher:normal","texture_path":"starcatcher:textures/gui/minigame/spots/normal.png","vanishing_rate":0}]}},{"label":"Easy","difficulty":{"decay":1,"hp":75,"missPenalty":5,"modifiers":[],"speed":7,"sweetspots":[{"color_as_int":-15732736,"hitbox_size_in_pixels":22,"is_flip":false,"moving_rate":0,"reward":15,"sweetspot_type":"starcatcher:normal","texture_path":"starcatcher:textures/gui/minigame/spots/normal.png","vanishing_rate":0},{"color_as_int":-15732736,"hitbox_size_in_pixels":22,"is_flip":false,"moving_rate":0,"reward":15,"sweetspot_type":"starcatcher:normal","texture_path":"starcatcher:textures/gui/minigame/spots/normal.png","vanishing_rate":0}]}},{"label":"Medium","difficulty":{"decay":1,"hp":100,"missPenalty":20,"modifiers":[],"speed":10,"sweetspots":[{"color_as_int":-15732736,"hitbox_size_in_pixels":22,"is_flip":false,"moving_rate":0,"reward":15,"sweetspot_type":"starcatcher:normal","texture_path":"starcatcher:textures/gui/minigame/spots/normal.png","vanishing_rate":0},{"color_as_int":-15732736,"hitbox_size_in_pixels":15,"is_flip":false,"moving_rate":0,"reward":20,"sweetspot_type":"starcatcher:normal","texture_path":"starcatcher:textures/gui/minigame/spots/thin.png","vanishing_rate":0}]}},{"label":"Hard","difficulty":{"decay":1,"hp":100,"missPenalty":20,"modifiers":[],"speed":11,"sweetspots":[{"color_as_int":-15732736,"hitbox_size_in_pixels":15,"is_flip":false,"moving_rate":0,"reward":20,"sweetspot_type":"starcatcher:normal","texture_path":"starcatcher:textures/gui/minigame/spots/thin.png","vanishing_rate":0},{"color_as_int":-15732736,"hitbox_size_in_pixels":15,"is_flip":false,"moving_rate":0,"reward":20,"sweetspot_type":"starcatcher:normal","texture_path":"starcatcher:textures/gui/minigame/spots/thin.png","vanishing_rate":0}]}}];

  // Data pack format for each supported Minecraft version (minecraft.wiki "Pack format").
  // The fish JSON is the same on all of them; only pack.mcmeta changes. From 1.21.9 on,
  // formats have a minor part and pack.mcmeta uses min_format / max_format.
  // glm = how global treasures (NeoForge's neoforge:add_table loot modifier) are written:
  //   (none)      1.20.1 runs on Forge, which has no add_table modifier
  //   "listed"    1.21.1, loot modifiers only load when listed in data/neoforge/loot_modifiers/global_loot_modifiers.json
  //   "list"      26.1.2 and 26.2, every loot_modifiers file loads; conditions are a list ("conditions": [{"condition": ...}])
  //   "single"    26.3 on, one condition object ("condition": {"type": ...}) and loot functions are "modifier": [{"type": ...}]
  var VERSIONS = [
    { id: "1.20.1", format: 15 },
    { id: "1.21.1", format: 48, glm: "listed" },
    { id: "26.1.2", format: [101, 1], glm: "list" },
    { id: "26.2", format: [107, 1], glm: "list" },
    { id: "26.3", format: [121, 0], glm: "single" },
    { id: "26.4", format: [129, 0], glm: "single" }
  ];
  var DEFAULT_VERSION = "1.21.1";

  function versionById(id) {
    return VERSIONS.filter(function (v) { return v.id === id; })[0] || versionById(DEFAULT_VERSION);
  }

  function packMeta(versionId, description) {
    var f = versionById(versionId).format;
    var pack = Array.isArray(f) ? { min_format: f, max_format: f[0] } : { pack_format: f };
    pack.description = description;
    return { pack: pack };
  }

  // The version an imported pack.mcmeta was made for, if it matches one of ours.
  function versionFromMeta(pack) {
    if (!pack) return null;
    var major = typeof pack.pack_format === "number" ? pack.pack_format
      : Array.isArray(pack.min_format) ? pack.min_format[0] : pack.min_format;
    var match = VERSIONS.filter(function (v) { return (Array.isArray(v.format) ? v.format[0] : v.format) === major; })[0];
    return match ? match.id : null;
  }
  var STORAGE_KEY = "starcatcher-datapack-generator-v1";

  // ---------------------------------------------------------------------
  // Option lists
  // ---------------------------------------------------------------------

  var RARITIES = ["trash", "common", "uncommon", "rare", "epic", "legendary"];
  var ENTRY_TYPES = [
    ["fish", "Fish"],
    ["trophy", "Trophy"],
    ["message", "Message"],
    ["extra", "Extra"]
  ];
  // [value saved in the JSON, label shown in the dropdown]
  var WEATHER = [["clear", "Clear"], ["rain", "Rain"], ["thunder", "Thunder"], ["clear_or_rain", "Clear or rain"],
    ["clear_or_thunder", "Clear or thunder"], ["rain_or_thunder", "Rain or thunder"]];
  // snake_case values -> [value, "Readable label"] pairs, e.g. "full_moon" -> ["full_moon", "Full moon"].
  function readable(values) {
    return values.map(function (v) { var s = v.replace(/_/g, " "); return [v, s.charAt(0).toUpperCase() + s.slice(1)]; });
  }
  // The value of a dropdown option, whether it is a plain value or a [value, label] pair.
  function optValue(o) { return Array.isArray(o) ? o[0] : o; }
  var MOON_PHASES = readable(["full_moon", "waning_gibbous", "third_quarter", "waning_crescent", "new_moon", "waxing_crescent", "first_quarter", "waxing_gibbous"]);
  var SEASONS = readable(["all", "early_spring", "mid_spring", "late_spring", "early_summer", "mid_summer", "late_summer",
    "early_autumn", "mid_autumn", "late_autumn", "early_winter", "mid_winter", "late_winter"]);
  var COUNT_TYPES = readable(["total", "unique", "all"]);
  var SWEETSPOT_TYPES = ["normal", "mushroom", "freeze", "treasure", "tnt", "deepslate", "leaf", "dripstone",
    "cloud", "glowing", "sculk", "mirage"].map(function (s) { return "starcatcher:" + s; });
  var SPOT_TEXTURES = ["starcatcher:textures/gui/minigame/spots/normal.png"];
  var TANKS = ["surface", "sky", "cave", "icy", "deep_dark", "lava_overworld", "nether", "end", "end_void"]
    .map(function (s) { return "starcatcher:textures/gui/minigame/tanks/" + s + ".png"; });

  var DEFAULT_TEXTURES = {
    buttons: "starcatcher:textures/gui/minigame/buttons.png",
    handle: "starcatcher:textures/gui/minigame/handle.png",
    rod: "starcatcher:textures/gui/minigame/rod.png",
    tank: "starcatcher:textures/gui/minigame/tanks/surface.png",
    treasure: "starcatcher:textures/gui/minigame/treasure.png",
    wheels: "starcatcher:textures/gui/minigame/wheels.png"
  };

  var DEFAULT_SWEETSPOT = {
    color_as_int: -15732736,
    hitbox_size_in_pixels: 22,
    is_flip: false,
    moving_rate: 0,
    reward: 15,
    sweetspot_type: "starcatcher:normal",
    texture_path: "starcatcher:textures/gui/minigame/spots/normal.png",
    vanishing_rate: 0
  };

  var LOOKS_LIKE = ["overworld", "the_nether", "the_end"];
  // Dimension group entries can also turn on the star sky (no fish are restricted to it)
  var DIMENSION_GROUPS = LOOKS_LIKE.concat([["constellations", "constellations (star sky)"]]);

  // Suggestions shown under text fields (players can still type anything).
  var SUGGEST = {
    dimension: ["overworld", "the_nether", "the_end"],
    fluid: ["minecraft:water", "minecraft:lava"],
    bait: ["starcatcher:cherry_bait", "starcatcher:dripstone_bait", "starcatcher:gunpowder_bait",
      "starcatcher:legendary_bait", "starcatcher:lush_bait", "starcatcher:meteorological_bait",
      "starcatcher:murkwater_bait", "starcatcher:sculk_bait", "starcatcher:targeted_bait"],
    structure: ["minecraft:ocean_ruin_cold", "minecraft:ocean_ruin_warm", "minecraft:shipwreck",
      "minecraft:monument", "minecraft:end_city", "minecraft:fortress", "minecraft:bastion_remnant",
      "minecraft:ancient_city", "minecraft:trail_ruins", "minecraft:village_plains"]
  };

  // ---------------------------------------------------------------------
  // Schemas. Each field: { k, label, type, ...options }.
  //   int / float / text / id / bool / select / color
  //   idlist   - list of ids (tags allowed with tags:true)
  //   enumlist - list of values picked from options
  //   map      - object of key -> int, keys typed (id) or picked (options)
  //   objlist  - list of small objects with their own fields
  //   sweetspot - one sweetspot object
  //   restrictions - list of fish restrictions
  //   restrictiongroups - list of lists of fish restrictions
  //   sweetspots / modifiers - lists of sweetspots / minigame modifiers
  // opt:true means "leave out of the JSON when empty".
  // ---------------------------------------------------------------------

  var TRANSLATION = { k: "translation_override", label: "Guide text override", type: "text", opt: true, size: "full",
    hint: "Optional translation key shown in the fishing guide instead of the default text." };

  var RESTRICTIONS = [
    { id: "dimension", label: "Dimension", fields: [
      { k: "dimension_entry", label: "Dimension group", type: "selectCustom", options: LOOKS_LIKE, def: "overworld", customType: "text", customPlaceholder: "aether", pair: true,
        hint: "overworld, the_nether or the_end, or Custom for any name set by a Dimension group. Modded dimensions that count as one of these work too." }] },
    { id: "biome", label: "Biomes", fields: [
      { k: "biomes", label: "Biomes", type: "idlist", tags: true, addLabel: "Add biome",
        hint: "Biome ids or #tags. The fish bites in any of these." },
      { k: "blacklist", label: "Blacklist", type: "idlist", tags: true, addLabel: "Add biome",
        hint: "Biomes to exclude even if they match above." },
      { k: "hover_translation", label: "Hover text", type: "text", opt: true, size: "full" }] },
    { id: "biome_bias", label: "Biome bias", fields: [
      { k: "biomes", label: "Biomes", type: "idlist", tags: true, addLabel: "Add biome",
        hint: "Biome ids or #tags. The fish is more likely to bite in these, but can still bite anywhere else." },
      { k: "extra_chance", label: "Extra chance", type: "int", def: 5 }] },
    { id: "fluid", label: "Fluid", fields: [
      { k: "fluids", label: "Fluids", type: "idlist", suggest: "fluid", addLabel: "Add fluid" }] },
    { id: "elevation_restriction", label: "Height range", fields: [
      // One "yrange" control edits both min_y and max_y: Above / Below use the Java int limits,
      // like the mod's own ABOVE_FIFTY (50, Integer.MAX_VALUE) and BELOW_ZERO (Integer.MIN_VALUE, 0).
      { k: "range", label: "Range", type: "yrange", min: 50, max: 320,
        hint: "Above: the fish bites from this Y upward.\n\nBelow: the fish bites from this Y downward.\n\nBetween: the fish bites from Min Y to Max Y." }],
      // check(item): a problem with the values as a whole, or null. Shown on the card and blocks Generate.
      check: function (r) {
        return typeof r.min_y === "number" && typeof r.max_y === "number" && r.min_y >= r.max_y ? "Min Y must be lower than Max Y." : null;
      },
      checkFields: ["min_y", "max_y"] }, // boxes that turn red while check() fails
    { id: "position_restriction", label: "Position", fields: [
      // same control as the height range, once for each axis (both ends inclusive, and optional in the JSON)
      { k: "x", label: "X range", type: "yrange", keys: ["min_x", "max_x"], unit: "X", min: 0, max: 100, any: true,
        hint: "The X coordinate the bobber has to be at. Pick Any to not limit it." },
      { k: "z", label: "Z range", type: "yrange", keys: ["min_z", "max_z"], unit: "Z", min: 0, max: 100, any: true,
        hint: "The Z coordinate the bobber has to be at. Pick Any to not limit it." }],
      check: function (r) {
        if (typeof r.min_x === "number" && typeof r.max_x === "number" && r.min_x > r.max_x) return "Min X can't be higher than Max X.";
        if (typeof r.min_z === "number" && typeof r.max_z === "number" && r.min_z > r.max_z) return "Min Z can't be higher than Max Z.";
        return null;
      } },
    { id: "elevation_bias", label: "Height bias", fields: [
      { k: "best_y", label: "Best Y", type: "int", def: 0 },
      { k: "range", label: "Range", type: "int", def: 10 }] },
    { id: "weather_restriction", label: "Weather", fields: [
      { k: "weather", label: "Weather", type: "select", options: WEATHER, def: "rain" }] },
    { id: "daytime_restriction", label: "Time of day", fields: [
      { k: "ranges", label: "Time ranges", type: "objlist", addLabel: "Add range",
        hint: "In ticks: 0 = sunrise, 6000 = noon, 12000 = sunset, 18000 = midnight, 24000 = next sunrise.",
        fields: [{ k: "min", label: "From", type: "int", def: 0 }, { k: "max", label: "To", type: "int", def: 12000 }] }] },
    { id: "daytime_bias", label: "Time of day bias", fields: [
      { k: "best_daytime", label: "Best time (ticks)", type: "int", def: 6000 },
      { k: "range", label: "Range (ticks)", type: "int", def: 2000 },
      { k: "extra_chance_at_best", label: "Extra chance at best", type: "int", def: 5 }] },
    { id: "moon_phase", label: "Moon phase", fields: [
      { k: "allowed_phases", label: "Allowed phases", type: "enumlist", options: MOON_PHASES, addLabel: "Add phase" }] },
    { id: "light_level_restriction", label: "Light level", fields: [
      { k: "min_light", label: "Min light", type: "int", def: 0 },
      { k: "max_light", label: "Max light", type: "int", def: 15 }] },
    { id: "bait", label: "Bait", fields: [
      { k: "baits", label: "Baits", type: "map", keyType: "id", suggest: "bait", def0: 100, addLabel: "Add bait",
        hint: "Bait item id and how much it adds to the chance." },
      { k: "force_add_to_fish_in_area", label: "Show in 'fish in area' even without the bait", type: "bool", def: false }] },
    { id: "luck_restriction", label: "Luck", fields: [
      { k: "requirement", label: "Luck required", type: "int", def: 1 }] },
    { id: "score_restriction", label: "Angler score", fields: [
      // same control as the height range, on min_score and max_score (both inclusive)
      { k: "range", label: "Range", type: "yrange", keys: ["min_score", "max_score"], unit: "score", min: 100, max: 500, above: true,
        hint: "The player's Angler Score, shown on the guide's stats page. Every catch adds points by rarity, perfect catches count twice and golden ones count 10 times more.\n\n" +
          "Above: this score or more.\n\nBelow: this score or less.\n\nBetween: from Min to Max score." }],
      check: function (r) {
        return typeof r.min_score === "number" && typeof r.max_score === "number" && r.min_score > r.max_score ? "Min score can't be higher than Max score." : null;
      },
      checkFields: ["min_score", "max_score"] },
    { id: "season", label: "Seasons", fields: [
      { k: "season_extra_chance", label: "Seasons", type: "map", options: SEASONS, def0: 5, addLabel: "Add season",
        hint: "Extra chance during each season.\n\nIf the current season doesn't match any of the selected seasons, the fish won't be catchable." }] },
    { id: "structure_restriction", label: "Structure", fields: [
      { k: "structure", label: "Structures", type: "idlist", suggest: "structure", addLabel: "Add structure" }] },
    { id: "percentage_chance", label: "Percentage chance", fields: [
      { k: "chance", label: "Chance (0 to 1)", type: "float", def: 0.1 }] },
    { id: "caught_limit", label: "Catch limit", fields: [
      { k: "limit", label: "Max times a player can catch it", type: "int", def: 1 }] },
    { id: "caught_fish", label: "Specific fish caught", fields: [
      { k: "fishes", label: "Fish entries", type: "idlist", suggest: "fishIds", addLabel: "Add fish",
        hint: "Fish entry ids, e.g. `starcatcher:aurora`. The player needs to have caught every one of them at least once." }] },
    { id: "advancement", label: "Advancement", fields: [
      { k: "advancement", label: "Advancement", type: "id", hint: "Advancement id, e.g. `starcatcher:catch_golden_fish`. The player needs to have completed it." }] },
    { id: "mora_jai_count", label: "Mora Jai Boxes solved", fields: [
      { k: "count", label: "Minimum boxes solved", type: "int", def: 1,
        hint: "Boxes opened within 32 blocks of the player count too." }] },
    { id: "rarity_count", label: "Fish caught requirement", fields: [
      { k: "rarities", label: "Requirements", type: "objlist", addLabel: "Add requirement", fields: [
        { k: "rarity", label: "Rarity", type: "select", opt: true, options: [["", "Any rarity"]].concat(readable(RARITIES.concat(["golden"]))) },
        { k: "count", label: "Count", type: "int", def: 10 },
        { k: "count_type", label: "Count type", type: "select", options: COUNT_TYPES, def: "total" }] }] },
    { id: "any_of", label: "Any of", hint: "Passes when at least one of its groups does. If more than one passes, the one with the highest chance is used.", fields: [
      { k: "groups", label: "Groups", type: "restrictiongroups", addLabel: "Add group",
        hint: "Every restriction in a group has to pass for that group to count." }] },
    { id: "none_of", label: "None of", hint: "The fish can't bite while any of these restrictions pass.", fields: [
      { k: "restrictions", label: "Restrictions", type: "restrictions",
        hint: "Biome bias, Time of day bias and Bait are ignored here, since they only add extra chance." }] }
  ];

  // Restriction help text shows in (?) bubbles instead of under the fields.
  TRANSLATION.tip = true;
  (function tipAll(fields) {
    fields.forEach(function (f) { f.tip = true; if (f.fields) tipAll(f.fields); });
  })(RESTRICTIONS.reduce(function (all, r) { return all.concat(r.fields); }, []));

  var MODIFIERS = [
    { id: "spawn_sweetspots", label: "Spawn extra sweetspots", fields: [
      { k: "chance", label: "Chance", type: "float", def: 0.3 },
      { k: "cooldown", label: "Cooldown (ticks)", type: "int", def: 100 },
      { k: "sudoku_vanish", label: "Remove once fully vanished", type: "bool", def: false },
      { k: "sweetspot", label: "Sweetspot", type: "sweetspot" }] },
    { id: "add_basic_sweetspot", label: "Add sweetspot", fields: [
      { k: "sweetspot_to_add", label: "Sweetspot", type: "sweetspot" }] },
    { id: "mycelium", label: "Mycelium", fields: [
      { k: "max_mycelium", label: "Max mycelium", type: "int", def: 6, tip: true, hint: "How much mycelium can grow. Each claw hit grows one, and the handle slows down as it grows." },
      { k: "removed_per_leg", label: "Removed per leg", type: "int", def: 1, tip: true, hint: "How much mycelium each leg hit removes." }],
      hint: "Made for the Pure Strain's leg and claw sweetspots, so it does nothing without them." },
    { id: "freeze_on_miss", label: "Freeze on miss", fields: [
      { k: "length", label: "Length (ticks)", type: "int", def: 40 },
      { k: "rampTime", label: "Ramp time (ticks)", type: "int", def: 10 }] },
    { id: "burn_on_miss", label: "Burn on miss", fields: [
      { k: "length", label: "Length (ticks)", type: "int", def: 40 },
      { k: "ramp_time", label: "Ramp time (ticks)", type: "int", def: 10 },
      { k: "extra_speed", label: "Extra speed", type: "int", def: 20 }] },
    { id: "flip_sweetspots_on_miss", label: "Flip sweetspots on miss", fields: [
      { k: "chance", label: "Chance", type: "float", def: 0.05 }] },
    { id: "move_sweetspots_on_miss", label: "Move sweetspots on miss", fields: [] },
    { id: "multi_layer", label: "Multiple layers", fields: [
      { k: "max_layers", label: "Max layers", type: "int", def: 2 }] },
    { id: "base_spawn_treasure", label: "Base treasure chance", fields: [],
      hint: "Each hit can spawn a treasure, with the chance set for the fish's rarity in the server config. It's in the mod's default minigame modifiers." },
    { id: "spawn_treasure", label: "Spawn treasure", fields: [
      { k: "chance", label: "Chance", type: "float", def: 0.1 }] },
    { id: "spawn_treasure_on_hit_x", label: "Treasure after X hits", fields: [
      { k: "hits_to_spawn_treasure", label: "Hits", type: "int", def: 5 }] },
    { id: "adjust_hp", label: "Adjust HP", fields: [{ k: "multiplier", label: "Multiplier", type: "float", def: 1 }] },
    { id: "adjust_decay_rate", label: "Adjust decay rate", fields: [{ k: "multiplier", label: "Multiplier", type: "float", def: 1 }] },
    { id: "adjust_penalty_rate", label: "Adjust miss penalty", fields: [{ k: "multiplier", label: "Multiplier", type: "float", def: 1 }] },
    { id: "adjust_handle_speed", label: "Adjust handle speed", fields: [{ k: "multiplier", label: "Multiplier", type: "float", def: 1 }] },
    { id: "adjust_moving_sweetspots", label: "Adjust sweetspot movement", fields: [{ k: "multiplier", label: "Multiplier", type: "float", def: 1 }] },
    { id: "adjust_vanishing_rate", label: "Adjust vanishing rate", fields: [{ k: "multiplier", label: "Multiplier", type: "float", def: 1 }] },
    { id: "teleport", label: "Teleporting sweetspots", fields: [] },
    { id: "pull_down", label: "Pull down", fields: [] },
    { id: "deep_dark", label: "Deep dark", fields: [
      { k: "sculk_darkness", label: "Sculk darkness", type: "int", def: 40, tip: true, hint: "How much darkness hitting a sculk sweetspot adds." },
      { k: "other_darkness", label: "Other darkness", type: "int", def: 0, tip: true, hint: "How much darkness hitting any other sweetspot adds. Glowing ones never add any." }] },
    { id: "add_leaves_spots", label: "Leaf sweetspots", fields: [] },
    { id: "bounce_back", label: "Bounce back", fields: [] },
    { id: "rebound", label: "Rebound", fields: [],
      hint: "Hitting a sweetspot right after a miss gives back the progress lost." },
    { id: "forgive_first_miss", label: "Forgive first miss", fields: [],
      hint: "The first miss has no penalty and doesn't ruin a perfect catch." },
    { id: "freeze_fish_on_miss", label: "Freeze fish on miss", fields: [
      { k: "length", label: "Length (ticks)", type: "int", def: 100, tip: true, hint: "How long the fish can't swim away for after a miss." }] },
    { id: "combo", label: "Combo", fields: [
      { k: "speed_per_hit", label: "Speed per hit", type: "float", def: 0.05, tip: true, hint: "Extra handle speed for each hit in a row. 0.05 is 5% more." },
      { k: "reward_per_hit", label: "Progress per hit", type: "float", def: 0.1, tip: true, hint: "Extra progress for each hit in a row. 0.1 is 10% more." },
      { k: "max_hits", label: "Max hits", type: "int", def: 10, tip: true, hint: "Hits in a row after this don't add any more." }] },
    { id: "hot_spot", label: "Burning sweetspot", fields: [
      { k: "multiplier", label: "Progress multiplier", type: "float", def: 2, tip: true, hint: "Multiplies the progress from hitting the burning sweetspot." }],
      hint: "Keeps one sweetspot on fire. Hitting it sets the handle on fire, and the fire jumps to another one." },
    { id: "last_stand", label: "Last stand", fields: [
      { k: "threshold", label: "Threshold", type: "float", def: 0.2, tip: true, hint: "Works while progress is below this much of the HP. 0.2 is 20%." },
      { k: "multiplier", label: "Progress multiplier", type: "float", def: 2 }],
      hint: "Hits give more progress while the fish is about to escape." },
    { id: "split_sweetspots", label: "Splitting sweetspots", fields: [
      { k: "reward_multiplier", label: "Progress multiplier", type: "float", def: 0.5, tip: true, hint: "How much progress each half gives compared to the sweetspot that split. 0.5 is half." }],
      hint: "Green sweetspots burst into two smaller ones when hit. The halves fade away and don't split again." },
    { id: "extra_starting_progress", label: "Extra starting progress", fields: [
      { k: "extra_progress", label: "Extra progress", type: "float", def: 0.25, tip: true, hint: "How much of the HP the minigame starts with, on top of the normal start. 0.25 is 25%." }] },
    { id: "flip_every_hit", label: "Flip every hit", fields: [] },
    { id: "stop_decay_on_hit", label: "Stop decay on hit", fields: [] },
    { id: "bigger_green_sweetspots", label: "Bigger sweetspots", fields: [] },
    { id: "prevent_frozen", label: "Prevent freezing", fields: [] },
    { id: "never_lose", label: "Never lose", fields: [] },
    { id: "disable_hit_sounds", label: "Disable hit sounds", fields: [] },
    { id: "disable_miss_sounds", label: "Disable miss sounds", fields: [] },
    { id: "kimbe_marker", label: "Kimbe marker", fields: [] }
  ];

  // Catch modifiers: change what bites and what you get, rather than the minigame.
  // They work on items, enchantments, effects and the default catch modifiers.
  var CHANCE_TIP = "0 to 1. 1 means always, 0.5 means half the time.";
  var CATCH_MODIFIERS = [
    { id: "extra_golden_chance", label: "Extra golden chance", fields: [
      { k: "weight", label: "Extra chance", type: "float", def: 0.01, tip: true, hint: "Added to the chance of the fish being golden. 0.01 is 1% more." },
      { k: "only_for_perfect_catch", label: "Only for perfect catches", type: "bool", def: false }] },
    { id: "luck_attribute", label: "Golden chance from luck", fields: [
      { k: "max_golden_chance", label: "Max golden chance", type: "float", def: 0.1, tip: true, hint: "Extra golden chance at the most luck. 0.1 is 10% more." },
      { k: "luck_for_max_chance", label: "Luck for max chance", type: "float", def: 50, tip: true, hint: "How much luck gives the max chance. Each point of luck adds less than the last." }],
      hint: "Makes golden fish more likely the more luck the player has. It's in the mod's default catch modifiers." },
    { id: "adjust_lure_time", label: "Adjust lure time", fields: [
      { k: "min_ticks_multiplier", label: "Min ticks multiplier", type: "float", def: 1, tip: true, hint: "Multiplies the shortest wait before a bite. Lower is faster." },
      { k: "max_ticks_multiplier", label: "Max ticks multiplier", type: "float", def: 1, tip: true, hint: "Multiplies the longest wait before a bite. Lower is faster." },
      { k: "chance_every_tick_multiplier", label: "Bite chance multiplier", type: "float", def: 1, tip: true, hint: "Multiplies the chance of a bite every tick. Higher is faster." }] },
    { id: "increase_chance", label: "Increase chance of a fish", fields: [
      { k: "fish", label: "Fish entry", type: "id", def: "", tip: true, hint: "The fish entry's id, e.g. `starcatcher:aurora`." },
      { k: "extra_chance", label: "Extra chance", type: "int", def: 10, tip: true, hint: "Added to that fish's base chance." }] },
    { id: "allowed_rarities", label: "Only these rarities", fields: [
      { k: "rarities", label: "Rarities", type: "enumlist", options: readable(RARITIES), addLabel: "Add rarity" }] },
    { id: "restricted_rarities", label: "Not these rarities", fields: [
      { k: "rarities", label: "Rarities", type: "enumlist", options: readable(RARITIES), addLabel: "Add rarity" }] },
    { id: "extra_base_catch", label: "Extra catch", fields: [
      { k: "count", label: "Count", type: "int", def: 1, tip: true, hint: "How many extra of the caught item you get." },
      { k: "only_for_perfect_catch", label: "Only for perfect catches", type: "bool", def: false }] },
    { id: "award_treasure_on_perfect_catch", label: "Treasure on perfect catch", fields: [
      { k: "chance", label: "Chance", type: "float", def: 0.5, tip: true, hint: CHANCE_TIP }] },
    { id: "new_catch_increase", label: "New catch increase", fields: [
      { k: "increase", label: "Increase", type: "int", def: 5, tip: true, hint: "Extra chance for fish the player has never caught." }] },
    { id: "new_golden_increase", label: "New golden increase", fields: [
      { k: "increase", label: "Increase", type: "int", def: 5, tip: true, hint: "Extra chance for fish the player hasn't caught golden yet." }] },
    { id: "roll_percentile", label: "Bigger fish", fields: [
      { k: "rolls", label: "Extra rolls", type: "int", def: 1, tip: true, hint: "Size is rolled this many extra times, keeping the biggest." }] },
    { id: "faster_lure_on_perfect_streak", label: "Faster bites on perfect streak", fields: [
      { k: "decrease_per_catch", label: "Decrease per catch", type: "float", def: 0.05, tip: true, hint: "How much shorter the wait gets for each perfect catch in a row. 0.05 is 5%." },
      { k: "max_decrease", label: "Max decrease", type: "float", def: 0.5 }] },
    { id: "extra_catch_on_perfect_streak", label: "Extra catch on perfect streak", fields: [
      { k: "max_extra", label: "Max extra", type: "int", def: 10, tip: true, hint: "Every perfect catch in a row brings one more extra fish, up to this many." }] },
    { id: "fishing_frenzy", label: "Fishing frenzy", fields: [
      { k: "bite_ticks", label: "Bite time (ticks)", type: "int", def: 20, tip: true, hint: "How long a fish takes to bite during a frenzy." },
      { k: "speed_per_catch", label: "Speed per catch", type: "float", def: 0.1, tip: true, hint: "Extra handle speed for each perfect catch in a row. 0.1 is 10% more." },
      { k: "golden_chance_per_catch", label: "Golden chance per catch", type: "float", def: 0.002, tip: true, hint: "Extra golden chance for each perfect catch in a row. 0.002 is 0.2% more." }],
      hint: "Perfect catches start a frenzy that lasts until the player loses a fish or lands one without a perfect catch." },
    { id: "bigger_fish_on_hits", label: "Bigger fish on hits", fields: [
      { k: "hits_per_roll", label: "Hits per roll", type: "int", def: 3, tip: true, hint: "Size is rolled an extra time for every this many hits in a row, keeping the biggest." },
      { k: "max_rolls", label: "Max rolls", type: "int", def: 5 }] },
    { id: "treasure_on_distance", label: "Treasure on distance", fields: [
      { k: "chance_per_block", label: "Chance per block", type: "float", def: 0.005, tip: true, hint: "Treasure chance for each block between the player and the bobber. 0.005 is 0.5%." },
      { k: "max_chance", label: "Max chance", type: "float", def: 0.4 }] },
    { id: "storm_chaser", label: "Storm chaser", fields: [
      { k: "rain_lure_multiplier", label: "Rain lure multiplier", type: "float", def: 0.6, tip: true, hint: "Multiplies the wait before a bite while it rains. Lower is faster." },
      { k: "thunder_treasure_chance", label: "Thunder treasure chance", type: "float", def: 1, tip: true, hint: "Chance of a treasure on perfect catches during a thunderstorm. 1 is always." }] },
    { id: "familiar_fish", label: "Familiar fish", fields: [
      { k: "decrease_per_catch", label: "Decrease per catch", type: "float", def: 0.01, tip: true, hint: "How much the decay and miss penalty go down for each time the player caught that fish. 0.01 is 1%." },
      { k: "max_decrease", label: "Max decrease", type: "float", def: 0.25 }] },
    { id: "one_that_got_away", label: "The one that got away", fields: [
      { k: "extra_progress", label: "Extra progress", type: "float", def: 0.25, tip: true, hint: "How much of the HP the minigame starts with when the fish comes back. 0.25 is 25%." }],
      hint: "A fish that escapes bites again once." },
    { id: "quality_food_roll", label: "Quality food roll", fields: [
      { k: "add_rolls", label: "Extra rolls", type: "float", def: 1 },
      { k: "add_min_chance", label: "Extra min chance", type: "float", def: 0 },
      { k: "only_for_percentile_below", label: "Only below percentile", type: "float", def: 100 },
      { k: "only_for_perfect_catch", label: "Only for perfect catches", type: "bool", def: false },
      { k: "only_for_golden", label: "Only for golden fish", type: "bool", def: false }],
      hint: "For the Quality Food mod. Your catches roll for quality more times." },
    { id: "fish_messages", label: "Messages in a bottle", fields: [
      { k: "chance", label: "Chance", type: "float", def: 0.05, tip: true, hint: CHANCE_TIP }] },
    { id: "mora_jai_treasure", label: "Mora Jai Box treasure", fields: [
      { k: "chance", label: "Chance", type: "float", def: 1, tip: true, hint: CHANCE_TIP }],
      hint: "Treasures are replaced with a Mora Jai Box, which has its own loot inside." },
    { id: "vanilla_fishing_loot", label: "Vanilla fishing loot", fields: [
      { k: "chance", label: "Chance", type: "float", def: 1, tip: true, hint: CHANCE_TIP }] },
    { id: "force_fish_entity", label: "Catch the entity", fields: [
      { k: "weight", label: "Chance", type: "float", def: 1, tip: true, hint: CHANCE_TIP + "\n\nCatches the fish's entity instead of its item." }] },
    { id: "force_select_fish_from_entry", label: "Force a fish", fields: [
      { k: "entry", label: "Fish entry", type: "id", def: "", tip: true, hint: "The fish entry's id, e.g. `starcatcher:aurora`." },
      { k: "chance", label: "Chance", type: "float", def: 1, tip: true, hint: CHANCE_TIP }] },
    { id: "ignore_daytime_restrictions", label: "Ignore time of day", fields: [
      { k: "weight", label: "Chance", type: "float", def: 1, tip: true, hint: CHANCE_TIP }] },
    { id: "ignore_weather_restrictions", label: "Ignore weather", fields: [
      { k: "weight", label: "Chance", type: "float", def: 1, tip: true, hint: CHANCE_TIP }] },
    { id: "hide_catch", label: "Hide catch", fields: [
      { k: "weight", label: "Chance", type: "float", def: 1, tip: true, hint: CHANCE_TIP + "\n\nThe player can't see what they are catching." }] },
    { id: "boost_throw_speed", label: "Boost throw speed", fields: [
      { k: "multiplier", label: "Multiplier", type: "float", def: 2 }] },
    { id: "survives_lava", label: "Lava fishing", fields: [] },
    { id: "no_gravity", label: "No gravity", fields: [] },
    { id: "cancel_golden", label: "No golden fish", fields: [] },
    { id: "skip_minigame", label: "Skip minigame", fields: [] },
    { id: "trigger_skip_minigame", label: "Trigger minigame skip", fields: [] },
    { id: "skip_minigame_if_trigger_found", label: "Skip minigame if triggered", fields: [] },
    { id: "remove_base_fished_item", label: "Remove caught item", fields: [] },
    { id: "extra_exp_based_on_performance", label: "Extra exp from performance", fields: [] },
    { id: "fish_of_the_day", label: "Fish of the Day", fields: [
      { k: "golden_chance", label: "Golden chance", type: "float", def: 0.1, tip: true, hint: "Extra chance for the Fish of the Day to be golden. 0.1 is 10% more." },
      { k: "weight_multiplier", label: "Weight multiplier", type: "int", def: 5, tip: true, hint: "Multiplies how likely the Fish of the Day is to bite. 5 makes it 5 times as likely." }],
      hint: "Makes the Fish of the Day bite more often and more likely to be golden. It's in the mod's default catch modifiers." },
    { id: "ftb_teams_share", label: "FTB Teams sharing", fields: [], hint: "For the FTB Teams mod. Every catch is unlocked in the guide of every online team member, if the config allows it." },
    { id: "little_joys", label: "Little Joys loot", fields: [], hint: "For the Little Joys mod." },
    { id: "quality_food", label: "Quality food", fields: [], hint: "For the Quality Food mod." },
    { id: "empty", label: "Empty", fields: [], hint: "Does nothing. Use it with a guide text override to add a tooltip line." }
  ];

  function byType(list) {
    var map = {};
    list.forEach(function (t) { map["starcatcher:" + t.id] = t; });
    return map;
  }
  var RESTRICTION_BY_TYPE = byType(RESTRICTIONS);
  var MODIFIER_BY_TYPE = byType(MODIFIERS);
  var CATCH_BY_TYPE = byType(CATCH_MODIFIERS);
  var ANY_MODIFIER_BY_TYPE = byType(CATCH_MODIFIERS.concat(MODIFIERS));
  // Item, enchantment and effect modifiers can be either kind, so the picker shows both groups.
  var ANY_MODIFIER_GROUPS = [{ label: "Catch modifiers", items: CATCH_MODIFIERS }, { label: "Minigame modifiers", items: MODIFIERS }];

  // ---------------------------------------------------------------------
  // Kinds of entries. `file` is the data map the entry goes in, `list` the "add" list file.
  // Fish and fish tags are files of their own.
  // ---------------------------------------------------------------------

  var MOD = "starcatcher";
  var KEY_TAG_HINT = "\n\nA #tag works too, for every entry in that tag.";
  var KINDS = {
    fish: { label: "Fish", cls: "k-fish" },
    tag: { label: "Fish tag", cls: "k-tag" },
    // Plain Minecraft tags. `key` is the tag id (e.g. starcatcher:hooks); entries with the same id
    // go in one file, which only adds to the tag (never replaces what other packs put in it).
    // tagDir: [folder from 1.21 on, folder on 1.20.1].
    // `tags` lists the mod's own tags of that kind (SCTags.java) for the dropdown, with what each does.
    item_tag: { label: "Item tag", cls: "k-tag", tagDir: ["item", "items"], what: "item", plural: "Items",
      example: "starcatcher:hooks", valueExample: "mymod:gold_hook", suggestValue: "modItems", tags: [
        ["hooks", "Items that go in a rod's hook slot."],
        ["bobbers", "Items that go in a rod's bobber slot."],
        ["baits", "Items that go in a rod's bait slot."],
        ["storable_fishes", "Items that go in a tackle box's fish slot and in fish crates."],
        ["placeable_in_tackle_box", "Items that go in a tackle box's normal slots, if the config restricts them to this tag (it does by default)."],
        ["has_targeted_bait", "Fish that can be crafted into a targeted bait. The bait then makes that fish more likely to be caught."],
        ["has_radar_layer", "Items that show the fish radar while held or worn."],
        ["has_tracker_layer", "Items that show the fish tracker while held."],
        ["has_star_sky", "Items that show the star sky at night while held. Looking at a star only shows its fish while scoping with a spyglass."],
        ["has_farmland_interaction", "Items that can dig worms out of farmland when used on it, if the config allows it."]
      ] },
    block_tag: { label: "Block tag", cls: "k-tag", tagDir: ["block", "blocks"], what: "block", plural: "Blocks",
      example: "minecraft:dirt", valueExample: "mymod:rich_mud", suggestValue: "farmland" },
    biome_tag: { label: "Biome tag", cls: "k-tag", tagDir: ["worldgen/biome", "worldgen/biome"], what: "biome", plural: "Biomes",
      example: "starcatcher:is_ocean", valueExample: "mymod:coral_sea", tags: [
        "is_cold_lake", "is_cold_river", "is_frozen_ocean", "is_cold_ocean", "is_ice_spikes", "is_warm_lake", "is_warm_river", "is_warm_ocean",
        "is_ocean", "is_normal_ocean", "is_lukewarm_ocean", "is_deep_ocean", "is_river",
        "is_beach", "is_swamp", "is_normal_swamp", "is_mangrove_swamp", "is_cherry_grove", "is_mushroom_fields", "is_sunflower_plains", "is_savanna", "is_taiga",
        "is_forest", "is_flower_forest", "is_birch_forest", "is_dark_forest", "is_pale_garden", "is_jungle", "is_bamboo_jungle",
        "is_lush_caves", "is_dripstone_caves", "is_deep_dark",
        "is_crimson_forest", "is_warped_forest", "is_soul_sand_valley", "is_basalt_deltas", "is_end", "is_end_main_island"
      ].map(function (t) {
        return [t, "Biomes that count as “" + t.slice(3).replace(/_/g, " ") + "” for fish restricted to the #starcatcher:" + t + " biome tag."];
      }) },
    item_modifiers: { label: "Item modifiers", cls: "k-modifiers", file: "item/modifiers", keyLabel: "Item", suggest: "modItems",
      keyHint: "The item that gives these modifiers, e.g. `starcatcher:copper_hook`. Hooks, bobbers, baits and hats use them when on the rod or worn.\n\n" +
        "This replaces the item's current modifiers, so add back any of its own you want to keep." + KEY_TAG_HINT },
    enchantment_modifiers: { label: "Enchantment modifiers", cls: "k-modifiers", file: "enchantment/modifiers", keyLabel: "Enchantment", suggest: "enchantments",
      keyHint: "The enchantment that gives these modifiers, e.g. `minecraft:lure`.\n\n" +
        "It counts on the rod being held, the rod's hook, bobber and bait, worn armor, and curios. The modifiers are added once per enchantment level." + KEY_TAG_HINT },
    effect_modifiers: { label: "Effect modifiers", cls: "k-modifiers", file: "mob_effect/modifiers", keyLabel: "Effect", suggest: "effects",
      keyHint: "The potion effect that gives these modifiers while the player has it, e.g. `minecraft:luck`." + KEY_TAG_HINT },
    treasure: { label: "Treasure", cls: "k-treasure", file: "starcatcher/fish/treasures", keyLabel: "Fish entry", suggest: "fishEntries",
      keyHint: "The fish entry this treasure is for, e.g. `starcatcher:aurora`, or a tag like `#starcatcher:rare_entries`.\n\nThis is the reward the player gets when they catch treasure while fishing for that fish." },
    // Not in KIND_ORDER: picked from the treasure choice that "+ Treasure" shows.
    global_treasure: { label: "Global treasure", cls: "k-treasure" },
    box_loot: { label: "Mora Jai Box loot", cls: "k-treasure" },
    // One kind per puzzle file. The menu only shows the first, and the editor's Difficulty switches between them.
    // clicks: how many clicks the mod's own puzzles of that difficulty take.
    mora_jai_easy: { label: "Easy Mora Jai Box", menu: "Mora Jai Box", cls: "k-treasure", list: "mora_jai/easy", clicks: [5, 7] },
    mora_jai_medium: { label: "Medium Mora Jai Box", noMenu: true, cls: "k-treasure", list: "mora_jai/medium", clicks: [8, 11] },
    mora_jai_hard: { label: "Hard Mora Jai Box", noMenu: true, cls: "k-treasure", list: "mora_jai/hard", clicks: [12, 18] },
    star: { label: "Star", cls: "k-star", file: "starcatcher/fish/star", keyLabel: "Fish entry", suggest: "fishIds",
      keyHint: "The fish entry this star belongs to, e.g. `starcatcher:aurora`.\n\nThe star shows in the night sky while holding a spyglass, and its fish can be picked as the Fish of the Day on nights the star is out." + KEY_TAG_HINT },
    tackle_skin: { label: "Tackle skin", cls: "k-skin", file: "item/tackle_skin", keyLabel: "Template item", suggest: "templates",
      keyHint: "The smithing template that puts this skin on a rod, e.g. `starcatcher:frog_smithing_template`." },
    default_tackle_skin: { label: "Default tackle skin", cls: "k-skin", single: "default_tackle_skin" },
    decoration: { label: "Aquarium decoration", cls: "k-aquarium", file: "item/aquarium_decoration", keyLabel: "Item", suggest: "decorations",
      keyHint: "An item that can be placed inside an aquarium as decoration, e.g. `minecraft:brain_coral`." + KEY_TAG_HINT },
    ground: { label: "Aquarium ground", cls: "k-aquarium", file: "item/aquarium_ground", keyLabel: "Item", suggest: "grounds",
      keyHint: "An item that changes an aquarium's ground when used on it, e.g. `minecraft:sand`." + KEY_TAG_HINT },
    message_background: { label: "Message background", cls: "k-message", file: "dimension_type/message_background", keyLabel: "Dimension type", suggest: "dimensionTypes",
      keyHint: "The dimension type whose messages in a bottle use this background, e.g. `minecraft:overworld`." },
    catch_default: { label: "Default catch modifier", cls: "k-default", list: "default_catch_modifiers" },
    minigame_default: { label: "Default minigame modifier", cls: "k-default", list: "default_minigame_modifiers" },
    dimension: { label: "Dimension group", cls: "k-dimension", list: "dimension_entries" },
    constellation_line: { label: "Constellation line", cls: "k-star", list: "constellation_lines" },
    bonemeal: { label: "Bone meal drop", cls: "k-bonemeal", list: "bonemeal_interaction_drops" },
    fish_restrictions: { label: "Fish restriction change", cls: "k-fish", list: "fish_restriction_modifiers" }
  };
  var KIND_ORDER = ["fish", "fish_restrictions", "tag", "item_tag", "block_tag", "biome_tag", "item_modifiers", "enchantment_modifiers", "effect_modifiers", "treasure", "mora_jai_easy", "mora_jai_medium", "mora_jai_hard", "star", "constellation_line",
    "tackle_skin", "default_tackle_skin", "decoration", "ground", "message_background", "catch_default", "minigame_default", "dimension", "bonemeal"];
  var MAP_KINDS = KIND_ORDER.filter(function (k) { return KINDS[k].file; });
  var LIST_KINDS = KIND_ORDER.filter(function (k) { return KINDS[k].list; });
  // Files that hold a single value, so a pack can only have one entry of each.
  var SINGLE_KINDS = KIND_ORDER.filter(function (k) { return KINDS[k].single; });
  var TAG_KINDS = KIND_ORDER.filter(function (k) { return KINDS[k].tagDir; });
  // data/<namespace>/tags/<folder>/<name>.json for a tag id like "starcatcher:hooks".
  function tagFilePath(kind, id) {
    var parts = String(id || "").split(":");
    var ns = parts.length > 1 ? parts[0] : "minecraft", name = parts.length > 1 ? parts[1] : parts[0];
    return "data/" + (ns || "?") + "/tags/" + KINDS[kind].tagDir[state.pack.version === "1.20.1" ? 1 : 0] + "/" + (name || "?") + ".json";
  }
  function tagListJson(list) {
    var values = [];
    list.forEach(function (e) { (e.data.values || []).forEach(function (v) { values.push(v); }); });
    return { values: values };
  }
  function mapPath(kind) { return "data/" + MOD + "/data_maps/" + KINDS[kind].file + ".json"; }
  function singlePath(kind) { return "data/" + MOD + "/" + KINDS[kind].single + ".json"; }
  function isMoraJai(kind) { return kind.indexOf("mora_jai_") === 0; }
  function listPath(kind) {
    var ns = state.pack.namespace;
    // The mod's own puzzle files are in its namespace and win over a pack's, so puzzles go in one named after the pack.
    if (isMoraJai(kind) && ns === MOD) ns = slugify(state.pack.name) === MOD ? MOD + "_boxes" : slugify(state.pack.name);
    return "data/" + ns + "/starcatcher/" + KINDS[kind].list + ".json";
  }

  // Global treasures. Most fish's treasure is their rarity's loot table, which rolls Minecraft's
  // fishing treasure and runs its loot modifiers too. Each global treasure is a loot table of its
  // own plus a neoforge:add_table loot modifier that adds it to Minecraft's table, or to the table
  // of one rarity (the neoforge:loot_table_id condition), and nothing else.
  var GLOBAL_TREASURE_DIR = "starcatcher_global_treasure";
  var VANILLA_TREASURE = "minecraft:gameplay/fishing/treasure";
  // The rarity is part of the path, so importing a zip can read it back.
  var RARITY_TREASURE_DIR = "starcatcher_rarity_treasure";
  var TREASURE_RARITIES = RARITIES.slice(1); // trash has no treasure
  function rarityTreasure(rarity) { return MOD + ":gameplay/treasure/" + rarity; }
  function hasRarity(e) { return TREASURE_RARITIES.indexOf(e.data.rarity) >= 0; }
  // Mora Jai Box loot works the same way, added to the loot table of one box difficulty.
  // The difficulty is part of the path, so importing a zip can read it back.
  var BOX_LOOT_DIR = "starcatcher_mora_jai_loot";
  var BOX_DIFFICULTIES = readable(["easy", "medium", "hard"]).concat([["extras", "Extras (all difficulties)"]]);
  function isAddedLoot(kind) { return kind === "global_treasure" || kind === "box_loot"; }
  function addedLootDir(e) { return e.kind === "box_loot" ? BOX_LOOT_DIR + "/" + e.data.difficulty : hasRarity(e) ? RARITY_TREASURE_DIR + "/" + e.data.rarity : GLOBAL_TREASURE_DIR; }
  function globalTreasureId(e) { return fishNs(e) + ":" + addedLootDir(e) + "/" + e.path; }
  function globalModifierPath(e) { return "data/" + fishNs(e) + "/loot_modifiers/" + addedLootDir(e) + "/" + e.path + ".json"; }
  var GLM_LIST_PATH = "data/neoforge/loot_modifiers/global_loot_modifiers.json";
  function glmStyle() { return versionById(state.pack.version).glm; }

  // A loot condition or function, in the old ("condition"/"function" key) or 26.3+ ("type" key) style.
  function lootPart(key, type, props) {
    var o = {};
    o[glmStyle() === "single" ? "type" : key] = type;
    return Object.assign(o, props);
  }
  function globalLootTable(e) {
    var d = e.data, single = glmStyle() === "single";
    var entries = (d.stacks || []).map(function (s) {
      var stack = s.stack || {};
      var x = { type: "minecraft:item", name: stack.identifier || "" };
      if (typeof s.weight === "number" && s.weight !== 1) x.weight = s.weight;
      var fns = [];
      if (typeof stack.count === "number" && stack.count !== 1) fns.push(lootPart("function", "minecraft:set_count", { count: stack.count }));
      if (stack.data_components_patch) fns.push(lootPart("function", "minecraft:set_components", { components: clone(stack.data_components_patch) }));
      if (fns.length) x[single ? "modifier" : "functions"] = fns;
      return x;
    });
    var pool = { rolls: 1, entries: entries };
    if (typeof d.chance === "number" && d.chance < 1) {
      var chance = lootPart("condition", "minecraft:random_chance", { chance: d.chance });
      if (single) pool.condition = chance; else pool.conditions = [chance];
    }
    return { type: e.kind === "box_loot" ? "minecraft:chest" : "minecraft:fishing", pools: [pool] };
  }
  function globalModifier(e) {
    var table = e.kind === "box_loot" ? MOD + ":gameplay/mora_jai_box/" + e.data.difficulty : hasRarity(e) ? rarityTreasure(e.data.rarity) : VANILLA_TREASURE;
    var cond = lootPart("condition", "neoforge:loot_table_id", { loot_table_id: table });
    var m = { type: "neoforge:add_table" };
    if (glmStyle() === "single") m.condition = cond; else m.conditions = [cond];
    m.table = globalTreasureId(e);
    return m;
  }

  // The mod's own "add" lists (src/generated/resources/data/starcatcher/starcatcher/). "Replace the
  // mod's data" removes these, which only works when the removed item matches exactly.
  // Golden worms are written differently on each version.
  var GOLDEN_MODIFIERS = [{ type: "starcatcher:extra_golden_chance", weight: 0.1 }, { type: "starcatcher:new_golden_increase", increase: 5 }];
  function goldenWorm(version, id, modifiers) {
    var data = { "starcatcher:caught_fish_info": { rarity: "golden" }, "starcatcher:modifiers": modifiers };
    if (version === "1.20.1") return { data_components_patch: { Count: 1, id: id, tag: data }, identifier: id };
    if (version === "1.21.1") return { data_components_patch: data, identifier: id };
    return { count: 0, data_components_patch: data, identifier: id };
  }
  function bonemealDefaults(version, modifiers) {
    var worms = ["starcatcher:worm", "starcatcher:almighty_worm", "starcatcher:seeking_worm"];
    var out = [];
    [[version === "1.20.1" ? "minecraft:farmland" : "#neoforge:villager_farmlands", [1485, 396, 99, 15, 4, 1]],
      ["farmersdelight:rich_soil_farmland", [50, 30, 20, 5, 3, 2]]].forEach(function (b) {
      worms.forEach(function (w, i) { out.push({ block: b[0], item: { identifier: w }, weight: b[1][i] }); });
      worms.forEach(function (w, i) { out.push({ block: b[0], item: goldenWorm(version, w, modifiers), weight: b[1][i + 3] }); });
    });
    return out;
  }
  // The mod's own list of a kind on the picked version
  function defaultList(kind) {
    return kind === "bonemeal" ? bonemealDefaults(state.pack.version, GOLDEN_MODIFIERS) : DEFAULT_LISTS[kind];
  }
  // Lines between fish stars in the mod's own constellations (constellation_lines.json).
  var CONSTELLATION_LINES = [
    ["deepjaw_herring","joel"],["joel","redscaled_tuna"],["redscaled_tuna","sea_bass"],["sea_bass","dusktail_snapper"],["dusktail_snapper","blue_herring"],
    ["blue_herring","deepjaw_herring"],["sea_bass","ironjaw_herring"],["ironjaw_herring","bigeye_tuna"],["lilac_minnow","king_of_the_frost"],
    ["king_of_the_frost","frostbit_jelly"],["frostbit_jelly","cryospine"],["cryospine","glimmergill"],["glimmergill","king_of_the_frost"],
    ["azure_crystalback_minnow","crystalback_minnow"],["crystalback_minnow","mothfish"],["mothfish","blue_crystal_fin"],["blue_crystal_fin","frostgill_chub"],
    ["frostgill_chub","aurora"],["oasis_sturgeon","cactifish"],["cactifish","sandtail"],["sandtail","mirage_carp"],["mirage_carp","scorchfish"],
    ["scorchfish","agave_bream"],["agave_bream","oasis_sturgeon"],["petaldrift_carp","vesani"],["vesani","pink_koi"],["pink_koi","rose_siamese_fish"],
    ["rose_siamese_fish","blossomfish"],["crystalback_boreal","wintery_pike"],["wintery_pike","blue_ice_pike"],["blue_ice_pike","crystalback_sturgeon"],
    ["crystalback_sturgeon","boreal"],["boreal","crystalback_trout"],["crystalback_trout","icetooth_sturgeon"],["icetooth_sturgeon","crystalback_sturgeon"],
    ["boreal","frostjaw_trout"],["willow_bream","carpenjoe"],["willow_bream","silverfin_pike"],["silverfin_pike","downfall_bream"],
    ["downfall_bream","drifting_bream"],["carpenjoe","hollowbelly_darter"],["hollowbelly_darter","mistback_chub"],["mistback_chub","bluegigi"],
    ["sage_catfish","sludge_catfish"],["sludge_catfish","pale_carp"],["pale_carp","pale_pinfish"],["pale_pinfish","sage_catfish"],["pale_carp","lily_snapper"],
    ["lily_snapper","pinfish"],["pinfish","pale_carp"],["pure_strain","shroomfish"],["shroomfish","petal_bass"],["petal_bass","sunflower_carp"],
    ["sunflower_carp","sporefish"],["sporefish","pure_strain"],["pure_strain","livid_bamboo"],["scorched_bloodsucker","molten_deepslate_crab"],
    ["scorched_bloodsucker","molten_shrimp"],["molten_deepslate_crab","pyrotrout"],["pyrotrout","obsidian_crab"],["obsidian_crab","molten_shrimp"],
    ["molten_shrimp","suneater"],["pyrotrout","obsidian_eel"],["stonefish","whiteveil"],["whiteveil","geode_eel"],["geode_eel","gold_fan"],
    ["gold_fan","dripfin"],["dripfin","morganite"],["geode_eel","black_eel"],["black_eel","fossilized_angelfish"],["fossilized_angelfish","yellowstone_fish"],
    ["yellowstone_fish","stonefish"],["ghostly_pike","deepslatefish"],["deepslatefish","aquamarine_pike"],["aquamarine_pike","dark_amethyst_snapper"],
    ["dark_amethyst_snapper","bright_amethyst_snapper"],["deepslatefish","amethystback"],["amethystback","garnet_mackerel"],["sculkfish","ward"],
    ["ward","glowing_dark"],["cloudfin","sun_seeking_carp"],["sun_seeking_carp","peakdweller"],["sun_seeking_carp","sunny_sturgeon"],
    ["sun_seeking_carp","twilight_koi"],["twilight_koi","rockgill"],["nebula_squid","voidbiter"],["voidbiter","chorus_minnow"],["chorus_minnow","nebula_squid"],
    ["chorus_minnow","purple_carp"],["purple_carp","voidfin"],["voidfin","chorus_crab"],["chorus_crab","charfish"],["charfish","spacejelly"],
    ["spacejelly","end_glow"],["end_glow","dreamliner"],["willish","glowstone_pufferfish"],["glowstone_pufferfish","embergill"],
    ["glowstone_pufferfish","cerberay"],["cerberay","magma_fish"],["magma_fish","glowstone_seeker"],["glowstone_seeker","cinder_squid"],
    ["cinder_squid","scalding_pike"],["scalding_pike","lava_crab"],["lightning_bass","ripple_catfish"],["ripple_catfish","elderscale"],
    ["elderscale","silverveil_perch"],["silverveil_perch","lightning_bass"],["elderscale","obidontiee"],["obidontiee","rainfin"],["rainfin","thunder_bass"],
    ["ripple_catfish","driftfin"],["lush_pike","vivid_moss"],["vivid_moss","mossfin"],["mossfin","the_quarrish"],["the_quarrish","shadowfin"],
    ["shadowfin","vivid_moss"]
  ];
  // The mod's puzzles (mora_jai/easy.json, medium.json and hard.json), as goal/row/row/row.
  var MORA_JAI_PUZZLES = {
    mora_jai_easy: [
      "black/purple purple gray/black black black/orange black black",
      "black/purple gray orange/black orange black/black black black",
      "black/gray black orange/black black purple/orange gray black",
      "black/orange gray purple/black black black/black orange black",
      "black/black black orange/black orange orange/black orange purple",
      "black/black black purple/black orange purple/orange purple black",
      "black/orange black gray/gray purple black/purple black black",
      "black/orange purple gray/black black black/black black gray",
      "black/black orange gray/black black orange/black purple orange",
      "black/orange gray black/orange black black/orange black black",
      "black/black gray orange/black purple purple/black black gray",
      "black/black orange gray/orange black black/black purple orange",
      "black/orange gray black/black black orange/orange black black",
      "black/orange gray black/black black black/purple black orange",
      "black/orange black gray/gray black black/orange purple black",
      "black/black black purple/purple orange black/orange black gray",
      "black/purple orange orange/orange black black/black black purple",
      "black/black gray orange/black purple black/orange black gray",
      "black/purple gray black/purple black gray/black black gray",
      "black/black black gray/black black orange/black gray orange",
      "black/purple black gray/black black orange/black gray orange",
      "black/purple black black/black gray gray/black orange purple",
      "black/black black gray/gray black orange/black gray orange",
      "black/black gray orange/orange purple black/black black purple",
      "black/purple orange black/black black black/orange gray black",
      "black/black black purple/black gray gray/black gray orange",
      "black/orange black gray/black black black/black gray orange",
      "black/black black gray/black orange black/black gray orange",
      "black/purple orange gray/black orange black/purple black black",
      "black/black purple gray/black gray black/orange gray black",
      "black/black black gray/black gray black/orange gray black",
      "black/orange purple purple/black black purple/black black purple",
      "black/orange gray black/black gray orange/black black purple",
      "black/gray orange black/orange gray purple/black black black",
      "black/black gray orange/black black black/gray black black",
      "black/orange orange black/black gray black/black purple orange",
      "black/black purple orange/black gray black/gray orange black",
      "black/black black purple/black purple black/black gray orange",
      "black/purple gray orange/black black gray/black black orange",
      "black/orange black purple/orange black black/orange gray black",
      "black/black orange gray/purple black black/black orange orange",
      "black/black black black/orange purple purple/orange black purple",
      "black/black black gray/purple black black/orange purple black",
      "black/black black orange/black gray black/black gray orange",
      "black/orange black gray/gray black black/black purple orange",
      "black/gray purple black/black black black/black purple orange",
      "black/orange purple orange/black gray black/black black black",
      "black/black black gray/purple orange black/black purple orange",
      "black/purple black gray/black gray black/black orange gray",
      "black/black purple gray/black orange black/purple black orange",
      "black/orange gray black/black purple purple/black black gray",
      "black/gray orange black/black black gray/gray black orange",
      "black/black gray purple/black gray purple/black black gray",
      "black/purple gray purple/black gray gray/black black black",
      "black/purple purple gray/black purple black/purple black black",
      "black/gray purple purple/gray gray black/black black black",
      "black/purple black gray/purple black gray/black black gray",
      "black/purple black gray/gray gray purple/black black black",
      "black/purple purple black/gray gray gray/black black black",
      "black/purple purple gray/black gray purple/black black black",
      "black/gray black purple/gray black gray/black black purple",
      "black/gray purple purple/black gray black/black black gray",
      "black/black purple gray/black gray gray/black black gray",
      "black/purple purple gray/purple black black/black black gray",
      "black/black purple gray/gray black black/black black gray",
      "black/purple purple gray/black gray gray/black black black",
      "black/purple purple gray/gray gray black/black black black"],
    mora_jai_medium: [
      "purple/black yellow yellow/purple purple pink/purple gray purple",
      "orange/orange orange orange/black orange yellow/purple gray pink",
      "orange/orange orange gray/gray orange purple/yellow pink orange",
      "gray/pink orange gray/gray gray gray/orange yellow pink",
      "orange/gray yellow orange/orange orange black/pink orange pink",
      "orange/orange pink orange/yellow orange gray/gray orange orange",
      "gray/gray gray purple/yellow pink gray/orange orange gray",
      "gray/gray purple pink/gray yellow gray/pink gray yellow",
      "orange/gray orange orange/purple orange orange/yellow pink orange",
      "orange/orange purple pink/orange orange orange/pink yellow orange",
      "gray/gray gray gray/orange yellow pink/pink gray yellow",
      "purple/pink purple yellow/purple purple gray/purple orange pink",
      "gray/purple pink gray/yellow orange gray/gray gray purple",
      "gray/orange yellow gray/gray orange gray/gray pink purple",
      "orange/yellow orange purple/gray pink black/orange orange orange",
      "orange/yellow gray orange/orange pink yellow/gray orange orange",
      "orange/orange purple yellow/gray pink orange/gray orange orange",
      "orange/gray orange orange/gray pink yellow/orange gray orange",
      "purple/yellow pink black/purple black purple/gray purple purple",
      "orange/orange orange orange/yellow pink yellow/gray gray orange",
      "purple/black green gray/black purple orange/purple purple purple",
      "gray/yellow green gray/gray yellow gray/black gray gray",
      "green/gray orange yellow/green green green/black black green",
      "yellow/yellow purple orange/green yellow yellow/yellow gray black",
      "purple/black gray green/purple purple black/purple orange purple",
      "purple/purple purple yellow/green black purple/purple black yellow",
      "orange/black orange orange/purple orange gray/green orange yellow",
      "gray/gray green yellow/gray gray orange/gray purple black"],
    mora_jai_hard: [
      "gray/gray yellow gray/gray gray orange/pink green blue",
      "purple/orange blue black/purple yellow purple/purple yellow purple",
      "gray/gray black blue/gray gray gray/green black purple",
      "purple/orange gray purple/purple purple black/purple purple blue",
      "gray/pink yellow green/yellow gray gray/blue gray gray",
      "purple/purple black purple/purple purple yellow/orange blue blue",
      "yellow/yellow yellow yellow/gray gray blue/yellow green pink",
      "gray/gray blue gray/green yellow gray/pink gray gray",
      "green/yellow green blue/yellow green green/green orange pink",
      "yellow/gray yellow yellow/yellow yellow black/blue blue gray",
      "gray/gray gray pink/blue purple purple/gray gray green",
      "yellow/yellow yellow green/yellow gray yellow/gray blue pink",
      "purple/purple yellow orange/purple black purple/orange blue purple",
      "gray/gray blue gray/green gray yellow/pink yellow gray",
      "gray/blue green yellow/gray gray gray/black orange gray",
      "orange/orange orange pink/orange purple blue/gray green orange"]
  };
  function moraJaiDefaults(kind) {
    return MORA_JAI_PUZZLES[kind].map(function (p) {
      var parts = p.split("/");
      return { goal: parts[0], tiles: parts.slice(1) };
    });
  }
  var DEFAULT_LISTS = {
    mora_jai_easy: moraJaiDefaults("mora_jai_easy"),
    mora_jai_medium: moraJaiDefaults("mora_jai_medium"),
    mora_jai_hard: moraJaiDefaults("mora_jai_hard"),
    catch_default: [{ type: "starcatcher:fish_messages", chance: 0.05 }, { type: "starcatcher:little_joys" }, { type: "starcatcher:quality_food" },
      { type: "starcatcher:quality_food_roll", add_rolls: 1 }, { type: "starcatcher:quality_food_roll", add_rolls: 4, only_for_perfect_catch: true },
      { type: "starcatcher:quality_food_roll", add_min_chance: 1, only_for_golden: true },
      { type: "starcatcher:quality_food_roll", add_min_chance: 0.5, add_rolls: 3, only_for_percentile_below: 20 },
      { type: "starcatcher:extra_golden_chance", weight: 0.01 }, { type: "starcatcher:extra_golden_chance", only_for_perfect_catch: true, weight: 0.01 },
      { type: "starcatcher:luck_attribute", max_golden_chance: 0.1, luck_for_max_chance: 50 },
      { type: "starcatcher:ftb_teams_share" }, { type: "starcatcher:fish_of_the_day" }],
    minigame_default: [{ type: "starcatcher:kimbe_marker" }, { type: "starcatcher:base_spawn_treasure" }],
    dimension: [{ dimension: "minecraft:overworld", looks_like: "overworld" }, { dimension: "minecraft:the_nether", looks_like: "the_nether" },
      { dimension: "minecraft:the_end", looks_like: "the_end" }, { dimension: "minecraft:overworld", looks_like: "constellations" }],
    // The mod's constellations, as [from, to] fish entries (starcatcher: left out)
    constellation_line: CONSTELLATION_LINES.map(function (l) { return { from: MOD + ":" + l[0], to: MOD + ":" + l[1] }; }),
    fish_restrictions: [] // the mod has none of its own
  };

  var TACKLE_SKINS = ["base", "pearl", "kimbe", "frog", "colorful", "clear", "king", "valley", "survivor"].map(function (s) { return MOD + ":" + s; });
  var INTERACTIONS = [["starcatcher:simple", "Simple"], ["starcatcher:coral_fan", "Coral fan"], ["starcatcher:kelp", "Kelp"],
    ["starcatcher:seagrass", "Seagrass"], ["starcatcher:sea_pickle", "Sea pickle"], ["starcatcher:bone_meal", "Bone meal"]];
  var GROUND_SAME = "starcatcher:missingno";

  SUGGEST.modItems = ["almighty_worm", "worm", "seeking_worm", "copper_hook", "gold_hook", "stone_hook", "split_hook", "heavy_hook",
    "frozen_hook", "mossy_hook", "shiny_hook", "clear_bobber", "cloud_bobber", "glowing_bobber", "leaf_bobber", "steady_bobber",
    "slimey_bobber", "cherry_bait", "lush_bait", "sculk_bait", "legendary_bait", "fisherman_hat_red"].map(function (s) { return MOD + ":" + s; });
  SUGGEST.enchantments = ["minecraft:lure", "minecraft:luck_of_the_sea", "minecraft:unbreaking", "minecraft:mending"];
  SUGGEST.effects = ["minecraft:luck", "minecraft:unluck", "minecraft:dolphins_grace", "minecraft:conduit_power", "minecraft:night_vision", "minecraft:water_breathing"];
  SUGGEST.fishEntries = ["#starcatcher:trash_entries", "#starcatcher:common_entries", "#starcatcher:uncommon_entries", "#starcatcher:rare_entries",
    "#starcatcher:epic_entries", "#starcatcher:legendary_entries", "starcatcher:aurora", "starcatcher:joel"];
  SUGGEST.fishIds = SUGGEST.fishEntries.slice(6);
  SUGGEST.constellations = ["cetus", "delphinus", "pisces", "piscis_austrinus", "dorado", "ursa_major", "gemini", "volans", "bootes",
    "orion", "leo", "perseus", "aquila", "cygnus", "draco", "scorpius", "pegasus", "lyra"].map(function (s) { return MOD + ":" + s; });
  SUGGEST.templates = ["clear", "colorful", "frog", "kimbe", "king", "pearl", "survivor", "valley"].map(function (s) { return MOD + ":" + s + "_smithing_template"; });
  SUGGEST.decorations = ["minecraft:brain_coral", "minecraft:tube_coral_fan", "minecraft:kelp", "minecraft:seagrass", "minecraft:sea_pickle",
    "minecraft:amethyst_cluster", "minecraft:bone_meal"];
  SUGGEST.grounds = ["minecraft:sand", "minecraft:red_sand", "minecraft:gravel", "minecraft:mud", "minecraft:clay"];
  SUGGEST.dimensionTypes = ["minecraft:overworld", "minecraft:overworld_caves", "minecraft:the_nether", "minecraft:the_end"];
  SUGGEST.dimensions = ["minecraft:overworld", "minecraft:the_nether", "minecraft:the_end"];
  SUGGEST.lootTables = TREASURE_RARITIES.map(rarityTreasure).concat(["minecraft:gameplay/fishing/treasure", "minecraft:gameplay/fishing/fish", "minecraft:gameplay/fishing/junk",
    "minecraft:gameplay/fishing", "minecraft:chests/buried_treasure", "minecraft:chests/shipwreck_treasure", "minecraft:chests/ancient_city"]);
  SUGGEST.farmland = ["#neoforge:villager_farmlands", "minecraft:farmland", "farmersdelight:rich_soil_farmland", "minecraft:moss_block"];
  SUGGEST.messageTextures = ["overworld", "nether", "end"].map(function (s) { return MOD + ":textures/gui/message/message_" + s + ".png"; });
  SUGGEST.groundTextures = [GROUND_SAME, "minecraft:textures/block/sand.png", "minecraft:textures/block/gravel.png"];

  var SWEETSPOT_FIELDS = [
    // Laid out on a 4-column grid: Texture on its own line, then Behaviour (2 columns) +
    // Particle colour + Flipped, then the four numbers.
    { k: "texture_path", label: "Texture", tip: true, hint: "The texture drawn for this sweetspot in the minigame.\n\nPoints to a .png in a resource pack, e.g. `starcatcher:textures/gui/minigame/spots/normal.png`.", type: "text", suggest: "spotTexture", size: "full" },
    { k: "sweetspot_type", label: "Behaviour", tip: true, hint: "How the sweetspot reacts during the minigame.\n\nExample:\n• Normal: adds the reward value to the score.\n• Dripstone: removes the sweetspot when missed.\n\nPick Custom to use a sweetspot type added by another mod.", type: "selectCustom", options: SWEETSPOT_TYPES, customPlaceholder: "mymod:my_sweetspot", size: "wide" },
    { k: "color_as_int", label: "Particle colour", tip: true, hint: "Colour of the particles that appear when this sweetspot is hit.", type: "color", size: "one" },
    { k: "is_flip", label: "Flipped", tip: true, hint: "Flips the pointer's move direction when hitting this sweetspot.", type: "bool", size: "one" },
    { k: "hitbox_size_in_pixels", label: "Size (px)", tip: true, hint: "Width of the sweetspot's hit area, in pixels. Bigger is easier to hit.\n\nIt should match the visible pixels of the texture, so the hit area lines up with what the player sees.", type: "int", size: "one" },
    { k: "reward", label: "Reward", tip: true, hint: "How much score hitting this sweetspot gives. Compare it to the fish's HP.", type: "int", size: "one" },
    { k: "moving_rate", label: "Moving rate", tip: true, hint: "How fast the sweetspot moves along the wheel.\n\n0 means it stays still.", type: "float", size: "one" },
    { k: "vanishing_rate", label: "Vanishing rate", tip: true, hint: "How fast the sweetspot fades away.\n\n0 means it never vanishes.", type: "float", size: "one" },
    { k: "add_modifiers_on_hit", label: "Modifiers added on hit", tip: true, hint: "Minigame modifiers that get added when this sweetspot is hit.", type: "modifiers", opt: true }
  ];
  SUGGEST.spotTexture = SPOT_TEXTURES;
  SUGGEST.tank = TANKS;

  // ---------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------

  var ID_RE = /^[a-z0-9_.\-]+:[a-z0-9_.\-\/]+$/;
  var TAG_OR_ID_RE = /^#?[a-z0-9_.\-]+:[a-z0-9_.\-\/]+$/;
  var NAMESPACE_RE = /^[a-z0-9_.\-]+$/;
  var PATH_RE = /^[a-z0-9_.\-]+(\/[a-z0-9_.\-]+)*$/;

  function slugify(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9_.\-]+/g, "_").replace(/^_+|_+$/g, "") || "my_fish_pack";
  }

  function intToHex(n) {
    return "#" + ((Number(n) >>> 0) & 0xffffff).toString(16).padStart(6, "0");
  }
  function hexToInt(hex) {
    return (0xff000000 | parseInt(hex.slice(1), 16)) | 0;
  }

  var datalistCount = 0;
  var datalists = {};
  function datalistFor(name) {
    if (!SUGGEST[name]) return null;
    if (datalists[name]) return datalists[name];
    var id = "dl-" + (++datalistCount);
    var dl = el("datalist", { id: id });
    SUGGEST[name].forEach(function (v) { dl.appendChild(el("option", { value: v })); });
    document.body.appendChild(dl);
    datalists[name] = id;
    return id;
  }

  // ---------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------

  function freshState() {
    return {
      pack: { name: "My Fish Pack", namespace: "my_fish_pack", description: "Custom Starcatcher data", version: DEFAULT_VERSION,
        nsAuto: true, replace: false },
      entries: [],
      selected: -1
    };
  }
  var state = loadState() || freshState();

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.pack) return null;
      // Saves from before other kinds of entries existed only had fish.
      if (!Array.isArray(s.entries) && Array.isArray(s.fish)) {
        s.entries = s.fish.map(function (f) { f.kind = "fish"; return f; });
        delete s.fish;
      }
      if (!Array.isArray(s.entries)) return null;
      s.entries = s.entries.filter(function (e) { return e && KINDS[e.kind]; });
      return s;
    } catch (e) {
      return null;
    }
  }

  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable */ }
    }, 250);
  }

  function newFishData() {
    return {
      catch_info: { item: { identifier: "" } },
      base_chance: 5,
      size_and_weight: {
        average_size_cm: 30,
        deviation_size_cm: 10,
        average_weight_grams: 1000,
        deviation_weight_grams: 300,
        golden_chance: 0.02
      },
      rarity: "common",
      restrictions: [],
      difficulty: { hp: 75, speed: 7, missPenalty: 5, decay: 1, modifiers: [], sweetspots: [] },
      skips_minigame: false,
      has_guide_entry: true,
      textures: clone(DEFAULT_TEXTURES)
    };
  }

  // Kinds saved as files of their own (with a file name) rather than inside a shared file.
  function hasPath(kind) { return kind === "fish" || kind === "tag" || isAddedLoot(kind); }

  // A file name no other entry of that kind in the same namespace uses (`except` = the entry being renamed).
  function uniquePath(kind, base, except) {
    var ns = except ? fishNs(except) : state.pack.namespace;
    var used = {};
    state.entries.forEach(function (f) { if (f.kind === kind && f !== except && fishNs(f) === ns) used[f.path] = true; });
    var p = base, i = 2;
    while (used[p]) { p = base + "_" + i; i++; }
    return p;
  }

  // Where a fish or tag file goes in the zip (for global treasures and box loot, their loot table).
  function filePath(e) {
    if (isAddedLoot(e.kind)) return "data/" + fishNs(e) + "/loot_table/" + addedLootDir(e) + "/" + e.path + ".json";
    return "data/" + fishNs(e) + (e.kind === "tag" ? "/tags/starcatcher/fish/" : "/starcatcher/fish/") + e.path + ".json";
  }

  function newEntry(kind) {
    switch (kind) {
      case "fish": return { kind: kind, path: uniquePath(kind, "new_fish"), pathAuto: true, data: newFishData() };
      case "tag": return { kind: kind, path: uniquePath(kind, "super_custom_rarity"), data: { values: [] } };
      case "item_tag": case "block_tag": case "biome_tag":
        return { kind: kind, key: KINDS[kind].tags ? MOD + ":" + KINDS[kind].tags[0][0] : "", data: { values: [] } };
      case "item_modifiers": case "enchantment_modifiers": case "effect_modifiers":
        return { kind: kind, key: "", data: { modifiers: [] } };
      case "treasure": return { kind: kind, key: "", data: { loot_tables: [], stacks: [], blacklist: [] } };
      case "global_treasure": return { kind: kind, path: uniquePath(kind, "my_treasure"), data: { rarity: "every", chance: 1, stacks: [] } };
      case "box_loot": return { kind: kind, path: uniquePath(kind, "my_box_loot"), data: { difficulty: "easy", chance: 1, stacks: [] } };
      case "mora_jai_easy": case "mora_jai_medium": case "mora_jai_hard": return { kind: kind, data: randomMoraJai(kind) };
      case "star": return { kind: kind, key: "", data: { angle: 90, height: 0, size: 1, color: "#FFFFFF", constellation: "", moon_phases: [] } };
      case "constellation_line": return { kind: kind, data: { from: "", to: "" } };
      case "tackle_skin": return { kind: kind, key: "", data: { skin: TACKLE_SKINS[0] } };
      case "default_tackle_skin": return { kind: kind, data: { skin: TACKLE_SKINS[0] } };
      case "decoration": return { kind: kind, key: "", data: { interaction: INTERACTIONS[0][0], scale: 1, random_scale: 0, offset: [0, 0, 0], random_offset: [0, 0, 0] } };
      case "ground": return { kind: kind, key: "", data: { texture: GROUND_SAME } };
      case "message_background": return { kind: kind, key: "", data: { texture: "" } };
      case "catch_default": return { kind: kind, data: newModifier(CATCH_MODIFIERS[0]) };
      case "minigame_default": return { kind: kind, data: newModifier(MODIFIERS[0]) };
      case "dimension": return { kind: kind, data: { dimension: "", looks_like: "overworld" } };
      case "bonemeal": return { kind: kind, data: { block: "#neoforge:villager_farmlands", item: { identifier: "", count: 1 }, weight: 10 } };
      case "fish_restrictions": return { kind: kind, data: { fish: [], remove_restrictions: [], add_restrictions: [] } };
    }
  }
  function newModifier(schema) {
    var m = { type: "starcatcher:" + schema.id };
    Object.assign(m, defaults(schema.fields));
    return m;
  }

  // The file name follows the item id ("minecraft:salmon" -> "salmon") until
  // the player types their own file name.
  function followsItem(fish) {
    if (fish.pathAuto !== undefined) return fish.pathAuto;
    return /^new_fish(_\d+)?$/.test(fish.path);
  }
  function pathFromItem(item) {
    var p = String(item || "").split(":").pop().toLowerCase().replace(/[^a-z0-9_.\-\/]+/g, "_").replace(/^[\/_]+|[\/_]+$/g, "");
    return PATH_RE.test(p) ? p : "";
  }

  function fishNs(f) { return f.ns || state.pack.namespace; }

  // ---------------------------------------------------------------------
  // Generic field editors. Each edits obj[key] in place and calls changed().
  // `changed` updates the preview and saves; `rerender` rebuilds the form
  // (only needed when the shape changes, e.g. a list item was added).
  // ---------------------------------------------------------------------

  function changed() {
    save();
    updateFullPath();
    renderList();
    renderPreview();
  }

  function rerender() {
    save();
    renderList();
    renderEditor();
  }

  // Keep a (?) bubble inside the window (and inside the sidebar, which clips because it
  // scrolls on its own): slide it left if it would poke out on the right.
  function fitTip(tip) {
    var text = tip.querySelector(".tip-text");
    text.style.left = "";
    text.classList.remove("below");
    // The page scrolls under the site header, so open the bubble below the (?) when it would
    // poke up past the top of the scroll area (or of the sidebar, which scrolls on its own).
    var top = 8;
    var scroller = document.querySelector(".content");
    if (scroller) top = Math.max(top, scroller.getBoundingClientRect().top + 8);
    var sideBox = tip.closest(".sidebar");
    if (sideBox && getComputedStyle(sideBox).overflowY !== "visible") top = Math.max(top, sideBox.getBoundingClientRect().top + 8);
    if (text.getBoundingClientRect().top < top) text.classList.add("below");
    var r = text.getBoundingClientRect();
    var right = window.innerWidth - 12;
    var side = tip.closest(".sidebar");
    if (side && getComputedStyle(side).overflowY !== "visible") right = Math.min(right, side.getBoundingClientRect().right - 8);
    var over = r.right - right;
    if (over > 0) text.style.left = (parseFloat(getComputedStyle(text).left) - over) + "px";
  }

  // f.tip: show the help text in a (?) bubble on hover/focus instead of under the field.
  function makeTip(hint) {
    return el("span", { class: "tip", tabindex: "0", "aria-label": "Help",
      onmouseenter: function () { fitTip(this); }, onfocus: function () { fitTip(this); },
      onclick: function (e) { e.preventDefault(); } }, [ // inside a checkbox label, don't toggle it
      "?", el("span", { class: "tip-text", role: "tooltip" }, withCode(hint))
    ]);
  }

  // A red (error) or yellow (warning) "!" bubble showing `msg` on hover/focus.
  function alertBubble(msg, isError) {
    return el("span", { class: "tip alert " + (isError ? "error" : "warn"), tabindex: "0", "aria-label": isError ? "Error" : "Warning",
      onmouseenter: function () { fitTip(this); }, onfocus: function () { fitTip(this); } }, [
      "!", el("span", { class: "tip-text", role: "tooltip" }, [msg])
    ]);
  }

  function labelled(f, control, extraClass) {
    var tip = f.hint && f.tip ? makeTip(f.hint) : null;
    // A plain div, not a <label>: clicking the title or (?) should not focus the box.
    if (control && !control.hasAttribute("aria-label")) control.setAttribute("aria-label", f.label);
    if (control && f.k) control.setAttribute("data-key", f.k); // lets card checks find this box
    // Number boxes get their own red "!" next to the label while empty or invalid.
    var numAlert = null;
    if (control && control.type === "number") {
      numAlert = el("span", { class: "alert-slot" });
      var msg = control.step === "1" ? "Enter a whole number." : "Enter a number.";
      var refresh = function () {
        numAlert.textContent = "";
        if (control.classList.contains("invalid")) numAlert.appendChild(alertBubble(msg, true));
      };
      control.addEventListener("input", refresh); // runs after numberInput's own check
      refresh();
    }
    return el("div", { class: "field" + (extraClass ? " " + extraClass : "") }, [
      el("span", null, [f.label, tip].concat([].concat(f.alert || []).map(alertSlot), [numAlert])),
      control,
      f.hint && !f.tip ? el("span", { class: "hint", id: f.hintId || null, text: f.hint }) : null
    ]);
  }

  function numberInput(obj, key, isFloat, onSet) {
    var input = el("input", { type: "number", step: isFloat ? "any" : "1", value: obj[key] === null || obj[key] === undefined ? "" : obj[key] });
    function check() {
      var raw = input.value.trim();
      var n = Number(raw);
      var ok = raw !== "" && isFinite(n) && (isFloat || Math.floor(n) === n);
      input.classList.toggle("invalid", !ok);
      obj[key] = ok ? n : null;
    }
    if (obj[key] === null || obj[key] === undefined) input.classList.add("invalid");
    input.addEventListener("input", function () { check(); if (onSet) onSet(obj[key]); changed(); });
    return input;
  }

  function textInput(obj, key, f) {
    var input = el("input", { type: "text", spellcheck: "false", autocomplete: "off", value: obj[key] || "",
      list: f.suggest ? datalistFor(f.suggest) : null, placeholder: f.placeholder || null });
    function check() {
      var v = input.value.trim();
      var bad = false;
      if (f.type === "id") bad = (v !== "" || !f.opt) && !(f.tags ? TAG_OR_ID_RE : ID_RE).test(v);
      input.classList.toggle("invalid", bad);
      if (f.opt && v === "") delete obj[key];
      else obj[key] = v;
    }
    check();
    input.addEventListener("input", function () { check(); if (f.onSet) f.onSet(obj[key]); changed(); });
    return input;
  }

  function selectInput(obj, key, options, f) {
    var sel = el("select");
    var opts = options.map(function (o) { return Array.isArray(o) ? o : [o, o]; });
    var current = obj[key];
    if (current !== undefined && !opts.some(function (o) { return o[0] === current; })) opts.push([current, current]);
    opts.forEach(function (o) { sel.appendChild(el("option", { value: o[0], text: o[1] })); });
    var optional = f && f.opt;
    if (current === undefined && !optional) obj[key] = opts[0][0];
    sel.value = obj[key] === undefined ? "" : obj[key];
    sel.addEventListener("change", function () {
      if (optional && sel.value === "") delete obj[key];
      else obj[key] = sel.value;
      if (f && f.onChange) f.onChange(sel.value);
      changed();
    });
    return sel;
  }

  // A dropdown of known ids plus "Custom…", which shows a box to type any id.
  // A value that isn't in the list (e.g. imported from another mod) opens in custom mode.
  function selectOrCustom(obj, key, options, f) {
    var ids = options.map(optValue);
    if (obj[key] === undefined) obj[key] = ids[0];
    var isCustom = ids.indexOf(obj[key]) === -1;
    var sel = el("select", { "aria-label": f.label });
    options.forEach(function (o) { sel.appendChild(el("option", { value: optValue(o), text: Array.isArray(o) ? o[1] : o })); });
    sel.appendChild(el("option", { value: "__custom", text: "Custom…" }));
    sel.value = isCustom ? "__custom" : obj[key];
    var holder = { v: isCustom ? obj[key] : "" };
    var input = textInput(holder, "v", { type: f.customType || "id", placeholder: f.customPlaceholder || "mymod:my_id",
      onSet: function (v) { obj[key] = v; } });
    input.setAttribute("aria-label", "Custom " + f.label.toLowerCase() + (f.customType === "text" ? "" : " id"));
    input.hidden = !isCustom;
    sel.addEventListener("change", function () {
      var custom = sel.value === "__custom";
      input.hidden = !custom;
      obj[key] = custom ? holder.v : sel.value;
      if (custom) input.focus();
      if (f.onChange) f.onChange(obj[key], custom);
      changed();
    });
    return el("div", { class: "row" }, [sel, input]);
  }

  function boolInput(obj, key, f) {
    var box = el("input", { type: "checkbox" });
    box.checked = !!obj[key];
    box.addEventListener("change", function () {
      if (f.opt && !box.checked) delete obj[key];
      else obj[key] = box.checked;
      changed();
    });
    return el("label", { class: "check" }, [box, el("span", { text: f.label }), f.tip && f.hint ? makeTip(f.hint) : null]);
  }

  function colorInput(obj, key) {
    if (typeof obj[key] !== "number") obj[key] = -15732736;
    var input = el("input", { type: "color", value: intToHex(obj[key]) });
    input.addEventListener("input", function () { obj[key] = hexToInt(input.value); changed(); });
    return input;
  }

  // A list that starts empty and has an "add" control, as the mod author asked
  // for every list. `renderItem(item, index, removeFn)` returns the row node.
  function listEditor(f, arr, renderItem, addControl) {
    var wrap = el("div", { class: "list-editor" });
    var tipText = f.tipText || (f.tip && f.hint);
    wrap.appendChild(el("span", { class: "field-label" }, [f.label, tipText ? makeTip(tipText) : null, f.alert ? alertSlot(f.alert) : null]));
    var items = el("div", { class: "items" });
    arr.forEach(function (item, i) {
      items.appendChild(renderItem(item, i, function () { arr.splice(i, 1); rerender(); }));
    });
    if (arr.length) wrap.appendChild(items);
    wrap.appendChild(addControl);
    if (f.hint && !f.tip) wrap.appendChild(el("span", { class: "hint", text: f.hint }));
    return wrap;
  }

  function idListEditor(obj, f) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    var arr = obj[f.k];
    return listEditor(f, arr, function (item, i, remove) {
      var holder = { v: item };
      var input = textInput(holder, "v", { type: "id", tags: f.tags, suggest: f.suggest, onSet: function (v) { arr[i] = v; } });
      return el("div", { class: "row" }, [input, removeButton(remove, "entry")]);
    }, el("div", { class: "add-row" }, [
      el("button", { type: "button", class: "ghost small", text: "+ " + (f.addLabel || "Add"), onclick: function () { arr.push(""); rerender(); } })
    ]));
  }

  function enumListEditor(obj, f) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    var arr = obj[f.k];
    return listEditor(f, arr, function (item, i, remove) {
      var holder = { v: item };
      var sel = selectInput(holder, "v", f.options, { onChange: function (v) { arr[i] = v; } });
      return el("div", { class: "row" }, [sel, removeButton(remove, "entry")]);
    }, el("div", { class: "add-row" }, [
      el("button", { type: "button", class: "ghost small", text: "+ " + (f.addLabel || "Add"), onclick: function () { arr.push(optValue(f.options[0])); rerender(); } })
    ]));
  }

  // Objects like {"starcatcher:lush_bait": 100}. Shown as rows; any edit
  // rebuilds the object from the rows so renaming a key works.
  function mapEditor(obj, f) {
    if (!obj[f.k] || typeof obj[f.k] !== "object" || Array.isArray(obj[f.k])) obj[f.k] = {};
    var rows = Object.keys(obj[f.k]).map(function (k) { return { key: k, value: obj[f.k][k] }; });
    function sync() {
      var out = {};
      rows.forEach(function (r) { if (r.key !== "") out[r.key] = r.value; });
      obj[f.k] = out;
    }
    return listEditor(f, rows, function (row, i, remove) {
      var keyCtl = f.options
        ? selectInput(row, "key", f.options, { onChange: sync })
        : textInput(row, "key", { type: "id", suggest: f.suggest, onSet: sync });
      var valCtl = numberInput(row, "value", false, sync);
      return el("div", { class: "row" }, [keyCtl, valCtl, removeButton(function () { rows.splice(i, 1); sync(); rerender(); }, "entry")]);
    }, el("div", { class: "add-row" }, [
      el("button", { type: "button", class: "ghost small", text: "+ " + (f.addLabel || "Add"), onclick: function () {
        var key = f.options ? f.options.map(optValue).filter(function (o) { return !(o in obj[f.k]); })[0] : "";
        if (key === undefined) return;
        if (!f.options && "" in obj[f.k]) return;
        obj[f.k][key] = f.def0 !== undefined ? f.def0 : 0;
        rerender();
      } })
    ]));
  }

  function objListEditor(obj, f) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    var arr = obj[f.k];
    return listEditor(f, arr, function (item, i, remove) {
      var card = el("div", { class: "card" }, [
        el("div", { class: "card-head" }, [el("span", { class: "title", text: "#" + (i + 1) }), removeButton(remove, "entry")])
      ]);
      card.appendChild(fieldsGrid(item, f.fields));
      return card;
    }, el("div", { class: "add-row" }, [
      el("button", { type: "button", class: "ghost small", text: "+ " + (f.addLabel || "Add"), onclick: function () { arr.push(defaults(f.fields)); rerender(); } })
    ]));
  }

  // Custom entries whose raw JSON box currently holds invalid JSON (blocks generating).
  var badRaw = new WeakMap();

  // Editor for a type the generator has no form for: type id + the rest of the object as raw JSON.
  function customEditor(item, what) {
    var typeInput = textInput(item, "type", { type: "id", placeholder: "mymod:my_" + what });
    var rest = {};
    Object.keys(item).forEach(function (k) { if (k !== "type") rest[k] = item[k]; });
    var box = el("textarea", { class: "raw-json", spellcheck: "false", rows: "6", placeholder: '{\n  "some_field": 1\n}' });
    box.value = Object.keys(rest).length ? JSON.stringify(rest, null, 2) : "";
    box.addEventListener("input", function () {
      var v;
      try { v = JSON.parse(box.value.trim() || "{}"); } catch (e) { v = null; }
      var ok = !!v && typeof v === "object" && !Array.isArray(v);
      box.classList.toggle("invalid", !ok);
      if (ok) {
        Object.keys(item).forEach(function (k) { if (k !== "type") delete item[k]; });
        Object.keys(v).forEach(function (k) { if (k !== "type") item[k] = v[k]; });
        badRaw.delete(item);
      } else badRaw.set(item, true);
      changed();
    });
    return el("div", null, [
      labelled({ label: "Type", tip: true, hint: "The " + what + "'s registered id, e.g. `mymod:my_" + what + "`." }, typeInput),
      labelled({ label: "Fields (JSON)", tip: true, hint: "Every other field of the " + what + " as a JSON object, written exactly as its codec expects.\n\n" +
        "Leave it empty if the " + what + " has no fields." }, box)
    ]);
  }

  // The <option>s for a list of types. `schemaList` is a list of schemas, or of
  // { label, items } groups shown as <optgroup>s.
  function typeOptions(sel, schemaList) {
    schemaList.forEach(function (t) {
      if (t.items) {
        var group = el("optgroup", { label: t.label });
        typeOptions(group, t.items);
        sel.appendChild(group);
      } else sel.appendChild(el("option", { value: "starcatcher:" + t.id, text: t.label }));
    });
  }

  // Lists whose items carry a "type" (restrictions, modifiers).
  // allowCustom adds a "Custom" choice and makes unknown types editable as raw JSON.
  function typedListEditor(f, arr, schemaList, byTypeMap, what, allowCustom) {
    var picker = el("select", { "aria-label": "Type of " + what + " to add" });
    picker.appendChild(el("option", { value: "", text: "Choose a " + what + "…" }));
    typeOptions(picker, schemaList);
    if (allowCustom) picker.appendChild(el("option", { value: "custom", text: "Custom (raw JSON)" }));
    var addBtn = el("button", { type: "button", class: "ghost small", text: "+ Add", onclick: function () {
      if (!picker.value) { picker.focus(); return; }
      if (picker.value === "custom") { arr.push({ type: "" }); rerender(); return; }
      var schema = byTypeMap[picker.value];
      var item = { type: picker.value };
      Object.assign(item, defaults(schema.fields));
      arr.push(item);
      rerender();
    } });

    return listEditor(f, arr, function (item, i, remove) {
      var schema = byTypeMap[item.type];
      // The type id sits next to the name (not for custom: it has its own Type box).
      var title = el("span", { class: "title" }, schema || !allowCustom
        ? [schema ? schema.label : "Unknown type", " ", el("small", { class: "type-id", text: item.type || "" }), schema && schema.hint ? makeTip(schema.hint) : null]
        : ["Custom"]);
      var card = el("div", { class: "card" }, [el("div", { class: "card-head divided" }, [title, removeButton(remove, what)])]);
      var refresh = null;
      if (schema && schema.check) {
        // Red "!" by the title while the values don't fit together (e.g. min above max).
        var slot = el("span", { class: "alert-slot" });
        title.appendChild(slot);
        refresh = function () {
          var problem = schema.check(item);
          slot.textContent = "";
          if (problem) slot.appendChild(alertBubble(problem, true));
          (schema.checkFields || []).forEach(function (k) {
            var box = card.querySelector('[data-key="' + k + '"]');
            if (box) box.classList.toggle("check-invalid", !!problem);
          });
        };
        card.addEventListener("input", refresh);
      }
      if (schema) {
        if (schema.fields.length) card.appendChild(fieldsGrid(item, schema.fields));
        card.appendChild(fieldsGrid(item, [TRANSLATION]));
      } else if (allowCustom) {
        card.appendChild(customEditor(item, what));
      } else {
        card.appendChild(el("p", { class: "hint", text: "This generator does not know this type, so it is kept exactly as imported." }));
      }
      if (refresh) refresh(); // after the boxes exist, so checkFields can turn them red
      return card;
    }, el("div", { class: "add-row" }, [picker, addBtn]));
  }

  // Height range as Above / Below / Between. Above and Below fill the other end with the
  // Java int limit, exactly like the mod's built-in ranges (e.g. 50 to Integer.MAX_VALUE).
  var INT_MAX = 2147483647, INT_MIN = -2147483648;
  // f.keys: the min and max fields (min_y / max_y unless set), f.unit: what the boxes are called.
  function yRangeEditor(obj, f) {
    var lo = f.keys ? f.keys[0] : "min_y", hi = f.keys ? f.keys[1] : "max_y";
    var unit = f.unit || "Y";
    var Unit = unit.charAt(0).toUpperCase() + unit.slice(1);
    // f.any: both ends can be left out, which means no limit
    if (f.any && obj[lo] === undefined) obj[lo] = INT_MIN;
    if (f.any && obj[hi] === undefined) obj[hi] = INT_MAX;
    var mode = f.any && obj[lo] === INT_MIN && obj[hi] === INT_MAX ? "any" : obj[hi] === INT_MAX ? "above" : obj[lo] === INT_MIN ? "below" : "between";
    var modes = [["above", "Above"], ["below", "Below"], ["between", "Between"]];
    if (f.any) modes.unshift(["any", "Any"]);
    var modeSel = selectInput({ v: mode }, "v", modes, { onChange: function (v) {
      if (v === "any") {
        obj[lo] = INT_MIN;
        obj[hi] = INT_MAX;
      } else if (v === "above") {
        if (obj[lo] === INT_MIN || obj[lo] === null) obj[lo] = f.min;
        obj[hi] = INT_MAX;
      } else if (v === "below") {
        if (obj[hi] === INT_MAX || obj[hi] === null) obj[hi] = f.min;
        obj[lo] = INT_MIN;
      } else {
        if (obj[lo] === INT_MIN) obj[lo] = Math.min(f.min, obj[hi] === null ? f.min : obj[hi] - 1);
        if (obj[hi] === INT_MAX) obj[hi] = Math.max(f.max, obj[lo] === null ? f.max : obj[lo] + 1);
      }
      rerender(); // swap which boxes show
    } });
    var fields = [labelled({ label: f.label, tip: true, hint: f.hint }, modeSel)];
    if (mode === "any") return el("div", { class: "grid" }, fields);
    if (mode !== "below") fields.push(labelled({ k: lo, label: mode === "above" ? Unit : "Min " + unit }, numberInput(obj, lo, false)));
    if (mode !== "above") fields.push(labelled({ k: hi, label: mode === "below" ? Unit : "Max " + unit }, numberInput(obj, hi, false)));
    return el("div", { class: "grid" }, fields);
  }

  function sweetspotEditor(obj, f) {
    if (!obj[f.k] || typeof obj[f.k] !== "object") obj[f.k] = clone(DEFAULT_SWEETSPOT);
    var card = el("div", { class: "card" }, [el("div", { class: "card-head" }, [el("span", { class: "title", text: f.label })])]);
    card.appendChild(fieldsGrid(obj[f.k], SWEETSPOT_FIELDS));
    return el("div", { class: "list-editor" }, [card]);
  }

  function sweetspotListEditor(obj, f) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    var arr = obj[f.k];
    return listEditor(f, arr, function (item, i, remove) {
      // Editable name, kept as `_name`: saved in the browser and in copied difficulties,
      // but stripped from the exported JSON (see exportData).
      var name = el("input", { type: "text", class: "name-input", value: item._name || "", placeholder: "Sweetspot " + (i + 1),
        "aria-label": "Sweetspot name", spellcheck: "false", autocomplete: "off" });
      name.addEventListener("input", function () {
        if (name.value.trim()) item._name = name.value;
        else delete item._name;
        save();
      });
      var card = el("div", { class: "card" }, [
        el("div", { class: "card-head divided" }, [name, removeButton(remove, "sweetspot")])
      ]);
      card.appendChild(fieldsGrid(item, SWEETSPOT_FIELDS));
      return card;
    }, el("div", { class: "add-row" }, [
      el("button", { type: "button", class: "ghost small", text: "+ Add sweetspot", onclick: function () { arr.push(clone(DEFAULT_SWEETSPOT)); rerender(); } })
    ]));
  }

  function modifierListEditor(obj, f) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    return typedListEditor(f, obj[f.k], MODIFIERS, MODIFIER_BY_TYPE, "modifier");
  }

  // Restrictions inside a restriction (none_of).
  function restrictionListEditor(obj, f) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    return typedListEditor(f, obj[f.k], RESTRICTIONS, RESTRICTION_BY_TYPE, "restriction", true);
  }

  // Groups of restrictions (any_of): a list of lists.
  function restrictionGroupsEditor(obj, f) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    var groups = obj[f.k];
    return listEditor(f, groups, function (group, i, remove) {
      return el("div", { class: "card" }, [
        el("div", { class: "card-head divided" }, [el("span", { class: "title", text: "Group " + (i + 1) }), removeButton(remove, "group")]),
        typedListEditor({ label: "Restrictions" }, group, RESTRICTIONS, RESTRICTION_BY_TYPE, "restriction", true)
      ]);
    }, addButton(f.addLabel, function () { groups.push([]); rerender(); }));
  }

  // One ingredient: {"item": "..."} or {"tag": "..."}, typed as an id or a #tag.
  function ingredientInput(ing) {
    var holder = { v: ing.tag ? "#" + ing.tag : (ing.item || "") };
    return textInput(holder, "v", { type: "id", tags: true, placeholder: "minecraft:fishing_rod or #minecraft:enchantable/fishing", onSet: function (v) {
      delete ing.item; delete ing.tag;
      if (v.charAt(0) === "#") ing.tag = v.slice(1); else ing.item = v;
    } });
  }
  function ingredientListEditor(obj, f) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    var arr = obj[f.k];
    return listEditor(f, arr, function (ing, i, remove) {
      return el("div", { class: "row" }, [ingredientInput(ing), removeButton(remove, "entry")]);
    }, addButton(f.addLabel || "Add", function () { arr.push({ item: "" }); rerender(); }));
  }

  // Optional data components for a MaybeStack ({identifier, count, data_components_patch}),
  // typed as JSON. Empty leaves the field out. Invalid JSON is flagged (badRaw) and blocks the download.
  var PATCH_HINT = "Optional. Data components to put on the item, as a JSON object, e.g. a custom name.\n\n" +
    "Example `{\"minecraft:custom_name\": \"\\\"Lucky Worm\\\"\"}`\n\nLeave empty for a plain item.";
  function componentsField(stack) {
    var box = el("textarea", { class: "raw-json", spellcheck: "false", rows: "2", placeholder: '{"minecraft:custom_name": "\\"Lucky Worm\\""}' });
    box.value = stack.data_components_patch ? JSON.stringify(stack.data_components_patch, null, 2) : "";
    if (badRaw.has(stack)) box.classList.add("invalid");
    box.addEventListener("input", function () {
      var text = box.value.trim(), v = null, ok = true;
      if (text) { try { v = JSON.parse(text); } catch (e) { ok = false; } ok = ok && !!v && typeof v === "object" && !Array.isArray(v); }
      box.classList.toggle("invalid", !ok);
      if (!ok) badRaw.set(stack, true);
      else {
        badRaw.delete(stack);
        if (text) stack.data_components_patch = v; else delete stack.data_components_patch;
      }
      changed();
    });
    return labelled({ label: "Components (JSON)", tip: true, hint: PATCH_HINT }, box);
  }

  // Item, count and components of a MaybeStack, as a grid plus the components box.
  function stackFields(stack, itemLabel, itemHint, alert) {
    if (stack.count === undefined) stack.count = 1;
    return [el("div", { class: "grid" }, [
      labelled({ label: itemLabel, tip: true, alert: alert, hint: itemHint }, textInput(stack, "identifier", { type: "id" })),
      labelled({ label: "Count" }, numberInput(stack, "count", false))
    ]), componentsField(stack)];
  }

  // Treasure items: [{stack: {identifier, count}, weight}]
  function weightedStackListEditor(obj, f) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    var arr = obj[f.k];
    return listEditor(f, arr, function (item, i, remove) {
      if (!item.stack || typeof item.stack !== "object") item.stack = { identifier: "" };
      if (item.stack.count === undefined) item.stack.count = 1;
      if (item.weight === undefined) item.weight = 1;
      var card = el("div", { class: "card" }, [
        el("div", { class: "card-head" }, [el("span", { class: "title", text: "#" + (i + 1) }), removeButton(remove, "item")])
      ]);
      card.appendChild(el("div", { class: "grid" }, [
        labelled({ label: "Item", tip: true, hint: "The item id, e.g. `minecraft:diamond`." }, textInput(item.stack, "identifier", { type: "id" })),
        labelled({ label: "Count" }, numberInput(item.stack, "count", false)),
        labelled({ label: "Weight", tip: true, hint: "How likely this one is picked compared to the other items and loot tables." }, numberInput(item, "weight", false))
      ]));
      card.appendChild(componentsField(item.stack));
      return card;
    }, addButton(f.addLabel || "Add item", function () { arr.push({ stack: { identifier: "", count: 1 }, weight: 1 }); rerender(); }));
  }

  // A Vec3 ([x, y, z]) as three number boxes.
  function vec3Field(obj, key, f) {
    if (!Array.isArray(obj[key]) || obj[key].length !== 3) obj[key] = [0, 0, 0];
    var v = obj[key];
    return el("div", null, [
      el("span", { class: "field-label" }, [f.label, f.hint ? makeTip(f.hint) : null]),
      el("div", { class: "grid" }, ["X", "Y", "Z"].map(function (axis, i) {
        return labelled({ label: axis }, numberInput(v, i, true));
      }))
    ]);
  }

  // The JSON that goes into the zip: same as the edited object, minus empty
  // optional lists (add_modifiers_on_hit is optional in the mod's codec).
  function exportData(data) {
    var out = clone(data);
    (function strip(v) {
      if (Array.isArray(v)) v.forEach(strip);
      else if (v && typeof v === "object") Object.keys(v).forEach(function (k) {
        if (k === "_name") delete v[k]; // sweetspot names are only for the editor
        else if (k === "add_modifiers_on_hit" && Array.isArray(v[k]) && !v[k].length) delete v[k];
        else if (v.type === "starcatcher:position_restriction" && (v[k] === INT_MIN || v[k] === INT_MAX)) delete v[k]; // no limit
        else strip(v[k]);
      });
    })(out);
    return out;
  }

  function defaults(fields) {
    var o = {};
    fields.forEach(function (f) {
      if (f.opt) return;
      switch (f.type) {
        case "idlist": case "enumlist": case "objlist": case "sweetspots": case "modifiers": case "restrictions": case "restrictiongroups": o[f.k] = []; break;
        case "map": o[f.k] = {}; break;
        case "bool": o[f.k] = f.def === undefined ? false : f.def; break;
        case "sweetspot": o[f.k] = clone(DEFAULT_SWEETSPOT); break;
        case "yrange": o[f.keys ? f.keys[0] : "min_y"] = f.any ? INT_MIN : f.min; o[f.keys ? f.keys[1] : "max_y"] = f.above || f.any ? INT_MAX : f.max; break;
        case "select": o[f.k] = f.def !== undefined ? f.def : optValue(f.options[0]); break;
        default: o[f.k] = f.def !== undefined ? f.def : (f.type === "int" || f.type === "float" ? 0 : "");
      }
    });
    return o;
  }

  function fieldControl(obj, f) {
    switch (f.type) {
      case "int": return labelled(f, numberInput(obj, f.k, false), f.size && "f-" + f.size);
      case "float": return labelled(f, numberInput(obj, f.k, true), f.size && "f-" + f.size);
      case "text": case "id": return labelled(f, textInput(obj, f.k, f), f.size && "f-" + f.size);
      case "select": return labelled(f, selectInput(obj, f.k, f.options, f), f.size && "f-" + f.size);
      case "selectCustom": return labelled(f, selectOrCustom(obj, f.k, f.options, f), f.size ? "f-" + f.size : f.pair && "f-pair");
      case "bool": return boolInput(obj, f.k, f);
      case "color": return labelled(f, colorInput(obj, f.k), f.size && "f-" + f.size);
      default: return null;
    }
  }

  // Simple fields go in a responsive grid; list/object editors take the full width.
  function fieldsGrid(obj, fields) {
    var frag = el("div");
    var grid = null;
    fields.forEach(function (f) {
      var simple = ["int", "float", "text", "id", "select", "selectCustom", "bool", "color"].indexOf(f.type) !== -1;
      if (simple) {
        if (!grid) { grid = el("div", { class: fields.some(function (x) { return x.size; }) ? "grid sized" : "grid" }); frag.appendChild(grid); }
        grid.appendChild(fieldControl(obj, f));
        return;
      }
      grid = null;
      if (f.type === "idlist") frag.appendChild(idListEditor(obj, f));
      else if (f.type === "enumlist") frag.appendChild(enumListEditor(obj, f));
      else if (f.type === "map") frag.appendChild(mapEditor(obj, f));
      else if (f.type === "objlist") frag.appendChild(objListEditor(obj, f));
      else if (f.type === "sweetspot") frag.appendChild(sweetspotEditor(obj, f));
      else if (f.type === "sweetspots") frag.appendChild(sweetspotListEditor(obj, f));
      else if (f.type === "modifiers") frag.appendChild(modifierListEditor(obj, f));
      else if (f.type === "yrange") frag.appendChild(yRangeEditor(obj, f));
      else if (f.type === "restrictions") frag.appendChild(restrictionListEditor(obj, f));
      else if (f.type === "restrictiongroups") frag.appendChild(restrictionGroupsEditor(obj, f));
    });
    return frag;
  }

  // ---------------------------------------------------------------------
  // Fish editor
  // ---------------------------------------------------------------------

  var editorEl = document.getElementById("editor");
  var previewEl = null;
  var modifierPreviewEl = null, modifierPathEl = null; // global treasures also show their loot modifier
  // Which editor sections are open; remembered across reloads in this browser.
  var SECTIONS_KEY = "starcatcher-datapack-generator-sections";
  var openSections = { info: true, size: true, restrictions: true, difficulty: true, textures: false, main: true, json: true, modifier: true };
  try { Object.assign(openSections, JSON.parse(localStorage.getItem(SECTIONS_KEY)) || {}); } catch (e) { /* storage unavailable */ }

  function section(id, title, children, tip) {
    var d = el("details", { class: "section" }, [el("summary", null, [title, tip ? makeTip(tip) : null]), el("div", { class: "body" }, children)]);
    d.open = !!openSections[id];
    d.addEventListener("toggle", function () {
      openSections[id] = d.open;
      try { localStorage.setItem(SECTIONS_KEY, JSON.stringify(openSections)); } catch (e) { /* storage unavailable */ }
    });
    return d;
  }

  // Optional extras (bucket, entity, minigame item): a row of "+" buttons; adding
  // one shows its id field with a × to remove it again. Removing deletes the value
  // (and any alsoRemove keys) from the JSON. fish.open remembers added-but-empty ones.
  var EXTRAS = [
    // Also on the caught item itself: its "count" (1 when left out).
    { key: "item_count", label: "Item Count", count: true, hint: "How many of the item are caught at once. 1 when not added." },
    // Not a catch_info key: the caught item's own data_components_patch (its NBT), typed as JSON.
    { key: "custom_data", label: "Custom Item Data", components: true,
      hint: "Data components (NBT) put on the caught item, as a JSON object.\n\nExample `{\"minecraft:custom_name\": \"\\\"Lucky Cod\\\"\"}`" },
    { key: "entity", label: "Entity", hint: "Entity which will be fished when using an Almighty Worm.", placeholder: "minecraft:cod",
      alsoRemove: ["always_spawn_entity", "entity_nbt"],
      extras: function (ci) { return [boolInput(ci, "always_spawn_entity", { label: "Always spawn the entity instead of the item", opt: true }), entityNbtInput(ci)]; } },
    { key: "fish_bucket", label: "Bucketed Item", hint: "Item you get when catching this fish with a bucket as a bait.", placeholder: "minecraft:cod_bucket" },
    { key: "override_minigame_item", label: "Minigame Item Override", hint: "Item shown in the minigame instead of the caught item.", placeholder: "starcatcher:unknown_fish" }
  ];

  // The entity's NBT, kept as text (SNBT) like in /summon. Imported files can also have it as an object. Empty leaves it out.
  function entityNbtInput(ci) {
    var v = ci.entity_nbt;
    var box = el("textarea", { class: "raw-json", spellcheck: "false", rows: "2", placeholder: "{Silent:1b}", "aria-label": "Entity NBT" });
    box.value = v && typeof v === "object" ? JSON.stringify(v) : v || "";
    function check() { box.classList.toggle("invalid", !nbtLooksValid(box.value)); }
    check();
    box.addEventListener("input", function () {
      var text = box.value.trim();
      if (text) ci.entity_nbt = text; else delete ci.entity_nbt;
      check();
      changed();
    });
    return el("div", null, [
      el("span", { class: "field-label" }, ["Entity NBT", makeTip("NBT given to the entity, written like in /summon.\n\nExample `{Silent:1b}`")]),
      el("div", { class: "input-wrap" }, [box])
    ]);
  }
  function nbtLooksValid(text) {
    text = text.trim();
    return !text || /^\{[\s\S]*\}$/.test(text);
  }

  function extrasEditor(fish, ci) {
    fish.open = fish.open || {};
    var wrap = el("div", { class: "extras" });

    function isAdded(x) {
      if (x.count) return (ci.item && ci.item.count !== undefined) || !!fish.open[x.key];
      if (x.components) return !!(ci.item && ci.item.data_components_patch) || badRaw.has(ci.item) || !!fish.open[x.key];
      return x.key in ci || !!fish.open[x.key];
    }

    // The Custom Data box: edits ci.item.data_components_patch; empty leaves it out.
    function componentsExtra(x) {
      var stack = ci.item;
      var box = el("textarea", { class: "raw-json", spellcheck: "false", rows: "2", placeholder: '{"minecraft:custom_name": "\\"Lucky Cod\\""}', "aria-label": x.label });
      box.value = stack.data_components_patch ? JSON.stringify(stack.data_components_patch, null, 2) : "";
      if (badRaw.has(stack)) box.classList.add("invalid");
      box.addEventListener("input", function () {
        var text = box.value.trim(), v = null, ok = true;
        if (text) { try { v = JSON.parse(text); } catch (e) { ok = false; } ok = ok && !!v && typeof v === "object" && !Array.isArray(v); }
        box.classList.toggle("invalid", !ok);
        if (!ok) badRaw.set(stack, true);
        else {
          badRaw.delete(stack);
          if (text) stack.data_components_patch = v; else delete stack.data_components_patch;
        }
        changed();
      });
      var remove = removeButton(function () {
        delete stack.data_components_patch;
        badRaw.delete(stack);
        fish.open[x.key] = false;
        draw();
        changed();
      }, x.label.toLowerCase());
      return { input: box, row: el("div", { class: "extra" }, [
        el("span", { class: "field-label" }, [x.label, makeTip(x.hint)]),
        el("div", { class: "input-wrap" }, [box, remove])
      ]) };
    }

    function draw(focusKey) {
      wrap.textContent = "";
      EXTRAS.filter(isAdded).forEach(function (x) {
        if (x.count) {
          if (ci.item.count === undefined) ci.item.count = 1;
          var num = numberInput(ci.item, "count", false);
          num.setAttribute("aria-label", x.label);
          var removeCount = removeButton(function () {
            delete ci.item.count;
            fish.open[x.key] = false;
            draw();
            changed();
          }, x.label.toLowerCase());
          wrap.appendChild(el("div", { class: "extra" }, [
            el("span", { class: "field-label" }, [x.label, makeTip(x.hint)]),
            el("div", { class: "input-wrap" }, [num, removeCount])
          ]));
          if (focusKey === x.key) setTimeout(function () { num.focus(); }, 0);
          return;
        }
        if (x.components) {
          var c = componentsExtra(x);
          wrap.appendChild(c.row);
          if (focusKey === x.key) setTimeout(function () { c.input.focus(); }, 0);
          return;
        }
        // fish_bucket / override_minigame_item are {"identifier": "..."} objects; entity is a plain id.
        var wrapped = x.key !== "entity";
        var holder = { v: wrapped ? (ci[x.key] && ci[x.key].identifier) || "" : ci[x.key] || "" };
        // Not optional once added, so an empty box shows red like any missing id.
        var input = textInput(holder, "v", { type: "id", placeholder: x.placeholder, onSet: function (v) {
          if (!v) delete ci[x.key];
          else if (wrapped) { ci[x.key] = ci[x.key] && typeof ci[x.key] === "object" ? ci[x.key] : {}; ci[x.key].identifier = v; }
          else ci[x.key] = v;
        } });
        input.setAttribute("aria-label", x.label);
        var remove = removeButton(function () {
          delete ci[x.key];
          (x.alsoRemove || []).forEach(function (k) { delete ci[k]; });
          fish.open[x.key] = false;
          draw();
          changed();
        }, x.label.toLowerCase());
        wrap.appendChild(el("div", { class: "extra" }, [
          el("span", { class: "field-label" }, [x.label, makeTip(x.hint)]),
          el("div", { class: "input-wrap" }, [input, remove])
        ].concat(x.extras ? x.extras(ci) : [])));
        if (focusKey === x.key) setTimeout(function () { input.focus(); }, 0);
      });

      var missing = EXTRAS.filter(function (x) { return !isAdded(x); });
      if (missing.length) {
        wrap.appendChild(el("div", { class: "add-row" }, missing.map(function (x) {
          return el("button", { type: "button", class: "ghost small", text: "+ " + x.label, onclick: function () {
            fish.open[x.key] = true;
            draw(x.key);
            save();
          } });
        })));
      }
    }
    draw();
    return wrap;
  }

  // Six coloured dots, one per rarity; click one to pick it. Colours follow the
  // mod's rarity text colours (legendary is a rainbow in game).
  function rarityPicker(d) {
    var name = el("span", { class: "rarity-name" });
    var dots = el("div", { class: "rarity-dots", role: "radiogroup", "aria-label": "Rarity" });
    function refresh() {
      Array.prototype.forEach.call(dots.children, function (b) {
        var on = b.dataset.rarity === d.rarity;
        b.setAttribute("aria-checked", on ? "true" : "false");
        b.tabIndex = on || (RARITIES.indexOf(d.rarity) === -1 && b.dataset.rarity === RARITIES[0]) ? 0 : -1;
      });
      name.textContent = d.rarity ? d.rarity.charAt(0).toUpperCase() + d.rarity.slice(1) : "";
      name.className = "rarity-name r-" + d.rarity;
    }
    function pick(r) { d.rarity = r; refresh(); changed(); }
    RARITIES.forEach(function (r, i) {
      dots.appendChild(el("button", { type: "button", role: "radio", class: "rarity-dot r-" + r, "data-rarity": r,
        title: r.charAt(0).toUpperCase() + r.slice(1), "aria-label": r,
        onclick: function () { pick(r); },
        onkeydown: function (e) {
          // Arrow keys move between dots, like a normal radio group.
          var step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
          if (!step) return;
          e.preventDefault();
          var next = RARITIES[(i + step + RARITIES.length) % RARITIES.length];
          pick(next);
          dots.querySelector('[data-rarity="' + next + '"]').focus();
        } }));
    });
    refresh();
    return el("div", { class: "rarity-pick" }, [
      el("span", { class: "field-label" }, ["Rarity", makeTip("Rarity does not change the chance of catching this fish on its own.\n\n" +
        "Some modifiers can use rarity to make this fish more or less likely to be caught.")]),
      dots,
      name
    ]);
  }

  // Shows where the entry will go, e.g. data/my_pack/starcatcher/fish/salmon.json
  function updateFullPath() {
    var out = document.getElementById("full-path");
    var e = state.entries[state.selected];
    if (!out || !e) return;
    out.textContent = hasPath(e.kind) ? filePath(e) : KINDS[e.kind].tagDir ? tagFilePath(e.kind, e.key) : KINDS[e.kind].file ? mapPath(e.kind)
      : KINDS[e.kind].single ? singlePath(e.kind) : listPath(e.kind);
  }

  function renderEditor() {
    editorEl.textContent = "";
    previewEl = null;
    modifierPreviewEl = null;
    var e = state.entries[state.selected];
    if (!e) {
      editorEl.appendChild(el("div", { class: "editor-empty" }, [
        el("p", { text: state.entries.length ? "Pick an entry on the left to edit it." : "Your pack has no entries yet." }),
        el("button", { type: "button", text: "+ Add your first fish", onclick: function () { addEntry("fish"); } })
      ]));
      return;
    }
    var parts = e.kind === "fish" ? fishEditor(e) : e.kind === "tag" ? tagEditor(e) : e.kind === "global_treasure" ? globalTreasureEditor(e) : e.kind === "box_loot" ? boxLootEditor(e)
      : KINDS[e.kind].tagDir ? plainTagEditor(e) : KINDS[e.kind].file ? mapEntryEditor(e) : listEntryEditor(e);
    parts.forEach(function (p) { editorEl.appendChild(p); });

    previewEl = el("pre", { class: "json" });
    var copyBtn = el("button", { type: "button", class: "ghost small", text: "Copy JSON", onclick: function () {
      var text = previewEl.textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { flash(copyBtn, "Copied"); });
    } });
    var note = hasPath(e.kind) || KINDS[e.kind].single ? null : el("p", { class: "section-note",
      text: "Shown on its own. Every " + KINDS[e.kind].label.toLowerCase() + " entry in the pack goes into this one file." });
    editorEl.appendChild(section("json", "JSON preview", [note, el("div", { class: "row", style: "margin-bottom:8px" }, [copyBtn]), previewEl]));
    if (isAddedLoot(e.kind)) {
      modifierPreviewEl = el("pre", { class: "json" });
      modifierPathEl = el("code", { class: "full-path" });
      editorEl.appendChild(section("modifier", "Loot modifier preview", [
        el("p", { class: "section-note", text: "The pack also gets this loot modifier, which adds the loot table above to " + (e.kind === "box_loot" ? "the loot table of these boxes" : "Minecraft's fishing treasure loot table, or the one of the rarity you picked,") + " and to no other loot table." }),
        modifierPathEl, modifierPreviewEl]));
    }
    updateFullPath();
    renderPreview();
  }

  // "+ Treasure" asks here whether the treasure is for some fish (a treasures data map entry)
  // or for every fish that uses its rarity's treasure loot table (a global treasure),
  // or if it's loot for Mora Jai Boxes.
  function chooseTreasureScope() {
    var before = state.selected;
    state.selected = -1;
    renderList();
    editorEl.textContent = "";
    previewEl = null;
    modifierPreviewEl = null;
    function option(title, text, kind) {
      return el("button", { type: "button", class: "card scope-option", onclick: function () { addEntry(kind); } }, [
        el("span", { class: "title", text: title }), el("span", { class: "section-note", text: text })]);
    }
    var cancel = el("button", { type: "button", class: "ghost small", text: "Cancel", onclick: function () { state.selected = before; rerender(); } });
    editorEl.appendChild(el("div", { class: "scope-choice" }, [
      el("h2", { text: "What is this treasure for?" }),
      el("div", { class: "scope-options" }, [
        option("Per fish", "Treasure for one fish entry or a fish tag. It sets the whole treasure pool of those fish, with loot tables, items and items to never give.", "treasure"),
        option("Every fish or a rarity", "Items added to the normal treasures of every fish, or only fish of one rarity. Fish with their own treasure pool are left alone.", "global_treasure"),
        option("Mora Jai Boxes", "Extra loot inside easy, medium or hard boxes, on top of what the mod already puts in them.", "box_loot")
      ]),
      cancel
    ]));
    editorEl.querySelector(".scope-option").focus();
  }

  // File name box for fish and tags, with the full path under it. Its label also carries
  // the "general" alert (problems that don't belong to one field).
  function pathRow(e, hint, onInput) {
    var pathInput = el("input", { type: "text", spellcheck: "false", autocomplete: "off", value: e.path, "aria-label": "File name" });
    pathInput.addEventListener("input", function () {
      var v = pathInput.value.trim();
      pathInput.classList.toggle("invalid", !PATH_RE.test(v));
      e.path = v;
      if (onInput) onInput(v);
      changed();
    });
    return { input: pathInput, row: el("div", { class: "file-row" }, [
      labelled({ label: "File name", tip: true, alert: ["path", "general"], hint: hint }, pathInput),
      el("code", { class: "full-path", id: "full-path" })
    ]) };
  }

  function fishEditor(fish) {
    var d = fish.data;
    d.catch_info = d.catch_info || {};
    d.catch_info.item = d.catch_info.item || { identifier: "" };
    d.size_and_weight = d.size_and_weight || {};
    d.difficulty = d.difficulty || {};
    d.textures = d.textures || clone(DEFAULT_TEXTURES);
    if (!Array.isArray(d.restrictions)) d.restrictions = [];

    var ci = d.catch_info;

    // File name sits at the top, with the full path it will be saved to.
    var path = pathRow(fish, "The file name on which the json will save to.\n\n" +
      "If another datapack contains the same file name, under the same Datapack Namespace, it will be overridden.\n\n" +
      "Making your datapack's namespace `starcatcher`, and your fish `aurora` will override starcatcher's built-in json.",
      function (v) { fish.pathAuto = v === ""; }); // typing a name stops it following the item; clearing it resumes
    var pathInput = path.input;

    function syncPathToItem(item) {
      if (!followsItem(fish)) return;
      var p = pathFromItem(item);
      if (!p) return;
      fish.path = uniquePath("fish", p, fish);
      fish.pathAuto = true;
      pathInput.value = fish.path;
      pathInput.classList.remove("invalid");
    }

    var itemHolder = ci.item;
    var infoLeft = [
      el("div", { class: "grid" }, [
        labelled({ label: "Item id", tip: true, alert: "item", hint: "The base item to be caught.\n\n• starcatcher:aurora\n• minecraft:cod\n• mymod:fish" },
          textInput(itemHolder, "identifier", { type: "id", onSet: syncPathToItem })),
        labelled({ label: "Base chance", tip: true, hint: "Base chance is this fish's weight: how likely it is to be caught compared to other fish.\n\n" +
          "Every fish whose restrictions allow it adds its base chance to a pool. A random number from 0 up to the pool's total then picks which fish is caught, so a fish with 10 is twice as likely as one with 5.\n\n" +
          "Modifiers can change these weights." }, numberInput(d, "base_chance", false)),
      ]),
      // Entry type with the two checkboxes on the same line beside it.
      el("div", { class: "type-row" }, [
        labelled({ label: "Entry type", tip: true, hint:
          "• Fish: the normal entry type.\n" +
          "• Trophy: shows up on the trophies page in the guide.\n" +
          "• Message: shows up on the messages page in the guide.\n" +
          "• Extra: does not show up anywhere.\n\n" +
          "Only Fish entries count as “fish” for logic that checks caught entries." }, selectInput(ci, "type", ENTRY_TYPES, { onChange: function (v) { if (v === "fish") delete ci.type; } })),
        el("div", { class: "grid-checks" }, [
          boolInput(d, "has_guide_entry", { label: "Show in Guide" }),
          boolInput(d, "skips_minigame", { label: "Skip Minigame" })
        ])
      ]),
      extrasEditor(fish, ci)
    ];
    // Rarity picker on the right, the rest of Fish Info on the left (stacks on narrow screens).
    var basics = [el("div", { class: "info-layout" }, [
      el("div", { class: "info-main" }, infoLeft),
      rarityPicker(d)
    ])];
    if (ci.type === "fish") delete ci.type; // "fish" is the default; keep the JSON clean

    var size = [fieldsGrid(d.size_and_weight, [
      { k: "average_size_cm", label: "Average size (cm)", type: "float" },
      { k: "deviation_size_cm", label: "Size deviation (cm)", type: "float" },
      { k: "average_weight_grams", label: "Average weight (g)", type: "float" },
      { k: "deviation_weight_grams", label: "Weight deviation (g)", type: "float" }
      // keep golden_chance hidden and preserve imported values
    ])];

    var restrictions = [
      typedListEditor({ label: "Restrictions", tipText: "Restrictions control and modify the chance of catching this entry.\n\n" +
        "They can adjust the base chance, or stop the entry from being caught at all.\n\n" +
        "With no restrictions, it can be caught anywhere." }, d.restrictions, RESTRICTIONS, RESTRICTION_BY_TYPE, "restriction", true)
    ];

    // Difficulty: presets + the raw values.
    var presetSel = el("select", { "aria-label": "Difficulty preset" });
    presetSel.appendChild(el("option", { value: "", text: "Load a preset…" }));
    PRESETS.forEach(function (p, i) { presetSel.appendChild(el("option", { value: String(i), text: p.label })); });
    var presetBtn = el("button", { type: "button", class: "ghost small", text: "Apply preset", onclick: function () {
      if (presetSel.value === "") { presetSel.focus(); return; }
      var hasContent = (d.difficulty.sweetspots || []).length || (d.difficulty.modifiers || []).length;
      if (hasContent && !confirm("Replace this fish's difficulty, sweetspots and modifiers with the preset?")) return;
      d.difficulty = clone(PRESETS[Number(presetSel.value)].difficulty);
      rerender();
    } });

    // Copy / paste the whole difficulty block through the clipboard, to reuse it on another fish.
    var copyDiffBtn = el("button", { type: "button", class: "ghost small clip-btn", text: "Copy", title: "Copy difficulty", onclick: function () {
      var text = JSON.stringify(d.difficulty, null, 2);
      if (!navigator.clipboard) { window.prompt("Copy this difficulty:", text); return; }
      navigator.clipboard.writeText(text).then(function () { flash(copyDiffBtn, "Copied"); },
        function () { window.prompt("Copy this difficulty:", text); });
    } });
    var pasteDiffBtn = el("button", { type: "button", class: "ghost small clip-btn", text: "Paste", title: "Paste difficulty", onclick: function () {
      function apply(text) {
        if (text === null || text === undefined) return;
        var v;
        try { v = JSON.parse(text); } catch (e) { v = null; }
        // Accept a copied difficulty block or a whole fish JSON that contains one.
        if (v && typeof v === "object" && v.difficulty && typeof v.difficulty === "object") v = v.difficulty;
        var keys = ["hp", "speed", "missPenalty", "decay", "sweetspots", "modifiers"];
        if (!v || typeof v !== "object" || Array.isArray(v) || !keys.some(function (k) { return k in v; })) {
          alert("The clipboard does not hold a copied difficulty.");
          return;
        }
        var hasContent = (d.difficulty.sweetspots || []).length || (d.difficulty.modifiers || []).length;
        if (hasContent && !confirm("Replace this fish's difficulty, sweetspots and modifiers with the pasted one?")) return;
        d.difficulty = v;
        rerender();
      }
      if (!navigator.clipboard || !navigator.clipboard.readText) { apply(window.prompt("Paste a copied difficulty:")); return; }
      navigator.clipboard.readText().then(apply, function () { apply(window.prompt("Paste a copied difficulty:")); });
    } });

    var difficulty = [
      el("div", { class: "preset-row" }, [presetSel, presetBtn, copyDiffBtn, pasteDiffBtn]),
      fieldsGrid(d.difficulty, [
        { k: "hp", label: "HP", type: "int", tip: true, hint: "The amount of score needed to complete the minigame." },
        { k: "speed", label: "Speed", type: "int", tip: true, hint: "How fast the pointer moves." },
        { k: "missPenalty", label: "Miss penalty", type: "int", tip: true, hint: "The amount of score lost when missing." },
        { k: "decay", label: "Decay", type: "float", tip: true, hint: "The amount of score lost per tick." },
        { k: "sweetspots", label: "Sweetspots", type: "sweetspots", alert: "sweetspots", tip: true,
          hint: "The targets on the minigame wheel. Hitting one adds to the score; the fish is caught once the score reaches its HP." },
        { k: "modifiers", label: "Minigame Modifiers", type: "modifiers" }
      ])
    ];

    var textures = [
      fieldsGrid(d.textures, [
        { k: "tank", label: "Background", type: "text", suggest: "tank", size: "full" },
        { k: "rod", label: "Rod", type: "text", size: "full" },
        { k: "handle", label: "Handle", type: "text", size: "full" },
        { k: "buttons", label: "Buttons", type: "text", size: "full" },
        { k: "treasure", label: "Treasure", type: "text", size: "full" },
        { k: "wheels", label: "Wheels", type: "text", size: "full" }
      ])
    ];

    return [path.row,
      section("info", "Fish Info", basics),
      section("size", "Size and weight", size),
      section("restrictions", "Restrictions", restrictions),
      section("difficulty", "Minigame difficulty", difficulty),
      section("textures", "Minigame textures", textures, "Minigame art. Change these only if you ship a resource pack with your own textures.")];
  }

  function tagEditor(e) {
    var path = pathRow(e, "The tag's name. A fish tag is a group of fish entries that other files can use as `#namespace:name`, e.g. as a treasure's fish entry.\n\n" +
      "Using the namespace `starcatcher` and a name like `rare_entries` changes that tag of the mod. " +
      "Fish in its `excluded_from_trophies` tag can't be golden and aren't counted by trophies.");
    return [path.row, section("main", "Fish tag", [idListEditor(e.data, { k: "values", label: "Fish entries", tags: true, suggest: "fishIds",
      addLabel: "Add fish entry", alert: "values", tip: true,
      hint: "Fish entry ids, e.g. `starcatcher:aurora`. The id is the namespace and file name of the fish's JSON.\n\nA #tag adds every entry of that tag." })])];
  }

  function globalTreasureEditor(e) {
    var d = e.data;
    if (typeof d.chance !== "number") d.chance = 1;
    if (!hasRarity(e)) d.rarity = "every";
    var path = pathRow(e, "The name of this global treasure's loot table and loot modifier. Each global treasure in the pack needs its own name.");
    return [path.row, section("main", "Global treasure", [
      el("p", { class: "section-note", text: "Most fish use their rarity's loot table as their treasure, which gives Minecraft's fishing treasure, and this adds items to it. " +
        "Each time it is rolled, one item below is picked by weight and added next to the item Minecraft picked, and the player gets one of the two. " +
        "Fish with their own treasure pool don't use that loot table, so they are left alone." }),
      el("div", { class: "grid" }, [
        labelled({ label: "Fish", tip: true, hint: "Which fish get this treasure." },
          selectInput(d, "rarity", [["every", "Every fish"]].concat(readable(TREASURE_RARITIES)), {})),
        labelled({ label: "Chance", tip: true, alert: "chance", hint: "How often an item is added when the treasure loot table is rolled, from 0 to 1. 1 adds one every time, 0.25 one time in four.\n\n" +
          "The player then gets either the added item or Minecraft's own treasure, so they get the added item about half as often as this." },
          numberInput(d, "chance", true))
      ]),
      weightedStackListEditor(d, { k: "stacks", label: "Items", addLabel: "Add item" })
    ])];
  }

  function boxLootEditor(e) {
    var d = e.data;
    var path = pathRow(e, "The name of this loot's loot table and loot modifier. Each box loot in the pack needs its own name.");
    return [path.row, section("main", "Mora Jai Box loot", [
      el("p", { class: "section-note", text: "Adds loot alongside the box's normal rewards. Each successful roll picks one item below by weight. " +
        "Boxes that already have an item inside, like a smithing template, are left alone. JEI and EMI don't show the added items." }),
      el("div", { class: "grid" }, [
        labelled({ label: "Loot table", tip: true, hint: "Pick a difficulty for its main rewards or Extras for the shared extra rewards." }, selectInput(d, "difficulty", BOX_DIFFICULTIES, {})),
        labelled({ label: "Chance", tip: true, alert: "chance", hint: "Chance per roll of the selected table. 1 adds an item every roll, 0.25 averages one in four. The server config sets the number of rolls." },
          numberInput(d, "chance", true))
      ]),
      weightedStackListEditor(d, { k: "stacks", label: "Items", addLabel: "Add item" })
    ])];
  }

  function plainTagEditor(e) {
    var k = KINDS[e.kind];
    var tagHint = "The " + k.what + " tag to add to." + (k.tags ? " Pick one of Starcatcher's, or Custom for any other tag as namespace:name, e.g. `minecraft:" + k.what + "s`." :
      " Written as namespace:name, e.g. `" + k.example + "`.") + "\n\nAdding to a tag keeps everything already in it, including what the mod or other packs put there.";
    var tagControl, note = null;
    if (k.tags) {
      var options = k.tags.map(function (t) { return MOD + ":" + t[0]; });
      var about = {};
      k.tags.forEach(function (t) { about[MOD + ":" + t[0]] = t[1]; });
      note = el("p", { class: "section-note" });
      var setNote = function (v, custom) { note.textContent = !custom && about[v] ? about[v] : "A tag from another mod, Minecraft or your own pack."; };
      tagControl = selectOrCustom(e, "key", options, { label: "Tag", customPlaceholder: "minecraft:" + k.what + "s", onChange: setNote });
      setNote(e.key, options.indexOf(e.key) === -1);
    } else {
      tagControl = textInput(e, "key", { type: "id", placeholder: k.example });
    }
    var head = el("div", { class: "file-row" }, [
      labelled({ label: "Tag", tip: true, alert: ["key", "general"], hint: tagHint }, tagControl),
      el("code", { class: "full-path", id: "full-path" })
    ]);
    return [head].concat(note ? [note] : [], [
      idListEditor(e.data, { k: "values", label: k.plural, tags: true, suggest: k.suggestValue, addLabel: "Add " + k.what, alert: "values", tip: true,
        hint: k.plural + " to add to the tag, e.g. `" + k.valueExample + "`.\n\nA #tag adds everything in that tag." })
    ]);
  }

  function keyRow(e) {
    var k = KINDS[e.kind];
    return el("div", { class: "file-row" }, [
      labelled({ label: k.keyLabel, tip: true, alert: ["key", "general"], hint: k.keyHint }, textInput(e, "key", { type: "id", tags: true, suggest: k.suggest })),
      el("code", { class: "full-path", id: "full-path" })
    ]);
  }

  // A "#RRGGBB" string colour, like the star data map uses.
  function hexColorInput(obj, key) {
    var input = el("input", { type: "color", value: /^#[0-9a-f]{6}$/i.test(obj[key] || "") ? obj[key] : "#ffffff" });
    input.addEventListener("input", function () { obj[key] = input.value.toUpperCase(); changed(); });
    return input;
  }

  var MOON_PHASES = ["Full moon", "Waning gibbous", "Third quarter", "Waning crescent", "New moon", "Waxing crescent", "First quarter", "Waxing gibbous"];
  // Checkboxes for the moon phases a star shows on. None ticked shows it every night.
  function moonPhaseField(d) {
    if (!Array.isArray(d.moon_phases)) d.moon_phases = [];
    var boxes = MOON_PHASES.map(function (name, i) {
      var box = el("input", { type: "checkbox" });
      box.checked = d.moon_phases.indexOf(i) >= 0;
      box.addEventListener("change", function () {
        d.moon_phases = d.moon_phases.filter(function (p) { return p !== i; });
        if (box.checked) d.moon_phases.push(i);
        d.moon_phases.sort(function (a, b) { return a - b; });
        changed();
      });
      return el("label", { class: "check" }, [box, el("span", { text: name })]);
    });
    return labelled({ label: "Moon phases", tip: true, hint: "The nights the star is in the sky. Leave them all unticked to show it every night.\n\nThe Fish of the Day is only picked from the stars that are out that night." },
      el("div", { class: "grid" }, boxes), "f-full");
  }

  function mapEntryEditor(e) {
    var d = e.data;
    var out = [keyRow(e)];
    if (e.kind === "item_modifiers" || e.kind === "enchantment_modifiers" || e.kind === "effect_modifiers") {
      var what = e.kind === "item_modifiers" ? "item" : e.kind === "enchantment_modifiers" ? "enchantment" : "effect";
      if (!Array.isArray(d.modifiers)) d.modifiers = [];
      out.push(section("main", "Modifiers", [typedListEditor({ label: "Modifiers", tipText: "What the " + what + " does while fishing. All of them apply together.\n\n" +
        "Catch modifiers change what bites and what you get. Minigame modifiers change the minigame." },
        d.modifiers, ANY_MODIFIER_GROUPS, ANY_MODIFIER_BY_TYPE, "modifier", true)]));
    } else if (e.kind === "treasure") {
      out.push(section("main", "Treasure", [
        el("p", { class: "section-note", text: "When the player catches treasure, one loot table or item is picked and given to them. Every loot table and item below goes into one shared pool, so each one's chance is its weight divided by the total weight of all of them (a weight of 5 is five times as likely as a weight of 1). Some modifiers add extra items to the pool. Anything in Never give is left out of the pool. A picked loot table is rolled like fishing loot, using the player's luck and rod, and one of the items it gives is handed out. If it gives nothing allowed, another pick is made from the rest of the pool." }),
        objListEditor(d, { k: "loot_tables", label: "Loot tables", addLabel: "Add loot table", fields: [
          { k: "loot_table", label: "Loot table", type: "id", suggest: "lootTables", tip: true, hint: "A loot table id, e.g. `minecraft:gameplay/fishing/treasure`.\n\n`starcatcher:gameplay/treasure/rare` is what rare fish use, and the other rarities have their own." },
          { k: "weight", label: "Weight", type: "int", def: 1 }] }),
        weightedStackListEditor(d, { k: "stacks", label: "Items", addLabel: "Add item" }),
        ingredientListEditor(d, { k: "blacklist", label: "Never give", addLabel: "Add item or tag", tip: true,
          hint: "Items this treasure never gives, whether they come from a loot table, the item list or a modifier. An item id or a #tag." })
      ]));
    } else if (e.kind === "star") {
      out.push(section("main", "Star", [
        el("p", { class: "section-note", text: "Where the fish's star sits in the night sky. Hold a spyglass at night to see the stars, and look through it at one to see its fish. Only dimensions in the Constellations dimension group have a star sky." }),
        el("div", { class: "grid" }, [
          labelled({ label: "Angle", tip: true, hint: "How far around the sky the star is, in degrees. 0 is where the sun is and 180 is where the moon is." }, numberInput(d, "angle", true)),
          labelled({ label: "Height", tip: true, hint: "How far the star is from the path the sun and moon take, in degrees. -90 is the north horizon and 90 the south horizon." }, numberInput(d, "height", true)),
          labelled({ label: "Size", tip: true, hint: "How big the star is. 1 is normal size." }, numberInput(d, "size", true)),
          labelled({ label: "Colour", tip: true, hint: "The star's colour. Most of the mod's stars are white, warm white `#FFF4EA` or blue `#AABFFF`." }, hexColorInput(d, "color")),
          labelled({ label: "Constellation", tip: true, hint: "The constellation the star belongs to, e.g. `starcatcher:pisces`. Leave it empty for a star on its own.\n\nThe constellation's name comes from the lang key `constellation.<namespace>.<name>`, so a custom one needs a resource pack for its name." },
            textInput(d, "constellation", { type: "id", suggest: "constellations", placeholder: "starcatcher:pisces" }), "f-pair")
        ]),
        moonPhaseField(d)
      ]));
    } else if (e.kind === "tackle_skin") {
      out.push(section("main", "Tackle skin", [el("div", { class: "grid" }, [
        labelled({ label: "Skin", tip: true, hint: "The skin the template puts on the rod. Pick Custom for a skin added by another mod." },
          selectOrCustom(d, "skin", TACKLE_SKINS, { label: "Skin", customPlaceholder: "mymod:my_skin" }))
      ])]));
    } else if (e.kind === "decoration") {
      out.push(section("main", "Aquarium decoration", [
        el("div", { class: "grid" }, [
          labelled({ label: "Interaction", tip: true, hint: "How the decoration is drawn and behaves in the aquarium.\n\nSimple just shows the item. Pick Custom for one added by another mod." },
            selectOrCustom(d, "interaction", INTERACTIONS, { label: "Interaction", customPlaceholder: "mymod:my_interaction" })),
          labelled({ label: "Scale", tip: true, hint: "Size of the decoration. 1 is normal size." }, numberInput(d, "scale", true)),
          labelled({ label: "Random scale", tip: true, hint: "Up to this much is added to or taken from the scale of each one placed. 0 for none." }, numberInput(d, "random_scale", true))
        ]),
        vec3Field(d, "offset", { label: "Offset", hint: "Moves the decoration from where it's placed, in blocks." }),
        vec3Field(d, "random_offset", { label: "Random offset", hint: "Each one placed moves up to this much in a random direction, in blocks." })
      ]));
    } else if (e.kind === "ground") {
      out.push(section("main", "Aquarium ground", [fieldsGrid(d, [
        { k: "texture", label: "Ground texture", type: "text", suggest: "groundTextures", size: "full", alert: "texture", tip: true,
          hint: "The texture the aquarium's ground uses, e.g. `minecraft:textures/block/sand.png`.\n\n`starcatcher:missingno` uses the block's own texture." }
      ])]));
    } else if (e.kind === "message_background") {
      out.push(section("main", "Message background", [fieldsGrid(d, [
        { k: "texture", label: "Background texture", type: "text", suggest: "messageTextures", size: "full", alert: "texture", tip: true,
          hint: "The texture behind the letter, e.g. `starcatcher:textures/gui/message/message_overworld.png`. It needs a resource pack if it's your own." }
      ])]));
    }
    return out;
  }

  // ---------------------------------------------------------------------
  // Mora Jai Boxes: { goal, tiles: ["black yellow black", ...] }, 3 rows of 3 colours
  // ---------------------------------------------------------------------

  // The click rules and order match the mod's MoraJai class. [name, colour, what clicking it does]
  var MORA_JAI_COLORS = [
    ["gray", "#a7a7a7", "Gray does nothing."],
    ["black", "#282828", "Black moves its whole row one tile to the right."],
    ["green", "#1b8529", "Green swaps places with the tile on the opposite side of the box."],
    ["orange", "#b1712b", "Orange turns into the most common colour next to it. A tie does nothing."],
    ["purple", "#762485", "Purple moves down, swapping with the tile below."],
    ["yellow", "#bcba2f", "Yellow moves up, swapping with the tile above."],
    ["pink", "#be79c4", "Pink turns the tiles around it clockwise."],
    ["blue", "#397dec", "Blue copies the middle tile's action. A blue middle tile does nothing."],
    ["white", "#ffffff", "White turns its connected group gray and the gray tiles along its sides white."],
    ["red", "#d93838", "Red turns all white tiles black and all black tiles red at the same time."]
  ];
  var MORA_JAI_NAMES = MORA_JAI_COLORS.map(function (c) { return c[0]; });
  var GRAY = 0, BLACK = 1, GREEN = 2, ORANGE = 3, PURPLE = 4, YELLOW = 5, PINK = 6, BLUE = 7, WHITE = 8, RED = 9;

  // The tiles in these directions from a tile, skipping the ones off the box.
  function moraJaiNear(tile, directions) {
    var row = Math.floor(tile / 3), col = tile % 3;
    return directions.filter(function (d) { return row + d[0] >= 0 && row + d[0] < 3 && col + d[1] >= 0 && col + d[1] < 3; })
      .map(function (d) { return (row + d[0]) * 3 + col + d[1]; });
  }
  var MORA_JAI_AROUND = [], MORA_JAI_SIDES = [];
  for (var tileIndex = 0; tileIndex < 9; tileIndex++) {
    MORA_JAI_AROUND.push(moraJaiNear(tileIndex, [[-1, -1], [-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1]]));
    MORA_JAI_SIDES.push(moraJaiNear(tileIndex, [[-1, 0], [0, 1], [1, 0], [0, -1]]));
  }

  // Tiles as 9 numbers (places in MORA_JAI_COLORS), and back to the JSON's rows.
  function moraJaiTiles(d) { return d.tiles.join(" ").split(" ").map(function (n) { return MORA_JAI_NAMES.indexOf(n); }); }
  function moraJaiRows(tiles) {
    return [0, 3, 6].map(function (i) { return tiles.slice(i, i + 3).map(function (c) { return MORA_JAI_NAMES[c]; }).join(" "); });
  }
  function moraJaiSolved(tiles, goal) { return [0, 2, 6, 8].every(function (i) { return tiles[i] === goal; }); }

  function moraJaiClick(tiles, i) {
    var out = tiles.slice(), color = tiles[i];
    function swap(j) { out[i] = tiles[j]; out[j] = tiles[i]; }
    function spread(t) {
      out[t] = GRAY;
      MORA_JAI_SIDES[t].forEach(function (side) {
        if (tiles[side] === GRAY) out[side] = tiles[i];
        else if (tiles[side] === tiles[i] && out[side] !== GRAY) spread(side);
      });
    }
    if (color === BLUE) color = tiles[4];
    if (color === WHITE) spread(i);
    if (color === RED) tiles.forEach(function (c, t) {
      if (c === WHITE) out[t] = BLACK;
      if (c === BLACK) out[t] = RED;
    });
    if (color === BLACK) for (var k = 0, row = i - i % 3; k < 3; k++) out[row + (k + 1) % 3] = tiles[row + k];
    if (color === YELLOW && i > 2) swap(i - 3);
    if (color === PURPLE && i < 6) swap(i + 3);
    if (color === GREEN) swap(8 - i);
    if (color === PINK) MORA_JAI_AROUND[i].forEach(function (t, n, around) { out[around[(n + 1) % around.length]] = tiles[t]; });
    if (color === ORANGE) {
      var count = new Array(MORA_JAI_COLORS.length).fill(0);
      MORA_JAI_SIDES[i].forEach(function (t) { count[tiles[t]]++; });
      var most = Math.max.apply(null, count);
      if (count.indexOf(most) === count.lastIndexOf(most)) out[i] = count.indexOf(most);
    }
    return out;
  }

  // The fewest clicks that solve a box, or -1 when nothing does. Tries every box within 1 click,
  // then 2, and so on. Remembered per puzzle, since the entry list checks them on every change.
  var moraJaiSolutions = {};
  function moraJaiClicks(d) {
    var id = d.goal + "/" + d.tiles.join("/");
    if (moraJaiSolutions[id] === undefined) moraJaiSolutions[id] = solveMoraJai(moraJaiTiles(d), MORA_JAI_NAMES.indexOf(d.goal));
    return moraJaiSolutions[id];
  }
  function solveMoraJai(start, goal) {
    if (moraJaiSolved(start, goal)) return 0;
    function key(tiles) { return tiles.reduce(function (n, c) { return n * MORA_JAI_COLORS.length + c; }, 0); }
    var seen = new Set([key(start)]), boxes = [start];
    for (var clicks = 1; boxes.length; clicks++) {
      var next = [];
      for (var b = 0; b < boxes.length; b++) {
        for (var i = 0; i < 9; i++) {
          var tiles = moraJaiClick(boxes[b], i), k = key(tiles);
          if (seen.has(k)) continue;
          if (moraJaiSolved(tiles, goal)) return clicks;
          seen.add(k);
          next.push(tiles);
        }
      }
      boxes = next;
    }
    return -1;
  }

  // A random box with 2 to 4 colours that takes as many clicks as the mod's own of that difficulty.
  // Hard ones are rare, so if none turns up in 4 seconds it's one of the mod's.
  function randomMoraJai(kind) {
    var range = KINDS[kind].clicks;
    var stop = Date.now() + 4000;
    function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
    while (Date.now() < stop) {
      var left = MORA_JAI_COLORS.map(function (c, i) { return i; }), colors = [];
      for (var n = 2 + Math.floor(Math.random() * 3); n > 0; n--) colors.push(left.splice(Math.floor(Math.random() * left.length), 1)[0]);
      var tiles = [];
      while (tiles.length < 9) tiles.push(pick(colors));
      var goal = pick(colors);
      var clicks = solveMoraJai(tiles, goal);
      if (clicks >= range[0] && clicks <= range[1]) return { goal: MORA_JAI_NAMES[goal], tiles: moraJaiRows(tiles) };
    }
    return clone(pick(DEFAULT_LISTS[kind]));
  }

  // A puzzle from an imported file, with anything that isn't a colour turned gray.
  function cleanMoraJai(d) {
    var names = (Array.isArray(d.tiles) ? d.tiles : []).join(" ").trim().split(/\s+/);
    var tiles = [];
    for (var i = 0; i < 9; i++) tiles.push(Math.max(0, MORA_JAI_NAMES.indexOf(names[i])));
    return { goal: MORA_JAI_NAMES.indexOf(d.goal) >= 0 ? d.goal : "gray", tiles: moraJaiRows(tiles) };
  }

  var moraJaiBrush = YELLOW; // the colour tiles are painted with, kept while switching entries
  function moraJaiEditor(e, head) {
    var d = e.data;
    var playing = null; // the tiles while trying the box out, null while painting
    var played = 0;

    var difficulty = el("select");
    [["mora_jai_easy", "Easy"], ["mora_jai_medium", "Medium"], ["mora_jai_hard", "Hard"]].forEach(function (o) { difficulty.appendChild(el("option", { value: o[0], text: o[1] })); });
    difficulty.value = e.kind;
    difficulty.addEventListener("change", function () { e.kind = difficulty.value; rerender(); });

    function paint(node, color) {
      node.style.background = MORA_JAI_COLORS[color][1];
      node.replaceChildren();
      if (color === GRAY) return;
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("aria-hidden", "true");
      var use = document.createElementNS(svg.namespaceURI, "use");
      use.setAttribute("href", "/mods/starcatcher/mora-jai.svg#" + MORA_JAI_NAMES[color]);
      svg.appendChild(use);
      node.appendChild(svg);
    }

    function swatches(label, pick) {
      var row = el("div", { class: "mj-colors", role: "group", "aria-label": label });
      MORA_JAI_COLORS.forEach(function (c, i) {
        var button = el("button", { type: "button", class: "mj-color", title: c[0], "aria-label": c[0], onclick: function () { pick(i); draw(); } });
        paint(button, i);
        row.appendChild(button);
      });
      return row;
    }
    function select(row, color) {
      Array.prototype.forEach.call(row.children, function (b, i) { b.setAttribute("aria-pressed", String(i === color)); });
    }
    var brushes = swatches("Tile colour", function (i) { moraJaiBrush = i; playing = null; });
    var goals = swatches("Corner colour", function (i) { d.goal = MORA_JAI_NAMES[i]; playing = null; changed(); });
    var brushHint = el("p", { class: "hint" });

    var box = el("div", { class: "mj-box" });
    var corners = [0, 2, 6, 8].map(function (t, i) { return box.appendChild(el("span", { class: "mj-corner c" + i })); });
    var grid = box.appendChild(el("div", { class: "mj-tiles" }));
    var tileButtons = moraJaiTiles(d).map(function (c, i) {
      return grid.appendChild(el("button", { type: "button", class: "mj-tile", onclick: function () {
        if (playing) {
          if (moraJaiSolved(playing, MORA_JAI_NAMES.indexOf(d.goal))) return;
          playing = moraJaiClick(playing, i);
          played++;
        } else {
          var tiles = moraJaiTiles(d);
          tiles[i] = moraJaiBrush;
          d.tiles = moraJaiRows(tiles);
          changed();
        }
        draw();
      } }));
    });

    var info = el("p", { class: "mj-info", role: "status" });
    var tryBtn = el("button", { type: "button", class: "ghost small", onclick: function () { playing = playing ? null : moraJaiTiles(d); played = 0; draw(); } });
    var resetBtn = el("button", { type: "button", class: "ghost small", text: "Reset", onclick: function () { playing = moraJaiTiles(d); played = 0; draw(); } });
    var randomBtn = el("button", { type: "button", class: "small", text: "Random puzzle", onclick: function () {
      randomBtn.disabled = true;
      randomBtn.textContent = "Making one…";
      setTimeout(function () { e.data = randomMoraJai(e.kind); rerender(); }, 30); // lets the button redraw first
    } });

    function draw() {
      var tiles = playing || moraJaiTiles(d);
      var goal = MORA_JAI_NAMES.indexOf(d.goal);
      tiles.forEach(function (c, i) {
        paint(tileButtons[i], c);
        tileButtons[i].setAttribute("aria-label", "Tile " + (i + 1) + ", " + MORA_JAI_COLORS[c][0]);
      });
      [0, 2, 6, 8].forEach(function (t, i) {
        paint(corners[i], goal);
        corners[i].classList.toggle("sunk", tiles[t] !== goal);
      });
      select(brushes, moraJaiBrush);
      select(goals, goal);
      brushHint.textContent = MORA_JAI_COLORS[moraJaiBrush][2];
      tryBtn.textContent = playing ? "Back to painting" : "Try it";
      resetBtn.hidden = !playing;
      var times = function (n) { return n + (n === 1 ? " click" : " clicks"); };
      if (playing) {
        info.textContent = moraJaiSolved(playing, goal) ? "Solved in " + times(played) + "!" : times(played) + " so far.";
        return;
      }
      var clicks = moraJaiClicks(d), range = KINDS[e.kind].clicks;
      info.textContent = clicks === 0 ? "This box is already solved." : clicks < 0 ? "This box can't be solved."
        : "The shortest solution is " + times(clicks) + ". The mod's " + difficulty.options[difficulty.selectedIndex].text.toLowerCase() + " boxes take " + range[0] + " to " + range[1] + ".";
    }
    draw();

    return [head, section("main", "Mora Jai Box", [
      el("p", { class: "section-note", text: "A puzzle that Mora Jai Boxes can have. Fish can bring it up once the player has unlocked all its colours through Izaak's letters. A box opens once the tile next to every corner matches the corner's colour." }),
      el("div", { class: "grid" }, [
        labelled({ label: "Difficulty", tip: true, hint: "Which boxes use this puzzle. Rarer fish bring up harder boxes.\n\nIt also sets the loot inside and how long Older Angler's Might lasts after solving it, so pick the one that fits how hard the puzzle is." }, difficulty)
      ]),
      el("div", { class: "mj-layout" }, [
        box,
        el("div", { class: "mj-side" }, [
          labelled({ label: "Tile colour", tip: true, hint: "Pick a colour, then click the tiles to paint them." }, brushes),
          brushHint,
          labelled({ label: "Corner colour", tip: true, hint: "The colour all four corners need." }, goals),
          el("div", { class: "row" }, [randomBtn, tryBtn, resetBtn]),
          info
        ])
      ])
    ])];
  }

  // One modifier as a whole entry: a type dropdown, then its fields. Changing the type
  // starts the fields over from that type's defaults.
  function modifierEntryEditor(e, schemas, byTypeMap) {
    var m = e.data;
    var schema = byTypeMap[m.type];
    var sel = el("select", { "aria-label": "Modifier" });
    typeOptions(sel, schemas);
    sel.appendChild(el("option", { value: "custom", text: "Custom (raw JSON)" }));
    sel.value = schema ? m.type : "custom";
    sel.addEventListener("change", function () {
      var keep = sel.value === "custom" ? { type: schema ? "" : m.type } : newModifier(byTypeMap[sel.value]);
      Object.keys(m).forEach(function (k) { delete m[k]; });
      Object.assign(m, keep);
      rerender();
    });
    var body = schema
      ? [schema.hint ? el("p", { class: "section-note", text: schema.hint }) : null,
        schema.fields.length ? fieldsGrid(m, schema.fields) : el("p", { class: "hint", text: "This modifier has no settings." }),
        fieldsGrid(m, [TRANSLATION])]
      : [customEditor(m, "modifier")];
    return [el("div", { class: "file-row" }, [
      labelled({ label: "Modifier", tip: true, alert: "general", hint: KINDS[e.kind].label + "s apply to every fishing trip, on top of the rod's own modifiers." }, sel),
      el("code", { class: "full-path", id: "full-path" })
    ]), section("main", schema ? schema.label : "Custom modifier", body)];
  }

  function listEntryEditor(e) {
    var d = e.data;
    if (e.kind === "catch_default") return modifierEntryEditor(e, CATCH_MODIFIERS, CATCH_BY_TYPE);
    if (e.kind === "minigame_default") return modifierEntryEditor(e, MODIFIERS, MODIFIER_BY_TYPE);
    var head = el("div", { class: "file-row" }, [alertSlot("general"), el("code", { class: "full-path", id: "full-path" })]);
    if (isMoraJai(e.kind)) return moraJaiEditor(e, head);
    if (e.kind === "default_tackle_skin") {
      return [head, section("main", "Default tackle skin", [
        el("p", { class: "section-note", text: "The tackle skin used by every rod that doesn't have one." }),
        el("div", { class: "grid" }, [
          labelled({ label: "Skin", tip: true, hint: "The skin those rods use. Pick Custom for a skin added by another mod." },
            selectOrCustom(d, "skin", TACKLE_SKINS, { label: "Skin", customPlaceholder: "mymod:my_skin" }))
        ])
      ])];
    }
    if (e.kind === "dimension") {
      return [head, section("main", "Dimension group", [
        el("p", { class: "section-note", text: "Puts a dimension into a dimension group. Fish restricted to a group can be caught in every dimension in it. Putting a dimension in the constellations group gives it the star sky." }),
        el("div", { class: "grid" }, [
          labelled({ label: "Dimension", tip: true, alert: "dimension", hint: "The dimension's id, e.g. `aether:the_aether`." },
            textInput(d, "dimension", { type: "id", suggest: "dimensions", placeholder: "aether:the_aether" })),
          labelled({ label: "Counts as", tip: true, hint: "The dimension group this dimension belongs to. Fish are restricted by dimension group, so they can be caught in any dimension in it.\n\nIf a fish should only be caught in one specific dimension, make a custom dimension group and add only that dimension to it." },
            selectOrCustom(d, "looks_like", DIMENSION_GROUPS, { label: "Counts as", customType: "text", customPlaceholder: "aether" }), "f-pair")
        ])
      ])];
    }
    if (e.kind === "constellation_line") {
      return [head, section("main", "Constellation line", [
        el("p", { class: "section-note", text: "Draws a line in the night sky between two fish stars. Both fish need a star, and the line gets brighter once both of them are caught." }),
        el("div", { class: "grid" }, [
          labelled({ label: "From", tip: true, alert: "from", hint: "The fish entry at one end of the line, e.g. `starcatcher:aurora`." },
            textInput(d, "from", { type: "id", suggest: "fishIds", placeholder: "starcatcher:aurora" })),
          labelled({ label: "To", tip: true, alert: "to", hint: "The fish entry at the other end of the line." },
            textInput(d, "to", { type: "id", suggest: "fishIds", placeholder: "starcatcher:joel" }))
        ])
      ])];
    }
    if (e.kind === "bonemeal") {
      if (!d.item || typeof d.item !== "object") d.item = { identifier: "" };
      return [head, section("main", "Bone meal drop", [
        el("p", { class: "section-note", text: "Using bone meal on the block can drop the item. One drop is picked by weight from every drop for that block." }),
        el("div", { class: "grid" }, [
          labelled({ label: "Block", tip: true, alert: "block", hint: "The block bone meal is used on, e.g. `minecraft:farmland`. A #tag works too." },
            textInput(d, "block", { type: "id", tags: true, suggest: "farmland" })),
          labelled({ label: "Weight", tip: true, hint: "How likely this drop is compared to the other drops for the block." }, numberInput(d, "weight", false))
        ])
      ].concat(stackFields(d.item, "Item", "The item that drops, e.g. `starcatcher:worm`.", "item")))];
    }
    if (e.kind === "fish_restrictions") {
      if (!Array.isArray(d.add_restrictions)) d.add_restrictions = [];
      return [head, section("main", "Fish restriction change", [
        el("p", { class: "section-note", text: "Adds or removes restrictions on fish that already exist, without replacing their files." }),
        idListEditor(d, { k: "fish", label: "Fish entries", tip: true, tags: true, suggest: "fishEntries", addLabel: "Add fish",
          hint: "The fish entries to change, e.g. `starcatcher:aurora`. A tag like `#starcatcher:rare_entries` changes every fish in it." }),
        enumListEditor(d, { k: "remove_restrictions", label: "Restrictions to remove", tip: true, addLabel: "Add restriction to remove",
          options: RESTRICTIONS.map(function (r) { return [MOD + ":" + r.id, r.label]; }),
          hint: "Every restriction of these types is taken off the fish.\n\nRestrictions are removed before the new ones are added, so to change one, remove its type here and add the new version below." }),
        typedListEditor({ label: "Restrictions to add", tipText: "Added on top of the restrictions the fish already has." },
          d.add_restrictions, RESTRICTIONS, RESTRICTION_BY_TYPE, "restriction", true)
      ])];
    }
    return [head];
  }

  // The JSON one entry adds to its shared file: a data map value or an "add" list item.
  function mapValue(e) {
    var d = e.data;
    switch (e.kind) {
      case "item_modifiers": case "enchantment_modifiers": case "effect_modifiers": return exportData(d.modifiers || []);
      case "treasure": {
        var t = {};
        ["loot_tables", "stacks", "blacklist"].forEach(function (k) { if ((d[k] || []).length) t[k] = clone(d[k]); });
        (t.stacks || []).forEach(function (s) { if (s.stack && s.stack.count === 1) delete s.stack.count; });
        return t;
      }
      case "star": {
        var st = { angle: d.angle, height: d.height };
        if (typeof d.size === "number" && d.size !== 1) st.size = d.size;
        if (d.color && d.color.toUpperCase() !== "#FFFFFF") st.color = d.color.toUpperCase();
        if (d.constellation) st.constellation = d.constellation;
        if ((d.moon_phases || []).length) st.moon_phases = clone(d.moon_phases);
        return st;
      }
      case "constellation_line": return { from: d.from, to: d.to };
      case "tackle_skin": case "default_tackle_skin": return d.skin;
      case "decoration": {
        var o = { interaction: d.interaction, scale: d.scale };
        if ((d.offset || []).some(Boolean)) o.offset = clone(d.offset);
        if (d.random_scale) o.random_scale = d.random_scale;
        if ((d.random_offset || []).some(Boolean)) o.random_offset = clone(d.random_offset);
        return o;
      }
      case "ground": case "message_background": return d.texture;
      case "bonemeal": {
        var b = clone(d);
        if (b.item && b.item.count === 1) delete b.item.count;
        return b;
      }
      case "fish_restrictions": {
        var fr = { fish: clone(d.fish || []) };
        if ((d.remove_restrictions || []).length) fr.remove_restrictions = clone(d.remove_restrictions);
        if ((d.add_restrictions || []).length) fr.add_restrictions = exportData(d.add_restrictions);
        return fr;
      }
      default: return exportData(d);
    }
  }

  function mapJson(values) { return state.pack.replace ? { replace: true, values: values } : { values: values }; }

  // Same JSON with keys sorted, to compare entries with the mod's defaults.
  function canon(v) {
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    if (v && typeof v === "object") return "{" + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ":" + canon(v[k]); }).join(",") + "}";
    return JSON.stringify(v);
  }
  // An "add" list file. With "Replace the mod's data", the mod's own items are removed,
  // except ones the pack adds back (remove would drop those too).
  function listJson(kind, add) {
    var json = { add: add };
    if (state.pack.replace) {
      var added = add.map(canon);
      var remove = defaultList(kind).filter(function (x) { return added.indexOf(canon(x)) === -1; });
      if (remove.length) json.remove = remove;
    }
    return json;
  }
  function tagJson(e) {
    return state.pack.replace ? { replace: true, values: e.data.values } : { values: e.data.values };
  }

  // Every file that goes in the zip: { path, json }
  function packFiles() {
    var files = [];
    state.entries.forEach(function (e) {
      if (e.kind === "fish") files.push({ path: filePath(e), json: exportData(e.data) });
      if (e.kind === "tag") files.push({ path: filePath(e), json: tagJson(e) });
      if (isAddedLoot(e.kind)) {
        files.push({ path: filePath(e), json: globalLootTable(e) });
        files.push({ path: globalModifierPath(e), json: globalModifier(e) });
      }
    });
    // On 1.21.1 a loot modifier only loads when it's listed here; other packs' lists are merged with this one.
    var globals = state.entries.filter(function (e) { return isAddedLoot(e.kind); });
    if (globals.length && glmStyle() === "listed")
      files.push({ path: GLM_LIST_PATH, json: { replace: false, entries: globals.map(globalTreasureId) } });
    MAP_KINDS.forEach(function (kind) {
      var list = state.entries.filter(function (e) { return e.kind === kind; });
      if (!list.length) return;
      var values = {};
      list.forEach(function (e) { values[e.key] = mapValue(e); });
      files.push({ path: mapPath(kind), json: mapJson(values) });
    });
    SINGLE_KINDS.forEach(function (kind) {
      var e = state.entries.filter(function (e) { return e.kind === kind; })[0];
      if (e) files.push({ path: singlePath(kind), json: mapValue(e) });
    });
    LIST_KINDS.forEach(function (kind) {
      var list = state.entries.filter(function (e) { return e.kind === kind; });
      if (list.length) files.push({ path: listPath(kind), json: listJson(kind, list.map(mapValue)) });
    });
    // One file per tag id; entries for the same tag are merged.
    TAG_KINDS.forEach(function (kind) {
      var byKey = {};
      state.entries.forEach(function (e) { if (e.kind === kind) (byKey[e.key] = byKey[e.key] || []).push(e); });
      Object.keys(byKey).forEach(function (key) { files.push({ path: tagFilePath(kind, key), json: tagListJson(byKey[key]) }); });
    });
    return files;
  }

  function renderPreview() {
    var e = state.entries[state.selected];
    if (!e || !previewEl) return;
    var json;
    if (e.kind === "fish") json = exportData(e.data);
    else if (e.kind === "tag") json = tagJson(e);
    else if (isAddedLoot(e.kind)) json = globalLootTable(e);
    else if (KINDS[e.kind].tagDir) json = tagListJson([e]);
    else if (KINDS[e.kind].file) { var values = {}; values[e.key || ""] = mapValue(e); json = mapJson(values); }
    else if (KINDS[e.kind].single) json = mapValue(e);
    else json = listJson(e.kind, [mapValue(e)]);
    previewEl.textContent = JSON.stringify(json, null, 2);
    if (modifierPreviewEl && isAddedLoot(e.kind)) {
      modifierPreviewEl.textContent = JSON.stringify(globalModifier(e), null, 2);
      modifierPathEl.textContent = globalModifierPath(e) + (glmStyle() === "listed" ? ", listed in " + GLM_LIST_PATH : "");
    }
    // Fill each field's "!" slot with its problems (red for errors, yellow for warnings).
    var byField = {};
    entryIssues(e, state.selected).forEach(function (p) { (byField[p.field] = byField[p.field] || []).push(p); });
    Array.prototype.forEach.call(editorEl.querySelectorAll("[data-alert]"), function (slot) {
      var list = byField[slot.dataset.alert];
      slot.textContent = "";
      if (!list) return;
      var isError = list.some(function (p) { return !p.warn; });
      slot.appendChild(alertBubble(list.map(function (p) { return p.msg; }).join("\n\n"), isError));
    });
  }

  // ---------------------------------------------------------------------
  // Entry list
  // ---------------------------------------------------------------------

  var listEl = document.getElementById("fish-list");
  var emptyEl = document.getElementById("fish-empty");

  function modifierLabel(m) {
    var schema = ANY_MODIFIER_BY_TYPE[m && m.type];
    return schema ? schema.label : (m && m.type) || "Custom modifier";
  }
  function entryName(e) {
    var d = e.data || {};
    if (hasPath(e.kind)) return e.path || "(no file name)";
    if (KINDS[e.kind].file) return e.key || "(no id yet)";
    if (e.kind === "catch_default" || e.kind === "minigame_default") return modifierLabel(d);
    if (e.kind === "default_tackle_skin") return d.skin || "(no skin yet)";
    if (e.kind === "dimension") return d.dimension || "(no dimension yet)";
    if (isMoraJai(e.kind)) return d.goal.charAt(0).toUpperCase() + d.goal.slice(1) + " corners, " + d.tiles.join(" ").split(" ").filter(function (c, i, all) { return all.indexOf(c) === i; }).length + " tile colours";
    if (e.kind === "constellation_line") return (d.from || "?") + " to " + (d.to || "?");
    if (KINDS[e.kind].tagDir) return e.key ? "#" + e.key : "(no tag yet)";
    if (e.kind === "bonemeal") return (d.item && d.item.identifier) || "(no item yet)";
    if (e.kind === "fish_restrictions") return (d.fish || []).filter(Boolean).join(", ") || "(no fish yet)";
    return KINDS[e.kind].label;
  }
  function entrySub(e) {
    if (e.kind === "bonemeal") return "Bone meal drop on " + (e.data.block || "?");
    return KINDS[e.kind].label;
  }

  function renderList() {
    listEl.textContent = "";
    emptyEl.hidden = state.entries.length > 0;
    state.entries.forEach(function (e, i) {
      var hasError = entryErrors(e, i).length > 0;
      var btn = el("button", { type: "button", class: "fish-item" + (hasError ? " has-error" : ""), "aria-current": i === state.selected ? "true" : "false",
        onclick: function () { state.selected = i; rerender(); } }, [
        el("span", { class: "name", text: entryName(e) }),
        el("span", { class: "sub", text: entrySub(e) })
      ]);
      var label = entryName(e);
      // Only fish get a coloured stripe, from their rarity.
      var stripe = e.kind === "fish" ? " r-" + (e.data.rarity || "none") : "";
      var row = el("li", { class: "fish-row" + stripe + (i === state.selected ? " current" : "") }, [
        btn,
        iconButton("clone", "icon-btn", "Duplicate " + label, function () { duplicateEntry(i); }),
        iconButton("trash", "icon-btn trash", "Remove " + label, function () { removeEntry(i); })
      ]);
      makeRowDraggable(listEl, row, i, moveEntry);
      listEl.appendChild(row);
    });
  }

  function moveEntry(from, to) {
    var selectedEntry = state.entries[state.selected];
    state.entries.splice(to, 0, state.entries.splice(from, 1)[0]);
    state.selected = state.entries.indexOf(selectedEntry);
    rerender();
  }

  function addEntry(kind) {
    state.entries.push(newEntry(kind));
    state.selected = state.entries.length - 1;
    rerender();
  }

  function duplicateEntry(i) {
    var src = state.entries[i];
    var copy = clone(src);
    if (hasPath(copy.kind)) { copy.path = uniquePath(copy.kind, (src.path || copy.kind) + "_copy", src); copy.pathAuto = false; }
    else if (KINDS[copy.kind].file) copy.key = ""; // the same id twice in one data map doesn't work, so the copy starts without one
    state.entries.splice(i + 1, 0, copy);
    state.selected = i + 1;
    rerender();
  }

  function removeEntry(i) {
    var e = state.entries[i];
    if (!confirm("Remove " + entryName(e) + " from the pack?")) return;
    state.entries.splice(i, 1);
    state.selected = Math.min(i, state.entries.length - 1);
    rerender();
  }

  // "+" opens a small menu of the kinds of entries.
  var addBtn = document.getElementById("add-entry");
  var addMenu = document.getElementById("add-menu");
  KIND_ORDER.forEach(function (kind) {
    if (KINDS[kind].noMenu) return;
    addMenu.appendChild(el("button", { type: "button", onclick: function () {
      closeMenu();
      if (kind === "treasure") chooseTreasureScope(); else addEntry(kind);
    } }, [KINDS[kind].menu || KINDS[kind].label]));
  });
  // The menu lives at the end of the page (not inside the sidebar), so the panels below the
  // entry list can't paint over it and the sidebar's scrolling can't cut it off.
  document.body.appendChild(addMenu);
  // Opens below the "+" button, or above it when there's more room there. If it still doesn't
  // fit, it's capped to the room it has and scrolls.
  function placeMenu() {
    var r = addBtn.getBoundingClientRect();
    addMenu.style.maxHeight = "";
    var h = addMenu.scrollHeight;
    var below = window.innerHeight - r.bottom - 14;
    var above = r.top - 14;
    var up = h > below && above > below;
    var room = up ? above : below;
    addMenu.style.maxHeight = h > room ? room + "px" : "";
    addMenu.style.top = (up ? r.top - 6 - Math.min(h, room) : r.bottom + 6) + "px";
    addMenu.style.left = Math.max(8, Math.min(r.right - addMenu.offsetWidth, window.innerWidth - addMenu.offsetWidth - 8)) + "px";
  }
  function closeMenu() { addMenu.hidden = true; addBtn.setAttribute("aria-expanded", "false"); }
  addBtn.addEventListener("click", function (ev) {
    ev.stopPropagation();
    var open = addMenu.hidden;
    addMenu.hidden = !open;
    addBtn.setAttribute("aria-expanded", String(open));
    if (open) { placeMenu(); addMenu.querySelector("button").focus(); }
  });
  // Scrolling or resizing would leave the menu behind, so it closes instead.
  window.addEventListener("resize", function () { if (!addMenu.hidden) closeMenu(); });
  document.addEventListener("scroll", function (ev) { if (!addMenu.hidden && ev.target !== addMenu) closeMenu(); }, true);
  document.addEventListener("click", function (ev) { if (!addMenu.hidden && !addMenu.contains(ev.target)) closeMenu(); });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && !addMenu.hidden) { closeMenu(); addBtn.focus(); } });

  // ---------------------------------------------------------------------
  // Validation
  // ---------------------------------------------------------------------

  function hasNull(v) {
    if (v === null) return true;
    if (Array.isArray(v)) return v.some(hasNull);
    if (v && typeof v === "object") return Object.keys(v).some(function (k) { return hasNull(v[k]); });
    return false;
  }

  function collectIds(v, out, path) {
    // Find id-like strings that are malformed (empty entries in id lists, bad item ids).
    if (Array.isArray(v)) v.forEach(function (x) { collectIds(x, out, path); });
    else if (v && typeof v === "object") Object.keys(v).forEach(function (k) { collectIds(v[k], out, k); });
    else if (typeof v === "string" && ["biomes", "blacklist", "fluids", "structure", "identifier", "entity", "sweetspot_type"].indexOf(path) !== -1) {
      if (!TAG_OR_ID_RE.test(v)) out.push(v);
    }
  }

  // Problems with one modifier (custom ones, and the ids inside known ones).
  function modifierIssues(m, add) {
    var schema = ANY_MODIFIER_BY_TYPE[m.type];
    if (!schema) {
      if (!ID_RE.test(m.type || "")) add("general", "A custom modifier needs a type id like mymod:my_modifier.");
      if (badRaw.has(m)) add("general", "A custom modifier's fields are not valid JSON.");
      return;
    }
    ["fish", "entry"].forEach(function (k) {
      if (m[k] !== undefined && !ID_RE.test(m[k] || "")) add("general", schema.label + " needs a fish entry id like starcatcher:aurora.");
    });
    if ((m.rarities || []).length === 0 && m.rarities) add("general", schema.label + " has no rarities picked.", true);
    ["chance", "weight"].forEach(function (k) {
      if (typeof m[k] === "number" && (m[k] < 0 || m[k] > 1) && schema.fields.some(function (f) { return f.k === k && f.hint && f.hint.indexOf(CHANCE_TIP) === 0; }))
        add("general", "The chance in " + schema.label + " should be between 0 and 1.", true);
    });
  }

  // Every problem with an entry: { field, msg, warn }. `field` names the alert slot
  // (the "!" next to a field's label) the message shows in; "general" sits by the title.
  // warn = true means it does not block generating the pack.
  function entryIssues(e, index) {
    var out = [];
    function add(field, msg, warn) { out.push({ field: field, msg: msg, warn: !!warn }); }
    var d = e.data;
    if (hasPath(e.kind)) {
      if (!PATH_RE.test(e.path || "")) add("path", "File name must be lowercase letters, numbers, _ - . or /.");
      var dup = state.entries.some(function (o, j) { return j !== index && o.kind === e.kind && o.path === e.path && fishNs(o) === fishNs(e); });
      if (dup) add("path", "Another " + KINDS[e.kind].label.toLowerCase() + " already uses the file name “" + e.path + "”.");
    }
    if (e.kind === "fish") { fishIssues(e, add); return out; }
    if (hasNull(d)) add("general", "Some number fields are empty or not valid numbers.");
    if (isAddedLoot(e.kind)) {
      if (!glmStyle()) add("general", KINDS[e.kind].label + " uses a NeoForge loot modifier, and " + state.pack.version + " runs on Forge, which doesn't have it. Pick 1.21.1 or later" + (e.kind === "box_loot" ? "." : ", or use a per fish treasure."));
      if (typeof d.chance === "number" && (d.chance <= 0 || d.chance > 1)) add("chance", "Chance should be above 0 and at most 1.");
      if (!(d.stacks || []).length) add("general", "Add an item, or this adds nothing.", true);
      if ((d.stacks || []).some(function (s) { return !s.stack || !ID_RE.test(s.stack.identifier || ""); })) add("general", "An item id is empty or not valid.");
      if ((d.stacks || []).some(function (s) { return s.stack && badRaw.has(s.stack); })) add("general", "An item's components are not valid JSON.");
      return out;
    }
    if (KINDS[e.kind].tagDir) {
      var what = KINDS[e.kind].what;
      if (!ID_RE.test(e.key || "")) add("key", "The tag is missing or not in the form namespace:name (without the #).");
      if (!(d.values || []).length) add("values", "Add at least one " + what + ".", true);
      if ((d.values || []).some(function (v) { return !TAG_OR_ID_RE.test(v); })) add("values", "A " + what + " is empty or not a valid id or #tag.");
      return out;
    }
    if (e.kind === "tag") {
      if (!(d.values || []).length) add("values", "Add at least one fish entry.", true);
      if ((d.values || []).some(function (v) { return !TAG_OR_ID_RE.test(v); })) add("values", "A fish entry is empty or not a valid id or #tag.");
      return out;
    }
    if (KINDS[e.kind].file) {
      if (!TAG_OR_ID_RE.test(e.key || "")) add("key", KINDS[e.kind].keyLabel + " is missing or not in the form namespace:id.");
      var same = state.entries.some(function (o, j) { return j !== index && o.kind === e.kind && o.key === e.key && e.key; });
      if (same) add("key", "Another " + KINDS[e.kind].label.toLowerCase() + " entry already uses “" + e.key + "”. Each id can only be in a data map once.");
    }
    if (KINDS[e.kind].single && state.entries.some(function (o, j) { return j !== index && o.kind === e.kind; }))
      add("general", "A pack can only have one " + KINDS[e.kind].label.toLowerCase() + ".");
    switch (e.kind) {
      case "item_modifiers": case "enchantment_modifiers": case "effect_modifiers":
        if (!(d.modifiers || []).length) add("general", "Add at least one modifier.", true);
        (d.modifiers || []).forEach(function (m) { modifierIssues(m, add); });
        break;
      case "catch_default": case "minigame_default":
        modifierIssues(d, add);
        break;
      case "treasure":
        if (!(d.loot_tables || []).length && !(d.stacks || []).length) add("general", "Add a loot table or an item, or the treasure gives nothing.", true);
        if ((d.loot_tables || []).some(function (t) { return !ID_RE.test(t.loot_table || ""); })) add("general", "A loot table id is empty or not valid.");
        if ((d.stacks || []).some(function (s) { return !s.stack || !ID_RE.test(s.stack.identifier || ""); })) add("general", "An item id is empty or not valid.");
        if ((d.stacks || []).some(function (s) { return s.stack && badRaw.has(s.stack); })) add("general", "An item's components are not valid JSON.");
        if ((d.blacklist || []).some(function (b) { return b.tag !== undefined ? !ID_RE.test(b.tag) : !ID_RE.test(b.item || ""); }))
          add("general", "A never give item is empty or not a valid id or #tag.");
        break;
      case "star":
        if (typeof d.height === "number" && (d.height < -90 || d.height > 90)) add("general", "Height should be between -90 and 90.", true);
        if (d.constellation && !ID_RE.test(d.constellation)) add("general", "The constellation id is not valid.");
        if (typeof d.size === "number" && d.size <= 0) add("general", "A size of 0 or less makes the star invisible.", true);
        break;
      case "mora_jai_easy": case "mora_jai_medium": case "mora_jai_hard":
        if (moraJaiClicks(d) === 0) add("general", "This box is already solved, so it opens by itself. Change a tile or the corner colour.");
        if (moraJaiClicks(d) < 0) add("general", "This box can't be solved, so nobody could open it.");
        break;
      case "constellation_line":
        if (!ID_RE.test(d.from || "")) add("from", "The first fish entry is missing or not valid.");
        if (!ID_RE.test(d.to || "")) add("to", "The second fish entry is missing or not valid.");
        if (d.from && d.from === d.to) add("to", "A line from a star to itself isn't drawn.", true);
        break;
      case "tackle_skin": case "default_tackle_skin":
        if (!ID_RE.test(d.skin || "")) add("general", "The skin id is not valid.");
        break;
      case "decoration":
        if (!ID_RE.test(d.interaction || "")) add("general", "The interaction id is not valid.");
        if (typeof d.scale === "number" && d.scale <= 0) add("general", "A scale of 0 or less makes the decoration invisible.", true);
        break;
      case "ground": case "message_background":
        if (!ID_RE.test(d.texture || "")) add("texture", "The texture is missing or not in the form namespace:path.");
        break;
      case "dimension":
        if (!ID_RE.test(d.dimension || "")) add("dimension", "The dimension id is missing or not valid.");
        break;
      case "bonemeal":
        if (!TAG_OR_ID_RE.test(d.block || "")) add("block", "The block is missing or not a valid id or #tag.");
        if (!d.item || !ID_RE.test(d.item.identifier || "")) add("item", "The item is missing or not valid.");
        if (d.item && badRaw.has(d.item)) add("item", "The components are not valid JSON.");
        if (typeof d.weight === "number" && d.weight < 1) add("general", "A weight under 1 never drops.", true);
        break;
      case "fish_restrictions":
        if (!(d.fish || []).length) add("general", "Add at least one fish entry, or nothing is changed.", true);
        if ((d.fish || []).some(function (v) { return !TAG_OR_ID_RE.test(v); })) add("general", "A fish entry is empty or not a valid id or #tag.");
        if (!(d.remove_restrictions || []).length && !(d.add_restrictions || []).length) add("general", "Add a restriction to add or remove, or nothing is changed.", true);
        if ((d.remove_restrictions || []).some(function (v) { return !TAG_OR_ID_RE.test(v); })) add("general", "A restriction to remove is not a valid id.");
        var badIds = [];
        collectIds(d.add_restrictions || [], badIds);
        if (badIds.length) add("general", "Some ids are empty or malformed: " + badIds.map(function (b) { return "“" + b + "”"; }).join(", "));
        restrictionIssues(d.add_restrictions || [], add);
        break;
    }
    return out;
  }

  function entryErrors(e, index) {
    return entryIssues(e, index).filter(function (p) { return !p.warn; }).map(function (p) { return p.msg; });
  }

  // Problems with a list of restrictions, on a fish or a fish restriction change.
  function restrictionIssues(list, add) {
    list.forEach(function (r) {
      var schema = RESTRICTION_BY_TYPE[r.type];
      if (schema) {
        var problem = schema.check && schema.check(r);
        if (problem) add("general", schema.label + ": " + problem);
        if (r.type === "starcatcher:any_of") {
          if (!(r.groups || []).length) add("general", "Any of has no groups, so the fish can never bite.", true);
          (r.groups || []).forEach(function (group) {
            if (!group.length) add("general", "Any of has an empty group, which always passes.", true);
            restrictionIssues(group, add);
          });
        }
        if (r.type === "starcatcher:none_of") restrictionIssues(r.restrictions || [], add);
        return;
      }
      if (!ID_RE.test(r.type || "")) add("general", "A custom restriction needs a type id like mymod:my_restriction.");
      if (badRaw.has(r)) add("general", "A custom restriction's fields are not valid JSON.");
    });
    list.filter(function (r) { return r.type === "starcatcher:bait"; }).forEach(function (r) {
      Object.keys(r.baits || {}).forEach(function (k) { if (!ID_RE.test(k)) add("general", "Bait id “" + k + "” is not valid."); });
    });
  }

  // Fish problems (the file name is checked in entryIssues).
  function fishIssues(f, add) {
    var d = f.data;
    var item = d.catch_info && d.catch_info.item && d.catch_info.item.identifier;
    if (!item || !ID_RE.test(item)) add("item", "Item id is missing or not in the form namespace:item.");
    if (hasNull(d)) add("general", "Some number fields are empty or not valid numbers.");
    var bad = [];
    collectIds(d, bad);
    bad = bad.filter(function (b) { return b !== item; }); // the item id already has its own message
    if (bad.length) add("general", "Some ids are empty or malformed: " + bad.map(function (b) { return "“" + b + "”"; }).join(", "));
    var nbt = d.catch_info && d.catch_info.entity_nbt;
    if (typeof nbt === "string" && !nbtLooksValid(nbt)) add("general", "The entity NBT needs to be inside { }.");
    restrictionIssues(d.restrictions || [], add);
    if (!d.skips_minigame && !(d.difficulty && d.difficulty.sweetspots && d.difficulty.sweetspots.length))
      add("sweetspots", "No sweetspots: the minigame cannot be won. Load a preset or add a sweetspot.", true);
  }

  // ---------------------------------------------------------------------
  // Pack settings
  // ---------------------------------------------------------------------

  var nameInput = document.getElementById("pack-name");
  var nsInput = document.getElementById("pack-namespace");
  var descInput = document.getElementById("pack-description");
  var versionSel = document.getElementById("pack-version");
  var replaceBox = document.getElementById("pack-replace");
  VERSIONS.forEach(function (v) { versionSel.appendChild(el("option", { value: v.id, text: v.id })); });
  versionSel.addEventListener("change", function () { state.pack.version = versionSel.value; save(); renderPreview(); });
  replaceBox.addEventListener("change", function () { state.pack.replace = replaceBox.checked; save(); renderPreview(); });

  function renderPack() {
    nameInput.value = state.pack.name || "";
    nsInput.value = state.pack.namespace || "";
    descInput.value = state.pack.description || "";
    state.pack.version = versionById(state.pack.version).id; // older saves have no version yet
    versionSel.value = state.pack.version;
    replaceBox.checked = !!state.pack.replace;
    nsInput.classList.toggle("invalid", !NAMESPACE_RE.test(state.pack.namespace || ""));
  }

  nameInput.addEventListener("input", function () {
    state.pack.name = nameInput.value;
    if (state.pack.nsAuto) {
      state.pack.namespace = slugify(nameInput.value);
      nsInput.value = state.pack.namespace;
      nsInput.classList.remove("invalid");
    }
    save();
    renderList();
    updateFullPath();
  });
  nsInput.addEventListener("input", function () {
    state.pack.namespace = nsInput.value.trim();
    state.pack.nsAuto = false;
    nsInput.classList.toggle("invalid", !NAMESPACE_RE.test(state.pack.namespace));
    save();
    renderList();
    updateFullPath();
  });
  descInput.addEventListener("input", function () { state.pack.description = descInput.value; save(); });

  // ---------------------------------------------------------------------
  // Status line
  // ---------------------------------------------------------------------

  var statusEl = document.getElementById("status");
  function setStatus(msg, kind, list) {
    statusEl.textContent = msg;
    statusEl.className = "status" + (kind ? " " + kind : "");
    if (list && list.length) statusEl.appendChild(el("ul", null, list.map(function (t) { return el("li", { text: t }); })));
  }

  function jszipReady() {
    if (typeof JSZip === "undefined") {
      setStatus("JSZip failed to load. Check your connection and reload the page.", "error");
      return false;
    }
    return true;
  }

  // ---------------------------------------------------------------------
  // Download
  // ---------------------------------------------------------------------

  document.getElementById("download").addEventListener("click", function () {
    if (!jszipReady()) return;
    var errors = [];
    if (!NAMESPACE_RE.test(state.pack.namespace || "")) errors.push("Pack: the namespace must be lowercase letters, numbers, _ - or .");
    if (!state.entries.length) errors.push("Pack: add at least one entry.");
    state.entries.forEach(function (f, i) {
      entryErrors(f, i).forEach(function (e) { errors.push(entryName(f) + ": " + e); });
    });
    if (errors.length) {
      setStatus("Fix these first:", "error", errors);
      return;
    }

    var btn = this;
    btn.disabled = true;
    setStatus("Generating…");

    var zip = new JSZip();
    zip.file("pack.mcmeta", JSON.stringify(
      packMeta(state.pack.version, state.pack.description || state.pack.name || "Starcatcher datapack"), null, 2));
    packFiles().forEach(function (f) { zip.file(f.path, JSON.stringify(f.json, null, 2)); });

    var fileName = (state.pack.namespace || "starcatcher_datapack") + ".zip";
    zip.generateAsync({ type: "blob", compression: "DEFLATE" })
      .then(function (blob) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        setStatus("Downloaded " + fileName + " with " + state.entries.length + " entr" + (state.entries.length === 1 ? "y" : "ies") + ".", "ok");
      })
      .catch(function (err) { setStatus("Could not generate the datapack: " + err.message, "error"); })
      .then(function () { btn.disabled = false; });
  });

  // ---------------------------------------------------------------------
  // Import
  // ---------------------------------------------------------------------

  var fileInput = document.getElementById("import-file");
  document.getElementById("import-zip").addEventListener("click", function () { fileInput.click(); });

  fileInput.addEventListener("change", function () {
    var files = Array.prototype.slice.call(fileInput.files || []);
    fileInput.value = "";
    importFiles(files);
  });

  // Files from the import button or dropped on the page: a .zip replaces the pack,
  // .json files are added to it.
  function importFiles(files) {
    if (!files.length) return;
    var zips = files.filter(function (f) { return /\.zip$/i.test(f.name); });
    var jsons = files.filter(function (f) { return /\.json$/i.test(f.name); });
    if (zips.length) importZip(zips[0]);
    else if (jsons.length) importJsonFiles(jsons);
    else setStatus("Only .zip datapacks and .json files can be imported.", "error");
  }

  // Which kind a data map file is, from its path under data_maps/ (e.g. "item/tackle_skin").
  // A lone .json only has its file name, so "modifiers" is taken as item modifiers.
  function kindFromMapFile(file) {
    var exact = MAP_KINDS.filter(function (k) { return KINDS[k].file === file; })[0];
    if (exact) return exact;
    var base = file.split("/").pop();
    return MAP_KINDS.filter(function (k) { return KINDS[k].file.split("/").pop() === base; })[0] || null;
  }
  function kindFromListName(name) {
    // a lone file is just called easy.json, without its mora_jai folder
    return LIST_KINDS.filter(function (k) { return KINDS[k].list === name || KINDS[k].list === "mora_jai/" + name; })[0] || null;
  }

  function kindFromSingleName(name) {
    return SINGLE_KINDS.filter(function (k) { return KINDS[k].single === name; })[0] || null;
  }

  // Data map values -> entries of one kind
  function entriesFromMap(kind, json) {
    var values = json && json.values && typeof json.values === "object" && !Array.isArray(json.values) ? json.values : {};
    return Object.keys(values).map(function (key) {
      var v = values[key];
      if (v && typeof v === "object" && !Array.isArray(v) && v.value !== undefined && Object.keys(v).length <= 2) v = v.value; // {"value": ..., "replace": ...} form
      var data;
      switch (kind) {
        case "item_modifiers": case "enchantment_modifiers": case "effect_modifiers": data = { modifiers: Array.isArray(v) ? clone(v) : [] }; break;
        case "treasure": v = v || {}; data = { loot_tables: clone(v.loot_tables || []), stacks: clone(v.stacks || []), blacklist: clone(v.blacklist || []) }; break;
        case "tackle_skin": data = { skin: typeof v === "string" ? v : "" }; break;
        case "star": v = v || {};
          data = { angle: typeof v.angle === "number" ? v.angle : 0, height: typeof v.height === "number" ? v.height : 0,
            size: typeof v.size === "number" ? v.size : 1, color: typeof v.color === "string" ? v.color.toUpperCase() : "#FFFFFF",
            constellation: typeof v.constellation === "string" ? v.constellation : "",
            moon_phases: Array.isArray(v.moon_phases) ? v.moon_phases.filter(function (p) { return typeof p === "number"; }) : [] };
          break;
        case "decoration": v = v || {};
          data = { interaction: v.interaction || "", scale: typeof v.scale === "number" ? v.scale : 0, random_scale: v.random_scale || 0,
            offset: Array.isArray(v.offset) ? v.offset : [0, 0, 0], random_offset: Array.isArray(v.random_offset) ? v.random_offset : [0, 0, 0] };
          break;
        default: data = { texture: typeof v === "string" ? v : "" };
      }
      return { kind: kind, key: key, data: data };
    });
  }
  // "add" list items -> entries of one kind
  function entriesFromList(kind, json) {
    return (json && Array.isArray(json.add) ? json.add : []).map(function (item) {
      var data = clone(item);
      if (kind === "bonemeal" && (!data.item || typeof data.item !== "object")) data.item = { identifier: "" };
      // a single id can be written without the list
      if (kind === "fish_restrictions") ["fish", "remove_restrictions"].forEach(function (k) {
        data[k] = typeof data[k] === "string" ? [data[k]] : Array.isArray(data[k]) ? data[k] : [];
      });
      if (isMoraJai(kind)) data = cleanMoraJai(data || {});
      return { kind: kind, data: data };
    });
  }
  // Whether a list file removes the mod's defaults (made with "Replace the mod's data").
  function removesDefaults(kind, json) {
    var removed = (json && Array.isArray(json.remove) ? json.remove : []).map(canon);
    var defaults = DEFAULT_LISTS[kind] || [];
    // match golden worms with a single modifier too
    if (kind === "bonemeal") VERSIONS.forEach(function (v) {
      defaults = defaults.concat(bonemealDefaults(v.id, GOLDEN_MODIFIERS), bonemealDefaults(v.id, GOLDEN_MODIFIERS.slice(0, 1)));
    });
    // match configs without a treasure chance
    if (kind === "minigame_default") defaults = defaults.concat([{ type: "starcatcher:spawn_treasure", chance: 0.02 }]);
    defaults = defaults.map(canon);
    return removed.length > 0 && removed.every(function (r) { return defaults.indexOf(r) >= 0; });
  }

  // A tag file's values as plain strings ({"id": ..., "required": false} entries become their id).
  function tagValues(d) {
    return (Array.isArray(d.values) ? d.values : []).map(function (v) { return typeof v === "string" ? v : (v && v.id) || ""; });
  }

  // A fish file needs at least catch_info.item.identifier; anything else is filled in by the editor.
  function looksLikeFish(d) {
    return !!d && typeof d === "object" && !Array.isArray(d) && !!d.catch_info && typeof d.catch_info === "object" &&
      !!d.catch_info.item && typeof d.catch_info.item.identifier === "string";
  }

  function importJsonFiles(files) {
    Promise.all(files.map(function (file) {
      return file.text().then(function (text) {
        try { return { name: file.name, data: JSON.parse(text) }; }
        catch (e) { return { name: file.name, error: "not valid JSON" }; }
      });
    })).then(function (results) {
      var added = 0;
      var bad = [];
      results.forEach(function (r) {
        if (r.error) { bad.push(r.name + ": " + r.error); return; }
        var name = r.name.replace(/\.json$/i, "");
        var base = name.toLowerCase().replace(/[^a-z0-9_.\-]+/g, "_").replace(/^_+|_+$/g, "");
        if (looksLikeFish(r.data)) {
          // File name becomes the fish's file name; fall back to the item id.
          base = base || pathFromItem(r.data.catch_info.item.identifier) || "fish";
          state.entries.push({ kind: "fish", path: uniquePath("fish", base), pathAuto: false, data: r.data });
          added++;
          return;
        }
        var singleKind = kindFromSingleName(name);
        if (singleKind && typeof r.data === "string") {
          state.entries.push({ kind: singleKind, data: { skin: r.data } });
          added++;
          return;
        }
        var d = r.data || {};
        var listKind = kindFromListName(name);
        if (listKind && Array.isArray(d.add)) {
          entriesFromList(listKind, d).forEach(function (e) { state.entries.push(e); added++; });
          return;
        }
        var mapKind = kindFromMapFile(name);
        if (mapKind && d.values && typeof d.values === "object" && !Array.isArray(d.values)) {
          entriesFromMap(mapKind, d).forEach(function (e) { state.entries.push(e); added++; });
          return;
        }
        if (Array.isArray(d.values)) {
          state.entries.push({ kind: "tag", path: uniquePath("tag", base || "my_fish"), data: { values: d.values.map(function (v) { return typeof v === "string" ? v : (v && v.id) || ""; }) } });
          added++;
          return;
        }
        bad.push(r.name + ": not a Starcatcher file this generator knows");
      });
      if (added) {
        state.selected = state.entries.length - 1;
        rerender();
      }
      var msg = added ? "Added " + added + " entr" + (added === 1 ? "y" : "ies") + "." : "Nothing added.";
      if (bad.length) setStatus(msg + " Skipped:", "error", bad);
      else setStatus(msg, "ok");
    });
  }

  // Drag and drop anywhere on the page. The counter keeps the overlay up while
  // the cursor moves between child elements.
  var dragDepth = 0;
  function hasFiles(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], "Files") !== -1; }
  document.addEventListener("dragenter", function (e) {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth++;
    document.body.classList.add("dropping");
  });
  document.addEventListener("dragover", function (e) {
    if (!hasFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  });
  document.addEventListener("dragleave", function (e) {
    if (!hasFiles(e)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) document.body.classList.remove("dropping");
  });
  document.addEventListener("drop", function (e) {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth = 0;
    document.body.classList.remove("dropping");
    importFiles(Array.prototype.slice.call(e.dataTransfer.files || []));
  });

  // A global treasure's loot table back into { chance, stacks } (either loot style).
  function globalTreasureFromTable(t) {
    var pool = (t && Array.isArray(t.pools) && t.pools[0]) || {};
    var conds = Array.isArray(pool.conditions) ? pool.conditions : pool.condition ? [pool.condition] : [];
    var chance = 1;
    conds.forEach(function (c) { if ((c.type || c.condition) === "minecraft:random_chance" && typeof c.chance === "number") chance = c.chance; });
    var stacks = (Array.isArray(pool.entries) ? pool.entries : []).filter(function (x) { return x && x.type === "minecraft:item"; }).map(function (x) {
      var stack = { identifier: x.name || "", count: 1 };
      var fns = x.functions || x.modifier || [];
      (Array.isArray(fns) ? fns : [fns]).forEach(function (f) {
        var type = f && (f.type || f.function);
        if (type === "minecraft:set_count" && typeof f.count === "number") stack.count = f.count;
        if (type === "minecraft:set_components" && f.components && typeof f.components === "object") stack.data_components_patch = f.components;
      });
      return { stack: stack, weight: typeof x.weight === "number" ? x.weight : 1 };
    });
    return { chance: chance, stacks: stacks };
  }

  function importZip(file) {
    if (!jszipReady()) return;
    setStatus("Reading " + file.name + "…");

    var FISH_RE = /^(?:.*\/)?data\/([^\/]+)\/starcatcher\/fish\/(.+)\.json$/;
    var TAG_RE = /^(?:.*\/)?data\/([^\/]+)\/tags\/starcatcher\/fish\/(.+)\.json$/;
    var MAP_RE = /^(?:.*\/)?data\/starcatcher\/data_maps\/(.+)\.json$/;
    var SINGLE_RE = /^(?:.*\/)?data\/starcatcher\/([^\/]+)\.json$/;
    var LIST_RE = /^(?:.*\/)?data\/([^\/]+)\/starcatcher\/((?:mora_jai\/)?[^\/]+)\.json$/;
    // Global treasures: their loot tables (the loot modifiers are made again from them).
    var GLOBAL_RE = new RegExp("^(?:.*/)?data/([^/]+)/loot_tables?/" + GLOBAL_TREASURE_DIR + "/(.+)\\.json$");
    var RARITY_RE = new RegExp("^(?:.*/)?data/([^/]+)/loot_tables?/" + RARITY_TREASURE_DIR + "/(" + TREASURE_RARITIES.join("|") + ")/(.+)\\.json$");
    var BOX_LOOT_RE = new RegExp("^(?:.*/)?data/([^/]+)/loot_tables?/" + BOX_LOOT_DIR + "/(easy|medium|hard|extras)/(.+)\\.json$");
    // Item, block and biome tags: data/<ns>/tags/<item|items|block|blocks|worldgen/biome>/<name>.json
    var PLAIN_TAG_RE = /^(?:.*\/)?data\/([^\/]+)\/tags\/(items?|blocks?|worldgen\/biome)\/(.+)\.json$/;
    var PLAIN_TAG_KIND = { item: "item_tag", items: "item_tag", block: "block_tag", blocks: "block_tag", "worldgen/biome": "biome_tag" };

    JSZip.loadAsync(file).then(function (zip) {
      var wanted = [];
      var mcmeta = null;
      zip.forEach(function (relPath, entry) {
        if (entry.dir) return;
        var m = relPath.match(FISH_RE);
        if (m) { wanted.push({ type: "fish", ns: m[1], path: m[2], entry: entry }); return; }
        m = relPath.match(TAG_RE);
        if (m) { wanted.push({ type: "tag", ns: m[1], path: m[2], entry: entry }); return; }
        m = relPath.match(MAP_RE);
        if (m && kindFromMapFile(m[1]) && KINDS[kindFromMapFile(m[1])].file === m[1]) { wanted.push({ type: "map", kind: kindFromMapFile(m[1]), entry: entry }); return; }
        m = relPath.match(GLOBAL_RE);
        if (m) { wanted.push({ type: "global", ns: m[1], path: m[2], entry: entry }); return; }
        m = relPath.match(RARITY_RE);
        if (m) { wanted.push({ type: "global", ns: m[1], rarity: m[2], path: m[3], entry: entry }); return; }
        m = relPath.match(BOX_LOOT_RE);
        if (m) { wanted.push({ type: "boxloot", ns: m[1], difficulty: m[2], path: m[3], entry: entry }); return; }
        m = relPath.match(PLAIN_TAG_RE);
        if (m) { wanted.push({ type: "plaintag", kind: PLAIN_TAG_KIND[m[2]], key: m[1] + ":" + m[3], entry: entry }); return; }
        m = relPath.match(SINGLE_RE);
        if (m && kindFromSingleName(m[1])) { wanted.push({ type: "single", kind: kindFromSingleName(m[1]), entry: entry }); return; }
        m = relPath.match(LIST_RE);
        if (m && kindFromListName(m[2])) { wanted.push({ type: "list", ns: m[1], kind: kindFromListName(m[2]), entry: entry }); return; }
        if (/(^|\/)pack\.mcmeta$/.test(relPath) && !mcmeta) mcmeta = entry;
      });
      if (!wanted.length) throw new Error("no Starcatcher fish, tags, data maps or lists found in this zip.");

      return Promise.all(wanted.map(function (w) {
        return w.entry.async("string").then(function (text) {
          try { w.data = JSON.parse(text); } catch (e) { w.error = e.message; }
          return w;
        });
      })).then(function (loaded) {
        return (mcmeta ? mcmeta.async("string") : Promise.resolve(null)).then(function (metaText) {
          return { loaded: loaded, metaText: metaText };
        });
      });
    }).then(function (res) {
      // Single value files are just a string, everything else is an object.
      function readable(f) { return f.data && typeof f.data === (f.type === "single" ? "string" : "object"); }
      var good = res.loaded.filter(readable);
      var bad = res.loaded.filter(function (f) { return !readable(f); });
      if (!good.length) throw new Error("none of the files could be read as JSON.");
      if (state.entries.length && !confirm("Replace the " + state.entries.length + " entries currently in the generator with the ones from this zip?")) {
        setStatus("Import cancelled.");
        return;
      }

      // Pack namespace = the one most fish, tags and lists use; fish and tags in others keep their own.
      var counts = {};
      good.forEach(function (f) { if (f.ns) counts[f.ns] = (counts[f.ns] || 0) + 1; });
      var ns = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0] || state.pack.namespace;

      var description = "";
      var version = null;
      try {
        var meta = res.metaText ? JSON.parse(res.metaText) : null;
        var desc = meta && meta.pack && meta.pack.description;
        description = typeof desc === "string" ? desc : (desc ? JSON.stringify(desc) : "");
        version = versionFromMeta(meta && meta.pack);
      } catch (e) { /* ignore a broken pack.mcmeta */ }
      if (version) state.pack.version = version;

      var entries = [], replace = false;
      good.forEach(function (w) {
        if (w.type === "fish" || w.type === "tag") {
          var entry = w.type === "fish" ? { kind: "fish", path: w.path, data: w.data }
            : { kind: "tag", path: w.path, data: { values: (Array.isArray(w.data.values) ? w.data.values : []).map(function (v) { return typeof v === "string" ? v : (v && v.id) || ""; }) } };
          if (w.ns !== ns) entry.ns = w.ns;
          if (w.type === "tag" && w.data.replace === true) replace = true;
          entries.push(entry);
        } else if (w.type === "global") {
          var g = { kind: "global_treasure", path: w.path, data: Object.assign({ rarity: w.rarity || "every" }, globalTreasureFromTable(w.data)) };
          if (w.ns !== ns) g.ns = w.ns;
          entries.push(g);
        } else if (w.type === "boxloot") {
          var b = { kind: "box_loot", path: w.path, data: Object.assign({ difficulty: w.difficulty }, globalTreasureFromTable(w.data)) };
          if (w.ns !== ns) b.ns = w.ns;
          entries.push(b);
        } else if (w.type === "plaintag") {
          entries.push({ kind: w.kind, key: w.key, data: { values: tagValues(w.data) } });
        } else if (w.type === "single") {
          entries.push({ kind: w.kind, data: { skin: w.data } });
        } else if (w.type === "map") {
          if (w.data.replace === true) replace = true;
          entriesFromMap(w.kind, w.data).forEach(function (e) { entries.push(e); });
        } else {
          if (removesDefaults(w.kind, w.data)) replace = true;
          entriesFromList(w.kind, w.data).forEach(function (e) { entries.push(e); });
        }
      });

      state.pack.namespace = ns;
      state.pack.nsAuto = false;
      state.pack.replace = replace;
      if (description) state.pack.description = description;
      state.entries = entries;
      state.selected = entries.length ? 0 : -1;
      renderPack();
      rerender();
      var msg = "Imported " + entries.length + " entr" + (entries.length === 1 ? "y" : "ies") + ".";
      if (bad.length) setStatus(msg + " Skipped files that are not valid JSON:", "error", bad.map(function (b) { return b.entry.name + ": " + b.error; }));
      else setStatus(msg, "ok");
    }).catch(function (err) {
      setStatus("Could not import: " + err.message, "error");
    });
  }

  // ---------------------------------------------------------------------
  // Start over
  // ---------------------------------------------------------------------

  document.getElementById("clear-all").addEventListener("click", function () {
    if (!confirm("Remove every entry and reset the pack settings? This cannot be undone.")) return;
    state = freshState();
    renderPack();
    rerender();
    setStatus("");
  });

  // ---------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------

  if (state.selected >= state.entries.length) state.selected = state.entries.length - 1;
  if (state.selected < 0 && state.entries.length) state.selected = 0;
  // (?) bubbles written straight into the HTML (Pack section) also need keeping on screen.
  Array.prototype.forEach.call(document.querySelectorAll(".sidebar .tip"), function (t) {
    t.addEventListener("mouseenter", function () { fitTip(t); });
    t.addEventListener("focus", function () { fitTip(t); });
  });

  // The page scrolls inside .content (below the site header), not the window. Its visible
  // height caps the sticky sidebar so the Download panel can always be scrolled to.
  function updateViewHeight() {
    var scroller = document.querySelector(".content");
    document.documentElement.style.setProperty("--view-h", (scroller ? scroller.clientHeight : window.innerHeight) + "px");
  }
  window.addEventListener("resize", updateViewHeight);
  updateViewHeight();

  renderPack();
  renderList();
  renderEditor();
})();
