// Public read & deterministic LCA estimator shared by CircLab Valorizer Hub via action-bridge.
import { App } from "../script.js";
import { trustedHtml } from "../runtime/trusted-types.js";

class BridgeActions {
  static CALLERS = ["*"];
  static PAGE = new URL("../index.html", import.meta.url).href;

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
    actions.register(BridgeActions.evaluateBatchAction());
  }

  static readStateAction() {
    return {
      name: "get_valorizer_state",
      description:
        "Read CircLab Valorizer Hub's public processing lines, purity/moisture thresholds, weekly intake capacity, payout rates, CO2e avoidance factors, today's date, and public facility facts with partner links. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: BridgeActions.readState,
    };
  }

  static evaluateBatchAction() {
    return {
      name: "evaluate_batch",
      description:
        "Deterministically evaluate a proposed byproduct batch for processing compatibility, recovered yield, net payout USD, and avoided CO2e kg/tons. Read-only; changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["category", "kg", "purityPct"],
        properties: {
          category: { type: "string", enum: App.categories(), description: "Material category key." },
          kg: { type: "number", minimum: 100, maximum: 50000, description: "Batch mass in kg." },
          purityPct: { type: "number", minimum: 0, maximum: 100, description: "Purity percentage." },
          moisturePct: { type: "number", minimum: 0, maximum: 100, description: "Optional moisture percentage." },
        },
      },
      execute: (args) => App.evaluateBatchDeterministic(args),
    };
  }

  static async readState() {
    const page = await BridgeActions.readPage(BridgeActions.PAGE);
    return {
      today: App.today(),
      processingLines: App.LINES.map((l) => ({ ...l })),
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
