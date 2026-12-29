# SymbioMesh — Guía Rápida de Grabación (< 1 min 45 s) y Entrega en Devpost

> **Regla obligatoria de Devpost (Open Agentic Web Challenge):**
> - Idioma de entrega y video: **Inglés**.
> - Duración del video en YouTube: **menor a 2 minutos** (apunta a **1:35 – 1:45**).
> - Narración: **tu voz humana real** (NO voz generada por IA) y **sin música con copyright**.
> - Cierre oficial: **11 de enero de 2027, 11:00 AM (UTC-5)**.

---

## 1. Preparación antes de grabar (2 minutos)
1. Abre **Chrome** en ventana limpia a `1920×1080` (zoom 100%) con estas 3 pestañas:
   - Pestaña 1: `https://symbiomesh-plant.vercel.app/`
   - Pestaña 2: `https://symbiomesh-valorizer.vercel.app/`
   - Pestaña 3: `https://symbiomesh-freight.vercel.app/`
2. En la Pestaña 1 (`symbiomesh-plant.vercel.app`), baja a **AI model settings** y coloca tu clave gratuita de **Mozilla Otari** (o **OpenRouter** con modelo gratuito/barato) y pulsa **Save and start**.
   - *(Tip: nunca muestres tu API key sin ocultar al grabar).*
3. Ten listas en el portapapeles o bloc de notas estas 2 consultas exactas para pegar rápido:
   - **Prompt 1 (Cross-Site Read + Consent Card):**
     `Ask CircLab Valorizer Hub if 2,000 kg of our clear rPET trim flakes (97.5% purity, 0.4% moisture) qualify for pelletizing, and how much CO2e and payout it generates.`
   - **Prompt 2 (Cross-Site Quote + Origin-Isolated Dispatch Window):**
     `Ask VerdeHaul Green Freight to quote hauling 2,000 kg of rpet_flakes over 18 km, and open VerdeHaul's pickup dispatch window for 2027-01-15.`

---

## 2. Guion exacto por bloques (1 min 45 s)

### `[0:00 – 0:15]` Problema + Arquitectura (Pestaña 1 arriba)
- **En pantalla:** Muestra el encabezado de **AndesPack Byproduct Ledger** y los 4 lotes disponibles.
- **Voz:**
  > "Manufacturing SMEs discard tons of clean rPET, cardboard, and aluminum scrap every week because connecting plants, recyclers, and green carriers normally requires expensive closed B2B platforms. SymbioMesh solves this on the Open Agentic Web using three independent static websites—with zero backend."

### `[0:15 – 0:35]` Zero-Key Workbench + `<oaw-trust-inspector>` v2.0
- **En pantalla:** Baja al **Zero-Key Symbiosis Corridor Workbench**, haz clic en **Seal SHA-256 Dossier**, y baja un poco más para mostrar **`<oaw-trust-inspector>`** (con los hashes SHA-256 reales y `peer_policy: closed`).
- **Voz:**
  > "Even before adding an API key, judges can verify the three-node mass balance and seal a SHA-256 corridor dossier. Below, our reusable open-source Web Component, oaw-trust-inspector, computes live in-browser SHA-256 fingerprints of the manifest and network JSON, showing our closed peer allowlist and two-agent graph."

### `[0:35 – 1:05]` Colaboración entre sitios + Tarjeta de Consentimiento (Chat de AndesPack)
- **En pantalla:** Pega el **Prompt 1**. Cuando aparezca la **tarjeta amarilla de consentimiento** (`Contact CircLab Valorizer Hub`), haz pausa de 2 segundos para que se vea, pulsa **Allow**, y muestra la respuesta con **1,860 kg**, **$632.40 USD** y **3.5 t CO₂e** (más el registro en el audit log de `<oaw-trust-inspector>`).
- **Voz:**
  > "Watch what happens when I ask AndesPack to consult CircLab Valorizer Hub. Before any third-party request leaves the browser, the runtime shows a consent card—and our inspector logs the approval. CircLab's agent runs locally on my BYOK key, calls its deterministic LCA bridge, and returns 1,860 kilograms of recovered pellets, $632.40 payout, and 3.5 tons of avoided CO2e."

### `[1:05 – 1:30]` Ventana Aislada de Confirmación Irreversible (VerdeHaul)
- **En pantalla:** Pega el **Prompt 2**, aprueba la tarjeta de consentimiento de **VerdeHaul**, muestra la cotización (`EV-VAN-2500`, **$78.30**, **2.88 kg CO₂e**) y abre la **ventana propia de VerdeHaul** (`symbiomesh-freight.vercel.app`) para confirmar el despacho demo.
- **Voz:**
  > "Next, VerdeHaul selects an electric truck at $78.30 and just 2.88 kilograms of transport CO2e—leaving nearly 3.5 metric tons of net CO2e avoided. To dispatch the pickup, it opens VerdeHaul's own origin-isolated window so my email and dock address never touch the calling chat. Once confirmed, only the dispatch reference code and integrity fingerprint return."

### `[1:30 – 1:45]` Cierre + 100% Conformidad
- **En pantalla:** Muestra 5 segundos las pestañas de **CircLab** / **VerdeHaul** o el `README.md` en GitHub (`https://github.com/alexispaolo/symbiomesh`) con el `3/3 Stage 1 Conformance PASS`.
- **Voz:**
  > "All three nodes pass Cognizant's official Stage 1 conformance check with two-agent networks, closed peer policies, and zero hosting cost. Thank you for watching SymbioMesh."

---

## 3. Checklist final para llenar Devpost (`https://cognizant-agenticweb.devpost.com/`)
- [ ] **Project Name:** `SymbioMesh — Open Agentic Web Network for Industrial Symbiosis`
- [ ] **Site URL / Try it out (poner PRIMERO el nodo principal):** `https://symbiomesh-plant.vercel.app/`
- [ ] **Additional Links:**
  - `https://symbiomesh-valorizer.vercel.app/`
  - `https://symbiomesh-freight.vercel.app/`
  - `https://github.com/alexispaolo/symbiomesh`
- [ ] **Gallery Images (4 PNGs ya generados en `docs/screenshots/`):**
  1. `01_andespack_corridor_workbench.png`
  2. `02_oaw_trust_inspector_sha256.png`
  3. `03_circlab_valorizer_hub.png`
  4. `04_verdehaul_green_freight.png`
- [ ] **Project Story:** Copiar desde `DEVPOST_SUBMISSION_DRAFT.md`.
- [ ] **Demo Video URL:** Enlace público/no listado de YouTube (< 2 min).
- [ ] **Registrar entrega en el ledger local tras subirla:**
  ```cmd
  cd C:\Users\alexi\ai_capital_challenge
  python cli.py decide <proposal_id> approve --note "Enviado a Devpost con video YouTube"
  ```
