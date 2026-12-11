import type { Sculpture, SculptureOptions } from "./sculpture";

/** Page to worker. */
export type SculptureCommand =
  | { type: "start"; canvas: OffscreenCanvas; options: SculptureOptions }
  | { type: "resize"; width: number; height: number }
  | { type: "active"; active: boolean }
  | { type: "point"; x: number; y: number }
  | { type: "scroll"; progress: number };

/** Worker to page. */
export type SculptureEvent = "ready" | "unsupported";

const page = self as unknown as {
  postMessage(event: SculptureEvent): void;
  onmessage: ((event: MessageEvent<SculptureCommand>) => void) | null;
};

let sculpture: Sculpture | null = null;
/** Commands that arrive while three.js is still downloading. */
const waiting: SculptureCommand[] = [];

function run(command: SculptureCommand) {
  if (!sculpture) return void waiting.push(command);
  if (command.type === "resize") sculpture.resize(command.width, command.height);
  else if (command.type === "active") sculpture.setActive(command.active);
  else if (command.type === "point") sculpture.point(command.x, command.y);
  else if (command.type === "scroll") sculpture.scroll(command.progress);
}

async function start({ canvas, options }: Extract<SculptureCommand, { type: "start" }>) {
  // Ask for WebGL on a spare canvas first: without it, nothing is downloaded.
  const probe = new OffscreenCanvas(1, 1).getContext("webgl2");
  if (!probe) return page.postMessage("unsupported");
  probe.getExtension("WEBGL_lose_context")?.loseContext();
  try {
    const { createSculpture } = await import("./sculpture");
    sculpture = createSculpture(canvas, options, () => page.postMessage("ready"));
    for (const command of waiting.splice(0)) run(command);
  } catch {
    page.postMessage("unsupported");
  }
}

page.onmessage = ({ data }) => {
  if (data.type === "start") void start(data);
  else run(data);
};
