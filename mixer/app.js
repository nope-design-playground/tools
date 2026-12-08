/* =========================================================================
   Nope Mixer
   Estrae a caso un elemento da ogni categoria e li mostra insieme
   in una finestra, come spunto per un brief di progetto.
   Le categorie si possono aggiungere, togliere, modificare,
   importare ed esportare in CSV. Tutto resta nel browser.
   ========================================================================= */

var MAX_CATEGORIES = 6;

/* --- Testi dell'interfaccia (italiano e inglese) ------------------------ */

var TEXT = {
  it: {
    skip: "Vai al mixer", language: "Lingua", result: "Combinazione", categoriesTitle: "Categorie",
    generate: "Genera combinazione", again: "Genera nuova", copy: "Copia", copied: "Copiato!", close: "Chiudi",
    space: "Spazio", shortcutGenerate: "genera combinazione", shortcutFullscreen: "schermo intero",
    addCategory: "Aggiungi categoria",
    import: "Importa CSV", export: "Esporta CSV", restore: "Ripristina",
    categoryName: "Nome della categoria", items: "Elementi, uno per riga",
    removeCategory: "Elimina categoria", newCategory: "Nuova categoria",
    empty: "—",
    imported: "Importate {n} categorie dal file.", exported: "File CSV esportato.",
    invalid: "Il file non sembra un CSV valido: serve almeno una colonna con un nome nella prima riga.",
    restored: "Contenuti originali ripristinati.",
    confirmRestore: "Ripristinare i contenuti originali? Le modifiche andranno perse.",
    fullscreen: "Schermo intero", exitFullscreen: "Esci dallo schermo intero",
    count: "{n} elementi"
  },
  en: {
    skip: "Skip to the mixer", language: "Language", result: "Combination", categoriesTitle: "Categories",
    generate: "Generate combination", again: "Generate new", copy: "Copy", copied: "Copied!", close: "Close",
    space: "Space", shortcutGenerate: "generate combination", shortcutFullscreen: "full screen",
    addCategory: "Add category",
    import: "Import CSV", export: "Export CSV", restore: "Reset",
    categoryName: "Category name", items: "Items, one per line",
    removeCategory: "Delete category", newCategory: "New category",
    empty: "—",
    imported: "Imported {n} categories from the file.", exported: "CSV file exported.",
    invalid: "This doesn't look like a valid CSV: it needs at least one column with a name in the first row.",
    restored: "Original content restored.",
    confirmRestore: "Restore the original content? Your changes will be lost.",
    fullscreen: "Full screen", exitFullscreen: "Exit full screen",
    count: "{n} items"
  }
};

/* --- Stato --------------------------------------------------------------- */

var state = {
  lang: nope.load("mixer.lang", "it"),
  // Una copia dei dati per lingua: le modifiche in ITA non toccano EN
  data: nope.load("mixer.data", null) || copy(MIXER_DEFAULTS),
  result: []   // elemento estratto per ogni categoria
};

var el = {
  generate: document.getElementById("generate"),
  categories: document.getElementById("categories"),
  importBtn: document.getElementById("import"),
  exportBtn: document.getElementById("export"),
  restore: document.getElementById("restore"),
  file: document.getElementById("file"),
  status: document.getElementById("status"),
  fullscreen: document.getElementById("fullscreen"),
  lang: document.getElementById("lang"),
  dialog: document.getElementById("dialog"),
  results: document.getElementById("results"),
  again: document.getElementById("again"),
  copy: document.getElementById("copy"),
  close: document.getElementById("close")
};

function t(key, n) { return TEXT[state.lang][key].replace("{n}", n); }
function categories() { return state.data[state.lang]; }
function copy(obj) { return JSON.parse(JSON.stringify(obj)); }
function save() { nope.save("mixer.data", state.data); }

/* --- Combinazione (nella finestra) ---------------------------------------- */

function pick(list) {
  var items = list.filter(function (s) { return s.trim() !== ""; });
  return items.length ? items[Math.floor(Math.random() * items.length)] : "";
}

function draw() {
  state.result = categories().map(function (c) { return pick(c.items); });
  renderResults();
}

function renderResults() {
  el.results.innerHTML = "";
  el.results.style.setProperty("--columns", Math.min(categories().length, 4));
  categories().forEach(function (cat, i) {
    var card = document.createElement("article");
    card.className = "card result";
    var label = document.createElement("h3");
    label.className = "result-label";
    label.textContent = cat.name || t("newCategory");
    var value = document.createElement("p");
    value.className = "result-value";
    value.textContent = state.result[i] || t("empty");
    card.appendChild(label);
    card.appendChild(value);
    el.results.appendChild(card);
  });
}

