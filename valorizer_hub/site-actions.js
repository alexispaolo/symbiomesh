// Registers CircLab Valorizer Hub operations with the browser agent runtime.
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.evaluateBatchAction());
    actions.register(SiteActions.stageIntakeOfferAction());
    actions.register(SiteActions.lockIntakeAgreementAction());
  }

  static readStateAction() {
    return {
      name: "get_valorizer_state",
      description:
        "Read CircLab's certified valorization processing lines (categories, purity/moisture thresholds, weekly capacity, recovery yield, payout per kg, CO2e avoidance factors), any staged batch offer with its version, latest locked agreement, today's date/time, and facility facts with partner links.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static evaluateBatchAction() {
    return {
      name: "evaluate_batch",
      description:
        "Run deterministic compatibility, material recovery yield, estimated payout USD, and avoided CO2e lifecycle assessment for a proposed industrial byproduct batch. Read-only; changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["category", "kg", "purityPct"],
        properties: {
          category: {
            type: "string",
            enum: App.categories(),
            description: "Material category key from website_get_valorizer_state.",
          },
          kg: {
            type: "number",
            minimum: 100,
            maximum: 50000,
            description: "Batch mass in kilograms.",
          },
          purityPct: {
            type: "number",
            minimum: 0,
            maximum: 100,
            description: "Material purity percentage (0-100).",
          },
          moisturePct: {
            type: "number",
            minimum: 0,
            maximum: 100,
            description: "Optional moisture percentage (0-100); defaults to 0 if omitted.",
          },
        },
      },
      execute: (args) => App.evaluateBatchDeterministic(args),
    };
  }

  static stageIntakeOfferAction() {
    return {
      name: "stage_intake_offer",
      description:
        "Stage a qualified byproduct batch offer on the page so the visitor can review and lock an intake agreement. Call only when the visitor asks to stage or prepare an offer.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["category", "kg", "purityPct"],
        properties: {
          category: { type: "string", enum: App.categories(), description: "Material category key." },
          kg: { type: "number", minimum: 100, maximum: 50000, description: "Batch mass in kilograms." },
          purityPct: { type: "number", minimum: 0, maximum: 100, description: "Material purity percentage." },
          moisturePct: { type: "number", minimum: 0, maximum: 100, description: "Optional moisture percentage." },
        },
      },
      execute: (args) => App.page.stageOffer(args),
    };
  }

  static lockIntakeAgreementAction() {
    return {
      name: "lock_intake_agreement",
      description:
        "Lock the currently staged intake offer into a demo intake agreement. Ask first for supplierOrganization and targetDeliveryDate (YYYY-MM-DD). In the same turn, call website_get_valorizer_state or stage_intake_offer to get the latest expectedVersion. Browser confirmation dialog appears before execution.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["supplierOrganization", "targetDeliveryDate", "expectedVersion"],
        properties: {
          supplierOrganization: { type: "string", maxLength: 100, description: "Supplying plant or organization name." },
          targetDeliveryDate: { type: "string", maxLength: 20, description: "Target intake delivery date YYYY-MM-DD." },
          expectedVersion: { type: "integer", minimum: 0, description: "Current staged offer version." },
        },
      },
      execute: (args) => App.page.lockAgreement(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
