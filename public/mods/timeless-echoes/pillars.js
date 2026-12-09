/* Floating gleemslate pillars in the background of the Timeless Echoes page.
   Each pillar is a stack of CSS 3D cubes, trimmed gleemslate on both ends and
   gleemslate pillar blocks in between. Styles live in index.html (.te-pillars). */
(function () {
  // x: horizontal spot (vw), y: top of the pillar (vh), size: block size (px),
  // blocks: middle pillar blocks, dur/delay: float timing (s), dim: brightness for depth
  var PILLARS = [
    { x: 4,  y: 18, size: 58, blocks: 4, dur: 11, delay: 0,  dim: 1,   side: "l" },
    { x: 15, y: 46, size: 40, blocks: 3, dur: 14, delay: -5, dim: .7,  side: "l" },
    { x: 4,  y: 52, size: 58, blocks: 3, dur: 12, delay: -8, dim: 1,   side: "r" },
    { x: 15, y: 10, size: 40, blocks: 4, dur: 15, delay: -3, dim: .7,  side: "r" }
  ];
  var FACES = ["front", "back", "left", "right"];

  function block(type, ends) {
    var b = document.createElement("div");
    b.className = "te-block te-" + type;
    FACES.concat(ends).forEach(function (f) {
      var face = document.createElement("i");
      face.className = "te-face te-" + f;
      b.appendChild(face);
    });
    return b;
  }

  var wrap = document.createElement("div");
  wrap.className = "te-pillars";
  wrap.setAttribute("aria-hidden", "true");

  PILLARS.forEach(function (p) {
    var float = document.createElement("div");
    float.className = "te-float te-" + p.side;
    float.style.cssText =
      (p.side === "l" ? "left:" : "right:") + p.x + "vw;top:" + p.y + "vh;" +
      "--s:" + p.size + "px;--dim:" + p.dim + ";" +
      "animation-duration:" + p.dur + "s;animation-delay:" + p.delay + "s";

    var pillar = document.createElement("div");
    pillar.className = "te-pillar";
    pillar.appendChild(block("trimmed", ["top"]));
    for (var i = 0; i < p.blocks; i++) pillar.appendChild(block("column", []));
    pillar.appendChild(block("trimmed", ["bottom"]));

    float.appendChild(pillar);
    wrap.appendChild(float);
  });

  document.body.insertBefore(wrap, document.body.firstChild);
})();
