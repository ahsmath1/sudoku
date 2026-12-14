import { ALL, BOX, COL, DIGITS, PEERS, POP, ROW, SEES, UNITS } from "./tables.js";

/** Techniques de résolution « humaines », de la plus simple à la plus difficile. */
export const TECHNIQUES = {
  nakedSingle:   { level: 1,  label: "Singleton nu" },
  hiddenSingle:  { level: 2,  label: "Singleton caché" },
  locked:        { level: 3,  label: "Candidats bloqués" },
  nakedPair:     { level: 4,  label: "Paire nue" },
  hiddenPair:    { level: 5,  label: "Paire cachée" },
  nakedTriple:   { level: 6,  label: "Triplet nu" },
  hiddenTriple:  { level: 7,  label: "Triplet caché" },
  xWing:         { level: 8,  label: "X-Wing" },
  xyWing:        { level: 9,  label: "XY-Wing" },
  swordfish:     { level: 10, label: "Espadon" },
};

export function techniqueLabel(id) {
  return TECHNIQUES[id]?.label ?? id;
}

// Appelle cb sur chaque combinaison de k éléments ; s'arrête dès que cb renvoie true.
function combos(items, k, cb) {
  const chosen = [];
  const walk = (start) => {
    if (chosen.length === k) return cb(chosen);
    for (let a = start; a <= items.length - (k - chosen.length); a++) {
      chosen.push(items[a]);
      const stop = walk(a + 1);
      chosen.pop();
      if (stop) return true;
    }
    return false;
  };
  return walk(0);
}

/**
 * Résout la grille uniquement avec les techniques ci-dessus (jamais de « pari »).
 * Retourne { solved, maxLevel, hardest, used } où `used` compte les applications par technique.
 * Toujours appliquer la technique la plus simple disponible : maxLevel est donc le niveau
 * minimal réellement nécessaire pour résoudre cette liste de techniques.
 */
