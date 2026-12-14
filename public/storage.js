const KEY = "sudoku-current";

export function saveGame(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const game = JSON.parse(raw);
    return typeof game.puzzle === "string" && game.puzzle.length === 81 &&
      typeof game.board === "string" && game.board.length === 81 ? game : null;
  } catch {
    return null;
  }
}
