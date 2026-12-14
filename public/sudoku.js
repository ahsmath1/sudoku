import { generatePuzzle } from "@reetesh/sudoku-engine";

// The package returns a puzzle object in the 1.x/2.x API. Normalize its board
// to the 81-character representation used by this small interface.
export function createPuzzle() {
  for (let attempt = 0; attempt < 500; attempt++) {
    const candidate = generatePuzzle("expert", { symmetric: true });
    if (!candidate) continue;
    const puzzle = Array.isArray(candidate.puzzle)
      ? candidate.puzzle.join("")
      : String(candidate.puzzle ?? "");
    const clueCount = candidate.clueCount ?? [...puzzle].filter((c) => c !== "0" && c !== ".").length;
    if (puzzle.length === 81 && clueCount >= 22 && clueCount <= 26) {
      return { puzzle, clueCount };
    }
  }
  throw new Error("Impossible de générer une grille expert. Réessayez.");
}
