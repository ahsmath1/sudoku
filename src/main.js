import "./style.css";
import { techniqueLabel } from "./engine/rater.js";
import {
  erase, formatTime, hasProgress, hint, isGiven, isSolved, newState, redo, setDigit, toggleNote, undo,
} from "./game.js";
import { createGenerator } from "./generator-client.js";
import {
  clearNext, loadGame, loadNext, loadStats, saveGame, saveNext, saveStats,
} from "./storage.js";
import { buildPdf } from "./pdf.js";
import { GRIDS_PER_PAGE, layoutPages, pageToSvg } from "./sheets.js";
import { buildGrid, buildNumpad, render, renderNumpad } from "./ui.js";

if (import.meta.env?.PROD) import("./pwa.js").catch(() => {});

const $ = (id) => document.getElementById(id);
const gridEl = $("grid"), statusEl = $("status"), metaEl = $("meta"), timerEl = $("timer");
const newGameBtn = $("newGame"), exportBtn = $("export");
const notesBtn = $("notes"), checkBtn = $("check");

const generator = createGenerator();
const cells = buildGrid(gridEl);
const numpad = buildNumpad($("numpad"), (d) => inputDigit(d));

let state = null;
let view = { selected: null, notesMode: false, showErrors: false };
let busy = false;
let nextPromise = null;
let saveWarned = false;
let statusTimer = 0;

/* ---------- utilitaires ---------- */
function say(text, ms = 0) {
  clearTimeout(statusTimer);
  statusEl.textContent = text;
  if (ms) statusTimer = setTimeout(() => { statusEl.textContent = ""; }, ms);
}

function persist() {
  if (!state) return;
  try { saveGame(state); }
  catch {
    if (!saveWarned) { saveWarned = true; say("Sauvegarde indisponible sur cet appareil.", 5000); }
  }
}

function setBusy(value) {
  busy = value;
  newGameBtn.disabled = value;
  exportBtn.disabled = value;
  document.body.classList.toggle("busy", value);
}

function openDialog(dialog) {
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
}

/* ---------- affichage ---------- */
function draw() {
  if (!state) return;
  render(cells, state, view);
  renderNumpad(numpad, state);
  notesBtn.setAttribute("aria-pressed", String(view.notesMode));
  checkBtn.setAttribute("aria-pressed", String(view.showErrors));
  $("undo").disabled = state._undo.length === 0 || state.solved;
  $("redo").disabled = state._redo.length === 0 || state.solved;
  const label = state.hardest ? techniqueLabel(state.hardest) : null;
  metaEl.textContent =
    `Niveau ${state.level} : ${state.clueCount} indices, symétrie centrale` +
    (label ? `, technique la plus avancée : ${label}.` : ".");
  $("printInfo").textContent = `Sudoku Retors, ${state.clueCount} indices.`;
  timerEl.textContent = formatTime(state.elapsed);
  document.body.classList.toggle("solved", state.solved);
}

function renderStats() {
  const s = loadStats();
  $("stats").textContent = s.won
    ? `Grilles résolues : ${s.won}.` + (s.best ? ` Meilleur temps sans indice : ${formatTime(s.best)}.` : "")
    : "Aucune grille résolue pour le moment.";
}

/* ---------- actions de jeu ---------- */
function afterChange() {
  if (!state.solved && isSolved(state)) {
    state.solved = true;
    const stats = loadStats();
    stats.won += 1;
    if (state.hints === 0 && (stats.best === null || state.elapsed < stats.best)) stats.best = state.elapsed;
    saveStats(stats);
    renderStats();
    $("winText").textContent =
      `Résolue en ${formatTime(state.elapsed)}` +
      (state.hints ? ` avec ${state.hints} indice${state.hints > 1 ? "s" : ""}.` : ", sans indice.");
    say("Bravo, grille résolue !");
    persist();
    draw();
    openDialog($("win"));
    return;
  }
  persist();
  draw();
}

function inputDigit(d) {
  if (!state || state.solved || view.selected === null) return;
  const i = view.selected;
  if (isGiven(state, i)) { say("Cet indice est verrouillé.", 2500); return; }
  const changed = view.notesMode ? toggleNote(state, i, d) : setDigit(state, i, d);
  if (!changed) {
    if (view.notesMode) say("Les notes se placent sur une case vide.", 2500);
    return;
  }
  afterChange();
}

