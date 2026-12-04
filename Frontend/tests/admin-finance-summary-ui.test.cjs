"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "agenda.html"), "utf8");
const agenda = fs.readFileSync(path.join(root, "agenda.js"), "utf8");
const source = fs.readFileSync(path.join(root, "shared", "admin-finance-summary.js"), "utf8");
const styles = fs.readFileSync(path.join(root, "styles.css"), "utf8");

class FakeClassList {
  constructor(values = []) { this.values = new Set(values); }
  add(...values) { values.forEach((value) => this.values.add(value)); }
  remove(...values) { values.forEach((value) => this.values.delete(value)); }
  contains(value) { return this.values.has(value); }
  toggle(value, force) {
    if (force === true) this.values.add(value);
    else if (force === false) this.values.delete(value);
    else if (this.values.has(value)) this.values.delete(value); else this.values.add(value);
  }
}

class FakeNode {
  constructor({ hidden = false } = {}) {
    this.value = ""; this.textContent = ""; this.innerHTML = ""; this.disabled = false;
    this.attributes = {}; this.listeners = {}; this.classList = new FakeClassList(hidden ? ["hidden"] : []);
  }
  addEventListener(type, listener) { (this.listeners[type] ||= []).push(listener); }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name]; }
  focus() { this.focused = true; }
  select() { this.selected = true; }
  remove() { this.removed = true; }
}

function fixture(overrides = {}) {
  const base = {
    period: { from: "2026-08-17", to: "2026-08-23", timezone: "America/Mexico_City" },
    totals: { openingFund: 2000, serviceRevenue: 10000, cashRevenue: 6000, transferRevenue: 4000, unclassifiedRevenue: 0, expenses: 3000, netCash: 3000, cashToDeliver: 3000, expectedCash: 5000, totalNewMoneyReceived: 10000, giftCardSalesCash: 0, giftCardSalesTransfer: 0, giftCardApplied: 0, refundCashDisbursed: 0, refundTransferDisbursed: 0 },
    metrics: { appointmentsCompleted: 2, appointmentsWithAmount: 1, appointmentsWithoutAmount: 1, activeExpenses: 1 },
    days: [
      {
        date: "2026-08-17", serviceRevenue: 10000, cashRevenue: 6000, transferRevenue: 4000, unclassifiedRevenue: 0, expensesTotal: 3000, cashMovement: 3000,
        appointments: [
          { id: "a1", date: "2026-08-17", time: "09:00", customer: "Aracely", description: "Estética", items: [{ type: "pet", name: "Kayse" }, { type: "pet", name: "Mila" }], amountCharged: 10000, amountStatus: "recorded", paymentMethod: "cash", rewardApplied: false },
          { id: "a2", date: "2026-08-17", time: "", customer: "Carlos", description: "Lavado", items: [{ type: "vehicle", name: "BYD" }], amountCharged: null, amountStatus: "missing", paymentMethod: null, rewardApplied: false }
        ],
        expenses: [{ id: "e1", description: "Gasolina", expenseDate: "2026-08-17", amount: 3000, hasTicket: true }]
      },
      ...Array.from({ length: 6 }, (_, index) => ({ date: `2026-08-${18 + index}`, serviceRevenue: 0, cashRevenue: 0, transferRevenue: 0, unclassifiedRevenue: 0, expensesTotal: 0, cashMovement: 0, appointments: [], expenses: [] }))
    ]
  };
  const result = { ...base, ...overrides, totals: { ...base.totals, ...(overrides.totals || {}) }, metrics: { ...base.metrics, ...(overrides.metrics || {}) } };
  if (!Object.hasOwn(overrides.totals || {}, "totalNewMoneyReceived")) result.totals.totalNewMoneyReceived = result.totals.cashRevenue + result.totals.transferRevenue;
  if (!Object.hasOwn(overrides.totals || {}, "netCash")) result.totals.netCash = result.totals.cashRevenue - result.totals.refundCashDisbursed - result.totals.expenses;
  if (!Object.hasOwn(overrides.totals || {}, "cashToDeliver")) result.totals.cashToDeliver = result.totals.netCash;
  return result;
}

function rangedFixture(from, to) {
  const data = fixture({ period: { from, to, timezone: "America/Mexico_City" } });
  const start = Date.parse(`${from}T00:00:00Z`); const end = Date.parse(`${to}T00:00:00Z`);
  data.days = Array.from({ length: Math.round((end - start) / 86400000) + 1 }, (_, index) => {
    const date = new Date(start + index * 86400000).toISOString().slice(0, 10);
    return index === 0 ? { ...data.days[0], date } : { date, serviceRevenue: 0, cashRevenue: 0, transferRevenue: 0, unclassifiedRevenue: 0, expensesTotal: 0, cashMovement: 0, appointments: [], expenses: [] };
  });
  return data;
}

