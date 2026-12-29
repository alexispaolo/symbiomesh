# Devpost Submission Draft — Open Agentic Web Challenge

## Project Title
**SymbioMesh — Open Agentic Web Network for Industrial Symbiosis**

## Tagline (max 200 chars)
Three independent static websites with 2-agent browser networks that connect factory byproducts, LCA valorizers, and green freight—zero central platform, BYOK, plus a reusable `<oaw-trust-inspector>`.

---

## Live URLs & Repository (Ready to Paste into Devpost)
- **Primary Live Demo URL (Try it out / Site URL):** `https://symbiomesh-plant.vercel.app/`
- **Partner Node 2 (CircLab Valorizer Hub):** `https://symbiomesh-valorizer.vercel.app/`
- **Partner Node 3 (VerdeHaul Green Freight):** `https://symbiomesh-freight.vercel.app/`
- **Public GitHub Repository (Apache-2.0):** `https://github.com/alexispaolo/symbiomesh`

## Inspiration
Small and mid-sized industrial manufacturers discard high-purity secondary streams (clear rPET thermoforming trim, food-processing biomass, virgin kraft board offcuts, 5052 aluminum scrap) because connecting a generator plant, a certified valorizer, and a low-emission carrier typically requires closed B2B SaaS platforms with high fees and lock-in.

The **Open Agentic Web (MVP Profile 0.3)** makes a radically better model possible: every independent company publishes a static HTML/CSS/JS/JSON website with a portable multi-agent network that runs directly inside the visitor's browser, using the visitor's own LLM key (BYOK), with explicit consent cards and origin-isolated confirmation windows.

## What it does
**SymbioMesh** interconnects three separate, CORS-enabled static websites representing the real actors of an industrial symbiosis corridor:

1. **AndesPack Industrial Plant — Byproduct Ledger** (`andespack_byproduct_ledger`)
   - Exposes live non-hazardous byproduct lots, purity/moisture specs, landfill disposal avoidance, transfer allocation planning, and version-guarded demo reservations.
   - **2-agent graph:** `andespack_assistant` (front coordinator & partner caller) + `andespack_reservations` (specialist isolating irreversible reservation actions).
2. **CircLab Valorizer Hub — Material Intake & LCA Estimator** (`circlab_valorizer_hub`)
   - Shares its deterministic ISO/IPCC-based material compatibility, recovery yield, payout, and avoided CO₂e calculator (`evaluate_batch`) with both visitors and partner agents via `bridge/action-bridge.html`.
   - **2-agent graph:** `circlab_assistant` + `circlab_agreements`.
3. **VerdeHaul Green Freight & Compliance** (`verdehaul_green_freight`)
   - Calculates lowest-emission vehicle routing (electric truck vs. B100 biodiesel vs. hybrid), total freight cost, and round-trip transport CO₂e.
   - Exposes an **origin-isolated cross-site confirmation window** (`bridge/dispatch-window.js` → `dispatch_pickup`) so visitors starting on AndesPack or CircLab can dispatch a green pickup without ever passing their contact or dock details through the calling chat.
   - **2-agent graph:** `verdehaul_assistant` + `verdehaul_dispatches`.

### Grounded Circular Economics Example (2,000 kg Clear rPET Trim, 18 km Corridor)
- **AndesPack:** Avoids **$360.00 USD** in landfill tipping fees.
- **CircLab:** Recovers **1,860 kg** food-grade rPET pellets (93% yield), estimates **$632.40 USD** payout, avoids **3,500 kg (3.5 t) CO₂e**.
- **VerdeHaul:** Assigns electric truck `EV-VAN-2500` at **$78.30 USD** freight cost and **2.88 kg CO₂e** round-trip emissions (**net +3,497.12 kg CO₂e saved**).

