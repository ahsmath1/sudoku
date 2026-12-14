// Test de la mise en page et du PDF : node scripts/test-pdf.mjs [fichier-de-sortie.pdf]
import assert from "node:assert/strict";
import fs from "node:fs";
import { generateRetors } from "../src/engine/generator.js";
import { layoutPages, pageToSvg } from "../src/sheets.js";
import { buildPdf } from "../src/pdf.js";

const grids = Array.from({ length: 8 }, () => generateRetors());
const pages = layoutPages(grids, { solutions: true });
assert.equal(pages.length, 4, "2 pages de grilles + 2 pages de solutions");

// 4 grilles par page : 4 étiquettes en gras
for (const ops of pages) {
  const labels = ops.filter((o) => o.t === "t" && o.b && !o.c);
  assert.equal(labels.length, 4);
}
// la page 1 contient exactement les indices des 4 premières grilles
const digits = pages[0].filter((o) => o.t === "t" && o.c).length;
assert.equal(digits, grids.slice(0, 4).reduce((s, g) => s + g.clueCount, 0));
// une page de solutions contient 81 chiffres par grille
assert.equal(pages[2].filter((o) => o.t === "t" && o.c).length, 4 * 81);
// tout reste dans la feuille A4
for (const ops of pages) for (const o of ops) {
  const xs = o.t === "l" ? [o.x1, o.x2] : [o.x], ys = o.t === "l" ? [o.y1, o.y2] : [o.y];
  assert.ok(xs.every((x) => x >= 10 && x <= 200) && ys.every((y) => y >= 10 && y <= 292), "dans la page");
}
assert.ok(pageToSvg(pages[0]).startsWith("<svg"));

const pdf = buildPdf(pages, { title: "Sudoku Retors - test (é)" });
const head = Buffer.from(pdf.slice(0, 8)).toString("latin1");
assert.ok(head.startsWith("%PDF-1.4"));
const out = process.argv[2] || "/tmp/test-sudoku.pdf";
fs.writeFileSync(out, pdf);
console.log(`OK : ${pages.length} pages, ${pdf.length} octets -> ${out}`);
