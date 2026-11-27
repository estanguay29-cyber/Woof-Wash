"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const mongoose = require("mongoose");
const request = require("supertest");

const Appointment = require("../../Appointment");
const AppointmentPaymentSettlement = require("../../AppointmentPaymentSettlement");
const FinancialEntry = require("../../FinancialEntry");
const GiftCard = require("../../GiftCard");
const GiftCardDeliveryOutbox = require("../../GiftCardDeliveryOutbox");
const GiftCardMovement = require("../../GiftCardMovement");
const GiftCardRefund = require("../../GiftCardRefund");
const Expense = require("../../Expense");
const { createFinancialCommercialRouter } = require("../../routes/financialCommercialRouter");
const { createFinancialCommercialService } = require("../../services/financialCommercialService");
const { createFinancialAdminSummaryService } = require("../../services/financialAdminSummaryService");
const { createGiftCardDeliveryCryptoProvider } = require("../../services/giftCardDeliveryCryptoProvider");
const { calcularComisiones, calcularMetricasEmpleado } = require("../../services/employeeService");
const {
  closeIsolatedFinancialDatabase,
  openIsolatedFinancialDatabase,
  startIsolatedFinancialReplicaSet,
  stopIsolatedFinancialReplicaSet
} = require("./helpers/financialMongoHarness");

const ADMIN = new mongoose.Types.ObjectId("507f1f77bcf86cd799439011");
const OUTSIDER = new mongoose.Types.ObjectId("507f1f77bcf86cd799439012");
const ORIGINAL_DAY = new Date("2026-11-17T18:00:00.000Z");
const CORRECTION_DAY = new Date("2026-11-18T18:00:00.000Z");

let replicaSet;
let context;
let models;
let service;
let now = ORIGINAL_DAY;
let sequence = 0;

function nextKey(label) {
  sequence += 1;
  return label + "_" + String(sequence).padStart(16, "0");
}

function bind(connection, source) {
  return connection.model(source.modelName, source.schema);
}

function appointmentData(overrides = {}) {
  return {
    clienteNombre: "Cliente revision ficticio",
    clienteTelefono: "5550007711",
    servicioTipo: "mascota",
    mascotaNombre: "Firulais",
    servicioNombre: "Baño",
    servicioKey: "mascota-bano",
    fecha: "2026-11-17",
    hora: "10:00",
    zona: "Centro",
    direccion: "Dirección local de prueba",
    estado: "confirmada",
    estadoOperativo: "finalizada",
    calificacionCliente: 5,
    rewardConsumido: true,
    rewardUnidadesConsumidas: 8,
    rewardGrupoId: "grupo-ficticio",
    financialVersion: 0,
    totalCobrado: null,
    paymentMethod: null,
    ...overrides
  };
}

async function createAppointment(overrides = {}) {
  return models.Appointment.create(appointmentData(overrides));
}

async function settle(method, amountCents = 80000, overrides = {}) {
  const appointment = await createAppointment(overrides);
  const result = await service.settleAppointment({
    actorUserId: ADMIN,
    idempotencyKey: nextKey("settle_" + method),
    appointmentId: appointment._id,
    serviceValueCents: amountCents,
    allocations: method === "cash" ? { cashCents: amountCents } : { transferCents: amountCents }
  });
  return { appointment, result };
}

async function revise(appointmentId, newPaymentMethod, expectedFinancialVersion, overrides = {}) {
  return service.reviseSettlement({
    actorUserId: ADMIN,
    idempotencyKey: nextKey("revise_" + newPaymentMethod),
    appointmentId,
    newPaymentMethod,
    expectedFinancialVersion,
    reason: "Método capturado incorrectamente; comprobante verificado",
    ...overrides
  });
}

