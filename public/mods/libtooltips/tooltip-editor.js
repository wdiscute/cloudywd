/*
 * LibTooltips Tooltip Editor.
 * Same layout and form helpers as the datapack generators (/mods/generator-common.js).
 *
 * Everything runs in the browser. Each item is { id, name, always: [lines], shift: [lines] },
 * which is exactly what ends up in the lang file:
 *   item.<ns>.<path>                 name
 *   tooltip.always.<ns>.<path>.<n>   always[n]
 *   tooltip.<ns>.<path>.<n>          shift[n]
 *
 * The preview is a port of the mod's own code (E:\tooltips, Tooltips.java and the *Effect
 * classes), so tags, options, nesting and § codes resolve the same way they do in game.
 * It's re-resolved every frame, just like the game rebuilds tooltips every frame, and drawn
 * on a canvas with Minecraft's font texture (ascii.png).
 */
(function () {
  "use strict";

  var G = window.GenCommon;
  var clone = G.clone, el = G.el, withCode = G.withCode, iconButton = G.iconButton, flash = G.flash;

  var STORAGE_KEY = "libtooltips-tooltip-editor-v1";
  var SECTION = "\u00a7";

  // =====================================================================
  // Port of the mod's tag resolver (Tooltips.resolveTagsToComponent)
  // =====================================================================
  //
  // A resolved text is a flat list of characters, each with a partial style:
  //   { c: "a", s: { color, bold, italic, underlined, strikethrough, obfuscated, motion } }
  // A style field that's undefined is unset and is filled in by whatever wraps it
  // (Style.applyTo in game), so inner tags and codes win over outer ones.

  var STYLE_KEYS = ["color", "bold", "italic", "underlined", "strikethrough", "obfuscated", "motion"];

  // Fills the unset fields of every char from the wrapping style.
  function wrapStyle(chars, style) {
    chars.forEach(function (ch) {
      STYLE_KEYS.forEach(function (k) {
        if (ch.s[k] === undefined && style[k] !== undefined) ch.s[k] = style[k];
      });
    });
    return chars;
  }

  var LEGACY_COLORS = {
    "0": 0x000000, "1": 0x0000AA, "2": 0x00AA00, "3": 0x00AAAA, "4": 0xAA0000, "5": 0xAA00AA, "6": 0xFFAA00, "7": 0xAAAAAA,
    "8": 0x555555, "9": 0x5555FF, "a": 0x55FF55, "b": 0x55FFFF, "c": 0xFF5555, "d": 0xFF55FF, "e": 0xFFFF55, "f": 0xFFFFFF
  };
  var LEGACY_FORMATS = { k: "obfuscated", l: "bold", m: "strikethrough", n: "underlined", o: "italic" };

  // Style.applyLegacyFormat: a colour code also turns bold, italic etc. off, r resets everything.
  function applyLegacy(style, code) {
    code = code.toLowerCase();
    if (code === "r") return {};
    var s = Object.assign({}, style);
    if (LEGACY_FORMATS[code]) { s[LEGACY_FORMATS[code]] = true; return s; }
    if (LEGACY_COLORS[code] !== undefined) {
      s.obfuscated = false; s.bold = false; s.strikethrough = false; s.underlined = false; s.italic = false;
      s.color = LEGACY_COLORS[code];
      return s;
    }
    return style; // unknown codes are removed and change nothing
  }

  // Tooltips.appendFormatted: plain text with § codes. Returns the style at the end.
  function appendFormatted(out, text, style) {
    for (var i = 0; i < text.length; i++) {
      var c = text.charAt(i);
      if (c !== SECTION) { out.push({ c: c, s: Object.assign({}, style) }); continue; }
      if (i + 1 >= text.length) return style;
      style = applyLegacy(style, text.charAt(i + 1));
      i++;
    }
    return style;
  }

  var OPEN_TAG = /<([a-zA-Z0-9_]+)>/g;

  // Tooltips.findClosingTag: skips nested tags with the same name.
  function findClosingTag(input, tag, from) {
    var open = "<" + tag + ">", close = "</" + tag + ">", depth = 1, i = from;
    while (i < input.length) {
      if (input.startsWith(open, i)) { depth++; i += open.length; }
      else if (input.startsWith(close, i)) { depth--; if (depth === 0) return i; i += close.length; }
      else i++;
    }
    return -1;
  }

  // Tooltips.resolveTagsToComponent
  function resolve(input, ctx) {
    var out = [], style = {}, lastEnd = 0, searchFrom = 0, m;
    while (searchFrom < input.length) {
      OPEN_TAG.lastIndex = searchFrom;
      m = OPEN_TAG.exec(input);
      if (!m) break;
      var tag = m[1], processor = PROCESSORS[tag.toLowerCase()], end = m.index + m[0].length;
      var close = processor ? findClosingTag(input, tag, end) : -1;
      // unknown or unclosed tag: kept as text
      if (close === -1) { searchFrom = end; continue; }
      if (m.index > lastEnd) style = appendFormatted(out, input.substring(lastEnd, m.index), style);
      // the style from codes before the tag only fills in what the processor didn't style itself
      Array.prototype.push.apply(out, wrapStyle(processor.run(input.substring(end, close), ctx), style));
      lastEnd = close + tag.length + 3;
      searchFrom = lastEnd;
    }
    if (lastEnd < input.length) appendFormatted(out, input.substring(lastEnd), style);
    return out;
  }

  // ---------- lang lookups (I18n.exists / I18n.get) ----------
  function exists(key, ctx) { return Object.prototype.hasOwnProperty.call(ctx.lang, key); }
  function tr(key, ctx) { return exists(key, ctx) ? ctx.lang[key] : key; }

  // ---------- number parsing, as strict as Java's ----------
  // Float.parseFloat: trims spaces, allows an f/d suffix, NaN and Infinity.
  var JAVA_FLOAT = /^\s*[+-]?(NaN|Infinity|(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?[fFdD]?)\s*$/;
  function javaFloat(s) {
    if (!JAVA_FLOAT.test(s)) return null;
    var t = s.trim().replace(/[fFdD]$/, "");
    return parseFloat(t.replace(/^\+/, ""));
  }
  // (int) Long.parseLong(s, 16), then only the RGB part is used by text colours.
  function javaHex(s) {
    if (!/^[+-]?[0-9a-fA-F]+$/.test(s)) return null;
    var neg = s.charAt(0) === "-", digits = s.replace(/^[+-]/, "");
    var v = BigInt("0x" + digits);
    if (v > (neg ? 0x8000000000000000n : 0x7FFFFFFFFFFFFFFFn)) return null; // too big for a long
    if (neg) v = -v;
    return Number(BigInt.asIntN(32, v) & 0xFFFFFFn);
  }

  // =====================================================================
  // Option parsing for each tag, the same rules as the mod's processors.
  // Each returns { opts, text } where text is what's left after the options.
  // =====================================================================

  // ColorEffect / ObfEffect: every option needs a ";" after it; the first thing that isn't one ends the list.
  function parseOptionList(text, handle) {
    var remaining = text;
    for (;;) {
      var semi = remaining.indexOf(";");
      var option = semi !== -1 ? remaining.substring(0, semi) : "";
      if (!handle(option)) break;
      remaining = remaining.substring(semi + 1);
    }
    return remaining;
  }

  function parseColor(text) {
    var o = { colors: [], wave: 10, phase: 1, uniform: false };
    var rest = parseOptionList(text, function (opt) {
      var v;
      if (opt.startsWith("uniform")) { o.uniform = true; return true; }
      if (opt.startsWith("wave=") || opt.startsWith("w=")) {
        v = javaFloat(opt.substring(opt.indexOf("=") + 1)); if (v === null) return false; o.wave = v; return true;
      }
      if (opt.startsWith("phase=") || opt.startsWith("p=")) {
        v = javaFloat(opt.substring(opt.indexOf("=") + 1)); if (v === null) return false; o.phase = v; return true;
      }
      if (opt.startsWith("color=") || opt.startsWith("c=")) {
        v = javaHex(opt.substring(opt.indexOf("=") + 1)); if (v === null) return false; o.colors.push(v); return true;
      }
      return false;
    });
    return { opts: o, text: rest };
  }

  function parseObf(text) {
    var o = { chance: 0.1, duration: 0.5 };
    var rest = parseOptionList(text, function (opt) {
      var v;
      if (opt.startsWith("chance=") || opt.startsWith("c=")) {
        v = javaFloat(opt.substring(opt.indexOf("=") + 1)); if (v === null) return false; o.chance = v; return true;
      }
      if (opt.startsWith("duration=") || opt.startsWith("d=")) {
        v = javaFloat(opt.substring(opt.indexOf("=") + 1)); if (v === null) return false; o.duration = v; return true;
      }
      return false;
    });
    return { opts: o, text: rest };
  }

  // MotionEffect.build: same idea, but "uniform" must match exactly.
  function parseMotion(text, defAmplitude, defWave) {
    var o = { amplitude: defAmplitude, wave: defWave, phase: 1, uniform: false };
    var remaining = text;
    for (;;) {
      var semi = remaining.indexOf(";");
      if (semi < 0) break;
      var opt = remaining.substring(0, semi), v = null, matched = true;
      if (opt === "uniform") o.uniform = true;
      else if (/^(amplitude|angle|a)=/.test(opt)) { v = javaFloat(opt.substring(opt.indexOf("=") + 1)); if (v === null) matched = false; else o.amplitude = v; }
      else if (/^(wave|w)=/.test(opt)) { v = javaFloat(opt.substring(opt.indexOf("=") + 1)); if (v === null) matched = false; else o.wave = v; }
      else if (/^(phase|p)=/.test(opt)) { v = javaFloat(opt.substring(opt.indexOf("=") + 1)); if (v === null) matched = false; else o.phase = v; }
      else matched = false;
      if (!matched) break;
      remaining = remaining.substring(semi + 1);
    }
    return { opts: o, text: remaining };
  }

  // KeybindProcessor: "keybind=name;text" or "text;keybind=name".
  function parseKeybind(text) {
    var semi = text.indexOf(";"), lastSemi = text.lastIndexOf(";");
    if (semi !== -1 && text.startsWith("keybind=")) return { opts: { keybind: text.substring(8, semi), atEnd: false }, text: text.substring(semi + 1) };
    if (lastSemi !== -1 && text.startsWith("keybind=", lastSemi + 1)) return { opts: { keybind: text.substring(lastSemi + 9), atEnd: true }, text: text.substring(0, lastSemi) };
    return { opts: { keybind: "", atEnd: false }, text: text };
  }

  // =====================================================================
  // Processors (the *Effect classes)
  // =====================================================================

  function nowSeconds() { return Date.now() / 1000; }

  // java.awt.Color.HSBtoRGB with saturation and brightness 1
  function hueToRgb(h) {
    h = (h - Math.floor(h)) * 6;
    var f = h - Math.floor(h), q = Math.round(255 * (1 - f)), t = Math.round(255 * f);
    switch (Math.floor(h)) {
      case 0: return (255 << 16) | (t << 8);
      case 1: return (q << 16) | (255 << 8);
      case 2: return (255 << 8) | t;
      case 3: return (q << 8) | 255;
      case 4: return (t << 16) | 255;
      default: return (255 << 16) | q;
    }
  }

  function lerpColor(c1, c2, t) {
    var r = ((c1 >> 16) & 255) + ((((c2 >> 16) & 255) - ((c1 >> 16) & 255)) * t) | 0;
    var g = ((c1 >> 8) & 255) + ((((c2 >> 8) & 255) - ((c1 >> 8) & 255)) * t) | 0;
    var b = (c1 & 255) + (((c2 & 255) - (c1 & 255)) * t) | 0;
    return (r << 16) | (g << 8) | b;
  }

  function colorAt(colors, offset, duration) {
    if (colors.length === 1) return colors[0];
    var progress = ((nowSeconds() + offset) / duration) * colors.length;
    var index = ((Math.floor(progress) % colors.length) + colors.length) % colors.length;
    return lerpColor(colors[index], colors[(index + 1) % colors.length], progress - Math.floor(progress));
  }

  // Small stand-in for java.util.Random seeded per char: a fixed number in [0, 1) for each seed.
  function seeded(a, b) {
    var h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x632be5ab, 0xc2b2ae35);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }

  var PROCESSORS = {
    ltrgb: { run: function (text, ctx) {
      var chars = resolve(text, ctx), time = performance.now() / 1000;
      chars.forEach(function (ch, i) {
        if (ch.s.color === undefined) ch.s.color = hueToRgb((time * 0.1 + i / 50) % 1);
      });
      return chars;
    } },

    ltcolor: { run: function (text, ctx) {
      var p = parseColor(text), o = p.opts, rest = p.text;
      if (exists(rest, ctx)) rest = tr(rest, ctx); // the text can be a translation key
      var chars = resolve(rest, ctx);
      if (!o.colors.length) return chars;
      var n = chars.length;
      chars.forEach(function (ch, i) {
        var offset = n === 1 ? 0 : o.phase * i / (n - 1);
        if (ch.s.color === undefined) ch.s.color = colorAt(o.colors, o.uniform ? 0 : offset, o.wave);
      });
      return chars;
    } },

    ltbob: { run: function (text, ctx) { return motion("bob", parseMotion(text, 1, 2.5), ctx); } },
    ltrotate: { run: function (text, ctx) { return motion("rotate", parseMotion(text, 15, 4), ctx); } },

    ltobf: { run: function (text, ctx) {
      var p = parseObf(text), o = p.opts, rest = p.text;
      var duration = o.duration <= 0 ? 0.05 : o.duration;
      if (exists(rest, ctx)) rest = tr(rest, ctx);
      var chars = resolve(rest, ctx), time = nowSeconds();
      chars.forEach(function (ch, i) {
        // each char starts its time slots at its own offset, and rolls once per slot
        var slot = Math.floor((time + seeded(i, 0) * duration) / duration);
        if (seeded(i, slot + 1) < o.chance) ch.s.obfuscated = true;
      });
      return chars;
    } },

    ltkeybind: { run: function (text, ctx) {
      var p = parseKeybind(text), key = p.opts.keybind;
      if (!key && exists(text, ctx)) return resolve(tr(text, ctx), ctx);
      if (!key) return resolve(p.text, ctx);
      var bound = KEYBINDS.filter(function (k) { return k.id === key; })[0];
      if (!bound) return resolve(p.text + tr(key, ctx), ctx);
      var name = bound.key === "Left Shift" ? "Shift" : bound.key;
      return resolve(p.text + name, ctx);
    } },

    ltlangkey: { run: function (text, ctx) {
      return resolve(tr(text, ctx), { lang: ctx.lang });
    } }
  };

  // Editor only, never exported: marks the chars of the effect whose card was clicked, so the
  // preview can box them. It changes nothing else about how the text resolves.
  var MARK_TAG = "lteditorpreviewmark";
  PROCESSORS[MARK_TAG] = { run: function (text, ctx) {
    var chars = resolve(text, ctx);
    chars.forEach(function (ch) { ch.mark = true; });
    return chars;
  } };

  // MotionEffect.build: marks each char with its motion; inner motion tags win.
  function motion(type, p, ctx) {
    var o = p.opts, chars = resolve(p.text, ctx), n = chars.length;
    chars.forEach(function (ch, i) {
      var offset = n <= 1 ? 0 : o.phase * i / (n - 1);
      if (ch.s.motion === undefined) ch.s.motion = { type: type, a: o.amplitude, w: o.wave, o: o.uniform ? 0 : offset };
    });
    return chars;
  }

  // Keybinds the preview knows, with their default keys (as Minecraft names them).
  var KEYBINDS = [
    { id: "key.libtooltips.expand", label: "Expand Tooltip (LibTooltips)", key: "Left Shift" },
    { id: "key.attack", label: "Attack/Destroy", key: "Left Button" },
    { id: "key.use", label: "Use Item/Place Block", key: "Right Button" },
    { id: "key.pickItem", label: "Pick Block", key: "Middle Button" },
    { id: "key.forward", label: "Walk Forwards", key: "W" },
    { id: "key.left", label: "Strafe Left", key: "A" },
    { id: "key.back", label: "Walk Backwards", key: "S" },
    { id: "key.right", label: "Strafe Right", key: "D" },
    { id: "key.jump", label: "Jump", key: "Space" },
    { id: "key.sneak", label: "Sneak", key: "Left Shift" },
    { id: "key.sprint", label: "Sprint", key: "Left Control" },
    { id: "key.inventory", label: "Open/Close Inventory", key: "E" },
    { id: "key.swapOffhand", label: "Swap Item With Offhand", key: "F" },
    { id: "key.drop", label: "Drop Selected Item", key: "Q" },
    { id: "key.chat", label: "Open Chat", key: "T" },
    { id: "key.command", label: "Open Command", key: "/" },
    { id: "key.playerlist", label: "List Players", key: "Tab" },
    { id: "key.advancements", label: "Advancements", key: "L" },
    { id: "key.togglePerspective", label: "Toggle Perspective", key: "F5" },
    { id: "key.screenshot", label: "Take Screenshot", key: "F2" }
  ];

  // The mod's own lang keys that the preview uses.
  var MOD_LANG = {
    "tooltip.libtooltips.generic.shift_up": SECTION + "7\u23ec [<ltkeybind>keybind=key.libtooltips.expand;" + SECTION + "7</ltkeybind>" + SECTION + "7] \u23ec",
    "tooltip.libtooltips.generic.shift_down": SECTION + "7\u23eb [<ltkeybind>keybind=key.libtooltips.expand;" + SECTION + "7</ltkeybind>" + SECTION + "7] \u23eb",
    "tooltip.libtooltips.generic.empty": "",
    "key.libtooltips.expand": "Expand Tooltip"
  };

  // =====================================================================
  // The tooltip, line by line (Tooltips.modifyItemTooltip)
  // =====================================================================

  function itemKeys(id) {
    var parts = id.split(":"), ns = parts.length > 1 ? parts[0] : "minecraft", path = parts.length > 1 ? parts.slice(1).join(":") : parts[0];
    var base = ns + "." + path;
    return { name: "item." + base, always: "tooltip.always." + base, shift: "tooltip." + base };
  }

  // Every key this editor writes, plus the extra keys and the mod's own.
  function buildLang(withMod) {
    var lang = withMod ? Object.assign({}, MOD_LANG) : {};
    if (withMod) {
      lang["tooltip.libtooltips.generic.shift_up"] = state.config.shiftUp;
      lang["tooltip.libtooltips.generic.shift_down"] = state.config.shiftDown;
    }
    state.items.forEach(function (item) {
      var k = itemKeys(item.id);
      if (item.name) lang[k.name] = item.name;
      item.always.forEach(function (line, i) { lang[k.always + "." + i] = line; });
      item.shift.forEach(function (line, i) { lang[k.shift + "." + i] = line; });
    });
    state.extra.forEach(function (e) { if (e.key) lang[e.key] = e.value; });
    return lang;
  }

  // Lines read from translation keys stop at a missing number or at "hide", up to 100.
  function keyLines(lines) {
    var out = [];
    for (var i = 0; i < lines.length && i < 100; i++) {
      if (lines[i] === "hide") break;
      out.push(lines[i]);
    }
    return out;
  }

  // Returns the tooltip as a list of resolved lines (lists of chars).
  function tooltipLines(item, lang, shiftDown) {
    var cfg = state.config, ctx = { lang: lang };
    var spaces = " ".repeat(Math.max(0, Math.min(10, cfg.spaces | 0)));
    var color = parseInt(cfg.color.replace("#", ""), 16);
    var lines = [];

    // wraps the part of a text whose effect card was clicked in the mark tag
    function marked(field, i, text) {
      var m = preview.mark;
      if (!m || m.field !== field || m.index !== i || m.end > text.length) return text;
      return text.substring(0, m.start) + "<" + MARK_TAG + ">" + text.substring(m.start, m.end) + "</" + MARK_TAG + ">" + text.substring(m.end);
    }

    // the item name, white like a common item's name; without one, the game shows its lang key
    var name = item.name ? marked("name", 0, item.name) : itemKeys(item.id).name;
    lines.push(wrapStyle(resolve(name, ctx), { color: 0xFFFFFF }));

    function described(text) {
      var chars = [];
      appendFormatted(chars, spaces, {});
      return chars.concat(wrapStyle(resolve(text, ctx), { color: color }));
    }

    var always = keyLines(item.always);
    always.forEach(function (t, i) { lines.push(wrapStyle(described(marked("always", i, t)), { color: 0xFFFFFF })); });

    var shift = keyLines(item.shift);
    if (item.shift.length) {
      if (shiftDown) {
        if (cfg.hint) lines.push(resolve(lang["tooltip.libtooltips.generic.shift_down"], ctx));
        if (cfg.before) lines.push([]);
        shift.forEach(function (t, i) { lines.push(wrapStyle(described(marked("shift", i, t)), { color: 0xFFFFFF })); });
        if (cfg.after) lines.push([]);
      } else if (cfg.hint) {
        lines.push(resolve(lang["tooltip.libtooltips.generic.shift_up"], ctx));
      }
    }
    return lines;
  }

  // =====================================================================
  // Drawing, with Minecraft's font texture
  // =====================================================================

  var FONT = { ready: false, img: null, widths: [], byWidth: {} };
  (function loadFont() {
    var img = new Image();
    img.onload = function () {
      var c = document.createElement("canvas");
      c.width = 128; c.height = 128;
      var g = c.getContext("2d");
      g.drawImage(img, 0, 0);
      var data = g.getImageData(0, 0, 128, 128).data;
      // like the game: a glyph is as wide as its rightmost visible column, plus 1 for the gap
      for (var code = 0; code < 256; code++) {
        var gx = (code % 16) * 8, gy = Math.floor(code / 16) * 8, right = -1;
        for (var x = 7; x >= 0 && right < 0; x--)
          for (var y = 0; y < 8; y++)
            if (data[((gy + y) * 128 + gx + x) * 4 + 3] > 0) { right = x; break; }
        FONT.widths[code] = right < 0 ? 0 : right + 1;
        if (code > 32 && code < 127 && right >= 0) (FONT.byWidth[right + 1] = FONT.byWidth[right + 1] || []).push(code);
      }
      FONT.widths[32] = 3; // space: 4 wide with the gap
      FONT.img = img;
      FONT.ready = true;
    };
    img.src = "/mods/libtooltips/ascii.png";
  })();

  function isAscii(c) { var code = c.charCodeAt(0); return code >= 32 && code < 127; }

  // Glyphs the game takes from its Unifont file (minecraft:font/unifont.zip), copied as they are.
  // Each is 16x16 at half a GUI pixel, so they're drawn at double resolution.
  var UNIHEX_HEX = {
    "\u23eb": "00000000000000000100038007C00FE01FF000000100038007C00FE01FF00000", // ⏫
    "\u23ec": "00000000000000001FF00FE007C00380010000001FF00FE007C0038001000000"  // ⏬
  };
  var UNIHEX = {};
  Object.keys(UNIHEX_HEX).forEach(function (c) {
    var hexStr = UNIHEX_HEX[c], rows = [], left = 16, right = -1;
    for (var r = 0; r < 16; r++) {
      var bits = parseInt(hexStr.substr(r * 4, 4), 16);
      rows.push(bits);
      for (var b = 0; b < 16; b++) if (bits & (0x8000 >> b)) { left = Math.min(left, b); right = Math.max(right, b); }
    }
    if (right < 0) { left = 0; right = -1; }
    var cv = document.createElement("canvas");
    cv.width = 16; cv.height = 16;
    var cg = cv.getContext("2d");
    cg.fillStyle = "#fff";
    rows.forEach(function (bits, y) {
      for (var x = left; x <= right; x++) if (bits & (0x8000 >> x)) cg.fillRect(x - left, y, 1, 1);
    });
    // like UnihexProvider: half the drawn width, plus 1 for the gap
    UNIHEX[c] = { canvas: cv, width: right - left + 1 };
  });

  var fallbackCtx = document.createElement("canvas").getContext("2d");
  fallbackCtx.font = "8px sans-serif";

  // Advance in GUI pixels (glyph width + 1, bold adds 1).
  function advance(ch) {
    var w;
    if (isAscii(ch.c)) w = FONT.widths[ch.c.charCodeAt(0)] + 1;
    else if (UNIHEX[ch.c]) return UNIHEX[ch.c].width / 2 + 1 + (ch.s.bold ? 0.5 : 0);
    else w = Math.max(1, Math.round(fallbackCtx.measureText(ch.c).width)) + 1;
    return w + (ch.s.bold ? 1 : 0);
  }

  function lineWidth(chars) {
    var w = 0;
    chars.forEach(function (ch) { w += advance(ch); });
    return w;
  }

  // One glyph tinted to a colour, drawn through a small scratch canvas.
  var scratch = document.createElement("canvas");
  scratch.width = 16; scratch.height = 10;
  var sg = scratch.getContext("2d");
  var scratch2 = document.createElement("canvas"); // double resolution, for Unifont glyphs
  scratch2.width = 16; scratch2.height = 16;
  var sg2 = scratch2.getContext("2d");

  function hex(c) { return "#" + ("000000" + (c >>> 0).toString(16)).slice(-6); }

  function drawGlyph(g, ch, glyph, x, y, color, italic) {
    if (glyph.unihex) {
      sg2.globalCompositeOperation = "source-over";
      sg2.clearRect(0, 0, 16, 16);
      sg2.drawImage(glyph.unihex.canvas, 0, 0);
      sg2.globalCompositeOperation = "source-in";
      sg2.fillStyle = hex(color);
      sg2.fillRect(0, 0, 16, 16);
      g.save();
      if (italic) g.transform(1, 0, -0.25, 1, x + 1.75, y);
      else g.translate(x, y);
      g.drawImage(scratch2, 0, 0, 16, 16, 0, 0, 8, 8);
      g.restore();
      return;
    }
    sg.globalCompositeOperation = "source-over";
    sg.clearRect(0, 0, 16, 10);
    if (glyph.ascii) {
      sg.drawImage(FONT.img, (glyph.code % 16) * 8, Math.floor(glyph.code / 16) * 8, 8, 8, 0, 0, 8, 8);
    } else {
      sg.font = "8px sans-serif";
      sg.textBaseline = "alphabetic";
      sg.fillStyle = "#fff";
      sg.fillText(glyph.text, 0, 7);
    }
    sg.globalCompositeOperation = "source-in";
    sg.fillStyle = hex(color);
    sg.fillRect(0, 0, 16, 10);
    if (italic) {
      // the game leans italic glyphs: the top moves right, the bottom slightly left
      g.save();
      g.transform(1, 0, -0.25, 1, x + 1.75, y);
      g.drawImage(scratch, 0, 0);
      g.restore();
    } else {
      g.drawImage(scratch, x, y);
    }
  }

  // Draws one char at (x, y) in GUI pixels, with its shadow, bold, underline and strikethrough.
  function drawChar(g, ch, x, y) {
    var s = ch.s, color = s.color === undefined ? 0xFFFFFF : s.color;
    var glyph;
    if (isAscii(ch.c)) {
      var code = ch.c.charCodeAt(0);
      // obfuscated: a random glyph of the same width, every frame
      if (s.obfuscated && code !== 32) {
        var pool = FONT.byWidth[FONT.widths[code]];
        if (pool && pool.length) code = pool[Math.floor(Math.random() * pool.length)];
      }
      glyph = { ascii: true, code: code };
    } else if (UNIHEX[ch.c]) {
      glyph = { unihex: UNIHEX[ch.c] };
    } else {
      glyph = { ascii: false, text: ch.c };
    }
    var adv = advance(ch);
    var shadow = (color & 0xFCFCFC) >> 2;
    // Unifont glyphs put their shadow and bold copy half a pixel away instead of 1
    var off = glyph.unihex ? 0.5 : 1;
    [[shadow, off], [color, 0]].forEach(function (pass) {
      var c = pass[0], o = pass[1];
      if (ch.c !== " ") {
        drawGlyph(g, ch, glyph, x + o, y + o, c, s.italic);
        if (s.bold) drawGlyph(g, ch, glyph, x + o + off, y + o, c, s.italic);
      }
      g.fillStyle = hex(c);
      if (s.strikethrough) g.fillRect(x + o - 1, y + o + 3.5, adv + 1, 1);
      if (s.underlined) g.fillRect(x + o - 1, y + o + 8, adv + 1, 1);
    });
  }

  function hasMotion(chars) { return chars.some(function (ch) { return ch.s.motion; }); }

  // ClientTextTooltipMixin: a line with motion draws every char on its own, moved or turned.
  function drawLine(g, chars, x, y) {
    var time = nowSeconds(), moving = hasMotion(chars), runs = [], run = null;
    chars.forEach(function (ch) {
      var adv = advance(ch), m = ch.s.motion;
      if (ch.mark) {
        if (!run) runs.push(run = { x: x, w: 0 });
        run.w += adv;
      } else run = null;
      if (moving && m) {
        var diff = m.a * Math.sin(2 * Math.PI * ((time + m.o) / m.w));
        g.save();
        if (m.type === "rotate") {
          var px = x + adv / 2; // turns around the top middle of the char
          g.translate(px, y);
          g.rotate(diff * Math.PI / 180);
          g.translate(-px, -y);
        } else {
          g.translate(0, diff);
        }
        drawChar(g, ch, x, y);
        g.restore();
      } else {
        drawChar(g, ch, x, y);
      }
      x += adv;
    });
    runs.forEach(function (r) { drawMarkBox(g, r.x, y, r.w); });
  }

  // A rounded box around the text of the effect whose card was clicked.
  function drawMarkBox(g, x, y, w) {
    var bx = x - 2, by = y - 2, bw = w + 3, bh = 12;
    g.save();
    g.strokeStyle = "#7cc4ff";
    g.lineWidth = Math.max(1, Math.round(preview.scale * 0.75)) / preview.scale;
    g.beginPath();
    if (g.roundRect) g.roundRect(bx, by, bw, bh, 2);
    else g.rect(bx, by, bw, bh);
    g.stroke();
    g.restore();
  }

  // The tooltip box (TooltipRenderUtil): dark fill and the purple gradient border.
  function drawBox(g, x, y, w, h) {
    var bg = "rgba(16,0,16,0.94)";
    g.fillStyle = bg;
    g.fillRect(x - 3, y - 4, w + 6, 1);
    g.fillRect(x - 3, y + h + 3, w + 6, 1);
    g.fillRect(x - 3, y - 3, w + 6, h + 6);
    g.fillRect(x - 4, y - 3, 1, h + 6);
    g.fillRect(x + w + 3, y - 3, 1, h + 6);
    var grad = g.createLinearGradient(0, y - 2, 0, y + h + 2);
    grad.addColorStop(0, "rgba(80,0,255,0.31)");
    grad.addColorStop(1, "rgba(40,0,127,0.31)");
    g.fillStyle = grad;
    g.fillRect(x - 3, y - 2, 1, h + 4);
    g.fillRect(x + w + 2, y - 2, 1, h + 4);
    g.fillStyle = "rgba(80,0,255,0.31)";
    g.fillRect(x - 3, y - 3, w + 6, 1);
    g.fillStyle = "rgba(40,0,127,0.31)";
    g.fillRect(x - 3, y + h + 2, w + 6, 1);
  }

  var preview = { canvas: null, shift: false, scale: 2, lang: null, mark: null };

  function renderPreview() {
    var canvas = preview.canvas;
    if (!canvas || !document.contains(canvas)) return;
    var item = currentItem();
    var g = canvas.getContext("2d");
    if (!item || !FONT.ready) { canvas.width = 1; canvas.height = 1; return; }
    if (!preview.lang) preview.lang = buildLang(true);
    var lines = tooltipLines(item, preview.lang, preview.shift);
    var w = 0;
    lines.forEach(function (l) { w = Math.max(w, lineWidth(l)); });
    w = Math.ceil(w);
    // 10px per line, 2px more under the name
    var h = lines.length * 10 - 2 + (lines.length > 1 ? 2 : 0);
    // room for the box, and for text that bobs or swings past it
    var pad = 4 + 6, scale = preview.scale;
    var cw = (w + pad * 2) * scale, ch = (h + pad * 2) * scale;
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cw, ch);
    g.imageSmoothingEnabled = false;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    drawBox(g, pad, pad, w, h);
    var y = pad;
    lines.forEach(function (l, i) {
      drawLine(g, l, pad, y);
      y += 10 + (i === 0 ? 2 : 0);
    });
  }

  function frame() {
    renderPreview();
    requestAnimationFrame(frame);
  }

  // =====================================================================
  // State
  // =====================================================================

  function newItem() { return { id: "mymod:magic_wand", name: "Magic Wand", always: [], shift: [] }; }

  function defaultState() {
    return {
      items: [{
        id: "mymod:magic_wand",
        name: "<ltrgb>Magic Wand</ltrgb>",
        always: ["<ltcolor>c=AA55FF;c=55FFFF;Crackles with energy</ltcolor>"],
        shift: [
          "Press <ltkeybind>keybind=key.use;" + SECTION + "e</ltkeybind> to cast a spell.",
          "Spells sometimes <ltbob>bounce</ltbob>, <ltrotate>wobble</ltrotate> or <ltobf>c=0.3;glitch out</ltobf>."
        ]
      }],
      extra: [],
      current: 0,
      version: "1.21.1",
      config: { hint: true, before: false, after: false, color: "#777777", spaces: 2,
        shiftUp: MOD_LANG["tooltip.libtooltips.generic.shift_up"], shiftDown: MOD_LANG["tooltip.libtooltips.generic.shift_down"] },
      output: "lang"
    };
  }

  var state = load();

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (s && Array.isArray(s.items)) {
        var d = defaultState();
        s.config = Object.assign(d.config, s.config || {});
        s.extra = Array.isArray(s.extra) ? s.extra : [];
        s.version = s.version || d.version;
        s.output = s.output || "lang";
        s.current = Math.min(Math.max(0, s.current | 0), s.items.length - 1);
        return s;
      }
    } catch (e) { /* fall through to the example */ }
    return defaultState();
  }

  var saveTimer = null;
  function save() {
    preview.lang = null; // the lang map is rebuilt on the next frame
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
    }, 200);
  }

  function currentItem() { return state.items[state.current] || null; }

  var ID_RE = /^[a-z0-9_.-]+:[a-z0-9_.\/-]+$/;

  // =====================================================================
  // Editing helpers: which text box the toolbar and effect cards work on
  // =====================================================================

  // The focused text: { field: "name" | "always" | "shift", index, input }
  var active = { field: "name", index: 0, input: null };

  function getText(field, index) {
    var item = currentItem();
    if (!item) return "";
    return field === "name" ? item.name : (item[field][index] || "");
  }
  function setText(field, index, value) {
    var item = currentItem();
    if (!item) return;
    if (field === "name") item.name = value; else item[field][index] = value;
    save();
    renderItemList();
    renderOutput();
  }

  function setActive(field, index, input) {
    if (active.input) { active.input.classList.remove("active"); clearRange(active.input); }
    active = { field: field, index: index, input: input };
    if (input) input.classList.add("active");
    renderEffects();
  }

  // Puts text around the selection of the active box (or at the caret), then selects the middle.
  function wrapSelection(before, after, placeholder) {
    var input = active.input;
    if (!input || !document.contains(input)) return;
    var v = input.value, a = input.selectionStart, b = input.selectionEnd;
    if (a == null) { a = b = v.length; }
    var middle = v.substring(a, b) || placeholder || "";
    input.value = v.substring(0, a) + before + middle + after + v.substring(b);
    input.focus();
    input.setSelectionRange(a + before.length, a + before.length + middle.length);
    setText(active.field, active.index, input.value);
    renderEffects();
  }

  // =====================================================================
  // Effects found in a text, with where each one sits
  // =====================================================================

  // Same walk as resolve(), recording every tag that the mod would process.
  function findTags(input, offset, depth, out) {
    var lastEnd = 0, searchFrom = 0, m;
    out = out || [];
    var re = /<([a-zA-Z0-9_]+)>/g;
    while (searchFrom < input.length) {
      re.lastIndex = searchFrom;
      m = re.exec(input);
      if (!m) break;
      var tag = m[1], end = m.index + m[0].length;
      var close = PROCESSORS[tag.toLowerCase()] ? findClosingTag(input, tag, end) : -1;
      if (close === -1) { searchFrom = end; continue; }
      out.push({ tag: tag.toLowerCase(), start: offset + m.index, contentStart: offset + end, contentEnd: offset + close,
        end: offset + close + tag.length + 3, depth: depth });
      findTags(input.substring(end, close), offset + end, depth + 1, out);
      lastEnd = close + tag.length + 3;
      searchFrom = lastEnd;
    }
    return out;
  }

  function num(n) { return String(Math.round(n * 1000) / 1000); }

  // Each effect: how to read its options from the tag's content, and how to write them back.
  // What each effect does, shown in a ? on its card.
  var FX_DESC = {
    ltrgb: "Scrolls through every colour of the rainbow, each letter a little further along than the one before.",
    ltcolor: "Gives the text a colour. With two or more colours, it fades between them over time.",
    ltbob: "Moves the letters up and down in a wave.",
    ltrotate: "Swings the letters back and forth, turning around their top.",
    ltobf: "Now and then turns letters into random glyphs of the same width, so the text looks like it's glitching.",
    ltkeybind: "Shows the key the player bound to a keybind. The text inside the effect goes in front of the key, and it updates when they rebind it.",
    ltlangkey: "Shows the text of the lang key inside it, with its effects. Add the key under Shared text, or use one from your own lang file."
  };

  var EFFECTS = {
    ltrgb: { label: "Rainbow", parse: function (t) { return { opts: {}, text: t }; }, write: function (o, t) { return t; } },
    ltcolor: { label: "Colour", parse: parseColor, write: function (o, t) {
      var parts = o.colors.map(function (c) { return "c=" + hex(c).slice(1).toUpperCase(); });
      if (o.wave !== 10) parts.push("w=" + num(o.wave));
      if (o.phase !== 1) parts.push("p=" + num(o.phase));
      if (o.uniform) parts.push("uniform");
      return parts.map(function (p) { return p + ";"; }).join("") + t;
    } },
    ltbob: { label: "Bob", def: [1, 2.5], parse: function (t) { return parseMotion(t, 1, 2.5); }, write: writeMotion(1, 2.5) },
    ltrotate: { label: "Swing", def: [15, 4], parse: function (t) { return parseMotion(t, 15, 4); }, write: writeMotion(15, 4) },
    ltobf: { label: "Glitch", parse: parseObf, write: function (o, t) {
      var parts = [];
      if (o.chance !== 0.1) parts.push("c=" + num(o.chance));
      if (o.duration !== 0.5) parts.push("d=" + num(o.duration));
      return parts.map(function (p) { return p + ";"; }).join("") + t;
    } },
    ltkeybind: { label: "Keybind", parse: parseKeybind, write: function (o, t) {
      if (!o.keybind) return t;
      return o.atEnd ? t + ";keybind=" + o.keybind : "keybind=" + o.keybind + ";" + t;
    } },
    ltlangkey: { label: "Lang key", parse: function (t) { return { opts: {}, text: t }; }, write: function (o, t) { return t; } }
  };

  function writeMotion(defA, defW) {
    return function (o, t) {
      var parts = [];
      if (o.amplitude !== defA) parts.push("a=" + num(o.amplitude));
      if (o.wave !== defW) parts.push("w=" + num(o.wave));
      if (o.phase !== 1) parts.push("p=" + num(o.phase));
      if (o.uniform) parts.push("uniform");
      return parts.map(function (p) { return p + ";"; }).join("") + t;
    };
  }

  // What a bit of text looks like with its tags and codes taken out (for card titles).
  function plain(text) {
    return resolve(text, { lang: buildLang(true) }).map(function (c) { return c.c; }).join("");
  }

  // =====================================================================
  // Rendering the page
  // =====================================================================

  var editorEl = document.getElementById("editor");
  var listEl = document.getElementById("item-list");
  var emptyEl = document.getElementById("item-empty");
  var statusEl = document.getElementById("status");
  var effectsEl = null, outputEl = null;

  function setStatus(text, kind) {
    statusEl.textContent = text || "";
    statusEl.className = "status" + (kind ? " " + kind : "");
  }

  function tip(text) {
    return el("span", { class: "tip", tabindex: "0", "aria-label": "Help" }, ["?", el("span", { class: "tip-text", role: "tooltip" }, withCode(text))]);
  }

  function renderItemList() {
    listEl.textContent = "";
    emptyEl.hidden = state.items.length > 0;
    state.items.forEach(function (item, i) {
      var bad = !ID_RE.test(item.id);
      var count = keyLines(item.always).length + keyLines(item.shift).length;
      var row = el("li", { class: "fish-row" + (i === state.current ? " current" : "") }, [
        el("button", { type: "button", class: "fish-item" + (bad ? " has-error" : ""), onclick: function () { select(i); } }, [
          el("span", { class: "name", text: plain(item.name) || item.id }),
          el("span", { class: "sub", text: item.id + " \u00b7 " + count + (count === 1 ? " line" : " lines") })
        ]),
        iconButton("clone", "icon-btn", "Duplicate item", function () {
          var copy = clone(item);
          state.items.splice(i + 1, 0, copy);
          select(i + 1);
        }),
        iconButton("trash", "icon-btn trash", "Delete item", function () {
          state.items.splice(i, 1);
          state.current = Math.min(state.current, state.items.length - 1);
          if (state.current < 0) state.current = 0;
          save(); renderAll();
        })
      ]);
      G.makeRowDraggable(listEl, row, i, function (from, to) {
        var cur = state.items[state.current];
        var moved = state.items.splice(from, 1)[0];
        state.items.splice(to, 0, moved);
        state.current = state.items.indexOf(cur);
        save(); renderItemList();
      });
      listEl.appendChild(row);
    });
  }

  function select(i) {
    state.current = i;
    save();
    renderAll();
  }

  function renderEditor() {
    editorEl.textContent = "";
    var item = currentItem();
    if (!item) {
      editorEl.appendChild(el("p", { class: "editor-empty", text: "Add an item with the + button to start writing tooltips." }));
      preview.canvas = null;
      return;
    }

    // ---------- preview ----------
    var canvas = el("canvas", { "aria-label": "In-game preview of the tooltip", role: "img" });
    preview.canvas = canvas;
    var shiftBox = el("input", { type: "checkbox" });
    shiftBox.checked = preview.shift;
    shiftBox.addEventListener("change", function () { preview.shift = shiftBox.checked; });
    var scaleSel = el("select", { "aria-label": "GUI scale" }, [1, 2, 3, 4].map(function (n) {
      return el("option", { value: String(n), text: "GUI scale " + n });
    }));
    scaleSel.value = String(preview.scale);
    scaleSel.addEventListener("change", function () { preview.scale = +scaleSel.value; });
    var stage = el("div", { class: "stage", title: "Click to hold or let go of Shift", onclick: function () {
      preview.shift = !preview.shift; shiftBox.checked = preview.shift;
    } }, [canvas]);
    editorEl.appendChild(el("div", { class: "preview" }, [
      el("div", { class: "preview-head" }, [
        el("h2", { text: "Preview" }),
        el("label", { class: "check" }, [shiftBox, el("span", { text: "Holding Shift" })]),
        scaleSel
      ]),
      stage,
      toolbar()
    ]));
    effectsEl = el("div", { class: "fx-list" });

    // ---------- item ----------
    var idInput = el("input", { type: "text", value: item.id, "aria-label": "Item id", spellcheck: "false", autocomplete: "off" });
    function checkId() { idInput.classList.toggle("invalid", !ID_RE.test(idInput.value)); }
    checkId();
    idInput.addEventListener("input", function () {
      item.id = idInput.value.trim();
      checkId(); save(); renderItemList(); renderOutput();
    });
    var nameInput = el("input", { type: "text", value: item.name, "aria-label": "Item name", spellcheck: "false", autocomplete: "off" });
    hookText(nameInput, "name", 0);
    editorEl.appendChild(el("details", { class: "section", open: true }, [
      el("summary", { text: "Item" }),
      el("div", { class: "body" }, [
        el("div", { class: "grid" }, [
          el("div", { class: "field" }, [el("span", {}, ["Item id", tip("Your item's id, like `mymod:magic_wand`. The lang keys are made from it.")]), idInput]),
          el("div", { class: "field name-row" }, [el("span", {}, ["Name", tip("The item's name, written to `item.<namespace>.<item>`. Leave it empty if your lang file already has one.\n\nItem names support effects too.")]), hlWrap(nameInput)])
        ]),
        el("div", { class: "subsection" }, [
          el("div", { class: "sub-head" }, [el("h3", { text: "Tooltip" }), addLineButton("always", "Always"), addLineButton("shift", "Shift")]),
          linesBlock("always", "Always", "Always shown under the item's name."),
          linesBlock("shift", "Shift", "Only shown while the player holds Shift. Until then, the item shows a [Shift] hint instead.")
        ])
      ])
    ]));

    // ---------- extra keys ----------
    editorEl.appendChild(extraSection());

    // ---------- output ----------
    editorEl.appendChild(el("details", { class: "section", open: true }, [
      el("summary", { text: "Output" }),
      outputEl = el("div", { class: "body" })
    ]));

    if (!active.input || !document.contains(active.input)) setActive("name", 0, nameInput);
    else renderEffects();
    renderOutput();
  }

  // Wires a text box to the item, and makes it the one the toolbar works on when focused.
  function hookText(input, field, index) {
    input.addEventListener("focus", function () { clearRange(input); if (active.input !== input) setActive(field, index, input); });
    input.addEventListener("input", function () { clearRange(input); setText(field, index, input.value); renderEffects(); });
    input.addEventListener("scroll", function () { if (input._mirror) input._mirror.scrollLeft = input.scrollLeft; });
    ["keyup", "click", "select"].forEach(function (ev) { input.addEventListener(ev, highlightEffect); });
    if (active.field === field && active.index === index && (!active.input || !document.contains(active.input))) {
      active.input = input;
      input.classList.add("active");
    }
  }

  // A see-through copy of a text box laid over it, used to mark the part an effect card edits
  // while the focus is in that card (a box only shows its own selection while focused).
  function hlWrap(input) {
    var mirror = el("div", { class: "hl-mirror", "aria-hidden": "true" });
    mirror.hidden = true;
    input._mirror = mirror;
    return el("span", { class: "hl" }, [input, mirror]);
  }

  function showRange(input, start, end) {
    var m = input && input._mirror;
    if (!m) return;
    var cs = getComputedStyle(input);
    ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth",
      "fontFamily", "fontSize", "fontWeight", "letterSpacing", "lineHeight"].forEach(function (k) { m.style[k] = cs[k]; });
    var v = input.value;
    m.textContent = "";
    m.appendChild(document.createTextNode(v.substring(0, start)));
    var mark = el("mark", { text: v.substring(start, end) });
    m.appendChild(mark);
    m.appendChild(document.createTextNode(v.substring(end)));
    m.hidden = false;
    // bring the marked part into view if the box is scrolled away from it
    var left = mark.offsetLeft - parseFloat(cs.paddingLeft), right = left + mark.offsetWidth;
    var inner = input.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (left < input.scrollLeft) input.scrollLeft = left;
    else if (right > input.scrollLeft + inner) input.scrollLeft = Math.min(left, right - inner);
    m.scrollLeft = input.scrollLeft;
  }

  function clearRange(input) {
    if (input && input._mirror) input._mirror.hidden = true;
    preview.mark = null;
  }

  var FX_BUTTONS = [
    { tag: "ltrgb", label: "Rainbow", cls: "fx-rgb", open: "" },
    { tag: "ltcolor", label: "Colour", open: "c=FFAA00;", desc: "Gives the text a colour." },
    { tag: "ltcolor", label: "Fade", open: "c=FF5555;c=5555FF;", desc: "Fades the text between two or more colours over time." },
    { tag: "ltbob", label: "Bob", open: "" },
    { tag: "ltrotate", label: "Swing", open: "" },
    { tag: "ltobf", label: "Glitch", open: "" },
    { tag: "ltkeybind", label: "Keybind", open: "keybind=key.use;", placeholder: "Press " },
    { tag: "ltlangkey", label: "Lang key", open: "", placeholder: "tooltip.mymod.shared" }
  ];

  function toolbar() {
    var fx = FX_BUTTONS.map(function (b) {
      return el("button", { type: "button", class: "ghost " + (b.cls || ""), text: b.label, title: b.desc || FX_DESC[b.tag], onmousedown: keepFocus, onclick: function () {
        wrapSelection("<" + b.tag + ">" + b.open, "</" + b.tag + ">", b.placeholder || "text");
      } });
    });
    var swatches = Object.keys(LEGACY_COLORS).map(function (code) {
      return el("button", { type: "button", class: "swatch", style: "background:" + hex(LEGACY_COLORS[code]), title: SECTION + code,
        "aria-label": "Colour code " + code, onmousedown: keepFocus, onclick: function () { formatCode(code); } });
    });
    var formats = [["l", "B", "b", "Bold"], ["o", "I", "i", "Italic"], ["n", "U", "u", "Underline"], ["m", "S", "s", "Strikethrough"],
      ["k", "?", "", "Obfuscated"], ["r", "Reset", "", "Reset formatting"]].map(function (f) {
      return el("button", { type: "button", class: "ghost fmt " + f[2], text: f[1], title: f[3] + " (" + SECTION + f[0] + ")",
        onmousedown: keepFocus, onclick: function () { formatCode(f[0]); } });
    });
    return el("div", { class: "tools" }, [
      el("div", { class: "toolbar" }, [el("span", { class: "label" }, ["Effects", tip("Select some text in the name or a line, then pick an effect to wrap it. The effect's options open under that text.")])].concat(fx)),
      el("div", { class: "toolbar" }, [el("span", { class: "label" }, ["Formatting", tip("Vanilla `\u00a7` codes. With text selected, the code goes in front and `\u00a7r` after it, so only that text changes.\n\nA code keeps going until `\u00a7r` or a colour code, and colour codes also turn bold, italic and the rest off.")])]
        .concat(swatches).concat(formats))
    ]);
  }

  // Toolbar buttons don't take focus away from the text box, so its selection stays.
  function keepFocus(e) { e.preventDefault(); }

  function formatCode(code) {
    var input = active.input;
    if (!input) return;
    var hasSel = input.selectionStart !== input.selectionEnd;
    if (hasSel && code !== "r") wrapSelection(SECTION + code, SECTION + "r", "");
    else wrapSelection(SECTION + code, "", "");
  }

  function addLineButton(field, title) {
    var item = currentItem();
    return el("button", { type: "button", class: "ghost small", text: "+ Add " + title + " line", onclick: function () {
      item[field].push("");
      active = { field: field, index: item[field].length - 1, input: null };
      save(); renderAll();
      if (active.input) active.input.focus();
    } });
  }

  // An item's always or shift lines. Hidden while there are none, so the Add buttons do the talking.
  function linesBlock(field, title, note) {
    var item = currentItem(), list = el("div", {});
    item[field].forEach(function (line, i) {
      var input = el("input", { type: "text", value: line, "aria-label": title + " line " + (i + 1), spellcheck: "false", autocomplete: "off" });
      hookText(input, field, i);
      var hidden = keyLines(item[field]).length <= i;
      var grip = el("span", { class: "grip", title: "Drag to move", "aria-hidden": "true" });
      grip.innerHTML = GRIP_ICON;
      var row = el("div", { class: "line-row" }, [
        grip,
        el("span", { class: "num", text: String(i), title: hidden ? "Not shown: an earlier line is \"hide\"" : "" }),
        hlWrap(input),
        iconButton("trash", "icon-btn trash", "Delete line", function () {
          item[field].splice(i, 1);
          if (active.field === field) active = { field: "name", index: 0, input: null };
          save(); renderAll();
        })
      ]);
      lineDrag(list, row, grip, field, i);
      list.appendChild(row);
    });
    var block = el("div", { class: "lines" }, [
      el("span", { class: "field-label" }, [title + " lines", tip(note + " A line that says `hide` stops the lines after it from showing.")]),
      list
    ]);
    block.hidden = !item[field].length;
    return block;
  }

  var GRIP_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';

  // Drag a line by its grip to move it within its own list. The row only turns draggable
  // while the grip is held, so selecting text in the box still works.
  var lineDragging = null;
  function lineDrag(list, row, grip, field, i) {
    function clearMarks() {
      Array.prototype.forEach.call(list.querySelectorAll(".drop-before, .drop-after"), function (r) { r.classList.remove("drop-before", "drop-after"); });
    }
    function after(ev) { var r = row.getBoundingClientRect(); return ev.clientY > r.top + r.height / 2; }
    grip.addEventListener("mousedown", function () { row.draggable = true; });
    grip.addEventListener("mouseup", function () { row.draggable = false; });
    row.addEventListener("dragstart", function (ev) {
      lineDragging = { field: field, from: i };
      ev.dataTransfer.effectAllowed = "move";
      ev.dataTransfer.setData("text/plain", String(i));
      row.classList.add("dragging");
    });
    row.addEventListener("dragend", function () {
      lineDragging = null; row.draggable = false;
      row.classList.remove("dragging"); clearMarks();
    });
    row.addEventListener("dragover", function (ev) {
      if (!lineDragging || lineDragging.field !== field) return;
      ev.preventDefault();
      ev.dataTransfer.dropEffect = "move";
      clearMarks();
      row.classList.add(after(ev) ? "drop-after" : "drop-before");
    });
    row.addEventListener("drop", function (ev) {
      if (!lineDragging || lineDragging.field !== field) return;
      ev.preventDefault();
      var from = lineDragging.from, to = i + (after(ev) ? 1 : 0);
      if (from < to) to--;
      lineDragging = null; clearMarks();
      if (to !== from) move(field, from, to);
    });
  }

  function move(field, from, to) {
    var arr = currentItem()[field];
    var v = arr.splice(from, 1)[0];
    arr.splice(to, 0, v);
    if (active.field === field && active.index === from) active = { field: field, index: to, input: null };
    save(); renderAll();
  }

  function extraSection() {
    var rows = el("div", {});
    state.extra.forEach(function (e, i) {
      var k = el("input", { type: "text", value: e.key, placeholder: "tooltip.mymod.shared", "aria-label": "Key", spellcheck: "false" });
      var v = el("input", { type: "text", value: e.value, placeholder: "Text", "aria-label": "Text", spellcheck: "false" });
      k.addEventListener("input", function () { e.key = k.value.trim(); save(); renderOutput(); });
      v.addEventListener("input", function () { e.value = v.value; save(); renderOutput(); });
      rows.appendChild(el("div", { class: "extra-row" }, [k, v, G.removeButton(function () {
        state.extra.splice(i, 1); save(); renderAll();
      }, "key")]));
    });
    return el("details", { class: "section", open: state.extra.length > 0 }, [
      el("summary", { text: "Shared text (" + state.extra.length + ")" }),
      el("div", { class: "body" }, [
        el("p", { class: "section-note" }, withCode("Extra lang keys for text you want to reuse. Show them in any line with the Lang key effect, like `<ltlangkey>tooltip.mymod.shared</ltlangkey>`. They're shared by every item here.")),
        rows,
        G.addButton("Add key", function () { state.extra.push({ key: "", value: "" }); save(); renderAll(); })
      ])
    ]);
  }

  // ---------- effect cards for the active text ----------

  function renderEffects() {
    if (!effectsEl) return;
    effectsEl.textContent = "";
    // The options sit right under the text they belong to.
    var anchor = active.input && (active.input.closest(".line-row") || active.input.closest(".grid"));
    if (anchor && anchor.nextSibling !== effectsEl) anchor.parentNode.insertBefore(effectsEl, anchor.nextSibling);
    var tags = findTags(getText(active.field, active.index), 0, 0);
    effectsEl.hidden = !tags.length;
    if (!tags.length) return;
    tags.forEach(function (t, i) { effectsEl.appendChild(effectCard(i)); });
    highlightEffect();
  }

  // Marks the card of the innermost effect around the caret.
  function highlightEffect() {
    if (!effectsEl || !active.input) return;
    var caret = active.input.selectionStart;
    var tags = findTags(getText(active.field, active.index), 0, 0), best = -1;
    tags.forEach(function (t, i) { if (caret >= t.start && caret <= t.end && (best < 0 || t.depth >= tags[best].depth)) best = i; });
    Array.prototype.forEach.call(effectsEl.querySelectorAll(".fx-card"), function (c, i) { c.classList.toggle("current", i === best); });
  }

  // A card for the i-th effect in the active text. It looks the tag up again on every edit,
  // since editing changes where the later tags sit.
  function effectCard(i) {
    var field = active.field, index = active.index;
    function tagNow() { return findTags(getText(field, index), 0, 0)[i]; }
    var t = tagNow(), fx = EFFECTS[t.tag];
    var text = getText(field, index);
    var parsed = fx.parse(text.substring(t.contentStart, t.contentEnd));

    function update(change) {
      var cur = tagNow();
      if (!cur) return;
      var s = getText(field, index);
      var p = fx.parse(s.substring(cur.contentStart, cur.contentEnd));
      change(p.opts);
      var next = s.substring(0, cur.contentStart) + fx.write(p.opts, p.text) + s.substring(cur.contentEnd);
      setText(field, index, next);
      if (active.input && active.field === field && active.index === index) active.input.value = next;
      title.querySelector(".sample").textContent = sampleOf(p.text);
      if (card.classList.contains("current")) mark();
    }

    // Marks this effect's text in the box and makes this the current card.
    function mark() {
      var cur = tagNow();
      if (!cur || !active.input) return;
      Array.prototype.forEach.call(effectsEl.querySelectorAll(".fx-card"), function (c) { c.classList.toggle("current", c === card); });
      showRange(active.input, cur.start, cur.end);
      preview.mark = { field: field, index: index, start: cur.start, end: cur.end };
    }

    function sampleOf(inner) {
      var shown = t.tag === "ltlangkey" ? inner : plain(inner);
      return shown.length > 40 ? shown.slice(0, 40) + "\u2026" : shown;
    }

    var title = el("span", { class: "title" }, [fx.label + " ", el("small", { class: "type-id", text: "<" + t.tag + ">" }), tip(FX_DESC[t.tag]), " ", el("span", { class: "sample", text: sampleOf(parsed.text) })]);
    var unwrap = el("button", { type: "button", class: "ghost small", text: "Remove", title: "Remove the effect, keeping its text", onclick: function () {
      var cur = tagNow(), s = getText(field, index);
      var p = fx.parse(s.substring(cur.contentStart, cur.contentEnd));
      var next = s.substring(0, cur.start) + p.text + s.substring(cur.end);
      setText(field, index, next);
      if (active.input) { active.input.value = next; clearRange(active.input); }
      renderEffects();
    } });

    var body = optionsFor(t.tag, parsed.opts, update);
    var card = el("div", { class: "card fx-card", style: "--depth:" + t.depth }, [
      el("div", { class: "card-head" + (body ? " divided" : "") }, [title, unwrap]),
      body
    ]);
    card.addEventListener("mousedown", mark);
    card.addEventListener("focusin", mark);
    return card;
  }

  function numberField(label, value, step, help, onChange, min) {
    var input = el("input", { type: "number", value: num(value), step: String(step), "aria-label": label });
    if (min !== undefined) input.min = String(min);
    input.addEventListener("input", function () {
      var v = parseFloat(input.value);
      if (!isNaN(v)) onChange(v);
    });
    return el("div", { class: "field" }, [el("span", {}, [label, help ? tip(help) : null]), input]);
  }

  function checkField(label, value, help, onChange) {
    var box = el("input", { type: "checkbox" });
    box.checked = value;
    box.addEventListener("change", function () { onChange(box.checked); });
    return el("label", { class: "check" }, [box, el("span", { text: label }), help ? tip(help) : null]);
  }

  function optionsFor(tag, o, update) {
    var phaseHelp = "How far apart in time the first and last letters are, in seconds. 0 makes every letter match.";
    if (tag === "ltrgb") return null;

    if (tag === "ltcolor") {
      var colorsEl = el("div", { class: "colors" });
      function drawColors(list) {
        colorsEl.textContent = "";
        list.forEach(function (c, ci) {
          var pick = el("input", { type: "color", value: hex(c), "aria-label": "Colour " + (ci + 1) });
          pick.addEventListener("input", function () {
            var v = parseInt(pick.value.slice(1), 16);
            update(function (opts) { opts.colors[ci] = v; });
          });
          colorsEl.appendChild(el("span", { class: "chip" }, [pick, list.length > 1 ? el("button", { type: "button", class: "ghost danger small", text: "\u00d7", "aria-label": "Remove colour", onclick: function () {
            update(function (opts) { opts.colors.splice(ci, 1); list = opts.colors.slice(); });
            drawColors(list);
          } }) : null]));
        });
        colorsEl.appendChild(el("button", { type: "button", class: "ghost small", text: "+ Colour", onclick: function () {
          update(function (opts) { opts.colors.push(0xFFFFFF); list = opts.colors.slice(); });
          drawColors(list);
        } }));
      }
      drawColors(o.colors.slice());
      return el("div", {}, [
        el("span", { class: "field-label", text: o.colors.length ? "Colours" : "Colours (none yet, so the text keeps its colour)" }),
        colorsEl,
        el("div", { class: "grid" }, [
          numberField("Seconds per loop", o.wave, 0.5, "How long it takes to go through every colour once. Only matters with 2 or more colours.", function (v) { update(function (opts) { opts.wave = v; }); }),
          numberField("Phase", o.phase, 0.1, phaseHelp, function (v) { update(function (opts) { opts.phase = v; }); }),
          checkField("Uniform", o.uniform, "Every letter shows the same colour at once.", function (v) { update(function (opts) { opts.uniform = v; }); })
        ])
      ]);
    }

    if (tag === "ltbob" || tag === "ltrotate") {
      var bob = tag === "ltbob";
      return el("div", { class: "grid" }, [
        numberField(bob ? "Height (pixels)" : "Angle (degrees)", o.amplitude, bob ? 0.5 : 5, bob ? "How far the letters move up and down." : "How far the letters swing each way.", function (v) { update(function (opts) { opts.amplitude = v; }); }),
        numberField(bob ? "Seconds per bob" : "Seconds per swing", o.wave, 0.5, null, function (v) { update(function (opts) { opts.wave = v; }); }),
        numberField("Phase", o.phase, 0.1, phaseHelp, function (v) { update(function (opts) { opts.phase = v; }); }),
        checkField("Uniform", o.uniform, "Every letter moves together.", function (v) { update(function (opts) { opts.uniform = v; }); })
      ]);
    }

    if (tag === "ltobf") {
      var out = el("output", { text: Math.round(o.chance * 100) + "%" });
      var range = el("input", { type: "range", min: "0", max: "1", step: "0.01", value: String(o.chance), "aria-label": "Chance" });
      range.addEventListener("input", function () {
        var v = parseFloat(range.value);
        out.textContent = Math.round(v * 100) + "%";
        update(function (opts) { opts.chance = v; });
      });
      return el("div", { class: "grid" }, [
        el("div", { class: "field" }, [el("span", {}, ["Chance", tip("Chance for each letter to glitch. Each letter rolls on its own.")]), el("div", { class: "range-row" }, [range, out])]),
        numberField("Seconds per glitch", o.duration, 0.1, "How long each glitch lasts before the letter rolls again.", function (v) { update(function (opts) { opts.duration = v; }); }, 0)
      ]);
    }

    if (tag === "ltkeybind") {
      var known = KEYBINDS.some(function (k) { return k.id === o.keybind; });
      var sel = el("select", { "aria-label": "Keybind" }, KEYBINDS.map(function (k) {
        return el("option", { value: k.id, text: k.label + " (" + (k.key === "Left Shift" ? "Shift" : k.key) + ")" });
      }).concat([el("option", { value: "", text: "Another keybind\u2026" })]));
      sel.value = known ? o.keybind : "";
      var custom = el("input", { type: "text", value: known ? "" : o.keybind, placeholder: "key.mymod.ability", "aria-label": "Keybind name", spellcheck: "false" });
      var customField = el("div", { class: "field" }, [el("span", {}, ["Keybind name", tip("The keybind's translation key, like `key.mymod.ability`. The preview shows the name itself, since it doesn't know your mod's keys. In game it shows the bound key.")]), custom]);
      customField.hidden = known;
      sel.addEventListener("change", function () {
        customField.hidden = !!sel.value;
        var v = sel.value || custom.value.trim();
        update(function (opts) { opts.keybind = v; });
      });
      custom.addEventListener("input", function () { update(function (opts) { opts.keybind = custom.value.trim(); }); });
      return el("div", { class: "grid" }, [el("div", { class: "field" }, [el("span", { text: "Keybind" }), sel]), customField]);
    }

    return null;
  }

  // ---------- output ----------

  function sortedLang() { return buildLang(false); }

  function javaString(s) {
    return "\"" + s.replace(/\\/g, "\\\\").replace(/"/g, "\\\"").replace(/\u00a7/g, "\\u00A7").replace(/\n/g, "\\n") + "\"";
  }

  function giveCommand(item) {
    var parts = [];
    var always = keyLines(item.always), shift = keyLines(item.shift);
    if (always.length) parts.push("libtooltips:tooltip_always=[" + always.map(function (l) { return JSON.stringify(l); }).join(",") + "]");
    if (shift.length) parts.push("libtooltips:tooltip_shift=[" + shift.map(function (l) { return JSON.stringify(l); }).join(",") + "]");
    return "/give @s " + item.id + (parts.length ? "[" + parts.join(",") + "]" : "");
  }

  function javaCode(item) {
    function list(lines) {
      if (!lines.length) return "List.of()";
      return "List.of(\n" + lines.map(function (l) { return "            " + javaString(l); }).join(",\n") + ")";
    }
    return "public class " + className(item.id) + " extends Item implements Tooltips.ItemTooltip\n{\n" +
      "    public " + className(item.id) + "(Properties properties)\n    {\n        super(properties);\n    }\n\n" +
      "    @Override\n    public List<String> getAlwaysTooltips(ItemStack stack)\n    {\n        return " + list(keyLines(item.always)) + ";\n    }\n\n" +
      "    @Override\n    public List<String> getShiftTooltips(ItemStack stack)\n    {\n        return " + list(keyLines(item.shift)) + ";\n    }\n}";
  }

  function className(id) {
    var path = id.split(":").pop().split("/").pop();
    var name = path.split(/[_.-]+/).map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join("");
    return /^[A-Za-z]/.test(name) ? name : "MyItem";
  }

  var OUTPUTS = [
    { id: "lang", label: "Lang file", note: "Paste these into your mod's `assets/<namespace>/lang/en_us.json`, or download the whole file from the sidebar. Covers every item here." },
    { id: "give", label: "Give command", note: "Gives one item with these tooltips stored on it as data components, without touching any lang file. Formatting codes can't be typed in chat, so use a command block for lines that have them." },
    { id: "java", label: "Java", note: "Builds the lines in code with the `Tooltips.ItemTooltip` interface, for tooltips that change with the stack." }
  ];

  function renderOutput() {
    if (!outputEl) return;
    var item = currentItem();
    outputEl.textContent = "";
    var out = OUTPUTS.filter(function (o) { return o.id === state.output; })[0] || OUTPUTS[0];
    var tabs = el("div", { class: "tabs" }, OUTPUTS.map(function (o) {
      return el("button", { type: "button", class: "ghost small" + (o.id === out.id ? " on" : ""), text: o.label, onclick: function () {
        state.output = o.id; save(); renderOutput();
      } });
    }));
    var text;
    var noComponents = state.version === "1.20.1" && out.id === "give";
    if (out.id === "lang") text = JSON.stringify(sortedLang(), null, 2);
    else if (out.id === "give") text = noComponents ? "" : giveCommand(item);
    else text = javaCode(item);
    var pre = el("pre", { class: "json", text: text });
    var copy = el("button", { type: "button", class: "clip-btn", text: "Copy", onclick: function () {
      navigator.clipboard.writeText(text).then(function () { flash(copy, "Copied"); }, function () { flash(copy, "Can't copy"); });
    } });
    outputEl.appendChild(tabs);
    outputEl.appendChild(el("p", { class: "section-note" }, withCode(out.note)));
    if (noComponents) {
      outputEl.appendChild(el("div", { class: "warnings", text: "Forge 1.20.1 doesn't have data components, so tooltips can't be stored on a single item. Use the lang file or the Java interface instead." }));
      return;
    }
    outputEl.appendChild(pre);
    outputEl.appendChild(el("div", { class: "out-actions" }, [copy]));
  }

  function renderAll() {
    renderItemList();
    renderEditor();
  }

  // =====================================================================
  // Sidebar controls
  // =====================================================================

  function bindConfig() {
    var c = state.config;
    var hint = document.getElementById("cfg-hint"), before = document.getElementById("cfg-before"), after = document.getElementById("cfg-after");
    var color = document.getElementById("cfg-color"), spaces = document.getElementById("cfg-spaces");
    hint.checked = c.hint; before.checked = c.before; after.checked = c.after; color.value = c.color; spaces.value = c.spaces;
    // the [Shift] hint's lang text, as a resource pack could change it
    [["cfg-shift-up", "shiftUp", "tooltip.libtooltips.generic.shift_up"], ["cfg-shift-down", "shiftDown", "tooltip.libtooltips.generic.shift_down"]].forEach(function (h) {
      var input = document.getElementById(h[0]);
      input.value = c[h[1]];
      input.addEventListener("input", function () { c[h[1]] = input.value; save(); });
      document.getElementById(h[0] + "-reset").addEventListener("click", function () { c[h[1]] = input.value = MOD_LANG[h[2]]; save(); });
    });
    hint.addEventListener("change", function () { c.hint = hint.checked; save(); });
    before.addEventListener("change", function () { c.before = before.checked; save(); });
    after.addEventListener("change", function () { c.after = after.checked; save(); });
    color.addEventListener("input", function () { c.color = color.value; save(); });
    document.getElementById("cfg-color-reset").addEventListener("click", function () { c.color = color.value = "#777777"; save(); });
    spaces.addEventListener("input", function () {
      var v = parseInt(spaces.value, 10);
      if (!isNaN(v)) { c.spaces = Math.max(0, Math.min(10, v)); save(); }
    });

    var version = document.getElementById("version");
    version.value = state.version;
    version.addEventListener("change", function () { state.version = version.value; save(); renderOutput(); });

    document.getElementById("add-item").addEventListener("click", function () {
      var item = newItem();
      // a fresh id, so two items don't write the same keys
      var n = 1;
      while (state.items.some(function (it) { return it.id === item.id; })) item.id = "mymod:item_" + (n++);
      if (n > 1) item.name = "Item " + (n - 1);
      state.items.push(item);
      active = { field: "name", index: 0, input: null };
      select(state.items.length - 1);
    });

    document.getElementById("download").addEventListener("click", function () {
      var blob = new Blob([JSON.stringify(sortedLang(), null, 2) + "\n"], { type: "application/json" });
      var a = el("a", { href: URL.createObjectURL(blob), download: "en_us.json" });
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      setStatus("Downloaded en_us.json.", "ok");
    });

    document.getElementById("clear-all").addEventListener("click", function () {
      if (!confirm("Remove every item and start over with the example?")) return;
      var keep = state.config;
      state = defaultState();
      state.config = keep;
      active = { field: "name", index: 0, input: null };
      save(); renderAll();
      setStatus("Started over.", "");
    });

    var file = document.getElementById("import-file");
    document.getElementById("import-btn").addEventListener("click", function () { file.click(); });
    file.addEventListener("change", function () {
      var f = file.files[0];
      file.value = "";
      if (f) f.text().then(importLang, function () { setStatus("Couldn't read that file.", "error"); });
    });
  }

  // Reads a lang file: every item with tooltip keys becomes an item here, and other
  // tooltip keys (shared text) go under Shared text.
  function importLang(text) {
    var lang;
    try { lang = JSON.parse(text); } catch (e) { setStatus("That file isn't valid JSON.", "error"); return; }
    if (!lang || typeof lang !== "object" || Array.isArray(lang)) { setStatus("That file isn't a lang file.", "error"); return; }
    var found = {}, order = [], extra = [];
    function itemFor(id) {
      if (!found[id]) { found[id] = { id: id, name: "", always: [], shift: [] }; order.push(id); }
      return found[id];
    }
    Object.keys(lang).forEach(function (key) {
      var v = lang[key];
      if (typeof v !== "string") return;
      var m = key.match(/^tooltip\.always\.([a-z0-9_-]+)\.([a-z0-9_.\/-]+)\.(\d+)$/);
      if (m) { itemFor(m[1] + ":" + m[2]).always[+m[3]] = v; return; }
      m = key.match(/^tooltip\.([a-z0-9_-]+)\.([a-z0-9_.\/-]+)\.(\d+)$/);
      if (m && m[1] !== "always" && m[1] !== "libtooltips") { itemFor(m[1] + ":" + m[2]).shift[+m[3]] = v; return; }
      if (/^tooltip\./.test(key) && !/^tooltip\.libtooltips\./.test(key)) extra.push({ key: key, value: v });
    });
    order.forEach(function (id) {
      var it = found[id], parts = id.split(":");
      var nameKey = "item." + parts[0] + "." + parts[1];
      if (typeof lang[nameKey] === "string") it.name = lang[nameKey];
      // keep lines in order up to the first missing number, like the mod does
      ["always", "shift"].forEach(function (f) {
        var lines = [];
        for (var i = 0; i < it[f].length && it[f][i] !== undefined; i++) lines.push(it[f][i]);
        it[f] = lines;
      });
    });
    if (!order.length && !extra.length) { setStatus("No LibTooltips keys found in that file.", "error"); return; }
    order.forEach(function (id) {
      var existing = state.items.findIndex(function (it) { return it.id === id; });
      if (existing >= 0) state.items[existing] = found[id]; else state.items.push(found[id]);
    });
    extra.forEach(function (e) {
      var existing = state.extra.findIndex(function (x) { return x.key === e.key; });
      if (existing >= 0) state.extra[existing] = e; else state.extra.push(e);
    });
    if (order.length) state.current = state.items.findIndex(function (it) { return it.id === order[0]; });
    active = { field: "name", index: 0, input: null };
    save(); renderAll();
    setStatus("Imported " + order.length + (order.length === 1 ? " item" : " items") + (extra.length ? " and " + extra.length + " shared " + (extra.length === 1 ? "key" : "keys") : "") + ".", "ok");
  }

  // The sidebar's sticky height follows the scroll area, like the generators.
  var scroller = document.querySelector(".content");
  function syncHeight() {
    if (scroller) document.documentElement.style.setProperty("--view-h", scroller.clientHeight + "px");
  }
  window.addEventListener("resize", syncHeight);
  syncHeight();

  bindConfig();
  renderAll();
  requestAnimationFrame(frame);
})();
