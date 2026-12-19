
/*
 * cloudywd.dev – shared mods header
 *
 * Usage: put this as the FIRST thing inside <body> on every mod page,
 * and wrap everything else on the page in <div class="content">:
 *   <body>
 *   <script src="/mods/header.js"></script>
 *   <div class="content">
 *     ...page...
 *   </div>
 *   </body>
 *
 * The header stays pinned at the top; only .content scrolls,
 * so its scrollbar sits below the header.
 *
 * To add, remove or reorder mods, edit the MODS list below.
 * "color" is the colour a mod's name turns when hovered (use its page's --focus).
 * Every page updates.
 *
 * The current page is highlighted automatically from its URL.
 * (Optional) force it:
 * <script src="/mods/header.js" data-current="/mods/starcatcher/"></script>
 */
(function () {
  var MODS = [
    { name: "Starcatcher",           href: "/mods/starcatcher/", color: "#8fd0ff" },
    { name: "Timeless Echoes",       href: "/mods/timeless-echoes/", color: "#b48cff" },
    { name: "Artisan Machines",      href: "/mods/artisan-machines/", color: "#ff9a8f" },
    { name: "Fancy Tab Sections",    href: "/mods/fancy-tab-sections/", color: "#ffd35c" },
    { name: "wd's Selling Bin",      href: "/mods/wds-selling-bin/", color: "#7fdcc6" },
    { name: "Starcatcher's Delight", href: "/mods/starcatchers-delight/", color: "#ff9a6b" },
    { name: "Starcatcher Lite",      href: "/mods/starcatcher-lite/", color: "#8fd6d6" },
    { name: "LibTooltips",           href: "/mods/libtooltips/", color: "#b4a5e6" },
    { name: "wd's Utils",            href: "/mods/wds-utils/", color: "#5fd98a" },
    { name: "Laicaps",               href: "/mods/laicaps/", color: "#7cc4ff" }
  ];

  var CSS = `

/* Page layout: the page itself never scrolls. The body is exactly one
   screen tall: the header on top, and .content filling the rest.
   Only .content scrolls, so the header never moves and the scrollbar
   only appears next to the content.
   color-scheme tells the browser the site is dark (dark scrollbars etc). */
html {
    color-scheme: dark;
    height: 100%;
    overflow: hidden;
}

body {
    height: 100%;
    min-height: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
}

.site {
    flex: none;
    /* Keeps the header (and its "More" dropdown) above the page content. */
    position: relative;
    z-index: 1000;
    /* Captured on its own during the page-to-page fade, so it stays still
       while only the content below fades. */
    view-transition-name: site-header;
}

.content {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    scrollbar-color: color-mix(in srgb, var(--accent, #e9ecf3) 35%, transparent) transparent;
}

.content:focus {
    outline: none;
}

/* The header takes its colours from the page's own --accent and --focus
   (set in each page's :root), so it always matches the page. Pages that
   don't set them (like /mods/) get a neutral grey header. */
.site {
    --hd-focus: var(--focus, #c8ccd6);
    --hd-accent: var(--accent, #e9ecf3);
    --hd-text: color-mix(in srgb, var(--hd-focus) 45%, #b8b8b8);
    --hd-line: color-mix(in srgb, var(--hd-accent) 18%, transparent);
    width: 100%;
    margin: 0;
    padding: 0;
    font-family: "Outfit", system-ui, sans-serif;
    font-size: 16px;
    line-height: normal;
    box-sizing: border-box;
    border-bottom: 1px solid var(--hd-line);
    background: color-mix(in srgb, color-mix(in srgb, var(--hd-focus) 10%, #000) 45%, transparent);
    backdrop-filter: blur(8px);
}

.site *,
.site *::before,
.site *::after {
    box-sizing: border-box;
    font-family: "Outfit", system-ui, sans-serif;
}

.site .in {
    width: 100%;
    max-width: 1200px;
    margin: 0 auto;
    padding: 12px 20px;
    display: flex;
    align-items: center;
    gap: 14px;
    flex-wrap: nowrap;
}

.site .root {
    font-weight: 700;
    font-size: 1.2rem;
    color: #fff;
    text-decoration: none;
}

.site .root:hover {
    color: color-mix(in srgb, var(--hd-focus) 50%, #fff);
}

.site .sep {
    color: color-mix(in srgb, var(--hd-accent) 40%, transparent);
    font-weight: 300;
    font-size: 1.4rem;
    line-height: 1;
}

.site .area {
    font-size: .95rem;
    font-weight: 500;
    color: var(--hd-text);
    text-decoration: none;
    white-space: nowrap;
    transition: color .15s;
}

.site .area:hover {
    color: #fff;
}

.site nav {
    display: flex;
    flex: 1 1 0;
    min-width: 0;
    margin-left: 32px;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 6px 22px;
}

.js .site nav {
    flex-wrap: nowrap;
}

/* Each link reserves the width of its bold version (an invisible bold copy
   of the text sits underneath), so links don't shift when the current
   page's link turns bold. */
.site nav .label {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
}

.site nav .label::after {
    content: attr(data-text);
    content: attr(data-text) / "";
    font-weight: 600;
    height: 0;
    visibility: hidden;
    overflow: hidden;
    user-select: none;
    pointer-events: none;
}

.site nav a {
    position: relative;
    white-space: nowrap;
    padding: 6px 0;
    font-size: .95rem;
    font-weight: 500;
    color: var(--hd-text);
    text-decoration: none;
    transition: color .15s;
}

.site nav a::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 2px;
    border-radius: 2px;
    background: currentColor;
    transform: scaleX(0);
    transform-origin: left;
    transition: transform .18s;
}

.site nav a:hover {
    color: var(--mod, #fff);
}

.site nav a:hover::after,
.site nav a:focus-visible::after {
    transform: scaleX(1);
}

.site nav a[aria-current="page"] {
    color: var(--hd-focus);
    font-weight: 600;
}

.site nav a[aria-current="page"]::before {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 2px;
    border-radius: 2px;
    background: var(--hd-focus);
}

.site nav a[aria-current="page"]::after {
    background: #fff;
}

.site nav a[aria-current="page"]:hover {
    color: var(--mod, #fff);
}

.site .more {
    position: relative;
    flex: none;
}

.site .more .trig {
    display: inline-block;
    cursor: default;
    padding-right: 16px;
}

.site .more .trig::before {
    content: "";
    position: absolute;
    right: 2px;
    top: 50%;
    width: 5px;
    height: 5px;
    margin-top: -5px;
    border-right: 2px solid currentColor;
    border-bottom: 2px solid currentColor;
    transform: rotate(45deg);
}

.site .more:hover .trig,
.site .more:focus-within .trig {
    color: #fff;
}

.site .more:hover .trig::after,
.site .more:focus-within .trig::after {
    transform: scaleX(1);
}

.site .menu {
    display: none;
    position: absolute;
    right: 0;
    top: 100%;
    padding-top: 10px;
    z-index: 20;
}

.site .more:hover .menu,
.site .more:focus-within .menu {
    display: block;
}

.site .menu-in {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    padding: 16px 20px;
    min-width: 190px;
    background: color-mix(in srgb, color-mix(in srgb, var(--hd-focus) 14%, #000) 97%, transparent);
    border: 1px solid color-mix(in srgb, var(--hd-accent) 22%, transparent);
    border-radius: 14px;
    box-shadow: 0 12px 32px rgba(0,0,0,.4);
}

.site .tool {
    flex: none;
    width: 22px;
    height: 22px;
    position: absolute;
    right: 20px;
    top: 50%;
    transform: translateY(-50%);
    background: var(--hd-text);
    -webkit-mask: url(/mods/icons/translate.png) center / contain no-repeat;
    mask: url(/mods/icons/translate.png) center / contain no-repeat;
    transition: background .15s;
}

@media (max-width: 1320px) {
    .site .in {
        padding-right: 60px;
    }
}

.site .tool:hover {
    background: #fff;
}

.site .tool[aria-current="page"] {
    background: var(--hd-focus);
}

/* Glassy "Feedback" pill linking to /feedback/ (wiki and generator
   sidebars, and under "Join the Discord" on landing pages). */
.feedback-pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 8px 20px;
    font-family: "Outfit", system-ui, sans-serif;
    font-size: .95rem;
    font-weight: 600;
    letter-spacing: .01em;
    line-height: 1.2;
    color: #fff;
    text-decoration: none;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, .28);
    background: linear-gradient(180deg, rgba(255, 255, 255, .2), rgba(255, 255, 255, .06));
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .35), 0 6px 18px rgba(0, 0, 0, .18);
    backdrop-filter: blur(12px) saturate(1.4);
    -webkit-backdrop-filter: blur(12px) saturate(1.4);
    transition: background .15s, border-color .15s, transform .15s;
}

.feedback-pill:hover {
    background: linear-gradient(180deg, rgba(255, 255, 255, .3), rgba(255, 255, 255, .12));
    border-color: rgba(255, 255, 255, .5);
    transform: translateY(-1px);
}

.discord + .feedback-row {
    margin-top: 16px;
    text-align: center;
}

/* Bottom left corner: the effects button, then any corner buttons a mod's
   own script adds (score counters and such), lined up next to each other. */
.fx-corner {
    position: fixed;
    left: 16px;
    bottom: 16px;
    z-index: 10;
    display: flex;
    align-items: center;
    gap: 8px;
}

.fx-toggle {
    padding: 8px 16px;
    font: 600 .95rem "Outfit", system-ui, sans-serif;
    color: #fff;
    cursor: pointer;
    background: rgba(255, 255, 255, .07);
    border: 1px solid rgba(255, 255, 255, .28);
    border-radius: 999px;
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    transition: background .15s, border-color .15s;
}

.fx-toggle:hover {
    background: rgba(255, 255, 255, .14);
    border-color: rgba(255, 255, 255, .6);
}

/* Effects off: no blur anywhere on the page. Each mod's own script
   hides and stops its background effects. */
html.fx-off *,
html.fx-off *::before,
html.fx-off *::after {
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
}
`;

  var script = document.currentScript;
  var forced = script && script.getAttribute("data-current");

  function norm(p) {
    return p.replace(/\/$/, "").replace(/\.html$/, "");
  }

  var path = norm(location.pathname);

  function isCurrent(m) {
    return norm(m.href) === (forced ? norm(forced) : path);
  }

  // Load Outfit font
  var font = document.createElement("link");
  font.rel = "stylesheet";
  font.href = "https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap";
  document.head.appendChild(font);

  // Add header CSS
  var style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  document.documentElement.classList.add("js");

  // Create header
  var header = document.createElement("header");
  header.className = "site";

  header.innerHTML =
    '<div class="in">' +
      '<a class="root" href="/">cloudywd</a>' +
      '<span class="sep" aria-hidden="true">|</span>' +
      '<a class="area" href="/mods/">Mods</a>' +
      '<nav id="modnav" aria-label="Mods">' +
        MODS.map(function (m) {
          return '<a href="' + m.href + '" style="--mod:' + m.color + '" aria-label="' + m.name + '"' +
            (isCurrent(m) ? ' aria-current="page"' : '') +
            '><span class="label" data-text="' + m.name + '">' + m.name + '</span></a>';
        }).join("") +
        '<div class="more" hidden>' +
          '<a class="trig" tabindex="0" role="button" aria-haspopup="true">More</a>' +
          '<div class="menu"><div class="menu-in"></div></div>' +
        '</div>' +
      '</nav>' +
    '</div>' +
      '<a class="tool" href="/mods/translating/" title="Translator" aria-label="Translator"' +
        (path === "/mods/translating" ? ' aria-current="page"' : '') + '></a>';

  document.body.insertBefore(header, document.body.firstChild);

  // Effects on/off button, bottom left, remembered in the browser.
  // Off adds "fx-off" to <html> and fires "fx-change" on document, so each
  // mod's background script can hide and stop its effects.
  var FX_KEY = "cloudywd-fx-off";
  try {
    if (localStorage.getItem(FX_KEY) === "1") document.documentElement.classList.add("fx-off");
  } catch (e) {}

  var corner = document.createElement("div");
  corner.className = "fx-corner";
  var fxButton = document.createElement("button");
  fxButton.type = "button";
  fxButton.className = "fx-toggle";

  function updateFxButton() {
    var off = document.documentElement.classList.contains("fx-off");
    fxButton.textContent = off ? "Enable effects" : "Disable effects";
  }

  updateFxButton();
  fxButton.addEventListener("click", function () {
    var off = document.documentElement.classList.toggle("fx-off");
    try { localStorage.setItem(FX_KEY, off ? "1" : "0"); } catch (e) {}
    updateFxButton();
    document.dispatchEvent(new Event("fx-change"));
  });
  corner.appendChild(fxButton);
  document.body.appendChild(corner);

  // Fit as many links as possible, put the rest in "More"
  var nav = header.querySelector("#modnav");
  var more = nav.querySelector(".more");
  var menu = more.querySelector(".menu-in");

  var links = [].slice.call(nav.querySelectorAll(":scope > a"));

  var clones = links.map(function (a) {
    var c = a.cloneNode(true);
    c.hidden = true;
    menu.appendChild(c);
    return c;
  });

  var gap = 22;
  var w = [];
  var moreW = 0;

  function measure() {
    links.forEach(function (l) {
      l.hidden = false;
    });

    more.hidden = false;

    w = links.map(function (l) {
      return l.offsetWidth;
    });

    moreW = more.offsetWidth;
    more.hidden = true;
  }

  function layout() {
    var avail = nav.clientWidth;
    var n = links.length;
    var k = n;

    var total = w.reduce(function (a, b) {
      return a + b;
    }, 0) + gap * (n - 1);

    // Not all of them fit: show as many as fit next to "More". On narrow screens that can
    // be none at all, and every mod goes in "More" (instead of one link overlapping "Mods").
    if (total > avail) {
      k = 0;
      var used = 0;

      for (var i = 0; i < n; i++) {
        used += (i ? gap : 0) + w[i];

        if (used + gap + moreW <= avail) {
          k = i + 1;
        } else {
          break;
        }
      }
    }

    links.forEach(function (l, i) {
      l.hidden = i >= k;
      clones[i].hidden = i < k;
    });

    more.hidden = k >= n;
  }

  function init() {
    measure();
    layout();
  }

  // Fit the links right away so the first frame already looks right,
  // then again once Outfit has loaded (its widths can differ slightly).
  init();
  if (document.fonts && document.fonts.load) {
    document.fonts.load('500 16px "Outfit"')
      .then(init)
      .catch(init);
  } else {
    init();
  }

  // Recalculate when available width changes
  if (window.ResizeObserver) {
    new ResizeObserver(function () {
      measure();
      layout();
    }).observe(nav);
  } else {
    window.addEventListener("resize", function () {
      measure();
      layout();
    });
  }

  // Keyboard scrolling (arrows, Page Down, Space) goes to the focused element.
  // Since .content is what scrolls now, focus it when the page loads.
  function focusContent() {
    var content = document.querySelector(".content");
    if (!content) return;
    content.tabIndex = -1;
    if (!document.activeElement || document.activeElement === document.body) {
      content.focus({ preventScroll: true });
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", focusContent);
  } else {
    focusContent();
  }

})();
