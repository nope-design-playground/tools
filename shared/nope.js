/* =========================================================================
   nope.js — funzioni condivise da tutti i nope tools
   Nessuna dipendenza, nessuna chiamata di rete. Funziona anche aprendo
   i file direttamente dal computer (file://).
   ========================================================================= */

/* Elenco dei tool: alimenta il menu laterale e la pagina catalogo.
   Per aggiungere un tool aggiungi una riga qui. */
var NOPE_TOOLS = [
  { id: "timer", name: "Timer", icon: "stopwatch", path: "timer/",
    description: {
      it: "Timer visivo ispirato al <strong>Time Timer</strong> di Jan Rogers, con l’aggiunta della funzione <strong>split</strong> per suddividere il tempo in frazioni.",
      en: "Visual timer inspired by Jan Rogers’ <strong>Time Timer</strong>, with an added <strong>split</strong> feature to divide time into equal parts."
    } },
  { id: "mixer", name: "Mixer", icon: "shuffle", path: "mixer/",
    description: {
      it: "Generatore casuale di <strong>combinazioni</strong>, ad esempio per creare <strong>sfide progettuali</strong> mescolando persone, comportamenti e contesti.",
      en: "Random <strong>combination</strong> generator, for example to create <strong>design challenges</strong> by mixing people, behaviours and contexts."
    } },
  { id: "quiz", name: "Quiz", icon: "circle-question", path: "quiz/", soon: true,
    description: {
      it: "Generatore di quiz in base a coppie immagine/testo, ad esempio per imparare nomi di persone, o per ripassare concetti.",
      en: "Quiz generator based on image/text pairs, for example to learn people’s names or review concepts."
    } }
];
/* soon: true = in arrivo. Il tool compare nel catalogo ma non è ancora cliccabile.
   Toglilo quando la cartella del tool è pronta. */

/* Percorso della cartella principale, ricavato dalla posizione di questo file.
   Serve per costruire i link sia online sia in locale. */
var NOPE_ROOT = (function () {
  var src = document.currentScript && document.currentScript.src;
  return src ? src.replace(/shared\/nope\.js.*$/, "") : "./";
})();

