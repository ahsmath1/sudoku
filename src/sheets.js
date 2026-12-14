// Mise en page des feuilles A4 : 4 grilles par page. Module pur (sans DOM).
// Le même dessin (liste d'opérations en millimètres) alimente le PDF et l'aperçu d'impression SVG.

export const GRIDS_PER_PAGE = 4;
export const PAGE_W = 210;
export const PAGE_H = 297;

const SIZE = 86;                       // côté d'une grille (mm)
const COL_X = [14, 14 + SIZE + 10];    // marges égales de 14 mm, 10 mm entre les colonnes
const ROW_TOP = [40, 165];             // haut des grilles de la 1re et de la 2e rangée

function drawGrid(ops, x0, y0, values, puzzle, label) {
  const c = SIZE / 9;
  ops.push({ t: "t", x: x0, y: y0 - 3.2, s: 4.4, str: label, b: true, g: 0 });

  for (let k = 1; k < 9; k++) {
    if (k % 3 === 0) continue;
    ops.push({ t: "l", x1: x0 + k * c, y1: y0, x2: x0 + k * c, y2: y0 + SIZE, w: 0.2, g: 0.55 });
    ops.push({ t: "l", x1: x0, y1: y0 + k * c, x2: x0 + SIZE, y2: y0 + k * c, w: 0.2, g: 0.55 });
  }
  for (let k = 0; k <= 9; k += 3) {
    const w = k === 0 || k === 9 ? 0.9 : 0.55;
    ops.push({ t: "l", x1: x0 + k * c, y1: y0, x2: x0 + k * c, y2: y0 + SIZE, w, g: 0 });
    ops.push({ t: "l", x1: x0, y1: y0 + k * c, x2: x0 + SIZE, y2: y0 + k * c, w, g: 0 });
  }

  const size = c * 0.66;
  for (let i = 0; i < 81; i++) {
    if (values[i] === "0") continue;
    const given = puzzle[i] !== "0";
    ops.push({
      t: "t",
      x: x0 + ((i % 9) + 0.5) * c,
      y: y0 + (Math.floor(i / 9) + 0.5) * c + size * 0.36, // ligne de base : chiffre centré
      s: size,
      str: values[i],
      b: given,
      c: true,
      g: given ? 0 : 0.35,
    });
  }
}

function section(grids, kind, firstNumber) {
  const pages = [];
  for (let p = 0; p < grids.length; p += GRIDS_PER_PAGE) {
    const ops = [];
    grids.slice(p, p + GRIDS_PER_PAGE).forEach((g, k) => {
      const x0 = COL_X[k % 2], y0 = ROW_TOP[k >> 1], n = firstNumber + p + k;
      if (kind === "puzzle") drawGrid(ops, x0, y0, g.puzzle, g.puzzle, `Grille ${n}  -  Retors, ${g.clueCount} indices`);
      else drawGrid(ops, x0, y0, g.solution, g.puzzle, `Solution ${n}`);
    });
    pages.push({ kind, ops });
  }
  return pages;
}

/**
 * grids : [{ puzzle, solution, clueCount }] (nombre multiple de 4 recommandé).
 * Retourne un tableau de pages ; chaque page est une liste d'opérations de dessin.
 */
export function layoutPages(grids, { solutions = false } = {}) {
  const pages = section(grids, "puzzle", 1);
  if (solutions) pages.push(...section(grids, "solution", 1));
  const total = pages.length;
  return pages.map(({ kind, ops }, i) => {
    ops.push({
      t: "t", x: 14, y: 288, s: 3.2, g: 0.4, b: false,
      str: `Sudoku Retors - ${kind === "puzzle" ? "grilles" : "solutions"} - page ${i + 1} sur ${total}`,
    });
    return ops;
  });
}

/* ---------- rendu SVG (aperçu et impression) ---------- */
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const gray = (g) => { const v = Math.round(g * 255); return `rgb(${v},${v},${v})`; };
const r2 = (n) => Math.round(n * 100) / 100;

export function pageToSvg(ops) {
  const body = ops.map((op) => op.t === "l"
    ? `<line x1="${r2(op.x1)}" y1="${r2(op.y1)}" x2="${r2(op.x2)}" y2="${r2(op.y2)}" stroke="${gray(op.g)}" stroke-width="${op.w}" stroke-linecap="square"/>`
    : `<text x="${r2(op.x)}" y="${r2(op.y)}" font-size="${r2(op.s)}" font-weight="${op.b ? 700 : 400}" fill="${gray(op.g)}"` +
      `${op.c ? ' text-anchor="middle"' : ""}>${esc(op.str)}</text>`
  ).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PAGE_W} ${PAGE_H}" font-family="Helvetica, Arial, sans-serif">${body}</svg>`;
}
