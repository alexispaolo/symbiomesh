// Mounts the Open Agentic Web browser runtime on VerdeHaul Green Freight.
import { App } from "./script.js";
import { ChatFollow } from "./chat-follow.js";

export class AssistantMount {
  static GREETING =
    "I can show VerdeHaul's low-emission freight vehicles, calculate deterministic haulage quotes and transport CO2e footprints, and book a demo chain-of-custody pickup dispatch. With your consent, I can also ask AndesPack Byproduct Ledger about available lots and CircLab Valorizer Hub about avoided CO2e.";

  static DIALOGS = {
    book_pickup_dispatch: {
      title: "Book this demo green freight dispatch?",
      sentence:
        "We will log this simulated chain-of-custody pickup dispatch below. No payment is charged and no physical truck is dispatched.",
      confirm: "Book demo dispatch",
      decline: "Don't book",
    },
  };

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      ChatFollow.start(document.querySelector("#agent-app"));
      const needsKey = AssistantMount.needsKey(booted.engine);
      status.textContent = needsKey
        ? "Assistant needs your AI provider key. Add it in AI model settings below."
        : "Assistant connected to VerdeHaul Green Freight.";
      if (!needsKey) AssistantMount.greet();
      window.dispatchEvent(new CustomEvent("symbio:engine-ready", { detail: { engine: booted.engine } }));
      return booted.engine;
    } catch (error) {
      status.textContent = "The assistant could not load. You can still use the freight estimator directly.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  static needsKey(engine) {
    return !engine.mockLLM && !engine.publisherFundedLLM && (!engine.byokKey || engine.byokKey === "demo");
  }

  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) first.textContent = AssistantMount.GREETING;
  }

  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(
            `Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation, so ask the assistant to do that on its own.`
          );
        }
      }
    }
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) throw new Error(content.refusal);
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  static async consent(info) {
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    window.dispatchEvent(
      new CustomEvent("symbio:peer-consent", {
        detail: {
          label: info?.label || info?.host || "Peer",
          host: info?.host || "",
          decision,
          timestamp: new Date().toISOString(),
        },
      })
    );
    AssistantMount.keepFocusInChat();
    return decision;
  }

  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) return;
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) return;
    title.tabIndex = -1;
    title.focus();
  }

  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      console.error("Could not add details to confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  static reviewDetails(action, args) {
    if (action !== "book_pickup_dispatch") return {};
    const check = App.page.checkDispatchRequest(args);
    if (!check.ok) return { refusal: check.reason };
    const errs = App.page.validateContactDetails(args);
    const firstErr = Object.values(errs)[0];
    if (firstErr) return { refusal: firstErr };
    const q = check.quote;
    return {
      Vehicle: `${q.vehicleName} (${q.propulsion})`,
      Cargo: `${q.weightKg.toLocaleString()} kg (${q.category})`,
      Distance: `${q.distanceKm} km one-way (${q.roundTripKm} km round-trip)`,
      "Total Freight Cost": `$${q.totalFreightCostUsd.toFixed(2)} USD`,
      "Transport CO2e": `${q.transportCo2eKg} kg CO2e`,
      "Pickup Date": check.pickupDate,
      Organization: `${args.organization} (${args.email})`,
      "Origin Dock": args.originDock,
    };
  }

  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);

    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Technical details";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);

    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const dt = document.createElement("dt");
        dt.textContent = label;
        const dd = document.createElement("dd");
        dd.textContent = String(value);
        list.append(dt, dd);
      }
      dialog.append(list);
    } else {
      exact.open = true;
    }

    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
  }

  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

if (typeof window !== "undefined") {
  await AssistantMount.start();
}
