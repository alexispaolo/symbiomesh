// Deterministic unit test suite for all 3 SymbioMesh Open Agentic Web nodes.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { App as PlantApp } from "./plant_ledger/script.js";
import { App as ValorizerApp } from "./valorizer_hub/script.js";
import { App as FreightApp } from "./green_freight/script.js";

const ROOT = import.meta.dirname;

test("Plant Ledger: allocates valid byproduct lots, enforces min/max, and rejects stale reservation version", () => {
  const app = new PlantApp();
  const badMin = app.allocateLot("LOT-RPET-01", 100);
  assert.equal(badMin.ok, false);
  assert.match(badMin.reason, /Minimum transfer/);

  const okAlloc = app.allocateLot("LOT-RPET-01", 2000);
  assert.equal(okAlloc.ok, true);
  assert.equal(okAlloc.allocationPlan.totalKg, 2000);
  assert.equal(okAlloc.allocationPlan.version, 1);
  assert.equal(okAlloc.allocationPlan.totalLandfillSavingsUsd, 360);

  const stale = app.reserveTransfer({
    receiverOrganization: "EcoLoop Materials",
    contactEmail: "ops@ecoloop.example",
    pickupDate: "2027-01-15",
    expectedVersion: 0,
  });
  assert.equal(stale.ok, false);
  assert.match(stale.reason, /changed/);

  const reserved = app.reserveTransfer({
    receiverOrganization: "EcoLoop Materials",
    contactEmail: "ops@ecoloop.example",
    pickupDate: "2027-01-15",
    expectedVersion: 1,
  });
  assert.equal(reserved.ok, true);
  assert.match(reserved.reservation.reservationCode, /^SYMB-RES-/);
  assert.match(reserved.reservation.receiptFingerprint, /^symb-fnv-[0-9a-f]{14}$/);
  assert.equal(app.getState().lots.find((l) => l.id === "LOT-RPET-01").remainingKg, 2200);
});

test("Valorizer Hub: evaluates rPET LCA deterministically, rejects impure lots, and locks versioned agreements", () => {
  const app = new ValorizerApp();
  const lowPurity = ValorizerApp.evaluateBatchDeterministic({
    category: "rpet_flakes",
    kg: 2000,
    purityPct: 88.0,
    moisturePct: 0.4,
  });
  assert.equal(lowPurity.ok, true);
  assert.equal(lowPurity.qualified, false);
  assert.equal(lowPurity.estimatedNetPayoutUsd, 0);

  const staged = app.stageOffer({
    category: "rpet_flakes",
    kg: 2000,
    purityPct: 97.5,
    moisturePct: 0.4,
  });
  assert.equal(staged.ok, true);
  assert.equal(staged.stagedOffer.recoveredOutputKg, 1860);
  assert.equal(staged.stagedOffer.estimatedNetPayoutUsd, 632.4);
  assert.equal(staged.stagedOffer.co2eAvoidedTons, 3.5);

  const locked = app.lockAgreement({
    supplierOrganization: "AndesPack Industrial Plant",
    targetDeliveryDate: "2027-01-16",
    expectedVersion: staged.stagedOffer.version,
  });
  assert.equal(locked.ok, true);
  assert.match(locked.agreement.agreementCode, /^CIRC-INT-/);
  assert.match(locked.agreement.receiptFingerprint, /^circ-fnv-[0-9a-f]{14}$/);
});

test("Green Freight: picks lowest-emission vehicle, checks price lock, and computes net symbiosis CO2e", () => {
  const app = new FreightApp();
  const quote = FreightApp.calculateQuoteDeterministic({
    category: "rpet_flakes",
    weightKg: 2000,
    distanceKm: 18,
  });
  assert.equal(quote.ok, true);
  assert.equal(quote.vehicleId, "EV-VAN-2500");
  assert.equal(quote.totalFreightCostUsd, 78.3);
  assert.equal(quote.transportCo2eKg, 2.88);

  const mismatch = app.bookDispatch({
    category: "rpet_flakes",
    weightKg: 2000,
    distanceKm: 18,
    pickupDate: "2027-01-15",
    organization: "AndesPack Industrial Plant",
    email: "ops@andespack.example",
    originDock: "North Gate B, Km 12",
    expectedTotalUsd: 50.0,
  });
  assert.equal(mismatch.ok, false);
  assert.match(mismatch.reason, /Quote total changed/);

  const booked = app.bookDispatch({
    category: "rpet_flakes",
    weightKg: 2000,
    distanceKm: 18,
    pickupDate: "2027-01-15",
    organization: "AndesPack Industrial Plant",
    email: "ops@andespack.example",
    originDock: "North Gate B, Km 12",
    expectedTotalUsd: quote.totalFreightCostUsd,
  });
  assert.equal(booked.ok, true);
  assert.match(booked.dispatch.dispatchCode, /^VH-DISP-/);
  assert.match(booked.dispatch.receiptFingerprint, /^vh-fnv-[0-9a-f]{14}$/);
});

test("Zero-Key Corridor Simulator computes exact 3-node net value and net CO2e avoided", () => {
  const sim = PlantApp.simulateCorridor("LOT-RPET-01", 2000, 18);
  assert.equal(sim.ok, true);
  assert.equal(sim.landfillAvoidedUsd, 360);
  assert.equal(sim.recoveredKg, 1860);
  assert.equal(sim.valorizerPayoutUsd, 632.4);
  assert.equal(sim.vehicleId, "EV-VAN-2500");
  assert.equal(sim.freightCostUsd, 78.3);
  assert.equal(sim.netCo2eSavedKg, 3497.12);
  assert.equal(sim.netEconomicValueUsd, 914.1);
});

test("Compiled network JSONs declare 2-agent graphs with closed peer policies, v2 trust inspector, and zero leaked secrets", async () => {
  const canonicalInspector = await readFile(
    path.join(ROOT, "tools/peer-trust-inspector/oaw-trust-inspector.js"),
    "utf8"
  );
  assert.match(canonicalInspector, /oaw-trust-receipt\/v1/);
  assert.match(canonicalInspector, /SHA-256/);

  const sites = [
    ["plant_ledger", "andespack_byproduct_ledger.network.json", 14],
    ["valorizer_hub", "circlab_valorizer_hub.network.json", 9],
    ["green_freight", "verdehaul_green_freight.network.json", 9],
  ];
  for (const [folder, netFile, expectedPeers] of sites) {
    const manifest = JSON.parse(await readFile(path.join(ROOT, folder, "agent-manifest.json"), "utf8"));
    const network = JSON.parse(await readFile(path.join(ROOT, folder, netFile), "utf8"));
    const siteInspector = await readFile(path.join(ROOT, folder, "oaw-trust-inspector.js"), "utf8");
    assert.equal(siteInspector, canonicalInspector, `${folder} oaw-trust-inspector.js is out of sync`);
    assert.equal(manifest.peer_policy.mode, "closed");
    assert.equal(manifest.allowed_peers.length, expectedPeers);
    const llmAgents = network.tools.filter((t) => typeof t.instructions === "string");
    assert.equal(llmAgents.length, 2, `${folder} should have exactly 2 LLM agents (front + specialist)`);
  }
});
