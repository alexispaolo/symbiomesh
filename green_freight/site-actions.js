// Registers VerdeHaul Green Freight page-local operations with the browser agent runtime.
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.calculateQuoteAction());
    actions.register(SiteActions.bookPickupDispatchAction());
  }

  static readStateAction() {
    return {
      name: "get_freight_state",
      description:
        "Read VerdeHaul Green Freight's low-emission vehicles (IDs, propulsion, payload limits, range, base/per-km rates, transport CO2e per km, supported categories), latest quote and demo dispatch in this tab, today's date/time, and facility facts with partner links.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    };
  }

  static calculateQuoteAction() {
    return {
      name: "calculate_route_quote",
      description:
        "Calculate the optimal low-emission vehicle, total freight cost USD, and round-trip transport CO2e kg for a non-hazardous byproduct shipment. Read-only; changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["category", "weightKg", "distanceKm"],
        properties: {
          category: { type: "string", enum: App.CATEGORIES, description: "Material category key." },
          weightKg: { type: "number", minimum: 100, maximum: 15000, description: "Total cargo weight in kg." },
          distanceKm: { type: "number", minimum: 1, maximum: 350, description: "One-way route distance in km." },
        },
      },
      execute: (args) => {
        const res = App.calculateQuoteDeterministic(args);
        if (res.ok) {
          App.page.latestQuote = res;
          App.page.render();
        }
        return res;
      },
    };
  }

  static bookPickupDispatchAction() {
    return {
      name: "book_pickup_dispatch",
      description:
        "Book a simulated chain-of-custody pickup dispatch on this page. First call website_calculate_route_quote and collect organization, email, originDock, and pickupDate (YYYY-MM-DD). Pass expectedTotalUsd from the quote so any price change is caught. Browser confirmation dialog runs before execution. Demo only; no payment or real truck.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["category", "weightKg", "distanceKm", "pickupDate", "organization", "email", "originDock", "expectedTotalUsd"],
        properties: {
          category: { type: "string", enum: App.CATEGORIES, description: "Material category key." },
          weightKg: { type: "number", minimum: 100, maximum: 15000, description: "Total cargo weight in kg." },
          distanceKm: { type: "number", minimum: 1, maximum: 350, description: "One-way route distance in km." },
          pickupDate: { type: "string", maxLength: 20, description: "Pickup date YYYY-MM-DD." },
          organization: { type: "string", maxLength: 100, description: "Requesting company name." },
          email: { type: "string", maxLength: 120, description: "Operations contact email." },
          originDock: { type: "string", maxLength: 160, description: "Pickup facility or dock address." },
          expectedTotalUsd: { type: "number", minimum: 0, description: "Total freight cost USD quoted to the visitor." },
        },
      },
      execute: (args) => App.page.bookDispatch(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
