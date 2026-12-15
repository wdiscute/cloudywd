/*
 * wd's Selling Bin falling emeralds
 *
 * Emeralds slowly fall down the page background. Clicking one collects it:
 * a "+1" (or "+9" for a Block of Emerald) pops up, and it flies to the counter,
 * which keeps the total collected (saved in the browser, shared by every page
 * that has the emeralds). The counter shows up after the first emerald.
 * Emeralds always sit behind everything else on the page, and clicks on
 * panels (wiki article, generator boxes...) don't collect the ones behind them.
 *
 * Usage: add this right after the header script on a page:
 *   <script src="/mods/wds-selling-bin/emeralds.js"></script>
 * The counter sits in the bottom left corner. Add data-counter="center" to the
 * script tag to put it at the bottom center instead (the landing page does).
 */
(function () {
  var script = document.currentScript;
  var CENTER = !!(script && script.dataset.counter === "center");
  // Minecraft's emerald item texture (16x16)
  var SRC = "/mods/wds-selling-bin/emerald.png";
  // Rarely a Block of Emerald falls instead, worth 9 emeralds
  var BLOCK_SRC = "/mods/wds-selling-bin/emerald_block.png";
  var BLOCK_CHANCE = 0.03; // 3% of falling emeralds
  var BLOCK_WORTH = 9;
  var PX = 3;          // screen pixels per texture pixel
  var SIZE = 16 * PX;
  var RANDOM_MIN = 0.5, RANDOM_MAX = 1.3; // seconds between falling emeralds
  var SLAB_TILT_X = 35, SLAB_TILT_Y = 50; // most an emerald tilts away from facing the screen, in degrees
  var MIDDLE_SKIP = 0.6; // chance an emerald that starts in the middle 50% moves out to the sides
  var TOTAL_KEY = "sb-emeralds";

  // body becomes its own layer, so the emerald layer (z-index -1) paints
  // right above the page background but below every other element.
  var style = document.createElement("style");
  style.textContent =
    "body{position:relative;z-index:0}" +
    ".sb-emeralds{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden}" +
    // Each falling emerald: .sb-gem moves it down and fades it (flat), .sb-spin turns it in 3D,
    // and the faces are the textures. (Opacity on the 3D part itself would flatten it.)
    ".sb-gem{position:absolute;left:0;top:0;width:" + SIZE + "px;height:" + SIZE + "px;will-change:transform,opacity}" +
    ".sb-spin{position:absolute;inset:0;transform-style:preserve-3d}" +
    ".sb-spin img{position:absolute;left:0;top:0;width:" + SIZE + "px;height:" + SIZE + "px;" +
    "image-rendering:pixelated;user-select:none;backface-visibility:visible}" +
    // Collected emeralds fly to the counter above everything else
    ".sb-fly{position:fixed;left:0;top:0;z-index:20;width:" + SIZE + "px;height:" + SIZE + "px;" +
    "image-rendering:pixelated;pointer-events:none;transition:transform .55s cubic-bezier(.5,-.3,.7,1),opacity .55s}" +
    // Counter, in header.js's bottom left corner (or bottom center)
    ".sb-count{" +
    "display:flex;align-items:center;gap:8px;padding:8px 16px 8px 12px;font-size:.95rem;font-weight:600;" +
    "color:#e6fffa;background:rgba(255,255,255,.07);border:1px solid rgba(170,235,220,.28);border-radius:999px;" +
    "-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);user-select:none;transition:transform .15s}" +
    ".sb-count.bump{transform:scale(1.12)}" +
    ".sb-count.center{position:fixed;left:50%;bottom:16px;z-index:10;transform:translateX(-50%)}" +
    ".sb-count.center.bump{transform:translateX(-50%) scale(1.12)}" +
    ".sb-count img{width:24px;height:24px;image-rendering:pixelated}" +
    // effects turned off (button from header.js)
    "html.fx-off .sb-emeralds,html.fx-off .sb-count{display:none}" +
    // "+1" / "+9" where the emerald was collected: floats up and fades
    ".sb-plus{position:fixed;left:0;top:0;z-index:21;pointer-events:none;user-select:none;" +
    "font-size:1.3rem;font-weight:700;color:#9ff7bd;text-shadow:0 2px 6px rgba(0,0,0,.45);" +
    "animation:sb-plus .9s ease-out forwards}" +
    ".sb-plus.big{font-size:1.8rem;color:#c8ffd9}" +
    "@keyframes sb-plus{0%{opacity:0;translate:-50% 0}15%{opacity:1}100%{opacity:0;translate:-50% -44px}}";
  document.head.appendChild(style);

  var layer = document.createElement("div");
  layer.className = "sb-emeralds";
  layer.setAttribute("aria-hidden", "true");
  document.body.insertBefore(layer, document.body.firstChild);

  // Clicks on these never collect an emerald behind them.
  var SKIP = "a, button, input, select, textarea, label, summary, [contenteditable], [role=button], .site, .sb-count";

  var emeralds = [];
  var running = false;

  // A click on a panel (anything with its own background or blur, like the wiki article
  // or the generator's boxes) hits the panel, not an emerald hidden behind it.
  function onPanel(el) {
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      var cs = getComputedStyle(el);
      var bg = cs.backgroundColor;
      var clearBg = bg === "transparent" || /rgba\(.*,\s*0\)$/.test(bg);
      var blur = cs.backdropFilter && cs.backdropFilter !== "none";
      if (!clearBg || cs.backgroundImage !== "none" || blur) return true;
    }
    return false;
  }

  document.addEventListener("click", function (e) {
    if (e.button !== 0) return;
    if (!(e.target instanceof Element) || e.target.closest(SKIP) || onPanel(e.target)) return;
    var sel = window.getSelection && window.getSelection();
    if (sel && !sel.isCollapsed) return; // was selecting text, not clicking
    collectAt(e.clientX, e.clientY);
  });

  // Collects the top-most emerald under the point (a few px extra so it's easy to hit on touch).
  function collectAt(x, y) {
    var PAD = 8;
    for (var i = emeralds.length - 1; i >= 0; i--) {
      var m = emeralds[i];
      var r = m.el.getBoundingClientRect();
      if (x >= r.left - PAD && x <= r.right + PAD && y >= r.top - PAD && y <= r.bottom + PAD) {
        emeralds.splice(i, 1);
        m.el.remove();
        showPlus(r.left + r.width / 2, r.top, m.worth);
        flyToCounter(r.left, r.top, m);
        return true;
      }
    }
    return false;
  }

  // The 3D faces. A block is a cube with the texture on all six sides, shaded like in
  // Minecraft (top brightest, bottom darkest). An emerald is a thin slab like a dropped
  // item: copies of the texture stacked one texture pixel deep, so its edges show when it turns.
  var HALF = SIZE / 2;
  var CUBE = [
    ["translateZ(" + HALF + "px)", 0.8],
    ["rotateY(180deg) translateZ(" + HALF + "px)", 0.8],
    ["rotateY(90deg) translateZ(" + HALF + "px)", 0.6],
    ["rotateY(-90deg) translateZ(" + HALF + "px)", 0.6],
    ["rotateX(90deg) translateZ(" + HALF + "px)", 1],
    ["rotateX(-90deg) translateZ(" + HALF + "px)", 0.5]
  ];
  var SLAB = [];
  for (var z = -PX / 2; z <= PX / 2 + 0.01; z += PX / 4) {
    // the outside faces are full brightness, the ones in between darker, like the item's edge
    SLAB.push(["translateZ(" + z + "px)", Math.abs(z) > PX / 2 - 0.01 ? 1 : 0.7]);
  }
  function makeFaces(spin, src, faces) {
    faces.forEach(function (f) {
      var img = document.createElement("img");
      img.src = src;
      img.alt = "";
      img.style.transform = f[0];
      if (f[1] < 1) img.style.filter = "brightness(" + f[1] + ")";
      spin.appendChild(img);
    });
  }
  // Random turning speed in degrees per second, either direction.
  function turn(min, max) { return (min + Math.random() * (max - min)) * (Math.random() < 0.5 ? -1 : 1); }

  // Would an emerald starting at (x, y) falling at `speed` come close to `o` before it
  // leaves the screen? Both fall in straight lines, so the gap between them changes
  // steadily: checking the start, the end, and the moment they'd pass each other covers it.
  var GAP = SIZE * 1.3; // how close (center to center) counts as too close
  function wouldMeet(x, y, speed, o) {
    if (Math.abs(x - o.x) >= GAP) return false;
    var end = (window.innerHeight + SIZE - y) / speed; // seconds until the new one is gone
    var dy = y - o.y, dv = speed - o.speed;            // gap at time t: dy + dv * t
    var times = [0, end];
    if (dv !== 0) { var cross = -dy / dv; if (cross > 0 && cross < end) times.push(cross); }
    return times.some(function (t) { return Math.abs(dy + dv * t) < GAP; });
  }
  // A spot and speed that keep clear of every emerald already falling. After a few tries
  // (a crowded screen) it settles for the last one.
  function clearSpot(y) {
    var x, speed;
    for (var tries = 0; tries < 12; tries++) {
      x = randomX() - SIZE / 2;
      speed = 45 + Math.random() * 35; // px per second downwards
      if (!emeralds.some(function (o) { return wouldMeet(x, y, speed, o); })) break;
    }
    return { x: x, speed: speed };
  }

  // y: where it starts (defaults to just above the top edge)
  function spawn(y) {
    if (document.documentElement.classList.contains("fx-off")) return;
    if (y === undefined) y = -SIZE * 2;
    var spot = clearSpot(y);
    var block = Math.random() < BLOCK_CHANCE;
    var src = block ? BLOCK_SRC : SRC;
    var gem = document.createElement("div");
    gem.className = "sb-gem";
    var spin = document.createElement("div");
    spin.className = "sb-spin";
    makeFaces(spin, src, block ? CUBE : SLAB);
    gem.appendChild(spin);
    layer.appendChild(gem);
    emeralds.push({
      el: gem,
      spin: spin,
      src: src,
      worth: block ? BLOCK_WORTH : 1,
      x: spot.x,
      y: y,
      speed: spot.speed,                    // px per second downwards
      // starting angle and how fast it rolls around each axis
      // Blocks tumble freely. Emeralds spin flat (around the axis pointing at you) and only
      // rock back and forth a bit on the other two, so they mostly face the screen
      // instead of showing their 1 pixel thin edge.
      slab: !block,
      rx: Math.random() * 360, ry: Math.random() * 360, rz: Math.random() * 360,
      vx: turn(40, 130), vy: turn(60, 160), vz: block ? turn(15, 60) : turn(40, 110),
      wx: 0.8 + Math.random() * 0.8, wy: 0.9 + Math.random() * 0.9, // rocking speeds (emeralds)
      phx: Math.random() * Math.PI * 2, phy: Math.random() * Math.PI * 2,
      age: 0
    });
    if (!running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(tick);
    }
  }

  function randomX() {
    var p = Math.random();
    if (p > 0.25 && p < 0.75 && Math.random() < MIDDLE_SKIP) {
      // move it to a random spot in the left or right quarter instead
      p = Math.random() * 0.5;
      if (p >= 0.25) p += 0.5;
    }
    return p * window.innerWidth;
  }

  var last = 0;
  function tick(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    var h = window.innerHeight;
    for (var i = emeralds.length - 1; i >= 0; i--) {
      var m = emeralds[i];
      m.age += dt;
      m.y += m.speed * dt;
      m.rz += m.vz * dt;
      if (m.slab) {
        m.rx = Math.sin(m.age * m.wx + m.phx) * SLAB_TILT_X;
        m.ry = Math.sin(m.age * m.wy + m.phy) * SLAB_TILT_Y;
      } else { m.rx += m.vx * dt; m.ry += m.vy * dt; }
      var fade = m.y > h - 40 ? Math.max(0, (h + SIZE - m.y) / (40 + SIZE)) : 1; // fade out at the bottom
      m.el.style.transform = "translate(" + m.x + "px," + m.y + "px)";
      m.el.style.opacity = fade;
      m.spin.style.transform = "perspective(" + (SIZE * 8) + "px) rotateX(" + m.rx + "deg) rotateY(" + m.ry + "deg) rotateZ(" + m.rz + "deg)";
      if (m.y > h + SIZE) {
        m.el.remove();
        emeralds.splice(i, 1);
      }
    }
    if (emeralds.length) requestAnimationFrame(tick);
    else running = false;
  }

  function randomEmerald() {
    if (!document.hidden) spawn();
    setTimeout(randomEmerald, (RANDOM_MIN + Math.random() * (RANDOM_MAX - RANDOM_MIN)) * 1000);
  }
  // The page opens with emeralds already partway down the screen, about as many as
  // would be there after falling for a while.
  for (var n = Math.round(window.innerHeight / 60); n > 0; n--) spawn(Math.random() * (window.innerHeight - SIZE));
  setTimeout(randomEmerald, 400);

  // ---- Counter ------------------------------------------------------------

  function loadTotal() {
    try { return parseInt(localStorage.getItem(TOTAL_KEY), 10) || 0; } catch (e) { return 0; }
  }
  function saveTotal(n) {
    try { localStorage.setItem(TOTAL_KEY, String(n)); } catch (e) {}
  }

  var total = loadTotal();
  var counter = null;
  function updateCounter() {
    if (!total) return; // nothing collected yet
    if (!counter) {
      counter = document.createElement("div");
      counter.className = "sb-count" + (CENTER ? " center" : "");
      counter.setAttribute("role", "status");
      counter.innerHTML = '<img src="' + SRC + '" alt=""><span></span>';
      if (CENTER) document.body.appendChild(counter);
      else document.querySelector(".fx-corner").appendChild(counter);
    }
    counter.querySelector("span").textContent = total.toLocaleString();
    counter.setAttribute("aria-label", total + (total === 1 ? " emerald" : " emeralds") + " collected");
  }
  updateCounter();

  // "+1" / "+9" floating up from where the emerald was.
  function showPlus(x, y, worth) {
    var plus = document.createElement("div");
    plus.className = "sb-plus" + (worth > 1 ? " big" : "");
    plus.setAttribute("aria-hidden", "true");
    plus.textContent = "+" + worth;
    plus.style.left = x + "px";
    plus.style.top = (y - 10) + "px";
    document.body.appendChild(plus);
    setTimeout(function () { plus.remove(); }, 900);
  }

  // The clicked emerald (or block) flies down into the counter, which then ticks up by its worth.
  function flyToCounter(x, y, m) {
    total += m.worth;
    saveTotal(total);
    var first = !counter;
    updateCounter();
    if (first) return; // the counter just appeared with the emerald in it
    var target = counter.querySelector("img").getBoundingClientRect();
    var fly = document.createElement("img");
    fly.src = m.src;
    fly.alt = "";
    fly.className = "sb-fly";
    fly.style.transform = "translate(" + x + "px," + y + "px)";
    document.body.appendChild(fly);
    counter.querySelector("span").textContent = (total - m.worth).toLocaleString(); // ticks up when it lands
    fly.getBoundingClientRect(); // start the transition from the emerald's spot
    fly.style.transform = "translate(" + target.left + "px," + target.top + "px) scale(.85)";
    fly.style.opacity = "0.6";
    setTimeout(function () {
      fly.remove();
      updateCounter();
      counter.classList.add("bump");
      setTimeout(function () { counter.classList.remove("bump"); }, 150);
    }, 550);
  }
})();