function doErase() {
  if (!state || view.selected === null) return;
  if (erase(state, view.selected)) afterChange();
}

function select(i, focus = true) {
  view.selected = i;
  draw();
  if (focus) cells[i].el.focus({ preventScroll: true });
}

function moveSelection(dr, dc) {
  const from = view.selected ?? 40;
  const r = Math.min(8, Math.max(0, Math.floor(from / 9) + dr));
  const c = Math.min(8, Math.max(0, (from % 9) + dc));
  select(r * 9 + c);
}

function doHint() {
  if (!state || state.solved) return;
  const i = hint(state, view.selected);
  if (i < 0) { say("Aucune case à révéler.", 2500); return; }
  view.selected = i;
  say(`Case révélée : ligne ${Math.floor(i / 9) + 1}, colonne ${(i % 9) + 1}.`, 4000);
  afterChange();
  cells[i].el.focus({ preventScroll: true });
}

function toggleNotesMode() { view.notesMode = !view.notesMode; draw(); }
function toggleCheck() {
  view.showErrors = !view.showErrors;
  draw();
  say(view.showErrors ? "Les erreurs sont affichées en rouge." : "", view.showErrors ? 3500 : 0);
}

/* ---------- génération ---------- */
function prefetch() {
  if (nextPromise || loadNext()) return;
  nextPromise = generator
    .generate()
    .then((result) => { saveNext(result); return result; })
    .catch(() => null)
    .finally(() => { nextPromise = null; });
}

async function takeNextPuzzle() {
  let result = loadNext();
  if (!result && nextPromise) { await nextPromise; result = loadNext(); }
  if (result) { clearNext(); return result; }
  return generator.generate();
}

async function startNewGame({ confirmFirst }) {
  if (busy) return;
  if (confirmFirst && state && !state.solved && hasProgress(state) &&
      !window.confirm("Abandonner la grille en cours et en commencer une nouvelle ?")) return;
  setBusy(true);
  say("Génération d’une grille Retors…");
  try {
    const result = await takeNextPuzzle();
    state = newState(result);
    view = { selected: null, notesMode: false, showErrors: false };
    persist();
    draw();
    say("");
  } catch (error) {
    say(error.message || "La génération a échoué. Réessayez.");
  } finally {
    setBusy(false);
    prefetch();
  }
}

/* ---------- options ---------- */
async function copyPuzzle() {
  if (!state) return;
  const text = state.puzzle.replace(/0/g, ".");
  try {
    await navigator.clipboard.writeText(text);
    say("Grille copiée : 81 caractères, les points sont les cases vides.", 4000);
  } catch {
    window.prompt("Copiez la grille (les points sont les cases vides) :", text);
  }
}

const MAX_PAGES = 25;
const exportDialog = $("exportDialog"), pagesInput = $("pages"), withSolutions = $("withSolutions");
const exportStatus = $("exportStatus");
let exportToken = 0; // incrémenté à la fermeture du dialogue : abandonne une génération en cours

function pagesWanted() {
  const n = Math.floor(Number(pagesInput.value));
  return Number.isFinite(n) ? Math.min(MAX_PAGES, Math.max(1, n)) : 1;
}

function updateExportInfo() {
  const p = pagesWanted();
  const plural = p > 1 ? "s" : "";
  $("pagesInfo").textContent =
    `${p * GRIDS_PER_PAGE} grilles sur ${p} page${plural}` +
    (withSolutions.checked ? `, plus ${p} page${plural} de solutions.` : ".");
}

function setExporting(value) {
  for (const el of [pagesInput, withSolutions, $("exportPdf"), $("exportPrint")]) el.disabled = value;
  setBusy(value);
}

/** Génère les grilles du lot et les met en page ; retourne null en cas d'abandon ou d'erreur. */
async function makeBatch() {
  if (busy) { exportStatus.textContent = "Une génération est en cours, réessayez dans un instant."; return null; }
  const token = exportToken;
  const pages = pagesWanted();
  pagesInput.value = String(pages);
  updateExportInfo();
  const total = pages * GRIDS_PER_PAGE;
  setExporting(true);
  try {
    const grids = [];
    for (let k = 1; k <= total; k++) {
      exportStatus.textContent = `Génération de la grille ${k} sur ${total}…`;
      const result = await generator.generate();
      if (token !== exportToken) return null;
      grids.push(result);
    }
    return { grids, pages: layoutPages(grids, { solutions: withSolutions.checked }) };
  } catch (error) {
    exportStatus.textContent = error.message || "La génération a échoué.";
    return null;
  } finally {
    setExporting(false);
  }
}

