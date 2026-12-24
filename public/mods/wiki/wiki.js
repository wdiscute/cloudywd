/*
 * Shared wiki engine, used by every mod's wiki (/mods/<mod>/wiki/).
 * Each wiki's index.html loads its own config.js first (window.WIKI: name, namespace,
 * sidebar pages, All Items sections...), then this file. See starcatcher/wiki/config.js.
 *
 * ARTICLES
 * Every article is a markdown file in /mods/<mod>/wiki/pages/.
 * To add an article:
 *   1. Create pages/<slug>.md  (slug = lowercase-with-dashes, e.g. "star-rods")
 *   2. Add it to "pages" in that wiki's config.js, under the section it belongs to.
 * Article URLs look like /mods/<mod>/wiki/star-rods (the worker serves this wiki's index.html
 * for them). Old #star-rods links still work and are moved to the new address.
 *
 * Inside a .md file you can write:
 *   [Star Rods](star-rods)          link to another article (just the slug)
 *   [Worms](baits/worms)            link to a heading in an article (slug/heading in lowercase-with-dashes)
 *   {{item clear_bobber}}           item icon + name, links to its item page
 *   {{icon clear_bobber}}           just the item's icon, not clickable
 *   {{recipe clear_bobber}}         every recipe that makes the item (own line)
 *   {{items #starcatcher:hooks}}    grid of every item in a tag (own line)
 *   {{items worm cherry_bait}}      grid of specific items (own line)
 *   {{items aquarium}} {{recipe aquarium}}   several on one line sit side by side
 * Item ids without "namespace:" are the mod's own items; vanilla ones need "minecraft:".
 *
 * ITEMS & RECIPES
 * Item names, icons, tags and recipes live in the wiki's data/ folder and are generated
 * from the mod's source (see tools/build-wiki-data.mjs).
 * Every mod item gets its own page automatically: /mods/<mod>/wiki/item/clear_bobber
 * The All Items page is /mods/<mod>/wiki/items
 *
 * LOOK
 * The layout and styles are in /mods/wiki/wiki.css. A wiki changes its colours by
 * setting the --wk-* variables (see the top of wiki.css) in its own index.html.
 */
