/*
 * Fancy Tab Sections tab generator: the editor. Same layout and form helpers as the datapack generators.
 *   generator/data.js     vanilla items, tags and enchantments
 *   generator/java.js     state -> Java code, lang file and list of textures
 *   generator/preview.js  the in-game preview
 *   generator/import.js   pasted Java code -> state
 * Everything runs in the browser. When a setting is added to the library, add its default to freshTab()
 * or newSection(), its field in tabEditor() or sectionEditor(), and its method in java.js and import.js.
 */
(function () {
  "use strict";

  // Shared helpers from /mods/generator-common.js.
  var G = window.GenCommon, D = window.FTS_DATA, J = window.FTSJava, P = window.FTSPreview;
  var clone = G.clone, el = G.el, withCode = G.withCode, iconButton = G.iconButton, addButton = G.addButton,
    alertSlot = G.alertSlot, flash = G.flash;

  var STORAGE_KEY = "fancy-tab-sections-tab-generator-v1";
  var DEFAULT_VERSION = "1.21.1";
  var KINDS = {
    colored: { label: "Colored section", hint: "A flat color banner" },
    textured: { label: "Textured section", hint: "A banner with your texture" },
    animated: { label: "Animated section", hint: "A banner with several frames" },
    custom: { label: "Custom section", hint: "Your own Section class" }
  };
  var KIND_ORDER = ["colored", "textured", "animated", "custom"];

  var PATH_RE = /^[a-z0-9_.\-\/]+$/, ID_RE = /^([a-z0-9_.\-]+:)?[a-z0-9_.\-\/]+$/;
  var HEX_RE = /^[0-9a-f]{8}$/i, JAVA_NAME_RE = /^[A-Za-z_$][\w$]*$/, JAVA_PATH_RE = /^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/;

  // ---------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------

  function item(id) { return { type: "item", id: id, count: 1, damage: 0, enchants: [] }; }
  function freshTab() {
    return { mode: "new", path: "my_tab", title: "My Tab", icon: "minecraft:diamond", existing: "minecraft:combat",
      titleColor: null, showTitle: true, alignedRight: false, showIndex: true, highlight: null, indexOutline: null,
      tabsBefore: [], tabsAfter: [], keep: true, showOther: true,
      tex: { button: "", background: "", scrollbar: "", index: "" }, images: {} };
  }
  function newSection(kind, id) {
    return { kind: kind, id: id, title: "", literal: false, role: "normal", place: "end", target: "",
      showTitle: true, centered: false, titleX: 5, titleY: 5, textColor: "FFFFFFFF", outline: null, shadow: true,
      banner: "FF45BB77", border: null, size: "full", w: 162, h: 18, x: 0, y: 0,
      texMode: "own", texPath: "", image: null, frames: 18, ms: 200,
      sticky: true, collapsible: true, collapsed: false, inIndex: true, icon: "",
      effect: "none", effectCode: "", cls: "MySection", extra: "", items: [] };
  }
  // state.tab and state.sections are the ones of the tab being edited
  function setTab(s, n) {
    s.current = n;
    s.tab = s.tabs[n].tab;
    s.sections = s.tabs[n].sections;
    return s;
  }
  function current() { return state.tabs[state.current]; }
  function freshState() {
    var tools = newSection("colored", "tools"), wool = newSection("colored", "wool");
    tools.items = ["diamond_sword", "diamond_pickaxe", "diamond_axe", "diamond_shovel", "diamond_hoe"].map(function (i) { return item("minecraft:" + i); });
    wool.banner = "FF8E4585";
    wool.items = [{ type: "tag", id: "minecraft:wool" }];
    return setTab({
      mod: { id: "mymod", pkg: "com.example.mymod", cls: "ModTabs", items: "ModItems", version: DEFAULT_VERSION, refs: {}, imports: [] },
      tabs: [{ tab: freshTab(), sections: [tools, wool] }], selected: -1
    }, 0);
  }
  // Fills in settings added since the state was saved
  function withDefaults(s) {
    // from before there could be several tabs
    if (!s.tabs) s.tabs = [{ tab: s.tab, sections: s.sections }];
    s.tabs.forEach(function (t) {
      t.tab = Object.assign(freshTab(), t.tab);
      t.tab.tex = Object.assign(freshTab().tex, t.tab.tex);
      t.sections = t.sections.map(function (o) { return Object.assign(newSection(o.kind, o.id), o); });
    });
    setTab(s, s.tabs[s.current] ? s.current : 0);
    s.mod = Object.assign(freshState().mod, s.mod);
    if (s.mod.version === "26.4") s.mod.version = "26.4.1"; // its old name
    if (J.VERSIONS.indexOf(s.mod.version) < 0) s.mod.version = DEFAULT_VERSION;
    if (!(s.selected >= -1 && s.selected < s.sections.length)) s.selected = -1;
    return s;
  }
  function loadState() {
    try {
      var s = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return s && s.mod && (s.tabs ? s.tabs.length : s.tab && Array.isArray(s.sections)) ? withDefaults(s) : null;
    } catch (e) { return null; }
  }
  var state = loadState() || freshState();

  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ mod: state.mod, tabs: state.tabs, current: state.current, selected: state.selected })); }
      catch (e) { setStatus("Your browser's storage is full or blocked, so this tab won't be kept after closing the page.", "error"); }
    }, 250);
  }

  // `changed` updates the preview, the output and the list. `rerender` also rebuilds the form,
  // for when its shape changes.
  function changed() { save(); renderList(); renderOutput(); renderAlerts(); }
  function rerender() { save(); renderList(); renderEditor(); }

  // ---------------------------------------------------------------------
  // Form helpers
  // ---------------------------------------------------------------------

  function makeTip(hint) {
    return el("span", { class: "tip", tabindex: "0", "aria-label": "Help", onclick: function (e) { e.preventDefault(); } },
      ["?", el("span", { class: "tip-text", role: "tooltip" }, withCode(hint))]);
  }
  function labelled(label, control, hint, alert, cls) {
    var input = control.matches("input, select, textarea") ? control : control.querySelector("input, select, textarea");
    if (input && !input.hasAttribute("aria-label")) input.setAttribute("aria-label", label);
    return el("div", { class: "field" + (cls ? " " + cls : "") }, [
      el("span", null, [label, hint ? makeTip(hint) : null, alert ? alertSlot(alert) : null]), control]);
  }
  function grid(children) { return el("div", { class: "grid" }, children); }

  function textInput(obj, key, o) {
    o = o || {};
    var input = el("input", { type: "text", spellcheck: "false", autocomplete: "off", value: obj[key] || "", placeholder: o.placeholder, list: o.list });
    function check() { input.classList.toggle("invalid", !!o.test && !(o.optional && !obj[key]) && !o.test.test(obj[key] || "")); }
    check();
    input.addEventListener("input", function () { obj[key] = o.raw ? input.value : input.value.trim(); check(); changed(); });
    return input;
  }
  function numberInput(obj, key, min, max) {
    var input = el("input", { type: "number", step: "1", min: min, max: max, value: obj[key] });
    input.addEventListener("input", function () {
      var n = Number(input.value), ok = input.value.trim() !== "" && Math.floor(n) === n && n >= min && (max === undefined || n <= max);
      input.classList.toggle("invalid", !ok);
      // the last valid number stays in use
      if (ok) { obj[key] = n; changed(); }
    });
    return input;
  }
  function check(obj, key, label, hint, after) {
    var box = el("input", { type: "checkbox" });
    box.checked = !!obj[key];
    box.addEventListener("change", function () { obj[key] = box.checked; if (after) after(); else changed(); });
    return el("label", { class: "check" }, [box, el("span", { text: label }), hint ? makeTip(hint) : null]);
  }
  function select(obj, key, options, after) {
    var s = el("select", null, options.map(function (o) { return el("option", { value: o[0], text: o[1] }); }));
    s.value = obj[key];
    s.addEventListener("change", function () { obj[key] = s.value; (after || rerender)(); });
    return s;
  }
  // An AARRGGBB color. With a fallback it's optional: null keeps the library's default.
  function colorInput(obj, key, fallback) {
    var picker = el("input", { type: "color" });
    var hex = el("input", { type: "text", class: "hex", spellcheck: "false", autocomplete: "off", maxlength: "10", "aria-label": "ARGB color",
      placeholder: fallback === undefined ? "FFFFFFFF" : fallback || "None" });
    var reset = fallback === undefined ? null : iconButton("trash", "icon-btn trash", "Reset color", function () { obj[key] = null; show(); changed(); });
    function show() {
      hex.value = obj[key] || "";
      picker.value = "#" + (obj[key] || fallback || "FFFFFFFF").slice(2).toLowerCase();
      hex.classList.remove("invalid");
      if (reset) reset.hidden = !obj[key];
    }
    show();
    picker.addEventListener("input", function () {
      obj[key] = (obj[key] || (fallback || "FF")).slice(0, 2) + picker.value.slice(1).toUpperCase();
      show();
      changed();
    });
    hex.addEventListener("input", function () {
      var v = hex.value.trim().replace(/^(#|0x)/i, "");
      if (/^[0-9a-f]{6}$/i.test(v)) v = "FF" + v;
      var empty = !v && fallback !== undefined, ok = empty || HEX_RE.test(v);
      hex.classList.toggle("invalid", !ok);
      if (!ok) return;
      obj[key] = empty ? null : v.toUpperCase();
      picker.value = "#" + (obj[key] || fallback || "FFFFFFFF").slice(2).toLowerCase();
      if (reset) reset.hidden = !obj[key];
      changed();
    });
    return el("div", { class: "color-row" }, [picker, hex, reset]);
  }
  function codeInput(obj, key, placeholder) {
    var box = el("textarea", { class: "raw-json", rows: "3", spellcheck: "false", placeholder: placeholder });
    box.value = obj[key] || "";
    box.addEventListener("input", function () { obj[key] = box.value; changed(); });
    return box;
  }
  // Picks a png and keeps it as a data URL, for the preview and the zip
  function imageInput(obj, key, path, size, after) {
    var file = el("input", { type: "file", accept: "image/png", class: "visually-hidden", tabindex: "-1" });
    file.addEventListener("change", function () {
      var f = file.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () { obj[key] = reader.result; (after || rerender)(); };
      reader.readAsDataURL(f);
    });
    return el("div", { class: "texture-row" }, [
      obj[key] ? el("img", { src: obj[key], alt: "" }) : null,
      el("div", { class: "texture-path" }, [el("code", { text: path }), el("small", { text: size })]),
      file,
      el("button", { type: "button", class: "ghost small", text: obj[key] ? "Replace" : "Choose .png", onclick: function () { file.click(); } }),
      obj[key] ? iconButton("trash", "icon-btn trash", "Remove image", function () { obj[key] = null; delete obj[key]; rerender(); }) : null
    ]);
  }

  function datalist(id, options) {
    document.body.appendChild(el("datalist", { id: id }, options.map(function (o) { return el("option", { value: o[0], label: o[1] }); })));
    return id;
  }
  datalist("dl-items", D.items.map(function (i) { return ["minecraft:" + i[0], i[1]]; }));
  var TAG_OPTIONS = Object.keys(D.tags).map(function (t) { return ["minecraft:" + t]; });
  datalist("dl-tags", TAG_OPTIONS);
  datalist("dl-add", D.items.map(function (i) { return ["minecraft:" + i[0], i[1]]; }).concat(TAG_OPTIONS.map(function (t) { return ["#" + t[0]]; })));
  datalist("dl-enchantments", D.enchantments.map(function (e) { return ["minecraft:" + e[0]]; }));
  datalist("dl-tabs", D.tabs.map(function (t) { return ["minecraft:" + t[0], t[4]]; }));

  // Open editor sections, remembered in this browser
  var SECTIONS_KEY = STORAGE_KEY + "-sections";
  var open = { extra: false };
  try { Object.assign(open, JSON.parse(localStorage.getItem(SECTIONS_KEY)) || {}); } catch (e) { /* storage unavailable */ }
  function section(id, title, children, alert) {
    var d = el("details", { class: "section" }, [el("summary", null, [title, alert ? alertSlot(alert) : null]), el("div", { class: "body" }, children)]);
    d.open = open[id] !== false;
    d.addEventListener("toggle", function () {
      open[id] = d.open;
      try { localStorage.setItem(SECTIONS_KEY, JSON.stringify(open)); } catch (e) { /* storage unavailable */ }
    });
    return d;
  }

  // ---------------------------------------------------------------------
  // Items
  // ---------------------------------------------------------------------

  // "diamond" is vanilla's when it has one, otherwise the mod's
  function fullId(id, known) { return id.indexOf(":") >= 0 ? id : (known[id] ? "minecraft:" : state.mod.id + ":") + id; }

  function itemList(items, inSlot) {
    var wrap = el("div", { class: "list-editor" });
    var list = el("div", { class: "items" });
    items.forEach(function (e, i) { list.appendChild(itemRow(items, e, i, list, inSlot)); });
    if (items.length) wrap.appendChild(list);

    // several ids can be pasted at once
    var box = el("input", { type: "text", spellcheck: "false", autocomplete: "off", list: "dl-add", placeholder: "minecraft:diamond or #minecraft:planks", "aria-label": "Item or tag to add" });
    function add() {
      var ids = box.value.trim().split(/[\s,]+/).filter(Boolean);
      if (!ids.length) { box.focus(); return; }
      ids.forEach(function (id) {
        id = id.toLowerCase();
        items.push(id.charAt(0) === "#" ? { type: "tag", id: fullId(id.slice(1), D.tags) } : item(fullId(id, J.ITEMS)));
      });
      refocus = items;
      rerender();
    }
    box.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); add(); } });
    if (refocus === items) setTimeout(function () { box.focus(); });
    wrap.appendChild(el("div", { class: "row add-items" }, [box, el("button", { type: "button", class: "ghost small", text: "+ Add", onclick: add })]));

    function more(label, make) {
      return el("button", { type: "button", class: "ghost small", text: "+ " + label, onclick: function () { items.push(make()); rerender(); } });
    }
    wrap.appendChild(el("div", { class: "add-row" }, [
      more("Empty slot", function () { return { type: "air" }; }),
      inSlot ? null : more("Expandable slot", function () { return { type: "slot", title: "", icon: "", items: [] }; }),
      more("All of my items", function () { return { type: "register" }; }),
      more("Java code", function () { return { type: "code", code: "" }; })
    ]));
    return wrap;
  }
  var refocus = null;
  var openItems = new WeakSet(); // items with their options showing

  function itemRow(items, e, i, list, inSlot) {
    var grip = el("span", { class: "grip", title: "Drag to reorder" });
    grip.innerHTML = G.ICONS.grip;
    var remove = iconButton("trash", "icon-btn trash", "Remove item", function () { items.splice(i, 1); rerender(); });
    var main, options = null, body = null;

    if (e.type === "item") {
      main = textInput(e, "id", { test: ID_RE, list: "dl-items", placeholder: "minecraft:diamond" });
      main.setAttribute("aria-label", "Item");
      var custom = e.count > 1 || e.damage || e.enchants.length;
      options = el("button", { type: "button", class: "ghost small" + (custom ? " on" : ""), text: "Options", "aria-expanded": String(openItems.has(e)), onclick: function () {
        if (openItems.has(e)) openItems.delete(e); else openItems.add(e);
        rerender();
      } });
      if (openItems.has(e)) {
        body = [grid([labelled("Count", numberInput(e, "count", 1, 99)), labelled("Damage", numberInput(e, "damage", 0), "How much durability is already used.")])];
        var p = J.parseId(e.id, state.mod.id);
        if (p.ns === state.mod.id && p.path) {
          var cls = el("input", { type: "text", spellcheck: "false", autocomplete: "off", value: state.mod.refs[p.path] || "", placeholder: state.mod.items });
          cls.addEventListener("input", function () {
            var v = cls.value.trim(), ok = !v || JAVA_PATH_RE.test(v);
            cls.classList.toggle("invalid", !ok);
            if (!ok) return;
            if (v) state.mod.refs[p.path] = v; else delete state.mod.refs[p.path];
            changed();
          });
          body.push(grid([labelled("Java class", cls, "Where it's registered, if it isn't in your items class. Useful for blocks.")]));
        }
        e.enchants.forEach(function (x, n) {
          var id = textInput(x, "id", { test: ID_RE, list: "dl-enchantments", placeholder: "minecraft:sharpness" });
          id.setAttribute("aria-label", "Enchantment");
          var level = numberInput(x, "level", 1, 255);
          level.setAttribute("aria-label", "Level");
          level.classList.add("level");
          body.push(el("div", { class: "row enchant" }, [id, level, iconButton("trash", "icon-btn trash", "Remove enchantment", function () { e.enchants.splice(n, 1); rerender(); })]));
        });
        body.push(addButton("Enchantment", function () { e.enchants.push({ id: "", level: 1 }); rerender(); }));
      }
    } else if (e.type === "tag") {
      main = el("div", { class: "tag-input" }, [el("span", { text: "#" }), textInput(e, "id", { test: ID_RE, list: "dl-tags", placeholder: "minecraft:planks" })]);
      main.lastChild.setAttribute("aria-label", "Tag");
    } else if (e.type === "air") main = el("span", { class: "row-name", text: "Empty slot" });
    else if (e.type === "register") {
      main = el("span", { class: "row-name" }, ["All of my items", makeTip("Every item in the `ITEMS` DeferredRegister of your items class.")]);
    } else if (e.type === "code") {
      main = el("span", { class: "row-name" }, ["Java code", makeTip("Added to the chain as it is, like `.add(MyBlocks.CRATE)`.")]);
      body = [codeInput(e, "code", ".add(MyBlocks.CRATE)")];
    } else {
      main = el("span", { class: "row-name" }, ["Expandable slot", makeTip("One slot which opens into all of its items when clicked. Try it in the preview.")]);
      body = [grid([
        labelled("Title", textInput(e, "title", { raw: true, placeholder: "Name of the icon" }), "Shown when hovering the slot."),
        labelled("Icon", textInput(e, "icon", { test: ID_RE, optional: true, list: "dl-items", placeholder: "First item" }))
      ]), itemList(e.items, true)];
    }

    var row = el("div", { class: "item-row" + (body ? " open" : "") }, [
      el("div", { class: "item-main" }, [grip, main, options, remove]), body ? el("div", { class: "item-body" }, body) : null]);
    // only draggable by the handle, so text can still be selected
    G.makeRowDraggable(list, row, i, function (from, to) { items.splice(to, 0, items.splice(from, 1)[0]); rerender(); });
    row.removeAttribute("draggable");
    grip.addEventListener("mousedown", function () { row.setAttribute("draggable", "true"); });
    grip.addEventListener("mouseup", function () { row.removeAttribute("draggable"); });
    row.addEventListener("dragend", function () { row.removeAttribute("draggable"); });
    // a row inside an expandable slot shouldn't also drag the slot
    if (inSlot) ["dragstart", "dragend"].forEach(function (n) { row.addEventListener(n, function (ev) { ev.stopPropagation(); }); });
    return row;
  }

  // ---------------------------------------------------------------------
  // Tab editor
  // ---------------------------------------------------------------------

  function idList(obj, key) {
    var input = el("input", { type: "text", spellcheck: "false", autocomplete: "off", value: obj[key].join(", "), placeholder: "other_tab, minecraft:combat" });
    input.addEventListener("input", function () {
      var ids = input.value.split(/[\s,]+/).filter(Boolean);
      var ok = ids.every(function (id) { return ID_RE.test(id); });
      input.classList.toggle("invalid", !ok);
      if (ok) { obj[key] = ids; changed(); }
    });
    return input;
  }

  // A checkbox to use your own texture, then its path and files
  function tabTexture(k) {
    var t = state.tab, x = J.TAB_TEXTURES[k], on = { on: !!t.tex[k] };
    var label = { button: "Custom tab button", background: "Custom background", scrollbar: "Custom scrollbar", index: "Custom Section Index textures" }[k];
    var card = el("div", { class: "texture-card" }, [check(on, "on", label, null, function () {
      t.tex[k] = on.on ? { button: "creative_tab/my_tab", background: "textures/gui/my_background.png", scrollbar: "creative_tab/my_scrollbar", index: "my_index" }[k] : "";
      rerender();
    })]);
    if (!on.on) return card;
    var path = textInput(t.tex, k, { test: ID_RE });
    // the file paths under it follow what's typed
    path.addEventListener("change", rerender);
    card.appendChild(labelled("Path", path, k === "background" ? "The full path of the image." : null, "tex-" + k, "wide-field"));
    var p = J.parseId(t.tex[k], state.mod.id);
    x.files.forEach(function (f) {
      card.appendChild(imageInput(t.images, k + "/" + f, "assets/" + p.ns + "/" + x.path(p.path, f), (x.sizes || {})[f] || x.size));
    });
    return card;
  }

  function tabEditor() {
    var t = state.tab, existing = t.mode === "existing", out = [];
    var main = [labelled("Tab", select(t, "mode", [["new", "Make a new tab"], ["existing", "Add to a tab that already exists"]]), null, null, "wide-field")];
    if (existing) {
      main.push(grid([labelled("Tab id", textInput(t, "existing", { test: ID_RE, list: "dl-tabs", placeholder: "minecraft:combat" }), "A vanilla tab, or one from another mod.", "tab")]));
      main.push(check(t, "keep", "Keep the items it already has", "They go in their own section at the top. Without this, your sections replace them.", rerender));
    } else {
      main.push(grid([
        labelled("Id", textInput(t, "path", { test: PATH_RE }), "Under your mod's id, so `my_tab` becomes `" + state.mod.id + ":my_tab`.", "tab"),
        labelled("Title", textInput(t, "title", { raw: true, placeholder: J.pretty(t.path) })),
        labelled("Icon", textInput(t, "icon", { test: ID_RE, list: "dl-items", placeholder: "minecraft:diamond" }), null, "tabIcon")
      ]));
    }
    out.push(section("tabMain", "Tab", main));
    out.push(section("textures", "Textures", ["background", "button", "scrollbar"].map(tabTexture)));

    var look = [grid([labelled("Title color", colorInput(t, "titleColor", "FF404040"))]), check(t, "showTitle", "Show the title")];
    if (!existing) {
      look.push(check(t, "alignedRight", "Tab button on the right side"));
      look.push(grid([
        labelled("Tabs before this one", idList(t, "tabsBefore"), "Ids of tabs which should show up before this one, separated by commas."),
        labelled("Tabs after this one", idList(t, "tabsAfter"), "Ids of tabs which should show up after this one, separated by commas.")
      ]));
    }
    look.push(check(t, "showOther", "Show items added by other mods", "They go in an \"Other\" section at the bottom.", rerender));
    out.push(section("tabLook", "Settings", look));

    var index = [check(t, "showIndex", "Show the Section Index", "The list of sections on the left of the tab.", rerender)];
    if (t.showIndex) index.push(grid([
      labelled("Current section color", colorInput(t, "highlight", "60FFFFFF"), "Drawn over the slot, so keep it partially transparent."),
      labelled("Hovered slot color", colorInput(t, "indexOutline", "FFFFFFFF"))
    ]), tabTexture("index"));
    out.push(section("tabIndex", "Section Index", index));

    return out;
  }

  // ---------------------------------------------------------------------
  // Section editor
  // ---------------------------------------------------------------------

  function sectionEditor(s) {
    var out = [], existing = state.tab.mode === "existing", custom = s.kind === "custom", normal = s.role === "normal";

    var main = [grid([
      labelled("Type", select(s, "kind", KIND_ORDER.map(function (k) { return [k, KINDS[k].label]; }))),
      labelled("Id", textInput(s, "id", { test: PATH_RE }), "Under your mod's id. Each section needs its own.", "id"),
      labelled("Title", textInput(s, "title", { raw: true, placeholder: J.pretty(s.id) }), "Goes in the lang file, so it can be translated.")
    ])];
    if (custom) main.push(grid([labelled("Class", textInput(s, "cls", { test: JAVA_PATH_RE }), "Your class which implements `Section`, with a constructor that takes the id.", "cls")]));
    else main.push(check(s, "literal", "Write the title in the code", "Uses the text as it is instead of a lang key, so it can't be translated."));
    var roles = [["normal", "Its own items"], ["other", "Items added by other mods"]];
    if (existing) roles.splice(1, 0, ["original", "Items the tab already had"]);
    main.push(grid([labelled("Holds", select(s, "role", roles), "A section can also replace the default ones for the items of other mods or of the original tab.", "role")]));
    if (existing && normal) {
      var place = [labelled("Position", select(s, "place", [["end", "At the end"], ["before", "Before another section"], ["after", "After another section"]]))];
      if (s.place !== "end") place.push(labelled("Other section", textInput(s, "target", { test: ID_RE, placeholder: "othermod:tools" }),
        "The id of the section to place it next to. If it isn't registered yet, yours goes at the end.", "target"));
      main.push(grid(place));
    }
    out.push(section("main", "Section", main));

    if (normal) out.push(section("items", "Items", [itemList(s.items, false)], "items"));

    if (!custom) {
      var banner = [];
      if (s.kind === "colored") banner.push(grid([
        labelled("Color", colorInput(s, "banner")),
        labelled("Border color", colorInput(s, "border", ""), "A slightly brighter version of the color by default.")
      ]));
      else {
        if (s.kind === "animated") banner.push(grid([
          labelled("Frames", numberInput(s, "frames", 1), "Stacked vertically in the texture, from top to bottom."),
          labelled("Frame time (ms)", numberInput(s, "ms", 1), "How long each frame stays, in milliseconds. 1000 is one second.")
        ]));
        var where = [labelled("Texture", select(s, "texMode", [["own", "Same name as the section"], ["shared", "Another name"], ["raw", "Full path"]]))];
        if (s.texMode !== "own") where.push(labelled(s.texMode === "raw" ? "Path" : "Name", textInput(s, "texPath", { test: ID_RE, placeholder: s.texMode === "raw" ? "textures/gui/banner.png" : "tools" }), null, "texPath"));
        banner.push(grid(where));
        var t = J.bannerTexture(s, state.mod.id);
        banner.push(imageInput(s, "image", t.path, t.size));
        if (!s.image) banner.push(el("p", { class: "section-note", text: "The preview uses an example texture until you choose yours." }));
      }
      banner.push(grid([labelled("Size", select(s, "size", [["full", "Whole row"], ["inside", "Inside the row"], ["custom", "Custom"]]))]));
      if (s.size === "custom") banner.push(grid([
        labelled("Width", numberInput(s, "w", 1)), labelled("Height", numberInput(s, "h", 1)),
        labelled("Offset right", numberInput(s, "x", s.kind === "colored" ? 0 : -162)), labelled("Offset down", numberInput(s, "y", s.kind === "colored" ? 0 : -18))
      ]));
      out.push(section("banner", "Banner", banner));

      out.push(section("title", "Title", [
        grid([
          labelled("Color", colorInput(s, "textColor")), labelled("Outline color", colorInput(s, "outline", "")),
          labelled("Offset right", numberInput(s, "titleX", -162)), labelled("Offset down", numberInput(s, "titleY", -18))
        ]),
        check(s, "showTitle", "Show the title on the banner", "The Section Index still uses it."),
        check(s, "centered", "Center the title"),
        check(s, "shadow", "Text shadow")
      ]));

      var behaviour = [check(s, "sticky", "Banner sticks to the top while scrolling"), check(s, "collapsible", "Can be collapsed", null, rerender)];
      if (s.collapsible) behaviour.push(check(s, "collapsed", "Starts collapsed", "Until the player expands it.", function () { P.resetCollapsed(s); changed(); }));
      behaviour.push(check(s, "inIndex", "Show in the Section Index", null, rerender));
      if (s.inIndex) behaviour.push(grid([labelled("Index icon", textInput(s, "icon", { test: ID_RE, optional: true, list: "dl-items", placeholder: "First item" }))]));
      out.push(section("behaviour", "Behavior", behaviour));

      var effects = [["none", "None"], ["rainbow_title", "Rainbow title"], ["moving_title", "Moving title"], ["code", "Java code"]];
      if (s.kind === "colored") effects.splice(1, 0, ["rainbow_banner", "Rainbow banner"]);
      if (s.effect === "rainbow_banner" && s.kind !== "colored") s.effect = "none";
      var effect = [grid([labelled("Effect", select(s, "effect", effects), "Changes the section every time it's drawn.")])];
      if (s.effect === "code") effect.push(labelled("Code", codeInput(s, "effectCode", "section.setTitle(\"\" + System.currentTimeMillis());"), "Runs every frame, with the section as `section`. It isn't shown in the preview."));
      out.push(section("effect", "Effect", effect));
    }

    out.push(section("extra", "Extra code", [labelled("Methods", codeInput(s, "extra", ".mySetter(true)"),
      "Added to the chain as it is, for anything the generator doesn't have. It isn't shown in the preview.")]));
    return out;
  }

  // ---------------------------------------------------------------------
  // Problems. { field, msg, warn }, where field names the alert slot it shows in.
  // ---------------------------------------------------------------------

  function idIssues(id, what, add, field, optional) {
    if (!id && optional) return;
    if (!ID_RE.test(id || "")) { add(field, what + " needs an id, like minecraft:diamond."); return; }
    var p = J.parseId(id, state.mod.id), known = J.ITEMS[p.path];
    if (p.ns !== "minecraft") return;
    if (!known) add(field, "Minecraft has no item called " + p.path + ".");
    else if (!(known.exists & versionBit())) add(field, known.name + " doesn't exist on Minecraft " + state.mod.version + ".");
  }
  function versionBit() { return 1 << J.VERSIONS.indexOf(state.mod.version); }

  function itemIssues(items, add) {
    items.forEach(function (e) {
      if (e.type === "item") {
        idIssues(e.id, "Every item", add, "items");
        e.enchants.forEach(function (x) {
          var p = J.parseId(x.id, state.mod.id);
          if (!ID_RE.test(x.id)) add("items", "Every enchantment needs an id, like minecraft:sharpness.");
          else if (p.ns === "minecraft" && !J.ENCHANTMENTS[p.path]) add("items", "Minecraft has no enchantment called " + p.path + ".");
        });
      }
      if (e.type === "tag") {
        if (!ID_RE.test(e.id)) { add("items", "Every tag needs an id, like minecraft:planks."); return; }
        var p = J.parseId(e.id, state.mod.id), t = Object.prototype.hasOwnProperty.call(D.tags, p.path) && D.tags[p.path];
        if (p.ns === "minecraft" && !(t && t[2] & versionBit())) add("items", "Minecraft " + state.mod.version + " has no item tag called " + p.path + ", so it adds nothing.", true);
      }
      if (e.type === "slot") {
        idIssues(e.icon, "The icon", add, "items", true);
        if (!e.items.length) add("items", "An expandable slot has no items, so it won't show up.", true);
        itemIssues(e.items, add);
      }
    });
  }

  // of a section, or of its tab when i is -1. o is one of state.tabs
  function issues(i, o) {
    o = o || current();
    var out = [], add = function (field, msg, warn) { out.push({ field: field, msg: msg, warn: !!warn }); };
    if (i < 0) {
      var t = o.tab;
      if (t.mode === "existing") { if (!ID_RE.test(t.existing)) add("tab", "The tab needs an id, like minecraft:combat."); }
      else {
        if (!PATH_RE.test(t.path)) add("tab", "Ids can only have lowercase letters, numbers and _ . - /");
        idIssues(t.icon, "The icon", add, "tabIcon");
      }
      var tid = tabId(t);
      if (state.tabs.some(function (x) { return x !== o && tabId(x.tab) === tid; })) add("tab", "Another tab already uses this id.");
      Object.keys(t.tex).forEach(function (k) { if (t.tex[k] && !ID_RE.test(t.tex[k])) add("tex-" + k, "The path isn't valid."); });
      return out;
    }
    var s = o.sections[i];
    if (!PATH_RE.test(s.id)) add("id", "Ids can only have lowercase letters, numbers and _ . - /");
    if (o.sections.some(function (x, j) { return j !== i && x.id === s.id; })) add("id", "Another section already uses this id.");
    else if (state.tabs.some(function (x) { return x !== o && x.sections.some(function (y) { return y.id === s.id; }); })) add("id", "A section of another tab uses this id too, so they share their title.", true);
    if (s.kind === "custom" && !JAVA_PATH_RE.test(s.cls)) add("cls", "This isn't a valid class name.");
    if (s.role === "normal") {
      itemIssues(s.items, add);
      if (o.tab.mode === "existing" && s.place !== "end" && !ID_RE.test(s.target)) add("target", "The other section needs an id.");
    } else {
      if (o.sections.some(function (x, j) { return j < i && x.role === s.role; })) add("role", "Another section already holds these items, so this one isn't used.", true);
      if (s.role === "original" && !(o.tab.mode === "existing" && o.tab.keep)) add("role", "This is only used when adding to an existing tab and keeping its items.", true);
      if (s.role === "other" && !o.tab.showOther) add("role", "Items added by other mods are hidden in the tab's settings, so this isn't used.", true);
    }
    if ((s.kind === "textured" || s.kind === "animated") && s.texMode !== "own" && !ID_RE.test(s.texPath)) add("texPath", "The texture is missing.");
    if (s.kind !== "custom" && s.inIndex && s.icon) { if (!ID_RE.test(s.icon)) add("items", "The index icon isn't a valid id."); else idIssues(s.icon, "The index icon", add, "items"); }
    return out;
  }
  function modErrors() {
    var m = state.mod, out = [];
    if (!/^[a-z][a-z0-9_]{1,63}$/.test(m.id)) out.push("The mod id isn't valid.");
    if (!JAVA_PATH_RE.test(m.pkg)) out.push("The package isn't valid.");
    if (!JAVA_NAME_RE.test(m.cls)) out.push("The class name isn't valid.");
    if (!JAVA_PATH_RE.test(m.items)) out.push("The items class isn't valid.");
    return out;
  }
  function allErrors() {
    var out = modErrors();
    state.tabs.forEach(function (t) {
      for (var i = -1; i < t.sections.length; i++)
        issues(i, t).forEach(function (p) { if (!p.warn) out.push(p.msg + " (" + (i < 0 ? tabName(t.tab) : J.sectionTitle(t.sections[i]) || "Section") + ")"); });
    });
    return out;
  }

  function renderAlerts() {
    var by = {};
    issues(state.selected).forEach(function (p) { (by[p.field] = by[p.field] || []).push(p); });
    Array.prototype.forEach.call(document.querySelectorAll("#editor [data-alert]"), function (slot) {
      var list = by[slot.dataset.alert];
      slot.textContent = "";
      if (!list) return;
      var error = list.some(function (p) { return !p.warn; });
      var msgs = list.map(function (p) { return p.msg; }).filter(function (m, i, a) { return a.indexOf(m) === i; });
      slot.appendChild(el("span", { class: "tip alert " + (error ? "error" : "warn"), tabindex: "0", "aria-label": error ? "Error" : "Warning" },
        ["!", el("span", { class: "tip-text", role: "tooltip" }, [msgs.join("\n\n")])]));
    });
  }

  // ---------------------------------------------------------------------
  // Editor
  // ---------------------------------------------------------------------

  var formEl = document.getElementById("form");
  function renderEditor() {
    var s = state.sections[state.selected];
    formEl.textContent = "";
    formEl.appendChild(el("h2", { text: s ? KINDS[s.kind].label : "Tab" }));
    (s ? sectionEditor(s) : tabEditor()).forEach(function (n) { formEl.appendChild(n); });
    refocus = null;
    renderOutput();
    renderAlerts();
  }

  // ---------------------------------------------------------------------
  // Output
  // ---------------------------------------------------------------------

  var outputEl = document.getElementById("output"), outputText = document.getElementById("output-text"), outputNote = document.getElementById("output-note");
  var outputTab = "java";
  function renderOutput() {
    P.setState(state);
    var r = J.build(state), m = state.mod;
    Array.prototype.forEach.call(outputEl.querySelectorAll("[data-out]"), function (b) {
      b.classList.toggle("on", b.dataset.out === outputTab);
      b.setAttribute("aria-pressed", String(b.dataset.out === outputTab));
      if (b.dataset.out === "textures") b.hidden = !r.files.length;
    });
    if (outputTab === "textures" && !r.files.length) { outputTab = "java"; renderOutput(); return; }
    var usesItems = new RegExp("\\b" + m.items.replace(/[.$]/g, "\\$&") + "\\.").test(r.body);
    outputNote.classList.toggle("warn", outputTab === "java");
    if (outputTab === "java") {
      outputText.textContent = r.java;
      outputNote.replaceChildren.apply(outputNote, withCode("Needs Fancy Tab Sections 7.0 or newer. Call `" + m.cls + ".register(modEventBus);` in your mod's constructor." +
        (usesItems ? " It expects your items in `" + m.items + "`, so import it if it's in another package." : "")));
    } else if (outputTab === "lang") {
      outputText.textContent = JSON.stringify(r.lang, null, 2);
      outputNote.replaceChildren.apply(outputNote, withCode("Add these to `assets/" + m.id + "/lang/en_us.json`."));
    } else {
      outputText.textContent = r.files.map(function (f) { return f.path + "  (" + f.size + ")"; }).join("\n");
      outputNote.textContent = "The textures you need, and their sizes. The ones you chose are included in the zip.";
    }
  }
  Array.prototype.forEach.call(outputEl.querySelectorAll("[data-out]"), function (b) {
    b.addEventListener("click", function () { outputTab = b.dataset.out; renderOutput(); });
  });
  document.getElementById("copy").addEventListener("click", function () {
    var btn = this;
    if (navigator.clipboard) navigator.clipboard.writeText(outputText.textContent).then(function () { flash(btn, "Copied"); });
  });

  // ---------------------------------------------------------------------
  // List of sections
  // ---------------------------------------------------------------------

  var tabList = document.getElementById("tab-list"), listEl = el("ul", { class: "fish-list section-list", "aria-label": "Sections" });
  function tabId(t) {
    var p = J.parseId(t.mode === "existing" ? t.existing : t.path, state.mod.id);
    return p.ns + ":" + p.path;
  }
  function tabName(t) { return t.mode === "existing" ? t.existing || "Existing tab" : t.title || J.pretty(t.path) || "Tab"; }
  function listButton(name, sub, isCurrent, bad, onclick) {
    return el("button", { type: "button", class: "fish-item" + (bad ? " has-error" : ""), "aria-current": String(isCurrent), onclick: onclick },
      [el("span", { class: "name", text: name }), el("span", { class: "sub", text: sub })]);
  }
  function isError(p) { return !p.warn; }
  function pick(i) {
    state.selected = i;
    if (state.sections[i]) { P.setState(state); P.show(state.sections[i]); }
    rerender();
  }
  function pickTab(n) { setTab(state, n); pick(-1); }
  function tabRow(o, n) {
    var t = o.tab, name = tabName(t), open = n === state.current, count = o.sections.length;
    // a closed tab also shows the errors of its sections
    var bad = issues(-1, o).some(isError) || (!open && o.sections.some(function (s, i) { return issues(i, o).some(isError); }));
    var sub = (t.mode === "existing" ? "Existing tab" : "New tab") + (open ? "" : ", " + count + (count === 1 ? " section" : " sections"));
    return el("div", { class: "fish-row" + (open && state.selected < 0 ? " current" : "") }, [
      listButton(name, sub, open && state.selected < 0, bad, function () { pickTab(n); }),
      iconButton("clone", "icon-btn", "Duplicate " + name, function () {
        var copy = clone(o);
        copy.tab.path = freeTabId(t.path);
        // added first, so the new ids can't repeat each other either
        state.tabs.splice(n + 1, 0, copy);
        copy.sections.forEach(function (s) { s.id = freeId(s.id); });
        pickTab(n + 1);
      }),
      state.tabs.length < 2 ? null : iconButton("trash", "icon-btn trash", "Remove " + name, function () {
        if (!confirm("Remove " + name + " and all of its sections?")) return;
        state.tabs.splice(n, 1);
        if (open) { pickTab(Math.min(n, state.tabs.length - 1)); return; }
        setTab(state, n < state.current ? state.current - 1 : state.current);
        rerender();
      })
    ]);
  }
  function renderList() {
    // the sections are under the tab being edited
    tabList.textContent = "";
    state.tabs.forEach(function (o, n) {
      var li = el("li", null, [tabRow(o, n)]);
      if (n === state.current) li.appendChild(listEl);
      tabList.appendChild(li);
    });
    listEl.textContent = "";
    state.sections.forEach(function (s, i) {
      var name = J.sectionTitle(s) || "(no id yet)";
      var row = el("li", { class: "fish-row" + (i === state.selected ? " current" : "") }, [
        listButton(name, KINDS[s.kind].label, i === state.selected, issues(i).some(isError), function () { pick(i); }),
        iconButton("clone", "icon-btn", "Duplicate " + name, function () {
          var copy = clone(s);
          copy.id = freeId(s.id);
          state.sections.splice(i + 1, 0, copy);
          pick(i + 1);
        }),
        iconButton("trash", "icon-btn trash", "Remove " + name, function () {
          if (!confirm("Remove " + name + " from the tab?")) return;
          var current = state.sections[state.selected];
          state.sections.splice(i, 1);
          state.selected = current === s ? Math.min(i, state.sections.length - 1) : state.sections.indexOf(current);
          rerender();
        })
      ]);
      G.makeRowDraggable(listEl, row, i, function (from, to) {
        var current = state.sections[state.selected];
        state.sections.splice(to, 0, state.sections.splice(from, 1)[0]);
        state.selected = state.sections.indexOf(current);
        rerender();
      });
      listEl.appendChild(row);
    });
  }
  function freeId(id) {
    var base = id.replace(/_\d+$/, ""), n = 2, taken = function (x) {
      return state.tabs.some(function (t) { return t.sections.some(function (s) { return s.id === x; }); });
    };
    if (!taken(id)) return id;
    while (taken(base + "_" + n)) n++;
    return base + "_" + n;
  }
  function freeTabId(id) {
    var base = id.replace(/_\d+$/, ""), n = 2, taken = function (x) { return state.tabs.some(function (t) { return t.tab.mode === "new" && t.tab.path === x; }); };
    if (!taken(id)) return id;
    while (taken(base + "_" + n)) n++;
    return base + "_" + n;
  }

  // "+" opens a menu to add another tab, or a section to the current one
  var addBtn = document.getElementById("add-section"), menu = document.getElementById("add-menu");
  menu.appendChild(el("button", { type: "button", onclick: function () {
    closeMenu();
    var t = freshTab();
    t.path = freeTabId(t.path);
    t.title = J.pretty(t.path);
    state.tabs.push({ tab: t, sections: [] });
    pickTab(state.tabs.length - 1);
  } }, [el("span", null, ["New tab", el("small", { text: "Another tab in the same class" })])]));
  KIND_ORDER.forEach(function (k) {
    menu.appendChild(el("button", { type: "button", onclick: function () {
      closeMenu();
      state.sections.push(newSection(k, freeId("my_section")));
      pick(state.sections.length - 1);
    } }, [el("span", null, [KINDS[k].label, el("small", { text: KINDS[k].hint })])]));
  });
  document.body.appendChild(menu); // so the panels can't cover or clip it
  function closeMenu() { menu.hidden = true; addBtn.setAttribute("aria-expanded", "false"); }
  addBtn.addEventListener("click", function (ev) {
    ev.stopPropagation();
    if (!menu.hidden) { closeMenu(); return; }
    menu.hidden = false;
    addBtn.setAttribute("aria-expanded", "true");
    var r = addBtn.getBoundingClientRect();
    menu.style.top = r.bottom + 6 + "px";
    menu.style.left = Math.max(8, Math.min(r.right - menu.offsetWidth, window.innerWidth - menu.offsetWidth - 8)) + "px";
    menu.querySelector("button").focus();
  });
  window.addEventListener("resize", closeMenu);
  document.addEventListener("scroll", function () { if (!menu.hidden) closeMenu(); }, true);
  document.addEventListener("click", function (ev) { if (!menu.hidden && !menu.contains(ev.target)) closeMenu(); });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && !menu.hidden) { closeMenu(); addBtn.focus(); } });

  // ---------------------------------------------------------------------
  // Mod settings, download and start over
  // ---------------------------------------------------------------------

  var statusEl = document.getElementById("status");
  function setStatus(msg, kind, list) {
    statusEl.textContent = msg;
    statusEl.className = "status" + (kind ? " " + kind : "");
    if (list) statusEl.appendChild(el("ul", null, list.map(function (t) { return el("li", { text: t }); })));
  }

  var MOD_FIELDS = { "mod-id": ["id", /^[a-z][a-z0-9_]{1,63}$/], "mod-package": ["pkg", JAVA_PATH_RE], "mod-class": ["cls", JAVA_NAME_RE], "mod-items": ["items", JAVA_PATH_RE] };
  var versionSel = document.getElementById("version");
  J.VERSIONS.forEach(function (v) { versionSel.appendChild(el("option", { value: v, text: v })); });
  versionSel.addEventListener("change", function () { state.mod.version = versionSel.value; rerender(); });
  Object.keys(MOD_FIELDS).forEach(function (id) {
    var input = document.getElementById(id), f = MOD_FIELDS[id];
    input.addEventListener("input", function () {
      state.mod[f[0]] = input.value.trim();
      input.classList.toggle("invalid", !f[1].test(state.mod[f[0]]));
      rerender();
    });
  });
  function renderMod() {
    versionSel.value = state.mod.version;
    Object.keys(MOD_FIELDS).forEach(function (id) {
      var input = document.getElementById(id), f = MOD_FIELDS[id];
      input.value = state.mod[f[0]];
      input.classList.toggle("invalid", !f[1].test(state.mod[f[0]]));
    });
  }

  document.getElementById("download").addEventListener("click", function () {
    if (typeof JSZip === "undefined") { setStatus("JSZip failed to load. Check your connection and reload the page.", "error"); return; }
    var errors = allErrors();
    if (errors.length) { setStatus("Fix these first.", "error", errors); return; }
    var btn = this, r = J.build(state), m = state.mod, zip = new JSZip(), missing = 0;
    zip.file("src/main/java/" + m.pkg.replace(/\./g, "/") + "/" + m.cls + ".java", r.java);
    zip.file("src/main/resources/assets/" + m.id + "/lang/en_us.json", JSON.stringify(r.lang, null, 2));
    r.files.forEach(function (f) {
      if (f.image) zip.file("src/main/resources/" + f.path, f.image.slice(f.image.indexOf(",") + 1), { base64: true });
      else missing++;
    });
    btn.disabled = true;
    zip.generateAsync({ type: "blob", compression: "DEFLATE" }).then(function (blob) {
      var url = URL.createObjectURL(blob), a = el("a", { href: url, download: m.id + "_tab.zip" });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      setStatus("Downloaded " + m.id + "_tab.zip. Add its lang entries to your own file instead of replacing it." +
        (missing ? " You still need to add " + missing + " texture" + (missing === 1 ? "" : "s") + ", listed under Textures." : ""), "ok");
    }).catch(function (err) { setStatus("Could not make the zip. " + err.message, "error"); })
      .then(function () { btn.disabled = false; });
  });

  document.getElementById("clear-all").addEventListener("click", function () {
    if (!confirm("Remove every tab and section? This cannot be undone.")) return;
    var mod = state.mod;
    state = freshState();
    state.mod = mod; // the mod is still the same
    renderMod();
    rerender();
    setStatus("");
  });

  // ---------------------------------------------------------------------
  // Import
  // ---------------------------------------------------------------------

  var importPanel = document.getElementById("import-panel"), importBtn = document.getElementById("import-java");
  var importCode = document.getElementById("import-code"), importLang = document.getElementById("import-lang");
  var importStatus = document.getElementById("import-status");
  function toggleImport(show) {
    importPanel.hidden = !show;
    importBtn.setAttribute("aria-expanded", String(show));
    importStatus.textContent = "";
    if (show) { importPanel.scrollIntoView({ block: "nearest" }); importCode.focus(); }
  }
  function importError(msg) { importStatus.textContent = msg; importStatus.className = "status error"; }
  importBtn.addEventListener("click", function () { toggleImport(importPanel.hidden); });
  document.getElementById("import-cancel").addEventListener("click", function () { toggleImport(false); });

  function readImport() {
    var lang = {};
    if (importLang.value.trim()) {
      try { lang = JSON.parse(importLang.value); } catch (e) { importError("The lang file isn't valid JSON."); return null; }
    }
    return window.FTSImport.parse(importCode.value, { lang: lang, version: state.mod.version, newSection: newSection, freshTab: freshTab, item: item });
  }
  importCode.addEventListener("input", function () { importStatus.textContent = ""; });

  document.getElementById("import-run").addEventListener("click", function () {
    if (!importCode.value.trim()) { importError("Paste your class first."); return; }
    var r = readImport();
    if (!r) return;
    if (!r.tabs.length) { importError("There are no tabs or sections in this code. It has to use FancyTabSections."); return; }
    var fresh = freshState(), same = JSON.stringify(state.tabs) === JSON.stringify(fresh.tabs);
    if (!same && !confirm("Replace everything you have now? This cannot be undone.")) return;

    var old = state;
    state = withDefaults({ mod: Object.assign({}, old.mod, r.mod), tabs: r.tabs.map(function (t) { return { tab: t.tab, sections: t.sections }; }), current: 0, selected: -1 });
    // the class doesn't have the images, so the ones already chosen stay
    if (old.mod.id === state.mod.id) {
      state.tabs.forEach(function (t) {
        old.tabs.forEach(function (x) {
          if (tabId(x.tab) === tabId(t.tab)) t.tab.images = x.tab.images;
          t.sections.forEach(function (s) { x.sections.forEach(function (y) { if (y.id === s.id && y.image) s.image = y.image; }); });
        });
      });
    }
    renderMod();
    rerender();
    importCode.value = importLang.value = "";
    toggleImport(false);
    var n = 0, notes = r.notes, hasCode = false;
    r.tabs.forEach(function (t) { n += t.sections.length; notes = notes.concat(t.notes); hasCode = hasCode || t.hasCode; });
    setStatus("Imported " + (r.tabs.length === 1 ? r.tabs[0].id : r.tabs.length + " tabs") + " with " + n + " section" + (n === 1 ? "." : "s.") +
      (hasCode ? " Parts the generator doesn't have were kept as Java code, and aren't shown in the preview." : ""), "ok", notes.length ? notes : null);
  });

  // ---------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------

  P.attach(document.getElementById("preview"), function (s) { pick(state.sections.indexOf(s)); }, pickTab);
  var scaleSel = document.getElementById("scale");
  scaleSel.addEventListener("change", function () { P.setScale(+scaleSel.value); });

  // The visible height caps the sticky sidebar, like in the other generators
  function updateViewHeight() {
    var scroller = document.querySelector(".content");
    document.documentElement.style.setProperty("--view-h", (scroller ? scroller.clientHeight : window.innerHeight) + "px");
  }
  window.addEventListener("resize", updateViewHeight);
  updateViewHeight();

  renderMod();
  renderList();
  renderEditor();
})();
