/*
 * wd's Selling Bin datapack generator (Minecraft 1.20.1, 1.21.1, 26.1.2, 26.2 and 26.3; see VERSIONS).
 * Same layout and form helpers as the Artisan Machines generator (/mods/artisan-machines/datapack-generator.js).
 *
 * Everything runs in the browser. Each entry is kept as plain JS objects that are
 * (almost exactly) the JSON the mod reads, so the form edits those objects directly
 * and the download writes them out.
 *
 * Kinds of entries and where they go in the zip (one entry per item or tag):
 *   sellable  data/selling_bin/data_maps/item/selling_bin_value.json       {base_value, processors}
 *   currency  data/selling_bin/data_maps/item/selling_bin_currencies.json  a whole number
 * The formats come from the mod's codecs (SBDataMaps.ItemValue and the processors in processors/).
 */
(function () {
  "use strict";

  // Data pack format for each supported Minecraft version (minecraft.wiki "Pack format").
  // From 1.21.9 on, formats have a minor part and pack.mcmeta uses min_format / max_format.
  // What changes between versions:
  //   compat         the Quality Food, Vinery and Brewery processors only exist on 1.20.1 and 1.21.1
  //   plainQuality   1.20.1 writes Quality Food qualities without a namespace ("diamond"),
  //                  later versions with one ("quality_food:diamond")
  // Data map paths are the same on every version.
  var VERSIONS = [
    { id: "1.20.1", format: 15, compat: true, plainQuality: true },
    { id: "1.21.1", format: 48, compat: true },
    { id: "26.1.2", format: [101, 1] },
    { id: "26.2", format: [107, 1] },
    { id: "26.3", format: [121, 0] }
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
      : Array.isArray(pack.min_format) ? pack.min_format[0] : Math.floor(pack.min_format);
    var match = VERSIONS.filter(function (v) { return (Array.isArray(v.format) ? v.format[0] : v.format) === major; })[0];
    return match ? match.id : null;
  }
  var STORAGE_KEY = "selling-bin-datapack-generator-v1";
  var MOD = "selling_bin";

  // ---------------------------------------------------------------------
  // Option lists
  // ---------------------------------------------------------------------

  // Suggestions shown under text fields (players can still type anything).
  var SUGGEST = {
    sellables: ["#c:foods", "minecraft:enchanted_book", "minecraft:diamond", "minecraft:golden_apple", "minecraft:honey_bottle",
      "minecraft:iron_sword", "#minecraft:fishes", "#c:gems", "#c:ingots"],
    currencies: ["minecraft:emerald", "minecraft:emerald_block", "minecraft:gold_nugget", "minecraft:gold_ingot", "minecraft:diamond",
      "numismatics:spur", "numismatics:bevel", "numismatics:sprocket", "numismatics:cog", "numismatics:crown", "numismatics:sun",
      "lightmanscurrency:coin_iron", "lightmanscurrency:coin_gold", "lightmanscurrency:coin_emerald",
      "lightmanscurrency:coin_diamond", "lightmanscurrency:coin_netherite"],
    enchantments: ["minecraft:sharpness", "minecraft:smite", "minecraft:bane_of_arthropods", "minecraft:efficiency", "minecraft:unbreaking",
      "minecraft:fortune", "minecraft:silk_touch", "minecraft:mending", "minecraft:protection", "minecraft:fire_protection",
      "minecraft:blast_protection", "minecraft:projectile_protection", "minecraft:feather_falling", "minecraft:respiration",
      "minecraft:aqua_affinity", "minecraft:thorns", "minecraft:depth_strider", "minecraft:frost_walker", "minecraft:soul_speed",
      "minecraft:swift_sneak", "minecraft:looting", "minecraft:fire_aspect", "minecraft:knockback", "minecraft:sweeping_edge",
      "minecraft:power", "minecraft:punch", "minecraft:flame", "minecraft:infinity", "minecraft:luck_of_the_sea", "minecraft:lure",
      "minecraft:loyalty", "minecraft:riptide", "minecraft:channeling", "minecraft:impaling", "minecraft:multishot",
      "minecraft:piercing", "minecraft:quick_charge", "minecraft:density", "minecraft:breach", "minecraft:wind_burst",
      "minecraft:binding_curse", "minecraft:vanishing_curse"]
  };

  // The kinds of entries.
  var KINDS = {
    sellable: { label: "Sellable item", file: "selling_bin_value", keyLabel: "Item or tag", suggest: "sellables",
      keyHint: "The item that can be sold, e.g. `minecraft:diamond`, or a #tag for every item in it, e.g. `#c:foods`." },
    currency: { label: "Currency", file: "selling_bin_currencies", keyLabel: "Currency item", suggest: "currencies",
      keyHint: "The item the bin pays with, e.g. `minecraft:emerald`." }
  };
  var KIND_ORDER = ["sellable", "currency"];
  function mapPath(kind) { return "data/" + MOD + "/data_maps/item/" + KINDS[kind].file + ".json"; }

  // ---------------------------------------------------------------------
  // Processors. Each field: { k, label, type, ...options } (see fieldsGrid).
  // "map" fields are JSON objects edited as a list of key / number rows.
  // ---------------------------------------------------------------------

  var PROCESSORS = [
    { id: "durability_processor", label: "Durability", fields: [],
      hint: "Scales the price by how much durability is left. A brand new item sells for its full price, and one at half durability for half." },
    { id: "food_processor", label: "Food", fields: [],
      hint: "Adds the food's hunger plus twice its saturation to the price. Items that aren't food get nothing added." },
    { id: "enchantments_processor", label: "Enchantments", fields: [
      { k: "enchantments", label: "Enchantments", type: "map", keyKind: "enchantment", int: true, def: {}, suggest: "enchantments",
        keyLabel: "Enchantment", valueLabel: "Per level", addLabel: "Add enchantment", tip: true,
        hint: "Each enchantment and what one level of it adds to the price. Enchantments that aren't listed add nothing.\n\nWorks on enchanted gear and enchanted books." }] },
    { id: "quality_foods_processor", label: "Quality Food quality", compat: "Quality Food", fields: [
      { k: "quality_type", label: "Qualities", type: "map", keyKind: "quality", def: { "quality_food:iron": 1.25, "quality_food:gold": 1.5, "quality_food:diamond": 2 },
        keyLabel: "Quality", valueLabel: "Multiplier", addLabel: "Add quality", tip: true,
        hint: "Each quality and what it multiplies the price by. Food without a quality, or with one that isn't listed, keeps its price." }] },
    { id: "wine_age_processor", label: "Vinery wine age", compat: "[Let's Do] Vinery", fields: [
      { k: "age_multipliers", label: "Ages", type: "map", keyKind: "number", def: { "1": 1.5, "2": 3, "3": 5 },
        keyLabel: "Years old", valueLabel: "Multiplier", addLabel: "Add age", tip: true,
        hint: "Each age in years and what it multiplies the price by. Ages that aren't listed keep their price." }] },
    { id: "beer_quality_processor", label: "Brewery beer quality", compat: "[Let's Do] Brewery", fields: [
      { k: "quality_multipliers", label: "Qualities", type: "map", keyKind: "number", def: { "1": 1.5, "2": 3, "3": 5 },
        keyLabel: "Quality", valueLabel: "Multiplier", addLabel: "Add quality", tip: true,
        hint: "Each beer quality and what it multiplies the price by. Qualities that aren't listed keep their price." }] }
  ];
  var PROCESSOR_BY_TYPE = {};
  PROCESSORS.forEach(function (t) { PROCESSOR_BY_TYPE[MOD + ":" + t.id] = t; });

  // ---------------------------------------------------------------------
  // Helpers (same as the Artisan Machines generator)
  // ---------------------------------------------------------------------

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        var v = attrs[key];
        if (v === undefined || v === null || v === false) return;
        if (key === "text") node.textContent = v;
        else if (key === "class") node.className = v;
        else if (key.slice(0, 2) === "on") node.addEventListener(key.slice(2), v);
        else node.setAttribute(key, v === true ? "" : v);
      });
    }
    (children || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }

  var ID_RE = /^[a-z0-9_.\-]+:[a-z0-9_.\-\/]+$/;
  var TAG_OR_ID_RE = /^#?[a-z0-9_.\-]+:[a-z0-9_.\-\/]+$/;
  var PLAIN_RE = /^[a-z0-9_.\-\/]+$/;
  var COUNT_RE = /^\d+$/;

  function slugify(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9_.\-]+/g, "_").replace(/^_+|_+$/g, "") || "my_selling_bin_pack";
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
      pack: { name: "My Selling Bin Pack", description: "Custom wd's Selling Bin prices", version: DEFAULT_VERSION, replaceMaps: false },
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

  function newEntry(kind) {
    if (kind === "sellable") return { kind: kind, key: "", data: { base_value: 100, processors: [] } };
    return { kind: kind, key: "", data: { value: 100 } };
  }

  // ---------------------------------------------------------------------
  // Generic field editors (same as the Artisan Machines generator). Each edits obj[key]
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

  // Help text where `backticks` mark code, e.g. "use `minecraft:emerald`" -> text + <code>.
  function withCode(text) {
    return String(text).split("`").map(function (part, i) {
      return i % 2 ? el("code", { text: part }) : part;
    });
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
      if (f.test) bad = !f.test(v);
      input.classList.toggle("invalid", bad);
      if (f.opt && v === "") delete obj[key];
      else obj[key] = v;
    }
    check();
    input.addEventListener("input", function () { check(); if (f.onSet) f.onSet(obj[key]); changed(); });
    return input;
  }

  function removeButton(onRemove, what) {
    var b = el("button", { type: "button", class: "ghost danger icon", "aria-label": "Remove " + what, title: "Remove", onclick: onRemove });
    b.innerHTML = ICONS.trash;
    return b;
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
  function addButton(label, onclick) {
    return el("div", { class: "add-row" }, [el("button", { type: "button", class: "ghost small", text: "+ " + label, onclick: onclick })]);
  }

  // Custom processors whose raw JSON box currently holds invalid JSON (blocks generating).
  var badRaw = new WeakMap();
  // Processors with the same key on two rows of a list (the second row would replace the first).
  var dupKeys = new WeakMap();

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

  // A JSON object of key -> number (enchantments, qualities, ages), edited as rows.
  // The rows keep their own order and may hold half-typed keys; obj[f.k] is rebuilt from them.
  function mapKeyOk(f, k) {
    if (f.keyKind === "number") return COUNT_RE.test(k);
    if (f.keyKind === "quality") return ID_RE.test(k) || PLAIN_RE.test(k);
    return ID_RE.test(k);
  }
  function mapEditor(obj, f) {
    if (!obj[f.k] || typeof obj[f.k] !== "object" || Array.isArray(obj[f.k])) obj[f.k] = {};
    var rows = Object.keys(obj[f.k]).map(function (k) { return { key: k, value: obj[f.k][k] }; });
    function sync() {
      var out = {}, dup = false;
      rows.forEach(function (r) {
        if (Object.prototype.hasOwnProperty.call(out, r.key)) dup = true;
        out[r.key] = r.value;
      });
      obj[f.k] = out;
      if (dup) dupKeys.set(obj, true); else dupKeys.delete(obj);
    }
    sync();
    return listEditor(f, rows, function (row, i) {
      var key = textInput(row, "key", { suggest: f.suggest, placeholder: f.keyKind === "number" ? "1" : f.keyKind === "quality" ? "quality_food:gold" : "minecraft:sharpness",
        test: function (v) { return mapKeyOk(f, v); }, onSet: sync });
      key.setAttribute("aria-label", f.keyLabel);
      var value = numberInput(row, "value", !f.int, sync);
      value.setAttribute("aria-label", f.valueLabel);
      value.title = f.valueLabel;
      value.style.flex = "0 0 110px";
      return el("div", { class: "row" }, [key, value, removeButton(function () { rows.splice(i, 1); sync(); rerender(); }, f.keyLabel.toLowerCase())]);
    }, addButton(f.addLabel || "Add", function () { rows.push({ key: "", value: f.int ? 10 : 1 }); sync(); rerender(); }));
  }

  // Processors: a list whose items carry a "type". "Custom" makes unknown types editable as raw JSON.
  function processorListEditor(obj, f) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    var arr = obj[f.k];
    var picker = el("select", { "aria-label": "Processor to add" });
    picker.appendChild(el("option", { value: "", text: "Choose a processor…" }));
    PROCESSORS.forEach(function (t) {
      picker.appendChild(el("option", { value: MOD + ":" + t.id, text: t.label + (t.compat ? " (" + t.compat + ")" : "") }));
    });
    picker.appendChild(el("option", { value: "custom", text: "Custom (raw JSON)" }));
    var addBtn = el("button", { type: "button", class: "ghost small", text: "+ Add", onclick: function () {
      if (!picker.value) { picker.focus(); return; }
      if (picker.value === "custom") { arr.push({ type: "" }); rerender(); return; }
      var item = { type: picker.value };
      Object.assign(item, defaults(PROCESSOR_BY_TYPE[picker.value].fields));
      arr.push(item);
      rerender();
    } });

    return listEditor(f, arr, function (item, i, remove) {
      var schema = PROCESSOR_BY_TYPE[item.type];
      var title = el("span", { class: "title" }, schema
        ? [schema.label, " ", el("small", { class: "type-id", text: item.type }), schema.hint ? makeTip(schema.hint) : null]
        : ["Custom"]);
      var card = el("div", { class: "card" }, [el("div", { class: "card-head divided" }, [title, removeButton(remove, "processor")])]);
      if (schema) {
        if (schema.compat) card.appendChild(el("p", { class: "section-note", text: "Only works with " + schema.compat + " installed." }));
        if (schema.fields.length) card.appendChild(fieldsGrid(item, schema.fields));
        else if (!schema.compat) card.appendChild(el("p", { class: "hint", text: "This processor has no settings." }));
      } else card.appendChild(customEditor(item, "processor"));
      return card;
    }, el("div", { class: "add-row" }, [picker, addBtn]));
  }

  function defaults(fields) {
    var o = {};
    fields.forEach(function (f) { o[f.k] = f.def !== undefined ? clone(f.def) : 0; });
    return o;
  }

  function fieldsGrid(obj, fields) {
    var frag = el("div");
    fields.forEach(function (f) {
      if (f.type === "map") frag.appendChild(mapEditor(obj, f));
      else if (f.type === "int") frag.appendChild(el("div", { class: "grid" }, [labelled(f, numberInput(obj, f.k, false))]));
    });
    return frag;
  }

  // ---------------------------------------------------------------------
  // Exporting
  // ---------------------------------------------------------------------

  // Entries are always edited in the 1.21.1 format; this turns a processor into the selected version's.
  // 1.20.1 writes Quality Food qualities without "quality_food:".
  function exportProcessor(p) {
    var out = clone(p);
    if (currentVersion().plainQuality && out.type === MOD + ":quality_foods_processor" && out.quality_type) {
      var q = {};
      Object.keys(out.quality_type).forEach(function (k) { q[k.replace(/^quality_food:/, "")] = out.quality_type[k]; });
      out.quality_type = q;
    }
    return out;
  }

  // The value an entry adds to its data map (a currency is just a number).
  function mapValue(e) {
    if (e.kind === "currency") return e.data.value;
    return { base_value: e.data.base_value, processors: (e.data.processors || []).map(exportProcessor) };
  }

  // Every file that goes in the zip: { path, json }
  function packFiles() {
    var files = [];
    KIND_ORDER.forEach(function (kind) {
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
  var SECTIONS_KEY = "selling-bin-datapack-generator-sections";
  var openSections = { main: true, processors: true, json: true };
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

  // Shows where the entry will go, e.g. data/selling_bin/data_maps/item/selling_bin_value.json
  function updateFullPath() {
    var out = document.getElementById("full-path");
    var e = state.entries[state.selected];
    if (!out || !e) return;
    out.textContent = mapPath(e.kind);
  }

  function renderEditor() {
    editorEl.textContent = "";
    previewEl = null;
    var e = state.entries[state.selected];
    if (!e) {
      editorEl.appendChild(el("div", { class: "editor-empty" }, [
        el("p", { text: state.entries.length ? "Pick an entry on the left to edit it." : "Your pack has no entries yet." }),
        el("div", { class: "row", style: "justify-content:center" }, [
          el("button", { type: "button", text: "+ Add a sellable item", onclick: function () { addEntry("sellable"); } }),
          el("button", { type: "button", class: "ghost", text: "+ Add a currency", onclick: function () { addEntry("currency"); } })
        ])
      ]));
      return;
    }
    entryEditor(e).forEach(function (p) { editorEl.appendChild(p); });

    previewEl = el("pre", { class: "json" });
    var copyBtn = el("button", { type: "button", class: "ghost small", text: "Copy JSON", onclick: function () {
      var text = previewEl.textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { flash(copyBtn, "Copied"); });
    } });
    var note = el("p", { class: "section-note",
      text: "Shown on its own. Every " + KINDS[e.kind].label.toLowerCase() + " entry in the pack goes into this one file." });
    editorEl.appendChild(section("json", "JSON preview", [note, el("div", { class: "row", style: "margin-bottom:8px" }, [copyBtn]), previewEl]));
    updateFullPath();
    renderPreview();
  }

  function flash(btn, text) {
    var old = btn.textContent;
    btn.style.width = btn.offsetWidth + "px"; // keep the button's size while the text is shorter
    btn.textContent = text;
    setTimeout(function () { btn.textContent = old; btn.style.width = ""; }, 1200);
  }

  function entryEditor(e) {
    var k = KINDS[e.kind], d = e.data;
    var keyCtl = textInput(e, "key", { type: "id", tags: true, suggest: k.suggest,
      placeholder: e.kind === "currency" ? "minecraft:emerald" : "minecraft:diamond or #c:foods" });
    var fileRow = el("div", { class: "file-row" }, [
      labelled({ label: k.keyLabel, tip: true, alert: ["key", "general"], hint: k.keyHint }, keyCtl),
      el("code", { class: "full-path", id: "full-path" })
    ]);
    var out = [fileRow];

    if (e.kind === "sellable") {
      out.push(section("main", "Price", [el("div", { class: "grid" }, [
        labelled({ label: "Base value", tip: true, alert: "value", hint: "What one of the item is worth, before processors.\n\n" +
          "Uses the same units as currency values. With emeralds worth 100, a base value of 100 sells for one emerald.\n\n0 or less can't be sold." },
          numberInput(d, "base_value", false))
      ])]));
      out.push(section("processors", "Processors", [processorListEditor(d, { k: "processors", label: "Processors", alert: "processors", tip: true,
        hint: "Change the price based on the item itself, like its durability or enchantments.\n\n" +
          "They run in order, and each one works with the price the ones before it left.\n\nLeave empty for a fixed price." })]));
    } else {
      out.push(section("main", "Currency", [el("div", { class: "grid" }, [
        labelled({ label: "Value", tip: true, alert: "value", hint: "How much one of this item is worth, in the same units as sellable items' base values.\n\n" +
          "Currencies worth 0 or less are ignored." }, numberInput(d, "value", false))
      ])]));
    }
    return out;
  }

  function renderPreview() {
    var e = state.entries[state.selected];
    if (!e || !previewEl) return;
    var values = {};
    values[e.key || ""] = mapValue(e);
    var json = state.pack.replaceMaps ? { replace: true, values: values } : { values: values };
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

  // Empty spot next to a field label where renderPreview puts that field's "!" bubble.
  function alertSlot(field) {
    return el("span", { class: "alert-slot", "data-alert": field });
  }

  // ---------------------------------------------------------------------
  // Entry list
  // ---------------------------------------------------------------------

  var listEl = document.getElementById("fish-list");
  var emptyEl = document.getElementById("fish-empty");

  function entryName(e) { return e.key || "(no id yet)"; }
  function entrySub(e) {
    var v = e.kind === "currency" ? e.data.value : e.data.base_value;
    return KINDS[e.kind].label + (typeof v === "number" ? ", worth " + v : "");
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
      listEl.appendChild(el("li", { class: "fish-row" + (i === state.selected ? " current" : "") }, [
        btn,
        iconButton("clone", "icon-btn", "Duplicate " + label, function () { duplicateEntry(i); }),
        iconButton("trash", "icon-btn trash", "Remove " + label, function () { removeEntry(i); })
      ]));
    });
  }

  // Small inline SVG icons (drawn with the button's text colour).
  var ICONS = {
    clone: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">' +
      '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>'
  };
  function iconButton(icon, cls, label, onclick) {
    var b = el("button", { type: "button", class: cls, "aria-label": label, title: label.split(" ")[0], onclick: onclick });
    b.innerHTML = ICONS[icon];
    return b;
  }

  function addEntry(kind) {
    state.entries.push(newEntry(kind));
    state.selected = state.entries.length - 1;
    rerender();
  }

  function duplicateEntry(i) {
    var copy = clone(state.entries[i]);
    copy.key = ""; // the same id twice in one data map doesn't work, so the copy starts without one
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

  // Problems with one processor, for the "processors" alert.
  function processorIssues(p, add) {
    var schema = PROCESSOR_BY_TYPE[p.type];
    if (!schema) {
      if (!ID_RE.test(p.type || "")) add("processors", "A custom processor needs a type id like mymod:my_processor.");
      if (badRaw.has(p)) add("processors", "A custom processor's fields are not valid JSON.");
      return;
    }
    if (schema.compat && !currentVersion().compat)
      add("processors", schema.label + " doesn't exist on Minecraft " + currentVersion().id + ", so it does nothing there.", true);
    schema.fields.forEach(function (f) {
      if (f.type !== "map") return;
      var map = p[f.k] && typeof p[f.k] === "object" ? p[f.k] : {};
      var keys = Object.keys(map);
      if (keys.some(function (k) { return !mapKeyOk(f, k); })) {
        var what = f.keyKind === "number" ? "a whole number" : f.keyKind === "quality" ? "a quality like quality_food:gold" : "an id like minecraft:sharpness";
        add("processors", "In " + schema.label + ", every " + f.keyLabel.toLowerCase() + " must be " + what + ".");
      }
      if (keys.some(function (k) { return typeof map[k] !== "number"; })) add("processors", "In " + schema.label + ", a number is empty or not valid.");
      if (dupKeys.has(p)) add("processors", "In " + schema.label + ", the same " + f.keyLabel.toLowerCase() + " is listed twice.");
      if (!keys.length) add("processors", schema.label + " has nothing listed, so it does nothing.", true);
    });
  }

  // Every problem with an entry: { field, msg, warn }. `field` names the alert slot
  // (the "!" next to a field's label) the message shows in; "general" sits by the title.
  // warn = true means it does not block generating the pack.
  function entryIssues(e, index) {
    var out = [];
    function add(field, msg, warn) { out.push({ field: field, msg: msg, warn: !!warn }); }
    var d = e.data;
    if (!TAG_OR_ID_RE.test(e.key || "")) add("key", KINDS[e.kind].keyLabel + " is missing or not in the form namespace:id (or #namespace:tag).");
    var same = state.entries.some(function (o, j) { return j !== index && o.kind === e.kind && o.key === e.key && e.key; });
    if (same) add("key", "Another " + KINDS[e.kind].label.toLowerCase() + " entry already uses “" + e.key + "”. Each id can only be in a data map once.");

    if (e.kind === "sellable") {
      if (d.base_value === null || d.base_value === undefined) add("value", "The base value is empty or not a whole number.");
      else if (d.base_value <= 0) add("value", "Items worth 0 or less can't be sold. That's fine if you're using it to take this item out of a tag.", true);
      (d.processors || []).forEach(function (p) { processorIssues(p, add); });
    } else {
      if (d.value === null || d.value === undefined) add("value", "The value is empty or not a whole number.");
      else if (d.value <= 0) add("value", "Currencies worth 0 or less are ignored.", true);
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
  var descInput = document.getElementById("pack-description");
  var versionSel = document.getElementById("pack-version");
  var replaceBox = document.getElementById("pack-replace-maps");
  VERSIONS.forEach(function (v) { versionSel.appendChild(el("option", { value: v.id, text: v.id })); });
  // Changing the version changes the Quality Food keys and which processors exist.
  versionSel.addEventListener("change", function () { state.pack.version = versionSel.value; rerender(); });

  function renderPack() {
    nameInput.value = state.pack.name || "";
    descInput.value = state.pack.description || "";
    state.pack.version = versionById(state.pack.version).id;
    versionSel.value = state.pack.version;
    replaceBox.checked = !!state.pack.replaceMaps;
  }

  nameInput.addEventListener("input", function () { state.pack.name = nameInput.value; save(); });
  descInput.addEventListener("input", function () { state.pack.description = descInput.value; save(); });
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
    if (!state.entries.length) errors.push("Add at least one entry.");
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
      packMeta(state.pack.version, state.pack.description || state.pack.name || "wd's Selling Bin datapack"), null, 2));
    packFiles().forEach(function (f) { zip.file(f.path, JSON.stringify(f.json, null, 2)); });

    var fileName = slugify(state.pack.name) + ".zip";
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
        var msg = "Downloaded " + fileName + " with " + state.entries.length + " entr" + (state.entries.length === 1 ? "y" : "ies") + ".";
        var hasSell = state.entries.some(function (e) { return e.kind === "sellable"; });
        var hasCur = state.entries.some(function (e) { return e.kind === "currency"; });
        if (hasSell !== hasCur) msg += hasSell
          ? " It has no currencies, so it needs another datapack (like the built-in Emeralds one) to pay with."
          : " It has no sellable items, so it needs another datapack to say what can be sold.";
        setStatus(msg, "ok");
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

  // Which kind a data map file is, from its file name (e.g. "selling_bin_currencies.json" -> "currency").
  function kindFromMapName(name) {
    var base = name.split("/").pop().replace(/\.json$/i, "");
    return KIND_ORDER.filter(function (k) { return KINDS[k].file === base; })[0] || null;
  }

  // Imported files can be from any version; the editor works in the 1.21.1 format, so this
  // puts the "quality_food:" back on 1.20.1 Quality Food qualities.
  function importProcessor(p) {
    if (p && p.type === MOD + ":quality_foods_processor" && p.quality_type && typeof p.quality_type === "object") {
      var q = {};
      Object.keys(p.quality_type).forEach(function (k) { q[k.indexOf(":") === -1 ? "quality_food:" + k : k] = p.quality_type[k]; });
      p.quality_type = q;
    }
    return p;
  }

  // Data map values -> entries of one kind
  function entriesFromMap(kind, json) {
    var values = json && json.values && typeof json.values === "object" ? json.values : {};
    return Object.keys(values).map(function (key) {
      var v = values[key];
      if (v && typeof v === "object" && v.value !== undefined && Object.keys(v).length <= 2) v = v.value; // {"value": ..., "replace": ...} form
      var data;
      if (kind === "currency") data = { value: typeof v === "number" ? v : 0 };
      else {
        v = v && typeof v === "object" ? v : {};
        data = { base_value: typeof v.base_value === "number" ? v.base_value : 0,
          processors: (Array.isArray(v.processors) ? clone(v.processors) : []).map(importProcessor) };
      }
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
        var kind = kindFromMapName(r.name);
        if (kind && r.data && r.data.values) {
          entriesFromMap(kind, r.data).forEach(function (e) { state.entries.push(e); added++; });
          return;
        }
        bad.push(r.name + " (not a selling_bin_value.json or selling_bin_currencies.json file)");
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
    var MAP_RE = /^(?:.*\/)?data\/selling_bin\/data_maps\/item\/([^\/]+)\.json$/;

    JSZip.loadAsync(file).then(function (zip) {
      var wanted = [];
      var mcmeta = null;
      zip.forEach(function (relPath, entry) {
        if (entry.dir) return;
        var m = relPath.match(MAP_RE);
        if (m && kindFromMapName(m[1])) { wanted.push({ kind: kindFromMapName(m[1]), entry: entry }); return; }
        if (/(^|\/)pack\.mcmeta$/.test(relPath) && !mcmeta) mcmeta = entry;
      });
      if (!wanted.length) throw new Error("no Selling Bin data maps found in this zip.");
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
      var entries = [], replace = false, bad = [];
      res.loaded.forEach(function (w) {
        if (w.error) { bad.push(w.entry.name + " (" + w.error + ")"); return; }
        if (w.data && w.data.replace === true) replace = true;
        entriesFromMap(w.kind, w.data).forEach(function (e) { entries.push(e); });
      });
      if (!entries.length) throw new Error("none of the files could be read.");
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
      state.pack.name = file.name.replace(/\.zip$/i, "");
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
