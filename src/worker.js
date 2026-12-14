// Web Worker : génère les grilles hors du thread principal pour garder l'interface fluide.
import { generateRetors } from "./engine/generator.js";

self.onmessage = (event) => {
  const { id } = event.data;
  try {
    self.postMessage({ id, ok: true, result: generateRetors() });
  } catch (error) {
    self.postMessage({ id, ok: false, error: String(error?.message || error) });
  }
};