async function sellAndActivate(amountCents = 100000) {
  const sale = await service.sellAmountGiftCard({
    actorUserId: ADMIN,
    idempotencyKey: nextKey("gift_sale"),
    amountCents,
    paymentMethod: "cash",
    buyer: { name: "Comprador ficticio" },
    recipient: { name: "Destinatario ficticio" }
  });
  await service.activateAmountGiftCard({
    actorUserId: ADMIN,
    idempotencyKey: nextKey("gift_activate"),
    giftCardId: sale.giftCard.id
  });
  return sale;
}

test.before(async () => {
  replicaSet = await startIsolatedFinancialReplicaSet();
  context = await openIsolatedFinancialDatabase(replicaSet);
  models = {
    Appointment: bind(context.connection, Appointment),
    AppointmentPaymentSettlement: bind(context.connection, AppointmentPaymentSettlement),
    FinancialCommand: context.models.FinancialCommand,
    FinancialCommandAttempt: context.models.FinancialCommandAttempt,
    FinancialEntry: bind(context.connection, FinancialEntry),
    GiftCard: bind(context.connection, GiftCard),
    GiftCardDeliveryOutbox: bind(context.connection, GiftCardDeliveryOutbox),
    GiftCardMovement: bind(context.connection, GiftCardMovement),
    GiftCardRefund: bind(context.connection, GiftCardRefund),
    Expense: bind(context.connection, Expense)
  };
  await Promise.all(Object.values(models).map((model) => model.createIndexes()));
  service = createFinancialCommercialService({
    connection: context.connection,
    models,
    clock: { now: () => new Date(now) },
    authorizeAdmin: async (actor) => String(actor) === String(ADMIN),
    deliveryCryptoProvider: createGiftCardDeliveryCryptoProvider({
      key: Buffer.alloc(32, 23),
      keyId: "settlement-revision-test-key"
    })
  });
});

test.after(async () => {
  await closeIsolatedFinancialDatabase(context);
  await stopIsolatedFinancialReplicaSet(replicaSet);
});

test.beforeEach(async () => {
  now = ORIGINAL_DAY;
  await Promise.all(Object.values(models).map((model) => model.collection.deleteMany({})));
});

test("endpoint de revisión exige admin y propaga identidad, versión e idempotencia", async () => {
  const calls = [];
  const routerService = {
    async reviseSettlement(input) {
      calls.push(input);
      return { status: "completed", replayed: false, settlement: { id: "revision" } };
    }
  };
  const app = express();
  app.use(express.json());
  const auth = (req, res, next) => {
    const role = req.get("X-Test-Role");
    if (!role) return res.status(401).json({ message: "No autorizado" });
    req.user = { id: String(ADMIN), role };
    next();
  };
  const requireAdmin = (req, res, next) => {
    if (req.user.role !== "admin") return res.status(403).json({ message: "No autorizado" });
    req.admin = { _id: req.user.id };
    next();
  };
  app.use("/admin/finance", createFinancialCommercialRouter({
    service: routerService, auth, requireAdmin, writeLimiter: (req, res, next) => next()
  }));
  const path = "/admin/finance/appointments/507f1f77bcf86cd799439013/settlement-revision";
  const body = {
    newPaymentMethod: "transfer",
    reason: "Comprobante verificado",
    expectedFinancialVersion: 1,
    actorUserId: String(OUTSIDER)
  };
  assert.equal((await request(app).post(path).send(body)).status, 401);
  assert.equal((await request(app).post(path).set("X-Test-Role", "empleado").send(body)).status, 403);
  const response = await request(app).post(path)
    .set("X-Test-Role", "admin")
    .set("Idempotency-Key", "revise_route_000001")
    .send(body);
  assert.equal(response.status, 201);
  assert.deepEqual(calls, [{
    actorUserId: String(ADMIN),
    idempotencyKey: "revise_route_000001",
    appointmentId: "507f1f77bcf86cd799439013",
    newPaymentMethod: "transfer",
    reason: "Comprobante verificado",
    expectedFinancialVersion: 1
  }]);
});

