// Façade côté interface : utilise un Worker, avec repli sur le thread principal si indisponible.
export function createGenerator() {
  let worker = null;
  let useMainThread = false;
  let seq = 0;
  const pending = new Map();

  async function inMainThread() {
    const { generateRetors } = await import("./engine/generator.js");
    await new Promise((resolve) => setTimeout(resolve, 20)); // laisse l'interface se repeindre
    return generateRetors();
  }

  function switchToMainThread() {
    useMainThread = true;
    try { worker?.terminate(); } catch { /* ignoré */ }
    worker = null;
    for (const { resolve, reject } of pending.values()) inMainThread().then(resolve, reject);
    pending.clear();
  }

  function ensureWorker() {
    if (worker || useMainThread) return;
    try {
      worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
      worker.onmessage = (event) => {
        const { id, ok, result, error } = event.data;
        const job = pending.get(id);
        if (!job) return;
        pending.delete(id);
        ok ? job.resolve(result) : job.reject(new Error(error));
      };
      worker.onerror = () => switchToMainThread();
    } catch {
      useMainThread = true;
    }
  }

  return {
    generate() {
      ensureWorker();
      if (useMainThread || !worker) return inMainThread();
      return new Promise((resolve, reject) => {
        const id = ++seq;
        pending.set(id, { resolve, reject });
        worker.postMessage({ id });
      });
    },
  };
}
