// Logique de jeu pure (sans DOM) : état, saisie, notes, annulation, vérification.
import { BOX, COL, PEERS, ROW, UNITS } from "./engine/tables.js";

export const SAVE_VERSION = 2;
const GRID_RE = /^[0-9]{81}$/;
const HISTORY_LIMIT = 300;

export function isValidSolution(solution) {
  if (typeof solution !== "string" || !/^[1-9]{81}$/.test(solution)) return false;
  return UNITS.every((u) => new Set(u.map((i) => solution[i])).size === 9);
}

export function isValidPuzzle(puzzle, solution) {
  if (typeof puzzle !== "string" || !GRID_RE.test(puzzle) || !isValidSolution(solution)) return false;
  for (let i = 0; i < 81; i++) if (puzzle[i] !== "0" && puzzle[i] !== solution[i]) return false;
  return true;
}

export const countClues = (puzzle) => [...puzzle].filter((c) => c !== "0").length;

/** Résultat du générateur -> état de partie. */
export function newState(result) {
  return {
    v: SAVE_VERSION,
    puzzle: result.puzzle,
    solution: result.solution,
    board: result.puzzle,
    notes: new Array(81).fill(0),
    clueCount: countClues(result.puzzle),
    level: result.level || "Retors",
    hardest: result.hardest || null,
    elapsed: 0,
    hints: 0,
    solved: false,
    _undo: [],
    _redo: [],
  };
}

export function toSaved(state) {
  const { _undo, _redo, ...rest } = state;
  return rest;
}

/** Objet enregistré -> état, ou null s'il est invalide. */
export function fromSaved(raw) {
  try {
    if (!raw || raw.v !== SAVE_VERSION) return null;
    if (!isValidPuzzle(raw.puzzle, raw.solution)) return null;
    if (typeof raw.board !== "string" || !GRID_RE.test(raw.board)) return null;
    for (let i = 0; i < 81; i++) if (raw.puzzle[i] !== "0" && raw.board[i] !== raw.puzzle[i]) return null;
    if (!Array.isArray(raw.notes) || raw.notes.length !== 81) return null;
    if (!raw.notes.every((n) => Number.isInteger(n) && n >= 0 && n < 512)) return null;
    return {
      v: SAVE_VERSION,
      puzzle: raw.puzzle,
      solution: raw.solution,
      board: raw.board,
      notes: raw.notes.slice(),
      clueCount: countClues(raw.puzzle),
      level: typeof raw.level === "string" ? raw.level : "Retors",
      hardest: typeof raw.hardest === "string" ? raw.hardest : null,
      elapsed: Number.isFinite(raw.elapsed) && raw.elapsed >= 0 ? Math.floor(raw.elapsed) : 0,
      hints: Number.isInteger(raw.hints) && raw.hints >= 0 ? raw.hints : 0,
      solved: raw.board === raw.solution,
      _undo: [],
      _redo: [],
    };
  } catch {
    return null;
  }
}

export const isGiven = (state, i) => state.puzzle[i] !== "0";
export const isSolved = (state) => state.board === state.solution;
export const hasProgress = (state) =>
  state.board !== state.puzzle || state.notes.some((n) => n !== 0);

function snapshot(state) {
  return { board: state.board, notes: state.notes.slice() };
}
function pushUndo(state) {
  state._undo.push(snapshot(state));
  if (state._undo.length > HISTORY_LIMIT) state._undo.shift();
  state._redo.length = 0;
}
const setChar = (s, i, ch) => s.slice(0, i) + ch + s.slice(i + 1);

/** Place un chiffre (ou le retire s'il est déjà là). Retourne true si l'état a changé. */
export function setDigit(state, i, d) {
  if (state.solved || isGiven(state, i) || d < 1 || d > 9) return false;
  const ch = String(d);
  pushUndo(state);
  if (state.board[i] === ch) {
    state.board = setChar(state.board, i, "0");
    return true;
  }
  state.board = setChar(state.board, i, ch);
  state.notes[i] = 0;
  const bit = 1 << (d - 1);
  for (const p of PEERS[i]) state.notes[p] &= ~bit; // nettoyage automatique des notes voisines
  return true;
}

export function toggleNote(state, i, d) {
  if (state.solved || isGiven(state, i) || state.board[i] !== "0" || d < 1 || d > 9) return false;
  pushUndo(state);
  state.notes[i] ^= 1 << (d - 1);
  return true;
}

export function erase(state, i) {
  if (state.solved || isGiven(state, i)) return false;
  if (state.board[i] === "0" && state.notes[i] === 0) return false;
  pushUndo(state);
  state.board = setChar(state.board, i, "0");
  state.notes[i] = 0;
  return true;
}

export function undo(state) {
  const prev = state._undo.pop();
  if (!prev) return false;
  state._redo.push(snapshot(state));
  state.board = prev.board;
  state.notes = prev.notes;
  return true;
}

export function redo(state) {
  const next = state._redo.pop();
  if (!next) return false;
  state._undo.push(snapshot(state));
  state.board = next.board;
  state.notes = next.notes;
  return true;
}

/** Indices des cases saisies qui diffèrent de la solution. */
export function wrongCells(state) {
  const out = new Set();
  for (let i = 0; i < 81; i++) {
    if (state.board[i] !== "0" && state.board[i] !== state.solution[i]) out.add(i);
  }
  return out;
}

/** Indices des cases dont le chiffre est dupliqué dans une ligne, colonne ou bloc. */
export function findConflicts(board) {
  const out = new Set();
  for (const u of UNITS) {
    const seen = new Map();
    for (const i of u) {
      const ch = board[i];
      if (ch === "0") continue;
      if (!seen.has(ch)) seen.set(ch, []);
      seen.get(ch).push(i);
    }
    for (const list of seen.values()) if (list.length > 1) list.forEach((i) => out.add(i));
  }
  return out;
}

/** Nombre de fois où chaque chiffre 1..9 est placé (index 1..9). */
export function digitCounts(board) {
  const counts = new Array(10).fill(0);
  for (const ch of board) counts[+ch]++;
  return counts;
}

/**
 * Révèle une case : la case sélectionnée si elle est vide ou fausse, sinon la première case
 * fausse ou vide. Retourne l'indice révélé ou -1.
 */
export function hint(state, preferred) {
  if (state.solved) return -1;
  const needs = (i) => !isGiven(state, i) && state.board[i] !== state.solution[i];
  let target = preferred != null && needs(preferred) ? preferred : -1;
  if (target < 0) for (let i = 0; i < 81; i++) if (needs(i)) { target = i; break; }
  if (target < 0) return -1;
  pushUndo(state);
  state.board = setChar(state.board, target, state.solution[target]);
  state.notes[target] = 0;
  const bit = 1 << (+state.solution[target] - 1);
  for (const p of PEERS[target]) state.notes[p] &= ~bit;
  state.hints++;
  return target;
}

export const formatTime = (secs) => {
  const m = Math.floor(secs / 60), s = secs % 60;
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, "0"), ss = String(s).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${String(m).padStart(2, "0")}:${ss}`;
};

export { BOX, COL, ROW };