export function rate(puzzle) {
  const g = Int8Array.from(puzzle, Number);
  const cand = new Uint16Array(81);
  let empties = 0;

  for (let i = 0; i < 81; i++) {
    if (g[i] !== 0) continue;
    empties++;
    let m = ALL;
    for (const p of PEERS[i]) if (g[p]) m &= ~(1 << (g[p] - 1));
    cand[i] = m;
  }

  const place = (i, d) => {
    g[i] = d; cand[i] = 0; empties--;
    const bit = 1 << (d - 1);
    for (const p of PEERS[i]) cand[p] &= ~bit;
  };
  const elim = (i, mask) => {
    if (cand[i] & mask) { cand[i] &= ~mask; return true; }
    return false;
  };

  const nakedSingle = () => {
    let hit = false;
    for (let i = 0; i < 81; i++) {
      const m = cand[i];
      if (m && POP[m] === 1) { place(i, DIGITS[m][0] + 1); hit = true; }
    }
    return hit;
  };

  const hiddenSingle = () => {
    let hit = false;
    for (const u of UNITS) {
      for (let d = 0; d < 9; d++) {
        const bit = 1 << d;
        let n = 0, at = -1;
        for (const i of u) if (cand[i] & bit) { n++; at = i; }
        if (n === 1) { place(at, d + 1); hit = true; }
      }
    }
    return hit;
  };

  const locked = () => {
    let hit = false;
    // Candidats pointants : dans un bloc, un chiffre confiné à une ligne/colonne.
    for (let b = 0; b < 9; b++) {
      const u = UNITS[18 + b];
      for (let d = 0; d < 9; d++) {
        const bit = 1 << d;
        let rows = 0, cols = 0, n = 0;
        for (const i of u) if (cand[i] & bit) { rows |= 1 << ROW[i]; cols |= 1 << COL[i]; n++; }
        if (n < 2) continue;
        if (POP[rows] === 1) {
          const r = DIGITS[rows][0];
          for (let c = 0; c < 9; c++) { const j = r * 9 + c; if (BOX[j] !== b && elim(j, bit)) hit = true; }
        }
        if (POP[cols] === 1) {
          const c = DIGITS[cols][0];
          for (let r = 0; r < 9; r++) { const j = r * 9 + c; if (BOX[j] !== b && elim(j, bit)) hit = true; }
        }
      }
    }
    if (hit) return true;
    // Candidats bloquants : dans une ligne/colonne, un chiffre confiné à un bloc.
    for (let k = 0; k < 18; k++) {
      const unit = UNITS[k];
      for (let d = 0; d < 9; d++) {
        const bit = 1 << d;
        let boxes = 0, n = 0;
        for (const i of unit) if (cand[i] & bit) { boxes |= 1 << BOX[i]; n++; }
        if (n < 2 || POP[boxes] !== 1) continue;
        const b = DIGITS[boxes][0];
        for (const j of UNITS[18 + b]) if (!unit.includes(j) && elim(j, bit)) hit = true;
      }
    }
    return hit;
  };

  const nakedSubset = (size) => {
    for (const u of UNITS) {
      const cells = u.filter((i) => cand[i] && POP[cand[i]] >= 2 && POP[cand[i]] <= size);
      if (cells.length < size) continue;
      const found = combos(cells, size, (chosen) => {
        let mask = 0;
        for (const i of chosen) mask |= cand[i];
        if (POP[mask] !== size) return false;
        let hit = false;
        for (const j of u) if (cand[j] && !chosen.includes(j) && elim(j, mask)) hit = true;
        return hit;
      });
      if (found) return true;
    }
    return false;
  };

  const hiddenSubset = (size) => {
    for (const u of UNITS) {
      const digs = [], pos = new Array(9).fill(0);
      for (let d = 0; d < 9; d++) {
        let pm = 0;
        for (let k = 0; k < 9; k++) if (cand[u[k]] & (1 << d)) pm |= 1 << k;
        pos[d] = pm;
        if (POP[pm] >= 2 && POP[pm] <= size) digs.push(d);
      }
      if (digs.length < size) continue;
      const found = combos(digs, size, (chosen) => {
        let pm = 0, dm = 0;
        for (const d of chosen) { pm |= pos[d]; dm |= 1 << d; }
        if (POP[pm] !== size) return false;
        let hit = false;
        for (const k of DIGITS[pm]) {
          const extra = cand[u[k]] & ~dm;
          if (extra && elim(u[k], extra)) hit = true;
        }
        return hit;
      });
      if (found) return true;
    }
    return false;
  };

  const fish = (size) => {
    for (let o = 0; o < 2; o++) {
      for (let d = 0; d < 9; d++) {
        const bit = 1 << d;
        const lines = [], pos = new Array(9).fill(0);
        for (let l = 0; l < 9; l++) {
          let pm = 0;
          for (let p = 0; p < 9; p++) {
            const i = o === 0 ? l * 9 + p : p * 9 + l;
            if (cand[i] & bit) pm |= 1 << p;
          }
          pos[l] = pm;
          if (POP[pm] >= 2 && POP[pm] <= size) lines.push(l);
        }
        if (lines.length < size) continue;
        const found = combos(lines, size, (chosen) => {
          let union = 0;
          for (const l of chosen) union |= pos[l];
          if (POP[union] !== size) return false;
          let hit = false;
          for (const p of DIGITS[union]) {
            for (let l2 = 0; l2 < 9; l2++) {
              if (chosen.includes(l2)) continue;
              const i = o === 0 ? l2 * 9 + p : p * 9 + l2;
              if (elim(i, bit)) hit = true;
            }
          }
          return hit;
        });
        if (found) return true;
      }
    }
    return false;
  };

  const xyWing = () => {
    for (let i = 0; i < 81; i++) {
      const pv = cand[i];
      if (!pv || POP[pv] !== 2) continue;
      const wings = Array.from(PEERS[i]).filter((p) => cand[p] && POP[cand[p]] === 2 && POP[cand[p] & pv] === 1);
      for (let a = 0; a < wings.length; a++) {
        for (let b = a + 1; b < wings.length; b++) {
          const p1 = wings[a], p2 = wings[b];
          const m1 = cand[p1], m2 = cand[p2];
          if ((m1 & pv) === (m2 & pv)) continue;
          const c1 = m1 & ~pv, c2 = m2 & ~pv;
          if (c1 !== c2) continue;
          let hit = false;
          for (let x = 0; x < 81; x++) {
            if (x !== p1 && x !== p2 && x !== i && (cand[x] & c1) && SEES[x * 81 + p1] && SEES[x * 81 + p2]) {
              cand[x] &= ~c1; hit = true;
            }
          }
          if (hit) return true;
        }
      }
    }
    return false;
  };

  const steps = [
    ["nakedSingle", nakedSingle],
    ["hiddenSingle", hiddenSingle],
    ["locked", locked],
    ["nakedPair", () => nakedSubset(2)],
    ["hiddenPair", () => hiddenSubset(2)],
    ["nakedTriple", () => nakedSubset(3)],
    ["hiddenTriple", () => hiddenSubset(3)],
    ["xWing", () => fish(2)],
    ["xyWing", xyWing],
    ["swordfish", () => fish(3)],
  ];

  const used = {};
  let maxLevel = 0, hardest = null;
  while (empties > 0) {
    let progressed = false;
    for (const [id, run] of steps) {
      if (run()) {
        used[id] = (used[id] || 0) + 1;
        const level = TECHNIQUES[id].level;
        if (level > maxLevel) { maxLevel = level; hardest = id; }
        progressed = true;
        break;
      }
    }
    if (!progressed) return { solved: false, maxLevel, hardest, used };
  }
  return { solved: true, maxLevel, hardest, used };
}
