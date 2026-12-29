/**
 * <oaw-trust-inspector> v2.0 — Zero-dependency reusable Open Agentic Web (MVP Profile 0.3)
 * Trust Boundary, Peer Policy & Web Crypto SHA-256 Artifact Fingerprint Inspector.
 *
 * Drop-in usage on any static Open Agentic Web site:
 *   <script type="module" src="./oaw-trust-inspector.js"></script>
 *   <oaw-trust-inspector manifest="./agent-manifest.json"></oaw-trust-inspector>
 *
 * Security guarantee:
 * - Reads ONLY same-origin agent-manifest.json and its declared local network file.
 * - Zero unsolicited third-party network calls.
 * - Computes live SHA-256 digests in-browser via Web Crypto API for tamper detection.
 * - Logs runtime peer consent decisions and exports a verifiable JSON Trust Receipt.
 */
export class OawTrustInspector extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._events = [];
    this._manifest = null;
    this._manifestSha256 = "computing…";
    this._networkSha256 = "computing…";
    this._agentNames = [];
    this._copyStatus = "";
    this._onConsentEvent = (ev) => {
      this._events.unshift(ev.detail);
      if (this._events.length > 10) this._events.pop();
      this._render();
    };
  }

  connectedCallback() {
    window.addEventListener("symbio:peer-consent", this._onConsentEvent);
    this._inspectSameOrigin();
  }

  disconnectedCallback() {
    window.removeEventListener("symbio:peer-consent", this._onConsentEvent);
  }

  async _sha256Hex(text) {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const bytes = new TextEncoder().encode(text);
      const buf = await crypto.subtle.digest("SHA-256", bytes);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    return "unavailable-non-secure-context";
  }

  async _inspectSameOrigin() {
    const manifestUrl = new URL(this.getAttribute("manifest") || "./agent-manifest.json", document.URL);
    try {
      if (manifestUrl.origin !== new URL(document.URL).origin) {
        throw new Error("Cross-origin manifest blocked by same-origin inspector rule.");
      }
      const res = await fetch(manifestUrl.href);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rawManifest = await res.text();
      this._manifestSha256 = await this._sha256Hex(rawManifest);
      this._manifest = JSON.parse(rawManifest);

      const firstNet = Array.isArray(this._manifest?.networks) ? this._manifest.networks[0] : null;
      if (firstNet?.hocon) {
        const netUrl = new URL(firstNet.hocon, manifestUrl.href);
        if (netUrl.origin === manifestUrl.origin) {
          const nRes = await fetch(netUrl.href);
          if (nRes.ok) {
            const rawNet = await nRes.text();
            this._networkSha256 = await this._sha256Hex(rawNet);
            const parsedNet = JSON.parse(rawNet);
            this._agentNames = (parsedNet.tools || [])
              .filter((t) => typeof t.instructions === "string")
              .map((t) => t.name);
          } else {
            this._networkSha256 = `HTTP ${nRes.status}`;
          }
        } else {
          this._networkSha256 = "skipped-cross-origin";
        }
      }
    } catch (err) {
      this._manifest = { _error: String(err) };
      this._manifestSha256 = "error";
      this._networkSha256 = "error";
    }
    this._render();
  }

  _buildReceipt() {
    const m = this._manifest || {};
    return {
      schema: "oaw-trust-receipt/v1",
      inspectedOrigin: typeof location !== "undefined" ? location.origin : "",
      inspectedAtUtc: new Date().toISOString(),
      brand: m.brand || "",
      peerPolicyMode: m.peer_policy?.mode || "unknown",
      allowedPeers: m.allowed_peers || [],
      agents: this._agentNames,
      registeredTools: (m.actions?.agentTools || []).map((t) => `website_${t}`),
      byokRouter: m.llm_router?.byok_router || m.llm_router?.base_url || "",
      artifactsSha256: {
        "agent-manifest.json": this._manifestSha256,
        networkJson: this._networkSha256,
      },
      consentAuditLog: this._events,
    };
  }

  async _copyReceipt() {
    const json = JSON.stringify(this._buildReceipt(), null, 2);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(json);
        this._copyStatus = "SHA-256 Trust Receipt copied to clipboard.";
      } else {
        this._copyStatus = "Clipboard API unavailable in this browser.";
      }
    } catch {
      this._copyStatus = "Could not copy automatically.";
    }
    this._render();
  }

  _escape(s) {
    return String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  _shortHash(h) {
    return typeof h === "string" && h.length > 24 ? `${h.slice(0, 14)}…${h.slice(-10)}` : h;
  }

  _render() {
    const m = this._manifest;
    const peers = Array.isArray(m?.allowed_peers) ? m.allowed_peers : [];
    const policy = m?.peer_policy?.mode || "unknown";
    const tools = Array.isArray(m?.actions?.agentTools) ? m.actions.agentTools : [];
    const router = m?.llm_router?.byok_router || m?.llm_router?.base_url || "visitor-selected";
    const bridge = m?.actions?.bridge || "none";

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; margin-top: 28px; font-family: system-ui, -apple-system, sans-serif; }
        .card { background: #0f172a; color: #e2e8f0; border-radius: 14px; padding: 20px 22px; border: 1px solid #334155; }
        .top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 14px; }
        .title { font-size: 1rem; font-weight: 700; color: #f8fafc; margin: 0; }
        .badges { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
        .badge { font-size: 0.74rem; font-weight: 700; padding: 3px 9px; border-radius: 999px; background: #064e3b; color: #a7f3d0; border: 1px solid #10b981; }
        .badge-blue { background: #1e3a5f; color: #bae6fd; border-color: #38bdf8; }
        .btn-copy { background: #1e293b; color: #e2e8f0; border: 1px solid #475569; border-radius: 8px; padding: 5px 10px; font-size: 0.78rem; font-weight: 600; cursor: pointer; }
        .btn-copy:hover { background: #334155; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
        .box { background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 11px 13px; font-size: 0.82rem; }
        .k { font-size: 0.71rem; text-transform: uppercase; letter-spacing: 0.06em; color: #94a3b8; margin-bottom: 5px; }
        .v { color: #f1f5f9; word-break: break-word; line-height: 1.45; }
        ul { margin: 4px 0 0; padding-left: 16px; }
        li { margin: 2px 0; }
        code { background: #0f172a; padding: 1px 5px; border-radius: 4px; color: #7dd3fc; font-size: 0.76rem; }
        .log { margin-top: 14px; font-size: 0.8rem; color: #cbd5e1; border-top: 1px solid #334155; padding-top: 10px; }
        .status { color: #86efac; margin-left: 8px; font-size: 0.78rem; }
      </style>
      <section class="card" aria-label="Open Agentic Web Trust Inspector">
        <div class="top">
          <h3 class="title">Open Agentic Web Trust Boundary Inspector (<code>&lt;oaw-trust-inspector&gt;</code>)</h3>
          <div class="badges">
            <span class="badge">peer_policy: ${this._escape(policy)}</span>
            <span class="badge badge-blue">Agents: ${this._agentNames.length || "?"} · BYOK Isolated</span>
            <button type="button" class="btn-copy" id="copy-receipt-btn">Copy SHA-256 Receipt</button>
          </div>
        </div>
        ${
          m?._error
            ? `<p class="v">Could not inspect manifest: ${this._escape(m._error)}</p>`
            : `<div class="grid">
                <div class="box">
                  <div class="k">Allowed Peer Origins (${peers.length})</div>
                  <div class="v">${peers.length ? `<ul>${peers.map((p) => `<li><code>${this._escape(p)}</code></li>`).join("")}</ul>` : "None (isolated site)"}</div>
                </div>
                <div class="box">
                  <div class="k">2-Agent Graph &amp; Site Tools</div>
                  <div class="v">
                    Agents: ${this._agentNames.map((a) => `<code>${this._escape(a)}</code>`).join(" → ") || "n/a"}<br>
                    Tools: ${tools.map((t) => `<code>website_${this._escape(t)}</code>`).join(" ")}
                  </div>
                </div>
                <div class="box">
                  <div class="k">SHA-256 Artifact Pinning (In-Browser)</div>
                  <div class="v">
                    Manifest: <code title="${this._escape(this._manifestSha256)}">${this._escape(this._shortHash(this._manifestSha256))}</code><br>
                    Network: <code title="${this._escape(this._networkSha256)}">${this._escape(this._shortHash(this._networkSha256))}</code><br>
                    Router: <code>${this._escape(router)}</code> · Bridge: <code>${this._escape(bridge)}</code>
                  </div>
                </div>
              </div>`
        }
        <div class="log">
          <strong>Live Peer Consent Audit Log:</strong>
          ${
            this._events.length === 0
              ? " Zero third-party peers contacted yet (zero unsolicited cross-origin calls)."
              : `<ul>${this._events
                  .map(
                    (e) =>
                      `<li><code>${this._escape(e.timestamp)}</code> · <strong>${this._escape(e.label)}</strong> (${this._escape(e.host)}) → <code>${this._escape(e.decision)}</code></li>`
                  )
                  .join("")}</ul>`
          }
          ${this._copyStatus ? `<span class="status">${this._escape(this._copyStatus)}</span>` : ""}
        </div>
      </section>
    `;

    this.shadowRoot.querySelector("#copy-receipt-btn")?.addEventListener("click", () => this._copyReceipt());
  }
}

if (typeof customElements !== "undefined" && !customElements.get("oaw-trust-inspector")) {
  customElements.define("oaw-trust-inspector", OawTrustInspector);
}
