"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { MongoMemoryReplSet } = require("mongodb-memory-server");
const mongoose = require("mongoose");
const request = require("supertest");
const jwt = require("jsonwebtoken");
process.env.NODE_ENV = "test";
process.env.MONGO_URI = "mongodb://127.0.0.1:1/never-production";
process.env.JWT_SECRET = "multiservice-isolated-secret";
const { app } = require("../server");
const Appointment = require("../Appointment");
const ClientItem = require("../ClientItem");
const CustomerProfile = require("../CustomerProfile");
const Employee = require("../Employee");
const User = require("../User");

let mongo, admin, employee;
const auth = () => `Bearer ${jwt.sign({ id: String(admin._id) }, process.env.JWT_SECRET, { expiresIn: "10m" })}`;
const basePayload = () => ({
  clienteNombre: "Cliente fase dos", clienteTelefono: "523312345678", clienteEmail: "fase2@example.test",
  servicioTipo: "mascota", servicioCategoria: "Chico", servicioPaquete: "Esencial",
  servicioNombre: "Mascota chico - Esencial", servicioKey: "mascota_chico_esencial",
  serviciosDetalle: [
    { tipo: "mascota", categoria: "Chico", paquete: "Esencial", mascotaNombre: "Luna", raza: "Poodle", tamano: "Chico", tipoPelo: "Rizado" },
    { tipo: "mascota", categoria: "Mediano", paquete: "SPA", mascotaNombre: "Max", raza: "Mestizo", cuidados: "Piel sensible" },
    { tipo: "auto", categoria: "Camioneta/SUV", paquete: "Lavado completo", vehiculoNombre: "Mazda familiar", marca: "Mazda", modelo: "CX-5", anio: "2024", color: "Rojo", placas: "TEST-123" }
  ],
  duracionEstimadaMinutos: 320, duracionBloqueadaMinutos: 360,
  fecha: "2026-12-18", hora: "09:00", zona: "zona_5", direccion: "Domicilio ficticio 123",
  locationUrl: "https://maps.google.com/?q=20.1,-103.1", notas: "Datos completamente ficticios",
  empleadoAsignadoId: String(employee._id), empleadosAsignados: [String(employee._id)]
});

test.before(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  await mongoose.connect(mongo.getUri());
  await Promise.all([Appointment.init(), ClientItem.init(), CustomerProfile.init(), Employee.init(), User.init()]);
  admin = await User.create({ usuario: "fase2_admin", email: "fase2-admin@example.test", password: "test-only-password", aceptaTerminos: true, role: "admin" });
  employee = await Employee.create({ nombreCompleto: "Empleado ficticio", email: "empleado-fase2@example.test" });
}, { timeout: 120000 });
test.after(async () => { await mongoose.disconnect(); if (mongo) await mongo.stop(); });
test.beforeEach(async () => {
  await Promise.all([Appointment.deleteMany({}), ClientItem.deleteMany({}), CustomerProfile.deleteMany({})]);
});

test("crear y editar una cita combinada registra tres elementos sin duplicarlos", async () => {
  const created = await request(app).post("/admin/appointments").set("Authorization", auth()).send(basePayload());
  assert.equal(created.status, 201, created.text);
  assert.equal(await Appointment.countDocuments(), 1);
  assert.equal(await ClientItem.countDocuments(), 3);
  const saved = await Appointment.findById(created.body.cita.id).lean();
  assert.equal(saved.serviciosDetalle.filter((item) => item.tipo === "mascota").length, 2);
  assert.equal(saved.serviciosDetalle.filter((item) => item.tipo === "auto").length, 1);
  assert.equal(saved.serviciosDetalle.every((item) => item.clientItemId), true);
  await Appointment.updateOne({ _id: saved._id }, { $set: { estado: "completada", totalCobrado: 900 } });
  const rewards = await request(app).get("/admin/customers/523312345678/rewards").set("Authorization", auth());
  assert.equal(rewards.status, 200, rewards.text);
  assert.equal(rewards.body.progresoRecompensas.mascota.cantidad, 2);
  assert.equal(rewards.body.progresoRecompensas.auto.cantidad, 1);

  const edit = await request(app).patch(`/admin/appointments/${saved._id}`).set("Authorization", auth()).send({
    serviciosDetalle: saved.serviciosDetalle.map((item) => ({ ...item, clientItemId: String(item.clientItemId) })),
    fecha: saved.fecha, zona: saved.zona
  });
  assert.equal(edit.status, 200, edit.text);
  assert.equal(await ClientItem.countDocuments(), 3);
});

