// CircLab Valorizer Hub — Material Intake & LCA Estimator business logic & UI controller.

export class App {
  static LINES = [
    {
      category: "rpet_flakes",
      lineId: "LINE-RPET-A",
      name: "Food-Grade rPET Pelletizing Line",
      minPurityPct: 95.0,
      maxMoisturePct: 1.5,
      weeklyCapacityKg: 12000,
      yieldPct: 93.0,
      payoutUsdPerKg: 0.34,
      co2eSavedKgPerKg: 1.75,
      outputProduct: "rPET extrusion pellets (IV 0.78)",
      standard: "ISO 14040 / EFSA Recycled PET screening",
    },
    {
      category: "organic_biomass",
      lineId: "LINE-BIO-B",
      name: "Anaerobic Biogas & Biochar Digester",
      minPurityPct: 90.0,
      maxMoisturePct: 65.0,
      weeklyCapacityKg: 25000,
      yieldPct: 84.0,
      payoutUsdPerKg: 0.05,
      co2eSavedKgPerKg: 0.62,
      outputProduct: "Biomethane + agricultural biochar",
      standard: "IPCC Waste Diversion Factor (Methane Avoidance)",
    },
    {
      category: "kraft_board",
      lineId: "LINE-KRAFT-C",
      name: "Closed-Loop Kraft Fiber Repulping",
      minPurityPct: 94.0,
      maxMoisturePct: 12.0,
      weeklyCapacityKg: 15000,
      yieldPct: 89.0,
      payoutUsdPerKg: 0.14,
      co2eSavedKgPerKg: 0.95,
      outputProduct: "Secondary corrugated linerboard pulp",
      standard: "ISO 14044 Paper Circularity Factor",
    },
    {
      category: "aluminum_scrap",
      lineId: "LINE-ALU-D",
      name: "Secondary Aluminum 5xxx Induction Remelt",
      minPurityPct: 97.5,
      maxMoisturePct: 0.5,
      weeklyCapacityKg: 6000,
      yieldPct: 96.5,
      payoutUsdPerKg: 1.48,
      co2eSavedKgPerKg: 8.4,
      outputProduct: "Recast 5052 aluminum billets",
      standard: "IAI Secondary Aluminum LCA (95% energy reduction)",
    },
  ];

