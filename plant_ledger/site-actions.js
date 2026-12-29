// Registers AndesPack Byproduct Ledger operations with the browser agent runtime.
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.allocateLotAction());
    actions.register(SiteActions.setAllocationQuantitiesAction());
    actions.register(SiteActions.reserveTransferLotAction());
  }

  static readStateAction() {
    return {
      name: "get_plant_state",
      description:
        "Read all available industrial byproduct lots (IDs, categories, remaining kg, purity %, moisture %, transfer price, landfill cost avoided, dock), the current transfer allocation plan with its version, the latest demo reservation in this tab, today's date/time, and facility facts with partner site links. Call this before answering about any lot, price, dock, or partner link.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  static readState() {
    return App.page.getState();
  }

  static allocateLotAction() {
    return {
      name: "allocate_lot",
      description:
        "Add kilograms of one byproduct lot to the visitor's transfer allocation plan. Call only when the visitor asks to allocate a lot, using a valid id from website_get_plant_state. Returns the updated plan and version, or ok false with a reason. Does not finalize a reservation.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id", "kg"],
        properties: {
          id: {
            type: "string",
            enum: App.page.catalogIds(),
            description: "Byproduct lot ID from website_get_plant_state.",
          },
          kg: {
            type: "integer",
            minimum: 100,
            maximum: 20000,
            description: "Kilograms to add to the allocation plan.",
          },
        },
      },
      execute: SiteActions.allocateLot,
    };
  }

  static allocateLot(args) {
    return App.page.allocateLot(args.id, args.kg);
  }

  static setAllocationQuantitiesAction() {
    return {
      name: "set_allocation_quantities",
      description:
        "Set exact kilograms for one or more byproduct lots in the transfer allocation plan; 0 removes a lot. Call only when the visitor asks to adjust or remove lots. Validates all entries before changing state.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["items"],
        properties: {
          items: {
            type: "array",
            minItems: 1,
            maxItems: App.LOTS.length,
            description: "One entry per byproduct lot to update.",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["id", "kg"],
              properties: {
                id: {
                  type: "string",
                  enum: App.page.catalogIds(),
                  description: "Byproduct lot ID from website_get_plant_state.",
                },
                kg: {
                  type: "integer",
                  minimum: 0,
                  maximum: 20000,
                  description: "New exact kilograms; 0 removes the lot.",
                },
              },
            },
          },
        },
      },
      execute: SiteActions.setAllocationQuantities,
    };
  }

  static setAllocationQuantities(args) {
    return App.page.setAllocationQuantities(args.items);
  }

  static reserveTransferLotAction() {
    return {
      name: "reserve_transfer_lot",
      description:
        "Reserve the entire current transfer allocation plan for a receiving organization. First ask for receiverOrganization, contactEmail, and pickupDate (YYYY-MM-DD). In the same turn you call this tool, call website_get_plant_state first to get the latest expectedVersion. The browser asks the visitor to confirm before running. Refuses a stale expectedVersion. Demo reservation only; no payment is collected.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["receiverOrganization", "contactEmail", "pickupDate", "expectedVersion"],
        properties: {
          receiverOrganization: {
            type: "string",
            maxLength: 100,
            description: "Receiving company or valorizer organization name.",
          },
          contactEmail: {
            type: "string",
            maxLength: 120,
            description: "Receiver operations email address.",
          },
          pickupDate: {
            type: "string",
            maxLength: 20,
            description: "Requested dock pickup date as YYYY-MM-DD.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "Current allocation plan version from website_get_plant_state or the latest allocation write in this turn.",
          },
        },
      },
      execute: SiteActions.reserveTransferLot,
    };
  }

  static reserveTransferLot(args) {
    return App.page.reserveTransfer(args);
  }
}

export const registerActions = SiteActions.registerActions;
