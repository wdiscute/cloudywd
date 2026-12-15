/*
 * Artisan Machines datapack generator (Minecraft 1.20.1, 1.21.1, 26.1.2, 26.2 and 26.3; see VERSIONS).
 * Same layout and form helpers as the Starcatcher generator (/mods/starcatcher/datapack-generator.js).
 *
 * Everything runs in the browser. Each entry is kept as plain JS objects that are
 * (almost exactly) the JSON the mod reads, so the form edits those objects directly
 * and the download writes them out.
 *
 * Kinds of entries and where they go in the zip:
 *   recipe    data/<namespace>/recipe/<name>.json  ("recipes" on 1.20.1)   (one file each)
 *   upgrade   data/artisan_machines/data_maps/item/artisan_upgrades.json    (one entry per item)
 *   settings  data/artisan_machines/data_maps/block_entity_type/machine_settings.json
 *   tapper    data/artisan_machines/data_maps/block/tapper.json
 *   mushroom  data/artisan_machines/data_maps/block/mushroom_log.json
 *   fuel      data/artisan_machines/data_maps/item/hopper_fuel.json
 * The formats come from the mod's codecs (ArtisanSerializer, ChancedStack, MachineUpgrade,
 * MachineSettings, the upgrade types and ArtisanDataMaps).
 */
