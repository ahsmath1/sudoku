// Rendu DOM. La grille est construite une seule fois ; render() ne touche que ce qui change.
import { SEES } from "./engine/tables.js";
import { digitCounts, findConflicts, isGiven, wrongCells } from "./game.js";

const NO_CELLS = new Set();

export function buildGrid(gridEl) {
  gridEl.replaceChildren();
  const cells = [];
  for (let r = 0; r < 9; r++) {
    const row = document.createElement("div");
    row.className = "row";
    row.setAttribute("role", "row");
    for (let c = 0; c < 9; c++) {
      const i = r * 9 + c;
      const el = document.createElement("div");
      el.className = "cell" + (c === 2 || c === 5 ? " tr" : "") + (r === 2 || r === 5 ? " tb" : "");
      el.setAttribute("role", "gridcell");
      el.dataset.i = String(i);
      el.tabIndex = -1;
      const v = document.createElement("span");
      v.className = "v";
      const n = document.createElement("span");
      n.className = "n";
      n.setAttribute("aria-hidden", "true");
      for (let k = 0; k < 9; k++) n.append(document.createElement("i"));
      el.append(v, n);
      row.append(el);
      cells.push({ el, v, noteEls: [...n.children], text: "", notes: -1, label: "" });
    }
    gridEl.append(row);
  }
  return cells;
}

export function render(cells, state, view) {
  const sel = view.selected;
  const selChar = sel !== null && state.board[sel] !== "0" ? state.board[sel] : null;
  const conflicts = findConflicts(state.board);
  const wrong = view.showErrors ? wrongCells(state) : NO_CELLS;

  for (let i = 0; i < 81; i++) {
    const cell = cells[i];
    const ch = state.board[i];
    const given = isGiven(state, i);

    const text = ch === "0" ? "" : ch;
    if (cell.text !== text) { cell.v.textContent = text; cell.text = text; }

    const notes = ch === "0" ? state.notes[i] : 0;
    if (cell.notes !== notes) {
      for (let d = 0; d < 9; d++) cell.noteEls[d].textContent = notes & (1 << d) ? String(d + 1) : "";
      cell.notes = notes;
    }

    const cl = cell.el.classList;
    cl.toggle("given", given);
    cl.toggle("selected", i === sel);
    cl.toggle("peer", sel !== null && i !== sel && SEES[sel * 81 + i] === 1);
    cl.toggle("same", selChar !== null && i !== sel && ch === selChar);
    cl.toggle("conflict", conflicts.has(i));
    cl.toggle("wrong", wrong.has(i));

    const nowTab = i === (sel ?? 0) ? 0 : -1;
    if (cell.el.tabIndex !== nowTab) cell.el.tabIndex = nowTab;

    let label = `Ligne ${Math.floor(i / 9) + 1}, colonne ${(i % 9) + 1}, `;
    if (ch !== "0") label += (given ? "indice " : "") + ch;
    else if (notes) label += "vide, notes " + [...Array(9).keys()].filter((d) => notes & (1 << d)).map((d) => d + 1).join(" ");
    else label += "vide";
    if (conflicts.has(i)) label += ", en conflit";
    if (cell.label !== label) { cell.el.setAttribute("aria-label", label); cell.label = label; }
  }
}

export function buildNumpad(padEl, onDigit) {
  padEl.replaceChildren();
  const buttons = [];
  for (let d = 1; d <= 9; d++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.d = String(d);
    const num = document.createElement("span");
    num.className = "num";
    num.textContent = String(d);
    const left = document.createElement("span");
    left.className = "left";
    left.setAttribute("aria-hidden", "true");
    btn.append(num, left);
    btn.addEventListener("click", () => onDigit(d));
    padEl.append(btn);
    buttons.push({ btn, left });
  }
  return buttons;
}

export function renderNumpad(buttons, state) {
  const counts = digitCounts(state.board);
  buttons.forEach(({ btn, left }, k) => {
    const remaining = 9 - counts[k + 1];
    left.textContent = remaining > 0 ? String(remaining) : "";
    btn.classList.toggle("done", remaining <= 0);
    btn.setAttribute("aria-label", remaining > 0 ? `${k + 1}, ${remaining} restant${remaining > 1 ? "s" : ""}` : `${k + 1}, complet`);
  });
}
