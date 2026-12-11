// Minimal Chrome DevTools Protocol driver for the e2e scripts: launches a
// headless Chrome with a throwaway profile and exposes a few helpers.
// No test framework or browser download needed; uses the installed Chrome.
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const KEYS = {
  Tab: { code: "Tab", windowsVirtualKeyCode: 9 },
  Escape: { code: "Escape", windowsVirtualKeyCode: 27 },
  Enter: { code: "Enter", windowsVirtualKeyCode: 13, text: "\r" },
  Space: { key: " ", code: "Space", windowsVirtualKeyCode: 32, text: " " },
};

export async function launchBrowser({ chromePath = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", args = [] } = {}) {
  const port = 9400 + Math.floor(Math.random() * 400);
  const proc = spawn(
    chromePath,
    ["--headless=new", `--remote-debugging-port=${port}`, "--hide-scrollbars", `--user-data-dir=${mkdtempSync(join(tmpdir(), "cdp-"))}`, ...args, "about:blank"],
    { stdio: "ignore" },
  );
  let target;
  for (let i = 0; i < 200 && !target; i++) {
    await sleep(200);
    try {
      target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
    } catch {}
  }
  if (!target) throw new Error("Chrome did not start");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));

  let id = 0;
  const pending = new Map();
  const listeners = new Set();
  const consoleErrors = [];
  /** Every URL requested by the page or its workers (see watchWorkers). */
  const requests = [];
  /** Sessions of the page's live web workers. */
  const workers = new Set();
  let workerScript = "";
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    }
    if (m.method === "Runtime.exceptionThrown") consoleErrors.push(m.params.exceptionDetails.exception?.description?.slice(0, 300) ?? m.params.exceptionDetails.text);
    if (m.method === "Runtime.consoleAPICalled" && (m.params.type === "error" || m.params.type === "warning"))
      consoleErrors.push(`[${m.params.type}] ` + m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error") consoleErrors.push(`[log] ${m.params.entry.text.slice(0, 300)}`);
    if (m.method === "Network.requestWillBeSent") requests.push(m.params.request.url);
    if (m.method === "Target.attachedToTarget") void adopt(m.params);
    if (m.method === "Target.detachedFromTarget") workers.delete(m.params.sessionId);
    for (const l of listeners) l(m);
  });

  const send = (method, params = {}, sessionId) =>
    new Promise((resolve) => {
      const i = ++id;
      pending.set(i, resolve);
      ws.send(JSON.stringify({ id: i, method, params, sessionId }));
    });
  // A worker starts paused: instrument it, then let it run.
  async function adopt({ sessionId, targetInfo }) {
    if (targetInfo.type === "worker") {
      workers.add(sessionId);
      void send("Runtime.enable", {}, sessionId);
      void send("Network.enable", {}, sessionId);
      if (workerScript) void send("Runtime.evaluate", { expression: workerScript }, sessionId);
    }
    void send("Runtime.runIfWaitingForDebugger", {}, sessionId);
  }
  const ev = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(`evaluate failed: ${r.result.exceptionDetails.exception?.description ?? expression.slice(0, 120)}`);
    return r.result?.result?.value;
  };
  const waitFor = async (expr, ms = 10000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      try {
        if (await ev(expr)) return true;
      } catch {}
      await sleep(100);
    }
    return false;
  };
  const waitForLoad = () =>
    new Promise((resolve) => {
      const l = (m) => {
        if (m.method === "Page.loadEventFired") {
          listeners.delete(l);
          resolve();
        }
      };
      listeners.add(l);
    });

  await send("Runtime.enable");
  await send("Page.enable");
  await send("Log.enable");

  return {
    send,
    ev,
    waitFor,
    consoleErrors,
    requests,
    workers,
    /** Follow the page's workers, running `script` in each before its own code. */
    async watchWorkers(script = "") {
      workerScript = script;
      await send("Network.enable");
      await send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });
    },
    /** Evaluates in every live worker; workers that end meanwhile are skipped. */
    async evWorkers(expression) {
      const all = await Promise.all(
        [...workers].map((s) => Promise.race([send("Runtime.evaluate", { expression, returnByValue: true }, s), sleep(2000)])),
      );
      return all.map((r) => r?.result?.result?.value).filter((v) => v !== undefined);
    },
    async goto(url) {
      const loaded = waitForLoad();
      await send("Page.navigate", { url });
      await loaded;
      await sleep(250);
    },
    async viewport(width, height, { mobile = width < 768 } = {}) {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
      await send("Emulation.setTouchEmulationEnabled", { enabled: mobile });
    },
    async reducedMotion(on) {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: on ? "reduce" : "no-preference" }] });
    },
    async key(name, { shift = false } = {}) {
      const k = { key: name, ...KEYS[name] };
      const modifiers = shift ? 8 : 0;
      await send("Input.dispatchKeyEvent", { type: "keyDown", modifiers, ...k });
      await send("Input.dispatchKeyEvent", { type: "keyUp", modifiers, key: k.key, code: k.code, windowsVirtualKeyCode: k.windowsVirtualKeyCode });
      await sleep(40);
    },
    /** Real pointer click at the centre of the element matched by `selector`. */
    async click(selector) {
      // Only scroll when the element is off screen: scrolling a sticky
      // element "into view" would move the page and corrupt scroll tests.
      const box = await ev(`(()=>{const el=document.querySelector(${JSON.stringify(selector)}); if(!el) return null; let r=el.getBoundingClientRect(); if(r.top<0||r.bottom>innerHeight){el.scrollIntoView({block:"center",behavior:"instant"}); r=el.getBoundingClientRect()} return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
      if (!box) throw new Error(`click: no element for ${selector}`);
      for (const type of ["mouseMoved", "mousePressed", "mouseReleased"])
        await send("Input.dispatchMouseEvent", { type, x: box.x, y: box.y, button: "left", clickCount: 1 });
    },
    async screenshot(path, { full = false } = {}) {
      const params = { format: "png" };
      if (full) {
        const h = await ev("document.documentElement.scrollHeight");
        const w = await ev("innerWidth");
        Object.assign(params, { captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
      }
      const r = await send("Page.captureScreenshot", params);
      writeFileSync(path, Buffer.from(r.result.data, "base64"));
    },
    close() {
      ws.close();
      proc.kill();
    },
  };
}
