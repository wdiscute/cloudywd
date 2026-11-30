/*
 * (?) and (!) bubbles for the datapack generators (Starcatcher, Artisan Machines, wd's Selling Bin).
 *
 * Each generator writes its bubbles as <span class="tip">?<span class="tip-text">…</span></span>
 * and styles .tip-text itself. Left where it is, the text can end up under other parts of
 * the page: panels with a blur each paint as their own layer, and the site header sits on top.
 * So the text is shown in one floating box at the end of the page instead, above everything,
 * using the generator's own .tip-text look. It opens above the bubble, or below it when there
 * isn't room under the site header, and always stays inside the window.
 *
 * Usage: add this after the generator's own script:
 *   <script src="/mods/generator-tips.js"></script>
 */
(function () {
  var style = document.createElement("style");
  style.textContent =
    // the text inside each bubble is only the source now; the floating box shows it
    ".tip .tip-text{visibility:hidden!important;opacity:0!important}" +
    ".tip-text.tip-float{position:fixed!important;left:0;top:0;bottom:auto!important;right:auto!important;" +
    "z-index:2147483000!important;visibility:visible!important;opacity:1!important;transition:none!important}" +
    ".tip-float[hidden]{display:none!important}" +
    ".tip-float::after{display:none!important}";
  document.head.appendChild(style);

  var float = document.createElement("span");
  float.className = "tip-text tip-float";
  float.setAttribute("role", "tooltip");
  float.hidden = true;
  document.body.appendChild(float);

  var current = null, hideTimer = null;
  var GAP = 8;

  function show(tip) {
    clearTimeout(hideTimer);
    var src = tip.querySelector(".tip-text");
    if (!src) return;
    current = tip;
    float.innerHTML = src.innerHTML;
    float.hidden = false;
    var r = tip.getBoundingClientRect();
    var w = float.offsetWidth, h = float.offsetHeight;
    var header = document.querySelector(".site");
    var minTop = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    var top = r.top - GAP - h;
    if (top < minTop + 4) top = r.bottom + GAP; // no room above: open below
    top = Math.max(4, Math.min(top, window.innerHeight - h - 4));
    var left = Math.max(8, Math.min(r.left - 10, window.innerWidth - w - 8));
    float.style.transform = "translate(" + Math.round(left) + "px," + Math.round(top) + "px)";
  }
  function hide() {
    current = null;
    float.hidden = true;
  }
  // A short grace period, so the cursor can move from the (?) onto the text.
  function hideSoon() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, 120);
  }

  document.addEventListener("mouseover", function (e) {
    var tip = e.target instanceof Element && e.target.closest(".tip");
    if (tip && tip !== current) show(tip);
    else if (tip || float.contains(e.target)) clearTimeout(hideTimer);
  });
  document.addEventListener("mouseout", function (e) {
    if (!current) return;
    var to = e.relatedTarget;
    if (to instanceof Node && (current.contains(to) || float.contains(to))) return;
    if (current.contains(e.target) || float.contains(e.target)) hideSoon();
  });
  document.addEventListener("focusin", function (e) {
    var tip = e.target instanceof Element && e.target.closest(".tip");
    if (tip) show(tip);
  });
  document.addEventListener("focusout", function (e) {
    if (current && current.contains(e.target)) hideSoon();
  });
  // A bubble removed while open (the form re-renders on every edit) takes its text with it.
  document.addEventListener("input", function () { if (current && !document.contains(current)) hide(); }, true);
  document.addEventListener("click", function () { if (current && !document.contains(current)) hide(); }, true);
  // Scrolling would leave the box behind, so it closes instead.
  document.addEventListener("scroll", function (e) { if (current && !float.contains(e.target)) hide(); }, true);
  window.addEventListener("resize", hide);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
})();