(function () {
  var W = window.WIKI || {};
  var NAME = W.name || "Wiki";
  var NS = W.ns;
  var BASE = W.base;                  // e.g. "/mods/starcatcher/wiki/"
  var DEFAULT = W.home || "items";    // page shown at the wiki's own address
  var PAGES = W.pages || [];
  var CATEGORIES = W.categories || [];
  var PAGE_TAGS = W.pageTags || [];
  var OBTAIN = W.obtain || {};
  var RELATED = W.related || [];
  var TERMS = W.terms || {};
  var HIDE_USED_IN = W.hideUsedIn || [];

  var OTHER = { id: "other", label: "Other" }; // items in none of the All Items sections
  CATEGORIES.forEach(function (c) {
    c.test = function (t, id) { return t.indexOf(c.tag) >= 0 || !!(c.also && id && c.also.test(id)); };
  });

  // Minecraft's font texture for recipe item counts (see .wk-count in wiki.css)
  document.documentElement.style.setProperty("--wk-font", "url(" + BASE + "data/icons/font/ascii.png)");

  var nav = document.querySelector(".wiki-nav");
  var links = document.querySelector(".wiki-links");
  var toggle = document.querySelector(".wiki-toggle");
  var page = document.querySelector(".wiki-page");
  var scroller = document.querySelector(".content");
  // the sidebar's sticky height follows the scroll area, like the generators
  function syncHeight() {
    document.documentElement.style.setProperty("--view-h", scroller.clientHeight + "px");
  }
  window.addEventListener("resize", syncHeight);
  syncHeight();
  var search = document.querySelector(".wiki-search input");
  var results = document.querySelector(".wiki-results");

  var ITEMS = {}, RECIPES = [], TAGS = {}, MADE_BY = {}, USED_IN = {};

  /* ---------------- small helpers ---------------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function fullId(id) { return id.indexOf(":") >= 0 ? id : NS + ":" + id; }
  function shortId(id) { return id.indexOf(NS + ":") === 0 ? id.slice(NS.length + 1) : id; }
  function itemName(id) { return ITEMS[id] ? ITEMS[id].name : pretty(id); }
  function pretty(id) {
    return id.split(":").pop().split("/").pop().split("_").map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(" ");
  }
  // W.extraItems: items from other mods bundled with this one, treated like the mod's own
  // (own page, listed on All Items), e.g. the selling bin from wd's Selling Bin
  function isOwnItem(id) { return id.indexOf(NS + ":") === 0 || (W.extraItems || []).indexOf(id) >= 0; }
  function isModItem(id) { return isOwnItem(id) && ITEMS[id]; }
  // Address of a wiki page ("baits", "baits/worms", "item/worm"). The home page is the wiki's own address.
  function wl(slug) { return slug === DEFAULT ? BASE : BASE + slug; }
  function itemHref(id) { return wl("item/" + shortId(id)); }
  function findPage(slug) {
    for (var i = 0; i < PAGES.length; i++)
      for (var j = 0; j < PAGES[i].pages.length; j++)
        if (PAGES[i].pages[j].slug === slug) return PAGES[i].pages[j];
    return null;
  }
  // Position of the item's type in CATEGORIES (items with no type go last).
  // Categories with "hidden" aren't All Items sections (they only give items their rarity).
  function typeOrder(id) {
    var t = (ITEMS[id] && ITEMS[id].tags) || [];
    for (var i = 0; i < CATEGORIES.length; i++) if (!CATEGORIES[i].hidden && CATEGORIES[i].test(t, id)) return i;
    return CATEGORIES.length;
  }
  // Every mod item, in All Items order (by section, then by name)
  var ITEM_LIST = null;
  function itemList() {
    if (!ITEM_LIST) ITEM_LIST = Object.keys(ITEMS).filter(isOwnItem)
      .sort(function (a, b) { return typeOrder(a) - typeOrder(b) || itemName(a).localeCompare(itemName(b)) || rarityRank(a) - rarityRank(b); });
    return ITEM_LIST;
  }
  // Items with the same name (one dish in every rarity) go from common to legendary
  function rarityRank(id) { var r = rarityOf(id); return r ? CATEGORIES.indexOf(r) : -1; }
  // The fish rarity section an item belongs to, or null if it isn't a catchable fish
  function rarityOf(id) {
    var t = (ITEMS[id] && ITEMS[id].tags) || [];
    for (var i = 0; i < CATEGORIES.length; i++) if (CATEGORIES[i].rarity && CATEGORIES[i].test(t)) return CATEGORIES[i];
    return null;
  }

  // Item icon (16x16 pixel art, or the first frame of an animated texture).
  // Items with a 3D model start with their flat texture and get swapped for
  // a rendered picture by hydrate() (see models.js).
  var RENDERED = {}; // id -> data URL of the 3D render
  function icon(id, cls) {
    var it = ITEMS[id];
    if (RENDERED[id])
      return '<span class="wk-icon r3d ' + (cls || "") + '" style="background-image:url(' + RENDERED[id] + ')"></span>';
    var model = it && it.model ? ' data-model="' + esc(id) + '"' : "";
    if (it && it.icon)
      return '<span class="wk-icon ' + (cls || "") + '"' + model + ' style="background-image:url(' + BASE + "data/icons/" + it.icon + ')"></span>';
    return '<span class="wk-icon none ' + (cls || "") + '"' + model + ">" + esc(itemName(id).charAt(0)) + "</span>";
  }
  function hydrate(root) {
    if (!window.WikiModels) return;
    root.querySelectorAll(".wk-icon[data-model]").forEach(function (el) {
      var id = el.getAttribute("data-model");
      el.removeAttribute("data-model");
      WikiModels.icon(id).then(function (url) {
        RENDERED[id] = url;
        el.style.backgroundImage = "url(" + url + ")";
        el.classList.add("r3d");
        el.classList.remove("none");
        el.textContent = "";
      }).catch(function () {});
    });
  }
  // Where clicking an item goes: mod items open their wiki page, vanilla items
  // open their page on the Minecraft Wiki in a new tab. Returns {href, external} or null.
  function itemLink(id) {
    if (isModItem(id)) return { href: itemHref(id), external: false };
    // W.itemLinks: items of another mod with its own wiki here, e.g. { starcatcher: "/mods/starcatcher/wiki/item/" }
    var ns = id.split(":")[0];
    if (W.itemLinks && W.itemLinks[ns] && ITEMS[id]) return { href: W.itemLinks[ns] + id.slice(ns.length + 1), external: false };
    if (id.indexOf("minecraft:") === 0)
      return { href: "https://minecraft.wiki/w/" + encodeURIComponent(itemName(id).replace(/ /g, "_")), external: true };
    return null;
  }
  function linkAttrs(id) {
    var l = itemLink(id);
    if (!l) return "";
    return ' href="' + esc(l.href) + '"' + (l.external ? ' target="_blank" rel="noopener"' : "");
  }
  // Icon + name, linked (see itemLink)
  function chip(id) {
    var inner = icon(id) + "<span>" + esc(itemName(id)) + "</span>";
    var link = linkAttrs(id);
    return link
      ? '<a class="wk-chip"' + link + ">" + inner + "</a>"
      : '<span class="wk-chip">' + inner + "</span>";
  }
  // Just the icon, not clickable (the item's name shows on hover)
  function plainIcon(id) {
    return '<span class="wk-plain-icon" title="' + esc(itemName(id)) + '">' + icon(id) + "</span>";
  }
  // Grid of item cards
  // withRarity: show the item's rarity under its name (All Items and See also, when config.js sets cardRarity)
  function grid(ids, withRarity) {
    if (!ids.length) return '<p class="wk-empty">No items.</p>';
    return '<div class="wk-grid">' + ids.map(function (id) {
      var r = withRarity && rarityOf(id);
      var inner = icon(id, "big") + '<span class="wk-card-name">' + esc(itemName(id)) + "</span>" +
        (r ? '<span class="wk-card-rarity wk-desc-' + r.id + '">' + esc(r.rarity) + "</span>" : "");
      var link = linkAttrs(id);
      return link
        ? '<a class="wk-card"' + link + ">" + inner + "</a>"
        : '<span class="wk-card">' + inner + "</span>";
    }).join("") + "</div>";
  }

  /* ---------------- recipes ---------------- */
  // An ingredient can be {item}, {tag} or a list of them: returns the item ids it accepts
  function options(ing) {
    if (!ing) return [];
    if (Array.isArray(ing)) return ing.reduce(function (a, x) { return a.concat(options(x)); }, []);
    // 1.21.2+ recipes write ingredients as plain strings, "#tag" for a tag
    if (typeof ing === "string") return ing.charAt(0) === "#" ? TAGS[ing.slice(1)] || [] : [ing];
    if (ing.item) return [ing.item];
    if (ing.tag) return TAGS[ing.tag] || [];
    return [];
  }
  function tagOf(ing) {
    if (!ing) return null;
    if (Array.isArray(ing)) return ing.length === 1 ? tagOf(ing[0]) : null;
    if (typeof ing === "string") return ing.charAt(0) === "#" ? ing.slice(1) : null;
    return ing.tag || null;
  }
  // One recipe slot. Ingredients that accept several items cycle through them.
  // A number drawn with Minecraft's own font (data/icons/font/ascii.png, 8px glyph cells):
  // each digit is one <i>, showing its glyph from the texture (see .wk-count in wiki.css)
  function pixelNumber(n) {
    return '<span class="wk-count" aria-label="' + n + '">' + String(n).split("").map(function (d) {
      return '<i style="--g:' + d + '"></i>';
    }).join("") + "</span>";
  }
  // One recipe slot. Hovering shows a Minecraft-style tooltip (see the tooltip code below);
  // data-item is the item it shows, data-tag the tag it accepts (if any).
  function slot(ing, count) {
    var opts = options(ing);
    if (!opts.length) return '<span class="wk-slot"></span>';
    var tag = tagOf(ing);
    var cycle = opts.length > 1 ? ' data-cycle="' + esc(JSON.stringify(opts)) + '" data-i="0"' : "";
    var n = count > 1 ? pixelNumber(count) : "";
    var tagMark = tag ? '<span class="wk-tag">#</span>' : "";
    var tagAttr = tag ? ' data-tag="' + esc(tag) + '"' : "";
    if (ing.name) tagAttr += ' data-name="' + esc(ing.name) + '"'; // e.g. "Water Bottle" for a potion with water
    var inner = icon(opts[0]) + n + tagMark;
    var href = linkAttrs(opts[0]);
    return "<a class=\"wk-slot\"" + href + ' data-item="' + esc(opts[0]) + '"' + tagAttr + cycle + ">" + inner + "</a>";
  }
  var LABELS = {
    "minecraft:crafting_shaped": "Crafting Table",
    "minecraft:crafting_shapeless": "Crafting Table (shapeless)",
    "minecraft:smelting": "Furnace",
    "minecraft:blasting": "Blast Furnace",
    "minecraft:smoking": "Smoker",
    "minecraft:campfire_cooking": "Campfire",
    "minecraft:stonecutting": "Stonecutter"
  };
  for (var lk in W.recipeLabels || {}) LABELS[lk] = W.recipeLabels[lk];
  // Processing time in the mod's words: "2 hours", "1 day", "1d 4h" (24 in-game hours = 1 day)
  function hoursText(h) {
    var d = Math.floor(h / 24), r = h % 24;
    if (d && r) return d + "d " + r + "h";
    if (d) return d + (d === 1 ? " day" : " days");
    return h + (h === 1 ? " hour" : " hours");
  }
  // Identical entries side by side become one slot with a count: [{v, n}]
  function grouped(list) {
    var out = [];
    list.forEach(function (v) {
      var key = JSON.stringify(v);
      for (var i = 0; i < out.length; i++) if (out[i].key === key) { out[i].n++; return; }
      out.push({ key: key, v: v, n: 1 });
    });
    return out;
  }
  // Artisan Machines chanced results, one entry per item: [{id, count, chance}].
  // An entry is {stacks: stack or [stacks], chance (default 1), stop_on_success}; older packs use {stack, chance}.
  // When an entry with stop_on_success rolls, the entries after it aren't rolled, so their chance
  // is how likely they are to be reached times their own (same as the mod's JEI tooltip).
  function chancedOutputs(list) {
    var out = [], reach = 1;
    (list || []).forEach(function (c) {
      var chance = typeof c.chance === "number" ? c.chance : 1;
      var stacks = c.stacks || c.stack || [];
      if (!Array.isArray(stacks)) stacks = [stacks];
      stacks.forEach(function (s) { if (s && s.identifier) out.push({ id: s.identifier, count: s.count || 1, chance: reach * chance }); });
      if (c.stop_on_success) reach *= 1 - chance;
    });
    return out;
  }
  // Machine recipes (Artisan Machines): ingredients -> machine + time -> results, each with a chance.
  // The machine is the recipe type (artisan_machines:loom is made in the Loom).
  // "required_upgrades": the machine needs one of these upgrades in it.
  function machineRecipeHtml(r) {
    var ins = grouped(r.ingredients || []).map(function (g) { return slot(g.v, g.n); });
    var outs = grouped(chancedOutputs(r.chanced_results)).map(function (g) {
      var c = g.v;
      return '<span class="wk-out-slot">' + slot({ item: c.id }, c.count * g.n) +
        (c.chance < 1 ? '<span class="wk-chance">' + Math.round(c.chance * 1000) / 10 + "%</span>" : "") + "</span>";
    });
    var machine = ITEMS[r.type] ? '<a class="wk-machine"' + linkAttrs(r.type) + ' title="' + esc(itemName(r.type)) + '">' + icon(r.type) + "</a>" : "";
    var req = (r.required_upgrades || []).map(function (u) { return options(u).map(chip).join(" or "); });
    // "modifiers": what the machine has while this recipe runs, named from their type ("artisan_machines:multiply_output" -> "Multiply output"),
    // with a conditional's own modifiers after it ("Conditional (Pause)")
    function modifierName(u) {
      var name = String(u.type || "").split(":").pop().replace(/_/g, " ");
      name = name.charAt(0).toUpperCase() + name.slice(1);
      if (Array.isArray(u.modifiers) && u.modifiers.length) name += " (" + u.modifiers.map(modifierName).join(", ") + ")";
      return name;
    }
    var fx = (r.modifiers || []).map(function (u) { return "<code>" + esc(modifierName(u)) + "</code>"; });
    return '<div class="wk-recipe machine">' +
      '<div class="wk-recipe-body">' +
        '<div class="wk-in">' + ins.join("") + "</div>" +
        '<span class="wk-process">' + machine + '<span class="wk-arrow" aria-hidden="true">&#10140;</span>' +
          '<span class="wk-time">' + hoursText(r.processing_hours || 0) + "</span></span>" +
        '<div class="wk-out">' + outs.join("") + "</div>" +
      "</div>" +
      (req.length ? '<p class="wk-requires">Needs upgrade: ' + req.join(", ") + "</p>" : "") +
      (fx.length ? '<p class="wk-requires">Modifiers while working: ' + fx.join(", ") + "</p>" : "") +
      "</div>";
  }
  function recipeHtml(r) {
    if (r.chanced_results) return machineRecipeHtml(r);
    var type = r.type, cells = [], kind = "grid";
    if (type === "minecraft:crafting_shaped" || (r.pattern && r.key)) { // mods' own shaped types too
      var pat = r.pattern || [];
      for (var y = 0; y < 3; y++) for (var x = 0; x < 3; x++) {
        var ch = (pat[y] || "").charAt(x);
        cells.push(ch && ch !== " " ? r.key[ch] : null);
      }
    } else if (r.ingredients) {
      cells = r.ingredients.slice(0, 9);
      while (cells.length < 9) cells.push(null);
    } else if (r.box && r.dye) { // Starcatcher's tackle box dyeing (shapeless box + dye)
      cells = [r.box, r.dye];
      while (cells.length < 9) cells.push(null);
    } else if (r.ingredient) {
      kind = "cook"; cells = [r.ingredient];
    } else if (r.template || r.base || r.rod) {
      kind = "smith"; cells = [r.template, r.rod || r.base, r.material || r.addition];
    } else {
      kind = "smith"; cells = [];
      for (var k in r) if (k !== "result" && r[k] && typeof r[k] === "object" && (r[k].item || r[k].tag)) cells.push(r[k]);
    }
    // W.recipeLabels: what the recipe is made in, shown above it (e.g. "Cooking Pot")
    var label = W.recipeLabels && W.recipeLabels[type];
    var arrow = '<span class="wk-arrow" aria-hidden="true">' + (kind === "cook" && !label ? "&#128293;" : "&#10140;") + "</span>";
    // "tool": something used but not used up (Farmer's Delight's cutting board knife), shown on the arrow
    if (r.tool) arrow = '<span class="wk-process">' + slot(r.tool) + arrow + "</span>";
    return '<div class="wk-recipe ' + kind + (Array.isArray(r.result) ? " multi" : "") + '">' +
      (label ? '<div class="wk-recipe-label">' + esc(label) + "</div>" : "") +
      '<div class="wk-recipe-body">' +
        '<div class="wk-in">' + cells.map(function (c) { return slot(c); }).join("") + "</div>" + arrow +
        '<div class="wk-out">' + resultList(r).map(function (o) { return slot(o.tag ? { tag: o.tag } : { item: o.id }, o.count); }).join("") + "</div>" +
      "</div></div>";
  }
  // What a recipe makes: [{id, count}] or [{tag, count}] for "any of this tag". "result" is one
  // stack, or a list of them (Farmer's Delight's cutting board: [{item: {id, count}}])
  function resultList(r) {
    var list = Array.isArray(r.result) ? r.result.map(function (x) { return x.item || x; }) : [r.result || {}];
    return list.map(function (x) { return x.tag ? { tag: x.tag, count: x.count } : { id: x.id || x.item, count: x.count }; })
      .filter(function (x) { return x.id || x.tag; });
  }
  function recipesFor(id) {
    var list = MADE_BY[id] || [];
    if (!list.length) return '<p class="wk-empty">No recipe for ' + esc(itemName(id)) + ".</p>";
    return '<div class="wk-recipes">' + list.map(recipeHtml).join("") + "</div>";
  }

  // Ingredient slots that accept several items show each one in turn
  setInterval(function () {
    page.querySelectorAll(".wk-slot[data-cycle]").forEach(function (el) {
      var opts = JSON.parse(el.getAttribute("data-cycle"));
      var i = (+el.getAttribute("data-i") + 1) % opts.length;
      el.setAttribute("data-i", i);
      var old = el.querySelector(".wk-icon");
      var tmp = document.createElement("span");
      tmp.innerHTML = icon(opts[i]);
      old.replaceWith(tmp.firstChild);
      hydrate(el);
      el.setAttribute("data-item", opts[i]);
      if (el === tipFor) showTip(el); // keep an open tooltip in step with the item shown
      var l = itemLink(opts[i]);
      if (l) el.setAttribute("href", l.href); else el.removeAttribute("href");
      if (l && l.external) { el.target = "_blank"; el.rel = "noopener"; } else { el.removeAttribute("target"); el.removeAttribute("rel"); }
    });
  }, 1200);

  /* ---------------- recipe slot tooltips ----------------
   * Minecraft-style tooltip that follows the cursor: item name (in its rarity colour for
   * fish) and what the slot accepts if it's a tag. */
  var tip = document.createElement("div");
  tip.className = "wk-tooltip";
  tip.hidden = true;
  document.body.appendChild(tip);
  var tipFor = null;
  function showTip(el) {
    if (el.classList.contains("wk-term")) { // a game term (see TERMS)
      var t = TERMS[el.getAttribute("data-term")];
      tip.innerHTML = '<div class="wk-tip-name">' + esc(t.name) + '</div><div class="wk-tip-line">' + esc(t.text) + "</div>";
      tip.hidden = false;
      tipFor = el;
      return;
    }
    if (el.hasAttribute("data-tip")) { // plain text, with an optional title
      var title = el.getAttribute("data-tip-name");
      tip.innerHTML = (title ? '<div class="wk-tip-name">' + esc(title) + "</div>" : "") + '<div class="wk-tip-line">' + esc(el.getAttribute("data-tip")) + "</div>";
      tip.hidden = false;
      tipFor = el;
      return;
    }
    var id = el.getAttribute("data-item"), tag = el.getAttribute("data-tag");
    var r = rarityOf(id);
    tip.innerHTML = '<div class="wk-tip-name' + (r ? " wk-desc-" + r.id : "") + '">' + esc(el.getAttribute("data-name") || itemName(id)) + "</div>" +
      (tag ? '<div class="wk-tip-line">Accepts any ' + esc(pretty(tag).replace(/\bFishes\b/g, "Fish")) + "</div>" : ""); // "fish" is its own plural
    tip.hidden = false;
    tipFor = el;
  }
  function moveTip(e) {
    var pad = 22, w = tip.offsetWidth, h = tip.offsetHeight; // pad: gap to the right of the cursor
    var x = e.clientX + pad, y = e.clientY - h / 2;         // vertically centred on the cursor
    if (x + w > innerWidth - 4) x = e.clientX - pad - w; // flip to the left near the edge
    tip.style.left = Math.max(4, x) + "px";
    tip.style.top = Math.max(4, Math.min(y, innerHeight - h - 4)) + "px";
  }
  page.addEventListener("mouseover", function (e) {
    var el = e.target.closest(".wk-slot[data-item], .wk-term, [data-tip]");
    if (el && el !== tipFor) showTip(el);
    if (el) moveTip(e);
  });
  page.addEventListener("mousemove", function (e) { if (tipFor) moveTip(e); });
  page.addEventListener("mouseout", function (e) {
    if (tipFor && !(e.relatedTarget && tipFor.contains(e.relatedTarget))) { tip.hidden = true; tipFor = null; }
  });
  window.addEventListener("wikiroute", function () { tip.hidden = true; tipFor = null; });

  /* ---------------- game terms ----------------
   * Wherever a page mentions one of the wiki's "terms" (config.js), it gets a dotted
   * underline and the tooltip above explains it. */
  function markTerms(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { // not inside links, headings, code or an already marked term
        return n.parentNode.closest("a, h1, h2, h3, code, .wk-term, .wk-tooltip") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (n) {
      Object.keys(TERMS).forEach(function (key) {
        var re = TERMS[key].match;
        if (!n.parentNode || !re.test(n.nodeValue)) return;
        re.lastIndex = 0;
        var span = document.createElement("span");
        span.innerHTML = esc(n.nodeValue).replace(re, function (m) { return '<span class="wk-term" data-term="' + key + '">' + m + "</span>"; });
        while (span.firstChild) n.parentNode.insertBefore(span.firstChild, n);
        n.parentNode.removeChild(n);
      });
    });
  }

  // A note that links to an article ("... Learn more in [Tackle Boxes](tackle-boxes).") as a card
  // pointing to that article, with the rest of the note as its text. W.guideCards: item ids that
  // get the card (true for every item). Returns "" when the item doesn't get one.
  var BOOK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/>' +
    '<path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M8 7h8M8 11h6"/></svg>';
  function guideCard(id, note, noteHtml) {
    var on = W.guideCards;
    if (!(on === true || (Array.isArray(on) && on.indexOf(id) >= 0))) return "";
    var link = /\[([^\]]+)\]\(([a-z0-9-]+)\)/.exec(note);
    if (!link) return "";
    // the sentence holding the link is left out of the card's text
    var text = note.replace(/\s*[^.!?]*\[[^\]]+\]\([a-z0-9-]+\)[^.!?]*[.!?]?/, "").trim();
    return '<div class="wk-guide">' +
      '<span class="wk-guide-icon">' + BOOK_SVG + "</span>" +
      '<div class="wk-guide-body">' +
        '<span class="wk-guide-kicker">Related page</span>' +
        '<a class="wk-guide-title" href="' + wl(link[2]) + '">' + esc(link[1]) + "</a>" +
        (text ? '<p class="wk-guide-text">' + noteHtml(text) + "</p>" : "") +
      "</div>" +
      '<span class="wk-guide-go" aria-hidden="true">Read more<span class="wk-guide-arrow">&rarr;</span></span>' +
    "</div>";
  }

  // {{item id}} inside a piece of HTML -> clickable item
  function itemTags(html) {
    return String(html).replace(/\{\{\s*item\s+([^}]+?)\s*\}\}/g, function (all, arg) { return chip(fullId(arg)); });
  }

  /* ---------------- {{ }} tags in markdown ---------------- */
  // {{recipe}} and {{items}} make blocks. Several of them on one line sit side by side.
  function expandTags(md) {
    var TAG = /\{\{\s*(item|icon|recipe|items)\s+([^}]+?)\s*\}\}/g;
    var block = function (kind, arg) {
      if (kind === "recipe") return '<div class="wk-block">' + recipesFor(fullId(arg)) + "</div>";
      var ids = arg.charAt(0) === "#"
        ? (TAGS[arg.slice(1)] || []).filter(function (i) { return ITEMS[i]; })
        : arg.split(/\s+/).map(fullId);
      return '<div class="wk-block">' + grid(ids) + "</div>";
    };
    return md.split("\n").map(function (line) {
      var blocks = line.match(/\{\{\s*(recipe|items)\s/g);
      if (blocks && blocks.length > 1 && !line.replace(TAG, "").trim()) {
        var row = [];
        line.replace(TAG, function (all, kind, arg) { row.push(block(kind, arg)); });
        return '\n<div class="wk-row">' + row.join("") + "</div>\n";
      }
      return line.replace(TAG, function (all, kind, arg) {
        if (kind === "icon") return plainIcon(fullId(arg));
        return kind === "item" ? chip(fullId(arg)) : "\n" + block(kind, arg) + "\n";
      });
    }).join("\n");
  }

  /* ---------------- pages ---------------- */
  // icon: the tab icon for this page (item pages use the item's sprite, the rest the site's)
  function setPage(html, title, icon) {
    page.innerHTML = html;
    document.title = title + " – " + NAME;
    document.querySelector('link[rel="icon"]').href = icon || "/cloud.ico";
    page.classList.remove("loading");
    scroller.scrollTop = 0;
    hydrate(page);
    markTerms(page);
  }

  // Links like [text](some-slug) become wiki links (/mods/<mod>/wiki/some-slug),
  // and images like images/x.png load from the wiki's folder whatever the page's address
  function fixLinks() {
    page.querySelectorAll("img[src]").forEach(function (img) {
      var src = img.getAttribute("src");
      if (!/^(\/|[a-z]+:)/i.test(src)) img.setAttribute("src", BASE + src);
    });
    page.querySelectorAll("a[href]").forEach(function (a) {
      var href = a.getAttribute("href");
      if (/^[a-z0-9-]+(\/[a-z0-9-]+)?$/i.test(href)) a.setAttribute("href", wl(href)); // also slug/section
      else if (/^https?:/i.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
    });
  }

  // Headings get ids from their text ("Worms" -> "worms", "Ground & Decorations" ->
  // "ground-decorations"), so [text](baits/worms) links straight to a section.
  function headingId(text) { return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

  function showArticle(info, section) {
    page.classList.add("loading");
    fetch(BASE + "pages/" + info.slug + ".md")
      .then(function (r) { if (!r.ok) throw 0; return r.text(); })
      .then(function (md) {
        setPage(marked.parse(expandTags(md)), info.title);
        page.querySelectorAll("h2, h3").forEach(function (h) { h.id = headingId(h.textContent); });
        fixLinks();
        var target = section && document.getElementById(section);
        if (target) scroller.scrollTop += target.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 16;
      })
      .catch(notFound);
  }

  // One trophy milestone in words, e.g. {rarity:"legendary", count:2, type:"unique"}
  // -> "Catch 2 different Legendary fish". Works like the mod's RarityCountRestriction:
  // rarity "none" = any fish, "golden" = fish caught golden (each species counts once);
  // type "total" = every catch counts, "unique" = different fish, "all" = every fish in the guide.
  function trophyGoal(g) {
    var word = function (r) { return '<span class="wk-desc-' + r + '">' + pretty(r) + "</span>"; };
    var n = '<strong>' + g.count.toLocaleString("en") + "</strong>";
    if (g.rarity === "golden")
      return g.type === "all" ? "Catch a " + word("golden") + " version of every fish in the guide"
        : "Catch a " + word("golden") + " version of " + n + " different fish";
    var kind = g.rarity === "none" ? "fish" : word(g.rarity) + " fish";
    if (g.type === "all") return "Catch every " + kind;
    return "Catch " + n + (g.type === "unique" ? " different " : " ") + kind;
  }

  // Where and when a fish bites (it.where, from the mod's fish datagen), as a table:
  // one row per kind (Dimension, Biome, Fluid, Elevation, Time, Weather, Light, Season, Structure, Bait)
  var WHERE_LABELS = { Fluid: "Fished in", Time: "Time of day", Mod: "Needs mod" };
  function whereTable(rows) {
    var kinds = [], byKind = {};
    rows.forEach(function (r) {
      if (!byKind[r.kind]) { byKind[r.kind] = []; kinds.push(r.kind); }
      var v = r.html != null ? r.html // already-built cell (trophy milestones, treasure fish)
        : r.item ? '<span class="wk-where-pre">' + esc(r.text) + "</span> " + chip(r.item) : esc(r.text);
      if (r.kind === "Mod") v += ' <span class="wk-where-note">(only with it installed)</span>';
      if (r.note) v += ' <span class="wk-where-note">' + esc(r.note) + "</span>";
      byKind[r.kind].push(v);
    });
    return '<table class="wk-where"><tbody>' + kinds.map(function (k) {
      return "<tr><th>" + esc(WHERE_LABELS[k] || k) + "</th><td>" + byKind[k].join("<br>") + "</td></tr>";
    }).join("") + "</tbody></table>";
  }

  // Names that differ from the texture. The mod calls normal and thin ones green (SplitSweetSpotsModifier.isGreen)
  var SPOT_NAMES = { normal: "green", thin: "thin green", tnt: "TNT" };
  // What each type of sweet-spot does (registry/sweetspotbehaviour in the mod)
  var SPOT_TEXT = {
    tnt: "Explodes when hit, costing you progress",
    sculk: "Brings in the darkness when hit",
    glowing: "Clears some of the darkness when hit",
    freeze: "Freezes your handle for a moment when hit",
    dripstone: "Falls off for good if you miss",
    deepslate: "Crumbles for good if it's left alone for too long",
    mirage: "Not real, they fade away as your handle gets close",
    leaf: "Go away once hit",
    mushroom: "Do nothing, they just get in the way",
    cloud: "Costs you progress when hit, press the key between them instead"
  };
  // A sweet-spot's name, from its type or texture: "end_crab_leg" -> "crab leg", "cloud_1" -> "cloud"
  function spotName(s) {
    if (s.type === "mirage") return "mirage";
    return SPOT_NAMES[s.name] || pretty(s.name).toLowerCase().replace(/ \d+$/, "").replace(/^\w+ crab /, "crab ");
  }
  // A fish's minigame (it.minigame, from the mod's fish files): a line per kind of sweet-spot, its numbers as tiles,
  // then its gimmicks. When sweet-spots give different amounts of progress, each line shows its own.
  // The game runs 20 ticks a second: sweet-spots fade by "vanishing" every tick,
  // and the fish pulls away by "decay" every 5 ticks.
  function minigameHtml(m) {
    var num = function (n) { return String(Math.round(n * 10) / 10); };
    // hovering a part explains it
    var tipAttrs = function (name, text) { return ' data-tip-name="' + esc(name) + '" data-tip="' + esc(text) + '"'; };
    var signed = function (n) { return n < 0 ? "&minus;" + -n : "+" + n; };
    var rewards = m.spots.filter(function (s) { return s.type !== "mirage" && s.type !== "mushroom"; }).map(function (s) { return s.reward; })
      .filter(function (r, i, a) { return a.indexOf(r) === i; });
    var spots = m.spots.map(function (s) {
      var about = s.type === "mirage" ? "A trick of the light. Pressing the key on one counts as a miss."
        : s.type === "tnt" ? "Avoid these, hitting one sets you back."
        : s.type === "cloud" ? "This minigame is backwards. Avoid the clouds, and press the key when the handle isn't over one."
        : s.type === "mushroom" ? "Hitting one gives nothing, but it doesn't count as a miss either."
        : s.type === "leaf" ? "A bonus sweet-spot. Hit the key while the handle is over it to reel the fish in."
        : !s.reward ? "Hit the key while the handle is over one. It doesn't reel the fish in, but it still helps."
        : "Hit the key while the handle is over one to reel the fish in. It then moves to another spot on the wheel.";
      about += (s.vanishing ? " Vanishing ones turn invisible, and show up again when you hit them or miss." : "") + (s.moving ? " Moving ones slide around the wheel." : "");
      var ownReward = (rewards.length > 1 || s.reward < 0) && s.reward;
      if (ownReward) about += " Each hit " + (s.reward < 0 ? "costs" : "gives") + " you " + Math.abs(s.reward) + " progress.";
      var kind = (s.vanishing ? "vanishing " : "") + (s.moving ? "moving " : "") + spotName(s) + " ";
      var lines = [];
      if (s.vanishing) lines.push("Fades out in " + num(1 / s.vanishing / 20) + " seconds, but can still be hit");
      if (s.random) lines.push("Appear at random");
      if (SPOT_TEXT[s.type]) lines.push(SPOT_TEXT[s.type]);
      return '<div class="wk-mg-spot"' + tipAttrs("Sweet-spots", about) + '><span class="wk-mg-icon" style="background-image:url(\'' + BASE + "data/icons/spots/" + s.name + '.png\')"></span>' +
        "<div><strong>" + (s.random ? esc(kind.charAt(0).toUpperCase() + kind.slice(1)) : s.count + " " + esc(kind)) +
        "sweet-spot" + (s.random || s.count > 1 ? "s" : "") + "</strong>" + lines.map(function (l) { return "<span>" + l + "</span>"; }).join("") + "</div>" +
        (ownReward ? "<b>" + signed(s.reward) + "</b>" : "") + "</div>";
    }).join("");
    if (!m.spots.length) spots = '<div class="wk-mg-spot"><div><strong>No sweet-spots</strong>' +
      '<span>Find out why in the <a href="' + wl("faq/why-doesn-t-this-fish-have-any-sweet-spots") + '">FAQ</a></span></div></div>';
    var stats = [
      ["Fish HP", m.hp, "How much progress you need to land the fish. You start with 20, and it gets away if you run out."],
      ["Per miss", signed(-m.penalty), "Progress you " + (m.penalty < 0 ? "gain" : "lose") + " for pressing the key outside a sweet-spot. Missing also costs you the perfect catch."],
      ["Per second", m.decay ? "&minus;" + num(m.decay * 4) : "0", m.decay ? "The fish keeps pulling away, so you slowly lose progress over time." : "This fish doesn't pull away, so you can take your time."],
      ["Handle speed", m.speed, "How fast the handle spins. At this speed it goes around once every " + num(360 / m.speed / 20) + " seconds."]
    ];
    if (rewards.length === 1 && rewards[0] > 0) stats.splice(1, 0, ["Per hit", signed(rewards[0]), "Progress you gain for hitting a sweet-spot."]);
    var gimmicks = (m.gimmicks || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
    return '<div class="wk-mg"><div class="wk-mg-spots">' + spots + '</div><div class="wk-mg-stats">' + stats.map(function (r) {
      return "<div" + tipAttrs(r[0], r[2]) + "><b>" + r[1] + "</b>" + r[0] + "</div>";
    }).join("") + "</div>" + (gimmicks ? '<ul class="wk-mods">' + gimmicks + "</ul>" : "") + "</div>";
  }

  // A rare catch's conditions (it.rareCatch.where, plain sentences like "Biome: Forest")
  // as rows for whereTable, so they look like a fish's table
  function rareCatchRows(list) {
    return list.map(function (w) {
      var m;
      if ((m = w.match(/^([A-Za-z ]+):\s*(.+)$/))) return { kind: m[1], text: m[2] };
      if ((m = w.match(/^In the (.+)$/))) return { kind: "Dimension", text: m[1] };
      if ((m = w.match(/^Fishing in (.+)$/))) return { kind: "Fluid", text: m[1][0].toUpperCase() + m[1].slice(1) };
      if ((m = w.match(/^Using (.+)$/))) return { kind: "Bait", text: m[1] };
      if ((m = w.match(/^Near an? (.+)$/))) return { kind: "Structure", text: m[1][0].toUpperCase() + m[1].slice(1) };
      if (/^(Above|Below) Y/.test(w)) return { kind: "Elevation", text: w };
      if (/rain|thunder|clear/i.test(w)) return { kind: "Weather", text: w };
      return { kind: "Needs", text: w };
    });
  }

  function pageTitle(slug) {
    for (var i = 0; i < PAGES.length; i++)
      for (var j = 0; j < PAGES[i].pages.length; j++)
        if (PAGES[i].pages[j].slug === slug) return PAGES[i].pages[j].title;
    return slug;
  }

  function showItem(id) {
    var it = ITEMS[id];
    if (!it) return notFound();
    var badges = [];
    var rarity = rarityOf(id);
    // Rarity pill: links to that rarity's section on the All Items page
    // (a hidden rarity has no section of its own: the pill goes to the item's section)
    var raritySection = rarity && rarity.hidden ? (CATEGORIES[typeOrder(id)] || OTHER).id : rarity && rarity.id;
    if (rarity) badges.push('<a class="wk-rarity ' + rarity.id + '" href="' + wl("items/" + raritySection) + '" title="See all ' + esc(rarity.label) + '">' + rarity.rarity + "</a>");
    // Page tags (see PAGE_TAGS)
    PAGE_TAGS.forEach(function (p) {
      var has = (p.tags || []).some(function (t) { return (it.tags || []).indexOf(t) >= 0; }) ||
        (p.items || []).indexOf(id) >= 0 || !!(p.match && p.match.test(id));
      if (!has) return;
      var title = pageTitle(p.page);
      badges.push('<a class="wk-badge" href="' + wl(p.page) + '" title="Go to ' + esc(title) + '">' + esc(title) + "</a>");
    });
    var made = MADE_BY[id] || [];
    var used = USED_IN[id] || [];
    // Big icon: the frame stays still and the icon floats on hover. Flat items get
    // 1 texture pixel of thickness like Minecraft's held items: 7 darker copies stacked
    // behind the icon, then a normal one as its back (seen when it flips round on hover).
    // 3D-model items are already rendered in 3D, so they skip this.
    var front = icon(id, "huge"), layers = "";
    if (!it.model) for (var z = 1; z <= 8; z++)
      layers += front.replace('class="wk-icon ', 'class="wk-icon wk-layer' + (z === 8 ? " wk-back " : " ")).replace(' style="', ' style="--z:' + z + ";");
    var big = '<span class="wk-big"><span class="wk-big-3d">' + layers + front + "</span></span>";
    // Top bar: previous item on the left, back (to All Items or the article you came from)
    // in the middle, next item on the right (All Items order). Each arrow always shows the
    // item it goes to.
    // Loops around: previous from the first item goes to the last, next from the last to the first
    var list = itemList(), at = list.indexOf(id), n = list.length;
    var prev = at >= 0 && n > 1 ? list[(at - 1 + n) % n] : null;
    var next = at >= 0 && n > 1 ? list[(at + 1) % n] : null;
    var chevron = function (points) {
      return '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><polyline points="' + points +
        '" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    };
    // An arrow with the item it goes to (icon + name): the arrow is on the outside,
    // so previous reads "< item" and next reads "item >"
    var step = function (to, cls, arrow, label, arrowLast) {
      if (!to) return '<span class="wk-step ' + cls + ' off" aria-hidden="true">' + arrow + "</span>";
      var item = '<span class="wk-step-item">' + icon(to) + "<span>" + esc(itemName(to)) + "</span></span>";
      return '<a class="wk-step ' + cls + '" href="' + itemHref(to) + '" aria-label="' + label + ": " + esc(itemName(to)) + '">' +
        (arrowLast ? item + arrow : arrow + item) + "</a>";
    };
    var html = '<div class="wk-topbar">' +
      step(prev, "wk-prev", chevron("15 6 9 12 15 18"), "Previous", false) +
      '<a class="wk-back" href="' + wl(backTo.slug) + '">&uarr; ' + esc(backTo.title) + '</a>' +
      step(next, "wk-next", chevron("9 6 15 12 9 18"), "Next", true) + "</div>" +
      '<div class="wk-item-head">' + big + "<div><h1>" + esc(it.name) + "</h1>" +
      '<p class="wk-id"><code>' + esc(id) + "</code></p>" +
      (badges.length ? '<p class="wk-badges">' + badges.join("") + "</p>" : "") + "</div></div>";
    // Description (the in-game tooltip), with the mod's <scrarity>...</scrarity> words coloured.
    // Fish get their rarity colour; other items use the accent colour.
    if (it.desc) {
      var desc = esc(it.desc).replace(/&lt;sc([a-z]+)&gt;([\s\S]*?)&lt;\/sc\1&gt;/g, '<span class="wk-desc-$1">$2</span>');
      html += '<blockquote class="wk-desc' + (rarity ? " " + rarity.id : "") + '">' + desc + "</blockquote>";
    }
    // W.notes: a short line written for the wiki under the description, keyed by item id
    // or by "#tag" for every item in that tag. [text](slug) links to an article,
    // {{item id}} becomes a clickable item.
    var notes = W.notes || {}, note = notes[id];
    if (!note) (it.tags || []).some(function (t) { return (note = notes["#" + t]); });
    // [text](slug) -> article link, [text](/path/) -> link to another page of the site
    var noteHtml = function (s) {
      return itemTags(esc(s).replace(/\[([^\]]+)\]\((\/[^)\s]*|[a-z0-9-]+)\)/g, function (m, text, to) {
        return '<a href="' + (to.charAt(0) === "/" ? to : wl(to)) + '">' + text + "</a>";
      }));
    };
    // W.warnings: a warning box on an item's page (same keys and links as W.notes)
    var warnings = W.warnings || {}, warn = warnings[id];
    if (!warn) (it.tags || []).some(function (t) { return (warn = warnings["#" + t]); });
    if (warn) html += '<div class="wk-warn">' + noteHtml(warn) + "</div>";
    if (note) html += guideCard(id, note, noteHtml) || '<p class="wk-note">' + noteHtml(note) + "</p>";
    // What the item does when equipped (from the mod's modifier data maps)
    if (it.modifiers && it.modifiers.length) {
      html += "<h2>Modifiers</h2><ul class=\"wk-mods\">" + it.modifiers.map(function (m) {
        return "<li>" + esc(m.text) + (m.note ? '<span class="wk-mod-note">' + esc(m.note) + "</span>" : "") + "</li>";
      }).join("") + "</ul>";
    }
    // Extra sections from the wiki data (it.sections: [{title, p: [text], table: {head, rows}}]).
    // Text is the builder's own HTML; {{item id}} becomes a clickable item.
    (it.sections || []).forEach(function (sec) {
      if (sec.title) html += "<h2>" + esc(sec.title) + "</h2>"; // sections without a title have no heading
      if (sec.warn) html += '<div class="wk-warn">' + esc(sec.warn) + "</div>"; // sec.warn: a warning box under the heading
      (sec.p || []).forEach(function (t) { html += "<p>" + itemTags(t) + "</p>"; });
      if (sec.table) html += '<table class="wk-info"><thead><tr>' + sec.table.head.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") +
        "</tr></thead><tbody>" + sec.table.rows.map(function (row) {
          return "<tr>" + row.map(function (c) { return "<td>" + itemTags(c) + "</td>"; }).join("") + "</tr>";
        }).join("") + "</tbody></table>";
    });
    // Machines (config machineRecipes): every recipe made in this machine (the recipe type is the machine's id)
    if (W.machineRecipes) {
      var inMachine = RECIPES.filter(function (rc) { return rc.type === id; });
      if (inMachine.length) html += "<h2>Recipes</h2>" + (W.machineRecipesNote ? '<div class="wk-warn">' + esc(W.machineRecipesNote) + "</div>" : "") +
        '<div class="wk-recipes">' + inMachine.map(recipeHtml).join("") + "</div>";
    }
    html += "<h2>How to get</h2>";
    // it.caught: the rarity it's fished up at (from the mod's fish datagen), e.g. "trash"
    // it.trophy: milestones needed before the trophy can be fished up (from DGTrophies.java)
    if (it.trophy) html += "<p>Fished up, only once, after you've reached these milestones:</p>" +
      whereTable([{ kind: it.trophy.length > 1 ? "Milestones" : "Milestone", html: it.trophy.map(trophyGoal).join("<br>") }]);
    else if (it.caught === "trash") html += "<p>Caught by fishing, as trash.</p>";
    else if (rarity && !rarity.notFished && it.where && it.where.length) html += "<p>Caught by fishing:</p>" + whereTable(it.where);
    else if (it.caught || (rarity && !rarity.notFished)) html += "<p>Caught by fishing.</p>";
    // it.obtain: other ways to get it (the mod's JEI info pages); it.bonemeal: drop chances
    (it.obtain || []).forEach(function (t) { html += "<p>" + esc(t) + "</p>"; });
    if (OBTAIN[id]) html += "<p>" + itemTags(esc(OBTAIN[id])) + "</p>";
    // W.obtain "#tag" keys: a line for every item in that tag
    (it.tags || []).forEach(function (t) { if (OBTAIN["#" + t]) html += "<p>" + itemTags(esc(OBTAIN["#" + t])) + "</p>"; });
    if (it.bonemeal) html += '<table class="wk-chances"><thead><tr><th>Bonemealing</th><th>Chance</th><th>Golden</th></tr></thead><tbody>' +
      it.bonemeal.map(function (r) {
        return "<tr><td>" + esc(r.block) + "</td><td>" + r.chance + '%</td><td class="wk-golden">' + (r.golden ? r.golden + "%" : "–") + "</td></tr>";
      }).join("") + "</tbody></table>";
    // it.rareCatch: a rare catch in a specific place; it.treasureFrom: treasure from these fish
    // (smithing templates, from DGTrophies.java and DGSCDataMapsProvider.java)
    if (it.rareCatch) html += "<p>A rare catch" + (it.rareCatch.chance ? " (" + it.rareCatch.chance + "% chance)" : "") +
      " when fishing with all of these:</p>" + whereTable(rareCatchRows(it.rareCatch.where));
    if (it.treasureFrom && it.treasureFrom.length) html += "<p>Found as treasure while reeling in one of these fish:</p>" +
      whereTable([{ kind: "Treasure from", html: it.treasureFrom.map(chip).join("<br>") }]);
    var other = it.trophy || it.caught || (rarity && !rarity.notFished) || it.obtain || OBTAIN[id] || it.rareCatch || (it.treasureFrom && it.treasureFrom.length);
    if (made.length) html += (other ? "<p>It can also be crafted:</p>" : "") + recipesFor(id);
    else if (!other) html += '<p class="wk-empty">' + esc(W.noRecipeText || "This item has no recipe.") + "</p>";
    if (it.minigame) html += "<h2>Minigame</h2>" + minigameHtml(it.minigame);
    if (used.length) {
      html += "<h2>Used to make</h2>";
      var outs = [];
      used.forEach(function (rc) {
        var os = rc.chanced_results ? chancedOutputs(rc.chanced_results).map(function (c) { return c.id; }) : resultList(rc).map(function (o) { return o.id; });
        os.forEach(function (o) { if (o && outs.indexOf(o) < 0 && o !== id) outs.push(o); });
      });
      html += used.length <= 4 ? '<div class="wk-recipes">' + used.map(recipeHtml).join("") + "</div>" : grid(outs);
    }
    var related = [];
    RELATED.forEach(function (g) {
      if (g.indexOf(id) >= 0) g.forEach(function (o) { if (o !== id && ITEMS[o] && related.indexOf(o) < 0) related.push(o); });
    });
    // 1 in 100 page loads it says the wiki's seeAlsoEgg instead (if it has one)
    if (related.length) html += "<h2>" + (W.seeAlsoEgg && Math.random() < 0.01 ? esc(W.seeAlsoEgg) : "See also") + "</h2>" + grid(related, W.cardRarity);
    setPage(html, it.name, it.icon && BASE + "data/icons/" + it.icon);
  }

  // While an item icon is hovered (the big one on item pages, grid cards, recipe slots),
  // every 3-10 seconds (at random) it does a quick 360. One listener for the whole page.
  var SPIN_TARGETS = ".wk-big,.wk-card,.wk-slot";
  function spinTarget(frame) { return frame.querySelector(frame.classList.contains("wk-big") ? ".wk-big-3d" : ".wk-icon"); }
  function startSpins(frame) {
    if (frame._spinning || !frame.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    frame._spinning = true;
    var next = function () { clearTimeout(frame._spinTimer); frame._spinTimer = setTimeout(spin, 3000 + Math.random() * 7000); };
    var spin = function () {
      var el = spinTarget(frame); // looked up each time: recipe slots that cycle swap their icon
      if (!frame._spinning || !el) return;
      el.animate([{ "--wk-flip": "0deg" }, { "--wk-flip": "360deg" }],
        { duration: 800, easing: "cubic-bezier(.4,0,.2,1)" }).onfinish = function () { if (frame._spinning) next(); };
    };
    next();
  }
  function stopSpins(frame) { frame._spinning = false; clearTimeout(frame._spinTimer); }
  document.addEventListener("mouseover", function (e) {
    var f = e.target.closest && e.target.closest(SPIN_TARGETS);
    if (f && !f.contains(e.relatedTarget)) startSpins(f);
  });
  document.addEventListener("mouseout", function (e) {
    var f = e.target.closest && e.target.closest(SPIN_TARGETS);
    if (f && !f.contains(e.relatedTarget)) stopSpins(f);
  });

  // All Items: one collapsible section per category. The pills at the top jump
  // to a section; the search box filters. "jump" is a section id to scroll to.
  // Where you were on All Items (scroll, search, collapsed sections), so coming back
  // from an item page puts you back in the same spot
  var ALL = { open: false, scroll: 0, q: "", collapsed: {} };
  function leaveAllItems() {
    if (!ALL.open) return;
    ALL.open = false;
    ALL.scroll = scroller.scrollTop;
    var text = page.querySelector(".wk-filter-text");
    if (text) ALL.q = text.value;
  }

  function showAllItems(jump) {
    var all = itemList();
    var sections = CATEGORIES.concat([OTHER]);
    var pills = sections.filter(function (c) { return !c.hidden; }).map(function (c) { return '<button type="button" data-jump="' + c.id + '">' + c.label + "</button>"; });
    setPage("<h1>All Items</h1>" +
      '<input class="wk-filter-text" type="search" placeholder="Search ' + all.length + ' items…" aria-label="Search items">' +
      '<div class="wk-filters">' + pills.join("") + "</div>" +
      '<div class="wk-all"></div>', "All Items");

    var box = page.querySelector(".wk-all"), text = page.querySelector(".wk-filter-text");
    var collapsed = ALL.collapsed; // section id -> true while collapsed
    text.value = ALL.q;
    ALL.open = true;
    function update() {
      var q = text.value.trim().toLowerCase();
      var groups = [];
      all.forEach(function (id) {
        if (q && itemName(id).toLowerCase().indexOf(q) < 0) return;
        var n = typeOrder(id);
        (groups[n] = groups[n] || []).push(id);
      });
      if (!groups.length) { box.innerHTML = grid([]); return; }
      box.innerHTML = groups.map(function (ids, n) {
        if (!ids) return "";
        var c = sections[n], shut = !!collapsed[c.id];
        return '<section class="wk-group' + (shut ? " shut" : "") + '" id="items-' + c.id + '">' +
          '<h2 class="wk-group-head"><button type="button" class="wk-collapse" data-id="' + c.id + '" aria-expanded="' + !shut + '">' +
          '<span class="wk-chevron" aria-hidden="true"></span>' + c.label +
          ' <span class="wk-group-count">' + ids.length + "</span></button></h2>" +
          '<div class="wk-group-body">' + grid(ids, W.cardRarity) + "</div></section>";
      }).join("");
      hydrate(box);
    }
    function jumpTo(sid) {
      if (!box.querySelector("#items-" + sid) && text.value) { text.value = ""; update(); } // hidden by the search
      var el = box.querySelector("#items-" + sid);
      if (!el) return;
      if (collapsed[sid]) { delete collapsed[sid]; update(); el = box.querySelector("#items-" + sid); }
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    text.addEventListener("input", update);
    page.querySelector(".wk-filters").addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (b) jumpTo(b.getAttribute("data-jump"));
    });
    box.addEventListener("click", function (e) {
      var b = e.target.closest(".wk-collapse");
      if (!b) return;
      var sid = b.getAttribute("data-id");
      if (collapsed[sid]) delete collapsed[sid]; else collapsed[sid] = true;
      var sec = b.closest(".wk-group");
      sec.classList.toggle("shut", !!collapsed[sid]);
      b.setAttribute("aria-expanded", !collapsed[sid]);
    });
    update();
    if (jump) jumpTo(jump);
    else scroller.scrollTop = ALL.scroll;
  }

  function notFound() {
    setPage("<h1>Page not found</h1><p>This page doesn't exist (yet). " +
      "<a href=\"" + BASE + "\">Back to the wiki home</a>.</p>", "Page not found");
  }

  // Where an item page's back button goes: the last page that wasn't an item page
  // (an article or All Items), so stepping between items keeps the same way back.
  var backTo = { slug: "items", title: "All Items" };

  function route() {
    leaveAllItems();
    window.dispatchEvent(new Event("wikiroute"));
    var path = location.pathname.indexOf(BASE) === 0 ? location.pathname.slice(BASE.length) : "";
    var slug = decodeURIComponent(path.replace(/\/+$/, "")) || DEFAULT;
    // #baits/worms opens the Baits article at its "Worms" heading
    var section = slug.indexOf("items/") !== 0 && slug.indexOf("item/") !== 0 && slug.indexOf("/") > 0 ? slug.slice(slug.indexOf("/") + 1) : null;
    if (section) slug = slug.slice(0, slug.indexOf("/"));
    if (slug.indexOf("item/") !== 0) {
      var from = findPage(slug);
      backTo = from && slug !== "items" ? { slug: slug, title: from.title } : { slug: "items", title: "All Items" };
    }
    var current = slug.indexOf("item/") === 0 ? null : slug.indexOf("items/") === 0 ? "items" : slug;
    links.querySelectorAll("a").forEach(function (a) {
      var on = a.dataset.slug === current;
      a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");

    if (slug.indexOf("item/") === 0) return showItem(fullId(slug.slice(5)));
    if (slug === "items") return showAllItems();
    if (slug.indexOf("items/") === 0) return showAllItems(slug.slice(6)); // #items/rare jumps to a section
    var info = findPage(slug);
    if (!info) return notFound();
    showArticle(info, section);
  }

  function go(href) {
    if (href !== location.pathname + location.search) history.pushState(null, "", href);
    route();
  }

  /* ---------------- search ----------------
   * Matches page titles and item names first, then the text of every article
   * (each heading's section on its own, so a result opens at that heading) and
   * item descriptions / modifiers. The articles are fetched once, the first time
   * the search box is used. */
  var TEXT = null, textLoading = false; // TEXT: [{ slug, title, sections: [{ id, heading, text }] }]

  // Markdown -> plain text, with {{item x}} / {{items ...}} turned into item names
  function plainText(md) {
    return md
      .replace(/\{\{\s*(recipe|icon)\s+[^}]*\}\}/g, "")
      .replace(/\{\{\s*items?\s+([^}]+?)\s*\}\}/g, function (all, arg) {
        var ids = arg.charAt(0) === "#" ? (TAGS[arg.slice(1)] || []) : arg.split(/\s+/).map(fullId);
        return ids.filter(function (i) { return ITEMS[i]; }).map(itemName).join(", ");
      })
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")        // images
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")     // links -> their text
      .replace(/<[^>]+>/g, " ")                     // html tags
      .replace(/^\s*\|?[-:| ]+\|\s*$/gm, "")        // table divider rows
      .replace(/[*_`|>]/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ").trim();
  }
  function loadText() {
    if (TEXT || textLoading) return;
    textLoading = true;
    var list = [];
    PAGES.forEach(function (g) { g.pages.forEach(function (p) { if (p.slug !== "items") list.push(p); }); });
    Promise.all(list.map(function (p) {
      return fetch(BASE + "pages/" + p.slug + ".md").then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; })
        .then(function (md) {
          // split at ## / ### headings; the part before the first one is the intro
          var sections = [], cur = { id: "", heading: "", lines: [] };
          md.split("\n").forEach(function (line) {
            var h = line.match(/^#{2,3}\s+(.+)/);
            if (h) { sections.push(cur); cur = { id: headingId(h[1]), heading: h[1].trim(), lines: [] }; }
            else if (!/^#\s/.test(line)) cur.lines.push(line);
          });
          sections.push(cur);
          return { slug: p.slug, title: p.title, sections: sections.map(function (s) {
            return { id: s.id, heading: s.heading, text: plainText(s.lines.join("\n")) };
          }).filter(function (s) { return s.text; }) };
        });
    })).then(function (pages) {
      TEXT = pages;
      if (search.value.trim()) runSearch(); // show text results for what's already typed
    });
  }
  // A short piece of text around the match, with the match in bold
  function snippet(text, at, len) {
    var start = Math.max(0, at - 40), end = Math.min(text.length, at + len + 60);
    return (start > 0 ? "…" : "") + esc(text.slice(start, at)) + "<b>" + esc(text.slice(at, at + len)) + "</b>" +
      esc(text.slice(at + len, end)) + (end < text.length ? "…" : "");
  }
  function textHit(title, snip, href, iconHtml, s) {
    return { s: s, href: href, html: iconHtml + '<span class="wk-hit"><span>' + esc(title) + '</span><span class="wk-hit-snip">' + snip + "</span></span>" };
  }

  var hits = [], sel = 0;
  function runSearch() {
    loadText();
    var q = search.value.trim().toLowerCase();
    hits = [];
    if (q) {
      var score = function (name) { var i = name.toLowerCase().indexOf(q); return i < 0 ? -1 : i === 0 ? 0 : 1; };
      var named = {}; // pages and items already listed by name aren't repeated as text matches
      PAGES.forEach(function (g) { g.pages.forEach(function (p) {
        var s = score(p.title);
        if (s >= 0) { named[p.slug] = true; hits.push({ s: s, href: wl(p.slug), html: '<span class="wk-icon none">&#128196;</span><span>' + esc(p.title) + "</span>" }); }
      }); });
      Object.keys(ITEMS).forEach(function (id) {
        if (id.indexOf(NS + ":") !== 0) return;
        var s = score(ITEMS[id].name);
        if (s >= 0) { named[id] = true; hits.push({ s: s + 0.5, href: itemHref(id), html: icon(id) + "<span>" + esc(ITEMS[id].name) + "</span>" }); }
      });
      // Article text: the first matching section of each page
      (TEXT || []).forEach(function (p) {
        if (named[p.slug]) return;
        for (var i = 0; i < p.sections.length; i++) {
          var sec = p.sections[i], at = sec.text.toLowerCase().indexOf(q);
          if (at < 0) continue;
          hits.push(textHit(p.title + (sec.heading ? " › " + sec.heading : ""), snippet(sec.text, at, q.length),
            wl(p.slug + (sec.id ? "/" + sec.id : "")), '<span class="wk-icon none">&#128196;</span>', 2));
          break;
        }
      });
      // Item descriptions and modifiers
      Object.keys(ITEMS).forEach(function (id) {
        if (id.indexOf(NS + ":") !== 0 || named[id]) return;
        var it = ITEMS[id];
        var text = [(it.desc || "").replace(/<\/?sc[a-z]+>/g, "")].concat((it.modifiers || []).map(function (m) { return m.text; })).join(" · ");
        var at = text.toLowerCase().indexOf(q);
        if (at >= 0) hits.push(textHit(it.name, snippet(text, at, q.length), itemHref(id), icon(id), 3));
      });
      hits.sort(function (a, b) { return a.s - b.s; });
      hits = hits.slice(0, 12);
    }
    sel = 0;
    drawResults(q);
  }
  function drawResults(q) {
    if (!q) { results.hidden = true; return; }
    results.hidden = false;
    results.innerHTML = hits.length
      ? hits.map(function (h, i) { return '<a href="' + h.href + '"' + (i === sel ? ' class="sel"' : "") + ">" + h.html + "</a>"; }).join("")
      : '<p class="wk-empty">Nothing found</p>';
    hydrate(results);
  }
  function closeSearch() { search.value = ""; results.hidden = true; }
  search.addEventListener("input", runSearch);
  search.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!hits.length) return;
      e.preventDefault();
      sel = (sel + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length;
      drawResults(search.value);
    } else if (e.key === "Enter" && hits[sel]) {
      go(hits[sel].href);
      closeSearch(); search.blur();
    } else if (e.key === "Escape") closeSearch();
  });
  results.addEventListener("click", function (e) { if (e.target.closest("a")) closeSearch(); });
  document.addEventListener("click", function (e) { if (!e.target.closest(".wiki-search")) results.hidden = true; });
  search.addEventListener("focus", function () { loadText(); if (search.value) runSearch(); });

  /* ---------------- start ---------------- */
  // Sidebar
  PAGES.forEach(function (group) {
    if (group.section) { // groups without a section name have no heading
      var h = document.createElement("p");
      h.className = "wiki-section";
      h.textContent = group.section;
      links.appendChild(h);
    }
    group.pages.forEach(function (p) {
      var a = document.createElement("a");
      a.href = wl(p.slug);
      a.textContent = p.title;
      a.dataset.slug = p.slug;
      links.appendChild(a);
    });
  });

  // Mobile: the "Pages" button opens/closes the list
  toggle.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });

  page.classList.add("loading");
  var get = function (f) { return fetch(BASE + "data/" + f).then(function (r) { return r.ok ? r.json() : (f === "recipes.json" ? [] : {}); }).catch(function () { return f === "recipes.json" ? [] : {}; }); };
  Promise.all([get("items.json"), get("recipes.json"), get("tags.json")]).then(function (d) {
    ITEMS = d[0]; TAGS = d[2];
    // W.hiddenRecipes: recipe ids left off the wiki (e.g. ones that turn an item into itself)
    RECIPES = d[1].filter(function (r) { return (W.hiddenRecipes || []).indexOf(r.id) < 0; });
    // Index recipes by what they make and what they use
    RECIPES.forEach(function (r) {
      var outs = resultList(r).map(function (o) { return o.id; }).filter(Boolean), out = outs[0];
      outs.forEach(function (o) { if ((MADE_BY[o] = MADE_BY[o] || []).indexOf(r) < 0) MADE_BY[o].push(r); });
      // machine recipes (Artisan Machines) can make several things
      chancedOutputs(r.chanced_results).forEach(function (c) {
        var o = c.id;
        if (o &&(MADE_BY[o] = MADE_BY[o] || []).indexOf(r) < 0) MADE_BY[o].push(r);
      });
      var used = [];
      (function walk(v, key) {
        // required_upgrades and modifiers aren't used up by the recipe, so they don't count as "Used to make"
        if (!v || typeof v !== "object" || key === "result" || key === "chanced_results" || key === "required_upgrades" || key === "modifiers") return;
        if (Array.isArray(v)) return v.forEach(function (x) { walk(x); });
        if (v.item || v.tag) options(v).forEach(function (i) { if (used.indexOf(i) < 0) used.push(i); });
        for (var k in v) if (k !== "item" && k !== "tag") walk(v[k], k);
      })(r);
      // results listed in hideUsedIn (config.js) are left out of "Used to make"
      if (HIDE_USED_IN.indexOf(out) < 0) used.forEach(function (i) { (USED_IN[i] = USED_IN[i] || []).push(r); });
    });
    // Old links used #page addresses: move them to the real address
    if (location.hash.length > 1 && !/^#items-/.test(location.hash)) history.replaceState(null, "", wl(decodeURIComponent(location.hash.slice(1))));
    window.addEventListener("popstate", route);
    // Wiki links open without reloading the page
    document.addEventListener("click", function (e) {
      var a = e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank") return;
      if (a.origin !== location.origin || a.pathname.indexOf(BASE) !== 0 || /^(pages|data|images)\//.test(a.pathname.slice(BASE.length))) return;
      e.preventDefault();
      go(a.pathname + a.search);
    });
    route();
  });
})();
