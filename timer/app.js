/* =========================================================================
   Nope Timer
   Timer visivo sul modello del Time Timer: il disco blu mostra il tempo
   che resta. Con lo split il tempo si divide in step uguali.
   ========================================================================= */

/* --- Impostazioni ------------------------------------------------------ */

var MAX_MINUTES = 60;   // il quadrante arriva a 60 minuti
var MAX_STEPS = 10;     // numero massimo di step nello split
var CENTER = 300;       // centro del quadrante (coordinate SVG)
var ARC_RADIUS = 220;   // raggio dell'arco blu

/* --- Testi dell'interfaccia (italiano e inglese) ------------------------ */

var TEXT = {
  it: {
    skip: "Vai al timer", language: "Lingua", duration: "Durata del timer",
    timeLabel: "Tempo, in minuti e secondi", steps: "Step", stepCount: "Numero di step",
    fewerSteps: "Meno step", moreSteps: "Più step",
    start: "Avvia", pause: "Pausa", resume: "Riprendi", restart: "Ricomincia", reset: "Ripristina", split: "Dividi",
    space: "Spazio", scStart: "avvia/pausa", scReset: "ripristina", scFullscreen: "schermo intero",
    scMinutes: "aumenta/diminuisci minuti",
    fullscreen: "Schermo intero", exitFullscreen: "Esci dallo schermo intero",
    timeUp: "Tempo scaduto!", stepOf: "Step {a} di {b}", stepDone: ", completato", stepCurrent: ", in corso",
    started: "Timer avviato: {a}", paused: "In pausa, mancano {a}", resetDone: "Timer azzerato: {a}",
    remaining: "Mancano {a}",
    minute: "minuto", minutes: "minuti", second: "secondo", seconds: "secondi", and: " e "
  },
  en: {
    skip: "Skip to the timer", language: "Language", duration: "Timer duration",
    timeLabel: "Time, in minutes and seconds", steps: "Steps", stepCount: "Number of steps",
    fewerSteps: "Fewer steps", moreSteps: "More steps",
    start: "Start", pause: "Pause", resume: "Resume", restart: "Restart", reset: "Reset", split: "Split",
    space: "Space", scStart: "start/pause", scReset: "reset", scFullscreen: "full screen",
    scMinutes: "increase/decrease minutes",
    fullscreen: "Full screen", exitFullscreen: "Exit full screen",
    timeUp: "Time's up!", stepOf: "Step {a} of {b}", stepDone: ", done", stepCurrent: ", in progress",
    started: "Timer started: {a}", paused: "Paused, {a} left", resetDone: "Timer reset: {a}",
    remaining: "{a} left",
    minute: "minute", minutes: "minutes", second: "second", seconds: "seconds", and: " and "
  }
};

function t(key, a, b) {
  return TEXT[nope.lang][key].replace("{a}", a).replace("{b}", b);
}

/* --- Stato --------------------------------------------------------------- */

var state = {
  totalSeconds: nope.load("timer.minutes", 10) * 60, // durata impostata
  remaining: 0,           // secondi che mancano
  running: false,
  endTime: 0,             // istante (ms) in cui finirà, mentre gira
  done: false,
  split: nope.load("timer.split", false),
  steps: nope.load("timer.steps", 3),
  lastStep: 0             // ultimo step annunciato
};
state.remaining = state.totalSeconds;

var tick = null;          // intervallo di aggiornamento

/* --- Elementi della pagina --------------------------------------------- */

var el = {
  dial: document.getElementById("dial"),
  face: document.getElementById("dial-face"),
  arc: document.getElementById("dial-arc"),
  splits: document.getElementById("dial-splits"),
  handle: document.getElementById("dial-handle"),
  time: document.getElementById("time"),
  stepLabel: document.getElementById("step-label"),
  steps: document.getElementById("steps"),
  start: document.getElementById("start"),
  reset: document.getElementById("reset"),
  fullscreen: document.getElementById("fullscreen"),
  splitToggle: document.getElementById("split-toggle"),
  splitStepper: document.getElementById("split-stepper"),
  splitCount: document.getElementById("split-count"),
  splitLess: document.getElementById("split-less"),
  splitMore: document.getElementById("split-more"),
  announcer: document.getElementById("announcer")
};

