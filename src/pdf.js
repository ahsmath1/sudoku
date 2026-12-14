// Écriture d'un PDF minimal, sans dépendance : lignes et texte Helvetica (police standard, non incorporée).
import { PAGE_H, PAGE_W } from "./sheets.js";

const K = 72 / 25.4; // millimètres -> points
const n2 = (n) => String(Math.round(n * 100) / 100);

// Chaîne PDF (WinAnsi) : on échappe \ ( ) et on remplace ce qui sort de Latin-1.
function pdfString(str) {
  let out = "";
  for (const ch of str) {
    const code = ch.charCodeAt(0);
    if (ch === "(" || ch === ")" || ch === "\\") out += "\\" + ch;
    else out += code < 32 || code > 255 ? "?" : ch;
  }
  return out;
}

function content(ops) {
  const lines = [];
  for (const op of ops) {
    if (op.t === "l") {
      lines.push(
        `${n2(op.g)} G ${n2(op.w * K)} w 2 J ` +
        `${n2(op.x1 * K)} ${n2((PAGE_H - op.y1) * K)} m ${n2(op.x2 * K)} ${n2((PAGE_H - op.y2) * K)} l S`
      );
    } else {
      // Les chiffres Helvetica ont une chasse de 0,556 em : centrage exact pour un chiffre isolé.
      const x = op.c ? op.x - 0.278 * op.s : op.x;
      lines.push(
        `BT /${op.b ? "F2" : "F1"} ${n2(op.s * K)} Tf ${n2(op.g)} g ` +
        `${n2(x * K)} ${n2((PAGE_H - op.y) * K)} Td (${pdfString(op.str)}) Tj ET`
      );
    }
  }
  return lines.join("\n");
}

/** pages : tableau de listes d'opérations (voir sheets.js). Retourne un Uint8Array. */
export function buildPdf(pages, { title = "Sudoku Retors" } = {}) {
  const objects = []; // objects[k] = corps de l'objet numéro k+1
  const pageIds = pages.map((_, i) => 6 + i * 2);

  objects[0] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`;
  objects[2] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
  objects[4] = `<< /Title (${pdfString(title)}) /Producer (Sudoku Retors) >>`;

  pages.forEach((ops, i) => {
    const id = pageIds[i];
    const stream = content(ops);
    objects[id - 1] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n2(PAGE_W * K)} ${n2(PAGE_H * K)}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${id + 1} 0 R >>`;
    objects[id] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  });

  let out = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
  const offsets = [];
  objects.forEach((body, k) => {
    offsets.push(out.length);
    out += `${k + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) out += String(off).padStart(10, "0") + " 00000 n \n";
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff;
  return bytes;
}
