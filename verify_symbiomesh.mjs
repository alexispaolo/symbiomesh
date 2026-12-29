// End-to-end local verification harness for SymbioMesh:
// 1. Boots all 3 sites via Cognizant's official serve_site.mjs (CORS + headers)
// 2. Runs check_partner.mjs across all 3 sites and all 6 directed partner pairs
// 3. Runs conformance/check_site.mjs --scripted-only (files + headless Chrome) on all 3 sites
import { execFileSync, spawn } from "node:child_process";
import path from "node:path";

const ROOT = import.meta.dirname;
const REPO = path.resolve(ROOT, "../../artifacts/cognizant_agentic_web_repo");
const SERVE = path.join(REPO, "skills/agentify-website/scripts/serve_site.mjs");
const CHECK_PARTNER = path.join(REPO, "skills/agentify-website/scripts/check_partner.mjs");
const CHECK_SITE = path.join(REPO, "conformance/check_site.mjs");

const SITES = [
  { name: "plant_ledger", host: "127.0.0.1", port: 8101, origin: "http://127.0.0.1:8101", network: "andespack_byproduct_ledger" },
  { name: "valorizer_hub", host: "localhost", port: 8102, origin: "http://localhost:8102", network: "circlab_valorizer_hub" },
  { name: "green_freight", host: "::1", port: 8103, origin: "http://[::1]:8103", network: "verdehaul_green_freight" },
];

async function waitUp(url, retries = 25) {
  for (let i = 0; i < retries; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await new Promise((res) => setTimeout(res, 200));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

const procs = [];
try {
  for (const s of SITES) {
    const p = spawn(process.execPath, [SERVE, path.join(ROOT, s.name), "--host", s.host, "--port", String(s.port)], {
      stdio: "ignore",
    });
    procs.push(p);
  }
  for (const s of SITES) {
    await waitUp(`${s.origin}/agent-manifest.json`);
  }
  console.log("ALL 3 SERVERS ONLINE");

  // 1. Check partners (all 6 directed pairs + self)
  let partnerFailures = 0;
  for (const target of SITES) {
    const netUrl = `${target.origin}/${target.network}`;
    for (const caller of SITES) {
      const args = caller.name === target.name
        ? [CHECK_PARTNER, netUrl]
        : [CHECK_PARTNER, netUrl, "--origin", caller.origin];
      try {
        execFileSync(process.execPath, args, { encoding: "utf8", stdio: "pipe" });
        console.log(`PARTNER OK: ${caller.name} -> ${target.name}`);
      } catch (err) {
        partnerFailures += 1;
        console.error(`PARTNER FAIL: ${caller.name} -> ${target.name}\n${err.stdout || ""}\n${err.stderr || ""}`);
      }
    }
  }

  // 2. Run official judge conformance check (files-only first, fast)
  const mode = process.argv.includes("--full") ? "--scripted-only" : "--files-only";
  let confFailures = 0;
  for (const s of SITES) {
    console.log(`\n=== CONFORMANCE (${mode}): ${s.name} (${s.origin}/) ===`);
    try {
      const out = execFileSync(process.execPath, [CHECK_SITE, `${s.origin}/`, mode], {
        encoding: "utf8",
        stdio: "pipe",
        timeout: 60000,
      });
      console.log(out.trim());
    } catch (err) {
      confFailures += 1;
      console.error(`CONFORMANCE FAILED (${s.name}):\n${err.stdout || ""}\n${err.stderr || ""}`);
    }
  }

  console.log(`\nSUMMARY: partnerFailures=${partnerFailures}, confFailures=${confFailures}`);
  process.exitCode = partnerFailures + confFailures === 0 ? 0 : 1;
} finally {
  for (const p of procs) {
    try {
      p.kill();
    } catch {}
  }
}
