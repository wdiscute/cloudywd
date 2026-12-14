/*
 * LibTooltips floating tooltips
 *
 * One line tooltips (just an item name) slowly float up the page background, spinning in 3D.
 * Each one shows off a LibTooltips text effect (rainbow, colour, bob, swing, glitch) or
 * vanilla formatting (bold, italic, underline, strikethrough). They're drawn like the game,
 * with the vanilla tooltip box and Minecraft's font (ascii.png), the same way the tooltip
 * editor's preview draws them. They always sit behind everything else on the page.
 *
 * Usage: add this right after the header script on a page:
 *   <script src="/mods/libtooltips/floating-tooltips.js"></script>
 *
 * To add or change a tooltip, edit the TOOLTIPS list below. Each tooltip is a list of parts,
 * and each part is some text with its own effects:
 *   color: 0xRRGGBB                    plain colour (white when left out)
 *   colors: [0x.., 0x..], wave: 3      <ltcolor>: fades through the colours, wave = seconds per loop
 *   uniform: true (with colors)        every letter is the same colour instead of a wave
 *   rainbow: true                      <ltrgb>
 *   bob: { a: 1, w: 2.5 }              <ltbob>: a = how far it moves, w = seconds per bob
 *   swing: { a: 15, w: 4 }             <ltrotate>: a = angle, w = seconds per swing
 *   uniform: true (in bob or swing)    every letter moves together instead of in a wave
 *   glitch: { chance: .1, duration: .5 }  <ltobf>
 *   bold, italic, underlined, strikethrough: true
 */
