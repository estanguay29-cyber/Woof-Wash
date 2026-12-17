"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const Appointment = require("../Appointment");
const loyalty = require("../services/legacyLoyaltyProjection");

function mixedAppointment(overrides = {}) {
  return {
    clienteNombre: "Cliente ficticio",
    clienteTelefono: "5550000000",
    servicioTipo: "mascota",
    servicioNombre: "Visita combinada",
    servicioKey: "visita_combinada",
    fecha: "2026-12-20",
    hora: "10:00",
    zona: "Prueba",
    direccion: "Domicilio ficticio",
    serviciosDetalle: [
      { tipo: "mascota", mascotaNombre: "Luna" },
      { tipo: "mascota", mascotaNombre: "Max" },
      { tipo: "auto", categoria: "SUV" },
      { tipo: "auto", categoria: "Sedán" },
      { tipo: "auto", categoria: "Pickup" }
    ],
    ...overrides
  };
}

test("una sola cita admite servicios de mascotas y autos", () => {
  const appointment = new Appointment(mixedAppointment());
  assert.equal(appointment.validateSync(), undefined);
  assert.equal(appointment.serviciosDetalle.length, 5);
});

test("la fidelidad cuenta unidades independientes por categoría", () => {
  const appointment = mixedAppointment({ estado: "completada" });
  assert.equal(loyalty.countAppointmentUnitsForType(appointment, "mascota"), 2);
  assert.equal(loyalty.countAppointmentUnitsForType(appointment, "auto"), 3);
  const progress = loyalty.createProgress([appointment]);
  assert.equal(progress.mascota.cantidad, 2);
  assert.equal(progress.auto.cantidad, 3);
});

test("las citas históricas conservan su conteo", () => {
  const legacyPet = { servicioTipo: "mascota", serviciosDetalle: [{ tipo: "mascota", mascotaNombre: "Luna" }] };
  const legacyCar = { servicioTipo: "auto" };
  assert.equal(loyalty.countAppointmentUnitsForType(legacyPet, "mascota"), 1);
  assert.equal(loyalty.countAppointmentUnitsForType(legacyPet, "auto"), 0);
  assert.equal(loyalty.countAppointmentUnitsForType(legacyCar, "auto"), 1);
});
