# `<oaw-trust-inspector>` v2.0 — Reusable Open Agentic Web Trust & SHA-256 Inspector

A zero-dependency, drop-in Web Component built for **Open Agentic Web (MVP Profile 0.3)** static websites.

## Capabilities
1. **Same-Origin Policy Enforcement:** Reads only the site's own `agent-manifest.json` and declared `.network.json` (zero unsolicited third-party network calls).
2. **In-Browser Web Crypto SHA-256 Pinning:** Computes live SHA-256 fingerprints of `agent-manifest.json` and `.network.json` so visitors and auditors can detect 1-byte tampering.
3. **2-Agent Topology & Tool Visibility:** Displays `front_man` → specialist agent graphs, `peer_policy`, `allowed_peers`, registered `website_*` tools, BYOK router, and action bridge path.
4. **Live Peer Consent Audit Log & JSON Receipt Export:** Captures every consent decision during the session and exports a structured `oaw-trust-receipt/v1` JSON receipt.

## Drop-in Usage
Copy `oaw-trust-inspector.js` into any static Open Agentic Web site and add:

```html
<script type="module" src="./oaw-trust-inspector.js"></script>
<oaw-trust-inspector manifest="./agent-manifest.json"></oaw-trust-inspector>
```

License: Apache-2.0
