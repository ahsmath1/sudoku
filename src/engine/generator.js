import { shuffle, solve } from "./solver.js";
import { rate } from "./rater.js";

/** Réglages du niveau « Retors ». */
export const RETORS = {
  name: "Retors",
  minClues: 22,
  maxClues: 26,
  // Niveau minimal de technique exigé (voir TECHNIQUES dans rater.js).
  // 8 = au moins un X-Wing, XY-Wing ou Espadon : de simples paires/triplets ne suffisent pas.
  minLevel: 8,
  maxAttempts: 20000,
};

const toString = (grid) => Array.from(grid).join("");

/**
 * Fabrique un puzzle à solution unique et symétrique (rotation de 180°) :
 * 1. grille pleine aléatoire ; 2. retrait des cases par paires (i, 80-i) tant que la solution reste unique.
 * Un seul passage donne un puzzle « minimal » : aucun indice ne peut plus être retiré en gardant la symétrie.
 */
export function makeCandidate(rng = Math.random) {
  const solution = solve(new Int8Array(81), { limit: 1, random: true, rng }).solution;
  const grid = Int8Array.from(solution);
  const order = shuffle(Array.from({ length: 41 }, (_, i) => i), rng); // 0..39 = paires, 40 = centre
  for (const i of order) {
    const j = 80 - i;
    const a = grid[i], b = grid[j];
    grid[i] = 0; grid[j] = 0;
    if (solve(grid, { limit: 2 }).count !== 1) { grid[i] = a; grid[j] = b; }
  }
  return { puzzle: grid, solution };
}

/**
 * Génère une grille Retors : 22–26 indices, symétrique, solution unique, résoluble sans pari,
 * et exigeant au moins une technique avancée (paire, triplet, X-Wing, XY-Wing, espadon).
 */
export function generateRetors({ rng = Math.random, config = RETORS, onAttempt } = {}) {
  for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
    const { puzzle, solution } = makeCandidate(rng);
    let clues = 0;
    for (const v of puzzle) if (v) clues++;
    if (onAttempt) onAttempt(attempt);
    if (clues < config.minClues || clues > config.maxClues) continue;
    const rating = rate(puzzle);
    if (!rating.solved || rating.maxLevel < config.minLevel) continue;
    return {
      puzzle: toString(puzzle),
      solution: toString(solution),
      clueCount: clues,
      level: config.name,
      maxLevel: rating.maxLevel,
      hardest: rating.hardest,
      techniques: rating.used,
      attempts: attempt,
    };
  }
  throw new Error("Impossible de générer une grille Retors. Réessayez.");
}