// Estrae con un breve effetto "rullo", solo se il movimento è consentito
function generate() {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) { draw(); return; }
  var spins = 0;
  el.results.setAttribute("aria-busy", "true");
  var timer = setInterval(function () {
    draw();
    if (++spins >= 6) {
      clearInterval(timer);
      el.results.removeAttribute("aria-busy");
      draw();
    }
  }, 70);
}

function openDialog() {
  if (!el.dialog.open) el.dialog.showModal();
  generate();
  el.again.focus();
}

function copyResult() {
  var text = categories().map(function (c, i) {
    return c.name + ": " + (state.result[i] || "");
  }).join("\n");
  var done = function () {
    el.copy.innerHTML = nopeIcon("check") + "<span>" + t("copied") + "</span>";
    setTimeout(function () { el.copy.innerHTML = nopeIcon("copy") + "<span>" + t("copy") + "</span>"; }, 1800);
  };
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
  } else {
    fallbackCopy(text); done();
  }
}

// Copia anche dove l'API degli appunti non è disponibile (es. file://)
function fallbackCopy(text) {
  var area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "absolute";
  area.style.left = "-9999px";
  el.dialog.appendChild(area);   // dentro la finestra, che è l'unica parte attiva
  area.select();
  try { document.execCommand("copy"); } catch (e) {}
  el.dialog.removeChild(area);
}

/* --- Colonne delle categorie ---------------------------------------------- */

function renderEditor() {
  el.categories.innerHTML = "";
  categories().forEach(function (cat, i) {
    el.categories.appendChild(categoryColumn(cat, i));
  });

  // Ultima "colonna mancante": aggiunge una categoria
  if (categories().length < MAX_CATEGORIES) {
    var add = document.createElement("button");
    add.type = "button";
    add.className = "category-add";
    add.id = "add-category";
    add.innerHTML = nopeIcon("plus") + "<span>" + t("addCategory") + "</span>";
    add.addEventListener("click", addCategory);
    el.categories.appendChild(add);
  }
}

function categoryColumn(cat, i) {
  var box = document.createElement("div");
  box.className = "card card--flat category";

  var head = document.createElement("div");
  head.className = "category-head";

  var name = document.createElement("input");
  name.className = "input category-name";
  name.value = cat.name;
  name.id = "cat-name-" + i;
  name.setAttribute("aria-label", t("categoryName") + " " + (i + 1));
  name.addEventListener("input", function () { cat.name = name.value; save(); });

  var remove = document.createElement("button");
  remove.type = "button";
  remove.className = "btn btn--icon btn--ghost";
  remove.innerHTML = nopeIcon("trash");
  remove.setAttribute("aria-label", t("removeCategory") + " " + (cat.name || i + 1));
  remove.disabled = categories().length <= 1;
  remove.addEventListener("click", function () {
    categories().splice(i, 1);
    save();
    renderEditor();
    // Il focus va sulla categoria precedente, o sulla colonna "Aggiungi"
    var target = document.getElementById("cat-name-" + Math.max(0, i - 1)) || document.getElementById("add-category");
    if (target) target.focus();
  });

  head.appendChild(name);
  head.appendChild(remove);

  var list = document.createElement("textarea");
  list.className = "input category-items";
  list.value = cat.items.join("\n");
  list.setAttribute("aria-label", t("items") + " — " + (cat.name || i + 1));

  var count = document.createElement("p");
  count.className = "category-count muted mono";
  count.textContent = t("count", countItems(cat.items));
  list.addEventListener("input", function () {
    cat.items = list.value.split("\n");
    count.textContent = t("count", countItems(cat.items));
    save();
  });

  box.appendChild(head);
  box.appendChild(list);
  box.appendChild(count);
  return box;
}

function countItems(items) {
  return items.filter(function (s) { return s.trim() !== ""; }).length;
}

function addCategory() {
  if (categories().length >= MAX_CATEGORIES) return;
  categories().push({ name: t("newCategory"), items: [] });
  save();
  renderEditor();
  var input = document.getElementById("cat-name-" + (categories().length - 1));
  input.focus();
  input.select();
}

el.restore.addEventListener("click", function () {
  if (!window.confirm(t("confirmRestore"))) return;
  state.data[state.lang] = copy(MIXER_DEFAULTS[state.lang]);
  save();
  renderEditor();
  setStatus(t("restored"));
});

