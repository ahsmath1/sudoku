import { ALL, BOX, COL, DIGITS, POP, ROW } from "./tables.js";

export function shuffle(array, rng = Math.random) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

/**
 * Solveur par retour arrière avec heuristique « case la plus contrainte » (MRV) et masques de bits.
 * - limit : s'arrête dès que `limit` solutions sont trouvées (2 suffit pour tester l'unicité).
 * - random : explore les chiffres dans un ordre aléatoire (sert à fabriquer une grille pleine).
 * Retourne { count, solution } (solution = première trouvée, Int8Array, ou null).
 */
export function solve(grid, { limit = 2, random = false, rng = Math.random } = {}) {
  const cells = Int8Array.from(grid, Number);
  const rows = new Uint16Array(9), cols = new Uint16Array(9), boxes = new Uint16Array(9);
  const empty = [];
  for (let i = 0; i < 81; i++) {
    const v = cells[i];
    if (v) {
      const bit = 1 << (v - 1);
      if ((rows[ROW[i]] | cols[COL[i]] | boxes[BOX[i]]) & bit) return { count: 0, solution: null };
      rows[ROW[i]] |= bit; cols[COL[i]] |= bit; boxes[BOX[i]] |= bit;
    } else empty.push(i);
  }
  const n = empty.length;
  let count = 0, solution = null;

  const rec = (k) => {
    if (k === n) {
      count++;
      if (!solution) solution = Int8Array.from(cells);
      return count >= limit;
    }
    let best = k, bestMask = 0, bestPop = 10;
    for (let j = k; j < n; j++) {
      const i = empty[j];
      const m = ~(rows[ROW[i]] | cols[COL[i]] | boxes[BOX[i]]) & ALL;
      const p = POP[m];
      if (p < bestPop) { bestPop = p; best = j; bestMask = m; if (p <= 1) break; }
    }
    if (bestPop === 0) return false;
    const tmp = empty[k]; empty[k] = empty[best]; empty[best] = tmp;
    const i = empty[k], r = ROW[i], c = COL[i], b = BOX[i];
    const ds = random ? shuffle(DIGITS[bestMask].slice(), rng) : DIGITS[bestMask];
    for (let t = 0; t < ds.length; t++) {
      const bit = 1 << ds[t];
      rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit; cells[i] = ds[t] + 1;
      if (rec(k + 1)) return true;
      rows[r] &= ~bit; cols[c] &= ~bit; boxes[b] &= ~bit; cells[i] = 0;
    }
    return false;
  };
  rec(0);
  return { count, solution };
}

export const countSolutions = (grid, limit = 2) => solve(grid, { limit }).count;
