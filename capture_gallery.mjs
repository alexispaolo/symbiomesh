// Capture HD 1440x900 gallery screenshots of all 3 live HTTPS SymbioMesh nodes via Chrome CDP.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import os from "node:os";

const ROOT = import.meta.dirname;
const OUT_DIR = path.join(ROOT, "docs", "screenshots");
mkdirSync(OUT_DIR, { recursive: true });

const CHROME_CANDIDATES = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  path.join(process.env.LOCALAPPDATA || "", "Google\\Chrome\\Application\\chrome.exe"),
];
const CHROME = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!CHROME) throw new Error("Chrome executable not found.");

const PORT = 9337;
const USER_DATA = path.join(os.tmpdir(), `symbio_shot_${Date.now()}`);
const PROTO = "https://";

async function waitDebugger(retries = 40) {
  for (let i = 0; i < retries; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      if (r.ok) {
        const list = await r.json();
        const page = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await new Promise((res) => setTimeout(res, 150));
  }
  throw new Error("Chrome CDP did not become ready.");
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
}

const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${USER_DATA}`,
    "--window-size=1440,960",
    "about:blank",
  ],
  { stdio: "ignore" }
);

const saved = [];
try {
  const wsUrl = await waitDebugger();
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  const cdp = new CDP(ws);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 920,
    deviceScaleFactor: 1,
    mobile: false,
  });

  async function goto(url) {
    await cdp.send("Page.navigate", { url });
    await new Promise((r) => setTimeout(r, 2600));
  }

  async function evalJs(expression) {
    return cdp.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  }

  async function snap(filename) {
    const info = await evalJs(`JSON.stringify({
      title: document.title,
      url: location.href,
      scrollY: Math.round(window.scrollY),
      scrollH: document.documentElement.scrollHeight,
      hasSimSvg: !!document.querySelector('.corridor-svg'),
      hasDossierSha: (document.querySelector('#sim-dossier-out')?.textContent || '').slice(0, 60),
      inspectorText: (document.querySelector('oaw-trust-inspector')?.shadowRoot?.textContent || '').replace(/\\s+/g,' ').slice(0, 140)
    })`);
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
    const full = path.join(OUT_DIR, filename);
    writeFileSync(full, Buffer.from(data, "base64"));
    saved.push(filename);
    console.log("CAPTURED:", filename, info?.result?.value);
  }

  // 1. AndesPack Plant Ledger — Zero-Key Corridor Workbench + SHA-256 Dossier
  await goto(`${PROTO}symbiomesh-plant.vercel.app/`);
  await evalJs(`
    document.querySelector('#sim-hash-btn')?.click();
    const el = document.querySelector('#sim-heading');
    if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 24);
  `);
  await new Promise((r) => setTimeout(r, 800));
  await snap("01_andespack_corridor_workbench.png");

  // 2. <oaw-trust-inspector> v2.0 + BYOK Assistant panel on AndesPack
  await evalJs(`
    window.scrollTo(0, document.documentElement.scrollHeight - 920);
  `);
  await new Promise((r) => setTimeout(r, 600));
  await snap("02_oaw_trust_inspector_sha256.png");

  // 3. CircLab Valorizer Hub — Certified Lines + Staged Offer
  await goto(`${PROTO}symbiomesh-valorizer.vercel.app/`);
  await evalJs(`
    document.querySelector('#eval-form button[type="submit"]')?.click();
    const el = document.querySelector('#calc-heading');
    if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 24);
  `);
  await new Promise((r) => setTimeout(r, 700));
  await snap("03_circlab_valorizer_hub.png");

  // 4. VerdeHaul Green Freight — Fleet + Calculated Electric Truck Quote
  await goto(`${PROTO}symbiomesh-freight.vercel.app/`);
  await evalJs(`
    document.querySelector('#btn-calc-quote')?.click();
    const el = document.querySelector('#fleet-heading');
    if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 24);
  `);
  await new Promise((r) => setTimeout(r, 700));
  await snap("04_verdehaul_green_freight.png");

  ws.close();
  console.log("ALL_SCREENSHOTS_OK:", saved.join(", "));
} finally {
  try {
    chrome.kill();
  } catch {}
}