/* --- CSV ------------------------------------------------------------------ */
/* Formato: prima riga = nomi delle categorie, poi un elemento per cella.
   Separatore ";" (si apre bene in Excel con impostazioni italiane);
   in lettura accetta sia ";" sia ",". */

function toCsv(cats) {
  var cell = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; };
  var columns = cats.map(function (c) { return c.items.filter(function (s) { return s.trim() !== ""; }); });
  var rows = Math.max.apply(null, columns.map(function (c) { return c.length; }).concat([0]));
  var lines = [cats.map(function (c) { return cell(c.name); }).join(";")];
  for (var r = 0; r < rows; r++) {
    lines.push(columns.map(function (c) { return cell(c[r] || ""); }).join(";"));
  }
  return "﻿" + lines.join("\r\n");   // ﻿: Excel riconosce le lettere accentate
}

function parseCsv(text) {
  var src = text.replace(/^﻿/, "");
  var firstLine = src.split(/\r?\n/)[0] || "";
  var delim = (firstLine.split(";").length >= firstLine.split(",").length) ? ";" : ",";
  var rows = [], row = [], cell = "", quoted = false;
  for (var i = 0; i < src.length; i++) {
    var ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(function (r) { return r.some(function (c) { return c.trim() !== ""; }); });
}

function csvToCategories(text) {
  var rows = parseCsv(text);
  if (!rows.length) return null;
  var cats = [];
  rows[0].forEach(function (name, col) {
    if (cats.length >= MAX_CATEGORIES) return;
    var items = rows.slice(1).map(function (r) { return (r[col] || "").trim(); }).filter(Boolean);
    if (name.trim() || items.length) cats.push({ name: name.trim(), items: items });
  });
  return cats.length ? cats : null;
}

el.exportBtn.addEventListener("click", function () {
  var blob = new Blob([toCsv(categories())], { type: "text/csv;charset=utf-8" });
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url;
  a.download = "nope-mixer-" + state.lang + ".csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  setStatus(t("exported"));
});

el.importBtn.addEventListener("click", function () { el.file.click(); });

el.file.addEventListener("change", function () {
  var file = el.file.files[0];
  el.file.value = "";
  if (!file) return;
  var reader = new FileReader();   // il file viene letto nel browser, non viene inviato
  reader.onload = function () {
    var cats = csvToCategories(String(reader.result));
    if (!cats) { setStatus(t("invalid"), true); return; }
    state.data[state.lang] = cats;
    save();
    renderEditor();
    setStatus(t("imported", cats.length));
  };
  reader.readAsText(file, "utf-8");
});

function setStatus(text, isError) {
  el.status.textContent = text;
  el.status.classList.toggle("is-error", !!isError);
}

/* --- Lingua --------------------------------------------------------------- */

function applyLanguage() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach(function (node) {
    node.textContent = t(node.getAttribute("data-i18n"));
  });
  el.lang.setAttribute("aria-label", t("language"));
  el.close.setAttribute("aria-label", t("close"));
  el.lang.querySelector('input[value="' + state.lang + '"]').checked = true;
  updateFullscreenButton();
}

el.lang.addEventListener("change", function (e) {
  state.lang = e.target.value;
  nope.save("mixer.lang", state.lang);
  setStatus("");
  applyLanguage();
  renderEditor();
});

/* --- Bottoni e scorciatoie ------------------------------------------------ */

el.generate.addEventListener("click", openDialog);
el.again.addEventListener("click", generate);
el.copy.addEventListener("click", copyResult);
el.close.addEventListener("click", function () { el.dialog.close(); });
// Clic sullo sfondo scuro fuori dalla finestra: chiude
el.dialog.addEventListener("click", function (e) { if (e.target === el.dialog) el.dialog.close(); });
el.fullscreen.addEventListener("click", nope.toggleFullscreen);
document.addEventListener("fullscreenchange", updateFullscreenButton);

function updateFullscreenButton() {
  var on = !!document.fullscreenElement;
  el.fullscreen.innerHTML = nopeIcon(on ? "compress" : "expand");
  el.fullscreen.setAttribute("aria-label", on ? t("exitFullscreen") : t("fullscreen"));
}

document.addEventListener("keydown", function (e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  // Niente scorciatoie mentre si scrive o su un controllo
  var onControl = e.target.closest && e.target.closest("button, a, input, textarea, select");
  if (onControl) return;
  if (e.key === " ") { e.preventDefault(); el.dialog.open ? generate() : openDialog(); }
  else if (e.key === "f" || e.key === "F") nope.toggleFullscreen();
});

/* --- Avvio ------------------------------------------------------------- */

nope.initDrawer("mixer");
applyLanguage();
renderEditor();