  static today() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const hh = String(now.getHours()).padStart(2, "0");
    const mi = String(now.getMinutes()).padStart(2, "0");
    return {
      date: `${yyyy}-${mm}-${dd}`,
      time: `${hh}:${mi}`,
      weekday: now.toLocaleDateString("en-US", { weekday: "long" }),
    };
  }

  static categories() {
    return App.LINES.map((l) => l.category);
  }

  static lineByCategory(category) {
    return App.LINES.find((l) => l.category === category) || null;
  }

  static evaluateBatchDeterministic(args) {
    const line = App.lineByCategory(args.category);
    if (!line) {
      return { ok: false, field: "category", reason: `Unsupported material category '${args.category}'.` };
    }
    const kg = Number(args.kg);
    const purityPct = Number(args.purityPct);
    const moisturePct = Number(args.moisturePct ?? 0);
    if (!Number.isFinite(kg) || kg < 100 || kg > 50000) {
      return { ok: false, field: "kg", reason: "Batch mass must be between 100 kg and 50,000 kg." };
    }
    if (!Number.isFinite(purityPct) || purityPct < 0 || purityPct > 100) {
      return { ok: false, field: "purityPct", reason: "Purity must be between 0% and 100%." };
    }
    if (!Number.isFinite(moisturePct) || moisturePct < 0 || moisturePct > 100) {
      return { ok: false, field: "moisturePct", reason: "Moisture must be between 0% and 100%." };
    }

    const rejections = [];
    if (purityPct < line.minPurityPct) {
      rejections.push(`Purity ${purityPct}% is below minimum threshold ${line.minPurityPct}%.`);
    }
    if (moisturePct > line.maxMoisturePct) {
      rejections.push(`Moisture ${moisturePct}% exceeds maximum threshold ${line.maxMoisturePct}%.`);
    }
    if (kg > line.weeklyCapacityKg) {
      rejections.push(`Batch ${kg} kg exceeds weekly line capacity of ${line.weeklyCapacityKg} kg.`);
    }

    const qualified = rejections.length === 0;
    const recoveredKg = Number((kg * (line.yieldPct / 100)).toFixed(1));
    const netPayoutUsd = qualified ? Number((recoveredKg * line.payoutUsdPerKg).toFixed(2)) : 0;
    const co2eAvoidedKg = qualified ? Number((kg * line.co2eSavedKgPerKg).toFixed(1)) : 0;

    return {
      ok: true,
      qualified,
      rejections,
      lineId: line.lineId,
      lineName: line.name,
      category: line.category,
      inputKg: kg,
      purityPct,
      moisturePct,
      yieldPct: line.yieldPct,
      recoveredOutputKg: recoveredKg,
      outputProduct: line.outputProduct,
      payoutUsdPerRecoveredKg: line.payoutUsdPerKg,
      estimatedNetPayoutUsd: netPayoutUsd,
      co2eAvoidedKg,
      co2eAvoidedTons: Number((co2eAvoidedKg / 1000).toFixed(3)),
      lcaStandard: line.standard,
    };
  }

  static factsIn(doc) {
    const getText = (sel) => doc.querySelector(sel)?.textContent?.trim() || "";
    const links = {};
    for (const a of doc.querySelectorAll("[data-partner-link]")) {
      links[a.getAttribute("data-partner-link")] = {
        label: a.textContent.trim(),
        href: a.href,
      };
    }
    return {
      facilityName: getText("#fact-facility"),
      location: getText("#fact-location"),
      intakeHours: getText("#fact-hours"),
      intakeContact: getText("#fact-contact"),
      policy: getText("#fact-policy"),
      partners: links,
    };
  }

  constructor() {
    this.stagedOffer = null;
    this.version = 0;
    this.latestAgreement = null;
    this.agreementCount = 0;
  }

  getState() {
    const pageFacts =
      typeof document !== "undefined"
        ? App.factsIn(document)
        : {
            facilityName: "CircLab Valorizer Hub — Material Recovery Park",
            location: "Eco-Industrial Zone Sur, Quito",
            intakeHours: "Monday–Friday 08:00–18:00",
            intakeContact: "intake-lab@circlab.example",
            policy: "Accepts certified non-hazardous streams only; demo agreement holds a simulated quote with no wire transfer.",
            partners: {
              andespack: { label: "AndesPack Byproduct Ledger", href: "http://127.0.0.1:8101/" },
              verdehaul: { label: "VerdeHaul Green Freight", href: "http://[::1]:8103/" },
            },
          };
    return {
      today: App.today(),
      processingLines: App.LINES.map((l) => ({ ...l })),
      stagedOffer: this.stagedOffer ? { ...this.stagedOffer, version: this.version } : null,
      version: this.version,
      latestAgreement: this.latestAgreement ? { ...this.latestAgreement } : null,
      pageFacts,
    };
  }

  stageOffer(args) {
    const evalRes = App.evaluateBatchDeterministic(args);
    if (!evalRes.ok) return evalRes;
    if (!evalRes.qualified) {
      return {
        ok: false,
        field: "qualification",
        reason: `Batch does not qualify for ${evalRes.lineName}: ${evalRes.rejections.join(" ")}`,
      };
    }
    this.version += 1;
    this.stagedOffer = { ...evalRes, version: this.version };
    this.render();
    return { ok: true, stagedOffer: { ...this.stagedOffer } };
  }

  checkAgreement(args) {
    if (!this.stagedOffer) {
      return { ok: false, field: "stagedOffer", reason: "No qualified batch offer is staged yet. Stage an intake offer first." };
    }
    if (args.expectedVersion !== this.version) {
      return {
        ok: false,
        field: "expectedVersion",
        reason: `The staged offer changed (expected version ${args.expectedVersion}, current version ${this.version}). Read current state first.`,
      };
    }
    const supplier = String(args.supplierOrganization || "").trim();
    if (supplier.length < 2) {
      return { ok: false, field: "supplierOrganization", reason: "Provide the supplying plant or organization name." };
    }
    const deliveryDate = String(args.targetDeliveryDate || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate)) {
      return { ok: false, field: "targetDeliveryDate", reason: "Delivery date must use YYYY-MM-DD format." };
    }
    return {
      ok: true,
      supplierOrganization: supplier,
      targetDeliveryDate: deliveryDate,
      offer: { ...this.stagedOffer },
    };
  }

  lockAgreement(args) {
    const check = this.checkAgreement(args);
    if (!check.ok) return check;
    this.agreementCount += 1;
    const code = `CIRC-INT-${String(2000 + this.agreementCount)}`;
    const lockedAt = new Date().toISOString();
    const digestInput = `${code}|${check.supplierOrganization}|${check.targetDeliveryDate}|${check.offer.lineId}|${check.offer.inputKg}|${check.offer.estimatedNetPayoutUsd}|${lockedAt}`;
    this.latestAgreement = {
      agreementCode: code,
      supplierOrganization: check.supplierOrganization,
      targetDeliveryDate: check.targetDeliveryDate,
      ...check.offer,
      receiptFingerprint: App.fastDigest(digestInput),
      simulated: true,
      lockedAt,
    };
    this.stagedOffer = null;
    this.version += 1;
    this.render();
    return { ok: true, agreement: { ...this.latestAgreement } };
  }

  static fastDigest(input) {
    let h1 = 0xdeadbeef ^ input.length;
    let h2 = 0x41c6ce57 ^ input.length;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    const hex = (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, "0");
    return `circ-fnv-${hex}`;
  }

  render() {
    if (typeof document === "undefined") return;
    const grid = document.querySelector("#lines-grid");
    if (grid) {
      grid.innerHTML = App.LINES.map(
        (l) => `
        <article class="lot-card">
          <div class="lot-head">
            <span class="lot-badge">${l.lineId}</span>
            <span class="lot-stock">${l.weeklyCapacityKg.toLocaleString()} kg/wk</span>
          </div>
          <h3>${l.name}</h3>
          <p class="lot-notes"><strong>Output:</strong> ${l.outputProduct}</p>
          <dl class="lot-specs">
            <div><dt>Min Purity</dt><dd>${l.minPurityPct}%</dd></div>
            <div><dt>Max Moisture</dt><dd>${l.maxMoisturePct}%</dd></div>
            <div><dt>Recovery Yield</dt><dd>${l.yieldPct}%</dd></div>
            <div><dt>Net Payout</dt><dd>$${l.payoutUsdPerKg.toFixed(2)}/kg out</dd></div>
            <div><dt>CO2e Avoided</dt><dd>${l.co2eSavedKgPerKg} kg/kg</dd></div>
            <div><dt>Category Key</dt><dd><code>${l.category}</code></dd></div>
          </dl>
          <p class="lot-meta">${l.standard}</p>
        </article>`
      ).join("");
    }

    const stagedEl = document.querySelector("#staged-offer");
    if (stagedEl) {
      if (!this.stagedOffer) {
        stagedEl.innerHTML = `<p class="muted">No batch staged yet. Use the LCA Estimator above or ask the assistant below.</p>`;
      } else {
        const s = this.stagedOffer;
        stagedEl.innerHTML = `
          <div class="plan-totals">
            <span><strong>Line:</strong> ${s.lineName}</span>
            <span><strong>Input:</strong> ${s.inputKg.toLocaleString()} kg (${s.purityPct}% purity)</span>
            <span><strong>Recovered Output:</strong> ${s.recoveredOutputKg.toLocaleString()} kg</span>
            <span><strong>Est. Payout:</strong> $${s.estimatedNetPayoutUsd.toFixed(2)} USD</span>
            <span><strong>CO2e Avoided:</strong> ${s.co2eAvoidedKg.toLocaleString()} kg (${s.co2eAvoidedTons} t)</span>
            <span><strong>Version:</strong> v${this.version}</span>
          </div>
        `;
      }
    }

    const agrEl = document.querySelector("#latest-agreement");
    if (agrEl) {
      if (!this.latestAgreement) {
        agrEl.innerHTML = "";
      } else {
        const a = this.latestAgreement;
        agrEl.innerHTML = `
          <div class="receipt-card">
            <h4>Demo Intake Agreement Locked — ${a.agreementCode}</h4>
            <p><strong>Supplier:</strong> ${a.supplierOrganization} · <strong>Target Delivery:</strong> ${a.targetDeliveryDate}</p>
            <p><strong>Stream:</strong> ${a.lineName} (${a.inputKg.toLocaleString()} kg) · <strong>Est. Payout:</strong> $${a.estimatedNetPayoutUsd.toFixed(2)} USD · <strong>CO2e Avoided:</strong> ${a.co2eAvoidedTons} t CO2e</p>
            <p class="muted">Integrity fingerprint: <code>${a.receiptFingerprint}</code> · Simulated in-tab intake agreement only. No funds transferred.</p>
          </div>
        `;
      }
    }
  }

  bindForms() {
    if (typeof document === "undefined") return;
    const evalForm = document.querySelector("#eval-form");
    if (evalForm) {
      evalForm.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const fd = new FormData(evalForm);
        const res = this.stageOffer({
          category: String(fd.get("category") || ""),
          kg: Number(fd.get("kg") || 0),
          purityPct: Number(fd.get("purityPct") || 0),
          moisturePct: Number(fd.get("moisturePct") || 0),
        });
        this._showFeedback(
          res.ok
            ? `Batch qualified & staged (v${this.version}): $${res.stagedOffer.estimatedNetPayoutUsd.toFixed(2)} USD payout, ${res.stagedOffer.co2eAvoidedTons} t CO2e avoided.`
            : res.reason,
          !res.ok
        );
      });
    }
    const lockForm = document.querySelector("#lock-form");
    if (lockForm) {
      lockForm.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const fd = new FormData(lockForm);
        const res = this.lockAgreement({
          supplierOrganization: String(fd.get("supplierOrganization") || ""),
          targetDeliveryDate: String(fd.get("targetDeliveryDate") || ""),
          expectedVersion: this.version,
        });
        if (res.ok) {
          lockForm.reset();
          this._showFeedback(`Intake agreement ${res.agreement.agreementCode} locked.`, false);
        } else {
          this._showFeedback(res.reason, true);
        }
      });
    }
  }

  _showFeedback(msg, isError) {
    const el = document.querySelector("#form-feedback");
    if (!el) return;
    el.textContent = msg;
    el.className = isError ? "feedback error" : "feedback ok";
  }
}

App.page = new App();
if (typeof document !== "undefined") {
  App.page.render();
  App.page.bindForms();
}
