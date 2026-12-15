/*
 * Artisan Machines page machines
 *
 * A few of the mod's machines sit along the bottom of the page, and raw goods
 * slowly drift across the background. Drag a good onto a machine that takes it
 * and the machine starts working (it bobs, like in the mod, with a progress bar).
 * When it's done the artisan good pops out with a "+1" and flies to the counter,
 * which keeps how many goods were made (saved in the browser). The counter shows
 * up after the first good.
 * Everything sits behind the page content, and panels or links in front of a
 * good stop it from being picked up.
 *
 * Goods use the mod's own textures from the wiki's icon folder. Machines are drawn from
 * their real 3D block models (wiki/data/models.json) by the wiki's model renderer.
 * Finished goods and the apple are the mod's textures in /mods/artisan-machines/goods/.
 *
 * Usage: add this right after the header script on a page:
 *   <script src="/mods/artisan-machines/machines.js"></script>
 */
(function () {
  var ICONS = "/mods/artisan-machines/wiki/data/icons/";
  // "goods:x" are the mod's artisan good textures in /mods/artisan-machines/goods/
  function icon(id) {
    var p = id.split(":");
    if (p[0] === "goods") return "/mods/artisan-machines/goods/" + p[1] + ".png";
    return ICONS + p[0] + "/" + p[1] + ".png";
  }

  // machine -> what goes in -> what comes out
  var MACHINES = [
    { id: "artisan_machines:fish_smoker", recipes: { "minecraft:cod": "minecraft:cooked_cod", "minecraft:salmon": "minecraft:cooked_salmon" } },
    { id: "artisan_machines:wine_keg", recipes: { "goods:apple": "goods:apple_juice", "minecraft:glow_berries": "goods:solaris_wine" } },
    { id: "artisan_machines:mayonnaise_machine", recipes: { "minecraft:egg": "goods:mayonnaise", "minecraft:milk_bucket": "goods:cheese" } },
    { id: "artisan_machines:loom", recipes: { "minecraft:string": "minecraft:white_wool" } }
  ];
  var INPUTS = [];
  MACHINES.forEach(function (m) { for (var k in m.recipes) INPUTS.push(k); });

  var PX = 3;               // screen pixels per texture pixel
  var SIZE = 16 * PX;       // drifting goods
  var MSIZE = 16 * 5;       // machines
  var WORK_TIME = 3;        // seconds a machine works
  var RANDOM_MIN = 0.6, RANDOM_MAX = 1.2; // seconds between new goods
  var MAX_GOODS = 14;
  var TOTAL_KEY = "am-goods";

  var style = document.createElement("style");
  style.textContent =
    "body{position:relative;z-index:0}" +
    // link buttons blur the goods drifting behind them, like on the Starcatcher page
    ".btn:not(.main){-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}" +
    ".am-layer{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden}" +
    ".am-layer img,.am-drag,.am-fly,.am-count img{image-rendering:pixelated;user-select:none;-webkit-user-drag:none}" +
    ".am-good{position:absolute;left:0;top:0;width:" + SIZE + "px;height:" + SIZE + "px;will-change:transform;filter:drop-shadow(0 3px 4px rgba(0,0,0,.35))}" +
    // machines along the bottom
    ".am-row{position:absolute;left:0;right:0;bottom:18px;display:flex;justify-content:center;gap:clamp(18px,6vw,80px)}" +
    ".am-machine{position:relative;width:" + MSIZE + "px;height:" + MSIZE + "px;transition:transform .15s,filter .15s}" +
    ".am-machine>img{width:100%;height:100%;image-rendering:auto;filter:drop-shadow(0 4px 6px rgba(0,0,0,.4))}" +
    ".am-machine.ok{transform:translateY(-4px);filter:drop-shadow(0 0 10px var(--focus,#ff9a8f))}" +
    ".am-machine.hover{transform:translateY(-8px) scale(1.08)}" +
    ".am-machine.working>img{animation:am-bob .5s ease-in-out infinite alternate}" +
    "@keyframes am-bob{from{translate:0 0;scale:1 1}to{translate:0 -3px;scale:1.04 .96}}" +
    ".am-bar{position:absolute;left:12%;right:12%;top:-12px;height:6px;border-radius:3px;background:rgba(0,0,0,.4);overflow:hidden;opacity:0;transition:opacity .2s}" +
    ".am-machine.working .am-bar{opacity:1}" +
    ".am-bar i{display:block;height:100%;width:0;background:var(--focus,#ff9a8f)}" +
    // the good being dragged, above everything
    ".am-drag{position:fixed;left:0;top:0;z-index:30;width:" + SIZE + "px;height:" + SIZE + "px;pointer-events:none;filter:drop-shadow(0 6px 8px rgba(0,0,0,.45))}" +
    "html.am-dragging,html.am-dragging *{cursor:grabbing!important}" +
    ".am-fly{position:fixed;left:0;top:0;z-index:20;width:" + SIZE + "px;height:" + SIZE + "px;pointer-events:none;transition:transform .6s cubic-bezier(.5,-.3,.7,1),opacity .6s}" +
    // counter, in header.js's bottom left corner
    ".am-count{display:flex;align-items:center;gap:8px;padding:8px 16px 8px 12px;font-size:.95rem;font-weight:600;" +
    "color:#fff0ee;background:rgba(255,255,255,.07);border:1px solid rgba(255,200,195,.28);border-radius:999px;" +
    "-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);user-select:none;transition:transform .15s}" +
    ".am-count.bump{transform:scale(1.12)}" +
    // effects turned off (button from header.js)
    "html.fx-off .am-layer,html.fx-off .am-count{display:none}" +
    ".am-count img{width:24px;height:24px}" +
    ".am-plus{position:fixed;left:0;top:0;z-index:21;pointer-events:none;user-select:none;font-size:1.3rem;font-weight:700;color:#ffd0c8;" +
    "text-shadow:0 2px 6px rgba(0,0,0,.45);animation:am-plus .9s ease-out forwards}" +
    "@keyframes am-plus{0%{opacity:0;translate:-50% 0}15%{opacity:1}100%{opacity:0;translate:-50% -44px}}" +
    "@media (max-width:600px){.am-machine{width:" + (MSIZE * 0.7) + "px;height:" + (MSIZE * 0.7) + "px}}" +
    "@media (prefers-reduced-motion:reduce){.am-machine.working>img{animation:none}}";
  document.head.appendChild(style);

  var layer = document.createElement("div");
  layer.className = "am-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.insertBefore(layer, document.body.firstChild);

  // ---- Machines -------------------------------------------------------------

  var row = document.createElement("div");
  row.className = "am-row";
  layer.appendChild(row);
  MACHINES.forEach(function (m) {
    var el = document.createElement("div");
    el.className = "am-machine";
    el.innerHTML = '<div class="am-bar"><i></i></div><img alt="">';
    row.appendChild(el);
    m.el = el;
    m.bar = el.querySelector(".am-bar i");
    m.busy = false;
  });

  // Draw each machine from its 3D model with the wiki's renderer (loaded here, using the wiki's data).
  if (!window.WIKI) window.WIKI = { base: "/mods/artisan-machines/wiki/" };
  var ms = document.createElement("script");
  ms.src = "/mods/wiki/models.js";
  ms.onload = function () {
    MACHINES.forEach(function (m) {
      window.WikiModels.icon(m.id).then(function (url) { m.el.querySelector("img").src = url; m.model = url; });
    });
  };
  document.head.appendChild(ms);

  function machineAt(x, y) {
    for (var i = 0; i < MACHINES.length; i++) {
      var r = MACHINES[i].el.getBoundingClientRect();
      var pad = 14;
      if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) return MACHINES[i];
    }
    return null;
  }

  function startWork(m, input) {
    m.busy = true;
    m.el.classList.add("working");
    var start = performance.now();
    (function step(now) {
      var p = Math.min((now - start) / (WORK_TIME * 1000), 1);
      m.bar.style.width = p * 100 + "%";
      if (p < 1) return requestAnimationFrame(step);
      m.el.classList.remove("working");
      m.bar.style.width = "0";
      m.busy = false;
      // a good that takes this machine is being held: light it up now that it's free
      if (drag && m.recipes[drag.id]) { m.el.classList.add("ok"); moveDrag(drag.x, drag.y); }
      var r = m.el.getBoundingClientRect();
      var out = m.recipes[input], fx = r.left + r.width / 2 - SIZE / 2, fy = r.top - SIZE / 2;
      // blocks (like wool) use their 3D model, items their flat texture
      var models = window.WikiModels;
      (models ? models.icon(out) : Promise.reject()).then(function (url) { finish(url, fx, fy); }, function () { finish(icon(out), fx, fy); });
    })(start);
  }

  // ---- Drifting goods -------------------------------------------------------

  var goods = [];
  var running = false, last = 0;

  function laneY(h) {
    return 80 + Math.random() * Math.max(h - 80 - MSIZE - 120, 60); // stays above the machines
  }

  // Goods take turns coming in from the left and from the right.
  // x: start partway across instead (only for the goods already there when the page opens)
  var nextLeft = Math.random() < 0.5;
  function spawn(x) {
    if (goods.length >= MAX_GOODS) return;
    if (document.documentElement.classList.contains("fx-off")) return;
    var id = INPUTS[Math.floor(Math.random() * INPUTS.length)];
    var fromLeft = nextLeft;
    nextLeft = !nextLeft;
    var el = document.createElement("img");
    el.className = "am-good";
    el.src = icon(id);
    el.alt = "";
    layer.appendChild(el);
    var h = window.innerHeight;
    goods.push({
      el: el, id: id,
      x: x !== undefined ? x : (fromLeft ? -SIZE : window.innerWidth),
      baseY: laneY(h),
      vx: (fromLeft ? 1 : -1) * (25 + Math.random() * 25),
      amp: 8 + Math.random() * 14, w: 0.6 + Math.random() * 0.8, ph: Math.random() * 6.3,
      rot: (Math.random() - 0.5) * 30, age: 0
    });
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
  }

  function tick(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    var w = window.innerWidth;
    for (var i = goods.length - 1; i >= 0; i--) {
      var g = goods[i];
      g.age += dt;
      g.x += g.vx * dt;
      g.y = g.baseY + Math.sin(g.age * g.w + g.ph) * g.amp;
      g.el.style.transform = "translate(" + g.x + "px," + g.y + "px) rotate(" + (g.rot + Math.sin(g.age * g.w) * 8) + "deg)";
      if (g.x < -SIZE * 2 || g.x > w + SIZE) { g.el.remove(); goods.splice(i, 1); }
    }
    if (goods.length) requestAnimationFrame(tick);
    else running = false;
  }

  function randomGood() {
    if (!document.hidden && !drag) spawn();
    setTimeout(randomGood, (RANDOM_MIN + Math.random() * (RANDOM_MAX - RANDOM_MIN)) * 1000);
  }
  // The page opens with goods already partway across, as if they had been drifting for a while.
  for (var n = 6; n > 0; n--) spawn(Math.random() * (window.innerWidth - SIZE));
  setTimeout(randomGood, 800);

  // ---- Dragging ---------------------------------------------------------------

  // Pressing on these, or on a panel in front, never picks up a good behind it.
  var SKIP = "a, button, input, select, textarea, label, summary, [contenteditable], [role=button], .site, .am-count";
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
  function goodAt(x, y) {
    var PAD = 10;
    for (var i = goods.length - 1; i >= 0; i--) {
      var r = goods[i].el.getBoundingClientRect();
      if (x >= r.left - PAD && x <= r.right + PAD && y >= r.top - PAD && y <= r.bottom + PAD) return i;
    }
    return -1;
  }

  var drag = null;
  document.addEventListener("pointerdown", function (e) {
    if (e.button !== 0 || drag) return;
    if (!(e.target instanceof Element) || e.target.closest(SKIP) || onPanel(e.target)) return;
    var i = goodAt(e.clientX, e.clientY);
    if (i < 0) return;
    e.preventDefault();
    var g = goods.splice(i, 1)[0];
    g.el.remove();
    var el = document.createElement("img");
    el.className = "am-drag";
    el.src = icon(g.id);
    el.alt = "";
    document.body.appendChild(el);
    drag = { id: g.id, el: el, over: null };
    document.documentElement.classList.add("am-dragging");
    MACHINES.forEach(function (m) { if (m.recipes[g.id] && !m.busy) m.el.classList.add("ok"); });
    moveDrag(e.clientX, e.clientY);
  });

  function moveDrag(x, y) {
    drag.x = x; drag.y = y;
    drag.el.style.transform = "translate(" + (x - SIZE / 2) + "px," + (y - SIZE / 2) + "px) scale(1.15)";
    var m = machineAt(x, y);
    if (m && (!m.recipes[drag.id] || m.busy)) m = null;
    if (m !== drag.over) {
      if (drag.over) drag.over.el.classList.remove("hover");
      if (m) m.el.classList.add("hover");
      drag.over = m;
    }
  }
  document.addEventListener("pointermove", function (e) { if (drag) moveDrag(e.clientX, e.clientY); });

  function endDrag(e) {
    if (!drag) return;
    var d = drag;
    drag = null;
    document.documentElement.classList.remove("am-dragging");
    MACHINES.forEach(function (m) { m.el.classList.remove("ok", "hover"); });
    if (d.over && e.type === "pointerup") {
      d.el.remove();
      startWork(d.over, d.id);
    } else {
      // dropped somewhere else: it fades away
      d.el.style.transition = "opacity .3s, transform .3s";
      d.el.style.opacity = "0";
      d.el.style.transform = "translate(" + (d.x - SIZE / 2) + "px," + (d.y - SIZE / 2) + "px) scale(.6)";
      setTimeout(function () { d.el.remove(); }, 300);
    }
  }
  document.addEventListener("pointerup", endDrag);
  document.addEventListener("pointercancel", endDrag);

  // ---- Counter ----------------------------------------------------------------

  function loadTotal() { try { return parseInt(localStorage.getItem(TOTAL_KEY), 10) || 0; } catch (e) { return 0; } }
  function saveTotal(n) { try { localStorage.setItem(TOTAL_KEY, String(n)); } catch (e) {} }

  var total = loadTotal();
  var counter = null;
  function updateCounter(src) {
    if (!total) return;
    if (!counter) {
      counter = document.createElement("div");
      counter.className = "am-count";
      counter.setAttribute("role", "status");
      counter.innerHTML = '<img src="' + (src || icon("goods:mayonnaise")) + '" alt=""><span></span>';
      document.querySelector(".fx-corner").appendChild(counter);
    }
    if (src) counter.querySelector("img").src = src;
    counter.querySelector("span").textContent = total.toLocaleString();
    counter.setAttribute("aria-label", total + (total === 1 ? " artisan good" : " artisan goods") + " made");
  }
  updateCounter();

  // The finished good pops out of the machine with a "+1" and flies to the counter.
  function finish(src, x, y) {
    var plus = document.createElement("div");
    plus.className = "am-plus";
    plus.setAttribute("aria-hidden", "true");
    plus.textContent = "+1";
    plus.style.left = x + SIZE / 2 + "px";
    plus.style.top = y - 10 + "px";
    document.body.appendChild(plus);
    setTimeout(function () { plus.remove(); }, 900);

    total += 1;
    saveTotal(total);
    var first = !counter;
    updateCounter(first ? src : null);
    if (first) return;
    var target = counter.querySelector("img").getBoundingClientRect();
    var fly = document.createElement("img");
    fly.src = src;
    fly.alt = "";
    fly.className = "am-fly";
    fly.style.transform = "translate(" + x + "px," + y + "px)";
    document.body.appendChild(fly);
    counter.querySelector("span").textContent = (total - 1).toLocaleString();
    fly.getBoundingClientRect();
    fly.style.transform = "translate(" + target.left + "px," + target.top + "px) scale(.5)";
    fly.style.opacity = "0.6";
    setTimeout(function () {
      fly.remove();
      updateCounter(src);
      counter.classList.add("bump");
      setTimeout(function () { counter.classList.remove("bump"); }, 150);
    }, 600);
  }
})();
