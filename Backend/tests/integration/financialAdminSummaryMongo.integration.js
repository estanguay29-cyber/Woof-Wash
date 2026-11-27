"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Appointment = require("../../Appointment");
const AppointmentPaymentSettlement = require("../../AppointmentPaymentSettlement");
const Expense = require("../../Expense");
const FinancialEntry = require("../../FinancialEntry");
const GiftCard = require("../../GiftCard");
const GiftCardMovement = require("../../GiftCardMovement");
const { createFinancialCommercialService } = require("../../services/financialCommercialService");
const { createFinancialAdminSummaryService } = require("../../services/financialAdminSummaryService");
const { closeIsolatedFinancialDatabase, openIsolatedFinancialDatabase, startIsolatedFinancialReplicaSet, stopIsolatedFinancialReplicaSet } = require("./helpers/financialMongoHarness");

const ADMIN = new mongoose.Types.ObjectId("507f1f77bcf86cd799439011");
const DAY = "2026-11-17";
let replicaSet;
let context;
let models;
let commercial;
let sequence = 0;

const key = (label) => `${label}_${String(++sequence).padStart(16, "0")}`;
const bind = (source) => context.connection.model(source.modelName, source.schema);
const appointmentData = (overrides = {}) => ({
  clienteNombre: "Cliente físico", clienteTelefono: "5550002211", servicioTipo: "mascota",
  servicioNombre: "Baño", servicioKey: "mascota-bano", fecha: DAY, hora: "10:00", zona: "Centro",
  direccion: "Dirección temporal", estado: "confirmada", totalCobrado: null, paymentMethod: null,
  financialVersion: 0, ...overrides
});

async function sellActivate(amountCents) {
  const sale = await commercial.sellAmountGiftCard({ actorUserId: ADMIN, idempotencyKey: key("summary_sale"), amountCents, paymentMethod: "transfer", buyer: { name: "Comprador" }, recipient: { name: "Destinatario" } });
  await commercial.activateAmountGiftCard({ actorUserId: ADMIN, idempotencyKey: key("summary_activate"), giftCardId: sale.giftCard.id });
  return sale;
}

async function persistServiceSettlement({ date, effectiveDate, cashCents = 0, transferCents = 0, hour = "10:00" }) {
  const serviceValueCents = cashCents + transferCents;
  const settlementId = new mongoose.Types.ObjectId();
  const operationId = key("summary_fixture_settlement");
  const appointment = await models.Appointment.create(appointmentData({
    fecha: date, hora: hour, estado: "completada", totalCobrado: serviceValueCents / 100,
    paymentMethod: cashCents > 0 && transferCents > 0 ? null : cashCents > 0 ? "cash" : "transfer",
    financialVersion: 1, activeSettlementId: settlementId
  }));
  const entries = [];
  for (const [method, amountCents] of [["cash", cashCents], ["transfer", transferCents]]) {
    if (amountCents <= 0) continue;
    entries.push({
      _id: new mongoose.Types.ObjectId(), kind: `service_${method}_receipt`, direction: "credit",
      amountCents, effectiveDate, appointmentId: appointment._id, settlementId,
      operationId, actorUserId: ADMIN, reason: "Fixture financiero de resumen semanal"
    });
  }
  await models.FinancialEntry.create(entries);
  const classification = cashCents > 0 && transferCents > 0 ? "mixed" : cashCents > 0 ? "cash" : "transfer";
  await models.AppointmentPaymentSettlement.create({
    _id: settlementId, appointmentId: appointment._id, revision: 1, serviceValueCents,
    classification, status: "active", financialEntryIds: entries.map((entry) => entry._id),
    giftCardMovementIds: [], operationId, createdBy: ADMIN
  });
  return { appointment, settlementId, entries };
}

