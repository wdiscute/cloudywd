/*
 * Starcatcher bubbles
 *
 * Clicking an empty spot of the page background spawns a little pixel
 * bubble that wiggles its way up to the top of the screen and pops.
 * Bubbles always sit behind everything else on the page.
 *
 * Every bubble popped by hand adds 1 to a counter saved in the browser.
 *
 * Minigame (turned off, set MINIGAME to true to bring it back): pop 5 bubbles in a row, without a miss in between (a click that
 * makes a new bubble resets the count), in quick succession (each within GAME_GAP seconds
 * of the last) and a bubble rush starts. Lots of bubbles rise from the bottom
 * and get faster over time. Tap them for points. Tapping empty water, or
 * letting a bubble escape off the top, ends the game. The best score is
 * saved in the browser.
 *
 * Usage: add this right after the header script on a page:
 *   <script src="/mods/starcatcher/bubbles.js"></script>
 */
(function () {
  // The counter (or the minigame's best score button) sits in the bottom left corner. Add data-counter="center" to the
  // script tag to put it at the bottom center instead (the landing page does).
  var script = document.currentScript;
  var CENTER = !!(script && script.dataset.counter === "center");

  // 7x7 pixel bubble: X = outline, H = shine, . = see-through inside, space = empty
  var ART = [
    "  XXX  ",
    " X...X ",
    "X.H...X",
    "X.....X",
    "X.....X",
    " X...X ",
    "  XXX  "
  ];
  var COLORS = { "X": "#3f7fb8", "H": "#a9d2f0", ".": "rgba(45,105,170,0.35)" };

  var rects = "";
  ART.forEach(function (row, y) {
    row.split("").forEach(function (ch, x) {
      if (COLORS[ch]) rects += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + COLORS[ch] + '"/>';
    });
  });
  var SRC = "data:image/svg+xml," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 7 7" shape-rendering="crispEdges">' + rects + "</svg>"
  );
  var SIZE = 21; // 3 screen pixels per bubble pixel
  var MIN_LIFE = 4;   // seconds a bubble always floats before it can pop
  var POP_RATE = 0.5; // after that, average pops per second (0.5 = about 2s more on average)

  var POPPED_KEY = "sc-bubbles-popped";

  // Minigame settings
  var MINIGAME = false;     // off: popping bubbles only adds to the counter
  var GAME_POPS = 5;        // pops in a row needed to start
  var GAME_GAP = 1.5;       // max seconds between those pops
  var GAME_SPAWN_START = 0.6, GAME_SPAWN_MIN = 0.22; // seconds between bubbles (shrinks over time)
  var GAME_SPEEDUP = 0.025; // extra speed per second played (0.025 = +2.5% each second)
  var GAME_SPEED_MAX = 3;   // bubbles never get faster than 3x normal
  var BEST_KEY = "sc-bubble-best";

  // body becomes its own layer, so the bubble layer (z-index -1) paints
  // right above the page background but below every other element.
  var style = document.createElement("style");
  style.textContent =
    "body{position:relative;z-index:0}" +
    ".sc-bubbles{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden}" +
    ".sc-bubbles img{position:absolute;left:0;top:0;width:" + SIZE + "px;height:" + SIZE + "px;" +
    "image-rendering:pixelated;will-change:transform,opacity;user-select:none}" +
    // During the minigame the page content fades away (the header, kelp and light
    // stay). The bubbles move up just under the header, and an invisible cover
    // right under them catches every tap.
    ".content{transition:opacity .3s,visibility .3s}" +
    "body.sc-playing .content{opacity:0;visibility:hidden}" +
    ".sc-bubbles.playing{z-index:999}" +
    ".sc-game{position:fixed;inset:0;z-index:998;cursor:crosshair;" +
    "touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;" +
    "font-family:inherit;color:#e6f0fa;opacity:0;transition:opacity .3s}" +
    ".sc-game.on{opacity:1}" +
    ".sc-game .hud{position:absolute;top:20px;left:0;right:0;text-align:center;pointer-events:none}" +
    ".sc-game .score{font-size:3rem;font-weight:700;line-height:1;color:#fff}" +
    ".sc-game .best{margin-top:6px;font-size:1rem;color:#a9c3de}" +
    ".sc-game .end{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);min-width:260px;" +
    "padding:28px 36px;text-align:center;background:rgba(6,22,40,.85);border:1px solid rgba(190,220,255,.28);" +
    "border-radius:18px;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);pointer-events:none}" +
    ".sc-game .end h2{margin:0;font-size:1.8rem;font-weight:700;color:#fff}" +
    ".sc-game .end .big{margin-top:10px;font-size:3.4rem;font-weight:700;line-height:1;color:#7cc4ff}" +
    ".sc-game .end p{margin:8px 0 0;color:#a9c3de}" +
    ".sc-game .end .new{color:#ffd27c;font-weight:600}" +
    ".sc-game .end .hint{margin-top:18px;font-size:.9rem;opacity:.7}" +
    // Best score button, in header.js's bottom left corner (hidden while playing)
    ".sc-best{" +
    "display:flex;align-items:center;gap:8px;padding:8px 16px 8px 12px;font:inherit;font-size:.95rem;font-weight:600;" +
    "color:#e6f0fa;background:rgba(255,255,255,.07);border:1px solid rgba(190,220,255,.28);border-radius:999px;" +
    "cursor:pointer;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);" +
    "transition:background .15s,border-color .15s,opacity .3s,visibility .3s}" +
    ".sc-best:hover{background:rgba(255,255,255,.16);border-color:rgba(210,232,255,.7)}" +
    ".sc-best.count,.sc-best.count:hover{cursor:default;background:rgba(255,255,255,.07);border-color:rgba(190,220,255,.28)}" +
    ".sc-best.center{position:fixed;left:50%;bottom:16px;z-index:10;transform:translateX(-50%)}" +
    ".sc-best img{width:21px;height:21px;image-rendering:pixelated}" +
    "body.sc-playing .sc-best,body.sc-playing .fx-corner{opacity:0;visibility:hidden}" +
    // effects turned off (button from header.js)
    "html.fx-off .sc-bubbles,html.fx-off .sc-best{display:none}";
  document.head.appendChild(style);

  var layer = document.createElement("div");
  layer.className = "sc-bubbles";
  layer.setAttribute("aria-hidden", "true");
  document.body.insertBefore(layer, document.body.firstChild);

  // Things that count as "not background" when clicked.
  var SKIP = "a, button, input, select, textarea, label, summary, img, svg, video, canvas, " +
             "[contenteditable], [role=button], [tabindex]:not(.content), .site";

  function isEmptySpot(el) {
    if (!(el instanceof Element)) return false;
    if (el === document.body || el === document.documentElement) return true;
    if (el.closest(SKIP)) return false;
    // Element with its own text right there? Then it's content, not background.
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && n.nodeValue.trim()) return false;
    }
    // Anything with a visible box (panels, cards...) isn't background either.
    var cs = getComputedStyle(el);
    var bg = cs.backgroundColor;
    var clearBg = bg === "transparent" || /rgba\(.*,\s*0\)$/.test(bg);
    return clearBg && cs.backgroundImage === "none";
  }

  var bubbles = [];
  var running = false;
  var game = null;  // the running minigame, or null
  var popTimes = []; // when recent bubbles were popped by hand

  document.addEventListener("click", function (e) {
    // the minigame handles its own taps (the cover lingers a moment while it fades out)
    if (game || (e.target instanceof Element && e.target.closest(".sc-game"))) return;
    if (e.button !== 0) return;
    var sel = window.getSelection && window.getSelection();
    if (sel && !sel.isCollapsed) return; // was selecting text, not clicking
    if (!isEmptySpot(e.target)) return;
    if (popBubbleAt(e.clientX, e.clientY)) { // tapped a bubble: pop it, no new one
      countPop();
      return;
    }
    popTimes = []; // missed (made a new bubble instead): the streak starts over
    spawn(e.clientX, e.clientY);
  });

  // Double/triple clicking the background shouldn't start selecting nearby text.
  // (Single click-and-drag selection still works as normal.)
  document.addEventListener("mousedown", function (e) {
    if (e.detail > 1 && isEmptySpot(e.target)) e.preventDefault();
  });

  // Pops the top-most bubble under the point (a few px extra so it's easy to hit on touch).
  function popBubbleAt(x, y, pad) {
    var PAD = pad || 6;
    for (var i = bubbles.length - 1; i >= 0; i--) {
      var b = bubbles[i];
      if (b.popAt !== undefined) continue;
      var r = b.el.getBoundingClientRect();
      if (x >= r.left - PAD && x <= r.right + PAD && y >= r.top - PAD && y <= r.bottom + PAD) {
        b.popAt = b.age;
        return true;
      }
    }
    return false;
  }

  // Adds 1 to the counter. With the minigame on, five quick pops in a row start it instead.
  function countPop() {
    if (!MINIGAME) {
      popped = Math.max(popped, loadPopped()) + 1; // another tab may have added more
      try { localStorage.setItem(POPPED_KEY, String(popped)); } catch (e) {}
      updateCounter();
      return;
    }
    var t = performance.now() / 1000;
    if (popTimes.length && t - popTimes[popTimes.length - 1] > GAME_GAP) popTimes = [];
    popTimes.push(t);
    if (popTimes.length >= GAME_POPS) {
      popTimes = [];
      startGame();
    }
  }

  function spawn(x, y, offscreen, speedMul) {
    if (document.documentElement.classList.contains("fx-off")) return;
    var img = document.createElement("img");
    img.src = SRC;
    img.alt = "";
    layer.appendChild(img);
    bubbles.push({
      el: img,
      x: x - SIZE / 2,
      y: y - SIZE / 2,
      speed: (70 + Math.random() * 40) * (speedMul || 1), // px per second upwards
      amp: 5 + Math.random() * 6,           // wiggle width
      freq: 2.5 + Math.random() * 2,        // wiggle speed
      phase: Math.random() * Math.PI * 2,
      game: !!speedMul,                     // minigame bubble: never pops on its own
      age: offscreen ? 0.15 : 0 // offscreen ones skip the pop-in, they just rise into view
    });
    if (!running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(tick);
    }
  }

  var last = 0;
  function tick(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    for (var i = bubbles.length - 1; i >= 0; i--) {
      var b = bubbles[i];
      b.age += dt;
      b.y -= b.speed * dt;
      var wx = Math.sin(b.age * b.freq + b.phase) * b.amp;
      // rising snaps to whole bubble pixels like a Minecraft particle; side to side is smooth
      var px = b.x + wx; // smooth side to side
      var py = Math.round(b.y / 3) * 3;
      var pop = b.y < 12 ? Math.max(0, (b.y + SIZE) / (12 + SIZE)) : 1; // fade out at the top
      var grow = b.age < 0.15 ? b.age / 0.15 : 1;                     // little pop-in
      // After MIN_LIFE seconds, a random chance each moment to pop early (not in the minigame).
      if (!b.game && b.popAt === undefined && b.age >= MIN_LIFE && Math.random() < POP_RATE * dt) b.popAt = b.age;
      // A minigame bubble that gets away (half hidden under the header) ends the game.
      if (b.game && b.popAt === undefined && game && !game.over && b.y < game.top - SIZE / 2) endGame();
      var popT = b.popAt === undefined ? 0 : (b.age - b.popAt) / 0.12;  // quick burst: swell and vanish
      if (popT > 0) { grow *= 1 + popT * 0.4; pop *= Math.max(0, 1 - popT); }
      b.el.style.transform = "translate(" + px + "px," + py + "px) scale(" + grow + ")";
      b.el.style.opacity = pop;
      if (b.y < -SIZE || popT >= 1) {
        b.el.remove();
        bubbles.splice(i, 1);
      }
    }
    if (bubbles.length) requestAnimationFrame(tick);
    else running = false;
  }

  // ---- Minigame -----------------------------------------------------------

  function loadBest() {
    try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; }
  }
  function saveBest(n) {
    try { localStorage.setItem(BEST_KEY, String(n)); } catch (e) {}
  }

  function startGame() {
    // Clear the bubbles already floating around, so the rush starts fresh.
    bubbles.forEach(function (b) { if (b.popAt === undefined) b.popAt = b.age; });

    var cover = document.createElement("div");
    cover.className = "sc-game";
    cover.setAttribute("role", "application");
    cover.setAttribute("aria-label", "Bubble minigame");
    cover.innerHTML = '<div class="hud"><div class="score">0</div><div class="best"></div></div>';
    document.body.appendChild(cover);
    layer.classList.add("playing");
    document.body.classList.add("sc-playing");
    // The play area starts below the header, which stays on screen.
    var header = document.querySelector(".site");
    var top = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    cover.querySelector(".hud").style.top = (top + 20) + "px";
    requestAnimationFrame(function () { cover.classList.add("on"); });

    game = {
      cover: cover,
      scoreEl: cover.querySelector(".score"),
      score: 0,
      best: loadBest(),
      top: top,
      start: performance.now(),
      over: false,
      timer: null
    };
    cover.querySelector(".best").textContent = "Best " + game.best;

    cover.addEventListener("pointerdown", onGameTap);
    gameSpawn();
  }

  function onGameTap(e) {
    e.preventDefault();
    if (!game) return;
    if (game.over) {
      if (performance.now() - game.overAt > 700) closeGame(); // short wait so a frantic tap doesn't skip the results
      return;
    }
    if (popBubbleAt(e.clientX, e.clientY, 10)) {
      game.score++;
      game.scoreEl.textContent = game.score;
    } else {
      endGame(); // missed
    }
  }

  function played() { return (performance.now() - game.start) / 1000; }

  function gameSpawn() {
    if (!game || game.over) return;
    var t = played();
    if (!document.hidden) {
      var x = SIZE + Math.random() * (window.innerWidth - SIZE * 2);
      spawn(x, window.innerHeight + SIZE, true, Math.min(GAME_SPEED_MAX, 1 + t * GAME_SPEEDUP));
    }
    var wait = Math.max(GAME_SPAWN_MIN, GAME_SPAWN_START - t * 0.008);
    game.timer = setTimeout(gameSpawn, wait * 1000);
  }

  function endGame() {
    if (!game || game.over) return;
    game.over = true;
    game.overAt = performance.now();
    clearTimeout(game.timer);
    // Pop everything that's left.
    bubbles.forEach(function (b) { if (b.popAt === undefined) b.popAt = b.age; });

    var isNew = game.score > game.best;
    saveBest(Math.max(game.score, game.best)); // saved even at 0, so it counts as "played"
    var end = document.createElement("div");
    end.className = "end";
    end.innerHTML =
      "<h2>Game over</h2>" +
      '<div class="big">' + game.score + "</div>" +
      "<p>" + (game.score === 1 ? "bubble popped" : "bubbles popped") + "</p>" +
      (isNew ? '<p class="new">New best!</p>' : "<p>Best " + game.best + "</p>") +
      '<p class="hint">Tap anywhere to close</p>';
    game.cover.querySelector(".hud").remove();
    game.cover.appendChild(end);
  }

  function closeGame() {
    var cover = game.cover;
    game = null;
    layer.classList.remove("playing");
    document.body.classList.remove("sc-playing");
    cover.classList.remove("on");
    setTimeout(function () { cover.remove(); }, 300);
    updateBestButton();
  }

  // Once someone has played, their best score sits at the bottom left.
  // Clicking it starts a new game.
  var bestBtn = null;
  function updateBestButton() {
    var saved = null;
    try { saved = localStorage.getItem(BEST_KEY); } catch (e) {}
    if (saved === null) return; // never played
    if (!bestBtn) {
      bestBtn = document.createElement("button");
      bestBtn.type = "button";
      bestBtn.className = "sc-best" + (CENTER ? " center" : "");
      bestBtn.innerHTML = '<img src="' + SRC + '" alt=""><span></span>';
      bestBtn.addEventListener("click", function () { if (!game) startGame(); });
      if (CENTER) document.body.appendChild(bestBtn);
      else document.querySelector(".fx-corner").appendChild(bestBtn);
    }
    var best = loadBest();
    bestBtn.querySelector("span").textContent = "Best " + best;
    bestBtn.setAttribute("aria-label", "Best score " + best + ". Play the bubble minigame");
  }
  if (MINIGAME) updateBestButton();

  // ---- Popped counter -----------------------------------------------------

  function loadPopped() {
    try { return parseInt(localStorage.getItem(POPPED_KEY), 10) || 0; } catch (e) { return 0; }
  }

  // Shows up once the first bubble is popped.
  var popped = loadPopped();
  var counter = null;
  function updateCounter() {
    if (!popped) return;
    if (!counter) {
      counter = document.createElement("div");
      counter.className = "sc-best count" + (CENTER ? " center" : "");
      counter.setAttribute("role", "status");
      counter.innerHTML = '<img src="' + SRC + '" alt=""><span></span>';
      if (CENTER) document.body.appendChild(counter);
      else document.querySelector(".fx-corner").appendChild(counter);
    }
    counter.querySelector("span").textContent = popped.toLocaleString();
    counter.setAttribute("aria-label", popped + (popped === 1 ? " bubble" : " bubbles") + " popped");
  }
  if (!MINIGAME) updateCounter();

  // ---- Ambient bubbles ----------------------------------------------------

  // Every so often a bubble rises from the bottom of the screen on its own.
  var RANDOM_MIN = 2, RANDOM_MAX = 5; // seconds between random bubbles
  var MIDDLE_SKIP = 0.7; // chance a bubble that lands in the middle 50% moves out to the sides
  function randomX() {
    var p = Math.random();
    if (p > 0.25 && p < 0.75 && Math.random() < MIDDLE_SKIP) {
      // move it to a random spot in the left or right quarter instead
      p = Math.random() * 0.5;
      if (p >= 0.25) p += 0.5;
    }
    return p * window.innerWidth;
  }
  function randomBubble() {
    if (!document.hidden && !game) spawn(randomX(), window.innerHeight + SIZE * 2, true); // well below the bottom edge
    setTimeout(randomBubble, (RANDOM_MIN + Math.random() * (RANDOM_MAX - RANDOM_MIN)) * 1000);
  }
  setTimeout(randomBubble, (RANDOM_MIN + Math.random() * (RANDOM_MAX - RANDOM_MIN)) * 1000);
})();