test("un registro histórico seleccionado se vincula una sola vez y queda disponible en lookup", async () => {
  const profile = await CustomerProfile.create({ nombre: "Histórico", telefono: "523312345678", telefonoNormalizado: "523312345678" });
  const historical = await Appointment.create({
    customerId: profile._id, clienteNombre: "Histórico", clienteTelefono: "523312345678",
    servicioTipo: "mascota", servicioNombre: "Mascota chico - Esencial", servicioKey: "legacy_pet",
    serviciosDetalle: [{ tipo: "mascota", categoria: "Chico", paquete: "Esencial", mascotaNombre: "Nala", raza: "Husky" }],
    fecha: "2026-11-01", hora: "10:00", zona: "zona_1", direccion: "Domicilio histórico", estado: "completada"
  });
  const lookup = await request(app).get("/admin/customers/lookup?telefono=523312345678").set("Authorization", auth());
  assert.equal(lookup.status, 200, lookup.text);
  assert.equal(lookup.body.historicosMascotas.length, 1);

  const payload = basePayload();
  payload.clienteNombre = "Histórico";
  payload.clienteEmail = "";
  payload.serviciosDetalle = [{
    tipo: "mascota", categoria: "Chico", paquete: "Esencial", mascotaNombre: "Nala", raza: "Husky",
    historicalAppointmentId: String(historical._id), historicalServiceIndex: 0
  }];
  payload.duracionEstimadaMinutos = 110;
  payload.duracionBloqueadaMinutos = 120;
  const created = await request(app).post("/admin/appointments").set("Authorization", auth()).send(payload);
  assert.equal(created.status, 201, created.text);
  assert.equal(await ClientItem.countDocuments(), 1);
  const original = await Appointment.findById(historical._id).lean();
  assert.ok(original.serviciosDetalle[0].clientItemId);
  const secondLookup = await request(app).get("/admin/customers/lookup?telefono=523312345678").set("Authorization", auth());
  assert.equal(secondLookup.body.mascotas.length, 1);
  assert.equal(secondLookup.body.historicosMascotas.length, 0);
});

test("teléfono compartido exige selección y conserva domicilios con Maps", async () => {
  await CustomerProfile.create([
    { nombre: "Perfil A", telefono: "523300000000", telefonoNormalizado: "523300000000", direccionesUsadas: [{ texto: "Casa A", zona: "zona_1", locationUrl: "https://maps.google.com/?q=A" }] },
    { nombre: "Perfil B", telefono: "523300000000", telefonoNormalizado: "523300000000", direccionesUsadas: [{ texto: "Casa B", zona: "zona_2", locationUrl: "https://maps.google.com/?q=B" }] }
  ]);
  const ambiguous = await request(app).get("/admin/customers/lookup?telefono=523300000000").set("Authorization", auth());
  assert.equal(ambiguous.body.ambiguous, true);
  assert.equal(ambiguous.body.candidates.length, 2);
  const selected = ambiguous.body.candidates.find((item) => item.nombre === "Perfil B");
  const resolved = await request(app).get(`/admin/customers/lookup?telefono=523300000000&customerId=${selected.id}`).set("Authorization", auth());
  assert.equal(resolved.body.ambiguous, false);
  assert.equal(resolved.body.cliente.clienteNombre, "Perfil B");
  assert.equal(resolved.body.direcciones[0].locationUrl, "https://maps.google.com/?q=B");
  const payload = basePayload();
  payload.customerId = selected.id;
  payload.clienteNombre = "Perfil B";
  payload.clienteTelefono = "523300000000";
  payload.clienteEmail = "";
  payload.hora = "13:00";
  const created = await request(app).post("/admin/appointments").set("Authorization", auth()).send(payload);
  assert.equal(created.status, 201, created.text);
  assert.equal(created.body.cita.customerId, selected.id);
  assert.equal(await CustomerProfile.countDocuments({ telefonoNormalizado: "523300000000" }), 2);
});

