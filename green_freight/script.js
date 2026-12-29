// VerdeHaul Green Freight & Compliance — Low-emission haulage & chain-of-custody controller.

export class App {
  static VEHICLES = [
    {
      id: "EV-VAN-2500",
      name: "e-Box 2.5t Electric Industrial Truck",
      propulsion: "100% Battery Electric (Hydro Grid)",
      maxPayloadKg: 2500,
      maxDistanceKm: 120,
      baseFeeUsd: 42.0,
      rateUsdPerKm: 1.35,
      co2KgPerKm: 0.08,
      supportedCategories: ["rpet_flakes", "kraft_board", "aluminum_scrap"],
      notes: "Zero tailpipe emissions; ideal for urban industrial park shuttles.",
    },
    {
      id: "BIO-TRUCK-7500",
      name: "B100 Biodiesel 7.5t Curtain-Sider",
      propulsion: "B100 Waste-Cooking-Oil Biodiesel",
      maxPayloadKg: 7500,
      maxDistanceKm: 280,
      baseFeeUsd: 68.0,
      rateUsdPerKm: 1.85,
      co2KgPerKm: 0.24,
      supportedCategories: ["rpet_flakes", "organic_biomass", "kraft_board", "aluminum_scrap"],
      notes: "Sealed liquid-catch floor for totes, super-sacks, and baled fiber.",
    },
    {
      id: "HYB-ROLL-15000",
      name: "Hybrid 15t Circular Bulk Hauler",
      propulsion: "Diesel-Electric Hybrid (HVO Ready)",
      maxPayloadKg: 15000,
      maxDistanceKm: 350,
      baseFeeUsd: 115.0,
      rateUsdPerKm: 2.4,
      co2KgPerKm: 0.42,
      supportedCategories: ["rpet_flakes", "organic_biomass", "kraft_board", "aluminum_scrap"],
      notes: "High-tonnage regional symbiosis corridor transfers with liftgate.",
    },
  ];

  static CATEGORIES = ["rpet_flakes", "organic_biomass", "kraft_board", "aluminum_scrap"];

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

  static calculateQuoteDeterministic(args) {
    const category = String(args.category || "");
    if (!App.CATEGORIES.includes(category)) {
      return { ok: false, field: "category", reason: `Unsupported non-hazardous cargo category '${category}'.` };
    }
    const weightKg = Number(args.weightKg);
    const distanceKm = Number(args.distanceKm);
    if (!Number.isFinite(weightKg) || weightKg < 100 || weightKg > 15000) {
      return { ok: false, field: "weightKg", reason: "Payload weight must be between 100 kg and 15,000 kg." };
    }
    if (!Number.isFinite(distanceKm) || distanceKm < 1 || distanceKm > 350) {
      return { ok: false, field: "distanceKm", reason: "Route distance must be between 1 km and 350 km." };
    }

    const candidates = App.VEHICLES.filter(
      (v) =>
        v.supportedCategories.includes(category) &&
        weightKg <= v.maxPayloadKg &&
        distanceKm <= v.maxDistanceKm
    );
    if (candidates.length === 0) {
      return {
        ok: false,
        field: "vehicle",
        reason: `No single VerdeHaul vehicle supports ${weightKg} kg of ${category} over ${distanceKm} km.`,
      };
    }

    // Prefer lowest transport CO2e, tie-break by lowest cost.
    candidates.sort((a, b) => a.co2KgPerKm - b.co2KgPerKm || a.baseFeeUsd - b.baseFeeUsd);
    const v = candidates[0];
    const complianceFeeUsd = 12.0;
    const distanceCostUsd = Number((distanceKm * v.rateUsdPerKm).toFixed(2));
    const totalCostUsd = Number((v.baseFeeUsd + distanceCostUsd + complianceFeeUsd).toFixed(2));
    const roundTripKm = Number((distanceKm * 2).toFixed(1));
    const transportCo2eKg = Number((roundTripKm * v.co2KgPerKm).toFixed(2));

    return {
      ok: true,
      vehicleId: v.id,
      vehicleName: v.name,
      propulsion: v.propulsion,
      category,
      weightKg,
      distanceKm,
      roundTripKm,
      baseFeeUsd: v.baseFeeUsd,
      distanceCostUsd,
      complianceManifestFeeUsd: complianceFeeUsd,
      totalFreightCostUsd: totalCostUsd,
      transportCo2eKg,
      complianceStandard: "Chain-of-Custody Non-Hazardous Manifest v2 (Demo)",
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
      companyName: getText("#fact-facility"),
      serviceArea: getText("#fact-location"),
      dispatchHours: getText("#fact-hours"),
      dispatchDesk: getText("#fact-contact"),
      policy: getText("#fact-policy"),
      partners: links,
    };
  }

  constructor() {
    this.latestQuote = null;
    this.latestDispatch = null;
    this.dispatchCount = 0;
  }