test("efectivo a transferencia crea revisión auditable y conserva la cita", async () => {
  const { appointment, result: original } = await settle("cash", 82500);
  const before = await models.Appointment.findById(appointment._id).lean();
  const correction = await revise(appointment._id, "transfer", 1);
  const [after, settlements, entries] = await Promise.all([
    models.Appointment.findById(appointment._id).lean(),
    models.AppointmentPaymentSettlement.find({ appointmentId: appointment._id }).sort({ revision: 1 }).lean(),
    models.FinancialEntry.find({ appointmentId: appointment._id }).sort({ createdAt: 1, _id: 1 }).lean()
  ]);

  assert.deepEqual(
    [correction.settlement.previousMethod, correction.settlement.classification, correction.settlement.serviceValueCents],
    ["cash", "transfer", 82500]
  );
  assert.deepEqual(
    [after.estado, after.totalCobrado, after.paymentMethod, after.financialVersion, after.fecha],
    ["completada", 825, "transfer", 2, before.fecha]
  );
  for (const field of ["rewardConsumido", "rewardUnidadesConsumidas", "rewardGrupoId", "calificacionCliente", "estadoOperativo"]) {
    assert.deepEqual(after[field], before[field], field + " debe conservarse");
  }
  assert.equal(String(after.activeSettlementId), correction.settlement.id);
  assert.deepEqual(settlements.map((item) => [item.revision, item.classification, item.status]), [
    [1, "cash", "superseded"],
    [2, "transfer", "active"]
  ]);
  assert.equal(String(settlements[0].supersededBySettlementId), String(settlements[1]._id));
  assert.equal(String(settlements[0]._id), original.settlement.id);
  assert.deepEqual(entries.map((entry) => [entry.kind, entry.direction, entry.amountCents]), [
    ["service_cash_receipt", "credit", 82500],
    ["receipt_reversal", "debit", 82500],
    ["service_transfer_receipt", "credit", 82500]
  ]);
  assert.equal(String(entries[1].reversesEntryId), String(entries[0]._id));
  assert.equal(entries[1].reason, "Método capturado incorrectamente; comprobante verificado");
  assert.equal(entries[2].reason, "Método capturado incorrectamente; comprobante verificado");
});

test("transferencia a efectivo y correcciones sucesivas mantienen una sola activa", async () => {
  const { appointment } = await settle("transfer", 70000);
  await revise(appointment._id, "cash", 1);
  await revise(appointment._id, "transfer", 2);

  const [stored, settlements, entries] = await Promise.all([
    models.Appointment.findById(appointment._id).lean(),
    models.AppointmentPaymentSettlement.find({ appointmentId: appointment._id }).sort({ revision: 1 }).lean(),
    models.FinancialEntry.find({ appointmentId: appointment._id }).sort({ createdAt: 1, _id: 1 }).lean()
  ]);
  assert.deepEqual(
    settlements.map((item) => [item.revision, item.classification, item.status]),
    [[1, "transfer", "superseded"], [2, "cash", "superseded"], [3, "transfer", "active"]]
  );
  assert.equal(String(settlements[0].supersededBySettlementId), String(settlements[1]._id));
  assert.equal(String(settlements[1].supersededBySettlementId), String(settlements[2]._id));
  assert.deepEqual([stored.estado, stored.totalCobrado, stored.paymentMethod, stored.financialVersion], [
    "completada", 700, "transfer", 3
  ]);
  assert.equal(await models.AppointmentPaymentSettlement.countDocuments({
    appointmentId: appointment._id, status: "active"
  }), 1);
  assert.deepEqual(entries.map((entry) => entry.kind), [
    "service_transfer_receipt",
    "receipt_reversal",
    "service_cash_receipt",
    "receipt_reversal",
    "service_transfer_receipt"
  ]);
});

