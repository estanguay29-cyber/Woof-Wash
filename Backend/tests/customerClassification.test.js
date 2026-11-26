const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");
const jwt = require("jsonwebtoken");

const TEST_SECRET = "customer-classification-local-test-secret";
process.env.JWT_SECRET = TEST_SECRET;
process.env.MONGO_URI = "mongodb://customer-classification-must-not-connect.invalid/test";
process.env.NODE_ENV = "test";

const CustomerProfile = require("../CustomerProfile");
const User = require("../User");
const Appointment = require("../Appointment");
const { app } = require("../server");

function auth(user) {
  return `Bearer ${jwt.sign({ id: String(user._id), role: user.role }, TEST_SECRET, { expiresIn: "10m" })}`;
}

test("existing customer documents default to unclassified without migration", () => {
  const customer = new CustomerProfile({ nombre: "Cliente existente" });
  assert.equal(customer.clasificacion, "gray");
  assert.equal(customer.observacionesClasificacion, "");
  assert.deepEqual(customer.historialClasificacion, []);
});

test("classification schema only accepts the four supported states", async () => {
  for (const clasificacion of ["gray", "green", "orange", "red"]) {
    const customer = new CustomerProfile({ nombre: "Válido", clasificacion });
    assert.equal(customer.validateSync(), undefined);
  }
  const invalid = new CustomerProfile({ nombre: "Inválido", clasificacion: "blue" });
  assert.ok(invalid.validateSync()?.errors?.clasificacion);
});

test("classification history requires an administrator and valid states", () => {
  const customer = new CustomerProfile({
    nombre: "Historial",
    historialClasificacion: [{ clasificacionAnterior: "gray", clasificacionNueva: "red", motivo: "Incidente" }]
  });
  assert.ok(customer.validateSync()?.errors?.["historialClasificacion.0.adminUserId"]);
  customer.historialClasificacion[0].adminUserId = new mongoose.Types.ObjectId();
  assert.equal(customer.validateSync(), undefined);
});

test("admin routes enforce auth, required observations and red appointment confirmation", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "server.js"), "utf8");
  assert.match(source, /app\.patch\("\/admin\/customers\/:id\/classification", auth, requireAdmin, adminWriteLimiter/);
  assert.match(source, /\["orange", "red"\]\.includes\(clasificacion\) && !observaciones/);
  assert.match(source, /CUSTOMER_RESTRICTED_CONFIRMATION_REQUIRED/);
  assert.match(source, /confirmacionClienteRestringido !== true/);
  assert.match(source, /app\.get\("\/admin\/customers\/lookup", auth, requireAdmin/);
  assert.match(source, /clasificacion === "gray"/);
});

test("internal fields are not selected by the customer portal loyalty query", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "server.js"), "utf8");
  const portalQuery = source.match(/CustomerProfile\.findOne\(\{ userId:[\s\S]{0,250}?\.select\("([^"]+)"\)/);
  assert.ok(portalQuery);
  assert.doesNotMatch(portalQuery[1], /clasificacion|observacionesClasificacion|historialClasificacion/);
});

test("customer UI includes filtering and agenda includes explicit red confirmation", () => {
  const customers = fs.readFileSync(path.join(__dirname, "..", "..", "Frontend", "clientes.js"), "utf8");
  const agenda = fs.readFileSync(path.join(__dirname, "..", "..", "Frontend", "agenda.js"), "utf8");
  assert.match(customers, /customersClassificationFilter/);
  assert.match(customers, /requiresReason = \["orange", "red"\]/);
  assert.match(agenda, /window\.confirm/);
  assert.match(agenda, /payload\.confirmacionClienteRestringido = true/);
});