test("serviceUid conserva identidad al reordenar, eliminar, agregar y reintentar", async () => {
  const created = await request(app).post("/admin/appointments").set("Authorization", auth()).send(basePayload());
  assert.equal(created.status, 201, created.text);
  const original = await Appointment.findById(created.body.cita.id).lean();
  const idsByUid = new Map(original.serviciosDetalle.map((item) => [item.serviceUid, String(item.clientItemId)]));
  assert.equal(idsByUid.size, 3);

  const reordered = [original.serviciosDetalle[2], original.serviciosDetalle[0], original.serviciosDetalle[1]]
    .map((item) => ({ ...item, clientItemId: String(item.clientItemId) }));
  let edited = await request(app).patch(`/admin/appointments/${original._id}`).set("Authorization", auth()).send({
    serviciosDetalle: reordered, fecha: original.fecha, zona: original.zona
  });
  assert.equal(edited.status, 200, edited.text);
  let saved = await Appointment.findById(original._id).lean();
  saved.serviciosDetalle.forEach((item) => assert.equal(String(item.clientItemId), idsByUid.get(item.serviceUid)));

  const replacementUid = "fase3-auto-reemplazo";
  const changed = [
    { ...saved.serviciosDetalle[1], clientItemId: String(saved.serviciosDetalle[1].clientItemId) },
    { tipo: "auto", serviceUid: replacementUid, categoria: "Auto mediano", paquete: "Lavado completo", vehiculoNombre: "Auto nuevo", marca: "Kia", modelo: "K3", anio: "2026", placas: "NEW-303" }
  ];
  edited = await request(app).patch(`/admin/appointments/${original._id}`).set("Authorization", auth()).send({ serviciosDetalle: changed, fecha: original.fecha, zona: original.zona });
  assert.equal(edited.status, 200, edited.text);
  assert.equal(await ClientItem.countDocuments(), 4, "se crea sólo el reemplazo; los registros retirados permanecen en el perfil");
  saved = await Appointment.findById(original._id).lean();
  const replacementId = String(saved.serviciosDetalle.find((item) => item.serviceUid === replacementUid).clientItemId);
  assert.ok(replacementId);

  const retry = await request(app).patch(`/admin/appointments/${original._id}`).set("Authorization", auth()).send({
    serviciosDetalle: saved.serviciosDetalle.map((item) => ({ ...item, clientItemId: String(item.clientItemId) })), fecha: original.fecha, zona: original.zona
  });
  assert.equal(retry.status, 200, retry.text);
  assert.equal(await ClientItem.countDocuments(), 4);
  assert.equal(String((await Appointment.findById(original._id).lean()).serviciosDetalle.find((item) => item.serviceUid === replacementUid).clientItemId), replacementId);
});