### Reusable Community Tool (Open Source, Apache-2.0): `<oaw-trust-inspector>` v2.0
We built and embedded **`<oaw-trust-inspector>`** (`tools/peer-trust-inspector/oaw-trust-inspector.js`), a zero-dependency drop-in Web Component that any Open Agentic Web site can add in two lines of HTML. It reads only same-origin `agent-manifest.json` and its declared `.network.json` (zero unsolicited external calls), computes **live in-browser Web Crypto SHA-256 artifact fingerprints** to detect 1-byte tampering, displays the 2-agent topology, `peer_policy`, `allowed_peers`, registered `website_*` tools, BYOK router isolation, and exports a structured JSON Trust Receipt (`oaw-trust-receipt/v1`) with the live peer consent audit log.

### Zero-Key Symbiosis Corridor Workbench (Instant Verification Without an API Key)
On `AndesPack Byproduct Ledger`, any visitor or judge can test the full 3-node circular mass balance **without entering an API key**: selecting a byproduct lot, mass, and corridor distance renders a live 3-node SVG flow (`AndesPack → CircLab → VerdeHaul`), computes deterministic landfill savings, valorizer payout, electric freight cost, and net CO₂e avoided (`+$914.10 USD` and `+3,497.12 kg CO₂e` for 2,000 kg rPET), loads the allocation directly into the plan, and seals a **SHA-256 Corridor Dossier**. All three nodes also attach tamper-evident integrity fingerprints to every demo reservation, intake agreement, and freight dispatch.

---

## How we built it
- Pure static web stack (**HTML, CSS, ES Modules, Neuro SAN HOCON/JSON**), zero backend servers, zero publisher-paid LLM calls.
- Followed the **Worldwide Agentic Web MVP Profile 0.3** specification and official `agentify-website` tooling (`build_network.mjs`, `serve_site.mjs`, `check_partner.mjs`).
- Verified every node with **Node.js deterministic unit tests** (`node --test symbiomesh.test.mjs`) and Cognizant's official **Stage 1 Conformance Suite (`conformance/check_site.mjs`)** across files, CORS, headless Chrome execution, 2-agent delegation, partner consent gating, and BYOK key isolation (**100% PASS across all 3 sites**).

---

## YouTube Demo Video Script (Target: ~1 min 45 sec — Human Voice, No Copyright Music)

- **[0:00–0:15] Hook (Screen: AndesPack Byproduct Ledger):**
  "Factories throw away tons of clean rPET, cardboard, and aluminum scrap every week because connecting plants, recyclers, and green carriers requires expensive closed platforms. SymbioMesh solves this on the Open Agentic Web using three plain static websites—with zero backend."
- **[0:15–0:35] Architecture & Trust Inspector (Screen: Scroll to `<oaw-trust-inspector>` + AI settings):**
  "Each site runs a two-agent Neuro SAN network right inside the visitor's browser using their own API key. Down here is our reusable open-source Web Component, `<oaw-trust-inspector>`: it lets any visitor verify the closed peer allowlist, registered tools, and confirm zero third-party calls happen without consent."
- **[0:35–1:05] Cross-Site Agent Collaboration (Screen: Chat on AndesPack):**
  "Watch what happens when I ask AndesPack to check our 2,000 kg of rPET flakes with CircLab Valorizer Hub. Before contacting CircLab, the browser shows a consent card—and our trust inspector logs my approval. CircLab's agent runs locally on my key, queries its deterministic LCA bridge, and returns 1,860 kg recovered pellets, $632.40 payout, and 3.5 tons of CO2e avoided."
- **[1:05–1:30] Origin-Isolated Irreversible Action (Screen: VerdeHaul quote + dispatch window):**
  "Next, I ask VerdeHaul Green Freight to quote and dispatch the 18-kilometer pickup. It selects an electric truck at $78.30 and just 2.88 kg transport CO2e, then opens VerdeHaul's own origin-isolated confirmation window so my email and dock address never touch the calling chat. Once confirmed, only the dispatch reference code returns."
- **[1:30–1:45] Conformance & Close (Screen: Terminal showing 100% PASS on `check_site.mjs` + GitHub repo):**
  "All three sites pass Cognizant's official conformance suite with two-agent networks, closed peer policies, and full BYOK isolation—deployable anywhere for zero dollars. Thanks for watching SymbioMesh."