(function () {
  "use strict";

  // Shared helpers from /mods/generator-common.js.
  var G = window.GenCommon;
  var clone = G.clone, el = G.el, withCode = G.withCode, ICONS = G.ICONS, iconButton = G.iconButton,
    removeButton = G.removeButton, addButton = G.addButton, alertSlot = G.alertSlot, flash = G.flash,
    makeRowDraggable = G.makeRowDraggable;

  // Data pack format for each supported Minecraft version (minecraft.wiki "Pack format").
  // From 1.21.9 on, formats have a minor part and pack.mcmeta uses min_format / max_format.
  // What changes between versions:
  //   recipeDir      1.20.1 keeps recipes in "recipes", 1.21 renamed the folder to "recipe"
  //   ingredients    "object" = {"item": "..."} / {"tag": "..."} (up to 1.21.1),
  //                  "string" = "minecraft:string" / "#minecraft:wool" (1.21.2 and later)
  //   disable        the condition that turns a recipe off (checked in the Forge / NeoForge jars):
  //                  Forge 1.20.1 "forge:false" under "conditions", NeoForge 1.21.1 "neoforge:false",
  //                  NeoForge 26.x "neoforge:never" (both under "neoforge:conditions")
  //   nbt            1.20.1 has no data components: item extras are NBT, and vanilla item
  //                  stacks are written {"id", "Count"} instead of {"id", "count"}
  // Data map paths (data/<ns>/data_maps/...) are the same on every version.
  var VERSIONS = [
    { id: "1.20.1", format: 15, recipeDir: "recipes", ingredients: "object", disable: "forge:false", nbt: true },
    { id: "1.21.1", format: 48, recipeDir: "recipe", ingredients: "object", disable: "neoforge:false" },
    { id: "26.1.2", format: [101, 1], recipeDir: "recipe", ingredients: "string", disable: "neoforge:never" },
    { id: "26.2", format: [107, 1], recipeDir: "recipe", ingredients: "string", disable: "neoforge:never" },
    { id: "26.3", format: [121, 0], recipeDir: "recipe", ingredients: "string", disable: "neoforge:never" }
  ];
  var DEFAULT_VERSION = "1.21.1";
  function versionById(id) {
    return VERSIONS.filter(function (v) { return v.id === id; })[0] || versionById(DEFAULT_VERSION);
  }
  function currentVersion() { return versionById(state.pack.version); }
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
  var STORAGE_KEY = "artisan-datapack-generator-v1";
  var MOD = "artisan_machines";

  // ---------------------------------------------------------------------
  // Option lists
  // ---------------------------------------------------------------------

  // [id, name] for every machine. The first 17 have recipes; the Tapper and Mushroom Log don't.
  var MACHINES = [
    ["loom", "Loom"], ["cheese_press", "Cheese Press"], ["wine_keg", "Wine Keg"], ["aging_cask", "Aging Cask"],
    ["ancient_cask", "Ancient Cask"], ["crystalarium", "Crystalarium"], ["deluxe_worm_farm", "Deluxe Worm Farm"],
    ["fish_smoker", "Fish Smoker"], ["dehydrator", "Dehydrator"], ["mayonnaise_machine", "Mayonnaise Machine"],
    ["preserves_jar", "Preserves Jar"], ["seed_maker", "Seed Maker"], ["recycling_machine", "Recycling Machine"],
    ["bait_maker", "Bait Maker"], ["oil_maker", "Oil Maker"], ["charging_rod", "Charging Rod"],
    ["espresso_machine", "Espresso Machine"], ["tapper", "Tapper"], ["mushroom_log", "Mushroom Log"]
  ].map(function (m) { return [MOD + ":" + m[0], m[1]]; });
  var RECIPE_MACHINES = MACHINES.slice(0, 17);
  function machineName(id) {
    var m = MACHINES.filter(function (x) { return x[0] === id; })[0];
    return m ? m[1] : id;
  }

  // The example recipes that come with the mod (data/artisan_machines/recipe/<name>.json)
  var EXAMPLE_RECIPES = ["bone_from_bait_maker", "cooked_cod_from_fish_smoker", "cooked_salmon_from_fish_smoker",
    "diamond_from_crystalarium", "dragon_breath_from_ancient_cask", "dragon_breath_from_ancient_cask_upgraded",
    "emerald_from_crystalarium", "hay_block_from_dehydrator", "hay_block_from_dehydrator_upgraded",
    "honey_bottle_from_espresso_machine", "honey_bottle_from_oil_maker", "milk_bucket_from_mayonnaise_machine",
    "potion_from_wine_keg", "diamond_from_recycling_machine", "sea_pickle_from_preserves_jar",
    "sea_pickle_from_preserves_jar_upgraded", "slime_ball_from_deluxe_worm_farm", "sweet_berries_from_aging_cask",
    "wheat_seeds_from_seed_maker", "white_wool_from_loom", "yellow_wool_from_cheese_press"];

  // Suggestions shown under text fields (players can still type anything).
  var SUGGEST = {
    upgradeItems: ["stone_hand", "tiny_gnome", "pink_matter", "ancient_cog", "broken_clock", "black_opal", "ancient_roe",
      "infinity_worm", "inserter", "cordycep", "enkephalin", "gray_anatomy", "recycled_core"].map(function (s) { return MOD + ":" + s; }),
    logs: ["minecraft:oak_log", "minecraft:birch_log", "minecraft:spruce_log", "minecraft:jungle_log", "minecraft:acacia_log",
      "minecraft:dark_oak_log", "minecraft:mangrove_log", "minecraft:cherry_log", "minecraft:crimson_stem", "minecraft:warped_stem"],
    nearby: ["minecraft:oak_leaves", "minecraft:birch_leaves", "minecraft:jungle_leaves", "minecraft:azalea_leaves",
      "minecraft:nether_wart_block", "minecraft:warped_wart_block", "minecraft:moss_block", "minecraft:mycelium"],
    fuel: ["minecraft:coal", "minecraft:charcoal", "minecraft:coal_block", "minecraft:blaze_rod", "minecraft:lava_bucket"],
    machines: MACHINES.map(function (m) { return m[0]; })
  };

  // The kinds of entries. `file` is the data map the entry goes in (recipes are files of their own).
  var KINDS = {
    recipe: { label: "Machine recipe" },
    upgrade: { label: "Upgrade", file: "item/artisan_upgrades", keyLabel: "Upgrade item", suggest: "upgradeItems",
      keyHint: "The item that works as an upgrade. Any item can be one, e.g. `artisan_machines:broken_clock` or `minecraft:clock`." },
    settings: { label: "Machine settings", file: "block_entity_type/machine_settings", keyLabel: "Machine",
      keyHint: "The machine these settings are for." },
    tapper: { label: "Tapper block", file: "block/tapper", keyLabel: "Block", suggest: "logs",
      keyHint: "A block the Tapper can be placed on, e.g. `minecraft:oak_log`.\n\nThe Tapper can only go on the side of blocks listed here." },
    mushroom: { label: "Mushroom Log block", file: "block/mushroom_log", keyLabel: "Nearby block", suggest: "nearby",
      keyHint: "A block that, placed near the Mushroom Log, can make it grow something, e.g. `minecraft:oak_leaves`." },
    fuel: { label: "Hopper fuel", file: "item/hopper_fuel", keyLabel: "Fuel item", suggest: "fuel",
      keyHint: "An item that powers Artisan Hoppers, e.g. `minecraft:coal`." }
  };
  var KIND_ORDER = ["recipe", "upgrade", "settings", "tapper", "mushroom", "fuel"];
  function mapPath(kind) { return "data/" + MOD + "/data_maps/" + KINDS[kind].file + ".json"; }

  // ---------------------------------------------------------------------
  // Upgrade effects. Each field: { k, label, type, ...options } (see fieldsGrid).
  // ---------------------------------------------------------------------

  var CHANCE_HINT = "0 to 1. 1 means always, 0.5 means half the time.";
  var HOURS_HINT = "In in-game hours. 24 hours is one in-game day (20 minutes).";
  var EFFECTS = [
    { id: "double_result", label: "Double result", fields: [] },
    { id: "processing_time_multiplier", label: "Processing time multiplier", fields: [
      { k: "multiplier", label: "Multiplier", type: "float", def: 0.5, tip: true, hint: "Multiplies how long recipes take.\n\n0.5 is twice as fast, 2 is twice as slow." }] },
    { id: "add_all_to_result", label: "Add all to result", fields: [
      { k: "chance", label: "Chance", type: "float", def: 1, tip: true, hint: CHANCE_HINT + "\n\nWhen it rolls, every item below is added to the harvest." },
      { k: "stacks", label: "Items", type: "stacks", addLabel: "Add item" },
      { k: "tags", label: "Tags", type: "idlist", tags: true, addLabel: "Add tag", tip: true, hint: "Every item in each tag is added. Write tags with a #, e.g. `#minecraft:beds`." }] },
    { id: "add_random_to_result", label: "Add random to result", fields: [
      { k: "chance", label: "Chance", type: "float", def: 0.25, tip: true, hint: CHANCE_HINT + "\n\nWhen it rolls, one random item from below is added to the harvest." },
      { k: "stacks", label: "Items", type: "stacks", addLabel: "Add item" },
      { k: "tags", label: "Tags", type: "idlist", addLabel: "Add tag", tip: true, hint: "Every item in each tag can be picked. Write tags without a #, e.g. `minecraft:beds`." }] },
    { id: "transmute_result", label: "Transmute result", fields: [
      { k: "transmutations", label: "Transmutations", type: "transmutations" }] },
    { id: "infinite_craft", label: "Infinite craft", fields: [
      { k: "processing_hours", label: "Processing hours", type: "int", def: 24, tip: true, hint: HOURS_HINT + "\n\nThe machine makes the result this often, forever, with no input." },
      { k: "result", label: "Result", type: "chanced", addLabel: "Add result" }] },
    { id: "start_recipe", label: "Start recipe", fields: [
      { k: "chance_to_start", label: "Chance to start", type: "float", def: 0.1, tip: true, hint: CHANCE_HINT + "\n\nRolled every time the idle machine ticks (once a second by default). When it starts, lightning strikes the machine." },
      { k: "processing_hours", label: "Processing hours", type: "int", def: 8, tip: true, hint: HOURS_HINT },
      { k: "during_storm_only", label: "Thunderstorms only", type: "bool", def: true },
      { k: "result", label: "Result", type: "chanced", addLabel: "Add result" }] },
    { id: "preserve_quality", label: "Preserve quality", fields: [
      { k: "excluded_inputs", label: "Excluded inputs", type: "idlist", tags: true, addLabel: "Add item or tag" },
      { k: "excluded_outputs", label: "Excluded outputs", type: "idlist", tags: true, addLabel: "Add item or tag" }],
      hint: "For the Quality Food mod. The results keep the lowest quality of the items that went in." },
    { id: "empty", label: "Empty", fields: [], hint: "Does nothing. Use it for upgrades that only unlock recipes." }
  ];
  var EFFECT_BY_TYPE = {};
  EFFECTS.forEach(function (t) { EFFECT_BY_TYPE[MOD + ":" + t.id] = t; });

  // ---------------------------------------------------------------------
  // Helpers (same as the Starcatcher generator)
  // ---------------------------------------------------------------------

  var ID_RE = /^[a-z0-9_.\-]+:[a-z0-9_.\-\/]+$/;
  var TAG_OR_ID_RE = /^#?[a-z0-9_.\-]+:[a-z0-9_.\-\/]+$/;
  var NAMESPACE_RE = /^[a-z0-9_.\-]+$/;
  var PATH_RE = /^[a-z0-9_.\-]+(\/[a-z0-9_.\-]+)*$/;

  function slugify(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9_.\-]+/g, "_").replace(/^_+|_+$/g, "") || "my_artisan_pack";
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
      pack: { name: "My Artisan Pack", namespace: "my_artisan_pack", description: "Custom Artisan Machines data", version: DEFAULT_VERSION,
        nsAuto: true, removeRecipes: false, replaceMaps: false },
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
      if (!s || !s.pack || !Array.isArray(s.entries)) return null;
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

  function entryNs(e) { return e.ns || state.pack.namespace; }

  // A recipe file name no other recipe in the same namespace uses (`except` = the recipe being renamed).
  function uniquePath(base, except) {
    var ns = except ? entryNs(except) : state.pack.namespace;
    var used = {};
    state.entries.forEach(function (e) { if (e.kind === "recipe" && e !== except && entryNs(e) === ns) used[e.path] = true; });
    var p = base, i = 2;
    while (used[p]) { p = base + "_" + i; i++; }
    return p;
  }

  // Recipe file names follow the mod's own naming ("<result>_from_<machine>") until
  // the player types their own.
  function autoRecipePath(d) {
    var first = (d.chanced_results || [])[0];
    var stack = first && chancedEntry(first).stacks[0];
    var item = stack && stack.identifier;
    var result = String(item || "").split(":").pop().replace(/[^a-z0-9_.\-]+/g, "_");
    var machine = String(d.type || "").split(":").pop();
    var p = (result || "new") + "_from_" + (machine || "machine");
    return PATH_RE.test(p) ? p : "new_recipe";
  }

  function newEntry(kind) {
    switch (kind) {
      case "recipe": {
        var d = { type: RECIPE_MACHINES[0][0], ingredients: [], chanced_results: [], processing_hours: 24, required_upgrades: [], rank: 0, upgrades: [] };
        return { kind: kind, path: uniquePath(autoRecipePath(d)), pathAuto: true, data: d };
      }
      case "upgrade": return { kind: kind, key: "", data: { machines: [], upgrades: [] } };
      case "settings": {
        var used = state.entries.filter(function (e) { return e.kind === "settings"; }).map(function (e) { return e.key; });
        var free = MACHINES.map(function (m) { return m[0]; }).filter(function (m) { return used.indexOf(m) === -1; })[0];
        return { kind: kind, key: free || MACHINES[0][0], data: { upgrade_slots: 1, can_use_repeated_upgrades: false, base_upgrades: [] } };
      }
      case "tapper": return { kind: kind, key: "", data: { processing_hours: 24, result: [] } };
      case "mushroom": return { kind: kind, key: "", data: { result: newChanced(0.1), priority: 1 } };
      case "fuel": return { kind: kind, key: "", data: { charges: 8 } };
    }
  }

  // ---------------------------------------------------------------------
  // Generic field editors (same as the Starcatcher generator). Each edits obj[key]
  // in place and calls changed(). `changed` updates the preview and saves;
  // `rerender` rebuilds the form (only needed when the shape changes).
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
    var r = text.getBoundingClientRect();
    var right = window.innerWidth - 12;
    var side = tip.closest(".sidebar");
    if (side && getComputedStyle(side).overflowY !== "visible") right = Math.min(right, side.getBoundingClientRect().right - 8);
    var over = r.right - right;
    if (over > 0) text.style.left = (parseFloat(getComputedStyle(text).left) - over) + "px";
  }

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
    if (control && !control.hasAttribute("aria-label")) control.setAttribute("aria-label", f.label);
    if (control && f.k) control.setAttribute("data-key", f.k);
    // Number boxes get their own red "!" next to the label while empty or invalid.
    var numAlert = null;
    if (control && control.type === "number") {
      numAlert = el("span", { class: "alert-slot" });
      var msg = control.step === "1" ? "Enter a whole number." : "Enter a number.";
      var refresh = function () {
        numAlert.textContent = "";
        if (control.classList.contains("invalid")) numAlert.appendChild(alertBubble(msg, true));
      };
      control.addEventListener("input", refresh);
      refresh();
    }
    return el("div", { class: "field" + (extraClass ? " " + extraClass : "") }, [
      el("span", null, [f.label, tip].concat([].concat(f.alert || []).map(alertSlot), [numAlert])),
      control,
      f.hint && !f.tip ? el("span", { class: "hint", text: f.hint }) : null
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
    if (current === undefined) obj[key] = opts[0][0];
    sel.value = obj[key];
    sel.addEventListener("change", function () {
      obj[key] = sel.value;
      if (f && f.onChange) f.onChange(sel.value);
      changed();
    });
    return sel;
  }

  // A dropdown of known ids plus "Custom…", which shows a box to type any id.
  // A value that isn't in the list (e.g. imported from another mod) opens in custom mode.
  function selectOrCustom(obj, key, options, f) {
    var ids = options.map(function (o) { return o[0]; });
    if (obj[key] === undefined || obj[key] === "") obj[key] = ids[0];
    var isCustom = ids.indexOf(obj[key]) === -1;
    var sel = el("select", { "aria-label": f.label });
    options.forEach(function (o) { sel.appendChild(el("option", { value: o[0], text: o[1] })); });
    sel.appendChild(el("option", { value: "__custom", text: "Custom…" }));
    sel.value = isCustom ? "__custom" : obj[key];
    var holder = { v: isCustom ? obj[key] : "" };
    var input = textInput(holder, "v", { type: "id", placeholder: f.customPlaceholder || "mymod:my_machine",
      onSet: function (v) { obj[key] = v; if (f.onChange) f.onChange(v); } });
    input.setAttribute("aria-label", "Custom " + f.label.toLowerCase() + " id");
    input.hidden = !isCustom;
    sel.addEventListener("change", function () {
      var custom = sel.value === "__custom";
      input.hidden = !custom;
      obj[key] = custom ? holder.v : sel.value;
      if (f.onChange) f.onChange(obj[key]);
      if (custom) input.focus();
      changed();
    });
    return el("div", { class: "row" }, [sel, input]);
  }

  function boolInput(obj, key, f) {
    var box = el("input", { type: "checkbox" });
    box.checked = !!obj[key];
    box.addEventListener("change", function () { obj[key] = box.checked; changed(); });
    return el("label", { class: "check" }, [box, el("span", { text: f.label }), f.tip && f.hint ? makeTip(f.hint) : null]);
  }

  // A list that starts empty and has an "add" control. `renderItem(item, index, removeFn)` returns the row node.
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
    }, addButton(f.addLabel || "Add", function () { arr.push(""); rerender(); }));
  }

  // Custom effects whose raw JSON box currently holds invalid JSON (blocks generating).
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

  // Upgrade effects: a list whose items carry a "type". "Custom" makes unknown types editable as raw JSON.
  function effectListEditor(obj, f) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    var arr = obj[f.k];
    var picker = el("select", { "aria-label": "Type of effect to add" });
    picker.appendChild(el("option", { value: "", text: "Choose an effect…" }));
    EFFECTS.forEach(function (t) { picker.appendChild(el("option", { value: MOD + ":" + t.id, text: t.label })); });
    picker.appendChild(el("option", { value: "custom", text: "Custom (raw JSON)" }));
    var addBtn = el("button", { type: "button", class: "ghost small", text: "+ Add", onclick: function () {
      if (!picker.value) { picker.focus(); return; }
      if (picker.value === "custom") { arr.push({ type: "" }); rerender(); return; }
      var item = { type: picker.value };
      Object.assign(item, defaults(EFFECT_BY_TYPE[picker.value].fields));
      arr.push(item);
      rerender();
    } });

    return listEditor(f, arr, function (item, i, remove) {
      var schema = EFFECT_BY_TYPE[item.type];
      var known = !!schema || item.type === "";
      var title = el("span", { class: "title" }, schema
        ? [schema.label, " ", el("small", { class: "type-id", text: item.type }), schema.hint ? makeTip(schema.hint) : null]
        : ["Custom"]);
      var card = el("div", { class: "card" }, [el("div", { class: "card-head divided" }, [title, removeButton(remove, "effect")])]);
      if (schema) {
        if (schema.fields.length) card.appendChild(fieldsGrid(item, schema.fields));
        else card.appendChild(el("p", { class: "hint", text: "This effect has no settings." }));
      } else card.appendChild(customEditor(item, "upgrade"));
      return card;
    }, el("div", { class: "add-row" }, [picker, addBtn]));
  }

  // One ingredient: {"item": "..."} or {"tag": "..."}, typed as an id or a #tag.
  function ingredientInput(ing, onSet) {
    var holder = { v: ing.tag ? "#" + ing.tag : (ing.item || "") };
    return textInput(holder, "v", { type: "id", tags: true, placeholder: "minecraft:string or #minecraft:wool", onSet: function (v) {
      delete ing.item; delete ing.tag;
      if (v.charAt(0) === "#") ing.tag = v.slice(1); else ing.item = v;
      if (onSet) onSet();
    } });
  }

  // Recipe ingredients. The mod wants one entry per item (4 string = 4 entries), so identical
  // entries next to each other are shown as one row with a count, and written back out in full.
  function ingredientsEditor(d, f) {
    if (!Array.isArray(d.ingredients)) d.ingredients = [];
    var rows = [];
    d.ingredients.forEach(function (ing) {
      var last = rows[rows.length - 1];
      if (last && JSON.stringify(last.ing) === JSON.stringify(ing)) last.count++;
      else rows.push({ ing: clone(ing), count: 1 });
    });
    function sync() {
      var out = [];
      rows.forEach(function (r) { for (var n = 0; n < (r.count > 0 ? r.count : 1); n++) out.push(clone(r.ing)); });
      d.ingredients = out;
    }
    return listEditor(f, rows, function (row, i) {
      var count = numberInput(row, "count", false, sync);
      count.min = "1";
      count.setAttribute("aria-label", "How many");
      count.style.flex = "0 0 84px";
      return el("div", { class: "row" }, [ingredientInput(row.ing, sync), count,
        removeButton(function () { rows.splice(i, 1); sync(); rerender(); }, "ingredient")]);
    }, addButton("Add ingredient", function () { rows.push({ ing: { item: "" }, count: 1 }); sync(); rerender(); }));
  }

  // A list of ingredients without counts (required upgrades).
  function ingredientListEditor(obj, f) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    var arr = obj[f.k];
    return listEditor(f, arr, function (ing, i, remove) {
      return el("div", { class: "row" }, [ingredientInput(ing), removeButton(remove, "entry")]);
    }, addButton(f.addLabel || "Add", function () { arr.push({ item: "" }); rerender(); }));
  }

  // Optional data components for a MaybeStack ({identifier, count, data_components_patch}),
  // typed as JSON. Empty leaves the field out. Invalid JSON is flagged (badRaw) and blocks the download.
  // 1.20.1 has no data components, so the same field holds the item's NBT there.
  var PATCH_HINT = "Optional. Data components to put on the item, as a JSON object, e.g. a custom name or food.\n\n" +
    "Example `{\"minecraft:custom_name\": \"\\\"Battery\\\"\"}`\n\nLeave empty for a plain item.";
  var NBT_HINT = "Optional. NBT to put on the item, written as a JSON object, e.g. a custom name.\n\n" +
    "Example `{\"display\": {\"Name\": \"{\\\"text\\\":\\\"Battery\\\"}\"}}`\n\nLeave empty for a plain item.";
  function componentsField(stack) {
    var nbt = !!currentVersion().nbt;
    var box = el("textarea", { class: "raw-json", spellcheck: "false", rows: "2",
      placeholder: nbt ? '{"display": {"Name": "{\\"text\\":\\"Battery\\"}"}}' : '{"minecraft:custom_name": "\\"Battery\\""}' });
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
    return labelled({ label: nbt ? "NBT (JSON)" : "Components (JSON)", tip: true, hint: nbt ? NBT_HINT : PATCH_HINT }, box);
  }

  // The mod's ChancedStack: {chance, stacks, stop_on_success}. In the editor `stacks` is always a list.
  // The mod also reads a single stack for `stacks`, and leaves out chance (1) and stop_on_success (false).
  // Before 0.8 it was {chance, stack}; those (from saved state or imported packs) are turned into the new form.
  function chancedEntry(c) {
    if (c.stack !== undefined && c.stacks === undefined) { c.stacks = c.stack; delete c.stack; }
    if (!c.stacks || typeof c.stacks !== "object") c.stacks = [];
    if (!Array.isArray(c.stacks)) c.stacks = [c.stacks];
    if (c.chance === undefined) c.chance = 1;
    return c;
  }
  // Mushroom Log data: {result: ChancedStack, priority}. Before 0.8 it was {result: stack, chance, priority},
  // and only the first harvest that grew counted, the same as stop on success.
  function mushroomData(d) {
    if (!d.result || typeof d.result !== "object") d.result = newChanced(0.1);
    if (d.result.stacks === undefined && d.result.stack === undefined) {
      d.result = { chance: d.chance === undefined ? 0.1 : d.chance, stacks: [d.result], stop_on_success: true };
      delete d.chance;
    }
    chancedEntry(d.result);
    return d;
  }
  function newChanced(chance) { return { chance: chance, stacks: [{ identifier: "", count: 1 }], stop_on_success: false }; }

  // One chanced result: its chance, stop on success, and the items it gives.
  // f.chanceLabel / f.chanceHint replace the chance field's label and tip (the Mushroom Log's chance is per block).
  function chancedFields(item, f, head) {
    chancedEntry(item);
    var card = el("div", { class: "card" }, head ? [head] : []);
    card.appendChild(el("div", { class: "grid" }, [
      labelled({ label: f.chanceLabel || "Chance", tip: true, hint: f.chanceHint || CHANCE_HINT + "\n\nEvery result is rolled on its own, in order." },
        numberInput(item, "chance", true)),
      boolInput(item, "stop_on_success", { label: "Stop on success", tip: true, hint: f.stopHint ||
        "When this result rolls, the results after it aren't rolled.\n\nPut the rarest result first to give only one of them." })
    ]));
    var items = item.stacks;
    card.appendChild(listEditor({ label: "Items", tip: true, hint: "Everything here is given together when the result rolls." }, items, function (stack, j, remove) {
      if (stack.count === undefined) stack.count = 1;
      var count = numberInput(stack, "count", false);
      count.setAttribute("aria-label", "Count");
      count.style.flex = "0 0 84px";
      return el("div", null, [
        el("div", { class: "row" }, [textInput(stack, "identifier", { type: "id", placeholder: "minecraft:white_wool", onSet: j === 0 ? f.onItem : null }),
          count, removeButton(remove, "item")]),
        componentsField(stack)
      ]);
    }, addButton("Add item", function () { items.push({ identifier: "", count: 1 }); rerender(); })));
    return card;
  }

  // Results with a chance each: [ChancedStack]. Cards are dragged by their head to change the order
  // (the order matters for stop on success).
  function chancedListEditor(obj, f) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    var arr = obj[f.k];
    var wrap = listEditor(f, arr, function (item, i, remove) {
      var grip = null;
      if (arr.length > 1) {
        grip = el("span", { class: "drag-grip" });
        grip.innerHTML = ICONS.grip;
      }
      var head = el("div", { class: "card-head drag-head", title: arr.length > 1 ? "Drag to change the order" : null },
        [grip, el("span", { class: "title", text: "#" + (i + 1) }), removeButton(remove, "result")]);
      return chancedFields(item, f, head);
    }, addButton(f.addLabel || "Add result", function () { arr.push(newChanced(1)); rerender(); }));
    var itemsEl = wrap.querySelector(":scope > .items");
    if (itemsEl && arr.length > 1) Array.prototype.forEach.call(itemsEl.children, function (card, i) {
      makeRowDraggable(itemsEl, card, i, function (from, to) {
        arr.splice(to, 0, arr.splice(from, 1)[0]);
        rerender();
      });
      // only drag from the head, so text in the card's boxes can still be selected
      card.setAttribute("draggable", "false");
      var head = card.querySelector(".drag-head");
      head.addEventListener("mousedown", function (ev) { if (!ev.target.closest("button")) card.setAttribute("draggable", "true"); });
      card.addEventListener("mouseup", function () { card.setAttribute("draggable", "false"); });
      card.addEventListener("dragend", function () { card.setAttribute("draggable", "false"); });
    });
    return wrap;
  }

  // Item stacks: [{id, count}] (vanilla item stack format, used by the add-to-result effects)
  function stackListEditor(obj, f) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    var arr = obj[f.k];
    return listEditor(f, arr, function (item, i, remove) {
      if (item.count === undefined) item.count = 1;
      var count = numberInput(item, "count", false);
      count.setAttribute("aria-label", "Count");
      count.style.flex = "0 0 84px";
      return el("div", { class: "row" }, [textInput(item, "id", { type: "id", placeholder: "minecraft:diamond" }), count, removeButton(remove, "item")]);
    }, addButton(f.addLabel || "Add item", function () { arr.push({ id: "", count: 1 }); rerender(); }));
  }

  // Transmutations: [{chance, original: ingredient, transmuted: {id, count}}]
  function transmutationListEditor(obj, f) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    var arr = obj[f.k];
    return listEditor(f, arr, function (t, i, remove) {
      if (!t.original || typeof t.original !== "object") t.original = { item: "" };
      if (!t.transmuted || typeof t.transmuted !== "object") t.transmuted = { id: "", count: 1 };
      var card = el("div", { class: "card" }, [
        el("div", { class: "card-head" }, [el("span", { class: "title", text: "#" + (i + 1) }), removeButton(remove, "transmutation")])
      ]);
      card.appendChild(el("div", { class: "grid" }, [
        labelled({ label: "Chance", tip: true, hint: CHANCE_HINT + "\n\nRolled once per harvest." }, numberInput(t, "chance", true)),
        labelled({ label: "Turns", tip: true, hint: "Which results get replaced. An item id or a #tag." }, ingredientInput(t.original)),
        labelled({ label: "Into" }, textInput(t.transmuted, "id", { type: "id", placeholder: "minecraft:diamond_block" })),
        labelled({ label: "Count" }, numberInput(t.transmuted, "count", false))
      ]));
      return card;
    }, addButton("Add transmutation", function () { arr.push({ chance: 1, original: { item: "" }, transmuted: { id: "", count: 1 } }); rerender(); }));
  }

  // Which machines an upgrade fits: one checkbox per machine. Ids that aren't Artisan
  // machines (e.g. from an imported pack) are kept as they are.
  function machineChecks(obj, f) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    var arr = obj[f.k];
    var wrap = el("div", { class: "list-editor" }, [el("span", { class: "field-label" }, [f.label, f.hint ? makeTip(f.hint) : null, alertSlot("machines")])]);
    var grid = el("div", { class: "checks" });
    MACHINES.forEach(function (m) {
      var box = el("input", { type: "checkbox" });
      box.checked = arr.indexOf(m[0]) !== -1;
      box.addEventListener("change", function () {
        var at = arr.indexOf(m[0]);
        if (box.checked && at === -1) arr.push(m[0]);
        if (!box.checked && at !== -1) arr.splice(at, 1);
        changed();
      });
      grid.appendChild(el("label", { class: "check" }, [box, el("span", { text: m[1] })]));
    });
    wrap.appendChild(grid);
    var others = arr.filter(function (id) { return !MACHINES.some(function (m) { return m[0] === id; }); });
    if (others.length) wrap.appendChild(el("p", { class: "hint", text: "The imported file also lists " + others.join(", ") + ", which are kept as they are." }));
    return wrap;
  }

  function defaults(fields) {
    var o = {};
    fields.forEach(function (f) {
      switch (f.type) {
        case "idlist": case "stacks": case "chanced": case "transmutations": case "effects": case "ingredients": o[f.k] = []; break;
        case "bool": o[f.k] = f.def === undefined ? false : f.def; break;
        default: o[f.k] = f.def !== undefined ? f.def : (f.type === "int" || f.type === "float" ? 0 : "");
      }
    });
    return o;
  }

  function fieldControl(obj, f) {
    switch (f.type) {
      case "int": return labelled(f, numberInput(obj, f.k, false));
      case "float": return labelled(f, numberInput(obj, f.k, true));
      case "text": case "id": return labelled(f, textInput(obj, f.k, f));
      case "select": return labelled(f, selectInput(obj, f.k, f.options, f));
      case "bool": return boolInput(obj, f.k, f);
      default: return null;
    }
  }

  // Simple fields go in a responsive grid; list editors take the full width.
  function fieldsGrid(obj, fields) {
    var frag = el("div");
    var grid = null;
    fields.forEach(function (f) {
      var simple = ["int", "float", "text", "id", "select", "bool"].indexOf(f.type) !== -1;
      if (simple) {
        if (!grid) { grid = el("div", { class: "grid" }); frag.appendChild(grid); }
        grid.appendChild(fieldControl(obj, f));
        return;
      }
      grid = null;
      if (f.type === "idlist") frag.appendChild(idListEditor(obj, f));
      else if (f.type === "stacks") frag.appendChild(stackListEditor(obj, f));
      else if (f.type === "chanced") frag.appendChild(chancedListEditor(obj, f));
      else if (f.type === "transmutations") frag.appendChild(transmutationListEditor(obj, f));
      else if (f.type === "effects") frag.appendChild(effectListEditor(obj, f));
      else if (f.type === "ingredients") frag.appendChild(ingredientListEditor(obj, f));
    });
    return frag;
  }

  // ---------------------------------------------------------------------
  // Exporting
  // ---------------------------------------------------------------------

  // Entries are always edited in the 1.21.1 format; these turn them into the selected version's.
  // An ingredient: {"item"} / {"tag"} up to 1.21.1, a plain "id" / "#tag" string after.
  function exportIngredient(ing) {
    if (currentVersion().ingredients !== "string" || !ing || typeof ing !== "object" || Array.isArray(ing)) return clone(ing);
    return ing.tag !== undefined ? "#" + ing.tag : ing.item;
  }
  // A vanilla item stack {id, count}: 1.20.1 spells the count "Count".
  function exportStack(s) {
    var out = clone(s);
    if (currentVersion().nbt && out && out.count !== undefined) { out.Count = out.count; delete out.count; }
    return out;
  }
  // A ChancedStack the way the mod writes it: a single stack on its own, stop_on_success only when on.
  function exportChanced(c) {
    chancedEntry(c);
    var out = { chance: c.chance, stacks: c.stacks.length === 1 ? clone(c.stacks[0]) : clone(c.stacks) };
    if (c.stop_on_success) out.stop_on_success = true;
    return out;
  }
  function exportChancedList(list) { return (list || []).map(exportChanced); }
  function exportEffects(list) {
    return (list || []).map(function (fx) {
      var out = clone(fx);
      if (Array.isArray(out.stacks)) out.stacks = fx.stacks.map(exportStack);
      if (Array.isArray(out.result)) out.result = exportChancedList(fx.result);
      if (Array.isArray(out.transmutations)) out.transmutations = fx.transmutations.map(function (t) {
        return { chance: t.chance, original: exportIngredient(t.original), transmuted: exportStack(t.transmuted) };
      });
      return out;
    });
  }

  // The value an entry adds to its data map (hopper fuel is just a number).
  function mapValue(e) {
    if (e.kind === "fuel") return e.data.charges;
    var out = clone(e.data);
    if (e.kind === "upgrade") out.upgrades = exportEffects(e.data.upgrades);
    if (e.kind === "settings") out.base_upgrades = exportEffects(e.data.base_upgrades);
    if (e.kind === "tapper") out.result = exportChancedList(e.data.result);
    if (e.kind === "mushroom") out = { result: exportChanced(mushroomData(e.data).result), priority: e.data.priority };
    return out;
  }

  // The recipe file, in the field order the mod's own recipes use. `upgrades` is optional, so it's left out when empty.
  function recipeJson(d) {
    var out = { type: d.type, chanced_results: exportChancedList(d.chanced_results), ingredients: (d.ingredients || []).map(exportIngredient),
      processing_hours: d.processing_hours, rank: d.rank, required_upgrades: (d.required_upgrades || []).map(exportIngredient) };
    if ((d.upgrades || []).length) out.upgrades = exportEffects(d.upgrades);
    return out;
  }
  function recipeFile(ns, name) { return "data/" + ns + "/" + currentVersion().recipeDir + "/" + name + ".json"; }
  // A recipe file that turns a recipe off: Forge and NeoForge skip a recipe whose condition never passes.
  function disabledRecipe() {
    var type = currentVersion().disable;
    return type.indexOf("forge:") === 0 ? { conditions: [{ type: type }] } : { "neoforge:conditions": [{ type: type }] };
  }

  // Every file that goes in the zip: { path, json }
  function packFiles() {
    var files = [];
    state.entries.filter(function (e) { return e.kind === "recipe"; }).forEach(function (e) {
      files.push({ path: recipeFile(entryNs(e), e.path), json: recipeJson(e.data) });
    });
    if (state.pack.removeRecipes) {
      EXAMPLE_RECIPES.forEach(function (name) {
        var path = recipeFile(MOD, name);
        if (files.some(function (f) { return f.path === path; })) return; // the player overrides it with their own
        files.push({ path: path, json: disabledRecipe() });
      });
    }
    KIND_ORDER.slice(1).forEach(function (kind) {
      var list = state.entries.filter(function (e) { return e.kind === kind; });
      if (!list.length) return;
      var values = {};
      list.forEach(function (e) { values[e.key] = mapValue(e); });
      var json = state.pack.replaceMaps ? { replace: true, values: values } : { values: values };
      files.push({ path: mapPath(kind), json: json });
    });
    return files;
  }

  // ---------------------------------------------------------------------
  // Entry editor
  // ---------------------------------------------------------------------

  var editorEl = document.getElementById("editor");
  var previewEl = null;
  // Which editor sections are open; remembered across reloads in this browser.
  var SECTIONS_KEY = "artisan-datapack-generator-sections";
  var openSections = { main: true, ingredients: true, results: true, upgrades: true, effects: true, json: true };
  try { Object.assign(openSections, JSON.parse(localStorage.getItem(SECTIONS_KEY)) || {}); } catch (e) { /* storage unavailable */ }

  function section(id, title, children, tip) {
    var d = el("details", { class: "section" }, [el("summary", null, [title, tip ? makeTip(tip) : null]), el("div", { class: "body" }, children)]);
    d.open = openSections[id] !== false;
    d.addEventListener("toggle", function () {
      openSections[id] = d.open;
      try { localStorage.setItem(SECTIONS_KEY, JSON.stringify(openSections)); } catch (e) { /* storage unavailable */ }
    });
    return d;
  }

  // Shows where the entry will go, e.g. data/my_pack/recipe/white_wool_from_loom.json
  function updateFullPath() {
    var out = document.getElementById("full-path");
    var e = state.entries[state.selected];
    if (!out || !e) return;
    out.textContent = e.kind === "recipe" ? recipeFile(entryNs(e), e.path) : mapPath(e.kind);
  }

  function renderEditor() {
    editorEl.textContent = "";
    previewEl = null;
    var e = state.entries[state.selected];
    if (!e) {
      editorEl.appendChild(el("div", { class: "editor-empty" }, [
        el("p", { text: state.entries.length ? "Pick an entry on the left to edit it." : "Your pack has no entries yet." }),
        el("button", { type: "button", text: "+ Add a machine recipe", onclick: function () { addEntry("recipe"); } })
      ]));
      return;
    }
    var d = e.data;
    var parts = e.kind === "recipe" ? recipeEditor(e) : mapEntryEditor(e);
    parts.forEach(function (p) { editorEl.appendChild(p); });

    previewEl = el("pre", { class: "json" });
    var copyBtn = el("button", { type: "button", class: "ghost small", text: "Copy JSON", onclick: function () {
      var text = previewEl.textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { flash(copyBtn, "Copied"); });
    } });
    var note = e.kind === "recipe" ? null : el("p", { class: "section-note",
      text: "Shown on its own. Every " + KINDS[e.kind].label.toLowerCase() + " entry in the pack goes into this one file." });
    editorEl.appendChild(section("json", "JSON preview", [note, el("div", { class: "row", style: "margin-bottom:8px" }, [copyBtn]), previewEl]));
    updateFullPath();
    renderPreview();
  }

  function recipeEditor(e) {
    var d = e.data;
    var pathInput = el("input", { type: "text", spellcheck: "false", autocomplete: "off", value: e.path, "aria-label": "File name" });
    pathInput.addEventListener("input", function () {
      var v = pathInput.value.trim();
      pathInput.classList.toggle("invalid", !PATH_RE.test(v));
      e.path = v;
      e.pathAuto = v === ""; // typing a name stops it following the recipe; clearing it resumes
      changed();
    });
    // While the name is automatic, it follows the first result and the machine.
    function syncPath() {
      if (!e.pathAuto) return;
      e.path = uniquePath(autoRecipePath(d), e);
      pathInput.value = e.path;
      pathInput.classList.remove("invalid");
    }

    var fileRow = el("div", { class: "file-row" }, [
      labelled({ label: "File name", tip: true, alert: ["path", "general"], hint: "The file name the recipe is saved to.\n\n" +
        "A recipe with the same file name and namespace in another datapack gets replaced.\n\n" +
        "Using the namespace `artisan_machines` and a name like `white_wool_from_loom` replaces that example recipe." }, pathInput),
      el("code", { class: "full-path", id: "full-path" })
    ]);

    var main = [el("div", { class: "grid" }, [
      labelled({ label: "Machine", tip: true, hint: "Which machine makes this recipe." },
        selectOrCustom(d, "type", RECIPE_MACHINES, { label: "Machine", onChange: syncPath })),
      labelled({ label: "Processing hours", tip: true, hint: HOURS_HINT }, numberInput(d, "processing_hours", false)),
      labelled({ label: "Rank", tip: true, hint: "When several recipes could start, the highest rank goes first.\n\n" +
        "Give a recipe that needs an upgrade a higher rank than one with the same ingredients and no upgrade, or it never starts." },
        numberInput(d, "rank", false))
    ])];

    var ingredients = [ingredientsEditor(d, { label: "Ingredients", alert: "ingredients", tip: true,
      hint: "Everything the recipe uses. The machine takes all of it from the player's inventory at once.\n\nType an item id, or a #tag for any item in that tag." })];
    var results = [chancedListEditor(d, { k: "chanced_results", label: "Results", alert: "results", addLabel: "Add result", onItem: syncPath, tip: true,
      hint: "What the machine gives when harvested. Every result is rolled on its own, in order, until one with stop on success rolls." })];
    var upgrades = [ingredientListEditor(d, { k: "required_upgrades", label: "Upgrades needed", addLabel: "Add upgrade", tip: true,
      hint: "The machine must have an upgrade matching each of these inside, or the recipe won't start.\n\nLeave empty for none." })];
    var effects = [effectListEditor(d, { k: "upgrades", label: "Effects", tip: true,
      hint: "Upgrade effects the machine has while this recipe runs, on top of its own upgrades. They go away when the recipe is harvested.\n\n" +
        "Effects that only work on an idle machine, like Start recipe, do nothing here.\n\nLeave empty for none." })];

    return [fileRow,
      section("main", "Recipe", main),
      section("ingredients", "Ingredients", ingredients),
      section("results", "Results", results),
      section("upgrades", "Upgrade Items Needed", upgrades),
      section("recipe_effects", "Recipe upgrades", effects)];
  }

  function mapEntryEditor(e) {
    var k = KINDS[e.kind], d = e.data;
    var keyCtl;
    if (e.kind === "settings") keyCtl = selectOrCustom(e, "key", MACHINES, { label: "Machine" });
    else keyCtl = textInput(e, "key", { type: "id", suggest: k.suggest });
    var fileRow = el("div", { class: "file-row" }, [
      labelled({ label: k.keyLabel, tip: true, alert: ["key", "general"], hint: k.keyHint }, keyCtl),
      el("code", { class: "full-path", id: "full-path" })
    ]);
    var out = [fileRow];

    if (e.kind === "upgrade") {
      out.push(section("main", "Upgrade", [machineChecks(d, { k: "machines", label: "Fits in", hint: "The machines this upgrade can go in." })]));
      out.push(section("effects", "Effects", [effectListEditor(d, { k: "upgrades", label: "Effects", tip: true,
        hint: "What the upgrade does. All of them apply together.\n\nLeave empty for an upgrade that only unlocks recipes." })]));
    } else if (e.kind === "settings") {
      out.push(section("main", "Machine settings", [
        el("p", { class: "section-note", text: "A machine that isn't listed has 1 upgrade slot, no repeated upgrades and no built-in upgrades." }),
        fieldsGrid(d, [
          { k: "upgrade_slots", label: "Upgrade slots", type: "int", tip: true, hint: "How many upgrades fit in the machine." },
          { k: "can_use_repeated_upgrades", label: "Allow repeated upgrades", type: "bool", tip: true, hint: "Whether the same upgrade item can go in more than once." }
        ])
      ]));
      out.push(section("effects", "Built-in upgrades", [effectListEditor(d, { k: "base_upgrades", label: "Effects", tip: true,
        hint: "Upgrade effects the machine always has, with no upgrade item. The Charging Rod uses Start recipe to work during storms." })]));
    } else if (e.kind === "tapper") {
      out.push(section("main", "Tapper", [fieldsGrid(d, [
        { k: "processing_hours", label: "Processing hours", type: "int", tip: true, hint: HOURS_HINT + "\n\nHow long each harvest takes." }
      ]), chancedListEditor(d, { k: "result", label: "Results", alert: "results", addLabel: "Add result", tip: true,
        hint: "What the Tapper gives each harvest. Every result is rolled on its own, in order, until one with stop on success rolls." })]));
    } else if (e.kind === "mushroom") {
      mushroomData(d);
      out.push(section("main", "Mushroom Log", [el("div", { class: "grid" }, [
        labelled({ label: "Priority", tip: true, hint: "Harvests are rolled from the highest priority to the lowest. Every one that succeeds grows." },
          numberInput(d, "priority", false))
      ]), el("span", { class: "field-label" }, ["Grows", alertSlot("result")]), chancedFields(d.result, {
        chanceLabel: "Chance per block",
        chanceHint: "How much each of these blocks near the log adds to the chance of this harvest.\n\n0.1 with 5 blocks nearby is a 50% chance.",
        stopHint: "When this harvest grows, harvests with a lower priority aren't rolled.\n\nTurn it on for every block to grow only one harvest at a time."
      })]));
    } else if (e.kind === "fuel") {
      out.push(section("main", "Hopper fuel", [fieldsGrid(d, [
        { k: "charges", label: "Charges", type: "int", tip: true, hint: "How many times a hopper can fill or empty a machine with one of this item." }
      ])]));
    }
    return out;
  }

  function renderPreview() {
    var e = state.entries[state.selected];
    if (!e || !previewEl) return;
    var json;
    if (e.kind === "recipe") json = recipeJson(e.data);
    else { var values = {}; values[e.key || ""] = mapValue(e); json = state.pack.replaceMaps ? { replace: true, values: values } : { values: values }; }
    previewEl.textContent = JSON.stringify(json, null, 2);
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

  function entryName(e) {
    if (e.kind === "recipe") return e.path || "(no file name)";
    return e.key || "(no id yet)";
  }
  function entrySub(e) {
    if (e.kind === "recipe") return machineName(e.data.type) + " recipe";
    if (e.kind === "settings") return "Machine settings";
    if (e.kind === "tapper") return "Tapper Entry";
    if (e.kind === "mushroom") return "Mushroom Log Entry";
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
      var row = el("li", { class: "fish-row" + (i === state.selected ? " current" : "") }, [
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
    if (copy.kind === "recipe") { copy.path = uniquePath((src.path || "recipe") + "_copy"); copy.pathAuto = false; }
    else copy.key = ""; // the same id twice in one data map doesn't work, so the copy starts without one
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
    addMenu.appendChild(el("button", { type: "button", onclick: function () { closeMenu(); addEntry(kind); } }, [KINDS[kind].label]));
  });
  // The menu lives at the end of the page (not inside the sidebar), so the panels below the
  // entry list can't paint over it and the sidebar's scrolling can't cut it off.
  document.body.appendChild(addMenu);
  function placeMenu() {
    var r = addBtn.getBoundingClientRect();
    addMenu.style.top = (r.bottom + 6) + "px";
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
  document.addEventListener("scroll", function () { if (!addMenu.hidden) closeMenu(); }, true);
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
  function badIngredient(ing) {
    if (!ing || typeof ing !== "object") return true;
    return ing.tag !== undefined ? !ID_RE.test(ing.tag) : !ID_RE.test(ing.item || "");
  }
  // A result with no items, or an item id that isn't valid
  function badChanced(list) {
    return (list || []).some(function (c) {
      var stacks = chancedEntry(c).stacks;
      return !stacks.length || stacks.some(function (s) { return !s || !ID_RE.test(s.identifier || ""); });
    });
  }
  // A result whose Components box holds invalid JSON
  function badPatches(list) {
    return (list || []).some(function (c) { return chancedEntry(c).stacks.some(function (s) { return badRaw.has(s); }); });
  }
  var PATCH_ERROR = "A result's components are not valid JSON.";
  function chanceOutOfRange(list) {
    return (list || []).some(function (c) { return typeof c.chance === "number" && (c.chance < 0 || c.chance > 1); });
  }

  // Problems with one effect, for the "general" alert.
  function effectIssues(fx, add) {
    var schema = EFFECT_BY_TYPE[fx.type];
    if (!schema) {
      if (!ID_RE.test(fx.type || "")) add("general", "A custom effect needs a type id like mymod:my_upgrade.");
      if (badRaw.has(fx)) add("general", "A custom effect's fields are not valid JSON.");
      return;
    }
    if ((fx.stacks || []).some(function (s) { return !ID_RE.test(s.id || ""); })) add("general", "An item id in " + schema.label + " is empty or not valid.");
    if ((fx.tags || []).some(function (t) { return !(schema.id === "add_all_to_result" ? TAG_OR_ID_RE : ID_RE).test(t); }))
      add("general", "A tag in " + schema.label + " is empty or not valid.");
    ["excluded_inputs", "excluded_outputs"].forEach(function (k) {
      if ((fx[k] || []).some(function (t) { return !TAG_OR_ID_RE.test(t); })) add("general", "An excluded item in " + schema.label + " is empty or not valid.");
    });
    (fx.transmutations || []).forEach(function (t) {
      if (badIngredient(t.original) || !t.transmuted || !ID_RE.test(t.transmuted.id || "")) add("general", "An item id in Transmute result is empty or not valid.");
    });
    if (fx.result !== undefined) {
      if (!fx.result.length) add("general", schema.label + " needs at least one result.");
      if (badChanced(fx.result)) add("general", "A result's item id in " + schema.label + " is empty or not valid.");
      if (badPatches(fx.result)) add("general", PATCH_ERROR);
    }
    if (typeof fx.chance === "number" && (fx.chance < 0 || fx.chance > 1)) add("general", "The chance in " + schema.label + " should be between 0 and 1.", true);
  }

  // Every problem with an entry: { field, msg, warn }. `field` names the alert slot
  // (the "!" next to a field's label) the message shows in; "general" sits by the title.
  // warn = true means it does not block generating the pack.
  function entryIssues(e, index) {
    var out = [];
    function add(field, msg, warn) { out.push({ field: field, msg: msg, warn: !!warn }); }
    var d = e.data;
    if (hasNull(d)) add("general", "Some number fields are empty or not valid numbers.");

    if (e.kind === "recipe") {
      if (!PATH_RE.test(e.path || "")) add("path", "File name must be lowercase letters, numbers, _ - . or /.");
      var dup = state.entries.some(function (o, j) { return j !== index && o.kind === "recipe" && o.path === e.path && entryNs(o) === entryNs(e); });
      if (dup) add("path", "Another recipe already uses the file name “" + e.path + "”.");
      if (!ID_RE.test(d.type || "")) add("general", "The machine id is not valid.");
      if (!(d.ingredients || []).length) add("ingredients", "Add at least one ingredient.");
      else if (d.ingredients.some(badIngredient)) add("ingredients", "An ingredient is empty or not a valid id or #tag.");
      if (!(d.chanced_results || []).length) add("results", "Add at least one result.");
      else if (badChanced(d.chanced_results)) add("results", "A result's item id is empty or not valid.");
      if (badPatches(d.chanced_results)) add("results", PATCH_ERROR);
      if (chanceOutOfRange(d.chanced_results)) add("results", "Chances should be between 0 and 1.", true);
      if ((d.required_upgrades || []).some(badIngredient)) add("general", "An upgrade needed is empty or not a valid id or #tag.");
      (d.upgrades || []).forEach(function (fx) { effectIssues(fx, add); });
      if (typeof d.processing_hours === "number" && d.processing_hours < 1) add("general", "Processing hours under 1 finish straight away.", true);
      return out;
    }

    if (!ID_RE.test(e.key || "")) add("key", KINDS[e.kind].keyLabel + " is missing or not in the form namespace:id.");
    var same = state.entries.some(function (o, j) { return j !== index && o.kind === e.kind && o.key === e.key && e.key; });
    if (same) add("key", "Another " + KINDS[e.kind].label.toLowerCase() + " entry already uses “" + e.key + "”. Each id can only be in a data map once.");
    if (e.kind === "upgrade") {
      if (!(d.machines || []).length) add("machines", "Pick at least one machine, or the upgrade can't go anywhere.", true);
      (d.upgrades || []).forEach(function (fx) { effectIssues(fx, add); });
    } else if (e.kind === "settings") {
      if (typeof d.upgrade_slots === "number" && d.upgrade_slots < 0) add("general", "Upgrade slots can't be negative.");
      (d.base_upgrades || []).forEach(function (fx) { effectIssues(fx, add); });
    } else if (e.kind === "tapper") {
      if (!(d.result || []).length) add("results", "Add at least one result.");
      else if (badChanced(d.result)) add("results", "A result's item id is empty or not valid.");
      if (badPatches(d.result)) add("results", PATCH_ERROR);
      if (chanceOutOfRange(d.result)) add("results", "Chances should be between 0 and 1.", true);
    } else if (e.kind === "mushroom") {
      mushroomData(d);
      if (badChanced([d.result])) add("result", "An item that grows is missing or not valid.");
      if (badPatches([d.result])) add("result", "The components are not valid JSON.");
      if (chanceOutOfRange([d.result])) add("general", "The chance should be between 0 and 1.", true);
    } else if (e.kind === "fuel") {
      if (typeof d.charges === "number" && d.charges < 1) add("general", "Fuel needs at least 1 charge.");
    }
    return out;
  }

  function entryErrors(e, index) {
    return entryIssues(e, index).filter(function (p) { return !p.warn; }).map(function (p) { return p.msg; });
  }

  // ---------------------------------------------------------------------
  // Pack settings
  // ---------------------------------------------------------------------

  var nameInput = document.getElementById("pack-name");
  var nsInput = document.getElementById("pack-namespace");
  var descInput = document.getElementById("pack-description");
  var versionSel = document.getElementById("pack-version");
  var removeBox = document.getElementById("pack-remove-recipes");
  var replaceBox = document.getElementById("pack-replace-maps");
  VERSIONS.forEach(function (v) { versionSel.appendChild(el("option", { value: v.id, text: v.id })); });
  // Changing the version changes file paths, the JSON preview and the Components / NBT boxes.
  versionSel.addEventListener("change", function () { state.pack.version = versionSel.value; rerender(); });

  function renderPack() {
    nameInput.value = state.pack.name || "";
    nsInput.value = state.pack.namespace || "";
    descInput.value = state.pack.description || "";
    state.pack.version = versionById(state.pack.version).id;
    versionSel.value = state.pack.version;
    removeBox.checked = !!state.pack.removeRecipes;
    replaceBox.checked = !!state.pack.replaceMaps;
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
  removeBox.addEventListener("change", function () { state.pack.removeRecipes = removeBox.checked; save(); });
  replaceBox.addEventListener("change", function () { state.pack.replaceMaps = replaceBox.checked; save(); renderPreview(); });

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
    if (!NAMESPACE_RE.test(state.pack.namespace || "")) errors.push("The namespace must be lowercase letters, numbers, _ - or .");
    if (!state.entries.length && !state.pack.removeRecipes) errors.push("Add at least one entry.");
    state.entries.forEach(function (e, i) {
      entryErrors(e, i).forEach(function (msg) { errors.push(msg + " (" + entryName(e) + ")"); });
    });
    if (errors.length) {
      setStatus("Fix these first.", "error", errors);
      return;
    }

    var btn = this;
    btn.disabled = true;
    setStatus("Generating…");

    var zip = new JSZip();
    zip.file("pack.mcmeta", JSON.stringify(
      packMeta(state.pack.version, state.pack.description || state.pack.name || "Artisan Machines datapack"), null, 2));
    var files = packFiles();
    files.forEach(function (f) { zip.file(f.path, JSON.stringify(f.json, null, 2)); });

    var fileName = (state.pack.namespace || "artisan_datapack") + ".zip";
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
      .catch(function (err) { setStatus("Could not generate the datapack. " + err.message, "error"); })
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

  // Which kind a data map file is, from its file name (e.g. "tapper.json" -> "tapper").
  function kindFromMapName(name) {
    var base = name.split("/").pop().replace(/\.json$/i, "");
    return KIND_ORDER.slice(1).filter(function (k) { return KINDS[k].file.split("/").pop() === base; })[0] || null;
  }
  function isRecipe(d) { return !!d && typeof d === "object" && typeof d.type === "string" && d.type.indexOf(MOD + ":") === 0 && Array.isArray(d.chanced_results); }
  // A recipe turned off with Forge's or NeoForge's never-passing condition (any version)
  function isDisabled(d) {
    if (!d) return false;
    var list = d["neoforge:conditions"] || d.conditions;
    return Array.isArray(list) && list.some(function (c) { return c && (c.type === "neoforge:false" || c.type === "neoforge:never" || c.type === "forge:false"); });
  }

  // Imported files can be from any version; the editor works in the 1.21.1 format, so these
  // turn "id" / "#tag" ingredient strings back into objects and "Count" back into "count".
  function importIngredient(ing) {
    if (Array.isArray(ing)) ing = ing[0]; // a list of alternatives: the editor keeps the first
    if (typeof ing === "string") return ing.charAt(0) === "#" ? { tag: ing.slice(1) } : { item: ing };
    return ing && typeof ing === "object" ? ing : { item: "" };
  }
  function importStack(s) {
    if (s && s.Count !== undefined && s.count === undefined) { s.count = s.Count; delete s.Count; }
    return s;
  }
  function importEffects(list) {
    (list || []).forEach(function (fx) {
      if (Array.isArray(fx.stacks)) fx.stacks.forEach(importStack);
      (fx.transmutations || []).forEach(function (t) { t.original = importIngredient(t.original); importStack(t.transmuted); });
    });
    return list;
  }
  function importRecipe(d) {
    d.ingredients = (d.ingredients || []).map(importIngredient);
    d.required_upgrades = (d.required_upgrades || []).map(importIngredient);
    d.upgrades = importEffects(d.upgrades || []);
    return d;
  }

  // Data map values -> entries of one kind
  function entriesFromMap(kind, json) {
    var values = json && json.values && typeof json.values === "object" ? json.values : {};
    return Object.keys(values).map(function (key) {
      var v = values[key];
      if (v && typeof v === "object" && v.value !== undefined && Object.keys(v).length <= 2) v = v.value; // {"value": ..., "replace": ...} form
      var data = kind === "fuel" ? { charges: typeof v === "number" ? v : 0 } : clone(v);
      if (kind === "upgrade") importEffects(data.upgrades);
      if (kind === "settings") importEffects(data.base_upgrades);
      return { kind: kind, key: key, data: data };
    });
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
        if (r.error) { bad.push(r.name + " (" + r.error + ")"); return; }
        if (isRecipe(r.data)) {
          var base = slugify(r.name.replace(/\.json$/i, "")) || autoRecipePath(r.data);
          state.entries.push({ kind: "recipe", path: uniquePath(base), pathAuto: false, data: importRecipe(r.data) });
          added++;
          return;
        }
        var kind = kindFromMapName(r.name);
        if (kind && r.data && r.data.values) {
          entriesFromMap(kind, r.data).forEach(function (e) { state.entries.push(e); added++; });
          return;
        }
        bad.push(r.name + " (not an Artisan Machines recipe or data map)");
      });
      if (added) {
        state.selected = state.entries.length - 1;
        rerender();
      }
      var msg = added ? "Added " + added + " entr" + (added === 1 ? "y" : "ies") + "." : "Nothing added.";
      if (bad.length) setStatus(msg + " Skipped these.", "error", bad);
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

  function importZip(file) {
    if (!jszipReady()) return;
    setStatus("Reading " + file.name + "…");
    var RECIPE_RE = /^(?:.*\/)?data\/([^\/]+)\/recipes?\/(.+)\.json$/; // "recipes" on 1.20.1
    var MAP_RE = /^(?:.*\/)?data\/artisan_machines\/data_maps\/(item|block|block_entity_type)\/([^\/]+)\.json$/;

    JSZip.loadAsync(file).then(function (zip) {
      var wanted = [];
      var mcmeta = null;
      zip.forEach(function (relPath, entry) {
        if (entry.dir) return;
        var m = relPath.match(RECIPE_RE);
        if (m) { wanted.push({ type: "recipe", ns: m[1], path: m[2], entry: entry }); return; }
        m = relPath.match(MAP_RE);
        if (m && kindFromMapName(m[2])) { wanted.push({ type: "map", kind: kindFromMapName(m[2]), entry: entry }); return; }
        if (/(^|\/)pack\.mcmeta$/.test(relPath) && !mcmeta) mcmeta = entry;
      });
      if (!wanted.length) throw new Error("no Artisan Machines recipes or data maps found in this zip.");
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
      var entries = [], removed = 0, replace = false, bad = [];
      var recipes = res.loaded.filter(function (w) { return w.type === "recipe" && w.data; });
      // Pack namespace = the one most recipes use; others keep their own.
      var counts = {};
      recipes.forEach(function (w) { if (isRecipe(w.data)) counts[w.ns] = (counts[w.ns] || 0) + 1; });
      var ns = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0] || state.pack.namespace;
      res.loaded.forEach(function (w) {
        if (w.error) { bad.push(w.entry.name + " (" + w.error + ")"); return; }
        if (w.type === "map") {
          if (w.data && w.data.replace === true) replace = true;
          entriesFromMap(w.kind, w.data).forEach(function (e) { entries.push(e); });
        } else if (isRecipe(w.data)) {
          var entry = { kind: "recipe", path: w.path, pathAuto: false, data: importRecipe(w.data) };
          if (w.ns !== ns) entry.ns = w.ns;
          entries.push(entry);
        } else if (w.ns === MOD && isDisabled(w.data) && EXAMPLE_RECIPES.indexOf(w.path) !== -1) removed++;
      });
      if (!entries.length && !removed) throw new Error("none of the files could be read.");
      if (state.entries.length && !confirm("Replace the " + state.entries.length + " entries currently in the generator with the ones from this zip?")) {
        setStatus("Import cancelled.");
        return;
      }
      var description = "";
      var version = null;
      try {
        var meta = res.metaText ? JSON.parse(res.metaText) : null;
        var desc = meta && meta.pack && meta.pack.description;
        description = typeof desc === "string" ? desc : (desc ? JSON.stringify(desc) : "");
        version = versionFromMeta(meta && meta.pack);
      } catch (e) { /* ignore a broken pack.mcmeta */ }
      if (version) state.pack.version = version;
      if (description) state.pack.description = description;
      state.pack.namespace = ns;
      state.pack.nsAuto = false;
      state.pack.removeRecipes = removed > 0;
      state.pack.replaceMaps = replace;
      state.entries = entries;
      state.selected = entries.length ? 0 : -1;
      renderPack();
      rerender();
      var msg = "Imported " + entries.length + " entr" + (entries.length === 1 ? "y" : "ies") + ".";
      if (bad.length) setStatus(msg + " Skipped files that are not valid JSON.", "error", bad);
      else setStatus(msg, "ok");
    }).catch(function (err) {
      setStatus("Could not import. " + err.message.charAt(0).toUpperCase() + err.message.slice(1), "error");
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
  // (?) bubbles written straight into the HTML (Datapack Info) also need keeping on screen.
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