(function () {
  var TOOLTIPS = [
    [{ text: "Prismatic Shard", rainbow: true, bold: true }],
    [{ text: "Broken", rainbow: true, strikethrough: true, glitch: { chance: 0.3, duration: 0.3 } }, { text: " Prism", color: 0xAAAAAA }],
    [{ text: "Molten Ingot", colors: [0xFF4400, 0xFFAA00, 0xFFE066], wave: 3, bob: { a: 0.6, w: 3 } }],
    [{ text: "Bouncy", color: 0x55FF55, bold: true, bob: { a: 2, w: 0.8 } }, { text: " Slime Ball", color: 0x55FF55 }],
    [{ text: "Wobbly Lantern", colors: [0xFFD27F, 0xFF9933], wave: 0.7, uniform: true, swing: { a: 15, w: 4 } }],
    [{ text: "Corrupted Tome", color: 0xAA00AA, italic: true, glitch: { chance: 0.25, duration: 0.4 } }],
    [{ text: "Ocean Pearl", colors: [0x55FFFF, 0x3D7BFF, 0xFFFFFF], wave: 4, bob: { a: 1, w: 4 } }],
    [{ text: "Royal", color: 0xFFAA00, bold: true, underlined: true, bob: { a: 1, w: 3, uniform: true } }, { text: " Crown", color: 0xFFAA00, bob: { a: 1, w: 3, uniform: true } }],
    [{ text: "Wooden", color: 0xAAAAAA, strikethrough: true }, { text: " Diamond Sword", colors: [0x55FFFF, 0xFFFFFF], wave: 2 }],
    [{ text: "Cursed Blade", color: 0xFF5555, swing: { a: 8, w: 1.5 }, glitch: { chance: 0.1, duration: 0.5 } }],
    [{ text: "Echoing Feather", italic: true, colors: [0xB48CFF, 0xFFFFFF], wave: 3, bob: { a: 1, w: 2.5 } }],
    [{ text: "Stick of " }, { text: "Truth", color: 0xFFFF55, bold: true, underlined: true }],
    [{ text: "Party", rainbow: true, bold: true, bob: { a: 1.5, w: 1 } }, { text: " Cake", color: 0xFF55FF }],
    [{ text: "Frost", colors: [0x55FFFF, 0xFFFFFF], wave: 2, bob: { a: 1, w: 2 } }, { text: "fire", colors: [0xFF5555, 0xFFAA00], wave: 1, swing: { a: 12, w: 1 } }, { text: " Blade", color: 0xAAAAAA }],
    [{ text: "Heart", color: 0xFF5555, bold: true, bob: { a: 1.2, w: 0.8, uniform: true } }, { text: "beat Locket", color: 0xFFAAAA }],
    [{ text: "Relic of ", color: 0xAAAAAA, italic: true }, { text: "Unknown", color: 0x555555, glitch: { chance: 0.9, duration: 0.2 } }],
    [{ text: "C", color: 0xFF5555 }, { text: "r", color: 0xFFAA00 }, { text: "a", color: 0xFFFF55 }, { text: "y", color: 0x55FF55 }, { text: "o", color: 0x55FFFF }, { text: "n", color: 0x5555FF }, { text: " Box", color: 0xFF55FF, italic: true }],
    [{ text: "Thunder", colors: [0xFFFF55, 0xFFFFFF], wave: 0.5, uniform: true, bold: true, glitch: { chance: 0.08, duration: 0.2 } }, { text: " Hammer", color: 0xAAAAAA }],
    [{ text: "Phantom Candle", colors: [0xFFFFFF, 0x55FFFF], wave: 2, uniform: true, italic: true, glitch: { chance: 0.05, duration: 0.6 } }],
    [{ text: "Jittery Spring", color: 0x55FF55, swing: { a: 25, w: 0.6 } }],
    [{ text: "Void Crystal", colors: [0x5500AA, 0xAA00FF, 0x220044], wave: 5, underlined: true, glitch: { chance: 0.15, duration: 0.5 } }],
    [{ text: "Seasick", colors: [0x55FF55, 0xAAFFAA], wave: 2, swing: { a: 10, w: 3, uniform: true } }, { text: " Compass", color: 0xAAAAAA }],
    [{ text: "Bubbling Potion", colors: [0x55FF55, 0x00AA00], wave: 1.5, bob: { a: 2, w: 1 } }],
    [{ text: "Sunset Shell", colors: [0xFF8855, 0xFF55AA, 0xAA55FF], wave: 5, bob: { a: 0.8, w: 3 } }],
    [{ text: "Sleepy", color: 0xAAAAAA, italic: true, swing: { a: 6, w: 5, uniform: true } }, { text: " Cat Charm", color: 0xFFAA00 }],
    [{ text: "Enchanted", colors: [0xAA55FF, 0xFF55FF, 0x5555FF], wave: 2, underlined: true }, { text: " Book", color: 0xFFFFFF }],
    [{ text: "Dizzy", rainbow: true, swing: { a: 20, w: 1.5 } }, { text: " Mushroom", color: 0xFF5555 }],
    [{ text: "Rusty", colors: [0xAA5500, 0xCC7744, 0x885533], wave: 6, glitch: { chance: 0.05, duration: 0.8 } }, { text: " Gear", color: 0xAAAAAA }],
    [{ text: "Star", color: 0xFFFF55, bold: true, bob: { a: 1, w: 2, uniform: true } }, { text: "fall", colors: [0xFFFF55, 0xFFFFFF], wave: 1.5, bob: { a: 2, w: 1.5 } }, { text: " Bow", color: 0xAAAAAA }],
    [{ text: "Haunted", colors: [0xFFFFFF, 0xAAAAAA], wave: 3, uniform: true, italic: true, glitch: { chance: 0.15, duration: 0.4 } }, { text: " Mirror", color: 0x55FFFF }],
    [{ text: "Lucky", color: 0x55FF55, bold: true, underlined: true, bob: { a: 1, w: 1.5, uniform: true } }, { text: " Clover", color: 0x00AA00 }],
    [{ text: "Warped Lens", colors: [0x55FFFF, 0x00AAAA, 0xAA00AA], wave: 3, italic: true, swing: { a: 6, w: 2 } }],
    [{ text: "Error ", color: 0xFF5555, bold: true }, { text: "404", color: 0xFF5555, glitch: { chance: 0.5, duration: 0.15 } }, { text: " Sword" }],
    [{ text: "Ember Seed", colors: [0xFF5500, 0xFFAA00], wave: 0.4, uniform: true, bob: { a: 0.8, w: 2 } }],
    [{ text: "Glacial", colors: [0xFFFFFF, 0xAAEEFF], wave: 4, bold: true }, { text: " Spike", color: 0x55FFFF, swing: { a: 5, w: 3 } }],
    [{ text: "Wind", color: 0xAAFFAA, swing: { a: 18, w: 2 } }, { text: " Chime", color: 0xFFFF55, bob: { a: 1, w: 1.2 } }],
    [{ text: "Disco", rainbow: true, bold: true, bob: { a: 1.5, w: 0.5 } }, { text: " Ball", color: 0xAAAAAA, italic: true }],
    [{ text: "Midnight Cloak", colors: [0x5555FF, 0xAA55FF, 0x3333AA], wave: 6, italic: true, underlined: true }],
    [{ text: "Honey Dipper", colors: [0xFFAA00, 0xFFDD55], wave: 3, italic: true, bob: { a: 0.5, w: 4 } }]
  ];
  var PX = 3;  // screen pixels per GUI pixel
  var PAD = 8; // GUI pixels around the box, room for text that bobs or swings past it
  var DEPTH = 3 * PX; // how thick the box is, in screen pixels
  var GAP = 1.5 * PX; // how far the text sticks out of the box, in screen pixels
  var RANDOM_MIN = 2.5, RANDOM_MAX = 4.5; // seconds between new tooltips

  // body becomes its own layer, so the tooltip layer (z-index -1) paints
  // right above the page background but below every other element.
  var style = document.createElement("style");
  style.textContent =
    "body{position:relative;z-index:0}" +
    ".lt-floating{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden}" +
    // .lt-tip moves it up and fades it (flat), .lt-spin turns it in 3D. Inside are slices of
    // the box, and slices of the text sticking out of it on both sides.
    ".lt-tip{position:absolute;left:0;top:0;will-change:transform,opacity}" +
    ".lt-spin{position:relative;transform-style:preserve-3d}" +
    ".lt-spin canvas{position:absolute;left:0;top:0;image-rendering:pixelated}" +
    ".lt-spin .lt-text{backface-visibility:hidden;-webkit-backface-visibility:hidden}" +
    // on/off button, bottom left
    ".lt-toggle{position:fixed;left:16px;bottom:16px;z-index:10;padding:8px 16px;" +
    "font:600 .95rem 'Outfit',system-ui,sans-serif;color:#f1ecff;cursor:pointer;" +
    "background:rgba(255,255,255,.07);border:1px solid rgba(205,190,255,.28);border-radius:999px;" +
    "-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);transition:background .15s,border-color .15s}" +
    ".lt-toggle:hover{background:rgba(255,255,255,.14);border-color:rgba(205,190,255,.6)}" +
    // "Copied!" where a tooltip was clicked: floats up and fades
    ".lt-copied{position:fixed;left:0;top:0;z-index:21;pointer-events:none;user-select:none;" +
    "font:700 1.1rem 'Outfit',system-ui,sans-serif;color:#f1ecff;text-shadow:0 2px 6px rgba(0,0,0,.45);" +
    "animation:lt-copied .9s ease-out forwards}" +
    "@keyframes lt-copied{0%{opacity:0;translate:-50% 0}15%{opacity:1}100%{opacity:0;translate:-50% -40px}}";
  document.head.appendChild(style);

  var layer = document.createElement("div");
  layer.className = "lt-floating";
  layer.setAttribute("aria-hidden", "true");
  document.body.insertBefore(layer, document.body.firstChild);

  // ---- Font (Minecraft's ascii.png, like the tooltip editor) ----------------

  var FONT = { img: null, widths: [], byWidth: {} };
  var fontImg = new Image();
  function fontLoaded() {
    if (FONT.img) return;
    var c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    var g = c.getContext("2d");
    g.drawImage(fontImg, 0, 0);
    var data = g.getImageData(0, 0, 128, 128).data;
    //glyph width is its rightmost visible column
    for (var code = 0; code < 256; code++)
    {
      var gx = (code % 16) * 8;
      var gy = Math.floor(code / 16) * 8;
      var right = -1;
      for (var x = 7; x >= 0 && right < 0; x--)
        for (var y = 0; y < 8; y++)
          if (data[((gy + y) * 128 + gx + x) * 4 + 3] > 0) right = x;
      FONT.widths[code] = right < 0 ? 0 : right + 1;
      //glyphs of each width, for glitched letters
      if (code > 32 && code < 127 && right >= 0) (FONT.byWidth[right + 1] = FONT.byWidth[right + 1] || []).push(code);
    }
    FONT.widths[32] = 3;
    FONT.img = fontImg;
    start();
  }
  fontImg.onload = fontLoaded;
  fontImg.src = "/mods/libtooltips/ascii.png";

  function advance(ch) { return FONT.widths[ch.c.charCodeAt(0)] + 1 + (ch.part.bold ? 1 : 0); }

  // ---- Effects (the same maths as the tooltip editor and the mod) -----------

  function hueToRgb(h) {
    h = (h - Math.floor(h)) * 6;
    var f = h - Math.floor(h);
    var q = Math.round(255 * (1 - f));
    var t = Math.round(255 * f);
    var i = Math.floor(h);
    if (i === 0) return (255 << 16) | (t << 8);
    if (i === 1) return (q << 16) | (255 << 8);
    if (i === 2) return (255 << 8) | t;
    if (i === 3) return (q << 8) | 255;
    if (i === 4) return (t << 16) | 255;
    return (255 << 16) | q;
  }

  function lerpColor(c1, c2, t) {
    var r = ((c1 >> 16) & 255) + ((((c2 >> 16) & 255) - ((c1 >> 16) & 255)) * t) | 0;
    var g = ((c1 >> 8) & 255) + ((((c2 >> 8) & 255) - ((c1 >> 8) & 255)) * t) | 0;
    var b = (c1 & 255) + (((c2 & 255) - (c1 & 255)) * t) | 0;
    return (r << 16) | (g << 8) | b;
  }

  function colorAt(colors, offset, duration, time) {
    var progress = ((time + offset) / duration) * colors.length;
    var index = ((Math.floor(progress) % colors.length) + colors.length) % colors.length;
    return lerpColor(colors[index], colors[(index + 1) % colors.length], progress - Math.floor(progress));
  }

  //a fixed number in [0, 1) for each pair of numbers
  function seeded(a, b) {
    var h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x632be5ab, 0xc2b2ae35);
    h ^= h >>> 15;
    h = Math.imul(h, 0x2c1b3c6d);
    h ^= h >>> 12;
    h = Math.imul(h, 0x297a2d39);
    h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }

  // where a letter is along its part, 0 to 1
  function along(ch) { return ch.n <= 1 ? 0 : ch.i / (ch.n - 1); }

  function charColor(ch, time) {
    var p = ch.part;
    if (p.rainbow) return hueToRgb((time * 0.1 + ch.i / 50) % 1);
    if (p.colors) return colorAt(p.colors, p.uniform ? 0 : along(ch), p.wave, time);
    if (p.color !== undefined) return p.color;
    return 0xFFFFFF;
  }

  function isGlitched(ch, seed, time) {
    var o = ch.part.glitch;
    if (!o) return false;
    //each letter rolls once per time slot, starting at its own offset
    var slot = Math.floor((time + seeded(ch.i + seed, 0) * o.duration) / o.duration);
    return seeded(ch.i + seed, slot + 1) < o.chance;
  }

  // ---- Drawing ---------------------------------------------------------------

  var scratch = document.createElement("canvas");
  scratch.width = 16;
  scratch.height = 10;
  var sg = scratch.getContext("2d");

  function hex(c) { return "#" + ("000000" + (c >>> 0).toString(16)).slice(-6); }

  function drawGlyph(g, code, x, y, color, italic) {
    sg.globalCompositeOperation = "source-over";
    sg.clearRect(0, 0, 16, 10);
    sg.drawImage(FONT.img, (code % 16) * 8, Math.floor(code / 16) * 8, 8, 8, 0, 0, 8, 8);
    sg.globalCompositeOperation = "source-in";
    sg.fillStyle = hex(color);
    sg.fillRect(0, 0, 16, 10);
    if (italic)
    {
      //top leans right
      g.save();
      g.transform(1, 0, -0.25, 1, x + 1.75, y);
      g.drawImage(scratch, 0, 0);
      g.restore();
    }
    else
    {
      g.drawImage(scratch, x, y);
    }
  }

  //one letter with its shadow, bold, underline and strikethrough
  function drawChar(g, ch, x, y, color, glitched) {
    var p = ch.part;
    var code = ch.c.charCodeAt(0);
    if (glitched && code !== 32)
    {
      var pool = FONT.byWidth[FONT.widths[code]];
      if (pool) code = pool[Math.floor(Math.random() * pool.length)];
    }
    var adv = advance(ch);
    var shadow = (color & 0xFCFCFC) >> 2;
    [[shadow, 1], [color, 0]].forEach(function (pass) {
      var c = pass[0];
      var o = pass[1];
      if (ch.c !== " ")
      {
        drawGlyph(g, code, x + o, y + o, c, p.italic);
        if (p.bold) drawGlyph(g, code, x + o + 1, y + o, c, p.italic);
      }
      g.fillStyle = hex(c);
      if (p.strikethrough) g.fillRect(x + o - 1, y + o + 3.5, adv + 1, 1);
      if (p.underlined) g.fillRect(x + o - 1, y + o + 8, adv + 1, 1);
    });
  }

  //letters with bob or swing are moved or turned on their own
  function drawLine(g, tip, x, y, time) {
    tip.chars.forEach(function (ch) {
      var adv = advance(ch);
      var color = charColor(ch, time);
      var glitched = isGlitched(ch, tip.seed, time);
      var m = ch.part.bob || ch.part.swing;
      if (m)
      {
        var offset = m.uniform ? 0 : along(ch);
        var diff = m.a * Math.sin(2 * Math.PI * ((time + offset) / m.w));
        g.save();
        //swing turns around the top middle of the letter
        if (ch.part.swing)
        {
          g.translate(x + adv / 2, y);
          g.rotate(diff * Math.PI / 180);
          g.translate(-(x + adv / 2), -y);
        }
        else
        {
          g.translate(0, diff);
        }
        drawChar(g, ch, x, y, color, glitched);
        g.restore();
      }
      else
      {
        drawChar(g, ch, x, y, color, glitched);
      }
      x += adv;
    });
  }

  //vanilla tooltip box, dark fill and purple gradient border
  function drawBox(g, x, y, w, h) {
    g.fillStyle = "rgba(16,0,16,0.94)";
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

  //only the text changes each frame, the box is drawn once
  function render(tip, time) {
    var g = tip.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, tip.width, tip.height);
    g.imageSmoothingEnabled = false;
    g.setTransform(PX, 0, 0, PX, 0, 0);
    drawLine(g, tip, PAD, PAD, time);
    //the rest of the text slices are copies, the back ones read the right way round when it turns
    tip.copies.forEach(function (c) {
      c.clearRect(0, 0, tip.width, tip.height);
      c.drawImage(tip.front, 0, 0);
    });
  }

  function layerCanvas(tip, transform) {
    var c = document.createElement("canvas");
    c.width = tip.width;
    c.height = tip.height;
    c.style.transform = transform;
    tip.spin.appendChild(c);
    return c;
  }

  // ---- Floating --------------------------------------------------------------

  var floating = [];

  //random spot, mostly in the left and right quarters, away from the page content
  function randomX(width) {
    var p = Math.random();
    if (p > 0.25 && p < 0.75 && Math.random() < 0.6)
    {
      p = Math.random() * 0.5;
      if (p >= 0.25) p += 0.5;
    }
    return p * window.innerWidth - width / 2;
  }

  function overlaps(a, b) {
    if (Math.abs(a.x + a.width / 2 - (b.x + b.width / 2)) > (a.width + b.width) / 2) return false;
    return Math.abs(a.y - b.y) < 140;
  }

  //y: where it starts (defaults to just below the bottom edge)
  function spawn(y) {
    var free = TOOLTIPS.filter(function (o) { return !floating.some(function (f) { return f.parts === o; }); });
    if (!free.length) return;
    var parts = free[Math.floor(Math.random() * free.length)];

    var chars = [];
    parts.forEach(function (part) {
      for (var i = 0; i < part.text.length; i++)
        chars.push({ c: part.text.charAt(i), part: part, i: i, n: part.text.length });
    });
    var w = 0;
    chars.forEach(function (ch) { w += advance(ch); });

    var tip = { parts: parts, chars: chars, w: w, seed: Math.floor(Math.random() * 1000) };
    tip.width = (w + PAD * 2) * PX;
    tip.height = (8 + PAD * 2) * PX;
    tip.el = document.createElement("div");
    tip.el.className = "lt-tip";
    tip.spin = document.createElement("div");
    tip.spin.className = "lt-spin";
    tip.spin.style.width = tip.width + "px";
    tip.spin.style.height = tip.height + "px";
    tip.el.appendChild(tip.spin);
    layer.appendChild(tip.el);

    //box
    var box = document.createElement("canvas");
    box.width = tip.width;
    box.height = tip.height;
    var g = box.getContext("2d");
    g.setTransform(PX, 0, 0, PX, 0, 0);
    drawBox(g, PAD, PAD, w, 8);
    //box slices from back to front, one per screen pixel of depth, the inside ones darker like an edge
    for (var z = -DEPTH / 2; z <= DEPTH / 2 + 0.01; z += 1)
    {
      var slice = layerCanvas(tip, "translateZ(" + z + "px)");
      slice.getContext("2d").drawImage(box, 0, 0);
      if (Math.abs(z) < DEPTH / 2 - 0.01) slice.style.filter = "brightness(.6)";
    }

    //text sticking out of the box on each side, one slice per screen pixel, the inside ones darker
    tip.copies = [];
    for (var d = GAP; d > 0; d--)
    {
      var outer = d === GAP;
      var front = layerCanvas(tip, "translateZ(" + (DEPTH / 2 + d) + "px)");
      var back = layerCanvas(tip, "rotateY(180deg) translateZ(" + (DEPTH / 2 + d) + "px)");
      front.className = "lt-text";
      back.className = "lt-text";
      if (!outer) front.style.filter = back.style.filter = "brightness(.55)";
      //the outer front slice is the one drawn on
      if (outer) tip.front = front;
      else tip.copies.push(front.getContext("2d"));
      tip.copies.push(back.getContext("2d"));
    }
    tip.g = tip.front.getContext("2d");
    tip.y = y === undefined ? window.innerHeight : y;
    //a few tries for a spot that doesn't cover another tooltip
    for (var tries = 0; tries < 10; tries++)
    {
      tip.x = randomX(tip.width);
      if (!floating.some(function (o) { return overlaps(tip, o); })) tries = 10;
    }
    tip.speed = 14 + Math.random() * 14; //px per second upwards
    tip.size = 0.75 + Math.random() * 0.45;
    //spins around, and rocks a little on the other two axes
    tip.ry = Math.random() * 360;
    tip.vy = (20 + Math.random() * 25) * (Math.random() < 0.5 ? -1 : 1);
    tip.phx = Math.random() * Math.PI * 2;
    tip.phz = Math.random() * Math.PI * 2;
    tip.age = 0;
    floating.push(tip);
  }

  var last = 0;
  var running = false;
  function tick(now) {
    if (off)
    {
      running = false;
      return;
    }
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    var time = Date.now() / 1000;
    var h = window.innerHeight;
    for (var i = floating.length - 1; i >= 0; i--)
    {
      var t = floating[i];
      t.age += dt;
      t.y -= t.speed * dt;
      t.ry += t.vy * dt;
      var rx = Math.sin(t.age * 0.7 + t.phx) * 15;
      var rz = Math.sin(t.age * 0.5 + t.phz) * 6;
      //fades in at the bottom and out at the top
      var fade = Math.min(1, (h - t.y) / 80, (t.y + t.height) / 80);
      t.el.style.transform = "translate(" + t.x + "px," + t.y + "px) scale(" + t.size + ")";
      t.el.style.opacity = Math.max(0, fade) * 0.9;
      t.spin.style.transform = "perspective(900px) rotateX(" + rx + "deg) rotateY(" + t.ry + "deg) rotateZ(" + rz + "deg)";
      render(t, time);
      if (t.y < -t.height)
      {
        t.el.remove();
        floating.splice(i, 1);
      }
    }
    requestAnimationFrame(tick);
  }

  function randomTooltip() {
    if (!document.hidden && !off) spawn();
    setTimeout(randomTooltip, (RANDOM_MIN + Math.random() * (RANDOM_MAX - RANDOM_MIN)) * 1000);
  }

  //some already partway up the screen
  function fill() {
    for (var n = Math.round(window.innerHeight / 180); n > 0; n--) spawn(Math.random() * window.innerHeight);
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(tick);
  }

  function start() {
    if (!off) fill();
    setTimeout(randomTooltip, 1500);
  }

  // ---- Copying a tooltip ------------------------------------------------------
  // Clicking a floating tooltip copies its text with LibTooltips tags and § codes,
  // ready to paste into the tooltip editor.

  var LEGACY_COLORS = {
    "0": 0x000000, "1": 0x0000AA, "2": 0x00AA00, "3": 0x00AAAA, "4": 0xAA0000, "5": 0xAA00AA, "6": 0xFFAA00, "7": 0xAAAAAA,
    "8": 0x555555, "9": 0x5555FF, "a": 0x55FF55, "b": 0x55FFFF, "c": 0xFF5555, "d": 0xFF55FF, "e": 0xFFFF55, "f": 0xFFFFFF
  };

  function num(n) { return String(Math.round(n * 1000) / 1000); }
  function hexCode(c) { return ("000000" + c.toString(16)).slice(-6).toUpperCase(); }

  function legacyCode(color) {
    for (var code in LEGACY_COLORS)
      if (LEGACY_COLORS[code] === color) return code;
    return null;
  }

  //options of <ltbob> and <ltrotate>, leaving out the defaults
  function motionOptions(m, defA, defW) {
    var out = "";
    if (m.a !== defA) out += "a=" + num(m.a) + ";";
    if (m.w !== defW) out += "w=" + num(m.w) + ";";
    if (m.uniform) out += "uniform;";
    return out;
  }

  //one part: § codes inside, then colour, glitch and motion tags around it
  function partMarkup(p) {
    var codes = "";
    var text = p.text;
    var legacy = p.color !== undefined ? legacyCode(p.color) : null;
    if (legacy && legacy !== "f") codes += "\u00a7" + legacy;
    if (p.bold) codes += "\u00a7l";
    if (p.italic) codes += "\u00a7o";
    if (p.underlined) codes += "\u00a7n";
    if (p.strikethrough) codes += "\u00a7m";
    text = codes + text;

    var tagged = false;
    if (p.rainbow)
    {
      text = "<ltrgb>" + text + "</ltrgb>";
      tagged = true;
    }
    else if (p.colors)
    {
      var opts = p.colors.map(function (c) { return "c=" + hexCode(c) + ";"; }).join("");
      if (p.wave !== 10) opts += "w=" + num(p.wave) + ";";
      if (p.uniform) opts += "uniform;";
      text = "<ltcolor>" + opts + text + "</ltcolor>";
      tagged = true;
    }
    else if (p.color !== undefined && !legacy)
    {
      text = "<ltcolor>c=" + hexCode(p.color) + ";" + text + "</ltcolor>";
      tagged = true;
    }
    if (p.glitch)
    {
      var g = "";
      if (p.glitch.chance !== 0.1) g += "c=" + num(p.glitch.chance) + ";";
      if (p.glitch.duration !== 0.5) g += "d=" + num(p.glitch.duration) + ";";
      text = "<ltobf>" + g + text + "</ltobf>";
      tagged = true;
    }
    if (p.bob)
    {
      text = "<ltbob>" + motionOptions(p.bob, 1, 2.5) + text + "</ltbob>";
      tagged = true;
    }
    if (p.swing)
    {
      text = "<ltrotate>" + motionOptions(p.swing, 15, 4) + text + "</ltrotate>";
      tagged = true;
    }
    //codes outside a tag carry on into the next part, so they're reset
    if (!tagged && codes) text += "\u00a7r";
    return text;
  }

  function markup(parts) {
    return parts.map(partMarkup).join("").replace(/\u00a7r$/, "");
  }

  //clicks on these never copy a tooltip behind them
  var SKIP = "a, button, input, select, textarea, label, summary, [contenteditable], [role=button], .site";

  //a click on a panel (anything with its own background or blur) hits the panel, not a tooltip behind it
  function onPanel(el) {
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement)
    {
      var cs = getComputedStyle(el);
      var bg = cs.backgroundColor;
      var clearBg = bg === "transparent" || /rgba\(.*,\s*0\)$/.test(bg);
      var blur = cs.backdropFilter && cs.backdropFilter !== "none";
      if (!clearBg || cs.backgroundImage !== "none" || blur) return true;
    }
    return false;
  }

  function tooltipAt(x, y) {
    for (var i = floating.length - 1; i >= 0; i--)
    {
      var r = floating[i].el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return floating[i];
    }
    return null;
  }

  function showCopied(x, y, text) {
    var pop = document.createElement("div");
    pop.className = "lt-copied";
    pop.setAttribute("role", "status");
    pop.textContent = text;
    pop.style.left = x + "px";
    pop.style.top = (y - 20) + "px";
    document.body.appendChild(pop);
    setTimeout(function () { pop.remove(); }, 900);
  }

  document.addEventListener("click", function (e) {
    if (off) return;
    if (e.button !== 0) return;
    if (!(e.target instanceof Element)) return;
    if (e.target.closest(SKIP)) return;
    if (onPanel(e.target)) return;
    var tip = tooltipAt(e.clientX, e.clientY);
    if (!tip) return;
    navigator.clipboard.writeText(markup(tip.parts))
      .then(function () { showCopied(e.clientX, e.clientY, "Copied!"); })
      .catch(function () { showCopied(e.clientX, e.clientY, "Couldn't copy"); });
  });

  // ---- On/off button (remembered in the browser) ------------------------------

  var OFF_KEY = "lt-floating-off";
  var off = false;
  try { off = localStorage.getItem(OFF_KEY) === "1"; } catch (e) {}

  var toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "lt-toggle";
  function updateToggle() {
    toggle.textContent = off ? "Show tooltips" : "Hide tooltips";
    toggle.setAttribute("aria-pressed", off ? "true" : "false");
  }
  updateToggle();
  document.body.appendChild(toggle);

  toggle.addEventListener("click", function () {
    off = !off;
    try { localStorage.setItem(OFF_KEY, off ? "1" : "0"); } catch (e) {}
    updateToggle();
    if (off)
    {
      floating.forEach(function (t) { t.el.remove(); });
      floating = [];
    }
    else if (FONT.img)
    {
      fill();
    }
  });

  //font already cached from the last page: start on the first frame
  if (fontImg.complete && fontImg.naturalWidth) fontLoaded();
})();
