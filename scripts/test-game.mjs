// Test de la logique de jeu : node scripts/test-game.mjs
import assert from "node:assert/strict";
import { generateRetors } from "../src/engine/generator.js";
import * as G from "../src/game.js";

const r = generateRetors();
const s = G.newState(r);
const empty = [...s.puzzle].findIndex((c) => c === "0");
const given = [...s.puzzle].findIndex((c) => c !== "0");
const right = +s.solution[empty];
const wrong = right === 9 ? 1 : right + 1;

assert.equal(G.setDigit(s, given, 5), false, "case d'origine verrouillée");
assert.equal(G.setDigit(s, empty, wrong), true);
assert.ok(G.wrongCells(s).has(empty), "chiffre faux détecté");
assert.equal(G.undo(s), true);
assert.equal(s.board, s.puzzle, "annulation");
assert.equal(G.redo(s), true);
assert.equal(s.board[empty], String(wrong), "rétablissement");
assert.equal(G.setDigit(s, empty, wrong), true);
assert.equal(s.board[empty], "0", "même chiffre = effacer");

// notes
assert.equal(G.toggleNote(s, empty, 3), true);
assert.equal(s.notes[empty], 1 << 2);
assert.equal(G.toggleNote(s, empty, 3), true);
assert.equal(s.notes[empty], 0);

// notes voisines nettoyées quand on place un chiffre
const peer = [...s.puzzle].findIndex((c, i) => c === "0" && i !== empty && (Math.floor(i / 9) === Math.floor(empty / 9)));
G.toggleNote(s, peer, right);
G.setDigit(s, empty, right);
assert.equal(s.notes[peer] & (1 << (right - 1)), 0, "note voisine retirée");

// conflits
const c = G.newState(r);
const row = Math.floor(empty / 9) * 9;
const other = [...Array(9).keys()].map((k) => row + k).find((i) => c.puzzle[i] !== "0");
G.setDigit(c, empty, +c.puzzle[other]);
assert.ok(G.findConflicts(c.board).has(empty), "conflit détecté");

// sauvegarde / chargement
const loaded = G.fromSaved(JSON.parse(JSON.stringify(G.toSaved(s))));
assert.ok(loaded && loaded.board === s.board);
assert.equal(G.fromSaved({ ...G.toSaved(s), board: "x".repeat(81) }), null);
assert.equal(G.fromSaved({ ...G.toSaved(s), puzzle: "1".repeat(81) }), null);
assert.equal(G.fromSaved({ v: 1, puzzle: s.puzzle, board: s.board }), null);

// indice + victoire
const w = G.newState(r);
let guard = 0;
while (!G.isSolved(w) && guard++ < 100) {
  const i = G.hint(w, null);
  assert.ok(i >= 0);
  if (G.isSolved(w)) break;
}
assert.ok(G.isSolved(w) && w.hints > 0, "résolution par indices");
assert.equal(G.formatTime(754), "12:34");
assert.equal(G.formatTime(3725), "1:02:05");
console.log("OK : logique de jeu vérifiée.");
