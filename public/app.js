import { createPuzzle } from "./sudoku.js";
import { saveGame, loadGame } from "./storage.js";

const grid = document.querySelector("#grid");
const stats = document.querySelector("#stats");
const pad = document.querySelector("#numpad");
let game = null;
let selected = null;

for (let n = 1; n <= 9; n++) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = n;
  button.setAttribute("aria-label", `Entrer ${n}`);
  button.addEventListener("click", () => enterDigit(String(n)));
  pad.append(button);
}
const erase = document.createElement("button");
erase.type = "button";
erase.textContent = "⌫";
erase.setAttribute("aria-label", "Effacer la case");
erase.addEventListener("click", () => enterDigit("0"));
pad.append(erase);

document.querySelector("#newGame").addEventListener("click", generate);
document.querySelector("#saveGame").addEventListener("click", () => {
  if (!game) return;
  try { saveGame(game); stats.textContent = "Partie sauvegardée"; }
  catch { stats.textContent = "Sauvegarde indisponible sur cet appareil"; }
});
document.addEventListener("keydown", (event) => {
  if (/^[1-9]$/.test(event.key)) enterDigit(event.key);
  if (event.key === "Backspace" || event.key === "Delete") enterDigit("0");
});

const saved = loadGame();
if (saved) { game = saved; draw(); } else generate();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});

function generate() {
  try {
    const { puzzle, clueCount } = createPuzzle();
    game = { puzzle, board: puzzle, clueCount };
    selected = null;
    draw();
  } catch (error) { stats.textContent = error.message; }
}

function enterDigit(digit) {
  if (selected === null || game.puzzle[selected] !== "0") return;
  game.board = game.board.slice(0, selected) + digit + game.board.slice(selected + 1);
  draw();
}

function draw() {
  grid.replaceChildren();
  stats.textContent = `Indices : ${game.clueCount}`;
  for (let i = 0; i < 81; i++) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "cell";
    cell.setAttribute("role", "gridcell");
    cell.setAttribute("aria-label", `Ligne ${Math.floor(i / 9) + 1}, colonne ${i % 9 + 1}${game.board[i] !== "0" ? `, ${game.board[i]}` : ", vide"}`);
    if (game.board[i] !== "0") cell.textContent = game.board[i];
    const row = Math.floor(i / 9), col = i % 9;
    if (col === 2 || col === 5) cell.classList.add("thick-right");
    if (row === 2 || row === 5) cell.classList.add("thick-bottom");
    if (game.puzzle[i] !== "0") cell.classList.add("given");
    if (selected === i) cell.classList.add("selected");
    cell.disabled = game.puzzle[i] !== "0";
    cell.addEventListener("click", () => { selected = i; draw(); });
    grid.append(cell);
  }
}
