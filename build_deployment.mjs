// Build production HTTPS deployment bundles for all 3 SymbioMesh sites.
// Usage: node build_deployment.mjs <output-dir> --plant <https-origin> --valorizer <https-origin> --freight <https-origin>
import { execFileSync } from "node:child_process";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const REPO_ROOT = path.resolve(import.meta.dirname, "../../artifacts/cognizant_agentic_web_repo");
const BUILDER = path.join(REPO_ROOT, "skills/agentify-website/scripts/build_network.mjs");

function parseArgs(argv) {
  const out = { dest: null, plant: null, valorizer: null, freight: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--plant") out.plant = argv[++i];
    else if (a === "--valorizer") out.valorizer = argv[++i];
    else if (a === "--freight") out.freight = argv[++i];
    else if (!out.dest) out.dest = a;
  }
  return out;
}

function deploymentHeaders(network) {
  const publicFiles = [
    "/agent-manifest.json",
    `/${network}.network.json`,
    "/links.json",
    "/agent-mcp.json",
    "/.well-known/nsdeploy.json",
    "/.well-known/nsdeploy-agent.json",
  ];
  return (
    publicFiles.map((file) => `${file}\n  Access-Control-Allow-Origin: *\n`).join("") +
    "/runtime/sandbox-worker.js\n" +
    "  Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'\n"
  );
}

function vercelConfig(network) {
  const publicFiles = [
    "/agent-manifest.json",
    `/${network}.network.json`,
    "/links.json",
    "/agent-mcp.json",
    "/.well-known/nsdeploy.json",
    "/.well-known/nsdeploy-agent.json",
  ];
  return JSON.stringify(
    {
      headers: [
        ...publicFiles.map((source) => ({
          source,
          headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
        })),
        {
          source: "/runtime/sandbox-worker.js",
          headers: [
            {
              key: "Content-Security-Policy",
              value: "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'",
            },
          ],
        },
      ],
    },
    null,
    2
  );
}

const args = parseArgs(process.argv.slice(2));
if (!args.dest || !args.plant || !args.valorizer || !args.freight) {
  console.error(
    "Usage: node build_deployment.mjs <output-dir> --plant https://... --valorizer https://... --freight https://..."
  );
  process.exit(2);
}

const cleanOrigin = (u) => new URL(u.includes("://") ? u : `https://${u}`).origin;
const sites = [
  {
    folder: "plant_ledger",
    network: "andespack_byproduct_ledger",
    local: "http://127.0.0.1:8101",
    origin: cleanOrigin(args.plant),
    bridgeFiles: ["bridge-actions.js"],
  },
  {
    folder: "valorizer_hub",
    network: "circlab_valorizer_hub",
    local: "http://localhost:8102",
    origin: cleanOrigin(args.valorizer),
    bridgeFiles: ["bridge-actions.js"],
  },
  {
    folder: "green_freight",
    network: "verdehaul_green_freight",
    local: "http://[::1]:8103",
    origin: cleanOrigin(args.freight),
    bridgeFiles: ["bridge-actions.js", "dispatch-window.js"],
  },
];

const sharedFiles = [
  "chat-follow.js",
  "favicon.svg",
  "links.json",
  "oaw-trust-inspector.js",
  "runtime",
  "site-actions.js",
  "site.js",
  "styles.css",
];

const outputRoot = path.resolve(args.dest);
await mkdir(outputRoot, { recursive: true });

for (const site of sites) {
  const source = path.join(import.meta.dirname, site.folder);
  const target = path.join(outputRoot, site.folder);
  await rm(target, { recursive: true, force: true });
  await mkdir(path.join(target, "bridge"), { recursive: true });

  const hocon = `${site.network}.hocon`;
  const manifest = "agent-manifest.json";
  const rewriteFiles = ["index.html", "script.js", manifest, hocon, ...site.bridgeFiles.map((f) => `bridge/${f}`)];

  await Promise.all([
    ...sharedFiles.map((f) => cp(path.join(source, f), path.join(target, f), { recursive: true })),
    ...rewriteFiles.map(async (file) => {
      let contents = await readFile(path.join(source, file), "utf8");
      for (const peer of sites) {
        contents = contents.replaceAll(peer.local, peer.origin);
      }
      await writeFile(path.join(target, file), contents, "utf8");
    }),
  ]);

  execFileSync(process.execPath, [BUILDER, path.join(target, hocon), "--manifest", path.join(target, manifest)], {
    stdio: "inherit",
  });
  await rm(path.join(target, hocon));
  await writeFile(path.join(target, "_headers"), deploymentHeaders(site.network), "utf8");
  await writeFile(path.join(target, "vercel.json"), vercelConfig(site.network), "utf8");
}

console.log(`SymbioMesh production bundles ready in ${outputRoot}`);
