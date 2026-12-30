// Drives a real headless Chrome over its debugging socket, using only what Node ships with.
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
};

export const chromeBin = [
  process.env.CHROME_BIN,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium-browser",
  "/usr/bin/chromium",
].find((p) => p && fs.existsSync(p));

export async function serve(dir) {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "") || "index.html";
    const file = path.join(dir, rel);
    if (!file.startsWith(dir) || !fs.existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

export async function openChrome() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "book-chrome-"));
  const proc = spawn(
    chromeBin,
    ["--headless=new", "--disable-gpu", "--no-sandbox", "--no-first-run", "--remote-debugging-port=0", `--user-data-dir=${profile}`],
    { stdio: ["ignore", "ignore", "pipe"] }
  );
  const address = await new Promise((resolve, reject) => {
    let log = "";
    proc.stderr.on("data", (d) => {
      log += d;
      const found = log.match(/DevTools listening on (ws:\S+)/);
      if (found) resolve(found[1]);
    });
    proc.on("exit", () => reject(new Error(`Chrome stopped early: ${log}`)));
  });
  const socket = new WebSocket(address);
  await new Promise((done, fail) => {
    socket.onopen = done;
    socket.onerror = fail;
  });

  let nextId = 0;
  const waiting = new Map();
  const listeners = [];
  socket.onmessage = ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id) {
      const { resolve, reject } = waiting.get(msg.id);
      waiting.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    } else {
      listeners.forEach((fn) => fn(msg));
    }
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      waiting.set(++nextId, { resolve, reject });
      socket.send(JSON.stringify({ id: nextId, method, params, sessionId }));
    });

  /** Opens a page. `before` is a script that runs ahead of the page's own. */
  async function open(url, { width = 1280, height = 900, calm = false, before = "" } = {}) {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    const problems = [];
    listeners.push((msg) => {
      if (msg.sessionId !== sessionId) return;
      if (msg.method === "Runtime.exceptionThrown") problems.push(msg.params.exceptionDetails.exception?.description);
      if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type)) {
        problems.push(msg.params.args.map((a) => a.value).join(" "));
      }
      if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") problems.push(msg.params.entry.text);
    });
    await call("Runtime.enable");
    await call("Log.enable");
    await call("Page.enable");
    await call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await call("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: calm ? "reduce" : "no-preference" }],
    });
    if (before) await call("Page.addScriptToEvaluateOnNewDocument", { source: before });

    const page = {
      problems,
      call,
      async run(expression) {
        const out = await call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
        if (out.exceptionDetails) throw new Error(out.exceptionDetails.exception?.description);
        return out.result.value;
      },
      async key(key, { times = 1, shift = false, hold = 0 } = {}) {
        const code = { " ": "Space" }[key] || key;
        const keyCode = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, " ": 32, Enter: 13, Tab: 9 }[key];
        const event = { key, code, windowsVirtualKeyCode: keyCode, modifiers: shift ? 8 : 0 };
        if (key === " " || key === "Enter") event.text = key === " " ? " " : "\r";
        for (let i = 0; i < times; i++) {
          await call("Input.dispatchKeyEvent", { type: "keyDown", ...event });
          if (hold) await sleep(hold);
          await call("Input.dispatchKeyEvent", { type: "keyUp", ...event, text: undefined });
        }
      },
      /** Drags across an element. Points are fractions of its width and height. */
      async drag(selector, from, to, { release = true } = {}) {
        await page.run(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({ block: "center" })`);
        const box = await page.run(
          `(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()`
        );
        const at = ([fx, fy]) => ({ x: box[0] + fx * box[2], y: box[1] + fy * box[3], button: "left", clickCount: 1 });
        await call("Input.dispatchMouseEvent", { type: "mousePressed", ...at(from) });
        for (let i = 1; i <= 5; i++) {
          const mix = (a, b) => a + ((b - a) * i) / 5;
          await call("Input.dispatchMouseEvent", { type: "mouseMoved", ...at([mix(from[0], to[0]), mix(from[1], to[1])]), buttons: 1 });
        }
        if (release) await call("Input.dispatchMouseEvent", { type: "mouseReleased", ...at(to) });
      },
      async screenshot(file, { full = false } = {}) {
        const { data } = await call("Page.captureScreenshot", { format: "png", captureBeyondViewport: full });
        fs.writeFileSync(file, Buffer.from(data, "base64"));
      },
      close: () => send("Target.closeTarget", { targetId }),
    };
    const loaded = new Promise((done) => listeners.push((m) => m.sessionId === sessionId && m.method === "Page.loadEventFired" && done()));
    await call("Page.navigate", { url });
    await loaded;
    await sleep(150);
    return page;
  }

  return {
    open,
    async close() {
      const gone = new Promise((done) => proc.once("exit", done));
      await send("Browser.close").catch(() => {});
      await gone;
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}
