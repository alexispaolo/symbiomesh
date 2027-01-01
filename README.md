# SymbioMesh — Open Agentic Web Network for Industrial Symbiosis

**SymbioMesh** is a 3-node interconnected **Open Agentic Web (MVP Profile 0.3)** network demonstrating how independent small and mid-sized industrial organizations can discover, evaluate, and coordinate circular material exchanges **directly in the browser**—with zero centralized marketplace platform, zero server-side agent runtime, and full visitor control over LLM providers and keys (BYOK).

---

## Why Industrial Symbiosis Needs the Open Agentic Web

Manufacturing SMEs discard valuable non-hazardous secondary streams (rPET thermoforming trim, food-processing biomass, kraft board offcuts, clean aluminum scrap) because connecting a generator plant, a certified valorizer, and a low-emission hauler normally requires expensive closed B2B SaaS marketplaces.

With **SymbioMesh**, each organization publishes a plain static website (`HTML + CSS + JS + JSON`) exposing its own grounded `website_*` tools and an isolated 2-agent Neuro SAN network:

## Live Production HTTPS Network (Verified 100% Stage 1 Conformance PASS)

| Node | Live HTTPS Origin | Agent Network URL | Agents (2-Agent Graph) | Bridge Capabilities Shared |
|---|---|---|---|---|
| **1. `plant_ledger/`** | `https://symbiomesh-plant.vercel.app/` | `https://symbiomesh-plant.vercel.app/andespack_byproduct_ledger` | `andespack_assistant` + `andespack_reservations` | Public read (`get_plant_state`) |
| **2. `valorizer_hub/`** | `https://symbiomesh-valorizer.vercel.app/` | `https://symbiomesh-valorizer.vercel.app/circlab_valorizer_hub` | `circlab_assistant` + `circlab_agreements` | Public read + deterministic ISO/IPCC LCA estimator (`get_valorizer_state`, `evaluate_batch`) |
| **3. `green_freight/`** | `https://symbiomesh-freight.vercel.app/` | `https://symbiomesh-freight.vercel.app/verdehaul_green_freight` | `verdehaul_assistant` + `verdehaul_dispatches` | Public read + route quote + **origin-isolated cross-site dispatch window** (`dispatch_pickup`) |

- **Official Conformance (`conformance/check_site.mjs`):** **3/3 PASS** (`S1`, `S2 HTTPS`, `M1–M5`, `L1`, `N1–N12`, `F1`, `R1`, `P1`, `P3`, `P5`, `P6` — 0 warnings, 0 failures).
- **Cross-Origin Partner Bridge (`check_partner.mjs`):** **9/9 directed pairs PASS** across all 3 origins.

### End-to-End Circular Economics Example (Grounded Deterministic Math)
Diverting **2,000 kg of Clear rPET Trim Flakes (97.5% purity)** across the 18 km industrial corridor:
- **AndesPack:** Avoids **$360.00 USD** in landfill tipping fees.
- **CircLab:** Recovers **1,860 kg** of food-grade rPET pellets (93% yield), estimates **$632.40 USD** payout, and avoids **3,500 kg (3.5 t) CO₂e**.
- **VerdeHaul:** Assigns electric truck `EV-VAN-2500` at **$78.30 USD** total freight cost and only **2.88 kg CO₂e** round-trip transport footprint (**net +3,497.12 kg CO₂e saved**).

---

## Reusable Community Tool: `<oaw-trust-inspector>` v2.0

Included under [`tools/peer-trust-inspector/`](tools/peer-trust-inspector/) (Apache-2.0) is a **zero-dependency drop-in Web Component** for any Open Agentic Web static website:

```html
<script type="module" src="./oaw-trust-inspector.js"></script>
<oaw-trust-inspector manifest="./agent-manifest.json"></oaw-trust-inspector>
```

It reads only the site's same-origin `agent-manifest.json` and `.network.json` (zero unsolicited third-party traffic), computes live **Web Crypto SHA-256 artifact fingerprints**, transparently displays the 2-agent topology, `peer_policy`, allowlisted peer origins, registered `website_*` tools, BYOK key isolation, and exports a JSON `oaw-trust-receipt/v1` with the live consent audit log.

## Zero-Key Symbiosis Corridor Workbench
`plant_ledger/` includes a deterministic **Zero-Key Corridor Simulator** with a live 3-node SVG mass-balance diagram (`AndesPack → CircLab → VerdeHaul`), one-click allocation loading, and Web Crypto **SHA-256 Corridor Dossier** sealing so judges can verify the full circular economics before plugging in an LLM key.

---

## Screenshots (Captured Live from Production HTTPS)

| Zero-Key Corridor Workbench + SHA-256 Dossier | `<oaw-trust-inspector>` v2.0 (Live Web Crypto SHA-256) |
|---|---|
| ![AndesPack Corridor Workbench](docs/screenshots/01_andespack_corridor_workbench.png) | ![OAW Trust Inspector](docs/screenshots/02_oaw_trust_inspector_sha256.png) |

| CircLab Valorizer Hub (LCA & Staged Offer) | VerdeHaul Green Freight (Electric Fleet & Quote) |
|---|---|
| ![CircLab Valorizer Hub](docs/screenshots/03_circlab_valorizer_hub.png) | ![VerdeHaul Green Freight](docs/screenshots/04_verdehaul_green_freight.png) |

## Local Verification & Conformance (Node.js 22+)

```bash
# 1. Run deterministic business-logic & 2-agent contract tests
node --test symbiomesh.test.mjs

# 2. Verify all 9 partner-to-partner CORS/bridge checks + Stage 1 published files
node verify_symbiomesh.mjs

# 3. Run Cognizant's official conformance check in real headless Chrome on each node
node check_one_browser.mjs plant_ledger
node check_one_browser.mjs valorizer_hub
node check_one_browser.mjs green_freight
```

## Production HTTPS Deployment (Static Hosting)

```bash
node build_deployment.mjs ./deploy_out \
  --plant https://<plant-domain> \
  --valorizer https://<valorizer-domain> \
  --freight https://<freight-domain>
```

Generates 3 ready-to-publish static roots with rewritten HTTPS partner URLs, exact `allowed_peers`, `_headers` (Cloudflare Pages / Netlify), and `vercel.json` (Vercel) for CORS and sandbox-worker CSP.

## License
Apache-2.0

---

### Commercial Starter Kit & Custom Circular / B2B Prototypes
Want the packaged 3-origin Open Agentic Web starter kit or a custom zero-backend rPET / RFQ calculator built in 48 hours? Explore **[SIXELA Kits](https://sixela-kits.vercel.app)** and 50 live prototypes at **[SIXELA Labs Demos](https://sixela-demos.vercel.app)**.