test("real API persists classification, protects access and requires red confirmation", async (t) => {
  const mongo = await MongoMemoryServer.create({ instance: { dbName: "customer_classification" }, binary: { checkMD5: false } });
  await mongoose.connect(mongo.getUri());
  t.after(async () => { await mongoose.disconnect(); await mongo.stop(); });

  const [admin, employee, client] = await User.create([
    { usuario: "admin_test", email: "admin@test.local", password: "hash", role: "admin" },
    { usuario: "employee_test", email: "employee@test.local", password: "hash", role: "empleado" },
    { usuario: "client_test", email: "client@test.local", password: "hash", role: "cliente", fechaNacimiento: "01-01" }
  ]);
  const legacyDocument = await CustomerProfile.create({ nombre: "Legacy", telefonoNormalizado: "521111111111", telefono: "521111111111" });
  await CustomerProfile.collection.updateOne(
    { _id: legacyDocument._id },
    { $unset: { clasificacion: "", observacionesClasificacion: "", historialClasificacion: "" } }
  );
  const legacy = { insertedId: legacyDocument._id };
  const red = await CustomerProfile.create({
    nombre: "Cliente Rojo", telefono: "522222222222", telefonoNormalizado: "522222222222",
    clasificacion: "red", observacionesClasificacion: "Incidente ficticio", userId: client._id
  });
  await Appointment.create({
    customerId: legacy.insertedId, clienteNombre: "Legacy", clienteTelefono: "521111111111",
    servicioTipo: "mascota", servicioNombre: "Servicio previo", servicioKey: "servicio-previo", fecha: "2026-11-20", hora: "09:00",
    zona: "zona_5", direccion: "Dirección ficticia", estado: "completada", totalCobrado: 100
  });

  const list = await request(app).get("/admin/customers?clasificacion=gray").set("Authorization", auth(admin));
  assert.equal(list.status, 200, list.text);
  assert.ok(list.body.clientes.some((item) => item.id === String(legacy.insertedId) && item.clasificacion === "gray"));

  const invalid = await request(app).patch(`/admin/customers/${legacy.insertedId}/classification`)
    .set("Authorization", auth(admin)).send({ clasificacion: "orange", observaciones: "" });
  assert.equal(invalid.status, 400, invalid.text);

  const denied = await request(app).patch(`/admin/customers/${legacy.insertedId}/classification`)
    .set("Authorization", auth(employee)).send({ clasificacion: "green", observaciones: "Prueba" });
  assert.equal(denied.status, 403, denied.text);

  const saved = await request(app).patch(`/admin/customers/${legacy.insertedId}/classification`)
    .set("Authorization", auth(admin)).send({ clasificacion: "orange", observaciones: "Precaución ficticia" });
  assert.equal(saved.status, 200, saved.text);
  const persisted = await CustomerProfile.findById(legacy.insertedId).lean();
  assert.equal(persisted.clasificacion, "orange");
  assert.equal(persisted.observacionesClasificacion, "Precaución ficticia");
  assert.equal(persisted.historialClasificacion.length, 1);
  assert.equal(String(persisted.historialClasificacion[0].adminUserId), String(admin._id));

  const appointment = {
    clienteNombre: red.nombre, clienteTelefono: red.telefono, servicioTipo: "mascota",
    servicioCategoria: "Chico", servicioPaquete: "Esencial", servicioNombre: "Mascota chico",
    fecha: "2026-12-01", hora: "09:00", zona: "zona_2", direccion: "Dirección ficticia"
  };
  const blocked = await request(app).post("/admin/appointments").set("Authorization", auth(admin)).send(appointment);
  assert.equal(blocked.status, 409, blocked.text);
  assert.equal(blocked.body.code, "CUSTOMER_RESTRICTED_CONFIRMATION_REQUIRED");
  assert.equal(await Appointment.countDocuments({ clienteTelefono: red.telefono }), 0);

  const authorized = await request(app).post("/admin/appointments").set("Authorization", auth(admin))
    .send({ ...appointment, confirmacionClienteRestringido: true });
  assert.equal(authorized.status, 201, authorized.text);

  const portal = await request(app).get("/cliente/appointments").set("Authorization", auth(client));
  const employeePanel = await request(app).get("/empleados/me").set("Authorization", auth(employee));
  for (const response of [portal, employeePanel]) {
    assert.doesNotMatch(JSON.stringify(response.body), /clasificacion|observacionesClasificacion|historialClasificacion|Incidente ficticio/);
  }
}, { timeout: 120000 });