test("libreta de domicilios mantiene selección cohesiva, historial y uso ocasional", async () => {
  const profile = await CustomerProfile.create({ nombre: "Cliente domicilios", telefono: "523355500000", telefonoNormalizado: "523355500000" });
  const first = await request(app).post(`/admin/customers/${profile._id}/addresses`).set("Authorization", auth()).send({
    alias: "Casa", texto: "Calle Casa 10", colonia: "Centro", zona: "zona_1", locationUrl: "https://maps.google.com/?q=Casa", referencias: "Portón verde", indicacionesAcceso: "Tocar dos veces", recibeNombre: "Ana", telefonoAlternativo: "3311111111", principal: true
  });
  assert.equal(first.status, 201, first.text);
  const second = await request(app).post(`/admin/customers/${profile._id}/addresses`).set("Authorization", auth()).send({ alias: "Oficina", texto: "Avenida Oficina 20", colonia: "Americana", zona: "zona_2" });
  assert.equal(second.status, 201, second.text);
  const third = await request(app).post(`/admin/customers/${profile._id}/addresses`).set("Authorization", auth()).send({ alias: "Bodega", texto: "Camino Bodega 30", colonia: "Industrial", zona: "zona_3" });
  assert.equal(third.status, 201, third.text);
  const setPrimary = await request(app).patch(`/admin/customers/${profile._id}/addresses/${second.body.addressId}`).set("Authorization", auth()).send({ principal: true });
  assert.equal(setPrimary.status, 200, setPrimary.text);
  assert.equal(setPrimary.body.cliente.direccionesUsadas.filter((item) => item.principal && !item.archivado).length, 1);

  const payload = basePayload();
  Object.assign(payload, { customerId: String(profile._id), clienteNombre: profile.nombre, clienteTelefono: profile.telefonoNormalizado, clienteEmail: "", domicilioId: first.body.addressId,
    direccion: "MEZCLA INCORRECTA", locationUrl: "https://maps.google.com/?q=incorrecta", domicilioAlias: "Incorrecto", colonia: "Incorrecta", referenciasDomicilio: "Incorrectas", guardarDomicilio: false });
  const appointmentResponse = await request(app).post("/admin/appointments").set("Authorization", auth()).send(payload);
  assert.equal(appointmentResponse.status, 201, appointmentResponse.text);
  const appointment = await Appointment.findById(appointmentResponse.body.cita.id).lean();
  assert.equal(appointment.direccion, "Calle Casa 10");
  assert.equal(appointment.domicilioAlias, "Casa");
  assert.equal(appointment.colonia, "Centro");
  assert.equal(appointment.referenciasDomicilio, "Portón verde");
  assert.equal(appointment.locationUrl, "https://maps.google.com/?q=Casa");

  await request(app).patch(`/admin/customers/${profile._id}/addresses/${first.body.addressId}`).set("Authorization", auth()).send({ texto: "Calle Casa MODIFICADA", archivado: true });
  const historicalSnapshot = await Appointment.findById(appointment._id).lean();
  assert.equal(historicalSnapshot.direccion, "Calle Casa 10", "la cita conserva snapshot histórico");

  const beforeOccasional = (await CustomerProfile.findById(profile._id).lean()).direccionesUsadas.length;
  const occasionalPayload = basePayload();
  Object.assign(occasionalPayload, { customerId: String(profile._id), clienteNombre: profile.nombre, clienteTelefono: profile.telefonoNormalizado, clienteEmail: "", hora: "14:00", direccion: "Evento temporal 99", locationUrl: "", domicilioOcasional: true, guardarDomicilio: false });
  const occasional = await request(app).post("/admin/appointments").set("Authorization", auth()).send(occasionalPayload);
  assert.equal(occasional.status, 201, occasional.text);
  assert.equal((await CustomerProfile.findById(profile._id).lean()).direccionesUsadas.length, beforeOccasional);

  const lookup = await request(app).get(`/admin/customers/lookup?telefono=${profile.telefonoNormalizado}&customerId=${profile._id}`).set("Authorization", auth());
  assert.equal(lookup.status, 200, lookup.text);
  const guardadasDisponibles = lookup.body.direcciones.filter((item) => item.id);
  assert.equal(guardadasDisponibles.length, 2, "los domicilios archivados no aparecen como registros seleccionables");
  assert.equal(guardadasDisponibles.filter((item) => item.principal).length, 1);
  assert.equal(lookup.body.direcciones.some((item) => item.id === first.body.addressId), false);
  assert.equal(lookup.body.direcciones.some((item) => item.direccion === "Evento temporal 99" && !item.id), true, "la cita ocasional queda sólo como antecedente histórico");
});