/* --- Geometria ----------------------------------------------------------- */

// Punto sul cerchio. L'angolo è in gradi, 0 = in alto, crescente in senso orario.
function pointAt(angle, radius, center) {
  var c = center === undefined ? CENTER : center;
  var rad = (angle - 90) * Math.PI / 180;
  return { x: c + radius * Math.cos(rad), y: c + radius * Math.sin(rad) };
}

// Tracciato SVG di un arco che parte dall'alto e va in senso antiorario per "angle" gradi
function arcPath(angle, radius, center) {
  if (angle <= 0.01) return "";
  var top = pointAt(0, radius, center);
  if (angle >= 359.9) {
    return "M" + top.x + "," + top.y + " A" + radius + "," + radius + " 0 1,1 " + (top.x - 0.01) + "," + top.y;
  }
  var start = pointAt(-angle, radius, center);
  var large = angle > 180 ? 1 : 0;
  return "M" + start.x + "," + start.y + " A" + radius + "," + radius + " 0 " + large + ",1 " + top.x + "," + top.y;
}

// Angolo (antiorario dall'alto) che corrisponde a un certo numero di secondi
function angleFor(seconds) {
  return (seconds / (MAX_MINUTES * 60)) * 360;
}

/* --- Disegno del quadrante (una volta sola) ----------------------------- */

function svg(tag, attrs) {
  var node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (var key in attrs) node.setAttribute(key, attrs[key]);
  return node;
}

