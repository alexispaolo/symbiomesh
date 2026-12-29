// AndesPack Industrial Plant — Byproduct Ledger business logic & UI controller.
// Shared single source of truth for page buttons/forms AND website_* agent actions.

export class App {
  static LOTS = [
    {
      id: "LOT-RPET-01",
      name: "Clear rPET Thermoforming Trim Flakes",
      category: "rpet_flakes",
      availableKg: 4200,
      minTransferKg: 250,
      purityPct: 97.5,
      moisturePct: 0.4,
      unitPriceUsdPerKg: 0.0,
      landfillAvoidedUsdPerKg: 0.18,
      packaging: "1,000 kg woven FIBC super-sacks",
      dock: "North Gate B (Forklift Assisted)",
      nonHazardous: true,
      notes: "Food-grade mono-layer PET skeletal trim, optically sorted, no PVC labels.",
    },
    {
      id: "LOT-BIOM-02",
      name: "Fruit & Grain Processing Biomass",
      category: "organic_biomass",
      availableKg: 6800,
      minTransferKg: 500,
      purityPct: 95.0,
      moisturePct: 42.0,
      unitPriceUsdPerKg: 0.0,
      landfillAvoidedUsdPerKg: 0.11,
      packaging: "Sealed 800 kg HDPE tipping totes",
      dock: "South Bay C (Bulk Washdown)",
      nonHazardous: true,
      notes: "High-carbohydrate spent fruit pulp & oat husks; ideal for anaerobic biogas or biochar.",
    },
    {
      id: "LOT-CARD-03",
      name: "Baled Kraft Corrugated Board Offcuts",
      category: "kraft_board",
      availableKg: 3100,
      minTransferKg: 300,
      purityPct: 98.2,
      moisturePct: 5.5,
      unitPriceUsdPerKg: 0.04,
      landfillAvoidedUsdPerKg: 0.09,
      packaging: "500 kg wire-tied mill bales",
      dock: "North Gate B (Forklift Assisted)",
      nonHazardous: true,
      notes: "Unprinted virgin kraft board die-cuttings, dry indoor storage.",
    },
    {
      id: "LOT-ALUM-04",
      name: "Clean 5052 Aluminum Stamping Scrap",
      category: "aluminum_scrap",
      availableKg: 1450,
      minTransferKg: 100,
      purityPct: 99.1,
      moisturePct: 0.1,
      unitPriceUsdPerKg: 0.95,
      landfillAvoidedUsdPerKg: 0.24,
      packaging: "Steel half-ton scrap hoppers",
      dock: "East Yard A (Crane / Forklift)",
      nonHazardous: true,
      notes: "Single-alloy 5052 sheet punchings, oil-free dry stamping line.",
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

  static lotById(id) {
    return App.LOTS.find((l) => l.id === id) || null;
  }

  static catalogIds() {
    return App.LOTS.map((l) => l.id);
  }

  static catalogState() {
    return App.LOTS.map((lot) => ({ ...lot }));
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
      dockHours: getText("#fact-hours"),
      dockContact: getText("#fact-contact"),
      transferPolicy: getText("#fact-policy"),
      distanceToCircLabKm: 18,
      partners: links,
    };
  }

  constructor() {
    this.allocations = new Map();
    this.version = 0;
    this.latestReservation = null;
    this.reservationCount = 0;
    this.stock = new Map(App.LOTS.map((l) => [l.id, l.availableKg]));
  }

  catalogIds() {
    return App.catalogIds();
  }

  _buildAllocationSummary() {
    const items = [];
    let totalKg = 0;
    let totalMaterialCostUsd = 0;
    let totalLandfillSavingsUsd = 0;
    for (const [id, kg] of this.allocations.entries()) {
      if (kg <= 0) continue;
      const lot = App.lotById(id);
      if (!lot) continue;
      const lineCost = Number((kg * lot.unitPriceUsdPerKg).toFixed(2));
      const lineSavings = Number((kg * lot.landfillAvoidedUsdPerKg).toFixed(2));
      totalKg += kg;
      totalMaterialCostUsd += lineCost;
      totalLandfillSavingsUsd += lineSavings;
      items.push({
        id: lot.id,
        name: lot.name,
        category: lot.category,
        kg,
        purityPct: lot.purityPct,
        unitPriceUsdPerKg: lot.unitPriceUsdPerKg,
        lineCostUsd: lineCost,
        landfillAvoidedUsd: lineSavings,
        dock: lot.dock,
      });
    }
    return {
      version: this.version,
      items,
      totalKg,
      totalMaterialCostUsd: Number(totalMaterialCostUsd.toFixed(2)),
      totalLandfillSavingsUsd: Number(totalLandfillSavingsUsd.toFixed(2)),
    };
  }

  getState() {
    const lots = App.LOTS.map((lot) => ({
      ...lot,
      remainingKg: this.stock.get(lot.id) ?? lot.availableKg,
    }));
    const pageFacts =
      typeof document !== "undefined"
        ? App.factsIn(document)
        : {
            facilityName: "AndesPack Industrial Plant — Sector Norte",
            location: "Industrial Park Kilometro 12, Quito",
            dockHours: "Monday–Saturday 07:00–17:00",
            dockContact: "symbiosis-dock@andespack.example",
            transferPolicy: "Non-hazardous industrial byproducts only; demo reservation holds stock in this tab with no payment.",
            distanceToCircLabKm: 18,
            partners: {
              circlab: { label: "CircLab Valorizer Hub", href: "http://localhost:8102/" },
              verdehaul: { label: "VerdeHaul Green Freight", href: "http://[::1]:8103/" },
            },
          };
    return {
      today: App.today(),
      lots,
      allocationPlan: this._buildAllocationSummary(),
      latestReservation: this.latestReservation ? { ...this.latestReservation } : null,
      pageFacts,
    };
  }

  allocateLot(id, kg) {
    const lot = App.lotById(id);
    if (!lot) {
      return { ok: false, field: "id", reason: `Unknown byproduct lot '${id}'.` };
    }
    if (!Number.isInteger(kg) || kg <= 0) {
      return { ok: false, field: "kg", reason: "Kilograms to allocate must be a positive whole number." };
    }
    const current = this.allocations.get(id) || 0;
    const nextKg = current + kg;
    const remaining = this.stock.get(id) ?? 0;
    if (nextKg > remaining) {
      return {
        ok: false,
        field: "kg",
        reason: `Only ${remaining} kg of ${lot.name} (${lot.id}) remain available.`,
      };
    }
    if (nextKg < lot.minTransferKg) {
      return {
        ok: false,
        field: "kg",
        reason: `Minimum transfer quantity for ${lot.id} is ${lot.minTransferKg} kg.`,
      };
    }
    this.allocations.set(id, nextKg);
    this.version += 1;
    this.render();
    return { ok: true, allocationPlan: this._buildAllocationSummary() };
  }

  setAllocationQuantities(items) {
    if (!Array.isArray(items) || items.length === 0) {
      return { ok: false, field: "items", reason: "Provide at least one lot allocation update." };
    }
    const staged = new Map(this.allocations);
    for (const entry of items) {
      const lot = App.lotById(entry.id);
      if (!lot) {
        return { ok: false, field: "id", reason: `Unknown byproduct lot '${entry.id}'.` };
      }
      if (!Number.isInteger(entry.kg) || entry.kg < 0) {
        return { ok: false, field: "kg", reason: `Kilograms for ${lot.id} must be an integer >= 0.` };
      }
      const remaining = this.stock.get(lot.id) ?? 0;
      if (entry.kg > remaining) {
        return { ok: false, field: "kg", reason: `Only ${remaining} kg of ${lot.id} remain available.` };
      }
      if (entry.kg > 0 && entry.kg < lot.minTransferKg) {
        return {
          ok: false,
          field: "kg",
          reason: `Minimum transfer for ${lot.id} is ${lot.minTransferKg} kg (or 0 to remove).`,
        };
      }
      if (entry.kg === 0) {
        staged.delete(lot.id);
      } else {
        staged.set(lot.id, entry.kg);
      }
    }
    this.allocations = staged;
    this.version += 1;
    this.render();
    return { ok: true, allocationPlan: this._buildAllocationSummary() };
  }

  checkReservation(args) {
    const plan = this._buildAllocationSummary();
    if (plan.items.length === 0) {
      return { ok: false, field: "allocationPlan", reason: "Your transfer allocation plan is empty. Allocate at least one lot first." };
    }
    if (args.expectedVersion !== this.version) {
      return {
        ok: false,
        field: "expectedVersion",
        reason: `The allocation plan changed (expected version ${args.expectedVersion}, current version ${this.version}). Read the current state before reserving.`,
      };
    }
    const org = String(args.receiverOrganization || "").trim();
    if (org.length < 2) {
      return { ok: false, field: "receiverOrganization", reason: "Please provide the receiving company or organization name." };
    }
    const contact = String(args.contactEmail || "").trim();
    if (!contact.includes("@") || contact.length < 5) {
      return { ok: false, field: "contactEmail", reason: "Please provide a valid receiver contact email." };
    }
    const pickupDate = String(args.pickupDate || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(pickupDate)) {
      return { ok: false, field: "pickupDate", reason: "Pickup date must use YYYY-MM-DD format." };
    }
    for (const line of plan.items) {
      const rem = this.stock.get(line.id) ?? 0;
      if (line.kg > rem) {
        return { ok: false, field: "kg", reason: `Stock changed: only ${rem} kg left for ${line.id}.` };
      }
    }
    return {
      ok: true,
      organization: org,
      contactEmail: contact,
      pickupDate,
      items: plan.items,
      totalKg: plan.totalKg,
      totalMaterialCost: `$${plan.totalMaterialCostUsd.toFixed(2)} USD`,
      totalLandfillSavings: `$${plan.totalLandfillSavingsUsd.toFixed(2)} USD`,
    };
  }

  reserveTransfer(args) {
    const check = this.checkReservation(args);
    if (!check.ok) {
      return check;
    }
    for (const line of check.items) {
      const rem = this.stock.get(line.id) ?? 0;
      this.stock.set(line.id, rem - line.kg);
    }
    this.reservationCount += 1;
    const code = `SYMB-RES-${String(1000 + this.reservationCount)}`;
    const materialCost = Number(check.items.reduce((s, x) => s + x.lineCostUsd, 0).toFixed(2));
    const landfillSavings = Number(check.items.reduce((s, x) => s + x.landfillAvoidedUsd, 0).toFixed(2));
    const createdAt = new Date().toISOString();
    const digestInput = `${code}|${check.organization}|${check.pickupDate}|${check.totalKg}|${materialCost}|${createdAt}`;
    this.latestReservation = {
      reservationCode: code,
      receiverOrganization: check.organization,
      contactEmail: check.contactEmail,
      pickupDate: check.pickupDate,
      totalKg: check.totalKg,
      totalMaterialCostUsd: materialCost,
      totalLandfillSavingsUsd: landfillSavings,
      items: check.items,
      receiptFingerprint: App.fastDigest(digestInput),
      simulated: true,
      createdAt,
    };
    this.allocations.clear();
    this.version += 1;
    this.render();
    return { ok: true, reservation: { ...this.latestReservation } };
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
    return `symb-fnv-${hex}`;
  }

  // Zero-Key Deterministic Corridor Simulator (mirrors CircLab + VerdeHaul published formulas).
  static simulateCorridor(lotId, kg, distanceKm = 18) {
    const lot = App.lotById(lotId);
    if (!lot) return { ok: false, reason: `Unknown lot '${lotId}'.` };
    const mass = Math.max(lot.minTransferKg, Math.min(lot.availableKg, Number(kg) || lot.minTransferKg));
    const dist = Math.max(1, Math.min(350, Number(distanceKm) || 18));

    const valorizerRules = {
      rpet_flakes: { yieldPct: 93.0, payoutPerKg: 0.34, co2ePerKg: 1.75, output: "rPET food-grade pellets" },
      organic_biomass: { yieldPct: 84.0, payoutPerKg: 0.05, co2ePerKg: 0.62, output: "Biomethane + biochar" },
      kraft_board: { yieldPct: 89.0, payoutPerKg: 0.14, co2ePerKg: 0.95, output: "Kraft linerboard pulp" },
      aluminum_scrap: { yieldPct: 96.5, payoutPerKg: 1.48, co2ePerKg: 8.4, output: "5052 recast billets" },
    }[lot.category];

    const vehicles = [
      { id: "EV-VAN-2500", name: "e-Box 2.5t Electric Truck", maxKg: 2500, maxKm: 120, base: 42, perKm: 1.35, co2Km: 0.08, cats: ["rpet_flakes", "kraft_board", "aluminum_scrap"] },
      { id: "BIO-TRUCK-7500", name: "B100 Biodiesel 7.5t Curtain-Sider", maxKg: 7500, maxKm: 280, base: 68, perKm: 1.85, co2Km: 0.24, cats: ["rpet_flakes", "organic_biomass", "kraft_board", "aluminum_scrap"] },
      { id: "HYB-ROLL-15000", name: "Hybrid 15t Circular Bulk Hauler", maxKg: 15000, maxKm: 350, base: 115, perKm: 2.4, co2Km: 0.42, cats: ["rpet_flakes", "organic_biomass", "kraft_board", "aluminum_scrap"] },
    ];
    const vehicle =
      vehicles.find((v) => v.cats.includes(lot.category) && mass <= v.maxKg && dist <= v.maxKm) || vehicles[2];

    const landfillAvoidedUsd = Number((mass * lot.landfillAvoidedUsdPerKg).toFixed(2));
    const materialCostUsd = Number((mass * lot.unitPriceUsdPerKg).toFixed(2));
    const recoveredKg = Number((mass * (valorizerRules.yieldPct / 100)).toFixed(1));
    const valorizerPayoutUsd = Number((recoveredKg * valorizerRules.payoutPerKg).toFixed(2));
    const freightCostUsd = Number((vehicle.base + dist * vehicle.perKm + 12.0).toFixed(2));
    const grossCo2eSavedKg = Number((mass * valorizerRules.co2ePerKg).toFixed(1));
    const transportCo2eKg = Number((dist * 2 * vehicle.co2Km).toFixed(2));
    const netCo2eSavedKg = Number((grossCo2eSavedKg - transportCo2eKg).toFixed(2));
    const netEconomicValueUsd = Number((landfillAvoidedUsd + valorizerPayoutUsd - materialCostUsd - freightCostUsd).toFixed(2));

    return {
      ok: true,
      lotId: lot.id,
      lotName: lot.name,
      category: lot.category,
      massKg: mass,
      distanceKm: dist,
      landfillAvoidedUsd,
      materialCostUsd,
      recoveredKg,
      outputProduct: valorizerRules.output,
      valorizerPayoutUsd,
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      freightCostUsd,
      grossCo2eSavedKg,
      transportCo2eKg,
      netCo2eSavedKg,
      netCo2eSavedTons: Number((netCo2eSavedKg / 1000).toFixed(3)),
      netEconomicValueUsd,
    };
  }

  render() {
    if (typeof document === "undefined") return;
    const grid = document.querySelector("#lots-grid");
    if (grid) {
      grid.innerHTML = "";
      for (const lot of App.LOTS) {
        const rem = this.stock.get(lot.id) ?? 0;
        const card = document.createElement("article");
        card.className = "lot-card";
        card.innerHTML = `
          <div class="lot-head">
            <span class="lot-badge">${lot.id}</span>
            <span class="lot-stock">${rem.toLocaleString()} kg avail.</span>
          </div>
          <h3>${lot.name}</h3>
          <p class="lot-notes">${lot.notes}</p>
          <dl class="lot-specs">
            <div><dt>Purity</dt><dd>${lot.purityPct}%</dd></div>
            <div><dt>Moisture</dt><dd>${lot.moisturePct}%</dd></div>
            <div><dt>Transfer Price</dt><dd>${lot.unitPriceUsdPerKg === 0 ? "Free ($0/kg)" : `$${lot.unitPriceUsdPerKg.toFixed(2)}/kg`}</dd></div>
            <div><dt>Landfill Avoided</dt><dd>$${lot.landfillAvoidedUsdPerKg.toFixed(2)}/kg</dd></div>
          </dl>
          <p class="lot-meta"><strong>Packaging:</strong> ${lot.packaging} · <strong>Dock:</strong> ${lot.dock}</p>
          <div class="lot-actions">
            <input type="number" min="${lot.minTransferKg}" max="${rem}" step="50" value="${Math.min(Math.max(lot.minTransferKg, 500), rem)}" aria-label="Kilograms for ${lot.name}" data-kg-input="${lot.id}">
            <button type="button" class="btn-primary" data-alloc-btn="${lot.id}" ${rem < lot.minTransferKg ? "disabled" : ""}>Add kg to plan</button>
          </div>
        `;
        grid.append(card);
      }
      grid.querySelectorAll("[data-alloc-btn]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-alloc-btn");
          const input = grid.querySelector(`[data-kg-input="${id}"]`);
          const kg = Number.parseInt(input?.value || "0", 10);
          const res = this.allocateLot(id, kg);
          this._showFeedback(res.ok ? `Added ${kg.toLocaleString()} kg of ${id} to transfer plan.` : res.reason, !res.ok);
        });
      });
    }

    const plan = this._buildAllocationSummary();
    const listEl = document.querySelector("#plan-list");
    const totalsEl = document.querySelector("#plan-totals");
    if (listEl && totalsEl) {
      if (plan.items.length === 0) {
        listEl.innerHTML = `<p class="muted">No byproduct lots allocated yet. Add kilograms from the ledger or ask the assistant below.</p>`;
      } else {
        listEl.innerHTML = plan.items
          .map(
            (it) => `
          <div class="plan-row">
            <div>
              <strong>${it.id}</strong> — ${it.name}<br>
              <span class="muted">${it.kg.toLocaleString()} kg · Purity ${it.purityPct}% · Material $${it.lineCostUsd.toFixed(2)} · Landfill saved $${it.landfillAvoidedUsd.toFixed(2)}</span>
            </div>
            <button type="button" class="btn-ghost" data-remove-lot="${it.id}">Remove</button>
          </div>`
          )
          .join("");
        listEl.querySelectorAll("[data-remove-lot]").forEach((b) => {
          b.addEventListener("click", () => {
            this.setAllocationQuantities([{ id: b.getAttribute("data-remove-lot"), kg: 0 }]);
          });
        });
      }
      totalsEl.innerHTML = `
        <span><strong>Total Mass:</strong> ${plan.totalKg.toLocaleString()} kg</span>
        <span><strong>Material Cost:</strong> $${plan.totalMaterialCostUsd.toFixed(2)} USD</span>
        <span><strong>Landfill Avoided:</strong> $${plan.totalLandfillSavingsUsd.toFixed(2)} USD</span>
        <span><strong>Plan Version:</strong> v${plan.version}</span>
      `;
    }

    const receiptEl = document.querySelector("#latest-reservation");
    if (receiptEl) {
      if (!this.latestReservation) {
        receiptEl.innerHTML = "";
      } else {
        const r = this.latestReservation;
        receiptEl.innerHTML = `
          <div class="receipt-card">
            <h4>Demo Reservation Confirmed — ${r.reservationCode}</h4>
            <p><strong>Receiver:</strong> ${r.receiverOrganization} (${r.contactEmail}) · <strong>Pickup Date:</strong> ${r.pickupDate}</p>
            <p><strong>Allocated Mass:</strong> ${r.totalKg.toLocaleString()} kg · <strong>Material Cost:</strong> $${r.totalMaterialCostUsd.toFixed(2)} · <strong>Avoided Disposal:</strong> $${r.totalLandfillSavingsUsd.toFixed(2)}</p>
            <p class="muted">Integrity fingerprint: <code>${r.receiptFingerprint}</code> · Simulated in-tab reservation only.</p>
          </div>
        `;
      }
    }
  }

  _showFeedback(msg, isError) {
    const el = document.querySelector("#form-feedback");
    if (!el) return;
    el.textContent = msg;
    el.className = isError ? "feedback error" : "feedback ok";
  }

  bindForm() {
    if (typeof document === "undefined") return;
    const form = document.querySelector("#reservation-form");
    if (form) {
      form.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const fd = new FormData(form);
        const res = this.reserveTransfer({
          receiverOrganization: String(fd.get("receiverOrganization") || ""),
          contactEmail: String(fd.get("contactEmail") || ""),
          pickupDate: String(fd.get("pickupDate") || ""),
          expectedVersion: this.version,
        });
        if (res.ok) {
          form.reset();
          this._showFeedback(`Reservation ${res.reservation.reservationCode} logged.`, false);
        } else {
          this._showFeedback(res.reason, true);
        }
      });
    }

    const simLot = document.querySelector("#sim-lot");
    const simKg = document.querySelector("#sim-kg");
    const simDist = document.querySelector("#sim-dist");
    const simAllocBtn = document.querySelector("#sim-allocate-btn");
    const simHashBtn = document.querySelector("#sim-hash-btn");

    const updateSim = () => {
      if (!simLot || !simKg || !simDist) return;
      const lot = App.lotById(simLot.value);
      if (lot) {
        simKg.min = String(lot.minTransferKg);
        simKg.max = String(lot.availableKg);
      }
      const s = App.simulateCorridor(simLot.value, Number(simKg.value), Number(simDist.value));
      if (!s.ok) return;
      const out = document.querySelector("#sim-output");
      if (out) {
        out.innerHTML = `
          <svg viewBox="0 0 760 132" class="corridor-svg" role="img" aria-label="Three-node SymbioMesh material and CO2e flow">
            <rect x="8" y="14" width="215" height="104" rx="10" fill="#ecfdf5" stroke="#0f5132" stroke-width="2"/>
            <text x="22" y="38" fill="#0f5132" font-size="12" font-weight="700">1. ANDESPACK (PLANT)</text>
            <text x="22" y="60" fill="#0f172a" font-size="13" font-weight="700">${s.massKg.toLocaleString()} kg ${s.lotId}</text>
            <text x="22" y="80" fill="#475569" font-size="12">Landfill avoided: +$${s.landfillAvoidedUsd.toFixed(2)}</text>
            <text x="22" y="100" fill="#475569" font-size="11">Material fee: $${s.materialCostUsd.toFixed(2)}</text>

            <path d="M225 66 H266" stroke="#10b981" stroke-width="3" marker-end="url(#arrow-g)"/>
            <rect x="272" y="14" width="216" height="104" rx="10" fill="#f0fdfa" stroke="#0f4c5c" stroke-width="2"/>
            <text x="286" y="38" fill="#0f4c5c" font-size="12" font-weight="700">2. CIRCLAB (VALORIZER)</text>
            <text x="286" y="60" fill="#0f172a" font-size="13" font-weight="700">${s.recoveredKg.toLocaleString()} kg output</text>
            <text x="286" y="80" fill="#475569" font-size="12">Valorizer payout: +$${s.valorizerPayoutUsd.toFixed(2)}</text>
            <text x="286" y="100" fill="#0f766e" font-size="11">Gross CO2e avoided: ${s.grossCo2eSavedKg.toLocaleString()} kg</text>

            <path d="M490 66 H531" stroke="#0284c7" stroke-width="3" marker-end="url(#arrow-b)"/>
            <rect x="537" y="14" width="215" height="104" rx="10" fill="#eff6ff" stroke="#1e3a5f" stroke-width="2"/>
            <text x="551" y="38" fill="#1e3a5f" font-size="12" font-weight="700">3. VERDEHAUL (FREIGHT)</text>
            <text x="551" y="60" fill="#0f172a" font-size="13" font-weight="700">${s.vehicleId} (${s.distanceKm} km)</text>
            <text x="551" y="80" fill="#475569" font-size="12">Freight cost: -$${s.freightCostUsd.toFixed(2)}</text>
            <text x="551" y="100" fill="#1e3a5f" font-size="11">Transport CO2e: -${s.transportCo2eKg} kg</text>

            <defs>
              <marker id="arrow-g" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981"/></marker>
              <marker id="arrow-b" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#0284c7"/></marker>
            </defs>
          </svg>
          <div class="sim-kpis">
            <div class="kpi-box"><span>Net Circular Value</span><strong>${s.netEconomicValueUsd >= 0 ? "+" : ""}$${s.netEconomicValueUsd.toFixed(2)} USD</strong></div>
            <div class="kpi-box"><span>Net CO2e Avoided</span><strong>+${s.netCo2eSavedKg.toLocaleString()} kg (${s.netCo2eSavedTons} t)</strong></div>
            <div class="kpi-box"><span>Recovered Feedstock</span><strong>${s.recoveredKg.toLocaleString()} kg ${s.outputProduct}</strong></div>
            <div class="kpi-box"><span>Assigned Low-Emission Fleet</span><strong>${s.vehicleName}</strong></div>
          </div>
        `;
      }
      this._lastSim = s;
    };

    if (simLot && simKg && simDist) {
      simLot.addEventListener("change", () => {
        const lot = App.lotById(simLot.value);
        if (lot) simKg.value = String(Math.min(2000, lot.availableKg));
        updateSim();
      });
      simKg.addEventListener("input", updateSim);
      simDist.addEventListener("input", updateSim);
      updateSim();
    }
    if (simAllocBtn) {
      simAllocBtn.addEventListener("click", () => {
        if (!this._lastSim) return;
        const res = this.setAllocationQuantities([{ id: this._lastSim.lotId, kg: Math.round(this._lastSim.massKg) }]);
        this._showFeedback(
          res.ok
            ? `Allocated ${Math.round(this._lastSim.massKg).toLocaleString()} kg of ${this._lastSim.lotId} from the Zero-Key Corridor Simulator.`
            : res.reason,
          !res.ok
        );
      });
    }
    if (simHashBtn) {
      simHashBtn.addEventListener("click", async () => {
        if (!this._lastSim) return;
        const payload = JSON.stringify({ schema: "symbiomesh-corridor-dossier/v1", generatedAtUtc: new Date().toISOString(), ...this._lastSim }, null, 2);
        let sha = App.fastDigest(payload);
        if (typeof crypto !== "undefined" && crypto.subtle) {
          const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
          sha = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
        }
        const box = document.querySelector("#sim-dossier-out");
        if (box) {
          box.innerHTML = `<div class="receipt-card"><strong>Verifiable Corridor Dossier SHA-256:</strong> <code>${sha}</code></div>`;
        }
      });
    }
  }
}

App.page = new App();
if (typeof document !== "undefined") {
  App.page.render();
  App.page.bindForm();
}