async function exportPdf() {
  const batch = await makeBatch();
  if (!batch) return;
  const bytes = buildPdf(batch.pages, { title: "Sudoku Retors" });
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `sudoku-retors-${pagesWanted()}-page${pagesWanted() > 1 ? "s" : ""}.pdf`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  exportStatus.textContent = `PDF créé : ${batch.grids.length} grilles.`;
}

function clearBatchPrint() {
  document.body.classList.remove("print-batch");
  $("printSheets").replaceChildren();
  document.getElementById("batchPageStyle")?.remove();
}

async function printBatch() {
  const batch = await makeBatch();
  if (!batch) return;
  clearBatchPrint();
  $("printSheets").innerHTML = batch.pages.map((ops) => `<div class="sheet">${pageToSvg(ops)}</div>`).join("");
  const style = document.createElement("style");
  style.id = "batchPageStyle";
  style.textContent = "@page { size: A4 portrait; margin: 0; }";
  document.head.append(style);
  document.body.classList.add("print-batch");
  exportDialog.close?.();
  window.addEventListener("afterprint", clearBatchPrint, { once: true });
  setTimeout(() => window.print(), 100);
}

/* ---------- événements ---------- */
gridEl.addEventListener("click", (event) => {
  const el = event.target.closest(".cell");
  if (el) select(Number(el.dataset.i));
});
newGameBtn.addEventListener("click", () => startNewGame({ confirmFirst: true }));
notesBtn.addEventListener("click", toggleNotesMode);
checkBtn.addEventListener("click", toggleCheck);
$("undo").addEventListener("click", () => { if (state && undo(state)) afterChange(); });
$("redo").addEventListener("click", () => { if (state && redo(state)) afterChange(); });
$("erase").addEventListener("click", doErase);
$("hint").addEventListener("click", doHint);
$("copy").addEventListener("click", copyPuzzle);
$("print").addEventListener("click", () => { clearBatchPrint(); window.print(); });
exportBtn.addEventListener("click", () => {
  exportStatus.textContent = "";
  updateExportInfo();
  openDialog(exportDialog);
});
$("exportForm").addEventListener("submit", (event) => event.preventDefault());
pagesInput.addEventListener("input", updateExportInfo);
withSolutions.addEventListener("change", updateExportInfo);
$("exportPdf").addEventListener("click", exportPdf);
$("exportPrint").addEventListener("click", printBatch);
$("exportClose").addEventListener("click", () => exportDialog.close?.());
exportDialog.addEventListener("close", () => { exportToken++; });
$("win").addEventListener("close", () => {
  if ($("win").returnValue === "new") startNewGame({ confirmFirst: false });
});

document.addEventListener("keydown", (event) => {
  if ($("win").open || exportDialog.open) return; // saisie dans un dialogue : pas de chiffres dans la grille
  if (event.ctrlKey || event.metaKey) {
    if (event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (state && (event.shiftKey ? redo(state) : undo(state))) afterChange();
    }
    return;
  }
  if (event.altKey) return;
  const key = event.key;
  if (/^[1-9]$/.test(key)) { inputDigit(Number(key)); return; }
  switch (key) {
    case "Backspace": case "Delete": case "0": doErase(); break;
    case "ArrowUp": event.preventDefault(); moveSelection(-1, 0); break;
    case "ArrowDown": event.preventDefault(); moveSelection(1, 0); break;
    case "ArrowLeft": event.preventDefault(); moveSelection(0, -1); break;
    case "ArrowRight": event.preventDefault(); moveSelection(0, 1); break;
    case "n": case "N": toggleNotesMode(); break;
    case "h": case "H": doHint(); break;
    default:
  }
});

/* ---------- chronomètre ---------- */
setInterval(() => {
  if (!state || state.solved || busy || document.hidden) return;
  state.elapsed += 1;
  timerEl.textContent = formatTime(state.elapsed);
  if (state.elapsed % 10 === 0) persist();
}, 1000);
document.addEventListener("visibilitychange", () => { if (document.hidden) persist(); });
window.addEventListener("pagehide", persist);

/* ---------- démarrage ---------- */
renderStats();
state = loadGame();
if (state) { draw(); prefetch(); } else startNewGame({ confirmFirst: false });
