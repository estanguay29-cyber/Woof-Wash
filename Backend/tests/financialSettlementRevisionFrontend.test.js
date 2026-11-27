"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const frontend = path.join(__dirname, "..", "..", "Frontend");
const agendaHtml = fs.readFileSync(path.join(frontend, "agenda.html"), "utf8");
const agendaJs = fs.readFileSync(path.join(frontend, "agenda.js"), "utf8");
const styles = fs.readFileSync(path.join(frontend, "styles.css"), "utf8");
const server = fs.readFileSync(path.join(__dirname, "..", "server.js"), "utf8");

function sliceFunction(source, name, nextName) {
  const start = source.indexOf(`function ${name}`);
  const end = nextName ? source.indexOf(`function ${nextName}`, start + 1) : source.length;
  assert.notEqual(start, -1, `No se encontró ${name}`);
  assert.notEqual(end, -1, `No se encontró el límite de ${name}`);
  return source.slice(start, end);
}

test("el modal administrativo conserva importe, exige motivo y confirmación explícita", () => {
  assert.match(agendaHtml, /id="agendaSettlementRevisionAmount"[^>]+readonly/);
  assert.match(agendaHtml, /id="agendaSettlementRevisionCurrentMethod"[^>]+readonly/);
  assert.match(agendaHtml, /id="agendaSettlementRevisionReason"[^>]+minlength="3"[^>]+maxlength="300"[^>]+required/);
  assert.match(agendaHtml, /id="agendaSettlementRevisionConfirm"[^>]+type="checkbox"[^>]+required/);
  assert.match(agendaHtml, /El total de la venta no cambia/);
  assert.match(agendaHtml, /No se registra una devolución física ni una nueva venta/);
});

test("Agenda e Ingreso semanal reutilizan el mismo flujo autorizado", () => {
  assert.match(agendaJs, /data-weekly-revise[\s\S]+abrirCorreccionMetodoPago/);
  assert.match(agendaJs, /btnDetailReviseSettlement[\s\S]+abrirCorreccionMetodoPago/);
  assert.match(agendaJs, /activeSettlementId[\s\S]+financialVersion[\s\S]+\["cash", "transfer"\]/);
  assert.equal((agendaJs.match(/settlement-revision`/g) || []).length, 1);
  const mapper = sliceFunction(agendaJs, "mapearCitaApi", "construirQueryCitas");
  assert.match(mapper, /totalCobrado/);
  assert.match(mapper, /paymentMethod/);
  assert.match(mapper, /activeSettlementId/);
  assert.match(mapper, /financialVersion/);
});

test("la solicitud no envía importe y protege versión, idempotencia y doble envío", () => {
  const submit = sliceFunction(agendaJs, "enviarRevisionLiquidacion", "mostrarFeedbackDetalle");
  const requestBody = submit.slice(submit.indexOf("body: JSON.stringify"));
  assert.match(requestBody, /newPaymentMethod:\s*nextMethod/);
  assert.match(requestBody, /reason/);
  assert.match(requestBody, /expectedFinancialVersion/);
  assert.doesNotMatch(requestBody, /totalCobrado|serviceValueCents|amountCents/);
  assert.match(submit, /settlementRevisionSubmitting/);
  assert.match(submit, /Idempotency-Key/);
  assert.match(submit, /window\.confirm/);
});

test("la intención persistida no guarda el motivo interno ni permite perder otra operación incierta", () => {
  const open = sliceFunction(agendaJs, "abrirCorreccionMetodoPago", "enviarRevisionLiquidacion");
  const submit = sliceFunction(agendaJs, "enviarRevisionLiquidacion", "mostrarFeedbackDetalle");
  const persistedObject = submit.slice(submit.indexOf("const intent = {"), submit.indexOf("guardarIntentoRevisionLiquidacion"));
  assert.doesNotMatch(persistedObject, /reason|cliente|totalCobrado/);
  assert.match(open, /Existe una corrección financiera pendiente para otra cita/);
});

test("el diseño incluye adaptación móvil para el flujo de corrección", () => {
  assert.match(styles, /\.agenda-settlement-revision-panel/);
  assert.match(styles, /@media \(max-width: 640px\)[\s\S]+agenda-settlement-revision-modal/);
  assert.match(styles, /agenda-settlement-impact dl[\s\S]+grid-template-columns:\s*1fr/);
});

test("las referencias financieras nuevas permanecen fuera de DTOs de empleado y cliente", () => {
  const employee = server.slice(
    server.indexOf("function construirCitaEmpleado"),
    server.indexOf("function obtenerPrimerNombre")
  );
  const customer = server.slice(
    server.indexOf("function construirCitaClientePortal"),
    server.indexOf("function construirFiltroClienteRecompensa")
  );
  assert.doesNotMatch(employee, /activeSettlementId|financialVersion|paymentMethod/);
  assert.doesNotMatch(customer, /activeSettlementId|financialVersion/);
});
