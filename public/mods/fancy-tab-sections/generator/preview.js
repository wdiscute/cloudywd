/*
 * Draws the tab generator's preview, the way Fancy Tab Sections draws it in game
 * (BannerRenderer, IndexPanel, AbstractSectionWithTitle), with Minecraft's and the mod's own textures.
 */
(function () {
  "use strict";

  var D = window.FTS_DATA, J = window.FTSJava;
  var DIR = "/mods/fancy-tab-sections/generator/";
  // the creative inventory is 195x136, with the index on its left and the tab button above or below
  var LEFT = 30, GUI_W = 195, GUI_H = 136, W = LEFT + GUI_W + 4;
  // only the sides with tab buttons have space for them, so these change
  var TOP = 28, H = GUI_H + 32;
  var ROWS = 5, INDEX_ROWS = 6;

  // =====================================================================
  // Textures and font
  // =====================================================================

  var images = {};
  function image(src) {
    if (!images[src]) {
      images[src] = new Image();
      images[src].src = src;
    }
    var img = images[src];
    return img.complete && img.naturalWidth ? img : null;
  }
  function tex(name) { return image(DIR + name + ".png"); }

  var font = null;
  (function () {
    var img = new Image();
    img.onload = function () {
      var c = document.createElement("canvas");
      c.width = c.height = 128;
      var g = c.getContext("2d");
      g.drawImage(img, 0, 0);
      var data = g.getImageData(0, 0, 128, 128).data, widths = [];
      // a glyph is as wide as its rightmost visible column, plus 1 for the gap
      for (var code = 0; code < 256; code++) {
        var right = -1;
        for (var x = 0; x < 8; x++)
          for (var y = 0; y < 8; y++)
            if (data[(((code >> 4) * 8 + y) * 128 + (code % 16) * 8 + x) * 4 + 3]) right = x;
        widths[code] = right + 2;
      }
      widths[32] = 4;
      font = { img: img, widths: widths };
    };
    img.src = "/mods/libtooltips/ascii.png";
  })();

  function isAscii(c) { var n = c.charCodeAt(0); return n >= 32 && n < 127; }
  var measure = document.createElement("canvas").getContext("2d");
  measure.font = "8px sans-serif";
  function charWidth(c) { return isAscii(c) ? font.widths[c.charCodeAt(0)] : Math.round(measure.measureText(c).width) + 1; }
  function textWidth(text) {
    var w = 0;
    Array.from(text).forEach(function (c) { w += charWidth(c); });
    return w;
  }

  var tint = document.createElement("canvas");
  tint.width = 16; tint.height = 10;
  var tg = tint.getContext("2d");
  function rawText(g, text, x, y, color) {
    if (!color.a) return;
    g.globalAlpha = color.a;
    Array.from(text).forEach(function (c) {
      if (c !== " ") {
        tg.globalCompositeOperation = "source-over";
        tg.clearRect(0, 0, 16, 10);
        var n = c.charCodeAt(0);
        if (isAscii(c)) tg.drawImage(font.img, (n % 16) * 8, (n >> 4) * 8, 8, 8, 0, 0, 8, 8);
        else { tg.font = "8px sans-serif"; tg.fillText(c, 0, 7); }
        tg.globalCompositeOperation = "source-in";
        tg.fillStyle = color.css;
        tg.fillRect(0, 0, 16, 10);
        g.drawImage(tint, x, y);
      }
      x += charWidth(c);
    });
    g.globalAlpha = 1;
  }
  // "AARRGGBB" -> parts
  function color(hex) {
    hex = /^[0-9a-f]{8}$/i.test(hex || "") ? hex : "FFFFFFFF";
    var n = parseInt(hex.slice(2), 16);
    return { a: parseInt(hex.slice(0, 2), 16) / 255, r: n >> 16, g: (n >> 8) & 255, b: n & 255, css: "#" + hex.slice(2) };
  }
  function rgb(r, g, b, a) {
    var h = function (v) { return ("0" + Math.max(0, Math.min(255, Math.floor(v))).toString(16)).slice(-2); };
    return color(h(a === undefined ? 255 : a * 255) + h(r) + h(g) + h(b));
  }
  function text(g, str, x, y, c, shadow) {
    if (shadow) rawText(g, str, x + 1, y + 1, rgb(c.r >> 2, c.g >> 2, c.b >> 2, c.a));
    rawText(g, str, x, y, c);
  }
  function fill(g, x1, y1, x2, y2, c) {
    g.globalAlpha = c.a;
    g.fillStyle = c.css;
    g.fillRect(x1, y1, x2 - x1, y2 - y1);
    g.globalAlpha = 1;
  }

  // =====================================================================
  // Items
  // =====================================================================

  // An item to draw: { id, name, count }, or { unknown, name } for what the page can't know
  function stack(id, count, modId) {
    var p = J.parseId(id, modId), known = p.ns === "minecraft" && J.ITEMS[p.path];
    return { index: known ? known.index : -1, name: known ? known.name : J.pretty(p.path) || "?", count: count || 1 };
  }
  function resolve(items, modId, inSlot) {
    var out = [];
    (items || []).forEach(function (e) {
      if (e.type === "air") out.push(null);
      else if (e.type === "item") out.push(stack(e.id, e.count, modId));
      else if (e.type === "tag") {
        var p = J.parseId(e.id, modId), t = p.ns === "minecraft" && Object.prototype.hasOwnProperty.call(D.tags, p.path) && D.tags[p.path];
        if (t) t[3].forEach(function (i) { out.push({ index: i, name: D.items[i][1], count: 1 }); });
        else out.push({ index: -1, name: "Every item in #" + p.ns + ":" + p.path, count: 1 });
      }
      else if (e.type === "register") out.push({ index: -1, name: "Every item of your mod", count: 1 });
      else if (e.type === "code") out.push({ index: -1, name: "Items from your code", count: 1 });
      else if (e.type === "slot" && !inSlot) {
        var inner = resolve(e.items, modId, true).filter(Boolean);
        if (inner.length < 2) { out = out.concat(inner); return; }
        var icon = Object.assign({}, e.icon ? stack(e.icon, 1, modId) : inner[0], { slot: e, slotIcon: true, slotCount: inner.length });
        icon.title = e.title || icon.name;
        out.push(icon);
        if (expanded.has(e)) inner.forEach(function (s) { out.push(Object.assign({}, s, { slot: e })); });
      }
    });
    return out;
  }

  function drawItem(g, s, x, y) {
    if (!s) return;
    var sheet = image(DIR + "items.webp");
    if (s.index >= 0 && s.index < D.icons) {
      if (sheet) g.drawImage(sheet, (s.index % D.cols) * D.cell, Math.floor(s.index / D.cols) * D.cell, D.cell, D.cell, x, y, 16, 16);
    } else {
      // no texture to show, so the first letters of its name
      var short = s.name.slice(0, 2);
      text(g, short, x + Math.floor((17 - textWidth(short)) / 2), y + 4, color("FFFFFFFF"), true);
    }
    if (s.count > 1) text(g, String(s.count), x + 17 - textWidth(String(s.count)), y + 9, color("FFFFFFFF"), true);
  }

  // =====================================================================
  // Layout
  // =====================================================================

  var state = null;
  var canvas = null, scale = 2;
  var row = 0, mouse = null, indexScroll = 0;
  var indexOpen = true;
  var flipped = new WeakSet(); // tabs clicked again, to see their button's textures on the other side
  var collapsed = new WeakMap(); // section -> toggled in the preview
  var expanded = new WeakSet();  // expandable slots opened in the preview
  var ORIGINAL = { kind: "colored", role: "original", virtual: true, id: "original", title: "", banner: "FF6B6B6B", border: null, textColor: "FFFFFFFF", outline: null,
    shadow: true, showTitle: true, centered: false, titleX: 5, titleY: 5, sticky: true, collapsible: true, collapsed: false, inIndex: true, icon: "",
    size: "full", w: 162, h: 18, x: 0, y: 0, effect: "none", items: [] };

  function vanillaTab(t) {
    t = t || state.tab;
    var p = J.parseId(t.existing, state.mod.id);
    return t.mode === "existing" && p.ns === "minecraft" ? D.tabs.filter(function (v) { return v[0] === p.path; })[0] : null;
  }
  function tabTitle(t) {
    t = t || state.tab;
    if (t.mode === "existing") { var v = vanillaTab(t); return v ? v[4] : J.pretty(J.parseId(t.existing, state.mod.id).path); }
    return t.title || J.pretty(t.path);
  }
  // The tab buttons on the same page as the current tab, as { n, tab, column, bottom, x, y }.
  // A page has 5 on each side, and 2 more on the right.
  function buttons() {
    var pages = [], placed = [], here = null;
    function put(n, spots) {
      for (var page = 0; ; page++) {
        if (!pages[page]) pages[page] = {};
        for (var k = 0; k < spots.length; k++) {
          if (pages[page][spots[k]]) continue;
          placed[n] = pages[page][spots[k]] = { n: n, tab: state.tabs[n].tab, page: page, column: +spots[k].slice(1), bottom: spots[k].charAt(0) === "b" };
          return;
        }
      }
    }
    // vanilla's tabs have a fixed place, the others fill what's left
    state.tabs.forEach(function (o, n) { var v = vanillaTab(o.tab); if (v) put(n, [(v[1] ? "b" : "t") + v[2]]); });
    state.tabs.forEach(function (o, n) {
      if (!vanillaTab(o.tab)) put(n, o.tab.mode === "new" && o.tab.alignedRight ? ["t6", "t5", "b6", "b5"] : ["t0", "t1", "t2", "t3", "t4", "b0", "b1", "b2", "b3", "b4"]);
    });
    // a flipped tab trades places with the one on the other side
    placed.forEach(function (b) {
      if (!flipped.has(b.tab)) return;
      placed.forEach(function (x) { if (x !== b && x.page === b.page && x.column === b.column) x.bottom = b.bottom; });
      b.bottom = !b.bottom;
    });
    here = placed[state.current].page;
    return placed.filter(function (b) {
      b.x = b.column >= 5 ? GUI_W - 27 * (7 - b.column) + 1 : 27 * b.column;
      b.y = b.bottom ? GUI_H - 4 : -28;
      return b.page === here;
    });
  }
  function isCollapsed(s) {
    if (!s.collapsible) return false;
    return collapsed.has(s) ? collapsed.get(s) : !!s.collapsed;
  }

  // Sections in the order they show up, with their rows
  function layout() {
    var list = state.sections.filter(function (s) { return s.role === "normal"; });
    if (state.tab.mode === "existing" && state.tab.keep) {
      ORIGINAL.title = tabTitle();
      list.unshift(state.sections.filter(function (s) { return s.role === "original"; })[0] || ORIGINAL);
    }
    var at = 0;
    var out = list.map(function (s) {
      var stacks = s.role === "original" ? [{ index: -1, name: "The items the tab already had", count: 1 }] : resolve(s.items, state.mod.id);
      var o = { s: s, stacks: stacks, first: at, rows: isCollapsed(s) ? 0 : Math.ceil(stacks.length / 9) };
      at += 1 + o.rows;
      return o;
    });
    out.total = at;
    return out;
  }
  function maxRow(l) { return Math.max(0, l.total - ROWS); }
  function bannerRow(o) {
    return o.s.sticky !== false && row >= o.first && row <= o.first + o.rows ? row : o.first;
  }
  function indexSections(l) { return state.tab.showIndex ? l.filter(function (o) { return o.s.inIndex !== false; }) : []; }

  // =====================================================================
  // Drawing
  // =====================================================================

  function brighten(c, amount) { return rgb(c.r + (255 - c.r) * amount, c.g + (255 - c.g) * amount, c.b + (255 - c.b) * amount, c.a); }
  function rainbow() {
    var h = (Date.now() % 5000) / 5000 * 6, i = Math.floor(h), f = (h - i) * 255;
    var c = [[255, f, 0], [255 - f, 255, 0], [0, 255, f], [0, 255 - f, 255], [f, 0, 255], [255, 0, 255 - f]][i % 6];
    return rgb(c[0], c[1], c[2]);
  }

  function drawBanner(g, s, x, y) {
    var b = J.bannerSize(s);
    if (s.kind === "colored") {
      var banner = s.effect === "rainbow_banner" ? rainbow() : color(s.banner);
      var border = s.border && s.effect !== "rainbow_banner" ? color(s.border) : brighten(banner, 0.2);
      var x2 = x + Math.min(b.x + b.w, 162 - b.x), y2 = y + Math.min(b.y + b.h, 18 - b.y);
      fill(g, x + b.x, y + b.y, x2, y2, border);
      fill(g, x + b.x + 1, y + b.y + 1, x2 - 1, y2 - 1, banner);
    } else if (s.kind !== "custom") {
      var animated = s.kind === "animated";
      // the mod's own example textures stand in until one is chosen
      var img = s.image ? image(s.image) : tex(animated ? "shiny_things" : "pretty_things");
      var frames = animated ? (s.image ? Math.max(1, s.frames) : 18) : 1;
      if (img) {
        var fh = img.naturalHeight / frames, frame = Math.floor(Date.now() / Math.max(1, s.ms || 1)) % frames;
        g.drawImage(img, 0, frame * fh, img.naturalWidth, fh, x + b.x, y + b.y, b.w, b.h);
      }
    }
    if (s.showTitle !== false) drawTitle(g, s, x, y);
  }

  function drawTitle(g, s, x, y) {
    var custom = s.kind === "custom";
    var title = J.sectionTitle(s);
    var dx = custom ? 5 : s.titleX, dy = custom ? 5 : s.titleY;
    if (s.effect === "moving_title") dx += Math.trunc(Math.sin(Date.now() / 500) * 20);
    x += dx; y += dy;
    var c = s.effect === "rainbow_title" ? rainbow() : color(s.textColor);
    var shadow = s.shadow !== false;
    function line(ox, oy, col, sh) {
      var min = x + ox, room = 137, w = textWidth(title);
      if (w > room) {
        // too long, so it scrolls from side to side
        var over = w - room, d0 = Date.now() / (s.centered ? 300 : 100), d1 = Math.max(over * 0.5, 3);
        var d2 = Math.sin(Math.PI / 2 * Math.cos(Math.PI * 2 * d0 / d1)) / 2 + 0.5;
        g.save();
        g.beginPath();
        g.rect(min, y - 10, room, 20);
        g.clip();
        text(g, title, min - Math.trunc(d2 * over), y + oy, col, sh);
        g.restore();
        return;
      }
      var center = s.centered ? min + 78 : min;
      var half = Math.floor(w / 2);
      center = Math.max(min + half, Math.min(center, min + room - half));
      text(g, title, center - half, y + oy, col, sh);
    }
    if (s.outline) {
      var o = color(s.outline);
      line(0, -1, o, false);
      line(0, 1, o, shadow);
      line(1, 0, o, shadow);
      line(-1, 0, o, false);
    }
    line(0, 0, c, shadow);
  }

  function tabImage(kind, file, t) {
    t = t || state.tab;
    var src = t.tex[kind] && t.images[kind + "/" + file];
    return src ? image(src) : null;
  }
  function indexTex(file) { return tabImage("index", file) || tex(file); }

  function drawButton(g, b) {
    var side = b.bottom ? "bottom" : "top", on = b.n === state.current, v = vanillaTab(b.tab);
    var own = tabImage("button", side + (on ? "_selected" : "_unselected"), b.tab), sheet = tex("tabs");
    if (own) g.drawImage(own, b.x, b.y, 26, 32);
    else if (sheet) g.drawImage(sheet, b.column * 26, (b.bottom ? 64 : 0) + (on ? 32 : 0), 26, 32, b.x, b.y, 26, 32);
    var icon = v ? stack("minecraft:" + v[3], 1, "") : b.tab.mode === "existing" ? null : stack(b.tab.icon, 1, state.mod.id);
    drawItem(g, icon, b.x + 5, b.y + 8 + (b.bottom ? -1 : 1));
  }

  function draw() {
    if (!canvas || !state || !font) return;
    var l = layout();
    row = Math.max(0, Math.min(row, maxRow(l)));
    var tabs = buttons();
    TOP = tabs.some(function (b) { return !b.bottom; }) ? 28 : 4;
    H = TOP + GUI_H + (tabs.some(function (b) { return b.bottom; }) ? 28 : 4);
    if (canvas.height !== H * scale) canvas.height = H * scale;
    var g = canvas.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(scale, 0, 0, scale, LEFT * scale, TOP * scale);
    g.imageSmoothingEnabled = false;

    //tabs which aren't selected are behind the background
    tabs.forEach(function (b) { if (b.n !== state.current) drawButton(g, b); });

    //background
    var bg = tabImage("background", "background") || tex("tab_items");
    if (bg) g.drawImage(bg, 0, 0, GUI_W * bg.naturalWidth / 256, GUI_H * bg.naturalHeight / 256, 0, 0, GUI_W, GUI_H);
    tabs.forEach(function (b) { if (b.n === state.current) drawButton(g, b); });

    //title
    var index = indexSections(l);
    if (state.tab.showTitle) text(g, tabTitle(), index.length ? 17 : 8, 6, color(state.tab.titleColor || "FF404040"), false);

    //scrollbar
    var bar = tabImage("scrollbar", "scrollbar") || tex(maxRow(l) ? "scroller" : "scroller_disabled");
    if (bar) g.drawImage(bar, 175, 18 + (maxRow(l) ? Math.floor(95 * row / maxRow(l)) : 0), 12, 15);

    //items
    var hover = mouse && hit(l, mouse.x, mouse.y), tip = null;
    l.forEach(function (o) {
      if (!o.rows) return;
      o.stacks.forEach(function (s, i) {
        var r = o.first + 1 + Math.floor(i / 9) - row;
        if (!s || r < 0 || r >= ROWS || bannerAt(l, r + row)) return;
        var x = 9 + (i % 9) * 18, y = 18 + r * 18;
        if (s.slot && expanded.has(s.slot)) fill(g, x, y, x + 16, y + 16, color(s.slotIcon ? "70FFFFFF" : "38FFFFFF"));
        drawItem(g, s, x, y);
        if (s.slotIcon) {
          var open = expanded.has(s.slot), px = x + 9, py = y, black = color("FF000000"), white = color("FFFFFFFF");
          fill(g, px, py + 2, px + 7, py + 5, black);
          if (!open) fill(g, px + 2, py, px + 5, py + 7, black);
          fill(g, px + 1, py + 3, px + 6, py + 4, white);
          if (!open) fill(g, px + 3, py + 1, px + 4, py + 6, white);
        }
        if (hover && hover.type === "item" && hover.stack === i && hover.section === o.s) {
          fill(g, x, y, x + 16, y + 16, color("80FFFFFF"));
          tip = s.slotIcon ? [s.title, s.slotCount + " items, click to " + (expanded.has(s.slot) ? "close" : "expand")] : [s.name];
        }
      });
    });

    //banners
    l.forEach(function (o) {
      var r = bannerRow(o) - row;
      if (r < 0 || r >= ROWS) return;
      drawBanner(g, o.s, 8, 17 + r * 18);
      if (o.s.collapsible !== false) {
        var over = hover && hover.type === "toggle" && hover.section === o.s;
        var btn = tex((isCollapsed(o.s) ? "collapsed" : "expanded") + "_button" + (over ? "_highlight" : ""));
        if (btn) g.drawImage(btn, 153, 18 + r * 18, 16, 16);
      }
    });

    //index
    if (index.length) {
      var toggle = indexTex(indexOpen ? "toggle_expanded" : "toggle_collapsed");
      if (toggle) g.drawImage(toggle, 6, 6, 8, 8);
      if (hover && hover.type === "indexToggle") fill(g, 6, 6, 14, 14, color("60FFFFFF"));
    }
    if (index.length && indexOpen) {
      indexScroll = Math.max(0, Math.min(indexScroll, index.length - INDEX_ROWS));
      var visible = index.slice(indexScroll, indexScroll + INDEX_ROWS), current = null;
      index.forEach(function (o) { if (o.first <= row) current = o; });
      visible.forEach(function (o, i) {
        var x = -23, y = 7 + i * 20;
        var slot = indexTex(i === 0 ? "slot_border_top" : i === visible.length - 1 ? "slot_border_bottom" : "slot_border");
        if (slot) g.drawImage(slot, x - 3, y - 3, 24, 24);
        // a single slot is the top and the bottom one
        var end = visible.length === 1 && indexTex("slot_border_bottom");
        if (end) g.drawImage(end, 0, end.naturalHeight / 2, end.naturalWidth, end.naturalHeight / 2, x - 3, y + 9, 24, 12);
        if (o === current) fill(g, x + 1, y + 1, x + 17, y + 17, color(state.tab.highlight || "60FFFFFF"));
        var icon = o.s.icon ? stack(o.s.icon, 1, state.mod.id) : o.s.role === "original" ? originalIcon()
          : resolve(o.s.items, state.mod.id).filter(Boolean)[0] || stack("minecraft:diamond", 1, "");
        drawItem(g, icon, x + 1, y + 1);
        if (hover && hover.type === "index" && hover.section === o.s) {
          var c = color(state.tab.indexOutline || "FFFFFFFF");
          fill(g, x, y, x + 18, y + 1, c); fill(g, x, y + 17, x + 18, y + 18, c);
          fill(g, x, y + 1, x + 1, y + 17, c); fill(g, x + 17, y + 1, x + 18, y + 17, c);
          tip = [J.sectionTitle(o.s)];
        }
      });
      var up = indexScroll > 0 && indexTex("scroll_up"), down = indexScroll < index.length - INDEX_ROWS && indexTex("scroll_down");
      if (up) g.drawImage(up, -26, -3, 24, 8);
      if (down) g.drawImage(down, -26, 4 + visible.length * 20 + 3, 24, 8);
    }

    if (hover && hover.type === "button") {
      tip = [tabTitle(hover.tab)];
      if (hover.n === state.current) tip.push("Click to flip");
    }
    if (tip) drawTip(g, tip);
    canvas.style.cursor = hover && hover.type !== "item" || hover && hover.slot ? "pointer" : "default";
  }

  function originalIcon() { var v = vanillaTab(); return v ? stack("minecraft:" + v[3], 1, "") : stack("minecraft:diamond", 1, ""); }

  function drawTip(g, lines) {
    var w = Math.max.apply(null, lines.map(textWidth)), h = lines.length * 10 - 2 + (lines.length > 1 ? 2 : 0);
    var x = Math.min(mouse.x + 12, W - LEFT - w - 5), y = Math.max(-TOP + 5, mouse.y - 12);
    x = Math.max(-LEFT + 5, x);
    var bg = rgb(16, 0, 16, 0.94);
    fill(g, x - 3, y - 4, x + w + 3, y + h + 4, bg);
    fill(g, x - 4, y - 3, x - 3, y + h + 3, bg);
    fill(g, x + w + 3, y - 3, x + w + 4, y + h + 3, bg);
    var a = rgb(80, 0, 255, 0.31), b = rgb(40, 0, 127, 0.31);
    fill(g, x - 3, y - 3, x + w + 3, y - 2, a);
    fill(g, x - 3, y + h + 2, x + w + 3, y + h + 3, b);
    fill(g, x - 3, y - 2, x - 2, y + h + 2, a);
    fill(g, x + w + 2, y - 2, x + w + 3, y + h + 2, a);
    lines.forEach(function (t, i) { text(g, t, x, y + (i ? 12 : 0), color(i ? "FFAAAAAA" : "FFFFFFFF"), true); });
  }

  // =====================================================================
  // Mouse
  // =====================================================================

  function bannerAt(l, r) { return l.filter(function (o) { return bannerRow(o) === r; }).pop(); }

  // What's under a point of the preview
  function hit(l, x, y) {
    var index = indexSections(l);
    if (y < 0 || y >= GUI_H) {
      var b = buttons().filter(function (t) { return x >= t.x && x < t.x + 26 && y >= t.y && y < t.y + 32; })[0];
      if (b) return { type: "button", n: b.n, tab: b.tab };
    }
    if (index.length && x >= 3 && x < 17 && y >= 3 && y < 17) return { type: "indexToggle" };
    if (index.length && indexOpen && x >= -26 && x < -2) {
      var shown = Math.min(INDEX_ROWS, index.length);
      if (indexScroll > 0 && y >= -3 && y < 4) return { type: "indexScroll", by: -1 };
      if (indexScroll < index.length - INDEX_ROWS && y >= shown * 20 + 7 && y < shown * 20 + 15) return { type: "indexScroll", by: 1 };
      var i = Math.floor((y - 7) / 20);
      if (i >= 0 && i < shown) return { type: "index", section: index[indexScroll + i].s, first: index[indexScroll + i].first };
    }
    if (x >= 175 && x < 187 && y >= 18 && y < 130 && maxRow(l)) return { type: "scroll" };
    if (x < 8 || x >= 170 || y < 17 || y >= 107) return null;
    var r = Math.floor((y - 17) / 18) + row, on = bannerAt(l, r);
    if (on) return on.s.collapsible !== false && x >= 152 ? { type: "toggle", section: on.s } : on.s.virtual ? null : { type: "banner", section: on.s };
    var found = null;
    l.forEach(function (o) {
      var n = (r - o.first - 1) * 9 + Math.floor((x - 8) / 18);
      if (r > o.first && r <= o.first + o.rows && o.stacks[n]) found = { type: "item", section: o.s, stack: n, slot: o.stacks[n].slotIcon ? o.stacks[n].slot : null };
    });
    return found;
  }
  function point(ev) {
    var r = canvas.getBoundingClientRect();
    return { x: (ev.clientX - r.left) * W / r.width - LEFT, y: (ev.clientY - r.top) * H / r.height - TOP };
  }
  function scrollTo(l, y) { row = Math.round(Math.max(0, Math.min(1, (y - 25.5) / 95)) * maxRow(l)); }

  // Starts drawing on a canvas. onPick(section) runs when a banner is clicked, and onPickTab(index) for another tab.
  function attach(cv, onPick, onPickTab) {
    canvas = cv;
    resize();
    var dragging = false;
    cv.addEventListener("mousemove", function (ev) {
      mouse = point(ev);
      if (dragging) scrollTo(layout(), mouse.y);
    });
    cv.addEventListener("mouseleave", function () { mouse = null; });
    cv.addEventListener("wheel", function (ev) {
      var p = point(ev), l = layout(), by = ev.deltaY > 0 ? 1 : -1;
      if (p.x < 0 && indexSections(l).length > INDEX_ROWS) { ev.preventDefault(); indexScroll += by; return; }
      var next = Math.max(0, Math.min(row + by, maxRow(l)));
      if (next !== row) { ev.preventDefault(); row = next; }
    }, { passive: false });
    cv.addEventListener("mousedown", function (ev) {
      var l = layout(), h = hit(l, point(ev).x, point(ev).y);
      if (h && h.type === "scroll") { ev.preventDefault(); dragging = true; scrollTo(l, point(ev).y); }
    });
    window.addEventListener("mouseup", function () { dragging = false; });
    cv.addEventListener("click", function (ev) {
      var l = layout(), p = point(ev), h = hit(l, p.x, p.y);
      if (!h) return;
      if (h.type === "toggle") {
        var to = !isCollapsed(h.section);
        (ev.shiftKey ? l.map(function (o) { return o.s; }) : [h.section]).forEach(function (s) { collapsed.set(s, to); });
      }
      if (h.type === "banner") onPick(h.section);
      if (h.type === "index") row = Math.min(h.first, maxRow(l));
      if (h.type === "button" && h.n !== state.current) onPickTab(h.n);
      else if (h.type === "button") { if (flipped.has(h.tab)) flipped.delete(h.tab); else flipped.add(h.tab); }
      if (h.type === "indexToggle") indexOpen = !indexOpen;
      if (h.type === "indexScroll") indexScroll += h.by;
      if (h.slot) { if (expanded.has(h.slot)) expanded.delete(h.slot); else expanded.add(h.slot); }
    });
  }
  function resize() {
    if (!canvas) return;
    canvas.width = W * scale;
    canvas.height = H * scale;
    canvas.style.width = W * scale + "px";
  }

  function frame() {
    if (!document.hidden) draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.FTSPreview = {
    attach: attach,
    setState: function (s) {
      // another tab, so back to the top of it
      if (state && state.sections !== s.sections) row = indexScroll = 0;
      state = Object.assign({}, s);
    },
    setScale: function (s) { scale = s; resize(); },
    // back to the section's default, after "Starts collapsed" changes
    resetCollapsed: function (s) { collapsed.delete(s); },
    // scrolls to a section
    show: function (s) { layout().forEach(function (o) { if (o.s === s) row = o.first; }); }
  };
})();