test("reintento con la misma clave es idempotente y otra huella entra en conflicto", async () => {
  const { appointment } = await settle("cash", 60000);
  const idempotencyKey = nextKey("revision_replay");
  const input = {
    actorUserId: ADMIN,
    idempotencyKey,
    appointmentId: appointment._id,
    newPaymentMethod: "transfer",
    reason: "Comprobante bancario verificado",
    expectedFinancialVersion: 1
  };
  const first = await service.reviseSettlement(input);
  now = CORRECTION_DAY;
  const replay = await service.reviseSettlement(input);
  assert.equal(first.replayed, false);
  assert.equal(replay.replayed, true);
  assert.equal(String(replay.resultRefs.settlementId), first.settlement.id);
  assert.deepEqual(await Promise.all([
    models.AppointmentPaymentSettlement.countDocuments({ appointmentId: appointment._id }),
    models.FinancialEntry.countDocuments({ appointmentId: appointment._id }),
    models.AppointmentPaymentSettlement.countDocuments({ appointmentId: appointment._id, status: "active" })
  ]), [2, 3, 1]);
  await assert.rejects(
    service.reviseSettlement({ ...input, newPaymentMethod: "cash", expectedFinancialVersion: 2 }),
    (error) => error.code === "IDEMPOTENCY_CONFLICT"
  );
});

test("solicitudes concurrentes no crean dos revisiones activas ni ingresos duplicados", async () => {
  const { appointment } = await settle("cash", 50000);
  const attempts = await Promise.allSettled([0, 1].map((index) => service.reviseSettlement({
    actorUserId: ADMIN,
    idempotencyKey: nextKey("revision_race_" + index),
    appointmentId: appointment._id,
    newPaymentMethod: "transfer",
    reason: "Concurrencia administrativa controlada",
    expectedFinancialVersion: 1
  })));
  assert.equal(attempts.filter((item) => item.status === "fulfilled").length, 1);
  assert.equal(attempts.filter((item) => item.status === "rejected").length, 1);
  assert.deepEqual(await Promise.all([
    models.AppointmentPaymentSettlement.countDocuments({ appointmentId: appointment._id }),
    models.AppointmentPaymentSettlement.countDocuments({ appointmentId: appointment._id, status: "active" }),
    models.FinancialEntry.countDocuments({ appointmentId: appointment._id, kind: "receipt_reversal" }),
    models.FinancialEntry.countDocuments({ appointmentId: appointment._id, kind: "service_transfer_receipt" })
  ]), [2, 1, 1, 1]);
});

test("versión obsoleta se rechaza sin efectos parciales", async () => {
  const { appointment, result } = await settle("cash", 55000);
  await assert.rejects(
    revise(appointment._id, "transfer", 0),
    (error) => error.code === "APPOINTMENT_VERSION_CONFLICT"
  );
  const stored = await models.Appointment.findById(appointment._id).lean();
  assert.deepEqual(
    [stored.estado, stored.paymentMethod, stored.financialVersion, String(stored.activeSettlementId)],
    ["completada", "cash", 1, result.settlement.id]
  );
  assert.deepEqual(await Promise.all([
    models.AppointmentPaymentSettlement.countDocuments({ appointmentId: appointment._id }),
    models.FinancialEntry.countDocuments({ appointmentId: appointment._id })
  ]), [1, 1]);
});

test("fallo parcial revierte ledger, superseded y referencia activa de forma atómica", async () => {
  const { appointment, result } = await settle("cash", 62500);
  const originalCreate = models.AppointmentPaymentSettlement.create;
  models.AppointmentPaymentSettlement.create = async () => {
    const error = new Error("fallo inyectado al crear la revisión");
    error.code = "REVISION_WRITE_FAILED";
    throw error;
  };
  try {
    await assert.rejects(revise(appointment._id, "transfer", 1), /fallo inyectado/);
  } finally {
    models.AppointmentPaymentSettlement.create = originalCreate;
  }
  const [stored, settlement] = await Promise.all([
    models.Appointment.findById(appointment._id).lean(),
    models.AppointmentPaymentSettlement.findById(result.settlement.id).lean()
  ]);
  assert.deepEqual(
    [stored.paymentMethod, stored.financialVersion, String(stored.activeSettlementId)],
    ["cash", 1, result.settlement.id]
  );
  assert.equal(settlement.status, "active");
  assert.equal(settlement.supersededBySettlementId, null);
  assert.deepEqual(await Promise.all([
    models.AppointmentPaymentSettlement.countDocuments({ appointmentId: appointment._id }),
    models.FinancialEntry.countDocuments({ appointmentId: appointment._id }),
    models.FinancialEntry.countDocuments({ appointmentId: appointment._id, kind: "receipt_reversal" })
  ]), [1, 1, 0]);
});

