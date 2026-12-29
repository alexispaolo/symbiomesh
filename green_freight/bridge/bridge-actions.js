// Bridge actions shared by VerdeHaul Green Freight with partner sites.
import { App } from "../script.js";
import { DispatchWindow } from "./dispatch-window.js";
import { trustedHtml } from "../runtime/trusted-types.js";

class BridgeActions {
  static READ_CALLERS = ["*"];
  static PAGE = new URL("../index.html", import.meta.url).href;

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
    actions.register(BridgeActions.calculateQuoteAction());
    actions.register(DispatchWindow.definition());
  }

  static readStateAction() {
    return {
      name: "get_freight_state",
      description:
        "Read VerdeHaul Green Freight's public low-emission vehicle fleet, payload/range limits, base and per-km rates, transport CO2e factors, today's date, and public facility facts with partner links. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.READ_CALLERS,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: BridgeActions.readState,
    };
  }

  static calculateQuoteAction() {
    return {
      name: "calculate_route_quote",
      description:
        "Calculate the optimal low-emission vehicle, total freight cost USD, and round-trip transport CO2e kg for a non-hazardous byproduct shipment. Read-only; changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.READ_CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["category", "weightKg", "distanceKm"],
        properties: {
          category: { type: "string", enum: App.CATEGORIES, description: "Material category key." },
          weightKg: { type: "number", minimum: 100, maximum: 15000, description: "Cargo weight in kg." },
          distanceKm: { type: "number", minimum: 1, maximum: 350, description: "One-way route distance in km." },
        },
      },
      execute: (args) => App.calculateQuoteDeterministic(args),
    };
  }

  static async readState() {
    const page = await BridgeActions.readPage(BridgeActions.PAGE);
    return {
      today: App.today(),
      vehicles: App.VEHICLES.map((v) => ({ ...v })),
      pageFacts: App.factsIn(page),
    };
  }

  static async readPage(url) {
    if (typeof DOMParser === "undefined") {
      throw new Error("Reading the site's page needs a browser.");
    }
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`The site's page answered ${response.status}.`);
    }
    const page = new DOMParser().parseFromString(trustedHtml(await response.text()), "text/html");
    const base = page.createElement("base");
    base.href = url;
    page.head.prepend(base);
    return page;
  }
}

export const registerActions = BridgeActions.registerActions;
