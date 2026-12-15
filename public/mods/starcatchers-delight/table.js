/*
 * Starcatcher's Delight page cooking table
 *
 * A table sits at the bottom middle of the page, and ingredients slowly drift
 * across the background. Drag ingredients onto the table to fill its slots.
 * The table only takes an ingredient that still leads to a dish, and once the
 * slots hold a full recipe the table cooks it (it bobs and steams, with a progress bar).
 * Dropping an ingredient the table doesn't take makes it shake.
 * The dish sits on the table for a moment with a glow and sparkles, then flies to
 * the counter with a "+1". The counter keeps how many dishes were made (saved in
 * the browser) and shows up after the first dish.
 * When only one dish fits what's on the table, the missing ingredients show faded
 * in the empty slots. With anything on the table, drifting ingredients that would fit glow.
 * Clicking an ingredient on the table takes it off.
 * Everything sits behind the page content, and panels or links in front of an
 * ingredient stop it from being picked up.
 *
 * Ingredients and dishes use the mod's own textures from the wiki's icon folder.
 *
 * Usage: add this right after the header script on a page:
 *   <script src="/mods/starcatchers-delight/table.js"></script>
 */
(function () {
  var ICONS = "/mods/starcatchers-delight/wiki/data/icons/";
  // "fish" is any fish caught with Starcatcher, so it shows as one of these
  var FISH = ["blossomfish", "agave_bream", "aurora", "bluegigi", "cloudfin", "charfish", "embergill", "driftfin"];
  var ING = {
    fillet: "starcatcher_delight/starcaught_fillet_legendary",
    rice: "farmersdelight/rice",
    honey: "minecraft/honey_bottle",
    dough: "farmersdelight/wheat_dough",
    potato: "minecraft/potato",
    lettuce: "farm_and_charm/lettuce",
    tomato: "farmersdelight/tomato",
    egg: "minecraft/egg"
  };
  function icon(id, fish) {
    if (id === "fish") return ICONS + "starcatcher/" + (fish || FISH[0]) + ".png";
    return ICONS + ING[id] + ".png";
  }

  var RECIPES = [
    { inputs: ["fillet", "rice"], out: "starcatcher_delight/uramaki_legendary" },
    { inputs: ["honey", "dough", "fish"], out: "starcatcher_delight/honey_taiyaki" },
    { inputs: ["fillet", "potato"], out: "starcatcher_delight/fish_and_chips_legendary" },
    { inputs: ["lettuce", "tomato", "egg", "fillet"], out: "starcatcher_delight/healthy_fish_omelette_legendary" }
  ];

  var PX = 3;               // screen pixels per texture pixel
  var SIZE = 16 * PX;       // ingredients
  var SLOTS = 4;
  var COOK_TIME = 1.5;      // seconds the table cooks
  var SHOW_TIME = 0.8;      // seconds the finished dish sits on the table
  var RANDOM_MIN = 0.6, RANDOM_MAX = 1.2; // seconds between new ingredients
  var MAX_GOODS = 14;
  var TOTAL_KEY = "scd-dishes";

  var style = document.createElement("style");
  style.textContent =
    "body{position:relative;z-index:0}" +
    // link buttons blur the ingredients drifting behind them, like on the Starcatcher page
    ".btn:not(.main){-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}" +
    ".sd-layer{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden}" +
    ".sd-layer img,.sd-drag,.sd-fly,.sd-count img{image-rendering:pixelated;user-select:none;-webkit-user-drag:none}" +
    ".sd-good{position:absolute;left:0;top:0;width:" + SIZE + "px;height:" + SIZE + "px;will-change:transform;filter:drop-shadow(0 3px 4px rgba(0,0,0,.35));transition:filter .2s}" +
    // ingredients that would go with what's on the table glow
    ".sd-good.fits{filter:drop-shadow(0 0 4px var(--focus,#ff9a6b)) drop-shadow(0 0 8px var(--focus,#ff9a6b))}" +
    // the table at the bottom middle
    ".sd-table{position:absolute;left:50%;bottom:18px;translate:-50% 0;display:flex;gap:8px;padding:10px;" +
    "background:rgba(255,255,255,.07);border:1px solid rgba(255,215,185,.28);border-radius:16px;" +
    "-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);box-shadow:0 6px 18px rgba(0,0,0,.3);transition:transform .15s,box-shadow .15s,border-color .15s}" +
    ".sd-table.ok{transform:translateY(-4px);border-color:rgba(255,215,185,.7);box-shadow:0 0 14px var(--focus,#ff9a6b)}" +
    ".sd-table.hover{transform:translateY(-8px) scale(1.05)}" +
    ".sd-table.cooking{animation:sd-bob .5s ease-in-out infinite alternate}" +
    "@keyframes sd-bob{from{translate:-50% 0;scale:1 1}to{translate:-50% -3px;scale:1.03 .97}}" +
    ".sd-slot{position:relative;width:" + (SIZE + 8) + "px;height:" + (SIZE + 8) + "px;border-radius:10px;background:rgba(0,0,0,.22);display:flex;align-items:center;justify-content:center}" +
    ".sd-slot img{width:" + SIZE + "px;height:" + SIZE + "px;filter:drop-shadow(0 3px 4px rgba(0,0,0,.35))}" +
    ".sd-slot img.ghost{opacity:.28;filter:grayscale(.4)}" +
    ".sd-slot img.in{animation:sd-in .2s ease-out}" +
    "@keyframes sd-in{from{scale:1.3}to{scale:1}}" +
    ".sd-bar{position:absolute;left:12%;right:12%;top:-12px;height:6px;border-radius:3px;background:rgba(0,0,0,.4);overflow:hidden;opacity:0;transition:opacity .2s}" +
    ".sd-table.cooking .sd-bar{opacity:1}" +
    ".sd-bar i{display:block;height:100%;width:0;background:var(--focus,#ff9a6b)}" +
    // a dropped ingredient the table doesn't take: it shakes its head
    ".sd-table.no{animation:sd-no .35s ease-in-out}" +
    "@keyframes sd-no{0%,100%{translate:-50% 0}20%{translate:calc(-50% - 7px) 0}40%{translate:calc(-50% + 6px) 0}60%{translate:calc(-50% - 4px) 0}80%{translate:calc(-50% + 2px) 0}}" +
    // steam rising while it cooks
    ".sd-steam{position:absolute;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:rgba(255,246,235,.45);filter:blur(5px);pointer-events:none;" +
    "animation:sd-steam 1.4s ease-out forwards}" +
    "@keyframes sd-steam{0%{opacity:0;transform:translate(0,0) scale(.6)}20%{opacity:.9}100%{opacity:0;transform:translate(var(--dx),-70px) scale(2)}}" +
    // the finished dish sits on the table for a moment, glowing and sparkling
    ".sd-dish{position:absolute;left:50%;top:50%;width:" + 16 * 4 + "px;height:" + 16 * 4 + "px;margin:" + -32 + "px 0 0 " + -32 + "px;pointer-events:none;" +
    "filter:drop-shadow(0 0 6px var(--focus,#ff9a6b)) drop-shadow(0 4px 6px rgba(0,0,0,.4));animation:sd-dish .3s cubic-bezier(.3,1.6,.5,1)}" +
    "@keyframes sd-dish{from{transform:scale(0) rotate(-20deg)}to{transform:scale(1) rotate(0)}}" +
    ".sd-glow{position:absolute;left:50%;top:50%;width:150px;height:150px;margin:-75px 0 0 -75px;border-radius:50%;pointer-events:none;" +
    "background:radial-gradient(circle,rgba(255,228,200,.55),rgba(255,154,107,.2) 40%,transparent 70%);animation:sd-glow " + SHOW_TIME + "s ease-out forwards}" +
    "@keyframes sd-glow{0%{opacity:0;transform:scale(.4)}30%{opacity:1}100%{opacity:0;transform:scale(1.2)}}" +
    ".sd-spark{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;background:#fff8ee;box-shadow:0 0 6px var(--focus,#ff9a6b);pointer-events:none;" +
    "animation:sd-spark .7s ease-out forwards}" +
    "@keyframes sd-spark{0%{opacity:1;transform:translate(0,0) rotate(45deg) scale(1)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(45deg) scale(.3)}}" +
    // the ingredient being dragged, above everything
    ".sd-drag{position:fixed;left:0;top:0;z-index:30;width:" + SIZE + "px;height:" + SIZE + "px;pointer-events:none;filter:drop-shadow(0 6px 8px rgba(0,0,0,.45))}" +
    "html.sd-dragging,html.sd-dragging *{cursor:grabbing!important}" +
    ".sd-fly{position:fixed;left:0;top:0;z-index:20;width:" + SIZE + "px;height:" + SIZE + "px;pointer-events:none;transition:transform .6s cubic-bezier(.5,-.3,.7,1),opacity .6s}" +
    // counter, in header.js's bottom left corner
    ".sd-count{display:flex;align-items:center;gap:8px;padding:8px 16px 8px 12px;font-size:.95rem;font-weight:600;" +
    "color:#fff3e6;background:rgba(255,255,255,.07);border:1px solid rgba(255,215,185,.28);border-radius:999px;" +
    "-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);user-select:none;transition:transform .15s}" +
    ".sd-count.bump{transform:scale(1.12)}" +
    // effects turned off (button from header.js)
    "html.fx-off .sd-layer,html.fx-off .sd-count{display:none}" +
    ".sd-count img{width:24px;height:24px}" +
    ".sd-plus{position:fixed;left:0;top:0;z-index:21;pointer-events:none;user-select:none;font-size:1.3rem;font-weight:700;color:#ffd6b8;" +
    "text-shadow:0 2px 6px rgba(0,0,0,.45);animation:sd-plus .9s ease-out forwards}" +
    "@keyframes sd-plus{0%{opacity:0;translate:-50% 0}15%{opacity:1}100%{opacity:0;translate:-50% -44px}}" +
    "@media (max-width:600px){.sd-table{gap:5px;padding:7px}.sd-slot{width:" + (SIZE * 0.75 + 6) + "px;height:" + (SIZE * 0.75 + 6) + "px}.sd-slot img{width:" + SIZE * 0.75 + "px;height:" + SIZE * 0.75 + "px}}" +
    "@media (prefers-reduced-motion:reduce){.sd-table.cooking,.sd-table.no{animation:none}.sd-steam,.sd-spark{display:none}}";
  document.head.appendChild(style);

  var layer = document.createElement("div");
  layer.className = "sd-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.insertBefore(layer, document.body.firstChild);

  // ---- Table ------------------------------------------------------------------

  var table = document.createElement("div");
  table.className = "sd-table";
  var html = '<div class="sd-bar"><i></i></div>';
  for (var s = 0; s < SLOTS; s++) html += '<div class="sd-slot"></div>';
  table.innerHTML = html;
  layer.appendChild(table);
  var slots = table.querySelectorAll(".sd-slot");
  var bar = table.querySelector(".sd-bar i");

  var items = [];   // what's on the table: { id, fish }
  var cooking = false;

  // does every ingredient in list fit in the recipe's inputs?
  function within(list, inputs) {
    var left = inputs.slice();
    for (var i = 0; i < list.length; i++) {
      var k = left.indexOf(list[i]);
      if (k < 0) return false;
      left.splice(k, 1);
    }
    return true;
  }
  function ids(extra) {
    var list = items.map(function (it) { return it.id; });
    if (extra) list.push(extra);
    return list;
  }
  function candidates(list) { return RECIPES.filter(function (r) { return within(list, r.inputs); }); }
  function takes(id) { return !cooking && candidates(ids(id)).length > 0; }

  function render(added) {
    var list = ids();
    var c = candidates(list);
    // only one dish fits: its missing ingredients show faded in the empty slots
    var missing = [];
    if (list.length && c.length === 1) {
      missing = c[0].inputs.slice();
      list.forEach(function (id) { missing.splice(missing.indexOf(id), 1); });
    }
    for (var i = 0; i < SLOTS; i++) {
      var slot = slots[i];
      slot.innerHTML = "";
      var it = items[i], ghost = !it && missing[i - items.length];
      if (!it && !ghost) continue;
      var img = document.createElement("img");
      img.alt = "";
      img.src = it ? icon(it.id, it.fish) : icon(ghost);
      if (ghost) img.className = "ghost";
      else if (i === added) img.className = "in";
      slot.appendChild(img);
    }
    highlight();
  }

  // With something on the table, drifting ingredients that would go with it glow.
  function highlight() {
    goods.forEach(function (g) { g.el.classList.toggle("fits", items.length > 0 && takes(g.id)); });
  }

  function add(g) {
    items.push({ id: g.id, fish: g.fish });
    render(items.length - 1);
    var list = ids();
    var done = RECIPES.filter(function (r) { return r.inputs.length === list.length && within(list, r.inputs); })[0];
    if (done) cook(done);
  }

  function cook(r) {
    cooking = true;
    table.classList.add("cooking");
    highlight();
    var start = performance.now(), nextPuff = 0;
    (function step(now) {
      var p = Math.min((now - start) / (COOK_TIME * 1000), 1);
      bar.style.width = p * 100 + "%";
      if (now >= nextPuff) { puff(); nextPuff = now + 140 + Math.random() * 120; }
      if (p < 1) return requestAnimationFrame(step);
      table.classList.remove("cooking");
      bar.style.width = "0";
      items = [];
      render();
      showDish(r);
    })(start);
  }

  // a puff of steam rising from somewhere along the table
  function puff() {
    var tr = table.getBoundingClientRect();
    var el = document.createElement("div");
    el.className = "sd-steam";
    el.style.left = tr.left + tr.width * (0.15 + Math.random() * 0.7) + "px";
    el.style.top = tr.top + 6 + "px";
    el.style.setProperty("--dx", (Math.random() - 0.5) * 30 + "px");
    layer.appendChild(el);
    setTimeout(function () { el.remove(); }, 1400);
  }

  // The finished dish sits on the table with a glow and sparkles, then flies to the counter.
  function showDish(r) {
    var src = ICONS + r.out + ".png";
    var bits = [];
    var glow = document.createElement("div");
    glow.className = "sd-glow";
    bits.push(glow);
    for (var i = 0; i < 10; i++) {
      var a = (i / 10) * Math.PI * 2 + Math.random() * 0.4, d = 45 + Math.random() * 30;
      var sp = document.createElement("div");
      sp.className = "sd-spark";
      sp.style.setProperty("--dx", Math.cos(a) * d + "px");
      sp.style.setProperty("--dy", Math.sin(a) * d + "px");
      sp.style.animationDelay = Math.random() * 0.15 + "s";
      bits.push(sp);
    }
    var dish = document.createElement("img");
    dish.className = "sd-dish";
    dish.src = src;
    dish.alt = "";
    bits.push(dish);
    bits.forEach(function (b) { table.appendChild(b); });
    setTimeout(function () {
      var dr = dish.getBoundingClientRect();
      bits.forEach(function (b) { b.remove(); });
      cooking = false;
      highlight();
      // an ingredient is being held: light the table up now that it's free
      if (drag && takes(drag.id)) { table.classList.add("ok"); moveDrag(drag.x, drag.y); }
      finish(src, dr.left + dr.width / 2 - SIZE / 2, dr.top + dr.height / 2 - SIZE / 2);
    }, SHOW_TIME * 1000);
  }

  function refuse() {
    table.classList.remove("no");
    table.getBoundingClientRect();
    table.classList.add("no");
    setTimeout(function () { table.classList.remove("no"); }, 350);
  }

  function overTable(x, y) {
    var r = table.getBoundingClientRect(), pad = 14;
    return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
  }
  function slotAt(x, y) {
    for (var i = 0; i < items.length; i++) {
      var r = slots[i].getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return i;
    }
    return -1;
  }

  // ---- Drifting ingredients ---------------------------------------------------

  var goods = [];
  var running = false, last = 0;

  function laneY(h) {
    var th = table.getBoundingClientRect().height || 80;
    return 80 + Math.random() * Math.max(h - 80 - th - 140, 60); // stays above the table
  }

  // New ingredients go for one that isn't on screen yet, or else one of the fewest on screen.
  var ALL = Object.keys(ING).concat("fish");
  function randomIngredient() {
    var count = {};
    ALL.forEach(function (id) { count[id] = 0; });
    goods.forEach(function (g) { count[g.id]++; });
    var least = Math.min.apply(null, ALL.map(function (id) { return count[id]; }));
    var pick = ALL.filter(function (id) { return count[id] === least; });
    return pick[Math.floor(Math.random() * pick.length)];
  }

  // Ingredients take turns coming in from the left and from the right.
  // x: start partway across instead (only for the ones already there when the page opens)
  var nextLeft = Math.random() < 0.5;
  function spawn(x) {
    if (goods.length >= MAX_GOODS) return;
    if (document.documentElement.classList.contains("fx-off")) return;
    var id = randomIngredient();
    var fish = id === "fish" ? FISH[Math.floor(Math.random() * FISH.length)] : null;
    var fromLeft = nextLeft;
    nextLeft = !nextLeft;
    var el = document.createElement("img");
    el.className = "sd-good";
    el.src = icon(id, fish);
    el.alt = "";
    if (items.length && takes(id)) el.className += " fits";
    layer.appendChild(el);
    goods.push({
      el: el, id: id, fish: fish,
      x: x !== undefined ? x : (fromLeft ? -SIZE : window.innerWidth),
      baseY: laneY(window.innerHeight),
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
  // The page opens with ingredients already partway across, as if they had been drifting for a while.
  for (var n = 6; n > 0; n--) spawn(Math.random() * (window.innerWidth - SIZE));
  setTimeout(randomGood, 800);

  // ---- Dragging ---------------------------------------------------------------

  // Pressing on these, or on a panel in front, never picks up an ingredient behind it.
  var SKIP = "a, button, input, select, textarea, label, summary, [contenteditable], [role=button], .site, .sd-count";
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
    // clicking an ingredient on the table takes it off
    var si = cooking ? -1 : slotAt(e.clientX, e.clientY);
    if (si >= 0) {
      e.preventDefault();
      items.splice(si, 1);
      render();
      return;
    }
    var i = goodAt(e.clientX, e.clientY);
    if (i < 0) return;
    e.preventDefault();
    var g = goods.splice(i, 1)[0];
    g.el.remove();
    var el = document.createElement("img");
    el.className = "sd-drag";
    el.src = icon(g.id, g.fish);
    el.alt = "";
    document.body.appendChild(el);
    drag = { id: g.id, fish: g.fish, el: el, over: false };
    document.documentElement.classList.add("sd-dragging");
    if (takes(g.id)) table.classList.add("ok");
    moveDrag(e.clientX, e.clientY);
  });

  function moveDrag(x, y) {
    drag.x = x; drag.y = y;
    drag.el.style.transform = "translate(" + (x - SIZE / 2) + "px," + (y - SIZE / 2) + "px) scale(1.15)";
    var over = overTable(x, y) && takes(drag.id);
    if (over !== drag.over) {
      table.classList.toggle("hover", over);
      drag.over = over;
    }
  }
  document.addEventListener("pointermove", function (e) { if (drag) moveDrag(e.clientX, e.clientY); });

  function endDrag(e) {
    if (!drag) return;
    var d = drag;
    drag = null;
    document.documentElement.classList.remove("sd-dragging");
    table.classList.remove("ok", "hover");
    if (d.over && e.type === "pointerup" && takes(d.id)) {
      d.el.remove();
      add(d);
    } else {
      // dropped on the table but it doesn't go there: the table shakes
      if (e.type === "pointerup" && overTable(d.x, d.y)) refuse();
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
      counter.className = "sd-count";
      counter.setAttribute("role", "status");
      counter.innerHTML = '<img src="' + (src || ICONS + RECIPES[0].out + ".png") + '" alt=""><span></span>';
      document.querySelector(".fx-corner").appendChild(counter);
    }
    if (src) counter.querySelector("img").src = src;
    counter.querySelector("span").textContent = total.toLocaleString();
    counter.setAttribute("aria-label", total + (total === 1 ? " dish" : " dishes") + " cooked");
  }
  updateCounter();

  // The dish pops out of the table with a "+1" and flies to the counter.
  function finish(src, x, y) {
    var plus = document.createElement("div");
    plus.className = "sd-plus";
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
    fly.className = "sd-fly";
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
