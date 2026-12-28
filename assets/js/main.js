/* Café Lumi — interactions (vanilla, ~2 Ko) */
(function () {
  "use strict";

  var LANG = document.documentElement.lang;
  var PAGES = { fr: "index.html", en: "en.html", he: "he.html" };

  /* --- hauteur du bandeau démo (cale l'en-tête collant dessous) --- */
  var demoBanner = document.querySelector(".demo-banner");
  function syncBannerHeight() {
    var h = demoBanner ? demoBanner.offsetHeight : 0;
    document.documentElement.style.setProperty("--demo-h", h + "px");
  }
  syncBannerHeight();
  window.addEventListener("resize", syncBannerHeight);
  window.addEventListener("load", syncBannerHeight);

  /* --- mémorise la langue choisie --- */
  var langLinks = document.querySelectorAll("[data-lang]");
  for (var i = 0; i < langLinks.length; i++) {
    langLinks[i].addEventListener("click", function () {
      try { localStorage.setItem("lumi-lang", this.getAttribute("data-lang")); } catch (e) {}
    });
  }

  /* --- revient dans la langue mémorisée quand on arrive sur la racine --- */
  try {
    var saved = localStorage.getItem("lumi-lang");
    var file = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    if (saved && PAGES[saved] && saved !== LANG && file === "index.html") {
      location.replace(PAGES[saved]);
      return;
    }
  } catch (e) {}

  /* --- menu mobile --- */
  var burger = document.querySelector("[data-burger]");
  var nav = document.getElementById("mainNav");
  if (burger && nav) {
    var setOpen = function (open) {
      document.body.classList.toggle("nav-open", open);
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    };
    burger.addEventListener("click", function () {
      setOpen(!document.body.classList.contains("nav-open"));
    });
    nav.addEventListener("click", function (ev) {
      if (ev.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") setOpen(false);
    });
  }

  /* --- statut d'ouverture + jour en cours (heure de Jérusalem) --- */
  var HOURS = {
    0: ["07:30", "19:00"],
    1: ["07:30", "19:00"],
    2: ["07:30", "19:00"],
    3: ["07:30", "19:00"],
    4: ["07:30", "19:00"],
    5: ["07:30", "15:00"],
    6: null
  };
  var DAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  function nowInJerusalem() {
    var parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jerusalem",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).formatToParts(new Date());
    var map = {};
    for (var k = 0; k < parts.length; k++) map[parts[k].type] = parts[k].value;
    var hour = parseInt(map.hour, 10);
    if (hour === 24) hour = 0;
    return { day: DAY_INDEX[map.weekday], mins: hour * 60 + parseInt(map.minute, 10) };
  }

  function toMin(t) {
    var p = t.split(":");
    return parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
  }
  function pretty(t) {
    var p = t.split(":");
    return parseInt(p[0], 10) + ":" + p[1];
  }

  function updateStatus() {
    var el = document.getElementById("openStatus");
    var now = nowInJerusalem();
    var day = now.day;
    var mins = now.mins;
    var days = [];
    try { days = JSON.parse(el ? el.getAttribute("data-days") : "[]"); } catch (e) {}

    if (el) {
      var today = HOURS[day];
      var open = false;
      var text = "";

      if (today && mins >= toMin(today[0]) && mins < toMin(today[1])) {
        open = true;
        text = el.getAttribute("data-open").replace("{time}", pretty(today[1]));
      } else {
        var when = null;
        var label = "";
        if (today && mins < toMin(today[0])) {
          when = today[0];
          label = days[day];
        } else {
          for (var s = 1; s <= 7; s++) {
            var nd = (day + s) % 7;
            if (HOURS[nd]) { when = HOURS[nd][0]; label = days[nd]; break; }
          }
        }
        if (when) {
          text = el.getAttribute("data-closed").replace("{day}", label).replace("{time}", pretty(when));
        }
      }
      var target = el.querySelector(".status-text");
      if (target) target.textContent = text;
      el.classList.toggle("is-closed", !open);
    }

    var rows = document.querySelectorAll(".hours-row");
    for (var r = 0; r < rows.length; r++) {
      var ds = (rows[r].getAttribute("data-days") || "").split(",");
      var isToday = false;
      for (var d = 0; d < ds.length; d++) if (parseInt(ds[d], 10) === day) isToday = true;
      rows[r].classList.toggle("is-today", isToday);
    }
  }

  updateStatus();
  setInterval(updateStatus, 60000);
})();