test.before(async () => {
  replicaSet = await startIsolatedFinancialReplicaSet();
  context = await openIsolatedFinancialDatabase(replicaSet);
  models = {
    Appointment: bind(Appointment), AppointmentPaymentSettlement: bind(AppointmentPaymentSettlement),
    Expense: bind(Expense), FinancialEntry: bind(FinancialEntry), GiftCard: bind(GiftCard),
    GiftCardMovement: bind(GiftCardMovement), FinancialCommand: context.models.FinancialCommand,
    FinancialCommandAttempt: context.models.FinancialCommandAttempt
  };
  await Promise.all(Object.values(models).map((model) => model.createIndexes()));
  commercial = createFinancialCommercialService({ connection: context.connection, models, clock: { now: () => new Date("2026-11-17T18:00:00.000Z") }, authorizeAdmin: async (actor) => String(actor) === String(ADMIN) });
});

test.after(async () => {
  await closeIsolatedFinancialDatabase(context);
  await stopIsolatedFinancialReplicaSet(replicaSet);
});

test.beforeEach(async () => {
  await Promise.all(Object.values(models).map((model) => model.collection.deleteMany({})));
});

test("Mongo físico concilia histórico, mixto, canjes parcial/completo, gasto y settlement revertido sin duplicar", async () => {
  const physicalIndexNames = new Set((await Promise.all([
    models.GiftCard.collection.indexes(), models.AppointmentPaymentSettlement.collection.indexes(),
    models.FinancialEntry.collection.indexes(), models.GiftCardMovement.collection.indexes()
  ])).flat().map((index) => index.name));
  for (const required of ["gift_card_code_hash_unique", "settlement_operation_unique", "settlement_one_active_per_appointment", "financial_entry_operation_normal_kind_unique", "gift_card_movement_operation_kind_unique"]) {
    assert.equal(physicalIndexNames.has(required), true, `índice físico ausente: ${required}`);
  }
  await models.Appointment.create(appointmentData({ estado: "completada", totalCobrado: 300, paymentMethod: "cash", financialVersion: 1 }));
  const card = await sellActivate(100000);
  const fullQuote = await commercial.quoteAmountGiftCard({ actorUserId: ADMIN, code: card.code, serviceValueCents: 80000 });
  assert.match(fullQuote.codeLabel, /^WW-.+••••.{4}$/);
  assert.deepEqual({ ...fullQuote, codeLabel: undefined }, {
    status: "active", codeLabel: undefined, expiresOn: "2027-02-17",
    availableBalanceCents: 100000, redeemAmountCents: 80000, remainderCents: 0
  });

  const mixedAppointment = await models.Appointment.create(appointmentData({ hora: "11:00" }));
  await commercial.settleAppointment({ actorUserId: ADMIN, idempotencyKey: key("summary_mixed"), appointmentId: mixedAppointment._id, serviceValueCents: 80000, allocations: { cashCents: 30000, transferCents: 0, giftCard: { code: card.code, amountCents: 50000 } } });
  const insufficient = await commercial.quoteAmountGiftCard({ actorUserId: ADMIN, code: card.code, serviceValueCents: 80000 });
  assert.deepEqual({ availableBalanceCents: insufficient.availableBalanceCents, redeemAmountCents: insufficient.redeemAmountCents, remainderCents: insufficient.remainderCents }, {
    availableBalanceCents: 50000, redeemAmountCents: 50000, remainderCents: 30000
  });

  const fullGiftAppointment = await models.Appointment.create(appointmentData({ hora: "12:00" }));
  await commercial.settleAppointment({ actorUserId: ADMIN, idempotencyKey: key("summary_full_gift"), appointmentId: fullGiftAppointment._id, serviceValueCents: 50000, allocations: { cashCents: 0, transferCents: 0, giftCard: { code: card.code, amountCents: 50000 } } });

  const reversedCard = await sellActivate(20000);
  const reversedAppointment = await models.Appointment.create(appointmentData({ hora: "13:00" }));
  const reversedResult = await commercial.settleAppointment({ actorUserId: ADMIN, idempotencyKey: key("summary_reversed"), appointmentId: reversedAppointment._id, serviceValueCents: 20000, allocations: { cashCents: 0, transferCents: 0, giftCard: { code: reversedCard.code, amountCents: 20000 } } });
  await models.AppointmentPaymentSettlement.updateOne({ _id: reversedResult.settlement.id }, { $set: { status: "reversed", reversedAt: new Date("2026-11-17T20:00:00.000Z"), reversedBy: ADMIN, reversalReason: "Fixture de reverso administrativo" } });
  await models.Appointment.updateOne({ _id: reversedAppointment._id }, { $set: { activeSettlementId: null }, $inc: { financialVersion: 1 } });

  await models.Expense.create({ description: "Gasolina", amountCents: 10000, expenseDate: DAY, createdBy: ADMIN, updatedBy: ADMIN });
  const summary = await createFinancialAdminSummaryService({ models, today: "2026-11-18" }).get({ from: DAY, to: DAY });

  assert.equal(summary.totals.serviceValue, 1600);
  assert.equal(summary.totals.serviceCashReceived, 600);
  assert.equal(summary.totals.giftCardApplied, 1000);
  assert.equal(summary.totals.giftCardSalesTransfer, 1200);
  assert.equal(summary.totals.totalNewMoneyReceived, 1800);
  assert.equal(summary.totals.expectedCash, 2500);
  assert.equal(summary.metrics.activeSettlementServices, 2);
  assert.equal(summary.metrics.historicalServices, 1);
  assert.equal(summary.metrics.unresolvedSettlementHistory, 1);
  assert.equal(summary.reconciliation.historicalAndSettlementRepresentationsDisjoint, true);
  assert.equal(summary.reconciliation.individualSettlementsConsistent, true);
});