function setup({ clipboard, open } = {}) {
  const ids = ["financeSummaryForm", "financeSummaryFrom", "financeSummaryTo", "financeSummarySubmit", "financeSummaryStatus", "financeSummaryResult",
    "financeSummaryGenerateActions", "financeSummaryGenerate", "financeSummaryMessagePreview", "financeSummaryMessageBack", "financeSummaryMessageTitle",
    "financeSummaryMessageText", "financeSummaryMessageStatus", "financeSummaryMessageCopy", "financeSummaryMessageWhatsapp"];
  const hidden = new Set(["financeSummaryResult", "financeSummaryGenerateActions", "financeSummaryMessagePreview"]);
  const nodes = Object.fromEntries(ids.map((id) => [id, new FakeNode({ hidden: hidden.has(id) })]));
  const documentListeners = {};
  const document = { getElementById: (id) => nodes[id] || null, addEventListener: (type, listener) => { (documentListeners[type] ||= []).push(listener); } };
  const browser = { document, navigator: { clipboard }, open, setTimeout, clearTimeout };
  vm.runInNewContext(source, { window: browser, globalThis: browser, document, Intl, Date, AbortController, TypeError, Number, Math, URLSearchParams });
  const summary = browser.WoofWashAdminFinanceSummary;
  return { summary, nodes, documentListeners };
}

test("tercera tab Resumen comparte tablist y panel accesible sin crear otro modal", () => {
  assert.match(html, /id="weeklyRevenueSummaryTab"[^>]+role="tab"[^>]+aria-controls="weeklyRevenueSummaryPanel"/);
  assert.match(html, /id="weeklyRevenueSummaryPanel"[^>]+role="tabpanel"[^>]+aria-labelledby="weeklyRevenueSummaryTab"/);
  assert.equal((html.match(/id="weeklyRevenueModal"/g) || []).length, 1);
  assert.match(html, /shared\/admin-finance-summary\.js/);
  assert.match(agenda, /activarWeeklyRevenueTab\("summary"\)/);
});

test("validación cubre ambas fechas, inversión, siete días y futuro en México", () => {
  const { summary } = setup();
  assert.equal(summary.validateRange("", ""), "Selecciona ambas fechas.");
  assert.equal(summary.validateRange("2026-08-20", "2026-08-19", "2026-08-21"), "La fecha inicial no puede ser posterior a la fecha final.");
  assert.equal(summary.validateRange("2025-12-31", "2026-08-21", "2026-08-21"), "");
  assert.equal(summary.validateRange("2026-08-21", "2026-08-22", "2026-08-21"), "No puedes consultar fechas futuras.");
  assert.equal(summary.validateRange("2026-08-15", "2026-08-21", "2026-08-21"), "");
  assert.equal(summary.todayInMexico(new Date("2026-08-21T05:59:00Z")), "2026-08-20");
});

test("render usa exclusivamente totales backend, fórmula visual y métricas reales", () => {
  const { summary, nodes } = setup();
  summary.renderSummary(fixture());
  const output = nodes.financeSummaryResult.innerHTML;
  for (const text of ["Fondo inicial", "Dinero nuevo recibido", "Efectivo", "Transferencias", "Gastos", "Efectivo neto", "Efectivo total esperado", "$2,000.00", "$10,000.00", "$3,000.00", "$5,000.00"]) assert.match(output, new RegExp(text.replace("$", "\\$")));
  assert.match(output, /Efectivo neto \+ fondo fijo = efectivo total esperado/i);
  assert.match(output, /<strong>2<\/strong> Citas completadas/);
  assert.match(output, /<strong>1<\/strong> Sin monto registrado/);
});

test("DTO inconsistente o malformado se rechaza sin sustituir expectedCash", () => {
  const { summary } = setup();
  assert.equal(summary.validSummary(fixture()), true);
  assert.equal(summary.validSummary(fixture({ totals: { expectedCash: 9999 } })), false);
  assert.equal(summary.validSummary({ totals: {}, metrics: {}, days: null }), false);
  assert.equal(summary.validSummary(fixture({ totals: { serviceRevenue: "10000" } })), false);
  const malformedDays = fixture(); malformedDays.days[0].appointments = null;
  assert.equal(summary.validSummary(malformedDays), false);
});

test("centavos aceptan decimales exactos y rechazan NaN, infinitos, strings y null", () => {
  const { summary } = setup();
  const decimal = fixture({ totals: { serviceRevenue: 0.3, cashRevenue: 0.3, transferRevenue: 0, unclassifiedRevenue: 0, expenses: 0.2, expectedCash: 2000.1 } });
  decimal.days[0].serviceRevenue = 0.3; decimal.days[0].cashRevenue = 0.3; decimal.days[0].transferRevenue = 0; decimal.days[0].expensesTotal = 0.2; decimal.days[0].cashMovement = 0.1;
  decimal.days[0].appointments[0].amountCharged = 0.3; decimal.days[0].expenses[0].amount = 0.2;
  assert.equal(summary.validSummary(decimal), true);
  for (const invalid of [NaN, Infinity, -Infinity, "2000", null]) {
    const data = fixture({ totals: { openingFund: invalid } });
    assert.equal(summary.validSummary(data), false, String(invalid));
  }
  for (const root of [null, [], {}, "texto"]) assert.equal(summary.validSummary(root), false);
});