  getState() {
    const pageFacts =
      typeof document !== "undefined" && document.querySelector("#fact-facility")
        ? App.factsIn(document)
        : {
            companyName: "VerdeHaul Green Freight & Compliance",
            serviceArea: "Metropolitan Quito & Inter-Andean Industrial Corridor (up to 350 km)",
            dispatchHours: "Monday–Saturday 06:30–19:00",
            dispatchDesk: "dispatch@verdehaul.example",
            policy: "Non-hazardous circular loads only; simulated demo dispatch issues a reference code with no real truck or charge.",
            partners: {
              andespack: { label: "AndesPack Byproduct Ledger", href: "http://127.0.0.1:8101/" },
              circlab: { label: "CircLab Valorizer Hub", href: "http://localhost:8102/" },
            },
          };
    return {
      today: App.today(),
      vehicles: App.VEHICLES.map((v) => ({ ...v })),
      latestQuote: this.latestQuote ? { ...this.latestQuote } : null,
      latestDispatch: this.latestDispatch ? { ...this.latestDispatch } : null,
      pageFacts,
    };
  }

  checkDispatchRequest(args) {
    const quote = App.calculateQuoteDeterministic({
      category: args.category,
      weightKg: args.weightKg,
      distanceKm: args.distanceKm,
    });
    if (!quote.ok) return quote;
    const pickupDate = String(args.pickupDate || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(pickupDate)) {
      return { ok: false, field: "pickupDate", reason: "Pickup date must use YYYY-MM-DD format." };
    }
    if (args.expectedTotalUsd !== undefined && Math.abs(Number(args.expectedTotalUsd) - quote.totalFreightCostUsd) > 0.01) {
      return {
        ok: false,
        field: "expectedTotalUsd",
        reason: `Quote total changed (expected $${Number(args.expectedTotalUsd).toFixed(2)}, current $${quote.totalFreightCostUsd.toFixed(2)}). Recalculate quote first.`,
      };
    }
    return { ok: true, quote, pickupDate };
  }

  validateContactDetails(details) {
    const errors = {};
    const org = String(details.organization || "").trim();
    const email = String(details.email || "").trim();
    const originDock = String(details.originDock || "").trim();
    if (org.length < 2) errors.organization = "Enter the requesting organization name.";
    if (!email.includes("@") || email.length < 5) errors.email = "Enter a valid operations email address.";
    if (originDock.length < 3) errors.originDock = "Enter the pickup facility or dock address.";
    return errors;
  }

  bookDispatch(args) {
    const check = this.checkDispatchRequest(args);
    if (!check.ok) return check;
    const detailErrors = this.validateContactDetails({
      organization: args.organization,
      email: args.email,
      originDock: args.originDock,
    });
    const firstKey = Object.keys(detailErrors)[0];
    if (firstKey) {
      return { ok: false, field: firstKey, reason: detailErrors[firstKey] };
    }
    this.dispatchCount += 1;
    const code = `VH-DISP-${String(3000 + this.dispatchCount)}`;
    const createdAt = new Date().toISOString();
    const digestInput = `${code}|${check.pickupDate}|${check.quote.vehicleId}|${check.quote.weightKg}|${check.quote.distanceKm}|${check.quote.totalFreightCostUsd}|${createdAt}`;
    this.latestQuote = check.quote;
    this.latestDispatch = {
      dispatchCode: code,
      pickupDate: check.pickupDate,
      organization: String(args.organization).trim(),
      email: String(args.email).trim(),
      originDock: String(args.originDock).trim(),
      ...check.quote,
      receiptFingerprint: App.fastDigest(digestInput),
      simulated: true,
      createdAt,
    };
    this.render();
    return { ok: true, dispatch: { ...this.latestDispatch } };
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
    return `vh-fnv-${hex}`;
  }

  summaryLines(request) {
    const q = App.calculateQuoteDeterministic(request);
    if (!q.ok) return [q.reason];
    return [
      `Cargo: ${q.weightKg.toLocaleString()} kg of ${q.category} over ${q.distanceKm} km (round-trip ${q.roundTripKm} km)`,
      `Assigned Vehicle: ${q.vehicleName} (${q.propulsion})`,
      `Scheduled Pickup Date: ${request.pickupDate}`,
      `Total Freight Cost: $${q.totalFreightCostUsd.toFixed(2)} USD (Base $${q.baseFeeUsd.toFixed(2)} + Distance $${q.distanceCostUsd.toFixed(2)} + Manifest $${q.complianceManifestFeeUsd.toFixed(2)})`,
      `Transport Footprint: ${q.transportCo2eKg} kg CO2e · Demo chain-of-custody dispatch (no real payment or truck sent).`,
    ];
  }

