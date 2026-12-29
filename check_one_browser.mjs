import { execFileSync, spawn } from "node:child_process";
import path from "node:path";

const ROOT = import.meta.dirname;
const REPO = path.resolve(ROOT, "../../artifacts/cognizant_agentic_web_repo");
const SERVE = path.join(REPO, "skills/agentify-website/scripts/serve_site.mjs");
const CHECK = path.join(REPO, "conformance/check_site.mjs");

const targetName = process.argv[2] || "plant_ledger";
const SITES = [
  { name: "plant_ledger", host: "127.0.0.1", port: 8101, origin: "http://127.0.0.1:8101" },
  { name: "valorizer_hub", host: "localhost", port: 8102, origin: "http://localhost:8102" },
  { name: "green_freight", host: "::1", port: 8103, origin: "http://[::1]:8103" },
];
const target = SITES.find((s) => s.name === targetName);
if (!target) throw new Error(`Unknown site: ${targetName}`);

async function waitUp(url) {
  for (let i = 0; i < 25; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await new Promise((res) => setTimeout(res, 150));
  }
  throw new Error(`Timeout waiting for ${url}`);
}

const procs = SITES.map((s) =>
  spawn(process.execPath, [SERVE, path.join(ROOT, s.name), "--host", s.host, "--port", String(s.port)], {
    stdio: "ignore",
  })
);

try {
  for (const s of SITES) await waitUp(`${s.origin}/agent-manifest.json`);
  const out = execFileSync(process.execPath, [CHECK, `${target.origin}/`, "--scripted-only", "--local-site"], {
    encoding: "utf8",
    stdio: "pipe",
    timeout: 18000,
  });
  console.log(out);
} catch (err) {
  console.log(err.stdout || "");
  console.error(err.stderr || err.message);
  process.exitCode = 1;
} finally {
  for (const p of procs) {
    try {
      p.kill();
    } catch {}
  }
}
