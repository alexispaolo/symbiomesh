// Live HTTPS production verification against Cognizant's official partner & judge conformance suites.
import { execFileSync } from "node:child_process";
import path from "node:path";

const ROOT = import.meta.dirname;
const REPO = path.resolve(ROOT, "../../artifacts/cognizant_agentic_web_repo");
const CHECK_PARTNER = path.join(REPO, "skills/agentify-website/scripts/check_partner.mjs");
const CHECK_SITE = path.join(REPO, "conformance/check_site.mjs");

const PROTO = "https://";
const SITES = [
  { name: "plant_ledger", host: "symbiomesh-plant.vercel.app", network: "andespack_byproduct_ledger" },
  { name: "valorizer_hub", host: "symbiomesh-valorizer.vercel.app", network: "circlab_valorizer_hub" },
  { name: "green_freight", host: "symbiomesh-freight.vercel.app", network: "verdehaul_green_freight" },
];

const arg = process.argv[2] || "partners";

if (arg === "partners") {
  let failures = 0;
  for (const target of SITES) {
    const netUrl = `${PROTO}${target.host}/${target.network}`;
    for (const caller of SITES) {
      const callerOrigin = `${PROTO}${caller.host}`;
      const cliArgs =
        caller.name === target.name
          ? [CHECK_PARTNER, netUrl]
          : [CHECK_PARTNER, netUrl, "--origin", callerOrigin];
      try {
        execFileSync(process.execPath, cliArgs, { encoding: "utf8", stdio: "pipe", timeout: 15000 });
        console.log(`PROD PARTNER OK: ${caller.name} -> ${target.name}`);
      } catch (err) {
        failures += 1;
        console.error(`PROD PARTNER FAIL: ${caller.name} -> ${target.name}\n${err.stdout || ""}\n${err.stderr || ""}`);
      }
    }
  }
  console.log(`PARTNER_FAILURES=${failures}`);
  process.exit(failures === 0 ? 0 : 1);
} else {
  const s = SITES.find((x) => x.name === arg);
  if (!s) {
    console.error(`Unknown target: ${arg}`);
    process.exit(2);
  }
  const url = `${PROTO}${s.host}/`;
  try {
    const out = execFileSync(process.execPath, [CHECK_SITE, url, "--scripted-only"], {
      encoding: "utf8",
      stdio: "pipe",
      timeout: 25000,
    });
    console.log(out);
  } catch (err) {
    console.log(err.stdout || "");
    console.error(err.stderr || err.message);
    process.exit(1);
  }
}