function drawFace() {
  el.face.appendChild(svg("circle", { cx: CENTER, cy: CENTER, r: 250, class: "dial-bg" }));

  // 60 tacche, una per minuto; più lunghe ogni 5
  for (var i = 0; i < 60; i++) {
    var major = i % 5 === 0;
    var a = pointAt(i * 6, major ? 238 : 244);
    var b = pointAt(i * 6, 252);
    el.face.appendChild(svg("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: "dial-tick" + (major ? " dial-tick--major" : "") }));
  }

  // Numeri: 0 in alto, poi 5, 10, 15… in senso antiorario (come il Time Timer)
  for (var m = 0; m < 60; m += 5) {
    var p = pointAt(-m * 6, 282);
    var text = svg("text", { x: p.x, y: p.y, class: "dial-number", "text-anchor": "middle", "dominant-baseline": "central", "aria-hidden": "true" });
    text.textContent = m;
    el.face.appendChild(text);
  }
}

/* --- Aggiornamento grafico ---------------------------------------------- */

function render() {
  var seconds = Math.max(0, state.remaining);
  var angle = angleFor(seconds);

  // Arco blu: parte dall'alto e va in senso antiorario per "angle" gradi
  el.arc.setAttribute("d", arcPath(angle, ARC_RADIUS));

  // Maniglia all'estremità mobile dell'arco
  var h = pointAt(-angle, ARC_RADIUS);
  el.handle.setAttribute("cx", h.x);
  el.handle.setAttribute("cy", h.y);
  el.handle.style.display = seconds > 0 ? "" : "none";

  // Tempo al centro (non lo riscrivo mentre lo stai modificando)
  if (document.activeElement !== el.time || el.time.readOnly) {
    el.time.value = state.done ? "0:00" : nope.formatTime(seconds);
  }
  el.time.classList.toggle("is-long", seconds >= 3600);

  // Valori per gli screen reader
  var minutes = Math.round(state.totalSeconds / 60);
  el.dial.setAttribute("aria-valuenow", minutes);
  el.dial.setAttribute("aria-valuetext", minutes + " " + (minutes === 1 ? t("minute") : t("minutes")));

  renderSplit();
}

function renderSplit() {
  el.splitToggle.checked = state.split;
  el.splitStepper.hidden = !state.split;
  el.splitCount.textContent = state.steps;
  el.splitLess.disabled = state.steps <= 2;
  el.splitMore.disabled = state.steps >= MAX_STEPS;
  el.steps.hidden = !state.split;

  // Etichetta sotto il tempo: "Tempo scaduto!" oppure lo step in corso
  el.stepLabel.hidden = !(state.split || state.done);
  if (state.done) el.stepLabel.textContent = t("timeUp");

  // Linee bianche sull'arco nei punti di passaggio tra uno step e l'altro
  el.splits.innerHTML = "";
  if (!state.split) return;

  var stepLength = state.totalSeconds / state.steps;
  for (var k = 1; k < state.steps; k++) {
    var boundary = stepLength * k;              // secondi rimanenti al cambio step
    if (boundary >= state.remaining) continue;  // già passato
    var angle = angleFor(boundary);
    var a = pointAt(-angle, ARC_RADIUS - 32);
    var b = pointAt(-angle, ARC_RADIUS + 32);
    el.splits.appendChild(svg("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: "dial-split" }));
  }

  // Step in corso e avanzamento di ciascuno
  var elapsed = state.totalSeconds - state.remaining;
  var current = Math.min(state.steps, Math.floor(elapsed / stepLength) + 1);
  if (state.done) current = state.steps;

  if (el.steps.children.length !== state.steps) buildSteps();
  for (var i = 0; i < state.steps; i++) {
    var item = el.steps.children[i];
    var progress = Math.min(1, Math.max(0, (elapsed - i * stepLength) / stepLength));
    if (state.done) progress = 1;
    var isDone = progress >= 1;
    var isCurrent = !isDone && i + 1 === current && (state.running || elapsed > 0);
    item.classList.toggle("is-done", isDone);
    item.classList.toggle("is-current", isCurrent);
    // Mini quadrante: l'arco blu è il tempo che resta in questo step.
    // Lo stato si legge anche senza colori: arco pieno / che cala / spunta.
    var arc = item.querySelector(".step-arc");
    arc.setAttribute("d", arcPath((1 - progress) * 360, 36, 50));
    item.querySelector(".step-label").innerHTML = isDone ? nopeIcon("check") : String(i + 1);
    item.setAttribute("aria-label", t("steps") + " " + (i + 1) + (isDone ? t("stepDone") : isCurrent ? t("stepCurrent") : ""));
    if (isCurrent) item.setAttribute("aria-current", "step"); else item.removeAttribute("aria-current");
  }

  if (!state.done) el.stepLabel.textContent = t("stepOf", current, state.steps);
}

function buildSteps() {
  el.steps.innerHTML = "";
  for (var i = 0; i < state.steps; i++) {
    var li = document.createElement("li");
    li.className = "step";
    li.innerHTML =
      '<svg viewBox="0 0 100 100" aria-hidden="true">' +
        '<circle class="step-face" cx="50" cy="50" r="46"></circle>' +
        '<path class="step-arc" d=""></path>' +
      "</svg>" +
      '<span class="step-label"></span>';
    el.steps.appendChild(li);
  }
}

/* --- Comandi -------------------------------------------------------------- */

function start() {
  if (state.remaining <= 0) return;
  state.running = true;
  state.done = false;
  document.body.classList.remove("is-done");
  state.endTime = Date.now() + state.remaining * 1000;
  state.lastStep = currentStep();
  tick = setInterval(update, 200);
  nope.keepAwake(true);
  nope.beep(1, 600);
  setControls();
  announce(t("started", spokenTime(state.remaining)));
}

function pause() {
  state.running = false;
  clearInterval(tick);
  nope.keepAwake(false);
  setControls();
  announce(t("paused", spokenTime(state.remaining)));
}

function reset() {
  state.running = false;
  state.done = false;
  clearInterval(tick);
  nope.keepAwake(false);
  document.body.classList.remove("is-done");
  state.remaining = state.totalSeconds;
  setControls();
  render();
  announce(t("resetDone", spokenTime(state.totalSeconds)));
}

function finish() {
  state.running = false;
  state.done = true;
  state.remaining = 0;
  clearInterval(tick);
  nope.keepAwake(false);
  document.body.classList.add("is-done");
  setControls();
  render();
  nope.beep(6, 800);
  announce(t("timeUp"));
}

// Chiamata più volte al secondo mentre il timer gira.
// Il tempo si calcola dall'orario di fine: resta preciso anche se la scheda è in background.
function update() {
  var before = Math.ceil(state.remaining);
  state.remaining = Math.max(0, (state.endTime - Date.now()) / 1000);
  var now = Math.ceil(state.remaining);

  if (state.remaining <= 0) { finish(); return; }

  // Cambio di step: un beep e un annuncio
  if (state.split) {
    var step = currentStep();
    if (step !== state.lastStep) {
      state.lastStep = step;
      nope.beep(2, 700);
      announce(t("stepOf", step, state.steps));
    }
  }

  // Annunci per screen reader: a ogni minuto pieno e a 10 secondi dalla fine
  if (now !== before && (now % 60 === 0 || now === 10)) {
    announce(t("remaining", spokenTime(now)));
  }

  render();
}

function currentStep() {
  var elapsed = state.totalSeconds - state.remaining;
  return Math.min(state.steps, Math.floor(elapsed / (state.totalSeconds / state.steps)) + 1);
}

function setControls() {
  var label = t(state.running ? "pause" : state.done ? "restart" : (state.remaining < state.totalSeconds ? "resume" : "start"));
  el.start.innerHTML = nopeIcon(state.running ? "pause" : state.done ? "rotate-left" : "play") + "<span>" + label + "</span>";
  el.time.readOnly = state.running;
  el.dial.setAttribute("aria-disabled", String(state.running));
}

function toggle() {
  if (state.running) pause();
  else if (state.done) { reset(); start(); }
  else start();
}

/* --- Impostare la durata ------------------------------------------------- */

function setDuration(seconds) {
  seconds = Math.round(Math.min(MAX_MINUTES * 60, Math.max(1, seconds)));
  state.totalSeconds = seconds;
  state.remaining = seconds;
  state.done = false;
  document.body.classList.remove("is-done");
  nope.save("timer.minutes", seconds / 60);
  setControls();
  render();
}

// Trascinamento sul quadrante
var dragging = false;

function minutesFromPointer(event) {
  var rect = el.dial.getBoundingClientRect();
  var dx = event.clientX - (rect.left + rect.width / 2);
  var dy = event.clientY - (rect.top + rect.height / 2);
  var angle = (Math.atan2(dy, dx) * 180 / Math.PI + 90 + 360) % 360; // 0 in alto, orario
  var minutes = Math.round((360 - angle) / 6) % 60;                    // antiorario = più minuti
  // Vicino allo 0: se arrivavo da tanti minuti resto a 60, se da pochi resto a 1
  var previous = state.totalSeconds / 60;
  if (minutes === 0) minutes = previous > 30 ? 60 : 1;
  if (previous >= 55 && minutes < 10) minutes = 60;
  if (previous <= 5 && minutes > 50) minutes = 1;
  return minutes;
}

el.dial.addEventListener("pointerdown", function (e) {
  if (state.running) return;
  dragging = true;
  el.dial.setPointerCapture(e.pointerId);
  setDuration(minutesFromPointer(e) * 60);
});
el.dial.addEventListener("pointermove", function (e) {
  if (!dragging) return;
  var minutes = minutesFromPointer(e);
  if (minutes * 60 !== state.totalSeconds) setDuration(minutes * 60);
});
el.dial.addEventListener("pointerup", function () { dragging = false; });
el.dial.addEventListener("pointercancel", function () { dragging = false; });

// Tastiera sul quadrante (ruolo "slider")
el.dial.addEventListener("keydown", function (e) {
  if (state.running) return;
  var minutes = Math.round(state.totalSeconds / 60);
  var keys = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 };
  if (e.key in keys) minutes += keys[e.key];
  else if (e.key === "Home") minutes = 1;
  else if (e.key === "End") minutes = MAX_MINUTES;
  else return;
  e.preventDefault();
  setDuration(Math.min(MAX_MINUTES, Math.max(1, minutes)) * 60);
});

// Tempo scritto a mano: "5", "5:30", "90" (secondi se > 60? no: sempre minuti)
function parseTime(text) {
  var parts = text.trim().replace(/[.,]/g, ":").split(":");
  var minutes = parseInt(parts[0], 10) || 0;
  var seconds = parts.length > 1 ? parseInt(parts[1], 10) || 0 : 0;
  return minutes * 60 + seconds;
}

el.time.addEventListener("focus", function () { if (!el.time.readOnly) el.time.select(); });
el.time.addEventListener("keydown", function (e) {
  if (e.key === "Enter") { e.preventDefault(); el.time.blur(); }
  if (e.key === "Escape") { el.time.value = nope.formatTime(state.totalSeconds); el.time.blur(); }
});
el.time.addEventListener("change", function () {
  if (el.time.readOnly) return;
  var seconds = parseTime(el.time.value);
  if (seconds > 0) setDuration(seconds);
  else render();
});

/* --- Split ---------------------------------------------------------------- */

el.splitToggle.addEventListener("change", function () {
  state.split = el.splitToggle.checked;
  nope.save("timer.split", state.split);
  render();
});
el.splitLess.addEventListener("click", function () { changeSteps(-1); });
el.splitMore.addEventListener("click", function () { changeSteps(1); });

function changeSteps(delta) {
  state.steps = Math.min(MAX_STEPS, Math.max(2, state.steps + delta));
  state.lastStep = currentStep();
  nope.save("timer.steps", state.steps);
  render();
}

/* --- Bottoni e scorciatoie ------------------------------------------------ */

el.start.addEventListener("click", toggle);
el.reset.addEventListener("click", reset);
el.fullscreen.addEventListener("click", nope.toggleFullscreen);

document.addEventListener("fullscreenchange", function () {
  var on = !!document.fullscreenElement;
  el.fullscreen.innerHTML = nopeIcon(on ? "compress" : "expand");
  el.fullscreen.setAttribute("aria-label", on ? t("exitFullscreen") : t("fullscreen"));
});

document.addEventListener("keydown", function (e) {
  // Niente scorciatoie mentre si scrive o se ci sono tasti modificatori
  if (e.target === el.time || e.ctrlKey || e.metaKey || e.altKey) return;
  var onControl = e.target.closest && e.target.closest("button, a, input");
  if (e.key === " " && !onControl) { e.preventDefault(); toggle(); }
  else if (e.key === "r" || e.key === "R") reset();
  else if (e.key === "f" || e.key === "F") nope.toggleFullscreen();
});

/* --- Utilità -------------------------------------------------------------- */

function spokenTime(seconds) {
  seconds = Math.ceil(seconds);
  var m = Math.floor(seconds / 60);
  var sec = seconds % 60;
  var parts = [];
  if (m) parts.push(m + " " + (m === 1 ? t("minute") : t("minutes")));
  if (sec) parts.push(sec + " " + (sec === 1 ? t("second") : t("seconds")));
  return parts.join(t("and")) || "0 " + t("seconds");
}

function announce(text) {
  el.announcer.textContent = "";
  setTimeout(function () { el.announcer.textContent = text; }, 50);
}

/* --- Avvio ------------------------------------------------------------- */

/* --- Lingua --------------------------------------------------------------- */

var langSwitch = document.getElementById("lang");

function applyLanguage() {
  nope.applyTexts(TEXT);
  langSwitch.querySelector('input[value="' + nope.lang + '"]').checked = true;
  el.fullscreen.setAttribute("aria-label", document.fullscreenElement ? t("exitFullscreen") : t("fullscreen"));
  setControls();
  render();
}

langSwitch.addEventListener("change", function (e) {
  nope.setLang(e.target.value);
  applyLanguage();
});

drawFace();
nope.initDrawer("timer");
applyLanguage();