test("rechaza acceso no autorizado, motivo, método y versión inválidos", async () => {
  const { appointment } = await settle("cash", 45000);
  const base = {
    actorUserId: ADMIN,
    idempotencyKey: nextKey("revision_invalid"),
    appointmentId: appointment._id,
    newPaymentMethod: "transfer",
    reason: "Comprobante verificado",
    expectedFinancialVersion: 1
  };
  await assert.rejects(
    service.reviseSettlement({ ...base, actorUserId: OUTSIDER }),
    (error) => error.code === "ADMIN_REQUIRED" && error.status === 403
  );
  await assert.rejects(
    service.reviseSettlement({ ...base, idempotencyKey: nextKey("same_method"), newPaymentMethod: "cash" }),
    (error) => error.code === "SETTLEMENT_METHOD_UNCHANGED"
  );
  await assert.rejects(
    service.reviseSettlement({ ...base, idempotencyKey: nextKey("bad_method"), newPaymentMethod: "card" }),
    (error) => error.code === "INVALID_PAYMENT_METHOD"
  );
  await assert.rejects(
    service.reviseSettlement({ ...base, idempotencyKey: nextKey("bad_reason"), reason: "x" }),
    (error) => error.code === "INVALID_REASON"
  );
  await assert.rejects(
    service.reviseSettlement({ ...base, idempotencyKey: nextKey("bad_version"), expectedFinancialVersion: 1.5 }),
    (error) => error.code === "INVALID_FINANCIAL_VERSION"
  );
  assert.deepEqual(await Promise.all([
    models.AppointmentPaymentSettlement.countDocuments({ appointmentId: appointment._id }),
    models.FinancialEntry.countDocuments({ appointmentId: appointment._id })
  ]), [1, 1]);
});

test("rechaza proyecciones inconsistentes y citas sin liquidación activa", async () => {
  const plainAppointment = await createAppointment({ estado: "completada", totalCobrado: 450, paymentMethod: "cash" });
  await assert.rejects(
    revise(plainAppointment._id, "transfer", 0),
    (error) => error.code === "SETTLEMENT_NOT_ACTIVE"
  );

  const { appointment } = await settle("cash", 45000, { hora: "11:00" });
  await models.Appointment.collection.updateOne(
    { _id: appointment._id },
    { $set: { paymentMethod: "transfer" } }
  );
  await assert.rejects(
    revise(appointment._id, "transfer", 1),
    (error) => error.code === "SETTLEMENT_PROJECTION_MISMATCH"
  );
  assert.deepEqual(await Promise.all([
    models.AppointmentPaymentSettlement.countDocuments({ appointmentId: appointment._id }),
    models.FinancialEntry.countDocuments({ appointmentId: appointment._id })
  ]), [1, 1]);
});

