/**
 * Loading the islands without hurting the page:
 *
 * 1. `preloadEngine` fetches three.js and the engine while the browser is
 *    idle, so the code is already there when an island scrolls into view.
 * 2. `mountInTurn` builds islands one at a time, each in an idle slot with a
 *    short gap between them, so four WebGL scenes never start in one frame.
 */

type Engine = typeof import("./world/engine");

let engine: Promise<Engine> | null = null;

export function loadEngine() {
  engine ??= import("./world/engine");
  return engine;
}

const idle = (timeout: number) =>
  new Promise<void>((resolve) => {
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(() => resolve(), { timeout });
    else window.setTimeout(resolve, 60);
  });

/**
 * Downloads the engine once the page has settled. The wait after `load`
 * keeps three.js (a long parse on a phone) clear of the intro reveal and
 * the first scroll; it is still ready long before anyone reaches an island.
 */
export function preloadEngine() {
  if (engine) return;
  const go = () => new Promise((r) => window.setTimeout(r, 2500)).then(() => idle(4000)).then(loadEngine);
  if (document.readyState === "complete") void go();
  else window.addEventListener("load", () => void go(), { once: true });
}

let queue: Promise<unknown> = Promise.resolve();

export function mountInTurn<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(() => idle(400)).then(task);
  queue = run.then(
    () => new Promise((r) => window.setTimeout(r, 90)),
    () => undefined,
  );
  return run;
}
