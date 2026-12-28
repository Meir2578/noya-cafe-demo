/* Café Kef — séquence "le café se verse" pilotée par le scroll (vanilla, ~4 Ko)
   Une vraie vidéo de versement se cale sur la progression du scroll, puis la
   caméra recule jusqu'à la devanture photographiée. Une seule variable p (0 → 1)
   alimente toutes les couches via des propriétés CSS. */
(function () {
  "use strict";

  var section = document.querySelector("[data-pour]");
  if (!section) return;

  var stage = section.querySelector(".pour__stage");
  var video = section.querySelector(".pour__video");
  var brand = section.querySelector(".pour__brand");
  if (!stage) return;

  var brandName = section.getAttribute("data-brand") || "";
  if (brandName && brand) brand.textContent = brandName;

  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  if (/[?&]static=1/.test(location.search)) reduce = true;   /* aperçu de la version statique */
  if (reduce) { section.classList.add("pour--static"); return; }

  var now = function () { return window.performance ? performance.now() : Date.now(); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var smooth = function (t) { return t * t * (3 - 2 * t); };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var range = function (p, a, b) { return smooth(clamp((p - a) / (b - a), 0, 1)); };
  var set = function (k, v) { section.style.setProperty(k, v); };

  /* ---- vidéo : chargée à l'approche de la section, image par image au scroll ---- */
  var dur = 0, loaded = false, lastT = -1, seeking = false, seekStart = 0, seeks = 0, slow = 0, fallback = false;

  function loadVideo() {
    if (loaded || !video) return;
    loaded = true;
    var s = video.querySelector("source[data-src]");
    if (s) { s.src = s.getAttribute("data-src"); video.load(); }
  }

  if (video) {
    video.addEventListener("loadedmetadata", function () {
      dur = video.duration || 0;
      render(progress());            /* la premiere image se cale des que la duree est connue */
    });
    video.addEventListener("seeked", function () {
      if (!seekStart) return;
      var lat = now() - seekStart;
      seekStart = 0;
      seeking = false;
      seeks++;
      if (lat > 240) slow++;
      /* si le navigateur met trop de temps à se déplacer dans la vidéo,
         on bascule sur une lecture normale déclenchée par le scroll */
      if (seeks === 6 && slow >= 4) fallback = true;
    });
  }

  function seek(t) {
    if (!video || !dur || fallback) return;
    t = clamp(t, 0, dur - 0.04);
    if (lastT >= 0 && Math.abs(t - lastT) < 0.034) return;
    if (seeking && now() - seekStart < 600) return;   /* une seek à la fois */
    lastT = t;
    seeking = true;
    seekStart = now();
    try { video.currentTime = t; } catch (e) { seeking = false; }
  }

  function render(p) {
    var pour = range(p, 0.06, 0.58);          /* le versement */
    var fadeV = 1 - range(p, 0.54, 0.64);     /* la vidéo s'efface */
    var shopIn = range(p, 0.54, 0.65);        /* la devanture apparaît */
    var zoom = range(p, 0.54, 0.97);          /* recul de la caméra */
    var brandIn = range(p, 0.80, 0.87);
    var brandOut = 1 - range(p, 0.93, 0.965);

    if (fallback) {
      if (video && p > 0.03 && video.paused) { try { video.play(); } catch (e) {} }
    } else {
      seek(pour * dur);
    }

    set("--video-o", fadeV.toFixed(3));
    set("--video-s", mix(1.02, 1.09, pour).toFixed(4));
    set("--shop-o", shopIn.toFixed(3));
    set("--shop-s", mix(2.6, 1, zoom).toFixed(4));
    set("--brand-o", (brandIn * brandOut).toFixed(3));
    set("--brand-s", mix(1.08, 1, brandIn).toFixed(3));
    set("--scrim-o", (brandIn * brandOut * 0.9).toFixed(3));
    set("--glow-o", (Math.max(0, 1 - Math.abs(p - 0.59) / 0.1) * 0.55).toFixed(3));
    set("--hint-o", (1 - range(p, 0.01, 0.07)).toFixed(2));
    set("--top-o", (1 - range(p, 0, 0.1)).toFixed(2));
    set("--bot-o", range(p, 0.9, 0.99).toFixed(2));
  }

  function progress() {
    var total = section.offsetHeight - stage.offsetHeight;
    if (total <= 0) return 1;
    return clamp(-section.getBoundingClientRect().top / total, 0, 1);
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      var r = section.getBoundingClientRect();
      if (r.bottom < -240 || r.top > window.innerHeight + 240) return;
      render(progress());
    });
  }

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) { loadVideo(); io.disconnect(); break; }
      }
    }, { rootMargin: "160% 0px" });
    io.observe(section);
  } else {
    loadVideo();
  }

  render(progress());
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { render(progress()); });
  window.addEventListener("orientationchange", function () { render(progress()); });
  if (document.readyState === "complete") { render(progress()); }
  else { window.addEventListener("load", function () { render(progress()); }); }
})();