test("rechaza liquidaciones mixtas y Gift Card sin alterar sus movimientos", async () => {
  const mixedCard = await sellAndActivate(100000);
  const mixedAppointment = await createAppointment({ hora: "11:00" });
  await service.settleAppointment({
    actorUserId: ADMIN,
    idempotencyKey: nextKey("mixed_settle"),
    appointmentId: mixedAppointment._id,
    serviceValueCents: 40000,
    allocations: {
      cashCents: 10000,
      giftCard: { code: mixedCard.code, amountCents: 30000 }
    }
  });

  const giftCard = await sellAndActivate(100000);
  const giftAppointment = await createAppointment({ hora: "12:00" });
  await service.settleAppointment({
    actorUserId: ADMIN,
    idempotencyKey: nextKey("gift_settle"),
    appointmentId: giftAppointment._id,
    serviceValueCents: 35000,
    allocations: { giftCard: { code: giftCard.code, amountCents: 35000 } }
  });

  for (const appointment of [mixedAppointment, giftAppointment]) {
    await assert.rejects(
      revise(appointment._id, "transfer", 1),
      (error) => error.code === "SETTLEMENT_METHOD_NOT_SUPPORTED"
    );
  }
  assert.deepEqual(await Promise.all([
    models.AppointmentPaymentSettlement.countDocuments({
      appointmentId: { $in: [mixedAppointment._id, giftAppointment._id] }
    }),
    models.GiftCardMovement.countDocuments({ kind: "redemption" }),
    models.FinancialEntry.countDocuments({ kind: "receipt_reversal" })
  ]), [2, 2, 0]);
});

test("caja, reportes, recompensas y comisiones conservan importe sin duplicar venta", async () => {
  const employeeId = new mongoose.Types.ObjectId();
  const { appointment } = await settle("cash", 90000, {
    empleadoAsignadoId: employeeId,
    empleadoAsignadoNombre: "Empleado ficticio"
  });
  const beforeAppointment = await models.Appointment.findById(appointment._id).lean();
  const beforeMetrics = calcularMetricasEmpleado([beforeAppointment]);
  const beforeCommission = calcularComisiones(beforeMetrics, { comision: 15 });

  now = CORRECTION_DAY;
  await revise(appointment._id, "transfer", 1);

  const afterAppointment = await models.Appointment.findById(appointment._id).lean();
  const afterMetrics = calcularMetricasEmpleado([afterAppointment]);
  const afterCommission = calcularComisiones(afterMetrics, { comision: 15 });
  assert.deepEqual(afterMetrics, beforeMetrics);
  assert.equal(afterCommission, beforeCommission);
  assert.equal(afterCommission, 135);
  assert.deepEqual(
    [afterAppointment.fecha, afterAppointment.estado, afterAppointment.totalCobrado,
      afterAppointment.rewardConsumido, afterAppointment.rewardUnidadesConsumidas],
    ["2026-11-17", "completada", 900, true, 8]
  );

  const summaryService = createFinancialAdminSummaryService({ models, today: "2026-11-22" });
  const originalDay = await summaryService.get({ from: "2026-11-17", to: "2026-11-17" });
  const correctionDay = await summaryService.get({ from: "2026-11-18", to: "2026-11-18" });
  const week = await summaryService.get({ from: "2026-11-16", to: "2026-11-22" });
  assert.deepEqual(
    [originalDay.totals.serviceRevenue, originalDay.totals.serviceCashReceived,
      originalDay.totals.serviceTransferReceived],
    [900, 900, 0]
  );
  assert.deepEqual(
    [correctionDay.totals.serviceRevenue, correctionDay.totals.serviceCashReceived,
      correctionDay.totals.serviceTransferReceived, correctionDay.totals.totalNewMoneyReceived],
    [0, -900, 900, 0]
  );
  assert.deepEqual(
    [week.totals.serviceRevenue, week.totals.serviceCashReceived,
      week.totals.serviceTransferReceived, week.totals.totalNewMoneyReceived],
    [900, 0, 900, 900]
  );
  assert.equal(week.metrics.activeSettlementServices, 1);
  assert.equal(week.metrics.unresolvedSettlementHistory, 0);
  assert.equal(week.metrics.reconciliationConsistent, true);
  assert.equal(await models.AppointmentPaymentSettlement.countDocuments({
    appointmentId: appointment._id, status: "active"
  }), 1);
});

