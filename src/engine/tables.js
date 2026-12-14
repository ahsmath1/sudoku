// Tables précalculées partagées par le solveur, l'évaluateur de difficulté et l'interface.
// Aucune dépendance au DOM : ce module tourne aussi bien dans le navigateur, un Worker ou Node.

export const ALL = 0x1ff; // 9 bits : candidats 1..9

export const ROW = new Uint8Array(81);
export const COL = new Uint8Array(81);
export const BOX = new Uint8Array(81);
for (let i = 0; i < 81; i++) {
  ROW[i] = (i / 9) | 0;
  COL[i] = i % 9;
  BOX[i] = (((ROW[i] / 3) | 0) * 3) + ((COL[i] / 3) | 0);
}

// Nombre de bits à 1 pour chaque masque de 9 bits.
export const POP = new Uint8Array(512);
for (let m = 1; m < 512; m++) POP[m] = POP[m >> 1] + (m & 1);

// Liste des chiffres (0..8) présents dans chaque masque.
export const DIGITS = Array.from({ length: 512 }, (_, m) => {
  const out = [];
  for (let d = 0; d < 9; d++) if (m & (1 << d)) out.push(d);
  return out;
});

// 27 unités : 0-8 lignes, 9-17 colonnes, 18-26 blocs.
export const UNITS = [];
for (let r = 0; r < 9; r++) UNITS.push(Array.from({ length: 9 }, (_, c) => r * 9 + c));
for (let c = 0; c < 9; c++) UNITS.push(Array.from({ length: 9 }, (_, r) => r * 9 + c));
for (let b = 0; b < 9; b++) {
  const r0 = ((b / 3) | 0) * 3, c0 = (b % 3) * 3;
  const cells = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cells.push((r0 + r) * 9 + c0 + c);
  UNITS.push(cells);
}

// SEES[i*81+j] = 1 si les cases i et j partagent une unité (et i != j).
export const SEES = new Uint8Array(81 * 81);
export const PEERS = Array.from({ length: 81 }, (_, i) => {
  const list = [];
  for (let j = 0; j < 81; j++) {
    if (i !== j && (ROW[i] === ROW[j] || COL[i] === COL[j] || BOX[i] === BOX[j])) {
      SEES[i * 81 + j] = 1;
      list.push(j);
    }
  }
  return Uint8Array.from(list);
});