test("cero recorded muestra $0.00, missing queda pendiente y fondo negativo no se clampa", () => {
  const { summary, nodes } = setup();
  const data = fixture({
    totals: { serviceRevenue: 0, cashRevenue: 0, transferRevenue: 0, unclassifiedRevenue: 0, expenses: 3500, expectedCash: -1500 },
    metrics: { appointmentsCompleted: 2, appointmentsWithAmount: 1, appointmentsWithoutAmount: 1, activeExpenses: 1 }
  });
  data.days[0].serviceRevenue = 0; data.days[0].cashRevenue = 0; data.days[0].transferRevenue = 0; data.days[0].expensesTotal = 3500; data.days[0].cashMovement = -3500;
  data.days[0].appointments[0].amountCharged = 0; data.days[0].appointments[0].rewardApplied = true;
  data.days[0].expenses[0].amount = 3500;
  summary.renderSummary(data);
  assert.match(nodes.financeSummaryResult.innerHTML, /\$0\.00/);
  assert.match(nodes.financeSummaryResult.innerHTML, /Servicio gratis/);
  assert.match(nodes.financeSummaryResult.innerHTML, /Sin monto registrado/);
  assert.match(nodes.financeSummaryResult.innerHTML, /-\$1,500\.00/);
});

test("todos los días se renderizan, sólo el primero con movimientos abre y accordion usa button", () => {
  const { summary, nodes } = setup(); summary.renderSummary(fixture());
  const output = nodes.financeSummaryResult.innerHTML;
  assert.equal((output.match(/class="finance-summary-day/g) || []).length >= 7, true);
  assert.equal((output.match(/aria-expanded="true"/g) || []).length, 1);
  assert.match(output, /<button type="button" class="finance-summary-day-toggle"/);
  assert.match(output, /Sin movimientos/);
  assert.match(output, /Movimiento de efectivo/);
  assert.doesNotMatch(output, /saldo acumulado|fondo final del/i);
});

test("periodo totalmente vacío conserva cards y muestra empty state", () => {
  const { summary, nodes } = setup();
  const data = fixture({ totals: { serviceRevenue: 0, cashRevenue: 0, transferRevenue: 0, unclassifiedRevenue: 0, expenses: 0, expectedCash: 2000 }, metrics: { appointmentsCompleted: 0, appointmentsWithAmount: 0, appointmentsWithoutAmount: 0, activeExpenses: 0 } });
  data.days = data.days.map((day) => ({ ...day, serviceRevenue: 0, cashRevenue: 0, transferRevenue: 0, unclassifiedRevenue: 0, expensesTotal: 0, cashMovement: 0, appointments: [], expenses: [] }));
  summary.renderSummary(data);
  assert.match(nodes.financeSummaryResult.innerHTML, /No hubo ingresos ni gastos registrados en este periodo/);
  assert.match(nodes.financeSummaryResult.innerHTML, /\$2,000\.00/);
});

test("alerta usa singular, plural y desaparece en cero; cero sin reward no inventa premio", () => {
  const { summary, nodes } = setup();
  summary.renderSummary(fixture());
  assert.match(nodes.financeSummaryResult.innerHTML, /Hay 1 cita completada/);
  const plural = fixture({ metrics: { appointmentsCompleted: 2, appointmentsWithAmount: 0, appointmentsWithoutAmount: 2 } });
  plural.days[0].appointments[0].amountStatus = "missing"; plural.days[0].appointments[0].amountCharged = null;
  plural.totals.serviceRevenue = 0; plural.totals.cashRevenue = 0; plural.totals.transferRevenue = 0; plural.totals.totalNewMoneyReceived = 0; plural.totals.netCash = -3000; plural.totals.cashToDeliver = -3000; plural.totals.expectedCash = -1000; plural.days[0].serviceRevenue = 0; plural.days[0].cashRevenue = 0; plural.days[0].transferRevenue = 0; plural.days[0].cashMovement = -3000;
  summary.renderSummary(plural); assert.match(nodes.financeSummaryResult.innerHTML, /Hay 2 citas completadas/);
  const zero = fixture({ totals: { serviceRevenue: 0, cashRevenue: 0, transferRevenue: 0, unclassifiedRevenue: 0, expenses: 3000, expectedCash: -1000 }, metrics: { appointmentsCompleted: 1, appointmentsWithAmount: 1, appointmentsWithoutAmount: 0 } });
  zero.days[0].appointments = [zero.days[0].appointments[0]]; zero.days[0].appointments[0].amountCharged = 0; zero.days[0].appointments[0].rewardApplied = false;
  zero.days[0].serviceRevenue = 0; zero.days[0].cashRevenue = 0; zero.days[0].transferRevenue = 0; zero.days[0].cashMovement = -3000;
  summary.renderSummary(zero);
  assert.doesNotMatch(nodes.financeSummaryResult.innerHTML, /Hay \d+ citas?|Servicio gratis/);
});

test("XSS y textos largos quedan escapados como texto y CSS permite wrap", () => {
  const { summary, nodes } = setup(); const data = fixture();
  data.days[0].appointments[0].customer = "<script>alert(1)</script>";
  data.days[0].expenses[0].description = `<img src=x onerror=alert(1)>${"x".repeat(200)}`;
  summary.renderSummary(data);
  assert.doesNotMatch(nodes.financeSummaryResult.innerHTML, /<script>|<img /);
  assert.match(nodes.financeSummaryResult.innerHTML, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(nodes.financeSummaryResult.innerHTML, /&amp;lt;script/);
  assert.match(styles, /\.finance-summary-entry[\s\S]+overflow-wrap: anywhere/);
});

test("moneda y fechas civiles cubren cero, fracciones, negativos, bisiesto, mes y año", () => {
  const { summary } = setup();
  assert.deepEqual([0, 0.5, 1000, 1000.1, -1500].map(summary.formatMoney), ["$0.00", "$0.50", "$1,000.00", "$1,000.10", "-$1,500.00"]);
  assert.equal(summary.validateRange("2028-02-29", "2028-02-29", "2028-03-01"), "");
  assert.equal(summary.validateRange("2026-08-30", "2026-09-05", "2026-09-05"), "");
  assert.equal(summary.validateRange("2025-12-29", "2026-01-04", "2026-01-04"), "");
  assert.notEqual(summary.formatCivilDate("2028-02-29"), "Fecha inválida");
});

test("7 días con 100 citas y 100 gastos renderizan en tiempo razonable sin URLs de ticket", () => {
  const { summary, nodes } = setup(); const data = rangedFixture("2026-08-15", "2026-08-21");
  data.days[0].appointments = Array.from({ length: 100 }, (_, index) => ({ id: `a${index}`, date: "2026-08-15", time: "09:00", customer: `Cliente ${index}`, description: "Servicio", items: [{ type: "pet", name: `Mascota ${index}` }], amountCharged: 10, amountStatus: "recorded", paymentMethod: "cash", rewardApplied: false }));
  data.days[0].expenses = Array.from({ length: 100 }, (_, index) => ({ id: `e${index}`, description: `Gasto ${index}`, expenseDate: "2026-08-15", amount: 5, hasTicket: index % 2 === 0 }));
  data.days[0].serviceRevenue = 1000; data.days[0].cashRevenue = 1000; data.days[0].transferRevenue = 0; data.days[0].expensesTotal = 500; data.days[0].cashMovement = 500;
  data.totals.serviceRevenue = 1000; data.totals.cashRevenue = 1000; data.totals.transferRevenue = 0; data.totals.totalNewMoneyReceived = 1000; data.totals.expenses = 500; data.totals.netCash = 500; data.totals.cashToDeliver = 500; data.totals.expectedCash = 2500;
  data.metrics = { appointmentsCompleted: 100, appointmentsWithAmount: 100, appointmentsWithoutAmount: 0, activeExpenses: 100 };
  const started = performance.now(); summary.renderSummary(data); const elapsed = performance.now() - started;
  assert.ok(elapsed < 1000, `render tardó ${elapsed}ms`);
  assert.doesNotMatch(nodes.financeSummaryResult.innerHTML, /https?:|ticketPublicId|temporary/i);
});

test("entrada inicial es lazy, usa rango semanal y hace un único GET codificado", async () => {
  const { summary, nodes } = setup(); const calls = [];
  const response = rangedFixture("2026-08-17", "2026-08-21");
  summary.init({ fetcher: async (url) => { calls.push(url); return response; }, getInitialRange: async () => ({ from: "2026-08-17", to: "2026-08-21" }) });
  assert.equal(calls.length, 0);
  await summary.activate();
  assert.equal(nodes.financeSummaryFrom.value, "2026-08-17"); assert.equal(nodes.financeSummaryTo.value, "2026-08-21");
  assert.deepEqual(calls, ["/admin/finance/summary?from=2026-08-17&to=2026-08-21"]);
  assert.equal(nodes.financeSummarySubmit.textContent, "Consultar periodo");
});

test("cambiar inputs no consulta y cache se reutiliza hasta invalidación", async () => {
  const { summary, nodes } = setup(); let calls = 0;
  nodes.financeSummaryFrom.value = "2026-08-17"; nodes.financeSummaryTo.value = "2026-08-21";
  const response = rangedFixture("2026-08-17", "2026-08-21");
  summary.init({ fetcher: async () => { calls += 1; return response; }, getInitialRange: async () => null });
  await summary.activate(); assert.equal(calls, 1);
  summary.deactivate(); await summary.activate(); assert.equal(calls, 1);
  nodes.financeSummaryFrom.value = "2026-08-16"; assert.equal(calls, 1);
  nodes.financeSummaryFrom.value = "2026-08-17"; summary.invalidate(); await summary.activate(); assert.equal(calls, 2);
});

test("cambiar inputs oculta el resultado A sin atribuirlo a B y consultar refresca incluso el mismo rango", async () => {
  const { summary, nodes } = setup(); let calls = 0;
  nodes.financeSummaryFrom.value = "2026-08-17"; nodes.financeSummaryTo.value = "2026-08-21";
  summary.init({ fetcher: async () => { calls += 1; return rangedFixture("2026-08-17", "2026-08-21"); }, getInitialRange: async () => null });
  await summary.activate();
  assert.equal(nodes.financeSummaryResult.classList.contains("hidden"), false);
  nodes.financeSummaryFrom.value = "2026-08-16";
  nodes.financeSummaryFrom.listeners.change[0]({});
  assert.equal(calls, 1);
  assert.equal(nodes.financeSummaryResult.classList.contains("hidden"), true);
  assert.match(nodes.financeSummaryStatus.textContent, /fechas cambiaron/i);
  nodes.financeSummaryFrom.value = "2026-08-17";
  await summary._load({ force: true });
  assert.equal(calls, 2, "Consultar explícitamente debe refrescar el rango actual");
});

test("semana completamente futura cae a hoy México sin producir from mayor que to", async () => {
  const { summary, nodes } = setup(); const calls = [];
  const today = summary.todayInMexico();
  summary.init({
    fetcher: async (url) => { calls.push(url); return rangedFixture(today, today); },
    getInitialRange: async () => ({ from: "2099-01-01", to: "2099-01-07" })
  });
  await summary.activate();
  assert.equal(nodes.financeSummaryFrom.value, today);
  assert.equal(nodes.financeSummaryTo.value, today);
  assert.equal(calls.length, 1);
});

test("submit duplicado mientras existe request conserva un único GET lógico", async () => {
  const { summary, nodes } = setup(); let resolveRequest; let calls = 0;
  nodes.financeSummaryFrom.value = "2026-08-17"; nodes.financeSummaryTo.value = "2026-08-21";
  summary.init({ fetcher: () => { calls += 1; return new Promise((resolve) => { resolveRequest = resolve; }); }, getInitialRange: async () => null });
  const activating = summary.activate();
  const submit = nodes.financeSummaryForm.listeners.submit[0];
  submit({ preventDefault() {} }); submit({ preventDefault() {} });
  assert.equal(calls, 1);
  resolveRequest(rangedFixture("2026-08-17", "2026-08-21")); await activating;
});

test("respuesta vieja y respuesta posterior al cierre nunca reemplazan UI vigente", async () => {
  const { summary, nodes } = setup(); const pending = [];
  nodes.financeSummaryFrom.value = "2026-08-17"; nodes.financeSummaryTo.value = "2026-08-21";
  summary.init({ fetcher: (url, options) => new Promise((resolve) => pending.push({ url, options, resolve })), getInitialRange: async () => null });
  const first = summary.activate();
  nodes.financeSummaryFrom.value = "2026-08-14"; nodes.financeSummaryTo.value = "2026-08-20";
  const second = summary._load({ force: true });
  const newer = rangedFixture("2026-08-14", "2026-08-20");
  pending[1].resolve(newer); await second;
  assert.match(nodes.financeSummaryResult.innerHTML, /14 de agosto/);
  pending[0].resolve(rangedFixture("2026-08-17", "2026-08-21")); await first;
  assert.match(nodes.financeSummaryResult.innerHTML, /14 de agosto/);

  nodes.financeSummaryFrom.value = "2026-08-13"; nodes.financeSummaryTo.value = "2026-08-19";
  const closing = summary._load({ force: true }); summary.deactivate(); pending[2].resolve(rangedFixture("2026-08-13", "2026-08-19")); await closing;
  assert.match(nodes.financeSummaryResult.innerHTML, /14 de agosto/);
});

test("errores 400, 429, network y DTO inválido restauran controles con mensaje interno", async () => {
  for (const [error, message] of [
    [Object.assign(new Error(), { status: 400 }), "Revisa las fechas seleccionadas"],
    [Object.assign(new Error(), { status: 429 }), "demasiadas consultas"],
    [new TypeError("network"), "No fue posible generar el resumen financiero"],
    [null, "datos financieros recibidos son inconsistentes"]
  ]) {
    const { summary, nodes } = setup(); nodes.financeSummaryFrom.value = "2026-08-17"; nodes.financeSummaryTo.value = "2026-08-21";
    summary.init({ fetcher: async () => { if (error) throw error; return {}; }, getInitialRange: async () => null });
    await summary.activate();
    assert.match(nodes.financeSummaryStatus.textContent, new RegExp(message, "i"));
    assert.equal(nodes.financeSummarySubmit.disabled, false);
  }
});

test("writes de Gastos e Ingresos invalidan sin cambiar de tab y listeners se registran una vez", () => {
  assert.match(agenda, /charged-amount[\s\S]+invalidarResumenFinanciero\(\)/);
  assert.match(agenda, /onFinanceDataChanged: invalidarResumenFinanciero/);
  assert.match(agenda, /function invalidarResumenFinanciero\(\)[\s\S]+try[\s\S]+invalidate[\s\S]+catch/);
  assert.match(source, /if \(state\.initialized\) return/);
  const expensesSource = fs.readFileSync(path.join(root, "shared", "admin-expenses.js"), "utf8");
  assert.match(expensesSource, /state\.onFinanceDataChanged\?\.\(\)/);
  assert.doesNotMatch(source, /localStorage|sessionStorage|indexedDB|console\.log/);
});

test("responsive cubre 320, 430 y 768 con controles táctiles y estilos encapsulados", () => {
  for (const width of [320, 430, 768]) assert.match(styles, new RegExp(`@media \\(max-width: ${width}px\\)[\\s\\S]+finance-summary-`));
  assert.match(styles, /\.finance-summary-range input[^{]*\{[^}]*min-height: 44px/);
  assert.match(styles, /\.finance-summary-day-toggle[^{]*\{[^}]*min-height: 64px/);
  assert.doesNotMatch(source, /Chart|canvas|getContext/);
});

test("builder puro produce el string básico completo sin consultar ni mutar el DTO", () => {
  const { summary } = setup(); const data = rangedFixture("2026-08-17", "2026-08-17");
  const before = JSON.stringify(data); const message = summary.buildFinanceSummaryMessage(data);
  for (const expected of ["🐾 WOOF & WASH", "• Aracely — Kayse y Mila — $10,000.00 · Efectivo", "Efectivo: $6,000.00",
    "Transferencias: $4,000.00", "💵 Dinero nuevo recibido: $10,000.00", "🧮 Efectivo neto: $3,000.00",
    "💰 Efectivo total esperado: $5,000.00", "📦 Efectivo a entregar: $3,000.00"]) assert.match(message, new RegExp(expected.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.equal(JSON.stringify(data), before);
  assert.doesNotMatch(source.match(/function buildFinanceSummaryMessage[\s\S]+?\n  }/)?.[0] || "", /fetch|agendaFetch|document|localStorage/);
});

test("mensaje lee asignaciones activas para pagos mixtos y Gift Card íntegra sin alterar totales", () => {
  const { summary } = setup();
  const data = rangedFixture("2026-08-17", "2026-08-17");
  data.days[0].appointments = [
    { ...data.days[0].appointments[0], customer: "Cesar Diaz", items: [{ name: "Maggie" }, { name: "Donatella" }], amountCharged: 700, paymentMethod: null, paymentAllocations: { giftCard: 450, cash: 250, transfer: 0 } },
    { ...data.days[0].appointments[0], id: "cash", amountCharged: 6178, paymentMethod: "cash" },
    { ...data.days[0].appointments[0], id: "transfer", amountCharged: 1347, paymentMethod: "transfer" }
  ];
  data.days[0].expenses = [];
  data.metrics = { ...data.metrics, appointmentsCompleted: 3, appointmentsWithAmount: 3, appointmentsWithoutAmount: 0, activeExpenses: 0 };
  data.days[0].serviceRevenue = 8225; data.days[0].cashRevenue = 6428; data.days[0].transferRevenue = 1347; data.days[0].expensesTotal = 0; data.days[0].cashMovement = 6428;
  Object.assign(data.totals, { serviceRevenue: 8225, cashRevenue: 6428, transferRevenue: 1347, totalNewMoneyReceived: 7775, giftCardApplied: 450, expenses: 0, netCash: 6428, cashToDeliver: 6428, expectedCash: 8428 });
  const totalsBefore = structuredClone(data.totals);
  const message = summary.buildFinanceSummaryMessage(data);
  assert.ok(message.includes("Cesar Diaz — Maggie y Donatella — $700.00 · Pago mixto (Gift Card: $450.00 + Efectivo: $250.00)"));
  for (const expected of ["Valor de servicios: $8,225.00", "Dinero nuevo recibido: $7,775.00", "Total ingresos en efectivo: $6,428.00", "Total ingresos por transferencia: $1,347.00", "Canjes Gift Card: $450.00", "Efectivo total esperado: $8,428.00"]) assert.ok(message.includes(expected), expected);
  assert.deepEqual(data.totals, totalsBefore);
  assert.doesNotMatch(message, /Forma de pago pendiente/);
  assert.deepEqual([
    { giftCard: 0, cash: 250, transfer: 450 },
    { giftCard: 450, cash: 0, transfer: 250 },
    { giftCard: 300, cash: 150, transfer: 250 },
    { giftCard: 700, cash: 0, transfer: 0 }
  ].map((paymentAllocations) => summary.formatAppointmentPayment({ paymentAllocations })), [
    "Pago mixto (Efectivo: $250.00 + Transferencia: $450.00)",
    "Pago mixto (Gift Card: $450.00 + Transferencia: $250.00)",
    "Pago mixto (Gift Card: $300.00 + Efectivo: $150.00 + Transferencia: $250.00)",
    "Gift Card: $700.00"
  ]);
});

test("mensaje concilia 10,000 efectivo, 8,000 transferencia, 3,500 gastos y una corrección de 500", () => {
  const { summary } = setup();
  const before = fixture({
    totals: {
      serviceRevenue: 18000, cashRevenue: 10000, transferRevenue: 8000,
      unclassifiedRevenue: 0, expenses: 3500, expectedCash: 8500
    },
    metrics: { appointmentsCompleted: 3, appointmentsWithAmount: 3, appointmentsWithoutAmount: 0, activeExpenses: 1 }
  });
  before.days[0] = {
    ...before.days[0],
    serviceRevenue: 18000,
    cashRevenue: 10000,
    transferRevenue: 8000,
    expensesTotal: 3500,
    cashMovement: 6500,
    appointments: [
      { ...before.days[0].appointments[0], id: "cash-9500", amountCharged: 9500, paymentMethod: "cash" },
      { ...before.days[0].appointments[0], id: "cash-500", amountCharged: 500, paymentMethod: "cash" },
      { ...before.days[0].appointments[0], id: "transfer-8000", amountCharged: 8000, paymentMethod: "transfer" }
    ]
  };
  before.days[0].expenses[0].amount = 3500;
  assert.equal(summary.validSummary(before), true);
  const beforeMessage = summary.buildFinanceSummaryMessage(before);
  for (const expected of [
    "Total ingresos en efectivo: $10,000.00",
    "Total ingresos por transferencia: $8,000.00",
    "Total de gastos: $3,500.00",
    "Efectivo neto: $6,500.00",
    "Fondo fijo que permanece con Leo: $2,000.00",
    "Efectivo total esperado: $8,500.00",
    "Efectivo a entregar: $6,500.00"
  ]) assert.ok(beforeMessage.includes(expected), expected);
  assert.equal((beforeMessage.match(/Fondo fijo que permanece con Leo:/g) || []).length, 1);

  const after = structuredClone(before);
  after.totals.cashRevenue = 9500;
  after.totals.transferRevenue = 8500;
  after.totals.netCash = 6000;
  after.totals.cashToDeliver = 6000;
  after.totals.expectedCash = 8000;
  after.days[0].appointments[1].paymentMethod = "transfer";
  after.days[1] = {
    ...after.days[1],
    cashRevenue: -500,
    transferRevenue: 500,
    cashMovement: -500
  };
  assert.equal(summary.validSummary(after), true);
  const afterMessage = summary.buildFinanceSummaryMessage(after);
  for (const expected of [
    "Total ingresos en efectivo: $9,500.00",
    "Total ingresos por transferencia: $8,500.00",
    "Total de gastos: $3,500.00",
    "Efectivo neto: $6,000.00",
    "Efectivo total esperado: $8,000.00",
    "Efectivo a entregar: $6,000.00",
    "Martes 18 de agosto",
    "Efectivo: -$500.00",
    "Transferencias: $500.00"
  ]) assert.ok(afterMessage.includes(expected), expected);
  assert.equal((afterMessage.match(/Fondo fijo que permanece con Leo:/g) || []).length, 1);
});

test("periodos civiles cubren mismo día, mes, cruce de mes y cruce de año", () => {
  const { summary } = setup();
  assert.equal(summary.formatMessagePeriod("2026-08-17", "2026-08-17"), "17 de agosto de 2026");
  assert.equal(summary.formatMessagePeriod("2026-08-17", "2026-08-23"), "Del 17 al 23 de agosto de 2026");
  assert.equal(summary.formatMessagePeriod("2026-08-30", "2026-09-05"), "Del 30 de agosto al 5 de septiembre de 2026");
  assert.equal(summary.formatMessagePeriod("2025-12-29", "2026-01-04"), "Del 29 de diciembre de 2025 al 4 de enero de 2026");
});

test("builder omite días vacíos, distingue cero, reward, missing, negativos y plural", () => {
  const { summary } = setup(); const data = fixture({
    totals: { serviceRevenue: 0, cashRevenue: 0, transferRevenue: 0, unclassifiedRevenue: 0, expenses: 3500, expectedCash: -1500 },
    metrics: { appointmentsCompleted: 2, appointmentsWithAmount: 1, appointmentsWithoutAmount: 1, activeExpenses: 1 }
  });
  data.days[0].serviceRevenue = 0; data.days[0].cashRevenue = 0; data.days[0].transferRevenue = 0; data.days[0].expensesTotal = 3500; data.days[0].cashMovement = -3500;
  data.days[0].appointments[0].amountCharged = 0; data.days[0].appointments[0].rewardApplied = true; data.days[0].expenses[0].amount = 3500;
  const message = summary.buildFinanceSummaryMessage(data);
  assert.match(message, /\$0\.00 · Efectivo \(servicio gratis\)/); assert.match(message, /⚠️ Sin monto registrado/);
  assert.match(message, /Movimiento de efectivo del día: -\$3,500\.00/); assert.match(message, /Efectivo total esperado: -\$1,500\.00/);
  assert.doesNotMatch(message, /Martes 18|Sin movimientos|comprobante|ticket/i);
  const plural = structuredClone(data); plural.metrics.appointmentsWithAmount = 0; plural.metrics.appointmentsWithoutAmount = 2;
  plural.days[0].appointments[0].amountStatus = "missing"; plural.days[0].appointments[0].amountCharged = null;
  assert.match(summary.buildFinanceSummaryMessage(plural), /2 citas completadas quedaron/);
});

test("periodo vacío genera mensaje compacto con totales backend", () => {
  const { summary } = setup(); const data = fixture({ totals: { serviceRevenue: 0, cashRevenue: 0, transferRevenue: 0, unclassifiedRevenue: 0, expenses: 0, expectedCash: 2000 }, metrics: { appointmentsCompleted: 0, appointmentsWithAmount: 0, appointmentsWithoutAmount: 0, activeExpenses: 0 } });
  data.days = data.days.map((day) => ({ ...day, serviceRevenue: 0, cashRevenue: 0, transferRevenue: 0, unclassifiedRevenue: 0, expensesTotal: 0, cashMovement: 0, appointments: [], expenses: [] }));
  const message = summary.buildFinanceSummaryMessage(data);
  assert.match(message, /No hubo ingresos ni gastos registrados/); assert.match(message, /Efectivo total esperado: \$2,000\.00/); assert.match(message, /Efectivo a entregar: \$0\.00/);
  assert.doesNotMatch(message, /Movimiento de efectivo del día|⚠️/);
});

test("texto hostil conserva caracteres y normaliza saltos sin HTML ni entidades", () => {
  const { summary } = setup(); const data = rangedFixture("2026-08-17", "2026-08-17");
  data.days[0].appointments[0].customer = "Carlos & Ana <Test>\n\t 100% + 🐾";
  data.days[0].appointments[0].items = [{ name: "Kayse\r\n*especial*" }, { name: "Mila" }, { name: "Thor" }];
  data.days[0].expenses[0].description = "Gasolina\n<script>alert(1)</script>";
  const message = summary.buildFinanceSummaryMessage(data);
  assert.match(message, /Carlos & Ana <Test> 100% \+ 🐾/); assert.match(message, /Kayse \*especial\*, Mila y Thor/);
  assert.match(message, /Gasolina <script>alert\(1\)<\/script>/); assert.doesNotMatch(message, /&lt;|\r|\t/);
});

test("preview, portapapeles y WhatsApp comparten exactamente un string sin GET ni doble encode", async () => {
  const copied = []; const opened = []; const { summary, nodes } = setup({ clipboard: { writeText: async (value) => copied.push(value) }, open: (...args) => opened.push(args) });
  let gets = 0; nodes.financeSummaryFrom.value = "2026-08-17"; nodes.financeSummaryTo.value = "2026-08-21";
  const data = rangedFixture("2026-08-17", "2026-08-21"); data.days[0].appointments[0].customer = "Ana & Beto 50% + 🐾";
  summary.init({ fetcher: async () => { gets += 1; return data; }, getInitialRange: async () => null }); await summary.activate();
  nodes.financeSummaryGenerate.listeners.click[0](); const preview = nodes.financeSummaryMessageText.textContent;
  await nodes.financeSummaryMessageCopy.listeners.click[0](); nodes.financeSummaryMessageWhatsapp.listeners.click[0]();
  assert.equal(gets, 1); assert.deepEqual(copied, [preview]); assert.equal(opened.length, 1);
  assert.equal(opened[0][0].startsWith("https://wa.me/?text="), true); assert.equal(decodeURIComponent(opened[0][0].split("?text=")[1]), preview);
  assert.deepEqual(opened[0].slice(1), ["_blank", "noopener,noreferrer"]);
});

test("invalidación y cambio de inputs bloquean generar, copiar y WhatsApp hasta refetch", async () => {
  const copied = []; const opened = []; const { summary, nodes } = setup({ clipboard: { writeText: async (value) => copied.push(value) }, open: (...args) => opened.push(args) });
  const responses = [rangedFixture("2026-08-17", "2026-08-21"), rangedFixture("2026-08-17", "2026-08-21")]; responses[1].totals.serviceRevenue = 11000; responses[1].totals.cashRevenue = 7000; responses[1].totals.totalNewMoneyReceived = 11000; responses[1].totals.netCash = 4000; responses[1].totals.cashToDeliver = 4000; responses[1].totals.expectedCash = 6000; responses[1].days[0].serviceRevenue = 11000; responses[1].days[0].cashRevenue = 7000; responses[1].days[0].cashMovement = 4000; responses[1].days[0].appointments[0].amountCharged = 11000;
  nodes.financeSummaryFrom.value = "2026-08-17"; nodes.financeSummaryTo.value = "2026-08-21";
  summary.init({ fetcher: async () => responses.shift(), getInitialRange: async () => null }); await summary.activate();
  nodes.financeSummaryGenerate.listeners.click[0](); summary.invalidate();
  assert.equal(nodes.financeSummaryMessageCopy.disabled, true); assert.match(nodes.financeSummaryMessageStatus.textContent, /datos cambiaron/i);
  await summary._copyMessage(); summary._shareMessageWhatsapp(); assert.equal(copied.length, 0); assert.equal(opened.length, 0);
  summary._showSummaryView(); await summary._load({ force: true }); nodes.financeSummaryGenerate.listeners.click[0]();
  assert.match(nodes.financeSummaryMessageText.textContent, /Dinero nuevo recibido: \$11,000\.00/);
  summary._showSummaryView(); nodes.financeSummaryFrom.value = "2026-08-16"; nodes.financeSummaryFrom.listeners.change[0]();
  assert.equal(nodes.financeSummaryGenerateActions.classList.contains("hidden"), true);
});

test("mensaje largo no se trunca y bloquea sólo WhatsApp", async () => {
  const copied = []; const opened = []; const { summary, nodes } = setup({ clipboard: { writeText: async (value) => copied.push(value) }, open: (...args) => opened.push(args) });
  const data = rangedFixture("2026-08-17", "2026-08-21"); const original = data.days[0].appointments[0];
  data.days[0].appointments = Array.from({ length: 80 }, (_, index) => ({ ...original, customer: `Cliente ${index} ${"nombre largo ".repeat(8)}`, amountCharged: 125 }));
  data.metrics.appointmentsCompleted = 80; data.metrics.appointmentsWithAmount = 80; data.metrics.appointmentsWithoutAmount = 0;
  data.totals.serviceRevenue = 10000; data.days[0].serviceRevenue = 10000; data.days[0].cashMovement = 3000;
  nodes.financeSummaryFrom.value = "2026-08-17"; nodes.financeSummaryTo.value = "2026-08-21";
  summary.init({ fetcher: async () => data, getInitialRange: async () => null }); await summary.activate(); nodes.financeSummaryGenerate.listeners.click[0]();
  const full = nodes.financeSummaryMessageText.textContent; assert.equal(full.includes("Cliente 79"), true);
  summary._shareMessageWhatsapp(); assert.equal(opened.length, 0); assert.match(nodes.financeSummaryMessageStatus.textContent, /muy extenso/i);
  await summary._copyMessage(); assert.deepEqual(copied, [full]);
});

test("cerrar o abandonar Resumen libera el mensaje financiero retenido en el DOM", async () => {
  const { summary, nodes } = setup(); nodes.financeSummaryFrom.value = "2026-08-17"; nodes.financeSummaryTo.value = "2026-08-21";
  summary.init({ fetcher: async () => rangedFixture("2026-08-17", "2026-08-21"), getInitialRange: async () => null });
  await summary.activate(); nodes.financeSummaryGenerate.listeners.click[0]();
  assert.match(nodes.financeSummaryMessageText.textContent, /WOOF & WASH/);
  summary.deactivate();
  assert.equal(nodes.financeSummaryMessageText.textContent, ""); assert.equal(summary._state.message, "");
  assert.equal(nodes.financeSummaryMessageCopy.disabled, true); assert.equal(nodes.financeSummaryMessageWhatsapp.disabled, true);
});
