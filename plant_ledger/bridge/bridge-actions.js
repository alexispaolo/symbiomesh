// Public read action shared by AndesPack Byproduct Ledger with partner agent sites via action-bridge.
import { App } from "../script.js";
import { trustedHtml } from "../runtime/trusted-types.js";

class BridgeActions {
  // Public catalog of non-hazardous byproduct lots and dock info (zero visitor PII).
  static CALLERS = ["*"];

  static PAGE = new URL("../index.html", import.meta.url).href;

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
  }

  static readStateAction() {
    return {
      name: "get_plant_state",
      description:
        "Read AndesPack Industrial Plant's public byproduct lots (IDs, categories, available kg, purity %, moisture %, transfer price, avoided landfill cost, dock), today's date/time, and public facility facts with partner links. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readState,
    };
  }

  static async readState() {
    const page = await BridgeActions.readPage(BridgeActions.PAGE);
    return {
      today: App.today(),
      lots: App.catalogState(),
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