var nope = {

  /* --- Memoria locale (solo preferenze, resta nel browser) ------------- */
  load: function (key, fallback) {
    try {
      var value = localStorage.getItem("nope:" + key);
      return value === null ? fallback : JSON.parse(value);
    } catch (e) { return fallback; }
  },
  save: function (key, value) {
    try { localStorage.setItem("nope:" + key, JSON.stringify(value)); } catch (e) { /* storage non disponibile: pazienza */ }
  },

  /* --- Schermo intero -------------------------------------------------- */
  toggleFullscreen: function () {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  },

  /* --- Schermo sempre acceso (mentre un timer gira) ------------------- */
  _wakeLock: null,
  keepAwake: function (on) {
    if (!("wakeLock" in navigator)) return;
    if (on && !nope._wakeLock) {
      navigator.wakeLock.request("screen").then(function (lock) { nope._wakeLock = lock; }).catch(function () {});
    } else if (!on && nope._wakeLock) {
      nope._wakeLock.release();
      nope._wakeLock = null;
    }
  },

  /* --- Suono (generato dal browser, nessun file audio) ---------------- */
  _audio: null,
  beep: function (times, frequency) {
    times = times || 1;
    frequency = frequency || 880;
    try {
      nope._audio = nope._audio || new (window.AudioContext || window.webkitAudioContext)();
      var ctx = nope._audio;
      for (var i = 0; i < times; i++) {
        var start = ctx.currentTime + i * 0.35;
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.4, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.32);
      }
    } catch (e) { /* audio non disponibile */ }
  },

  /* --- Lingua (italiano / inglese), condivisa da tutti i tool ---------- */
  /* Nell'HTML: data-i18n="chiave" per il testo, data-i18n-aria="chiave" per aria-label.
     texts = { it: { chiave: "…" }, en: { chiave: "…" } } */
  lang: (function () {
    try { return JSON.parse(localStorage.getItem("nope:lang")) || "it"; } catch (e) { return "it"; }
  })(),
  setLang: function (lang) {
    nope.lang = lang;
    nope.save("lang", lang);
    document.documentElement.lang = lang;
  },
  applyTexts: function (texts) {
    var dict = texts[nope.lang];
    document.documentElement.lang = nope.lang;
    document.querySelectorAll("[data-i18n]").forEach(function (node) {
      var key = node.getAttribute("data-i18n");
      if (dict[key] !== undefined) node.textContent = dict[key];
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (node) {
      var key = node.getAttribute("data-i18n-aria");
      if (dict[key] !== undefined) node.setAttribute("aria-label", dict[key]);
    });
  },

  /* --- Formattazione tempo: 125 secondi → "2:05" ---------------------- */
  formatTime: function (totalSeconds) {
    var s = Math.max(0, Math.ceil(totalSeconds));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var sec = s % 60;
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    return h > 0 ? h + ":" + pad(m) + ":" + pad(sec) : m + ":" + pad(sec);
  },

  /* --- Menu laterale con l'elenco dei tool ---------------------------- */
  /* Nell'HTML: <button class="btn btn--ghost btn--icon drawer-toggle" data-drawer-toggle aria-label="Menu"><i data-icon="bars"></i></button>
     Il pannello viene creato da qui. */
  initDrawer: function (currentId) {
    var toggle = document.querySelector("[data-drawer-toggle]");
    if (!toggle) return;

    var drawer = document.createElement("nav");
    drawer.className = "drawer";
    drawer.id = "nope-drawer";
    drawer.setAttribute("data-open", "false");
    drawer.setAttribute("aria-label", "nope tools");

    var html = '<ul class="drawer-list">';
    NOPE_TOOLS.forEach(function (tool) {
      if (tool.soon) return;
      var current = tool.id === currentId;
      html += '<li><a class="drawer-link" href="' + NOPE_ROOT + tool.path + 'index.html"' +
        (current ? ' aria-current="page"' : "") + ">" +
        nopeIcon(tool.icon) +
        '<span class="drawer-link-name">' + tool.name + "</span>" +
        // Il tool aperto lo dice a parole, gli altri hanno la freccia
        (current ? '<span class="drawer-link-end mono">' + (nope.lang === "en" ? "open" : "aperto") + "</span>"
                 : '<span class="drawer-link-end">' + nopeIcon("arrow-right") + "</span>") +
        "</a></li>";
    });
    html += "</ul>";
    html += '<a class="drawer-logo" href="' + NOPE_ROOT + 'index.html" aria-label="nope.design — tutti i tool">nope.design</a>';
    drawer.innerHTML = html;
    // Subito dopo il bottone: così con Tab si entra nel menu nell'ordine giusto
    toggle.insertAdjacentElement("afterend", drawer);

    toggle.setAttribute("aria-controls", "nope-drawer");
    toggle.setAttribute("aria-expanded", "false");

    var labels = nope.lang === "en"
      ? { open: "Open the tools menu", close: "Close the tools menu" }
      : { open: "Apri il menu dei tool", close: "Chiudi il menu dei tool" };
    toggle.setAttribute("aria-label", labels.open);

    function isOpen() { return drawer.getAttribute("data-open") === "true"; }

    function setOpen(open) {
      drawer.setAttribute("data-open", String(open));
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? labels.close : labels.open);
      toggle.innerHTML = nopeIcon(open ? "xmark" : "bars");
      // Accessibilità: aprendo il menu il focus va al primo link
      if (open) {
        var first = drawer.querySelector("a");
        if (first) first.focus();
      }
    }
    toggle.addEventListener("click", function () { setOpen(!isOpen()); });
    document.addEventListener("keydown", function (e) {
      // Esc chiude il menu e riporta il focus sul bottone
      if (e.key === "Escape" && isOpen()) { setOpen(false); toggle.focus(); }
    });
    // Se il focus esce dal menu (es. Tab oltre l'ultimo link), il menu si chiude
    drawer.addEventListener("focusout", function (e) {
      if (isOpen() && e.relatedTarget && !drawer.contains(e.relatedTarget) && e.relatedTarget !== toggle) setOpen(false);
    });
  }
};