  render() {
    if (typeof document === "undefined" || !document.querySelector("#fleet-grid")) return;
    const grid = document.querySelector("#fleet-grid");
    grid.innerHTML = App.VEHICLES.map(
      (v) => `
      <article class="lot-card">
        <div class="lot-head">
          <span class="lot-badge">${v.id}</span>
          <span class="lot-stock">Max ${v.maxPayloadKg.toLocaleString()} kg</span>
        </div>
        <h3>${v.name}</h3>
        <p class="lot-notes">${v.notes}</p>
        <dl class="lot-specs">
          <div><dt>Propulsion</dt><dd>${v.propulsion}</dd></div>
          <div><dt>Range Limit</dt><dd>${v.maxDistanceKm} km</dd></div>
          <div><dt>Base + Per-km</dt><dd>$${v.baseFeeUsd.toFixed(2)} + $${v.rateUsdPerKm.toFixed(2)}/km</dd></div>
          <div><dt>Transport CO2e</dt><dd>${v.co2KgPerKm} kg/km</dd></div>
        </dl>
        <p class="lot-meta"><strong>Allowed cargo:</strong> ${v.supportedCategories.join(", ")}</p>
      </article>`
    ).join("");

    const quoteEl = document.querySelector("#quote-preview");
    if (quoteEl) {
      if (!this.latestQuote) {
        quoteEl.innerHTML = `<p class="muted">Enter weight, distance, and category above to compute a green freight quote and transport CO2e.</p>`;
      } else {
        const q = this.latestQuote;
        quoteEl.innerHTML = `
          <div class="plan-totals">
            <span><strong>Vehicle:</strong> ${q.vehicleName}</span>
            <span><strong>Payload:</strong> ${q.weightKg.toLocaleString()} kg (${q.category})</span>
            <span><strong>Distance:</strong> ${q.distanceKm} km</span>
            <span><strong>Total Freight:</strong> $${q.totalFreightCostUsd.toFixed(2)} USD</span>
            <span><strong>Transport CO2e:</strong> ${q.transportCo2eKg} kg</span>
          </div>
        `;
      }
    }

    const dispEl = document.querySelector("#latest-dispatch");
    if (dispEl) {
      if (!this.latestDispatch) {
        dispEl.innerHTML = "";
      } else {
        const d = this.latestDispatch;
        dispEl.innerHTML = `
          <div class="receipt-card">
            <h4>Demo Chain-of-Custody Dispatch Issued — ${d.dispatchCode}</h4>
            <p><strong>Organization:</strong> ${d.organization} (${d.email}) · <strong>Origin Dock:</strong> ${d.originDock}</p>
            <p><strong>Pickup Date:</strong> ${d.pickupDate} · <strong>Vehicle:</strong> ${d.vehicleName} · <strong>Total Cost:</strong> $${d.totalFreightCostUsd.toFixed(2)} USD · <strong>Transport CO2e:</strong> ${d.transportCo2eKg} kg</p>
            <p class="muted">Integrity fingerprint: <code>${d.receiptFingerprint}</code> · Simulated in-tab dispatch only. No financial charge or physical truck dispatched.</p>
          </div>
        `;
      }
    }
  }

  bindForms() {
    if (typeof document === "undefined" || !document.querySelector("#dispatch-form")) return;
    const form = document.querySelector("#dispatch-form");
    const quoteBtn = document.querySelector("#btn-calc-quote");

    const readFormArgs = () => {
      const fd = new FormData(form);
      return {
        category: String(fd.get("category") || ""),
        weightKg: Number(fd.get("weightKg") || 0),
        distanceKm: Number(fd.get("distanceKm") || 0),
        pickupDate: String(fd.get("pickupDate") || ""),
        organization: String(fd.get("organization") || ""),
        email: String(fd.get("email") || ""),
        originDock: String(fd.get("originDock") || ""),
      };
    };

    if (quoteBtn) {
      quoteBtn.addEventListener("click", () => {
        const a = readFormArgs();
        const q = App.calculateQuoteDeterministic(a);
        if (q.ok) {
          this.latestQuote = q;
          this.render();
          this._showFeedback(`Quoted ${q.vehicleName}: $${q.totalFreightCostUsd.toFixed(2)} USD (${q.transportCo2eKg} kg CO2e).`, false);
        } else {
          this._showFeedback(q.reason, true);
        }
      });
    }

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const a = readFormArgs();
      const res = this.bookDispatch(a);
      if (res.ok) {
        this._showFeedback(`Dispatch ${res.dispatch.dispatchCode} logged.`, false);
      } else {
        this._showFeedback(res.reason, true);
      }
    });
  }

  _showFeedback(msg, isError) {
    const el = document.querySelector("#form-feedback");
    if (!el) return;
    el.textContent = msg;
    el.className = isError ? "feedback error" : "feedback ok";
  }
}

App.page = new App();
if (typeof document !== "undefined" && document.querySelector("#fleet-grid")) {
  App.page.render();
  App.page.bindForms();
}
