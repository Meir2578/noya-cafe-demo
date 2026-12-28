/* Café Kef — séquence "café versé" pilotée par le scroll (vanilla, ~4 Ko)
   Une seule scène SVG ; la progression p (0 → 1) est calculée depuis la position
   de la section, puis appliquée aux transforms CSS et à quelques attributs SVG. */
(function () {
  "use strict";

  var section = document.querySelector("[data-pour]");
  if (!section) return;

  var stage = section.querySelector(".pour__stage");
  var cam = section.querySelector(".pour__cam");
  var brand = section.querySelector(".pour__brand");
  var sign = document.getElementById("psSign");
  var stream = document.getElementById("psStreamPath");
  var streamHi = document.getElementById("psStreamHi");
  var streamGroup = document.getElementById("psStreamGroup");
  var liquid = document.getElementById("psLiquid");
  var surface = document.getElementById("psSurface");
  var shine = document.getElementById("psShine");
  var steam = document.getElementById("psSteam");

  /* nom affiché : une seule source de vérité par page (data-brand) */
  var brandName = section.getAttribute("data-brand") || "";
  if (brandName) {
    if (brand) brand.textContent = brandName;
    if (sign) sign.textContent = brandName;
  }

  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  if (/[?&]static=1/.test(location.search)) reduce = true;   /* aperçu de la version sans animation */

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var smooth = function (t) { return t * t * (3 - 2 * t); };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var range = function (p, a, b) { return smooth(clamp((p - a) / (b - a), 0, 1)); };

  /* --- géométrie de la tasse (unités du viewBox) --- */
  var SURFACE_EMPTY = 870;
  var SURFACE_FULL = 768;
  var LIQUID_BOTTOM = 884;

  var streamLen = 0;
  if (stream && stream.getTotalLength) {
    try { streamLen = stream.getTotalLength(); } catch (e) { streamLen = 0; }
  }

  var vh = 720, svgScale = 1, finalS = 0.8, finalFY = 500;
  var KEYS = [];
  function measure() {
    var vw = stage.clientWidth || window.innerWidth;
    vh = stage.clientHeight || window.innerHeight;
    svgScale = Math.max(vw / 1600, vh / 1200);       /* preserveAspectRatio="slice" */
    var visibleW = vw / svgScale;                    /* largeur visible à l'échelle 1 */
    var targetW = clamp(visibleW, 900, 1500);
    finalS = clamp(Math.min(visibleW / targetW, (vh / svgScale) / 1150), 0.3, 1.4);
    finalFY = 136 + (0.2 * vh) / (finalS * svgScale);
    /* cadrage d'ouverture : la tasse remplit ~78 % de la largeur, quel que soit l'écran */
    var openS = clamp((0.78 * vw) / (320 * svgScale), 1.35, 3.0);
    KEYS = [
      [0.00, openS, 790],
      [0.26, openS * 0.98, 788],
      [0.60, 1.25, 800],
      [1.00, finalS, finalFY]
    ];
  }

  var FOCUS_X = 600;

  function cameraAt(p) {
    var i = 0;
    while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
    var a = KEYS[i], b = KEYS[i + 1];
    var t = smooth(clamp((p - a[0]) / (b[0] - a[0]), 0, 1));
    return { s: mix(a[1], b[1], t), fy: mix(a[2], b[2], t) };
  }

  function render(p) {
    var c = cameraAt(p);
    var s = c.s;
    /* translate(tx,ty) scale(s) : le point visé (600, fy) reste au centre du viewBox */
    var tx = 800 - s * FOCUS_X;
    var ty = 600 - s * c.fy;
    if (cam) cam.style.transform = "translate(" + tx.toFixed(2) + "px," + ty.toFixed(2) + "px) scale(" + s.toFixed(4) + ")";

    /* filet de café : montée puis arrêt */
    var pourT = range(p, 0.02, 0.13) * (1 - range(p, 0.44, 0.53));
    if (stream && streamLen) {
      var off = (streamLen * (1 - pourT)).toFixed(1);
      stream.setAttribute("stroke-dasharray", streamLen.toFixed(1));
      stream.setAttribute("stroke-dashoffset", off);
      if (streamHi) {
        streamHi.setAttribute("stroke-dasharray", streamLen.toFixed(1));
        streamHi.setAttribute("stroke-dashoffset", off);
      }
      if (streamGroup) streamGroup.style.opacity = pourT > 0.02 ? 1 : 0;
    }

    /* niveau dans la tasse */
    var level = range(p, 0.05, 0.50);
    var cy = mix(SURFACE_EMPTY, SURFACE_FULL, level);
    var hasCoffee = level > 0.004;
    if (liquid) {
      liquid.setAttribute("y", hasCoffee ? cy.toFixed(1) : String(LIQUID_BOTTOM));
      liquid.setAttribute("height", hasCoffee ? Math.max(0, LIQUID_BOTTOM - cy).toFixed(1) : "0");
    }
    if (surface) { surface.setAttribute("cy", cy.toFixed(1)); surface.style.opacity = hasCoffee ? 1 : 0; }
    if (shine) { shine.setAttribute("cy", cy.toFixed(1)); shine.style.opacity = hasCoffee ? 0.55 : 0; }

    /* nom de la marque : apparaît au recul, s'efface quand la devanture arrive */
    var brandIn = range(p, 0.50, 0.66);
    var brandOut = 1 - range(p, 0.74, 0.88);
    section.style.setProperty("--brand-opacity", (brandIn * brandOut).toFixed(3));
    section.style.setProperty("--brand-scale", mix(1.07, 1, brandIn).toFixed(3));

    /* vapeur */
    if (steam) steam.setAttribute("opacity", (0.5 * range(p, 0.52, 0.66)).toFixed(2));

    /* indicateur de scroll */
    section.style.setProperty("--hint-opacity", (1 - range(p, 0.01, 0.07)).toFixed(2));
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      var total = section.offsetHeight - window.innerHeight;
      var p = total > 0 ? clamp(-section.getBoundingClientRect().top / total, 0, 1) : 0;
      render(p);
    });
  }

  measure();

  if (reduce) {
    render(1);                       /* état final statique : tasse pleine, devanture au loin */
    if (brand) brand.style.display = "none";
    /* la version statique ne doit pas laisser de hauteur de scroll inutile */
    section.style.height = "auto";
    section.style.minHeight = "0";
    var hintEl = section.querySelector(".pour__hint");
    if (hintEl) hintEl.style.display = "none";
    return;
  }

  render(0);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { measure(); onScroll(); });
  window.addEventListener("orientationchange", function () { measure(); onScroll(); });
  onScroll();
})();
