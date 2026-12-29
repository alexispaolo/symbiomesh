// Cross-site write window shared by VerdeHaul Green Freight with AndesPack & CircLab.
// Opens on VerdeHaul's own origin so the visitor enters contact & dock details privately
// and confirms the irreversible pickup dispatch without exposing PII to the calling site's agent.
import { App } from "../script.js";

export class DispatchWindow {
  static CALLERS = [
    "http://127.0.0.1:8101",
    "http://localhost:8102",
  ];

  static FIELDS = [
    { name: "organization", label: "Requesting Organization", type: "text", autocomplete: "organization", maxLength: 100 },
    { name: "email", label: "Operations Contact Email", type: "email", autocomplete: "email", maxLength: 120 },
    { name: "originDock", label: "Pickup Facility & Dock", type: "text", autocomplete: "street-address", maxLength: 160 },
  ];

  static SITE_NAME = "VerdeHaul Green Freight & Compliance";
  static CONFIRM_LABEL = "Confirm demo pickup dispatch";

  static definition() {
    return {
      name: "dispatch_pickup",
      description:
        "Dispatch a simulated low-emission pickup in one call from a partner site. Call website_calculate_route_quote first. A window opens on VerdeHaul's own site where the visitor reviews the vehicle, freight cost, and transport CO2e and enters their own organization, email, and pickup dock, so NEVER ask for personal contact details in chat. Returns only once the visitor confirms or cancels there: with ok true, returns the dispatch reference code and summary.",
      effect: "irreversible",
      availability: "bridge",
      callerOrigins: DispatchWindow.CALLERS,
      confirmsInWindow: true,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["category", "weightKg", "distanceKm", "pickupDate"],
        properties: {
          category: { type: "string", enum: App.CATEGORIES, description: "Material category key." },
          weightKg: { type: "number", minimum: 100, maximum: 15000, description: "Cargo weight in kg." },
          distanceKm: { type: "number", minimum: 1, maximum: 350, description: "One-way route distance in km." },
          pickupDate: { type: "string", maxLength: 20, description: "Requested pickup date YYYY-MM-DD." },
        },
      },
      execute: DispatchWindow.start,
    };
  }

  static start(args, context) {
    const store = new App();
    const check = store.checkDispatchRequest(args);
    if (!check.ok) {
      return { ok: false, reason: check.reason };
    }
    const state = {
      store,
      request: args,
      caller: DispatchWindow.hostOf(context?.callerOrigin),
      done: false,
    };
    return new Promise(DispatchWindow.showForm.bind(null, state));
  }

  static showForm(state, resolve) {
    state.resolve = resolve;
    document.title = DispatchWindow.SITE_NAME;
    DispatchWindow.addStyles();
    const box = DispatchWindow.element("main", "", "container");
    box.append(
      DispatchWindow.intro(state),
      DispatchWindow.summaryCard(state),
      DispatchWindow.form(state, box)
    );
    document.body.append(DispatchWindow.header(), box);
    state.form.elements[DispatchWindow.FIELDS[0].name].focus();
  }

  static addStyles() {
    const sheet = document.createElement("link");
    sheet.rel = "stylesheet";
    sheet.href = new URL("../styles.css", import.meta.url).href;
    document.head.append(sheet);
  }

  static header() {
    const header = document.createElement("header");
    header.className = "topbar";
    const inner = DispatchWindow.element("div", "", "container topbar-inner");
    inner.append(DispatchWindow.element("span", DispatchWindow.SITE_NAME, "brand-title"));
    header.append(inner);
    return header;
  }

  static intro(state) {
    const intro = DispatchWindow.element("section", "", "panel");
    intro.append(
      DispatchWindow.element("h1", "Confirm Green Freight Pickup Dispatch"),
      DispatchWindow.element(
        "p",
        `The assistant on ${state.caller} requested this pickup quote. Enter your contact and dock details directly here on VerdeHaul's origin, never in the calling chat. When you confirm, ${state.caller} receives only the dispatch reference code and cargo summary—never your email or dock address.`
      )
    );
    return intro;
  }

  static summaryCard(state) {
    const card = DispatchWindow.element("section", "", "panel");
    card.setAttribute("aria-label", "What you are confirming");
    card.append(DispatchWindow.element("h2", "Dispatch Summary"));
    for (const line of state.store.summaryLines(state.request)) {
      card.append(DispatchWindow.element("p", line));
    }
    return card;
  }

  static form(state, box) {
    const form = DispatchWindow.element("form", "", "panel");
    form.noValidate = true;
    state.form = form;
    state.messages = {};
    state.messages.request = DispatchWindow.message("request");
    state.messages.request.setAttribute("role", "alert");

    const fieldset = document.createElement("fieldset");
    fieldset.className = "window-fieldset";
    fieldset.append(DispatchWindow.element("legend", "Your operations details (kept on VerdeHaul only)"));
    for (const field of DispatchWindow.FIELDS) {
      fieldset.append(DispatchWindow.field(state, field));
    }

    const confirmButton = DispatchWindow.element("button", DispatchWindow.CONFIRM_LABEL, "btn-primary");
    confirmButton.type = "submit";
    const cancelButton = DispatchWindow.element("button", "Cancel", "btn-secondary");
    cancelButton.type = "button";
    const actions = DispatchWindow.element("div", "", "window-actions");
    actions.append(confirmButton, cancelButton);
    form.append(state.messages.request, fieldset, actions);
    form.addEventListener("submit", DispatchWindow.submit.bind(null, state, box));
    cancelButton.addEventListener("click", DispatchWindow.cancel.bind(null, state, box));
    return form;
  }

  static field(state, field) {
    const id = `write-${field.name}`;
    const wrap = DispatchWindow.element("div", "", "window-field");
    const label = DispatchWindow.element("label", field.label);
    label.htmlFor = id;
    const input = document.createElement("input");
    input.id = id;
    input.name = field.name;
    input.type = field.type;
    input.autocomplete = field.autocomplete;
    input.maxLength = field.maxLength;
    input.required = true;
    state.messages[field.name] = DispatchWindow.message(field.name);
    input.setAttribute("aria-describedby", state.messages[field.name].id);
    wrap.append(label, input, state.messages[field.name]);
    return wrap;
  }

  static submit(state, box, event) {
    event.preventDefault();
    if (state.done) return;
    const details = {};
    for (const field of DispatchWindow.FIELDS) {
      details[field.name] = state.form.elements[field.name].value;
    }
    const errors = state.store.validateContactDetails(details);
    DispatchWindow.showErrors(state, errors);
    if (Object.keys(errors).length > 0) return;

    const done = state.store.bookDispatch({ ...state.request, ...details });
    if (!done.ok) {
      DispatchWindow.showErrors(state, { request: done.reason });
      return;
    }
    state.done = true;
    box.replaceChildren(DispatchWindow.confirmation(state, done.dispatch));
    state.resolve(DispatchWindow.result(done.dispatch));
  }

  static showErrors(state, errors) {
    let first = null;
    for (const name of Object.keys(state.messages)) {
      const text = errors[name] || "";
      state.messages[name].textContent = text;
      state.messages[name].hidden = !text;
      const input = state.form.elements[name];
      if (input) {
        input.setAttribute("aria-invalid", text ? "true" : "false");
        if (text && !first) first = input;
      }
    }
    first?.focus();
  }

  static confirmation(state, disp) {
    const box = DispatchWindow.element("section", "", "panel receipt-card");
    box.append(
      DispatchWindow.element("h2", "Demo Dispatch Confirmed"),
      DispatchWindow.element("p", `Dispatch Reference: ${disp.dispatchCode}`),
      DispatchWindow.element("p", `Vehicle: ${disp.vehicleName} · Pickup: ${disp.pickupDate} · Total: $${disp.totalFreightCostUsd.toFixed(2)} USD · Transport CO2e: ${disp.transportCo2eKg} kg`),
      DispatchWindow.element("p", `This window will close and return only the reference code and summary to ${state.caller}.`)
    );
    return box;
  }

  static cancel(state, box) {
    if (state.done) return;
    state.done = true;
    const notice = DispatchWindow.element("section", "", "panel");
    notice.append(
      DispatchWindow.element("h2", "Cancelled"),
      DispatchWindow.element("p", `No dispatch was logged. Returning to ${state.caller}.`)
    );
    box.replaceChildren(notice);
    state.resolve({ ok: false, reason: "The visitor cancelled in VerdeHaul's window. Nothing was booked." });
  }

  static result(disp) {
    return {
      ok: true,
      dispatchCode: disp.dispatchCode,
      vehicleId: disp.vehicleId,
      vehicleName: disp.vehicleName,
      pickupDate: disp.pickupDate,
      weightKg: disp.weightKg,
      distanceKm: disp.distanceKm,
      totalFreightCostUsd: disp.totalFreightCostUsd,
      transportCo2eKg: disp.transportCo2eKg,
      receiptFingerprint: disp.receiptFingerprint,
      note: "Demo pickup dispatch confirmed by visitor in VerdeHaul's own window (contact details stayed private).",
    };
  }

  static hostOf(origin) {
    try {
      return new URL(origin).host;
    } catch {
      return "another site";
    }
  }

  static element(tag, text, className = "") {
    const el = document.createElement(tag);
    el.textContent = text;
    if (className) el.className = className;
    return el;
  }

  static message(name) {
    const line = DispatchWindow.element("p", "", "feedback error");
    line.id = `write-${name}-error`;
    line.hidden = true;
    return line;
  }
}