test("resumen semanal conserva ventas y mueve 500 exactos de efectivo a transferencia", async () => {
  await settle("cash", 950000, { hora: "09:00" });
  const { appointment: correctedAppointment } = await settle("cash", 50000, { hora: "10:00" });
  await settle("transfer", 800000, { hora: "11:00" });
  await models.Expense.create({
    description: "Gasto operativo ficticio",
    amountCents: 350000,
    expenseDate: "2026-11-17",
    createdBy: ADMIN,
    updatedBy: ADMIN
  });

  const summaryService = createFinancialAdminSummaryService({ models, today: "2026-11-22" });
  const before = await summaryService.get({ from: "2026-11-16", to: "2026-11-22" });
  assert.deepEqual(
    [
      before.totals.cashRevenue, before.totals.transferRevenue, before.totals.expenses,
      before.totals.serviceRevenue, before.totals.netCash, before.totals.expectedCash,
      before.totals.cashToDeliver, before.totals.openingFund
    ],
    [10000, 8000, 3500, 18000, 6500, 8500, 6500, 2000]
  );

  now = CORRECTION_DAY;
  await revise(correctedAppointment._id, "transfer", 1);

  const after = await summaryService.get({ from: "2026-11-16", to: "2026-11-22" });
  assert.deepEqual(
    [
      after.totals.cashRevenue, after.totals.transferRevenue, after.totals.expenses,
      after.totals.serviceRevenue, after.totals.netCash, after.totals.expectedCash,
      after.totals.cashToDeliver, after.totals.openingFund
    ],
    [9500, 8500, 3500, 18000, 6000, 8000, 6000, 2000]
  );
  assert.equal(after.metrics.activeSettlementServices, 3);
  assert.equal(after.metrics.reconciliationConsistent, true);
});

test("periodos anteriores admiten corrección auditable sin duplicar ingresos", async () => {
  now = new Date("2026-11-10T18:00:00.000Z");
  const { appointment } = await settle("cash", 65000, { fecha: "2026-11-10" });
  now = CORRECTION_DAY;
  const correction = await revise(appointment._id, "transfer", 1);
  const [stored, settlements, entries] = await Promise.all([
    models.Appointment.findById(appointment._id).lean(),
    models.AppointmentPaymentSettlement.find({ appointmentId: appointment._id }).sort({ revision: 1 }).lean(),
    models.FinancialEntry.find({ appointmentId: appointment._id }).sort({ createdAt: 1, _id: 1 }).lean()
  ]);
  assert.deepEqual(
    [stored.fecha, stored.estado, stored.totalCobrado, stored.paymentMethod,
      stored.financialVersion, String(stored.activeSettlementId)],
    ["2026-11-10", "completada", 650, "transfer", 2, correction.settlement.id]
  );
  assert.deepEqual(settlements.map((item) => [item.revision, item.classification, item.status]), [
    [1, "cash", "superseded"], [2, "transfer", "active"]
  ]);
  assert.deepEqual(entries.map((entry) => [entry.kind, entry.effectiveDate]), [
    ["service_cash_receipt", "2026-11-10"],
    ["receipt_reversal", "2026-11-18"],
    ["service_transfer_receipt", "2026-11-18"]
  ]);
  const summaryService = createFinancialAdminSummaryService({ models, today: "2026-11-18" });
  const serviceWeek = await summaryService.get({ from: "2026-11-10", to: "2026-11-10" });
  const correctionDay = await summaryService.get({ from: "2026-11-18", to: "2026-11-18" });
  assert.deepEqual(
    [serviceWeek.totals.serviceRevenue, serviceWeek.totals.cashRevenue, serviceWeek.totals.transferRevenue],
    [650, 0, 650]
  );
  assert.deepEqual(
    [correctionDay.totals.cashRevenue, correctionDay.totals.transferRevenue,
      correctionDay.totals.serviceCashReceived, correctionDay.totals.serviceTransferReceived],
    [0, 0, -650, 650]
  );
  assert.equal(await models.AppointmentPaymentSettlement.countDocuments({
    appointmentId: appointment._id, status: "active"
  }), 1);
});
