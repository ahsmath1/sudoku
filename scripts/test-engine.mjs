// Test du moteur : node scripts/test-engine.mjs [nombre de grilles]
import { generateRetors, RETORS } from "../src/engine/generator.js";
import { solve } from "../src/engine/solver.js";
import { rate, techniqueLabel } from "../src/engine/rater.js";
import { UNITS } from "../src/engine/tables.js";

const N = Number(process.argv[2] || process.env.N || 20);
let failures = 0;
const fail = (msg) => { failures++; console.error("ÉCHEC :", msg); };

const times = [], attempts = [], clueHist = {}, hardHist = {};
for (let n = 0; n < N; n++) {
  const t0 = performance.now();
  const r = generateRetors();
  times.push(performance.now() - t0);
  attempts.push(r.attempts);

  const puzzle = Int8Array.from(r.puzzle, Number);
  const solution = Int8Array.from(r.solution, Number);

  // solution complète valide
  for (const u of UNITS) if (new Set(u.map((i) => solution[i])).size !== 9 || u.some((i) => !solution[i])) fail("solution invalide");
  // indices cohérents avec la solution
  for (let i = 0; i < 81; i++) if (puzzle[i] && puzzle[i] !== solution[i]) fail("indice ≠ solution");
  // symétrie centrale
  for (let i = 0; i < 81; i++) if (!!puzzle[i] !== !!puzzle[80 - i]) fail("symétrie rompue");
  // nombre d'indices
  const clues = puzzle.filter(Boolean).length;
  if (clues !== r.clueCount || clues < RETORS.minClues || clues > RETORS.maxClues) fail(`indices hors plage : ${clues}`);
  // unicité (recalcul indépendant) et solution identique
  const s = solve(puzzle, { limit: 3 });
  if (s.count !== 1) fail(`solutions multiples : ${s.count}`);
  else if (s.solution.join("") !== r.solution) fail("solution différente du solveur");
  // difficulté
  const rating = rate(puzzle);
  if (!rating.solved || rating.maxLevel < RETORS.minLevel) fail("niveau insuffisant");

  clueHist[clues] = (clueHist[clues] || 0) + 1;
  hardHist[techniqueLabel(r.hardest)] = (hardHist[techniqueLabel(r.hardest)] || 0) + 1;
}

const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const sorted = [...times].sort((a, b) => a - b);
console.log(`${N} grilles Retors générées`);
console.log(`temps moyen ${avg(times).toFixed(0)} ms · médiane ${sorted[N >> 1].toFixed(0)} ms · max ${sorted[N - 1].toFixed(0)} ms`);
console.log(`tentatives moyennes ${avg(attempts).toFixed(1)}`);
console.log("indices :", clueHist);
console.log("technique max :", hardHist);
if (failures) { console.error(`${failures} échec(s)`); process.exit(1); }
console.log("OK : unicité, symétrie, plage d'indices et niveau vérifiés.");
