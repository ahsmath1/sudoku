// Persistance locale. Toutes les lectures sont validées : une donnée corrompue est ignorée.
import { fromSaved, isValidPuzzle, toSaved } from "./game.js";

const GAME = "sudoku-retors:game:v2";
const NEXT = "sudoku-retors:next:v2";
const STATS = "sudoku-retors:stats:v1";

function readJSON(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveGame(state) {
  localStorage.setItem(GAME, JSON.stringify(toSaved(state))); // peut lever (quota, mode privé)
}
export const loadGame = () => fromSaved(readJSON(GAME));

/** Grille générée à l'avance pour que « Nouvelle partie » soit instantané. */
export function saveNext(result) {
  try { localStorage.setItem(NEXT, JSON.stringify(result)); } catch { /* ignoré */ }
}
export function loadNext() {
  const r = readJSON(NEXT);
  return r && isValidPuzzle(r.puzzle, r.solution) ? r : null;
}
export function clearNext() {
  try { localStorage.removeItem(NEXT); } catch { /* ignoré */ }
}

export function loadStats() {
  const s = readJSON(STATS);
  return {
    won: Number.isInteger(s?.won) && s.won >= 0 ? s.won : 0,
    best: Number.isFinite(s?.best) && s.best > 0 ? s.best : null,
  };
}
export function saveStats(stats) {
  try { localStorage.setItem(STATS, JSON.stringify(stats)); } catch { /* ignoré */ }
}