test("resumen operativo atribuye liquidaciones activas a la fecha de servicio sin arrastrar otros periodos", async () => {
  await persistServiceSettlement({ date: "2026-11-20", effectiveDate: "2026-11-23", cashCents: 201900, hour: "09:00" });
  await persistServiceSettlement({ date: "2026-11-20", effectiveDate: "2026-11-23", transferCents: 34900, hour: "10:00" });
  await persistServiceSettlement({ date: "2026-11-21", effectiveDate: "2026-11-23", cashCents: 109800, hour: "09:00" });
  await persistServiceSettlement({ date: "2026-11-21", effectiveDate: "2026-11-23", transferCents: 99800, hour: "10:00" });
  await persistServiceSettlement({ date: "2026-11-23", effectiveDate: "2026-11-23", cashCents: 49900, hour: "09:00" });
  await persistServiceSettlement({ date: "2026-11-23", effectiveDate: "2026-11-23", transferCents: 179700, hour: "10:00" });
  await persistServiceSettlement({ date: "2026-11-24", effectiveDate: "2026-11-24", cashCents: 123000, hour: "09:00" });
  await persistServiceSettlement({ date: "2026-11-24", effectiveDate: "2026-11-24", transferCents: 60000, hour: "10:00" });
  await persistServiceSettlement({ date: "2026-11-25", effectiveDate: "2026-11-27", cashCents: 50000, hour: "09:00" });
  await persistServiceSettlement({ date: "2026-11-25", effectiveDate: "2026-11-27", cashCents: 55000, hour: "10:00" });
  await persistServiceSettlement({ date: "2026-11-25", effectiveDate: "2026-11-27", transferCents: 27900, hour: "11:00" });
  const corrected = await persistServiceSettlement({ date: "2026-11-25", effectiveDate: "2026-11-27", cashCents: 59800, hour: "12:00" });
  await persistServiceSettlement({ date: "2026-11-26", effectiveDate: "2026-11-26", cashCents: 213700, hour: "09:00" });

  const successorId = new mongoose.Types.ObjectId();
  const correctionOperationId = key("summary_fixture_revision");
  const reversalId = new mongoose.Types.ObjectId();
  const correctedEntryId = new mongoose.Types.ObjectId();
  await models.FinancialEntry.create([{
    _id: reversalId, kind: "receipt_reversal", direction: "debit", amountCents: 59800,
    effectiveDate: "2026-11-27", appointmentId: corrected.appointment._id,
    settlementId: corrected.settlementId, operationId: correctionOperationId,
    actorUserId: ADMIN, reversesEntryId: corrected.entries[0]._id,
    reason: "Corrección ficticia de efectivo a transferencia"
  }, {
    _id: correctedEntryId, kind: "service_transfer_receipt", direction: "credit", amountCents: 59800,
    effectiveDate: "2026-11-27", appointmentId: corrected.appointment._id,
    settlementId: successorId, operationId: correctionOperationId,
    actorUserId: ADMIN, reason: "Corrección ficticia de efectivo a transferencia"
  }]);
  await models.AppointmentPaymentSettlement.findOneAndUpdate(
    { _id: corrected.settlementId },
    { $set: { status: "superseded", supersededBySettlementId: successorId } },
    { runValidators: true }
  );
  await models.AppointmentPaymentSettlement.create({
    _id: successorId, appointmentId: corrected.appointment._id, revision: 2,
    serviceValueCents: 59800, classification: "transfer", status: "active",
    financialEntryIds: [correctedEntryId], giftCardMovementIds: [],
    operationId: correctionOperationId, createdBy: ADMIN
  });
  await models.Appointment.collection.updateOne(
    { _id: corrected.appointment._id },
    { $set: { activeSettlementId: successorId, paymentMethod: "transfer", financialVersion: 2 } }
  );

  await persistServiceSettlement({ date: "2026-11-14", effectiveDate: "2026-11-23", cashCents: 5000, transferCents: 45000 });
  await persistServiceSettlement({ date: "2026-11-18", effectiveDate: "2026-11-23", cashCents: 382600 });
  await persistServiceSettlement({ date: "2026-11-19", effectiveDate: "2026-11-23", transferCents: 269400 });
  await models.Expense.create({
    description: "Gastos ficticios del periodo", amountCents: 286400, expenseDate: "2026-11-24",
    createdBy: ADMIN, updatedBy: ADMIN
  });

  const summaryService = createFinancialAdminSummaryService({ models, today: "2026-11-27" });
  const current = await summaryService.get({ from: "2026-11-20", to: "2026-11-26" });
  assert.deepEqual([
    current.totals.serviceRevenue, current.totals.cashRevenue, current.totals.transferRevenue,
    current.totals.expenses, current.totals.openingFund, current.totals.expectedCash,
    current.totals.cashToDeliver, current.totals.totalNewMoneyReceived
  ], [12654, 8033, 4621, 2864, 2000, 7169, 5169, 12654]);
  assert.deepEqual(
    [current.totals.serviceCashReceived, current.totals.serviceTransferReceived],
    [10859, 6888],
    "la vista de auditoría conserva los movimientos por effectiveDate"
  );
  const days = new Map(current.days.map((day) => [day.date, day]));
  assert.deepEqual([days.get("2026-11-20").cashRevenue, days.get("2026-11-20").transferRevenue], [2019, 349]);
  assert.deepEqual([days.get("2026-11-21").cashRevenue, days.get("2026-11-21").transferRevenue], [1098, 998]);
  assert.deepEqual([days.get("2026-11-23").cashRevenue, days.get("2026-11-23").transferRevenue], [499, 1797]);
  assert.deepEqual([days.get("2026-11-25").cashRevenue, days.get("2026-11-25").transferRevenue], [1050, 877]);
  assert.equal(current.metrics.activeSettlementServices, 13);

  const previous = await summaryService.get({ from: "2026-11-13", to: "2026-11-19" });
  assert.deepEqual([
    previous.totals.serviceRevenue, previous.totals.cashRevenue,
    previous.totals.transferRevenue, previous.totals.totalNewMoneyReceived
  ], [7020, 3876, 3144, 7020]);
  assert.deepEqual([previous.totals.serviceCashReceived, previous.totals.serviceTransferReceived], [0, 0]);
});
