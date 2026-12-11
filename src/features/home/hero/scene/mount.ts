import { getDeviceTier, isWebGLAvailable } from "@/lib/three/webgl";
import type { Quality, Sculpture, SculptureOptions } from "./sculpture";
import type { SculptureCommand, SculptureEvent } from "./sculpture.worker";

export interface MountedSculpture {
  setActive(active: boolean): void;
  destroy(): void;
}

function pickQuality(): Quality {
  const small = window.matchMedia("(max-width: 767px)").matches;
  if (getDeviceTier() === "low") return small ? "low" : "medium";
  return small ? "medium" : "high";
}

/**
 * Puts the sculpture inside `host`. It is drawn by a background worker, so
 * downloading, starting and animating it never block the page. Browsers
 * that can't do that draw it on the page instead; without WebGL nothing is
 * added and the poster stays.
 */
export function mountSculpture(host: HTMLElement, animate: boolean, onReady: () => void): MountedSculpture {
  const quality = pickQuality();
  const options = (): SculptureOptions => ({
    width: host.clientWidth,
    height: host.clientHeight,
    dpr: Math.min(window.devicePixelRatio || 1, quality === "high" ? 1.25 : 1),
    quality,
    animate,
  });

  let destroyed = false;
  let active = true;
  let stop = () => {};
  let send: (command: Exclude<SculptureCommand, { type: "start" }>) => void = () => {};

  function addCanvas() {
    const canvas = document.createElement("canvas");
    canvas.className = "pointer-events-none absolute inset-0 size-full";
    host.append(canvas);
    return canvas;
  }

  async function runOnPage() {
    if (!isWebGLAvailable()) return;
    const { createSculpture } = await import("./sculpture");
    if (destroyed) return;
    const canvas = addCanvas();
    const sculpture: Sculpture = createSculpture(canvas, options(), onReady);
    send = (command) => {
      if (command.type === "resize") sculpture.resize(command.width, command.height);
      else if (command.type === "active") sculpture.setActive(command.active);
      else if (command.type === "point") sculpture.point(command.x, command.y);
      else sculpture.scroll(command.progress);
    };
    stop = () => {
      sculpture.dispose();
      canvas.remove();
    };
    send({ type: "active", active });
  }

  function runInWorker() {
    const canvas = addCanvas();
    const worker = new Worker(new URL("./sculpture.worker.ts", import.meta.url), { type: "module" });
    const fail = () => {
      stop();
      if (!destroyed) void runOnPage();
    };
    worker.onmessage = ({ data }: MessageEvent<SculptureEvent>) => (data === "ready" ? onReady() : fail());
    worker.onerror = fail;
    const post = (command: SculptureCommand, transfer: Transferable[] = []) => worker.postMessage(command, transfer);
    const offscreen = canvas.transferControlToOffscreen();
    post({ type: "start", canvas: offscreen, options: options() }, [offscreen]);
    send = post;
    stop = () => {
      // Ends the worker and everything it holds on the GPU.
      worker.terminate();
      canvas.remove();
      stop = () => {};
      send = () => {};
    };
  }

  if ("transferControlToOffscreen" in HTMLCanvasElement.prototype && "Worker" in window) runInWorker();
  else void runOnPage();

  // ---- What the sculpture responds to ----
  const controller = new AbortController();
  const listen = { passive: true, signal: controller.signal };
  let queued = 0;
  let moved: [number, number] | null = null;
  // At most one message per frame, however many events arrive.
  const flush = () => {
    queued = 0;
    if (!active) return;
    if (moved) send({ type: "point", x: moved[0], y: moved[1] });
    moved = null;
    send({ type: "scroll", progress: window.scrollY / Math.max(window.innerHeight, 1) });
  };
  const queue = () => {
    if (active) queued ||= requestAnimationFrame(flush);
  };
  if (animate) {
    window.addEventListener("scroll", queue, listen);
    if (window.matchMedia("(pointer: fine)").matches)
      window.addEventListener(
        "pointermove",
        (e) => {
          moved = [(e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1];
          queue();
        },
        listen,
      );
  }
  const resizer = new ResizeObserver(() => send({ type: "resize", width: host.clientWidth, height: host.clientHeight }));
  resizer.observe(host);

  return {
    setActive(next) {
      if (next === active) return;
      active = next;
      send({ type: "active", active });
    },
    destroy() {
      destroyed = true;
      controller.abort();
      resizer.disconnect();
      cancelAnimationFrame(queued);
      stop();
    },
  };
}
