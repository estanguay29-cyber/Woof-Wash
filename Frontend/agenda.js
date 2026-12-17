const AGENDA_API_URL = "https://woof-wash.onrender.com";
const WOOF_WASH_WHATSAPP_NUMBER = "523337276934";
console.log("[AGENDA] pet behavior render version 4");
console.log("[AGENDA] versión resumen diagnóstico 2");

const AGENDA_SERVICE_ZONES_FALLBACK = [
  { value: "zona_1", label: "Zona 1", nombre: "Valle Real - Solares", mapImage: "img/Zona1.jpg" },
  { value: "zona_2", label: "Zona 2", nombre: "Jardín Real", mapImage: "img/Zona2.jpg" },
  { value: "zona_3", label: "Zona 3", nombre: "Puerta de Hierro - Rinconada del Bosque", mapImage: "img/Zona3.jpg" },
  { value: "zona_4", label: "Zona 4", nombre: "San Javier", mapImage: "img/Zona4.jpg" },
  { value: "zona_5", label: "Zona 5", nombre: "Guadalupe - Paseos del Sol", mapImage: "img/Zona5.jpg" },
  { value: "zona_6", label: "Zona 6", nombre: "Expo Guadalajara", mapImage: "img/Zona6.jpg" }
];

const AGENDA_LEGACY_ZONES_FALLBACK = [
  "Zapopan",
  "Guadalajara",
  "Tlaquepaque",
  "Tonala",
  "Zapopan Norte",
  "Toda la ZMG"
];

const AGENDA_ZONE_RULES_FALLBACK = {
  0: { dia: "Domingo", zona: "Descanso", esDescanso: true, permiteTodasLasZonas: false },
  1: { dia: "Lunes", zona: "zona_1", esDescanso: false, permiteTodasLasZonas: false },
  2: { dia: "Martes", zona: "zona_2", esDescanso: false, permiteTodasLasZonas: false },
  3: { dia: "Miércoles", zona: "zona_3", esDescanso: false, permiteTodasLasZonas: false },
  4: { dia: "Jueves", zona: "zona_4", esDescanso: false, permiteTodasLasZonas: false },
  5: { dia: "Viernes", zona: "zona_5", esDescanso: false, permiteTodasLasZonas: false },
  6: { dia: "Sábado", zona: "zona_6", esDescanso: false, permiteTodasLasZonas: false }
};

let agendaZoneConfig = {
  zones: AGENDA_SERVICE_ZONES_FALLBACK,
  rulesByDay: AGENDA_ZONE_RULES_FALLBACK,
  legacyZones: AGENDA_LEGACY_ZONES_FALLBACK
};

const AGENDA_ESTADOS = {
  pendiente: "Pendiente",
  confirmada: "Confirmada",
  en_camino: "En camino",
  completada: "Completada",
  cancelada: "Cancelada",
  no_asistio: "No asistió"
};

const AGENDA_FORMULARIO_SATISFACCION = "https://docs.google.com/forms/d/e/1FAIpQLSebiP1f_OOr6ikq6u4_nwIy-VZZob4-kAKiZ4pddXs1QTNZAw/viewform?usp=header";

const AGENDA_ETIQUETAS_CALIFICACION = {
  5: "Excelente servicio",
  4: "Buen servicio",
  3: "Regular",
  2: "Revisar atencion",
  1: "Revisar atencion"
};

const AGENDA_REWARD_TYPES = {
  mascota: "mascota",
  auto: "auto"
};

const AGENDA_SERVICIOS_MIN = 1;
const AGENDA_SERVICIOS_MAX = 5;
const AGENDA_TRASLADO_UNICO_MINUTOS = 30;
const AGENDA_DURACION_BLOQUEADA_MIN = 30;
const AGENDA_DURACION_BLOQUEADA_MAX = 720;
const AGENDA_DURACIONES_SERVICIO = {
  mascota: {
    esencial: 80,
    spa: 120
  },
  auto: {
    lavado_basico: 60,
    lavado_completo: 90
  }
};

const SERVICIOS_CATALOGO = {
  mascota: {
    categorias: [
      { value: "Chico", label: "Chico, hasta 10 kg", nombre: "Mascota chico" },
      { value: "Mediano", label: "Mediano, 11 a 25 kg", nombre: "Mascota mediano" },
      { value: "Grande", label: "Grande, 26 a 39 kg", nombre: "Mascota grande" },
      { value: "Gigante", label: "Gigante, m\u00e1s de 40 kg", nombre: "Mascota gigante" }
    ],
    paquetes: [
      { value: "Esencial", label: "Esencial", nombre: "Esencial" },
      { value: "SPA", label: "SPA", nombre: "SPA" }
    ]
  },
  auto: {
    categorias: [
      { value: "Auto chico", label: "Auto chico", nombre: "Auto chico" },
      { value: "Auto mediano", label: "Auto mediano", nombre: "Auto mediano" },
      { value: "Camioneta/SUV", label: "Camioneta/SUV", nombre: "Camioneta/SUV" },
      { value: "Pick Up", label: "Camioneta pickup", nombre: "Pick Up" }
    ],
    paquetes: [
      { value: "Lavado b\u00e1sico", label: "Lavado b\u00e1sico", nombre: "Lavado b\u00e1sico" },
      { value: "Lavado completo", label: "Lavado completo", nombre: "Lavado completo" }
    ]
  }
};

const AGENDA_PHONE_COUNTRIES = {
  "52": { country: "MX", label: "México", nationalLength: 10 },
  "1": { country: "US", label: "Estados Unidos/Canadá", minLength: 10, maxLength: 10 }
};

let citasAgenda = [];
let rewardsPorTelefono = {};
let citaEnEdicionId = null;
let citaEnDetalleId = null;
let detalleEstadoActualizando = false;
let citaPendienteCompletar = null;
let settlementIntentKey = null;
let settlementIntentUncertain = false;
let settlementRevisionContext = null;
let settlementRevisionSubmitting = false;
let settlementRevisionUncertain = false;
let completePaymentMode = "cash";
let completeGiftQuote = null;
let completeGiftRemainderMode = "cash";
const SETTLEMENT_INTENT_STORAGE_KEY = "ww_financial_settlement_intent_v1";
const SETTLEMENT_INTENT_TTL_MS = 24 * 60 * 60 * 1000;
const SETTLEMENT_REVISION_STORAGE_KEY = "ww_financial_settlement_revision_intent_v1";
const SETTLEMENT_REVISION_TTL_MS = 24 * 60 * 60 * 1000;
let citaPendienteCancelacionId = null;
let filtroRangoActual = null;
let filtroEstadoActual = "todos";
let filtroDiaActual = null; // single-day view (YYYY-MM-DD)
let citaEnEdicionServicioLegacy = false;
let servicioEdicionActualizado = false;
let disponibilidadCrearActual = null;
let disponibilidadEditarActual = null;
let lookupClienteTimer = null;
let lookupClienteRequestId = 0;
let lookupClienteTelefono = "";
let rewardClienteActual = null;
let clasificacionClienteActual = { clasificacion: "gray", observaciones: "" };
let mascotasPersistentesCliente = [];
let autosPersistentesCliente = [];
let mascotasHistoricasCliente = [];
let autosHistoricosCliente = [];
let direccionesClienteActual = [];
let selectedCustomerProfileId = "";
let selectedAddressId = "";
let duracionBloqueadaManualCrear = false;
let duracionBloqueadaManualEditar = false;
let empleadosAgenda = [];
let calendarioAgendaVisual = null;
let resumenMananaEnProceso = false;
let resumenFechaTrigger = null;
let fotosResumenManana = [];
let urlsObjetoFotosResumen = [];
let weeklyRevenueData = null;
let weeklyRevenueTrigger = null;
let weeklyRevenueRequest = null;
let weeklyRevenueController = null;
let weeklyRevenueGeneration = 0;
let financeActiveTab = "income";
let financePeriod = { draft: null, active: null };
let financePeriodConsultationKey = null;

function esFechaCivilValidaAgenda(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function iniciarConsultaPeriodoFinanciero(from, to) {
  const key = `${from}|${to}`;
  if (financePeriodConsultationKey === key) return null;
  financePeriodConsultationKey = key;
  return key;
}

function finalizarConsultaPeriodoFinanciero(key) {
  if (financePeriodConsultationKey === key) financePeriodConsultationKey = null;
}

function sumarDiasCivilesAgenda(value, amount) {
  const [year, month, day] = String(value).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + amount)).toISOString().slice(0, 10);
}

function obtenerSemanaOperativaAgenda(today = obtenerFechaMexicoAgenda()) {
  const [year, month, day] = today.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const from = sumarDiasCivilesAgenda(today, -((weekday + 1) % 7));
  return { from, to: sumarDiasCivilesAgenda(from, 6) };
}

function validarPeriodoFinancieroAgenda(from, to, today = obtenerFechaMexicoAgenda()) {
  if (!esFechaCivilValidaAgenda(from) || !esFechaCivilValidaAgenda(to)) return "Selecciona fechas válidas.";
  if (from > to) return "La fecha inicial no puede ser posterior a la final.";
  if (from > today) return "El periodo no puede comenzar en el futuro.";
  return "";
}

function obtenerPeriodoFinancieroConsultable() {
  const selected = financePeriod.active;
  if (!selected) return null;
  const today = obtenerFechaMexicoAgenda();
  return { from: selected.from, to: selected.to > today ? today : selected.to };
}

function renderPeriodoFinancieroActivo() {
  const selected = financePeriod.active;
  const effective = obtenerPeriodoFinancieroConsultable();
  const node = document.getElementById("financePeriodActive");
  if (!node || !selected || !effective) return;
  const selectedText = `${formatWeeklyDate(selected.from)} – ${formatWeeklyDate(selected.to, { year: "numeric" })}`;
  node.textContent = effective.to === selected.to
    ? `Periodo activo: ${selectedText}`
    : `Periodo activo: ${selectedText} · Consultable hasta ${formatWeeklyDate(effective.to)}`;
}

function prepararPeriodoFinancieroDefault() {
  const range = obtenerSemanaOperativaAgenda();
  financePeriod = { draft: { ...range }, active: { ...range } };
  const from = document.getElementById("financeSummaryFrom");
  const to = document.getElementById("financeSummaryTo");
  if (from) from.value = range.from;
  if (to) to.value = range.to;
  renderPeriodoFinancieroActivo();
}

function invalidarResumenFinanciero() {
  try { window.WoofWashAdminFinanceSummary?.invalidate?.(); } catch { /* El PATCH confirmado no depende del observador de caché. */ }
}

function obtenerApiBaseAgenda() {
  const hostname = window.location.hostname;
  const esLocal = hostname === "localhost" || hostname === "127.0.0.1";
  return esLocal ? "http://localhost:3000" : AGENDA_API_URL;
}

function obtenerTokenAgenda() {
  return localStorage.getItem("token") || "";
}

function cerrarSesionAgenda() {
  localStorage.removeItem("token");
  localStorage.removeItem("usuario");
}

function manejarRespuestaAuthAgenda(res, data = {}) {
  if (res.status === 401) {
    const message = data.message || "Tu sesion expiro. Inicia sesion de nuevo.";
    cerrarSesionAgenda();
    localStorage.setItem("authRedirect", "agenda.html");
    alert(message);
    window.location.href = "login.html";
    throw { status: 401, message };
  }

  if (res.status === 403) {
    const message = data.message || "No tienes permisos suficientes para acceder a la agenda.";
    alert(message);
    throw { status: 403, message };
  }
}

async function agendaFetch(path, options = {}) {
  const token = obtenerTokenAgenda();
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const res = await fetch(`${obtenerApiBaseAgenda()}${path}`, {
    ...options,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      Authorization: "Bearer " + token,
      ...(options.headers || {})
    }
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    manejarRespuestaAuthAgenda(res, data);
    const error = new Error(data.message || data.error || "No se pudo completar la solicitud");
    error.status = res.status;
    error.code = data.code || "";
    error.data = data;
    throw error;
  }

  const method = String(options.method || "GET").toUpperCase();
  if (["POST", "PATCH", "DELETE"].includes(method) && path.startsWith("/admin/appointments")) {
    calendarioAgendaVisual?.refresh();
  }

  return data;
}

function obtenerFechaMexicoAgenda() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

function formatWeeklyDate(value, options = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return "Fecha inválida";
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: "America/Mexico_City", day: "numeric", month: "long", ...options
  }).format(new Date(`${value}T12:00:00-06:00`));
}

function weeklyServiceSummary(appointment = {}) {
  const details = Array.isArray(appointment.serviciosDetalle) ? appointment.serviciosDetalle : [];
  const labels = details.map((item) => [item.nombre, item.paquete].filter(Boolean).join(" — ")).filter(Boolean);
  return labels.length ? labels.join(" · ") : appointment.servicio || "Servicio";
}

function renderWeeklyRevenue(data) {
  weeklyRevenueData = data;
  const money = (value) => formatMonedaMXN(Number(value) || 0);
  const range = `${formatWeeklyDate(data.semanaInicio)} – ${formatWeeklyDate(data.semanaFin)}`;
  document.getElementById("weeklyRevenueTotal").textContent = money(data.totalSemanal);
  document.getElementById("weeklyRevenueRange").textContent = range;
  document.getElementById("weeklyRevenueDateRange").textContent = `${range} · America/Mexico_City`;
  document.getElementById("weeklyRevenueModalTotal").textContent = money(data.totalSemanal);
  document.getElementById("weeklyRevenueCompleted").textContent = String(data.citasCompletadas || 0);
  document.getElementById("weeklyRevenueRegistered").textContent = String(data.citasConMonto || 0);
  document.getElementById("weeklyRevenueMissing").textContent = String(data.citasSinMonto || 0);
  document.getElementById("weeklyRevenueWarning")?.classList.toggle("hidden", data.consistente !== false);
  const list = document.getElementById("weeklyRevenueList");
  if (!list) return;
  if (!Array.isArray(data.citas) || !data.citas.length) {
    list.innerHTML = `<div class="agenda-empty-state"><h3>Sin citas completadas</h3><p>No hay cobros que mostrar en esta semana.</p></div>`;
    return;
  }
  list.innerHTML = data.citas.map((appointment) => {
    const registered = Number.isFinite(appointment.montoCobrado);
    const hasRevisableSettlement = registered
      && Boolean(appointment.activeSettlementId)
      && Number.isInteger(appointment.financialVersion)
      && ["cash", "transfer"].includes(appointment.paymentMethod);
    const amountLabel = registered
      ? `Cobrado: ${money(appointment.montoCobrado)}${appointment.montoCobrado === 0 && appointment.rewardGratisAplicado ? " — Canje o cortesía" : ""}`
      : appointment.montoEstado === "invalid" ? "Monto inválido — requiere corrección" : "Monto no registrado";
    const paymentLabel = appointment.paymentMethod === "cash" ? "Efectivo"
      : appointment.paymentMethod === "transfer" ? "Transferencia" : "⚠️ Forma de pago pendiente";
    const employees = Array.isArray(appointment.empleados) && appointment.empleados.length
      ? appointment.empleados.join(", ") : "Sin asignar";
    return `<article class="weekly-revenue-row" data-weekly-appointment="${escapeHtml(appointment.id)}">
      <div class="weekly-revenue-row-main">
        <strong>${escapeHtml(formatWeeklyDate(appointment.fecha, { weekday: "long" }))} · ${escapeHtml(appointment.hora || "Sin hora")}</strong>
        <span>${escapeHtml(appointment.cliente || "Cliente")}</span>
        <span>${escapeHtml(weeklyServiceSummary(appointment))}</span>
        <small>Completada · ${escapeHtml(employees)}</small>
      </div>
      <div class="weekly-revenue-row-action">
        <strong class="${registered ? "" : "is-missing"}">${escapeHtml(amountLabel)}</strong>
        ${registered ? `<small class="weekly-revenue-payment${appointment.paymentMethod ? "" : " is-pending"}">${escapeHtml(paymentLabel)}</small>` : ""}
        <button type="button" class="admin-button admin-button-light" data-weekly-edit>${registered ? "Editar cobro" : "Registrar cobro"}</button>
      </div>
      <form class="weekly-revenue-edit hidden${hasRevisableSettlement ? " is-protected" : ""}" data-weekly-form>
        ${hasRevisableSettlement ? `
          <div class="weekly-revenue-protected-copy">
            <strong>Liquidación financiera activa</strong>
            <span>El importe está protegido. Usa el flujo autorizado para corregir únicamente el método de pago.</span>
          </div>
          <button type="button" class="admin-button admin-button-dark" data-weekly-revise>Corregir método de pago</button>
        ` : `
          <label>Monto cobrado
            <input name="totalCobrado" type="number" inputmode="decimal" min="0" max="1000000" step="0.01" value="${registered ? escapeHtml(String(appointment.montoCobrado)) : ""}" required>
          </label>
          <fieldset class="weekly-revenue-payment-field"><legend>Forma de pago</legend>
            <label><input name="paymentMethod" type="radio" value="cash" ${appointment.paymentMethod === "cash" ? "checked" : ""} required><span>Efectivo</span></label>
            <label><input name="paymentMethod" type="radio" value="transfer" ${appointment.paymentMethod === "transfer" ? "checked" : ""} required><span>Transferencia</span></label>
            <label><input name="paymentMethod" type="radio" value="" ${appointment.paymentMethod == null ? "checked" : ""} required><span>Desconocido</span></label>
          </fieldset>
          <button type="submit" class="admin-button admin-button-dark">Guardar</button>
        `}
        <button type="button" class="admin-button admin-button-light" data-weekly-cancel>Cancelar</button>
        <span class="weekly-revenue-row-status" role="status" aria-live="polite"></span>
      </form>
    </article>`;
  }).join("");
}

async function cargarIngresoSemanal({ silent = false, force = false } = {}) {
  const status = document.getElementById("weeklyRevenueStatus");
  if (!silent && status) status.textContent = "Cargando ingresos de la semana...";
  const range = obtenerPeriodoFinancieroConsultable();
  if (!range) return null;
  const key = `${range.from}|${range.to}`;
  if (!force && weeklyRevenueData?._rangeKey === key) return weeklyRevenueData;
  weeklyRevenueController?.abort();
  weeklyRevenueController = new AbortController();
  const controller = weeklyRevenueController;
  const generation = ++weeklyRevenueGeneration;
  weeklyRevenueRequest = (async () => {
    try {
      const data = await agendaFetch(`/admin/appointments/weekly-revenue?from=${encodeURIComponent(range.from)}&to=${encodeURIComponent(range.to)}`, { signal: controller.signal });
      if (generation !== weeklyRevenueGeneration || controller.signal.aborted) return null;
      data._rangeKey = key;
      renderWeeklyRevenue(data);
      if (status) status.textContent = "";
    } catch (error) {
      if (error?.name !== "AbortError" && generation === weeklyRevenueGeneration && status) status.textContent = error.message || "No se pudieron cargar los ingresos.";
    } finally {
      if (generation === weeklyRevenueGeneration) weeklyRevenueRequest = null;
    }
  })();
  return weeklyRevenueRequest;
}

async function manejarWeeklyRevenue(event) {
  const row = event.target.closest("[data-weekly-appointment]");
  if (!row) return;
  if (event.target.closest("[data-weekly-revise]")) {
    const appointment = weeklyRevenueData?.citas?.find((item) => String(item.id) === String(row.dataset.weeklyAppointment));
    if (appointment) abrirCorreccionMetodoPago({
      id: appointment.id,
      cliente: appointment.cliente,
      totalCobrado: appointment.montoCobrado,
      paymentMethod: appointment.paymentMethod,
      activeSettlementId: appointment.activeSettlementId,
      financialVersion: appointment.financialVersion,
      source: "weekly"
    });
  } else if (event.target.closest("[data-weekly-edit]")) {
    row.querySelector("[data-weekly-form]")?.classList.remove("hidden");
    row.querySelector("[data-weekly-edit]").disabled = true;
    row.querySelector("input")?.focus();
  } else if (event.target.closest("[data-weekly-cancel]")) {
    row.querySelector("[data-weekly-form]")?.classList.add("hidden");
    row.querySelector("[data-weekly-edit]").disabled = false;
  }
}

async function guardarWeeklyRevenue(event) {
  if (!event.target.matches("[data-weekly-form]")) return;
  event.preventDefault();
  const form = event.target;
  const row = form.closest("[data-weekly-appointment]");
  const input = form.elements.totalCobrado;
  const paymentMethod = new FormData(form).get("paymentMethod");
  const status = form.querySelector("[role=status]");
  if (!input.checkValidity()) return input.reportValidity();
  const text = String(input.value || "");
  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    status.textContent = "Usa un monto válido con máximo dos decimales.";
    return;
  }
  if (!["cash", "transfer", ""].includes(paymentMethod)) {
    status.textContent = "Selecciona una forma de pago.";
    return;
  }
  form.querySelectorAll("button, input").forEach((control) => { control.disabled = true; });
  status.textContent = "Guardando…";
  try {
    await agendaFetch(`/admin/appointments/${encodeURIComponent(row.dataset.weeklyAppointment)}/charged-amount`, {
      method: "PATCH", body: JSON.stringify({ totalCobrado: Number(text), paymentMethod: paymentMethod || null })
    });
    invalidarResumenFinanciero();
    weeklyRevenueData = null;
    await cargarIngresoSemanal({ silent: true, force: true });
    document.getElementById("weeklyRevenueStatus").textContent = "Monto guardado correctamente.";
  } catch (error) {
    form.querySelectorAll("button, input").forEach((control) => { control.disabled = false; });
    status.textContent = error.message || "No se pudo guardar el monto.";
  }
}

function abrirWeeklyRevenue(initialTab = "income") {
  const modal = document.getElementById("weeklyRevenueModal");
  if (!modal || !modal.classList.contains("hidden")) return;
  weeklyRevenueTrigger = document.activeElement;
  prepararPeriodoFinancieroDefault();
  document.getElementById("weeklyRevenueStatus").textContent = "Cargando ingresos de la semana...";
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("agenda-modal-open");
  activarWeeklyRevenueTab(initialTab);
  document.getElementById("weeklyRevenueClose")?.focus();
  if (initialTab === "income") cargarIngresoSemanal();
}

function abrirGiftCardsAdmin() {
  abrirWeeklyRevenue("giftCards");
}

function cerrarWeeklyRevenue() {
  const modal = document.getElementById("weeklyRevenueModal");
  modal?.classList.add("hidden");
  modal?.setAttribute("aria-hidden", "true");
  document.body.classList.remove("agenda-modal-open");
  window.WoofWashAdminExpenses?.deactivate?.();
  window.WoofWashAdminFinanceSummary?.deactivate?.();
  weeklyRevenueGeneration += 1;
  weeklyRevenueController?.abort();
  weeklyRevenueController = null;
  weeklyRevenueTrigger?.focus?.();
}

async function activarWeeklyRevenueTab(tab) {
  financeActiveTab = tab;
  const periodPending = Boolean(financePeriod.draft && financePeriod.active
    && (financePeriod.draft.from !== financePeriod.active.from || financePeriod.draft.to !== financePeriod.active.to));
  const income = tab === "income";
  const expenses = tab === "expenses";
  const summary = tab === "summary";
  const giftCards = tab === "giftCards";
  document.getElementById("weeklyRevenueIncomeTab")?.setAttribute("aria-selected", String(income));
  document.getElementById("weeklyRevenueExpenseTab")?.setAttribute("aria-selected", String(expenses));
  document.getElementById("weeklyRevenueSummaryTab")?.setAttribute("aria-selected", String(summary));
  document.getElementById("weeklyRevenueGiftCardsTab")?.setAttribute("aria-selected", String(giftCards));
  document.getElementById("weeklyRevenueIncomePanel")?.classList.toggle("hidden", !income);
  document.getElementById("weeklyRevenueExpensePanel")?.classList.toggle("hidden", !expenses);
  document.getElementById("weeklyRevenueSummaryPanel")?.classList.toggle("hidden", !summary);
  document.getElementById("weeklyRevenueGiftCardsPanel")?.classList.toggle("hidden", !giftCards);
  if (expenses && !periodPending) await window.WoofWashAdminExpenses?.activate?.();
  else window.WoofWashAdminExpenses?.deactivate?.();
  if (summary && !periodPending) await window.WoofWashAdminFinanceSummary?.activate?.();
  else window.WoofWashAdminFinanceSummary?.deactivate?.();
  if (giftCards) await window.WoofWashAdminGiftCards?.load?.();
}

function marcarPeriodoFinancieroPendiente() {
  financePeriod.draft = {
    from: document.getElementById("financeSummaryFrom")?.value || "",
    to: document.getElementById("financeSummaryTo")?.value || ""
  };
  document.getElementById("financePeriodStatus").textContent = "Seleccionaste un nuevo periodo. Pulsa Consultar periodo para actualizar.";
  document.getElementById("weeklyRevenueIncomePanel")?.classList.add("is-period-pending");
  window.WoofWashAdminExpenses?.periodPending?.();
  window.WoofWashAdminFinanceSummary?.periodPending?.();
}

async function consultarPeriodoFinanciero(event) {
  event?.preventDefault?.();
  const draft = financePeriod.draft || {};
  const error = validarPeriodoFinancieroAgenda(draft.from, draft.to);
  const status = document.getElementById("financePeriodStatus");
  if (error) { status.textContent = error; status.classList.add("is-error"); return; }
  const consultationKey = iniciarConsultaPeriodoFinanciero(draft.from, draft.to);
  if (!consultationKey) return;
  try {
    financePeriod.active = { ...draft };
    status.textContent = "";
    status.classList.remove("is-error");
    renderPeriodoFinancieroActivo();
    document.getElementById("weeklyRevenueIncomePanel")?.classList.remove("is-period-pending");
    weeklyRevenueData = null;
    weeklyRevenueGeneration += 1;
    weeklyRevenueController?.abort();
    window.WoofWashAdminExpenses?.periodChanged?.();
    window.WoofWashAdminFinanceSummary?.periodChanged?.();
    if (financeActiveTab === "income") await cargarIngresoSemanal({ force: true });
    if (financeActiveTab === "expenses") await window.WoofWashAdminExpenses?.activate?.();
    if (financeActiveTab === "summary") await window.WoofWashAdminFinanceSummary?.activate?.();
  } finally {
    finalizarConsultaPeriodoFinanciero(consultationKey);
  }
}

function configurarWeeklyRevenue() {
  const button = document.getElementById("weeklyRevenueButton");
  const close = document.getElementById("weeklyRevenueClose");
  const modal = document.getElementById("weeklyRevenueModal");
  const list = document.getElementById("weeklyRevenueList");
  if (!button || button.dataset.listenerBound === "true") return;
  document.getElementById("weeklyRevenueButton")?.addEventListener("click", () => abrirWeeklyRevenue());
  document.getElementById("giftCardsNavButton")?.addEventListener("click", abrirGiftCardsAdmin);
  close?.addEventListener("click", cerrarWeeklyRevenue);
  modal?.addEventListener("click", (event) => {
    if (event.target === modal) cerrarWeeklyRevenue();
  });
  list?.addEventListener("click", manejarWeeklyRevenue);
  list?.addEventListener("submit", guardarWeeklyRevenue);
  document.getElementById("weeklyRevenueIncomeTab")?.addEventListener("click", () => activarWeeklyRevenueTab("income"));
  document.getElementById("weeklyRevenueExpenseTab")?.addEventListener("click", () => activarWeeklyRevenueTab("expenses"));
  document.getElementById("weeklyRevenueSummaryTab")?.addEventListener("click", () => activarWeeklyRevenueTab("summary"));
  document.getElementById("weeklyRevenueGiftCardsTab")?.addEventListener("click", () => activarWeeklyRevenueTab("giftCards"));
  document.addEventListener("keydown", (event) => {
    const nestedOpen = ["expenseWorkspace", "expenseConfirm", "expenseTicketViewer", "agendaSettlementRevisionModal"]
      .some((id) => !document.getElementById(id)?.classList.contains("hidden"));
    if (event.key === "Escape" && !nestedOpen && !modal?.classList.contains("hidden")) cerrarWeeklyRevenue();
  });
  document.getElementById("financePeriodForm")?.addEventListener("submit", consultarPeriodoFinanciero);
  ["financeSummaryFrom", "financeSummaryTo"].forEach((id) => document.getElementById(id)?.addEventListener("change", marcarPeriodoFinancieroPendiente));
  const getWeeklyFinanceRange = async () => obtenerPeriodoFinancieroConsultable();
  window.WoofWashAdminExpenses?.init?.({
    fetcher: agendaFetch,
    getRange: getWeeklyFinanceRange,
    onFinanceDataChanged: invalidarResumenFinanciero
  });
  window.WoofWashAdminFinanceSummary?.init?.({
    fetcher: agendaFetch,
    getRange: getWeeklyFinanceRange
  });
  window.WoofWashAdminGiftCards?.init?.({ fetcher: agendaFetch });
  button.dataset.listenerBound = "true";
}

function inicializarCalendarioAgenda() {
  if (calendarioAgendaVisual) {
    calendarioAgendaVisual.updateSize();
    return calendarioAgendaVisual;
  }
  const host = document.getElementById("agendaSharedCalendar");
  const calendarApi = window.WoofWashAppointmentsCalendar;
  if (!host || !calendarApi?.createAppointmentsCalendar) return null;
  try {
    calendarioAgendaVisual = calendarApi.createAppointmentsCalendar({
      container: host,
      initialView: "dayGridMonth",
      locale: "es",
      timeZone: "America/Mexico_City",
      loadEvents: async ({ startDate, endDate, signal }) => agendaFetch(
        `/admin/appointments/calendar?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`,
        { signal }
      )
    });
    return calendarioAgendaVisual;
  } catch (error) {
    host.textContent = error.message || "No se pudo inicializar el calendario.";
    host.classList.add("appointments-calendar-init-error");
    return null;
  }
}

function cambiarVistaAgenda(tipo) {
  const mostrarCalendario = tipo === "calendar";
  const listView = document.getElementById("agendaListView");
  const calendarView = document.getElementById("agendaCalendarView");
  const listButton = document.getElementById("btnAgendaVistaLista");
  const calendarButton = document.getElementById("btnAgendaVistaCalendario");
  listView?.classList.toggle("hidden", mostrarCalendario);
  calendarView?.classList.toggle("hidden", !mostrarCalendario);
  listButton?.classList.toggle("is-active", !mostrarCalendario);
  calendarButton?.classList.toggle("is-active", mostrarCalendario);
  listButton?.setAttribute("aria-pressed", String(!mostrarCalendario));
  calendarButton?.setAttribute("aria-pressed", String(mostrarCalendario));
  if (mostrarCalendario) {
    const yaInicializado = Boolean(calendarioAgendaVisual);
    const calendar = inicializarCalendarioAgenda();
    window.requestAnimationFrame(() => {
      calendar?.updateSize();
      if (yaInicializado) calendar?.refresh();
    });
  }
}

function configurarCalendarioAgenda() {
  document.getElementById("btnAgendaVistaLista")?.addEventListener("click", () => cambiarVistaAgenda("list"));
  document.getElementById("btnAgendaVistaCalendario")?.addEventListener("click", () => cambiarVistaAgenda("calendar"));
}

const AGENDA_RANGO_STORAGE_KEY = "agendaRangoFechas";

function obtenerFechaLocalISO(fecha = new Date()) {
  const year = fecha.getFullYear();
  const month = String(fecha.getMonth() + 1).padStart(2, "0");
  const day = String(fecha.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function guardarRangoAgendaStorage(rango) {
  try {
    if (!rango || !rango.desde || !rango.hasta) {
      localStorage.removeItem(AGENDA_RANGO_STORAGE_KEY);
      return;
    }
    localStorage.setItem(
      AGENDA_RANGO_STORAGE_KEY,
      JSON.stringify({ startDate: rango.desde, endDate: rango.hasta })
    );
  } catch (error) {
    console.warn("No se pudo guardar el rango en storage", error);
  }
}

function leerRangoAgendaStorage() {
  try {
    const raw = localStorage.getItem(AGENDA_RANGO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.startDate || !parsed.endDate) return null;
    if (parsed.startDate > parsed.endDate) {
      localStorage.removeItem(AGENDA_RANGO_STORAGE_KEY);
      return null;
    }
    return { desde: parsed.startDate, hasta: parsed.endDate };
  } catch (error) {
    console.warn("No se pudo leer el rango de storage", error);
    return null;
  }
}

function limpiarRangoAgendaStorage() {
  try {
    localStorage.removeItem(AGENDA_RANGO_STORAGE_KEY);
  } catch (error) {
    console.warn("No se pudo limpiar el rango en storage", error);
  }
}

function actualizarModoVisual() {
  const elems = obtenerElementosAgenda();
  const indicator = elems.agendaModeIndicator;
  const btnHoy = elems.btnHoy;
  const verDia = elems.filtroVerDia;
  const desde = elems.filtroFechaDesde;
  const hasta = elems.filtroFechaHasta;

  if (!indicator) return;

  if (filtroRangoActual && filtroRangoActual.desde && filtroRangoActual.hasta) {
    indicator.innerHTML = `Modo: <strong>Rango</strong>`;
    btnHoy?.classList.remove("is-active");
    if (verDia) verDia.value = "";
  } else if (filtroDiaActual) {
    indicator.innerHTML = `Modo: <strong>Día específico</strong>`;
    btnHoy?.classList.remove("is-active");
    if (desde) { /* keep range inputs unchanged */ }
    if (verDia) verDia.value = filtroDiaActual;
  } else {
    indicator.innerHTML = `Modo: <strong>Hoy</strong>`;
    btnHoy?.classList.add("is-active");
    if (verDia) verDia.value = "";
  }
}

function setModoHoy() {
  filtroRangoActual = null;
  filtroDiaActual = null;
  const hoy = obtenerFechaLocalISO();
  const elems = obtenerElementosAgenda();
  if (elems.filtroFechaDesde) elems.filtroFechaDesde.value = "";
  if (elems.filtroFechaHasta) elems.filtroFechaHasta.value = "";
  if (elems.filtroVerDia) elems.filtroVerDia.value = "";
  actualizarModoVisual();
}

function setModoDia(dia) {
  if (!dia) return;
  filtroRangoActual = null;
  filtroDiaActual = dia;
  const elems = obtenerElementosAgenda();
  if (elems.filtroFechaDesde) elems.filtroFechaDesde.value = "";
  if (elems.filtroFechaHasta) elems.filtroFechaHasta.value = "";
  if (elems.filtroVerDia) elems.filtroVerDia.value = dia;
  actualizarModoVisual();
}

function setModoRango(desde, hasta) {
  filtroRangoActual = { desde: desde || "", hasta: hasta || "" };
  filtroDiaActual = null;
  const elems = obtenerElementosAgenda();
  if (elems.filtroVerDia) elems.filtroVerDia.value = "";
  if (elems.filtroFechaDesde) elems.filtroFechaDesde.value = filtroRangoActual.desde;
  if (elems.filtroFechaHasta) elems.filtroFechaHasta.value = filtroRangoActual.hasta;
  guardarRangoAgendaStorage(filtroRangoActual);
  actualizarModoVisual();
}

function crearFechaLocal(fecha) {
  if (typeof fecha !== "string" || !fecha) return null;
  const parsed = new Date(`${fecha}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function sumarDias(fecha, dias) {
  const siguiente = new Date(fecha);
  siguiente.setDate(siguiente.getDate() + dias);
  return siguiente;
}

function obtenerRangoSemana(fechaBase = new Date()) {
  const inicio = new Date(fechaBase);
  const day = inicio.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  inicio.setDate(inicio.getDate() + diff);
  const fin = sumarDias(inicio, 6);
  return {
    desde: obtenerFechaLocalISO(inicio),
    hasta: obtenerFechaLocalISO(fin)
  };
}

function normalizarZonaAgenda(zona) {
  const value = String(zona || "").trim();
  const key = normalizarServicioKey(value);
  const zonaOficial = agendaZoneConfig.zones.find((item) => (
    item.value === value ||
    normalizarServicioKey(item.label) === key ||
    normalizarServicioKey(item.nombre) === key
  ));
  if (zonaOficial) return zonaOficial.value;
  if (value === "Tonal\u00c3\u00a1" || value === "Tonala" || value === "Tonalá") return "Tonala";
  return value;
}

function normalizarServicioKey(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function obtenerZonaServicio(value) {
  const normalizada = normalizarZonaAgenda(value);
  return agendaZoneConfig.zones.find((zona) => zona.value === normalizada) || null;
}

function formatearZonaServicio(value) {
  const zona = obtenerZonaServicio(value);
  if (!zona) return String(value || "");
  return `${zona.label} - ${zona.nombre}`;
}

function enriquecerReglaZona(regla = {}) {
  const zona = obtenerZonaServicio(regla.zona);
  return {
    ...regla,
    label: zona?.label || regla.zona || "",
    nombre: zona?.nombre || "",
    mapImage: zona?.mapImage || "",
    zone: zona
  };
}

async function cargarConfigZonasAgenda() {
  try {
    const res = await fetch(`${obtenerApiBaseAgenda()}/service-zones`, { cache: "no-store" });
    if (!res.ok) throw new Error("No se pudo cargar la configuracion de zonas.");
    const data = await res.json();
    agendaZoneConfig = {
      zones: Array.isArray(data.zones) && data.zones.length ? data.zones : AGENDA_SERVICE_ZONES_FALLBACK,
      rulesByDay: data.rulesByDay || AGENDA_ZONE_RULES_FALLBACK,
      legacyZones: Array.isArray(data.legacyZones) ? data.legacyZones : AGENDA_LEGACY_ZONES_FALLBACK
    };
  } catch (error) {
    agendaZoneConfig = {
      zones: AGENDA_SERVICE_ZONES_FALLBACK,
      rulesByDay: AGENDA_ZONE_RULES_FALLBACK,
      legacyZones: AGENDA_LEGACY_ZONES_FALLBACK
    };
  }
}

function poblarSelectZonasAgenda() {
  const elementos = obtenerElementosAgenda();
  const opcionesActivas = agendaZoneConfig.zones
    .map((zona) => `<option value="${escapeHtml(zona.value)}">${escapeHtml(`${zona.label} - ${zona.nombre}`)}</option>`)
    .join("");
  const opcionesLegacy = agendaZoneConfig.legacyZones
    .map((zona) => `<option value="${escapeHtml(zona)}">${escapeHtml(`${zona} (legacy)`)}</option>`)
    .join("");

  [elementos.zonaCita, elementos.editZonaCita].forEach((select) => {
    if (!select) return;
    const actual = normalizarZonaAgenda(select.value);
    select.innerHTML = `<option value="">Selecciona una fecha</option>${opcionesActivas}`;
    select.value = actual && [...select.options].some((option) => option.value === actual) ? actual : "";
  });

  if (elementos.filtroZona) {
    const actualFiltro = normalizarZonaAgenda(elementos.filtroZona.value || "todas");
    elementos.filtroZona.innerHTML = `<option value="todas">Todas</option>${opcionesActivas}${opcionesLegacy}`;
    elementos.filtroZona.value = [...elementos.filtroZona.options].some((option) => option.value === actualFiltro)
      ? actualFiltro
      : "todas";
  }
}

function crearResumenZonaHtml(regla, mensaje) {
  const zona = regla?.zone || obtenerZonaServicio(regla?.zona);
  const titulo = zona ? `${zona.label} - ${zona.nombre}` : regla?.zona || "";
  const imagen = zona?.mapImage
    ? `
      <figure class="agenda-zone-map-preview">
        <img src="${escapeHtml(zona.mapImage)}" alt="${escapeHtml(titulo)}" onerror="this.closest('figure').classList.add('is-image-missing');this.remove();">
        <figcaption>${escapeHtml(titulo)}</figcaption>
      </figure>
    `
    : "";
  return `
    <span>${escapeHtml(mensaje)}</span>
    ${imagen}
  `;
}

function normalizarBusquedaAgenda(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function obtenerDigitosTelefono(value) {
  return String(value || "").replace(/\D/g, "");
}

function obtenerTelefonoNormalizado({ codigoPais = "52", numero = "" } = {}) {
  const codigo = obtenerDigitosTelefono(codigoPais) || "52";
  let nacional = obtenerDigitosTelefono(numero);

  if (codigo === "52" && nacional.length === 12 && nacional.startsWith("52")) {
    nacional = nacional.slice(2);
  } else if (codigo === "1" && nacional.length === 11 && nacional.startsWith("1")) {
    nacional = nacional.slice(1);
  }

  const config = AGENDA_PHONE_COUNTRIES[codigo] || {};
  const esMexico = codigo === "52";
  const longitudValida = esMexico
    ? nacional.length === 10
    : nacional.length >= (config.minLength || 6) && nacional.length <= (config.maxLength || 15);

  return {
    codigoPais: codigo,
    nacional,
    normalizado: longitudValida ? `${codigo}${nacional}` : "",
    valido: longitudValida
  };
}

function separarTelefonoGuardado(value) {
  const digitos = obtenerDigitosTelefono(value);

  if (digitos.length === 12 && digitos.startsWith("52")) {
    return { codigoPais: "52", nacional: digitos.slice(2) };
  }

  if (digitos.length === 11 && digitos.startsWith("1")) {
    return { codigoPais: "1", nacional: digitos.slice(1) };
  }

  if (digitos.length === 10) {
    return { codigoPais: "52", nacional: digitos };
  }

  return { codigoPais: "52", nacional: digitos };
}

function prepararTelefonoFormulario(form, prefijo = "") {
  const paisId = prefijo ? "editClienteTelefonoPais" : "clienteTelefonoPais";
  const telefonoId = prefijo ? "editClienteTelefono" : "clienteTelefono";
  const paisSelect = document.getElementById(paisId);
  const telefonoInput = document.getElementById(telefonoId);
  const telefono = obtenerTelefonoNormalizado({
    codigoPais: paisSelect?.value || "52",
    numero: telefonoInput?.value || ""
  });

  if (telefonoInput) {
    telefonoInput.setCustomValidity(telefono.valido ? "" : "Ingresa un teléfono válido.");
    if (!telefono.valido) telefonoInput.reportValidity();
  }

  return telefono;
}

function cargarTelefonoEnFormulario(value, prefijo = "") {
  const paisId = prefijo ? "editClienteTelefonoPais" : "clienteTelefonoPais";
  const telefonoId = prefijo ? "editClienteTelefono" : "clienteTelefono";
  const paisSelect = document.getElementById(paisId);
  const telefonoInput = document.getElementById(telefonoId);
  const telefono = separarTelefonoGuardado(value);

  if (paisSelect) paisSelect.value = AGENDA_PHONE_COUNTRIES[telefono.codigoPais] ? telefono.codigoPais : "52";
  if (telefonoInput) {
    telefonoInput.value = telefono.nacional;
    telefonoInput.setCustomValidity("");
  }
}

function mostrarAvisoLookupCliente(mensaje = "", tipo = "info") {
  const { customerLookupNotice } = obtenerElementosAgenda();
  if (!customerLookupNotice) return;
  customerLookupNotice.textContent = mensaje;
  customerLookupNotice.className = mensaje ? `agenda-customer-lookup-notice is-${tipo}` : "agenda-customer-lookup-notice hidden";
}

function mostrarClasificacionCliente(cliente = null) {
  const key = ["green", "orange", "red"].includes(cliente?.clasificacion) ? cliente.clasificacion : "gray";
  clasificacionClienteActual = { clasificacion: key, observaciones: String(cliente?.observacionesClasificacion || "").trim() };
  const labels = { gray: "⚪ Sin clasificar", green: "🟢 Cliente de confianza", orange: "🟠 Precaución", red: "🔴 Cliente restringido" };
  if (key === "orange") mostrarAvisoLookupCliente(`${labels[key]}. Revisa las observaciones internas antes de agendar.`, "warning");
  else if (key === "red") mostrarAvisoLookupCliente(`${labels[key]}: ${clasificacionClienteActual.observaciones || "Sin motivo registrado"}`, "danger");
  else mostrarAvisoLookupCliente(labels[key], key === "green" ? "success" : "info");
}

function obtenerProgresoRecompensas(reward) {
  const fuente = reward?.progresoRecompensas || {};
  return Object.keys(AGENDA_REWARD_TYPES).map((tipo) => {
    const item = fuente[tipo] || {};
    const cantidad = Number(item.cantidad) || 0;
    const objetivo = Number(item.objetivo) || 8;
    return {
      servicioTipo: tipo,
      servicioNombre: AGENDA_REWARD_TYPES[tipo],
      cantidad,
      objetivo,
      rewardEligible: item.rewardEligible === true
    };
  });
}

function obtenerMensajesRecompensa(reward) {
  const progreso = obtenerProgresoRecompensas(reward);
  const elegibles = progreso.filter((item) => item.rewardEligible);

  if (elegibles.length) {
    return elegibles.map((item) => `\uD83C\uDF81 Este cliente ya tiene un servicio gratis de ${item.servicioNombre} disponible.`);
  }

  return progreso
    .filter((item) => item.cantidad > 0)
    .map((item) => `Lleva ${item.cantidad} de ${item.objetivo} servicios de ${item.servicioNombre}.`);
}

function obtenerResumenRecompensa(reward) {
  return obtenerMensajesRecompensa(reward).join(" ");
}

function mostrarAvisoProgresoRecompensa(reward = null) {
  const { rewardProgressNotice } = obtenerElementosAgenda();
  if (!rewardProgressNotice) return;

  const mensaje = obtenerResumenRecompensa(reward);
  const esElegible = Boolean(reward?.rewardEligible);
  rewardProgressNotice.textContent = mensaje;
  rewardProgressNotice.className = mensaje
    ? `agenda-reward-progress-notice ${esElegible ? "is-eligible" : "is-progress"}`
    : "agenda-reward-progress-notice hidden";
}

function obtenerRecompensaElegibleParaTipo(reward, tipoServicio) {
  return obtenerProgresoRecompensas(reward).find((item) => item.servicioTipo === tipoServicio && item.rewardEligible) || null;
}

function actualizarPanelAplicarRecompensa() {
  const { tipoServicio, rewardApplyPanel, rewardApplyText, rewardGratisAplicado, btnUsarServicioGratis } = obtenerElementosAgenda();
  const servicioTipo = tipoServicio?.value || "mascota";
  const elegible = obtenerRecompensaElegibleParaTipo(rewardClienteActual, servicioTipo);

  if (!rewardApplyPanel || !rewardGratisAplicado || !btnUsarServicioGratis) return;

  rewardApplyPanel.classList.toggle("hidden", !elegible);
  rewardGratisAplicado.disabled = !elegible;
  btnUsarServicioGratis.disabled = !elegible;

  if (!elegible) {
    rewardGratisAplicado.checked = false;
    rewardApplyPanel.classList.remove("is-active");
    return;
  }

  if (rewardApplyText) {
    rewardApplyText.textContent = `Disponible para servicio de ${elegible.servicioNombre}. Se consumira al completar la cita gratis.`;
  }

  rewardApplyPanel.classList.toggle("is-active", rewardGratisAplicado.checked);
}

function obtenerSnapshotAutollenadoCliente(form) {
  return {
    clienteNombre: form.elements.clienteNombre?.value || "",
    clienteEmail: form.elements.clienteEmail?.value || "",
    direccion: form.elements.direccionCita?.value || "",
    zona: form.elements.zonaCita?.value || "",
    notas: form.elements.notasCita?.value || "",
    locationUrl: form.elements.locationUrlCita?.value || "",
    domicilioId: form.elements.domicilioId?.value || "", domicilioAlias: form.elements.domicilioAlias?.value || "",
    coloniaCita: form.elements.coloniaCita?.value || "", direccionCita: form.elements.direccionCita?.value || "",
    locationUrlCita: form.elements.locationUrlCita?.value || "", referenciasDomicilio: form.elements.referenciasDomicilio?.value || "",
    indicacionesAcceso: form.elements.indicacionesAcceso?.value || "", recibeNombre: form.elements.recibeNombre?.value || "",
    telefonoAlternativo: form.elements.telefonoAlternativo?.value || ""
  };
}

function setSiNoCambio(input, valor, valorInicial) {
  if (!input || !valor) return false;
  if (input.value && input.value !== valorInicial) return false;
  input.value = valor;
  return true;
}

function aplicarAutollenadoCliente(cliente, snapshot) {
  const { form, zonaCita } = obtenerElementosAgenda();
  if (!form || !cliente) return false;

  let aplicado = false;
  aplicado = setSiNoCambio(form.elements.clienteNombre, cliente.clienteNombre, snapshot.clienteNombre) || aplicado;
  aplicado = setSiNoCambio(form.elements.clienteEmail, cliente.clienteEmail, snapshot.clienteEmail) || aplicado;
  aplicado = setSiNoCambio(form.elements.direccionCita, cliente.direccion, snapshot.direccion) || aplicado;
  aplicado = setSiNoCambio(form.elements.notasCita, cliente.notas, snapshot.notas) || aplicado;
  aplicado = setSiNoCambio(form.elements.locationUrlCita, cliente.locationUrl, snapshot.locationUrl) || aplicado;

  const zona = normalizarZonaAgenda(cliente.zona);
  if (zonaCita && !zonaCita.disabled && zona && (!zonaCita.value || zonaCita.value === snapshot.zona)) {
    zonaCita.value = zona;
    aplicado = true;
  }

  return aplicado;
}

function renderizarSelectorClientesCoincidentes(candidates = []) {
  const wrapper = document.getElementById("agendaCustomerCandidateWrapper");
  const select = document.getElementById("agendaCustomerCandidate");
  if (!wrapper || !select) return;
  wrapper.classList.toggle("hidden", !candidates.length);
  select.innerHTML = candidates.length
    ? `<option value="">Selecciona un perfil</option>${candidates.map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.nombre)}${item.email ? ` · ${escapeHtml(item.email)}` : ""} · ${item.direcciones || 0} domicilio(s)</option>`).join("")}`
    : "";
}

function renderizarSelectorDirecciones(direcciones = []) {
  direccionesClienteActual = Array.isArray(direcciones) ? direcciones : [];
  const wrapper = document.getElementById("agendaAddressCandidateWrapper");
  const select = document.getElementById("agendaAddressCandidate");
  const cards = document.getElementById("agendaAddressCards");
  if (!wrapper || !select || !cards) return;
  wrapper.classList.toggle("hidden", !direccionesClienteActual.length);
  select.innerHTML = `<option value="">Selecciona un domicilio</option>${direccionesClienteActual.map((item, index) => `<option value="${index}">${escapeHtml(item.direccion)}${item.zona ? ` · ${escapeHtml(item.zona)}` : ""}</option>`).join("")}`;
  cards.innerHTML = direccionesClienteActual.map((item, index) => `<button type="button" class="agenda-address-card ${selectedAddressId && selectedAddressId === item.id ? "is-selected" : ""}" data-address-index="${index}" aria-pressed="${selectedAddressId === item.id}"><span>📍</span><span><strong>${escapeHtml(item.alias || "Domicilio")}${item.principal ? " · Principal" : ""}</strong><small>${escapeHtml(item.direccion)}${item.colonia ? ` · ${escapeHtml(item.colonia)}` : ""}</small>${item.locationUrl ? "<em>Maps disponible</em>" : ""}</span></button>`).join("");
}

function aplicarDireccionCliente(address = {}, { force = true, snapshot = null } = {}) {
  const form = obtenerElementosAgenda().form;
  if (!form || !address) return;
  const values = { domicilioId: address.id || "", domicilioAlias: address.alias || "", coloniaCita: address.colonia || "",
    direccionCita: address.direccion || "", locationUrlCita: address.locationUrl || "",
    referenciasDomicilio: address.referencias || "", indicacionesAcceso: address.indicacionesAcceso || "",
    recibeNombre: address.recibeNombre || "", telefonoAlternativo: address.telefonoAlternativo || "" };
  Object.entries(values).forEach(([name, value]) => {
    const input = form.elements[name];
    if (input && (force || !input.value || (snapshot && input.value === (snapshot[name] || "")))) input.value = value;
  });
  const zona = normalizarZonaAgenda(address.zona);
  if (zona && (force || !obtenerElementosAgenda().zonaCita?.value)) obtenerElementosAgenda().zonaCita.value = zona;
  selectedAddressId = address.id || "";
  const guardar = document.getElementById("guardarDomicilio");
  const ocasional = document.getElementById("domicilioOcasional");
  if (guardar) guardar.checked = !address.id;
  if (ocasional) ocasional.checked = !address.id;
  renderizarSelectorDirecciones(direccionesClienteActual);
}

async function buscarYAutollenarClientePorTelefono(customerId = "") {
  const { form, clienteTelefonoPais, clienteTelefono } = obtenerElementosAgenda();
  if (!form || !clienteTelefono) return;

  const telefono = obtenerTelefonoNormalizado({
    codigoPais: clienteTelefonoPais?.value || "52",
    numero: clienteTelefono.value || ""
  });
  if (!telefono.valido) {
    lookupClienteTelefono = "";
    rewardClienteActual = null;
    mascotasPersistentesCliente = [];
    autosPersistentesCliente = [];
    mascotasHistoricasCliente = [];
    autosHistoricosCliente = [];
    renderizarSelectorClientesCoincidentes([]);
    renderizarSelectorDirecciones([]);
    mascotasHistoricasCliente = [];
    autosHistoricosCliente = [];
    direccionesClienteActual = [];
    selectedCustomerProfileId = "";
    clasificacionClienteActual = { clasificacion: "gray", observaciones: "" };
    mostrarAvisoLookupCliente("");
    mostrarAvisoProgresoRecompensa(null);
    actualizarPanelAplicarRecompensa();
    return;
  }
  clienteTelefono.setCustomValidity("");

  if (!customerId && telefono.normalizado === lookupClienteTelefono) return;

  const requestId = ++lookupClienteRequestId;
  const snapshot = obtenerSnapshotAutollenadoCliente(form);
  lookupClienteTelefono = telefono.normalizado;

  try {
    const [lookupResult, rewardResult] = await Promise.allSettled([
      agendaFetch(`/admin/customers/lookup?telefono=${encodeURIComponent(telefono.normalizado)}${customerId ? `&customerId=${encodeURIComponent(customerId)}` : ""}`),
      agendaFetch(`/admin/customers/${encodeURIComponent(telefono.normalizado)}/rewards`)
    ]);
    if (requestId !== lookupClienteRequestId) return;

    const telefonoActual = obtenerTelefonoNormalizado({
      codigoPais: obtenerElementosAgenda().clienteTelefonoPais?.value || "52",
      numero: obtenerElementosAgenda().clienteTelefono?.value || ""
    });
    if (telefonoActual.normalizado !== telefono.normalizado) return;

    const rewardData = rewardResult.status === "fulfilled" ? rewardResult.value : null;
    rewardClienteActual = rewardData;
    mostrarAvisoProgresoRecompensa(rewardData);
    actualizarPanelAplicarRecompensa();

    if (lookupResult.status !== "fulfilled") return;
    const data = lookupResult.value;
    if (data?.ambiguous) {
      selectedCustomerProfileId = "";
      mascotasPersistentesCliente = [];
      autosPersistentesCliente = [];
      mascotasHistoricasCliente = [];
      autosHistoricosCliente = [];
      renderizarSelectorClientesCoincidentes(data.candidates || []);
      renderizarSelectorDirecciones([]);
      mostrarAvisoLookupCliente("Hay varios clientes con este teléfono. Selecciona el perfil correcto.", "warning");
      return;
    }
    renderizarSelectorClientesCoincidentes([]);
    selectedCustomerProfileId = data?.customerId || "";
    mascotasPersistentesCliente = Array.isArray(data?.mascotas) ? data.mascotas : [];
    autosPersistentesCliente = Array.isArray(data?.autos) ? data.autos : [];
    mascotasHistoricasCliente = Array.isArray(data?.historicosMascotas) ? data.historicosMascotas : [];
    autosHistoricosCliente = Array.isArray(data?.historicosAutos) ? data.historicosAutos : [];
    renderizarSelectorDirecciones(data?.direcciones || []);
    renderizarBloquesServicios("", obtenerServiciosDesdeBloques(""));

    if (!data?.found || !data.cliente) {
      clasificacionClienteActual = { clasificacion: "gray", observaciones: "" };
      mostrarAvisoLookupCliente("");
      return;
    }

    cargarTelefonoEnFormulario(data.cliente.clienteTelefono || telefono.normalizado);
    const clienteAutollenado = (data?.direcciones || []).length > 1
      ? { ...data.cliente, direccion: "", zona: "", locationUrl: "" }
      : data.cliente;
    const aplicado = aplicarAutollenadoCliente(clienteAutollenado, snapshot);
    if ((data?.direcciones || []).length === 1) aplicarDireccionCliente(data.direcciones[0], { force: false, snapshot });
    if ((data?.direcciones || []).length > 1) selectedAddressId = "";
    mostrarClasificacionCliente(data.cliente);
    if (aplicado && clasificacionClienteActual.clasificacion === "gray") {
      mostrarAvisoLookupCliente("Datos del cliente encontrados y cargados. Puedes modificarlos si lo necesitas.", "success");
    }
  } catch {
    if (requestId === lookupClienteRequestId) {
      mostrarAvisoLookupCliente("");
      mostrarAvisoProgresoRecompensa(null);
      rewardClienteActual = null;
      actualizarPanelAplicarRecompensa();
    }
  }
}

function programarLookupCliente() {
  window.clearTimeout(lookupClienteTimer);
  lookupClienteTimer = window.setTimeout(buscarYAutollenarClientePorTelefono, 450);
}

function buscarOpcionServicio(opciones, value) {
  const normalizado = normalizarServicioKey(value);
  return opciones.find((opcion) => normalizarServicioKey(opcion.value) === normalizado) || null;
}

function servicioDisponibleEnCatalogo(servicio = {}, tipoFallback = "mascota") {
  const tipo = SERVICIOS_CATALOGO[servicio.tipo] ? servicio.tipo : tipoFallback;
  const catalogo = SERVICIOS_CATALOGO[tipo] || SERVICIOS_CATALOGO.mascota;
  return Boolean(
    buscarOpcionServicio(catalogo.categorias, servicio.categoria)
    && buscarOpcionServicio(catalogo.paquetes, servicio.paquete)
  );
}

function obtenerServicioSeleccionado(tipo, categoriaValue, paqueteValue) {
  const servicioTipo = SERVICIOS_CATALOGO[tipo] ? tipo : "mascota";
  const catalogo = SERVICIOS_CATALOGO[servicioTipo];
  const categoria = buscarOpcionServicio(catalogo.categorias, categoriaValue) || catalogo.categorias[0];
  const paquete = buscarOpcionServicio(catalogo.paquetes, paqueteValue) || catalogo.paquetes[0];
  const servicioNombre = `${categoria.nombre} - ${paquete.nombre}`;

  return {
    servicioTipo,
    servicioCategoria: categoria.value,
    servicioPaquete: paquete.value,
    servicioNombre,
    servicioKey: normalizarServicioKey(servicioNombre)
  };
}

function obtenerDuracionServicioFormulario(tipo, paquete) {
  const servicioTipo = SERVICIOS_CATALOGO[tipo] ? tipo : "mascota";
  const paqueteKey = normalizarServicioKey(paquete);
  return AGENDA_DURACIONES_SERVICIO[servicioTipo]?.[paqueteKey] || 60;
}

function obtenerDuracionBloqueadaValida(value) {
  const numero = Number(value);
  if (!Number.isInteger(numero)) return 0;
  if (numero < AGENDA_DURACION_BLOQUEADA_MIN || numero > AGENDA_DURACION_BLOQUEADA_MAX) return 0;
  return numero;
}

function calcularDuracionEstimadaFormulario(prefijo = "") {
  const servicios = obtenerServiciosDesdeBloques(prefijo);

  const duracionServicios = servicios.reduce(
    (total, servicio) =>
      total + obtenerDuracionServicioFormulario(servicio.tipo, servicio.paquete),
    0
  );

  return duracionServicios + AGENDA_TRASLADO_UNICO_MINUTOS;
}

function actualizarDuracionFormulario(prefijo = "", { forzarBloqueada = false } = {}) {
  const esEdicion = prefijo === "edit";
  const texto = document.getElementById(esEdicion ? "editDuracionEstimadaTexto" : "duracionEstimadaTexto");
  const input = document.getElementById(esEdicion ? "editDuracionBloqueadaMinutos" : "duracionBloqueadaMinutos");
  const manual = esEdicion ? duracionBloqueadaManualEditar : duracionBloqueadaManualCrear;
  const estimada = calcularDuracionEstimadaFormulario(prefijo);

  if (texto) {
    texto.textContent = `${estimada} min aprox.`;
  }

  if (input && (forzarBloqueada || !manual || !input.value)) {
    input.value = String(estimada);
  }

  return estimada;
}

function llenarSelectServicio(select, opciones, selectedValue = "") {
  if (!select) return;

  select.innerHTML = opciones
    .map((opcion) => `<option value="${escapeHtml(opcion.value)}">${escapeHtml(opcion.label)}</option>`)
    .join("");

  const match = buscarOpcionServicio(opciones, selectedValue);
  select.value = match?.value || opciones[0]?.value || "";
}

function crearOpcionesServicioHtml(opciones, selectedValue = "") {
  const match = buscarOpcionServicio(opciones, selectedValue);
  const selected = match?.value || opciones[0]?.value || "";
  return opciones
    .map((opcion) => `<option value="${escapeHtml(opcion.value)}" ${opcion.value === selected ? "selected" : ""}>${escapeHtml(opcion.label)}</option>`)
    .join("");
}

function obtenerConfigServiciosFormulario(prefijo = "") {
  const esEdicion = prefijo === "edit";
  return {
    prefijo,
    tipoSelect: document.getElementById(esEdicion ? "editTipoServicio" : "tipoServicio"),
    cantidadSelect: document.getElementById(esEdicion ? "editServiciosCantidad" : "serviciosCantidad"),
    cantidadLabel: document.getElementById(esEdicion ? "editServiciosCantidadLabel" : "serviciosCantidadLabel"),
    container: document.getElementById(esEdicion ? "editServiciosDetalleContainer" : "serviciosDetalleContainer"),
    notice: document.getElementById(esEdicion ? "editServiciosDetalleNotice" : "serviciosDetalleNotice"),
    categoriaPrincipal: document.getElementById(esEdicion ? "editServicioCategoria" : "servicioCategoria"),
    paquetePrincipal: document.getElementById(esEdicion ? "editServicioPaquete" : "servicioPaquete")
  };
}

function actualizarTarjetasModalidad(prefijo = "") {
  const edit = prefijo === "edit";
  const select = document.getElementById(edit ? "editTipoServicio" : "tipoServicio");
  const picker = document.querySelector(`[data-mode-picker="${edit ? "edit" : "create"}"]`);
  picker?.querySelectorAll("[data-mode]").forEach((button) => {
    const selected = button.dataset.mode === select?.value;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

function obtenerCantidadServicios(value) {
  const cantidad = Number(value);
  if (!Number.isInteger(cantidad)) return AGENDA_SERVICIOS_MIN;
  return Math.min(Math.max(cantidad, AGENDA_SERVICIOS_MIN), AGENDA_SERVICIOS_MAX);
}

function placeholderSinFotoHtml() {
  return window.WoofWashAppointmentsCalendar?.noPhotoPlaceholderHtml?.()
    || '<span class="ww-no-photo" role="img" aria-label="Sin foto"><small>Sin foto</small></span>';
}

function obtenerServiciosDesdeBloques(prefijo = "") {
  const { container, tipoSelect } = obtenerConfigServiciosFormulario(prefijo);
  const modalidad = tipoSelect?.value || "mascota";
  if (!container) return [];

  return [...container.querySelectorAll("[data-service-block]")].map((bloque) => {
    const servicio = {
      tipo: SERVICIOS_CATALOGO[bloque.querySelector("[data-service-type]")?.value]
        ? bloque.querySelector("[data-service-type]").value
        : (SERVICIOS_CATALOGO[modalidad] ? modalidad : "mascota"),
      categoria: bloque.querySelector("[data-service-category]")?.value || "",
      paquete: bloque.querySelector("[data-service-package]")?.value || "",
      notas: bloque.querySelector("[data-service-notes]")?.value || ""
    };

    servicio.fotoUrl = bloque.dataset.photoUrl || "";
    servicio.fotoPublicId = bloque.dataset.photoPublicId || "";
    servicio._clientId = bloque.dataset.clientId || "";
    servicio.serviceUid = bloque.dataset.serviceUid || bloque.dataset.clientId || "";
    if (servicio.tipo === "mascota") {
      servicio.clientItemId = bloque.querySelector("[data-client-item-id]")?.value || "";
      servicio.mascotaNombre = bloque.querySelector("[data-pet-name]")?.value || "";
      servicio.raza = bloque.querySelector("[data-pet-breed]")?.value || "";
      servicio.mascotaEdad = bloque.querySelector("[data-pet-age]")?.value || "";
      servicio.tamano = bloque.querySelector("[data-pet-size]")?.value || "";
      servicio.tipoPelo = bloque.querySelector("[data-pet-coat]")?.value || "";
      servicio.cuidados = bloque.querySelector("[data-item-care]")?.value || "";
    } else {
      servicio.clientItemId = bloque.querySelector("[data-client-item-id]")?.value || "";
      servicio.vehiculoNombre = bloque.querySelector("[data-vehicle-name]")?.value || "";
      servicio.marca = bloque.querySelector("[data-vehicle-brand]")?.value || "";
      servicio.modelo = bloque.querySelector("[data-vehicle-model]")?.value || "";
      servicio.anio = bloque.querySelector("[data-vehicle-year]")?.value || "";
      servicio.color = bloque.querySelector("[data-vehicle-color]")?.value || "";
      servicio.tipoVehiculo = bloque.querySelector("[data-vehicle-type]")?.value || "";
      servicio.placas = bloque.querySelector("[data-vehicle-plates]")?.value || "";
    }
    servicio.historicalAppointmentId = bloque.dataset.historicalAppointmentId || "";
    servicio.historicalServiceIndex = bloque.dataset.historicalServiceIndex || "";

    return servicio;
  });
}

function obtenerServicioFallbackFormulario(prefijo = "") {
  const { tipoSelect, categoriaPrincipal, paquetePrincipal } = obtenerConfigServiciosFormulario(prefijo);
  const tipo = SERVICIOS_CATALOGO[tipoSelect?.value] ? tipoSelect.value : "mascota";
  const servicio = {
    tipo,
    categoria: categoriaPrincipal?.value || "",
    paquete: paquetePrincipal?.value || "",
    notas: ""
  };

  if (tipo === "mascota") {
    const nombreInput = document.getElementById(prefijo ? "editMascotaNombre" : "mascotaNombre");
    const edadInput = document.getElementById(prefijo ? "editMascotaEdad" : "mascotaEdad");
    servicio.mascotaNombre = nombreInput?.value || "";
    servicio.mascotaEdad = edadInput?.value || "";
  }

  return [servicio];
}

function actualizarEtiquetaCantidadServicios(prefijo = "") {
  const { tipoSelect, cantidadLabel } = obtenerConfigServiciosFormulario(prefijo);
  if (!cantidadLabel) return;
  cantidadLabel.textContent = tipoSelect?.value === "auto" ? "Número de autos"
    : tipoSelect?.value === "ambos" ? "Total de servicios" : "Número de mascotas";
}

function limpiarFotosBloquesFormulario(prefijo = "") {
  const { container } = obtenerConfigServiciosFormulario(prefijo);
  container?.querySelectorAll("[data-service-block]").forEach((bloque) => {
    bloque.dataset.photoUrl = "";
    bloque.dataset.photoPublicId = "";
  });
}

function obtenerRegistrosDisponibles(tipo) {
  const persistentes = tipo === "auto" ? autosPersistentesCliente : mascotasPersistentesCliente;
  const historicos = tipo === "auto" ? autosHistoricosCliente : mascotasHistoricasCliente;
  return [
    ...persistentes.map((item) => ({ ...item, selectionValue: String(item.id), historical: false })),
    ...historicos.map((item) => ({ ...item, selectionValue: `history:${item.historicalAppointmentId}:${item.historicalServiceIndex}`, historical: true }))
  ];
}

function etiquetaRegistroDisponible(item = {}, tipo = "mascota") {
  if (tipo === "mascota") return [item.nombre || item.mascotaNombre || "Mascota", item.raza, item.edad || item.mascotaEdad].filter(Boolean).join(" · ");
  return [item.nombre || item.vehiculoNombre || [item.marca, item.modelo].filter(Boolean).join(" ") || "Auto", item.color, item.placas].filter(Boolean).join(" · ");
}

function crearSelectorRegistrosHtml(tipo, servicio = {}) {
  const registros = obtenerRegistrosDisponibles(tipo);
  if (!registros.length && !servicio.clientItemId) return "";
  const current = servicio.clientItemId || (servicio.historicalAppointmentId
    ? `history:${servicio.historicalAppointmentId}:${servicio.historicalServiceIndex}` : "");
  return `<section class="agenda-link-picker"><div class="agenda-link-picker-title"><strong>${tipo === "auto" ? "Autos disponibles" : "Mascotas disponibles"}</strong><small>Selecciona solo el registro que recibirá este servicio</small></div><div class="agenda-link-card-grid">
    ${registros.map((item) => `<button type="button" class="agenda-link-card ${String(current) === item.selectionValue ? "is-selected" : ""}" data-link-item="${escapeHtml(item.selectionValue)}" data-link-type="${tipo}" aria-pressed="${String(current) === item.selectionValue}"><span class="agenda-link-icon">${tipo === "auto" ? "🚗" : "🐶"}</span><span><strong>${escapeHtml(etiquetaRegistroDisponible(item, tipo))}</strong><small>${item.historical ? `Histórico · ${escapeHtml(item.fechaUltimoServicio || "")}` : "Perfil del cliente"}</small></span></button>`).join("")}
    <button type="button" class="agenda-link-card ${current ? "" : "is-selected"}" data-link-item="" data-link-type="${tipo}" aria-pressed="${!current}"><span class="agenda-link-icon">＋</span><span><strong>Registro nuevo</strong><small>Se guardará al crear la cita</small></span></button>
  </div><select data-client-item-id class="agenda-visually-hidden"><option value=""></option>${registros.filter((item) => !item.historical).map((item) => `<option value="${escapeHtml(item.id)}" ${String(servicio.clientItemId || "") === String(item.id) ? "selected" : ""}>${escapeHtml(etiquetaRegistroDisponible(item, tipo))}</option>`).join("")}</select></section>`;
}

function renderizarBloquesServicios(prefijo = "", serviciosIniciales = null) {
  const config = obtenerConfigServiciosFormulario(prefijo);
  const { tipoSelect, cantidadSelect, container, notice } = config;
  if (!tipoSelect || !cantidadSelect || !container) return;

  const modalidad = tipoSelect.value;
  actualizarTarjetasModalidad(prefijo);
  const serviciosActuales = Array.isArray(serviciosIniciales)
    ? serviciosIniciales
    : (obtenerServiciosDesdeBloques(prefijo).length ? obtenerServiciosDesdeBloques(prefijo) : obtenerServicioFallbackFormulario(prefijo));
  const cantidad = obtenerCantidadServicios(serviciosIniciales?.length || cantidadSelect.value);
  cantidadSelect.value = String(cantidad);
  actualizarEtiquetaCantidadServicios(prefijo);

  container.innerHTML = Array.from({ length: cantidad }, (_, index) => {
    const servicio = serviciosActuales[index] || serviciosActuales[0] || {};
    const tipo = modalidad === "ambos" && SERVICIOS_CATALOGO[servicio.tipo]
      ? servicio.tipo
      : (SERVICIOS_CATALOGO[modalidad] ? modalidad : "mascota");
    const catalogo = SERVICIOS_CATALOGO[tipo];
    const categoria = buscarOpcionServicio(catalogo.categorias, servicio.categoria)?.value || catalogo.categorias[0]?.value || "";
    const paquete = buscarOpcionServicio(catalogo.paquetes, servicio.paquete)?.value || catalogo.paquetes[0]?.value || "";
    const titulo = `${formatearServicio(tipo)} ${index + 1}`;
    const clientId = String(servicio._clientId || `pet-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    const fotoUrl = String(servicio.fotoUrl || "");
    const camposMascota = tipo === "mascota"
      ? `
        ${crearSelectorRegistrosHtml("mascota", servicio)}
        <label>
          Nombre de mascota
          <input type="text" maxlength="80" autocomplete="off" data-pet-name value="${escapeHtml(servicio.mascotaNombre || "")}">
        </label>
        <label>
          Raza (opcional)
          <input type="text" maxlength="80" autocomplete="off" data-pet-breed value="${escapeHtml(servicio.raza || "")}">
        </label>
        <label>
          Edad de mascota
          <input type="number" min="1" max="40" step="1" inputmode="numeric" data-pet-age value="${Number.isInteger(servicio.mascotaEdad) ? String(servicio.mascotaEdad) : escapeHtml(servicio.mascotaEdad || "")}">
        </label>
        <label>Tamaño<input type="text" maxlength="40" data-pet-size value="${escapeHtml(servicio.tamano || "")}"></label>
        <label>Tipo de pelo<input type="text" maxlength="80" data-pet-coat value="${escapeHtml(servicio.tipoPelo || "")}"></label>
        <label class="agenda-service-block-notes">Cuidados permanentes<textarea rows="2" maxlength="500" data-item-care>${escapeHtml(servicio.cuidados || "")}</textarea></label>
        <div class="agenda-pet-photo-control">
          <span class="agenda-pet-photo-preview">${fotoUrl ? `<img src="${escapeHtml(fotoUrl)}" alt="Foto de ${escapeHtml(servicio.mascotaNombre || "mascota")}">` : placeholderSinFotoHtml()}</span>
          <label class="admin-button admin-button-light">${fotoUrl ? "Cambiar foto" : "Elegir foto"}<input type="file" accept="image/jpeg,image/png,image/webp" data-pet-photo class="agenda-visually-hidden"></label>
          <button type="button" class="admin-button admin-button-light ${fotoUrl ? "" : "hidden"}" data-remove-pet-photo>Quitar foto</button>
          <small data-photo-status>Fotografía opcional (JPG, PNG o WebP; máximo 5 MB).</small>
        </div>
      `
      : "";
    const camposVehiculo = tipo === "auto"
      ? `
        ${crearSelectorRegistrosHtml("auto", servicio)}
        <label>Nombre o identificación<input type="text" maxlength="120" data-vehicle-name value="${escapeHtml(servicio.vehiculoNombre || "")}"></label>
        <label>Marca<input type="text" maxlength="80" data-vehicle-brand value="${escapeHtml(servicio.marca || "")}"></label>
        <label>Modelo<input type="text" maxlength="80" data-vehicle-model value="${escapeHtml(servicio.modelo || "")}"></label>
        <label>Tipo de vehículo<input type="text" maxlength="80" data-vehicle-type value="${escapeHtml(servicio.tipoVehiculo || "")}"></label>
        <label>Año<input type="text" maxlength="10" data-vehicle-year value="${escapeHtml(servicio.anio || "")}"></label>
        <label>Color<input type="text" maxlength="40" data-vehicle-color value="${escapeHtml(servicio.color || "")}"></label>
        <label>Placas<input type="text" maxlength="30" data-vehicle-plates value="${escapeHtml(servicio.placas || "")}"></label>
        <label class="agenda-service-block-notes">Indicaciones permanentes<textarea rows="2" maxlength="500" data-item-care>${escapeHtml(servicio.cuidados || "")}</textarea></label>
        <div class="agenda-pet-photo-control">
          <span class="agenda-pet-photo-preview">${fotoUrl ? `<img src="${escapeHtml(fotoUrl)}" alt="Foto de vehículo ${index + 1}">` : placeholderSinFotoHtml()}</span>
          <label class="admin-button admin-button-light">${fotoUrl ? "Cambiar foto" : "Elegir foto"}<input type="file" accept="image/jpeg,image/png,image/webp" data-pet-photo class="agenda-visually-hidden"></label>
          <button type="button" class="admin-button admin-button-light ${fotoUrl ? "" : "hidden"}" data-remove-pet-photo>Quitar foto</button>
          <small data-photo-status>Fotografía opcional (JPG, PNG o WebP; máximo 5 MB).</small>
        </div>
      `
      : "";

    return `
      <article class="agenda-service-block" data-service-block data-service-index="${index}" data-client-id="${escapeHtml(clientId)}" data-service-uid="${escapeHtml(servicio.serviceUid || clientId)}" data-photo-url="${escapeHtml(fotoUrl)}" data-photo-public-id="${escapeHtml(servicio.fotoPublicId || "")}" data-historical-appointment-id="${escapeHtml(servicio.historicalAppointmentId || "")}" data-historical-service-index="${Number.isInteger(servicio.historicalServiceIndex) ? servicio.historicalServiceIndex : ""}">
        <div class="agenda-service-block-header">
          <strong>${escapeHtml(titulo)}</strong>
        </div>
        ${modalidad === "ambos" ? `<label>Tipo de servicio<select data-service-type><option value="mascota" ${tipo === "mascota" ? "selected" : ""}>🐶 Mascota</option><option value="auto" ${tipo === "auto" ? "selected" : ""}>🚗 Auto</option></select></label>` : ""}
        ${camposMascota}
        ${camposVehiculo}
        <label>
          Tamaño o tipo
          <select data-service-category required>
            ${crearOpcionesServicioHtml(catalogo.categorias, categoria)}
          </select>
        </label>
        <label>
          Paquete
          <select data-service-package required>
            ${crearOpcionesServicioHtml(catalogo.paquetes, paquete)}
          </select>
        </label>
        <label class="agenda-service-block-notes">
          Notas opcionales
          <textarea data-service-notes rows="2" maxlength="300">${escapeHtml(servicio.notas || "")}</textarea>
        </label>
      </article>
    `;
  }).join("");

  if (notice) {
    notice.classList.toggle("hidden", cantidad <= 1);
  }

  sincronizarServicioPrincipalDesdeBloques(prefijo);
  actualizarDuracionFormulario(prefijo);
}

function sincronizarServicioPrincipalDesdeBloques(prefijo = "") {
  const { tipoSelect, categoriaPrincipal, paquetePrincipal } = obtenerConfigServiciosFormulario(prefijo);
  const primerServicio = obtenerServiciosDesdeBloques(prefijo)[0];
  if (!tipoSelect || !categoriaPrincipal || !paquetePrincipal || !primerServicio) return null;

  const tipo = SERVICIOS_CATALOGO[primerServicio.tipo] ? primerServicio.tipo
    : (SERVICIOS_CATALOGO[tipoSelect.value] ? tipoSelect.value : "mascota");
  const servicio = obtenerServicioSeleccionado(tipo, primerServicio.categoria, primerServicio.paquete);
  categoriaPrincipal.value = servicio.servicioCategoria;
  paquetePrincipal.value = servicio.servicioPaquete;
  return servicio;
}

function construirServiciosDetalleFormulario(prefijo = "") {
  sincronizarServicioPrincipalDesdeBloques(prefijo);
  const servicios = obtenerServiciosDesdeBloques(prefijo);
  const cantidad = obtenerCantidadServicios(servicios.length);

  if (servicios.length !== cantidad || cantidad < AGENDA_SERVICIOS_MIN || cantidad > AGENDA_SERVICIOS_MAX) {
    throw new Error("Selecciona entre 1 y 5 servicios.");
  }

  return servicios.map((servicio, index) => {
    if (!servicio.categoria || !servicio.paquete) {
      throw new Error(`Completa categoría y paquete de ${formatearServicio(servicio.tipo)} ${index + 1}.`);
    }

    const normalizado = obtenerServicioSeleccionado(servicio.tipo, servicio.categoria, servicio.paquete);
    const detalle = {
      serviceUid: String(servicio.serviceUid || servicio._clientId || "").slice(0, 64),
      tipo: normalizado.servicioTipo,
      categoria: normalizado.servicioCategoria,
      paquete: normalizado.servicioPaquete,
      nombre: normalizado.servicioNombre,
      key: normalizado.servicioKey,
      duracionMinutos: obtenerDuracionServicioFormulario(normalizado.servicioTipo, normalizado.servicioPaquete),
      notas: String(servicio.notas || "").trim().slice(0, 300)
    };

    detalle.fotoUrl = String(servicio.fotoUrl || "").trim().slice(0, 1000);
    detalle.fotoPublicId = String(servicio.fotoPublicId || "").trim().slice(0, 500);
    if (Boolean(detalle.fotoUrl) !== Boolean(detalle.fotoPublicId)) {
      throw new Error(`La fotografía de ${formatearServicio(servicio.tipo).toLowerCase()} ${index + 1} está incompleta. Quítala o vuelve a cargarla.`);
    }

    if (normalizado.servicioTipo === "mascota") {
      detalle.clientItemId = String(servicio.clientItemId || "").trim();
      detalle.mascotaNombre = String(servicio.mascotaNombre || "").trim().slice(0, 80);
      detalle.raza = String(servicio.raza || "").trim().slice(0, 80);
      detalle.mascotaEdad = normalizarEdadMascotaServicio(servicio.mascotaEdad, index);
      detalle.tamano = String(servicio.tamano || "").trim().slice(0, 40);
      detalle.tipoPelo = String(servicio.tipoPelo || "").trim().slice(0, 80);
      detalle.cuidados = String(servicio.cuidados || "").trim().slice(0, 500);
    } else {
      detalle.clientItemId = String(servicio.clientItemId || "").trim();
      detalle.vehiculoNombre = String(servicio.vehiculoNombre || "").trim().slice(0, 120);
      detalle.marca = String(servicio.marca || "").trim().slice(0, 80);
      detalle.modelo = String(servicio.modelo || "").trim().slice(0, 80);
      detalle.anio = String(servicio.anio || "").trim().slice(0, 10);
      detalle.color = String(servicio.color || "").trim().slice(0, 40);
      detalle.tipoVehiculo = String(servicio.tipoVehiculo || "").trim().slice(0, 80);
      detalle.placas = String(servicio.placas || "").trim().slice(0, 30);
    }
    if (servicio.historicalAppointmentId) {
      detalle.historicalAppointmentId = String(servicio.historicalAppointmentId);
      detalle.historicalServiceIndex = Number(servicio.historicalServiceIndex);
    }

    return detalle;
  });
}

function aplicarMascotaPersistenteSeleccionada(select) {
  if (!select?.matches("[data-client-item-id]")) return;
  const blockType = select.closest("[data-service-block]")?.querySelector("[data-service-type]")?.value
    || obtenerConfigServiciosFormulario("").tipoSelect?.value;
  if (blockType === "auto") return;
  const pet = mascotasPersistentesCliente.find((item) => String(item.id) === String(select.value));
  if (!pet) return;
  const bloque = select.closest("[data-service-block]");
  if (!bloque) return;
  const name = bloque.querySelector("[data-pet-name]");
  const breed = bloque.querySelector("[data-pet-breed]");
  const age = bloque.querySelector("[data-pet-age]");
  if (name) name.value = pet.nombre || "";
  if (breed) breed.value = pet.raza || "";
  if (age) age.value = /^\d+$/.test(String(pet.edad || "")) ? pet.edad : "";
}

function aplicarRegistroDisponibleSeleccionado(button) {
  if (!button?.matches("[data-link-item]")) return;
  const bloque = button.closest("[data-service-block]");
  if (!bloque) return;
  const tipo = button.dataset.linkType;
  const value = button.dataset.linkItem || "";
  const registros = obtenerRegistrosDisponibles(tipo);
  const item = registros.find((record) => record.selectionValue === value) || null;
  bloque.querySelectorAll("[data-link-item]").forEach((card) => {
    const selected = card === button;
    card.classList.toggle("is-selected", selected);
    card.setAttribute("aria-pressed", String(selected));
  });
  const hiddenSelect = bloque.querySelector("[data-client-item-id]");
  if (hiddenSelect) hiddenSelect.value = item && !item.historical ? item.id : "";
  bloque.dataset.historicalAppointmentId = item?.historical ? item.historicalAppointmentId : "";
  bloque.dataset.historicalServiceIndex = item?.historical ? String(item.historicalServiceIndex) : "";
  if (!item) return;
  if (item.fotoUrl) bloque.dataset.photoUrl = item.fotoUrl;

  const set = (selector, valueToSet) => { const input = bloque.querySelector(selector); if (input && valueToSet !== undefined && valueToSet !== null && valueToSet !== "") input.value = valueToSet; };
  if (tipo === "mascota") {
    set("[data-pet-name]", item.nombre || item.mascotaNombre);
    set("[data-pet-breed]", item.raza);
    set("[data-pet-age]", item.edad || item.mascotaEdad);
    set("[data-pet-size]", item.tamano);
    set("[data-pet-coat]", item.tipoPelo);
  } else {
    set("[data-vehicle-name]", item.nombre || item.vehiculoNombre);
    set("[data-vehicle-brand]", item.marca);
    set("[data-vehicle-model]", item.modelo);
    set("[data-vehicle-type]", item.tipoVehiculo);
    set("[data-vehicle-year]", item.anio);
    set("[data-vehicle-color]", item.color);
    set("[data-vehicle-plates]", item.placas);
  }
  set("[data-item-care]", item.cuidados);
}

function actualizarCatalogoServicio({ tipoSelect, categoriaSelect, paqueteSelect, categoriaValue = "", paqueteValue = "" }) {
  if (!tipoSelect || !categoriaSelect || !paqueteSelect) return;

  const modalidad = tipoSelect.value;
  const tipo = SERVICIOS_CATALOGO[modalidad] ? modalidad : "mascota";
  const catalogo = SERVICIOS_CATALOGO[tipo];
  if (modalidad !== "ambos") tipoSelect.value = tipo;

  llenarSelectServicio(categoriaSelect, catalogo.categorias, categoriaValue);
  llenarSelectServicio(paqueteSelect, catalogo.paquetes, paqueteValue);
}

function actualizarCatalogoFormulario(serviciosIniciales = null) {
  actualizarCatalogoServicio({
    tipoSelect: document.getElementById("tipoServicio"),
    categoriaSelect: document.getElementById("servicioCategoria"),
    paqueteSelect: document.getElementById("servicioPaquete")
  });
  renderizarBloquesServicios("", serviciosIniciales);
}

function actualizarCatalogoEdicion(categoriaValue = "", paqueteValue = "", serviciosIniciales = null) {
  actualizarCatalogoServicio({
    tipoSelect: document.getElementById("editTipoServicio"),
    categoriaSelect: document.getElementById("editServicioCategoria"),
    paqueteSelect: document.getElementById("editServicioPaquete"),
    categoriaValue,
    paqueteValue
  });
  renderizarBloquesServicios("edit", serviciosIniciales);
}

function mostrarAvisoDisponibilidad(notice, mensaje = "", tipo = "") {
  if (!notice) return;

  notice.textContent = mensaje;
  notice.className = `agenda-date-notice ${tipo}`.trim();
  notice.classList.toggle("hidden", !mensaje);
}

function llenarSelectHorarios(select, horarios, selectedValue = "") {
  if (!select) return false;

  const valores = Array.isArray(horarios) ? [...horarios] : [];

  select.innerHTML = valores
    .map((hora) => `<option value="${escapeHtml(hora)}">${escapeHtml(hora)}</option>`)
    .join("");

  select.value = selectedValue && valores.includes(selectedValue) ? selectedValue : valores[0] || "";
  select.disabled = valores.length === 0;

  return valores.includes(selectedValue || select.value);
}

async function cargarDisponibilidadFormulario({ modo = "crear", conservarHora = "" } = {}) {
  const esEdicion = modo === "editar";
  const elementos = obtenerElementosAgenda();
  const fechaInput = esEdicion ? document.getElementById("editFechaCita") : elementos.fechaCita;
  const tipoSelect = esEdicion ? elementos.editTipoServicio : elementos.tipoServicio;
  const paqueteSelect = esEdicion ? elementos.editServicioPaquete : elementos.servicioPaquete;
  const duracionBloqueadaInput = esEdicion ? elementos.editDuracionBloqueada : elementos.duracionBloqueada;
  const horaSelect = esEdicion ? elementos.editHoraCita : elementos.horaCita;
  const notice = esEdicion ? elementos.editAvailabilityNotice : elementos.availabilityNotice;
  const submitButton = esEdicion ? elementos.editBtnGuardar : elementos.btnCrear;

  if (!fechaInput || !tipoSelect || !paqueteSelect || !horaSelect || !submitButton) return;

  const fecha = fechaInput.value;
  const servicioPrincipal = obtenerServiciosDesdeBloques(esEdicion ? "edit" : "")[0];
  const servicioTipo = SERVICIOS_CATALOGO[servicioPrincipal?.tipo] ? servicioPrincipal.tipo : tipoSelect.value;
  const servicioPaquete = servicioPrincipal?.paquete || paqueteSelect.value;
  const duracionBloqueadaMinutos = obtenerDuracionBloqueadaValida(duracionBloqueadaInput?.value);

  if (!fecha || !servicioTipo || !servicioPaquete) {
    llenarSelectHorarios(horaSelect, [], "");
    mostrarAvisoDisponibilidad(notice, "Selecciona fecha y servicio para ver horarios.");
    return;
  }

  if (duracionBloqueadaInput?.value && !duracionBloqueadaMinutos) {
    llenarSelectHorarios(horaSelect, [], "");
    submitButton.disabled = true;
    mostrarAvisoDisponibilidad(notice, "Ingresa una duracion operativa entre 30 y 720 minutos.", "is-blocked");
    return;
  }

  const params = new URLSearchParams({
    fecha,
    servicioTipo,
    servicioPaquete,
    duracionBloqueadaMinutos: String(duracionBloqueadaMinutos)
  });

  if (esEdicion && citaEnEdicionId) {
    params.set("excludeId", citaEnEdicionId);
  }

  try {
    const disponibilidad = await agendaFetch(`/admin/appointments/availability?${params.toString()}`);
    const horaObjetivo = conservarHora || horaSelect.value || "";
    const horaDisponible = llenarSelectHorarios(horaSelect, disponibilidad.horariosDisponibles, horaObjetivo);
    const duracionOperativa = Number(disponibilidad.duracionBloqueadaMinutos || disponibilidad.bloqueTotalMinutos)
      || (Number(disponibilidad.duracionMinutos) || 0) + (Number(disponibilidad.trasladoMinutos) || 0);
    const mensajeBase = disponibilidad.abierto
      ? `Duracion operativa: ${duracionOperativa} min (${disponibilidad.duracionMinutos} min + ${disponibilidad.trasladoMinutos} min traslado)`
      : "Este día no hay servicio disponible.";

    if (esEdicion) {
      disponibilidadEditarActual = disponibilidad;
    } else {
      disponibilidadCrearActual = disponibilidad;
    }

    if (!disponibilidad.abierto) {
      submitButton.disabled = true;
      mostrarAvisoDisponibilidad(notice, "Este día no hay servicio disponible.", "is-blocked");
      return;
    }

    if (!disponibilidad.horariosDisponibles.length) {
      submitButton.disabled = true;
      mostrarAvisoDisponibilidad(notice, "No hay horarios disponibles para este servicio.", "is-blocked");
      return;
    }

    submitButton.disabled = false;
    mostrarAvisoDisponibilidad(
      notice,
      horaDisponible ? mensajeBase : `${mensajeBase}. La hora anterior ya no esta disponible.`,
      horaDisponible ? "is-open" : "is-blocked"
    );
  } catch (error) {
    llenarSelectHorarios(horaSelect, [], "");
    submitButton.disabled = true;
    mostrarAvisoDisponibilidad(notice, error.message, "is-blocked");
  }
}

function actualizarDisponibilidadCrear() {
  return cargarDisponibilidadFormulario({ modo: "crear" });
}

function actualizarDisponibilidadEdicion(conservarHora = "") {
  return cargarDisponibilidadFormulario({ modo: "editar", conservarHora });
}

function obtenerZonaPorFecha(fecha) {
  const fechaLocal = crearFechaLocal(fecha);

  if (!fechaLocal) {
    return { dia: "", zona: "", esDescanso: false, permiteTodasLasZonas: false };
  }

  return enriquecerReglaZona(agendaZoneConfig.rulesByDay[fechaLocal.getDay()]);
}

function obtenerZonaAutomaticaFormulario(fecha) {
  const regla = obtenerZonaPorFecha(fecha);
  return regla?.esDescanso ? "" : normalizarZonaAgenda(regla?.zona || "");
}

function protegerAgendaAdmin() {
  const token = obtenerTokenAgenda();

  if (!token) {
    localStorage.setItem("authRedirect", "agenda.html");
    window.location.href = "login.html";
    return Promise.resolve(false);
  }

  return agendaFetch("/admin/me")
    .then((data) => {
      if (data?.role !== "admin") {
        window.location.href = "index.html";
        return false;
      }

      document.getElementById("agendaAccessMessage")?.classList.add("hidden");
      document.getElementById("agendaPanel")?.classList.remove("hidden");
      document.getElementById("giftCardsNavButton")?.classList.remove("hidden");
      return true;
    })
    .catch((error) => {
      if (error?.status === 401 || error?.status === 403) {
        return false;
      }
      window.location.href = "index.html";
      return false;
    });
}

function obtenerElementosAgenda() {
  return {
    filtroFechaDesde: document.getElementById("filtroFechaDesde"),
    filtroFechaHasta: document.getElementById("filtroFechaHasta"),
    filtroVerDia: document.getElementById("filtroVerDia"),
    btnHoy: document.getElementById("btnHoy"),
    agendaModeIndicator: document.getElementById("agendaModeIndicator"),
    rangeNotice: document.getElementById("agendaRangeNotice"),
    filtroZona: document.getElementById("filtroZonaAgenda"),
    buscador: document.getElementById("agendaSearchInput"),
    lista: document.getElementById("agendaAppointmentsList"),
    listCount: document.getElementById("agendaListCount"),
    form: document.getElementById("agendaForm"),
    tipoServicio: document.getElementById("tipoServicio"),
    mascotaNombreWrapper: document.getElementById("mascotaNombreWrapper"),
    mascotaEdadWrapper: document.getElementById("mascotaEdadWrapper"),
    mascotaNombre: document.getElementById("mascotaNombre"),
    mascotaEdad: document.getElementById("mascotaEdad"),
    clienteTelefonoPais: document.getElementById("clienteTelefonoPais"),
    clienteTelefono: document.getElementById("clienteTelefono"),
    customerLookupNotice: document.getElementById("agendaCustomerLookupNotice"),
    rewardProgressNotice: document.getElementById("agendaRewardProgressNotice"),
    rewardApplyPanel: document.getElementById("agendaRewardApplyPanel"),
    rewardApplyText: document.getElementById("agendaRewardApplyText"),
    rewardGratisAplicado: document.getElementById("rewardGratisAplicado"),
    btnUsarServicioGratis: document.getElementById("btnUsarServicioGratis"),
    serviciosCantidad: document.getElementById("serviciosCantidad"),
    serviciosDetalleContainer: document.getElementById("serviciosDetalleContainer"),
    duracionBloqueada: document.getElementById("duracionBloqueadaMinutos"),
    empleadoAsignadoContainer: document.getElementById("empleadoAsignadoContainer"),
    empleadoAsignadoError: document.getElementById("empleadoAsignadoError"),
    empleadoAsignadoId: document.getElementById("empleadoAsignadoId"),
    servicioCategoria: document.getElementById("servicioCategoria"),
    servicioPaquete: document.getElementById("servicioPaquete"),
    fechaCita: document.getElementById("fechaCita"),
    horaCita: document.getElementById("horaCita"),
    zonaCita: document.getElementById("zonaCita"),
    dateNotice: document.getElementById("agendaDateNotice"),
    availabilityNotice: document.getElementById("agendaAvailabilityNotice"),
    btnCrear: document.getElementById("btnCrearCita"),
    modal: document.getElementById("agendaEditModal"),
    editForm: document.getElementById("agendaEditForm"),
    editRewardApplyPanel: document.getElementById("agendaEditRewardApplyPanel"),
    editRewardApplyText: document.getElementById("agendaEditRewardApplyText"),
    editRewardGratisAplicado: document.getElementById("editRewardGratisAplicado"),
    editClienteTelefonoPais: document.getElementById("editClienteTelefonoPais"),
    editClienteTelefono: document.getElementById("editClienteTelefono"),
    editTipoServicio: document.getElementById("editTipoServicio"),
    editMascotaNombreWrapper: document.getElementById("editMascotaNombreWrapper"),
    editMascotaEdadWrapper: document.getElementById("editMascotaEdadWrapper"),
    editMascotaNombre: document.getElementById("editMascotaNombre"),
    editMascotaEdad: document.getElementById("editMascotaEdad"),
    editServiciosCantidad: document.getElementById("editServiciosCantidad"),
    editServiciosDetalleContainer: document.getElementById("editServiciosDetalleContainer"),
    editDuracionBloqueada: document.getElementById("editDuracionBloqueadaMinutos"),
    editEmpleadoAsignadoContainer: document.getElementById("editEmpleadoAsignadoContainer"),
    editEmpleadoAsignadoError: document.getElementById("editEmpleadoAsignadoError"),
    editEmpleadoAsignadoId: document.getElementById("editEmpleadoAsignadoId"),
    editServicioCategoria: document.getElementById("editServicioCategoria"),
    editServicioPaquete: document.getElementById("editServicioPaquete"),
    editHoraCita: document.getElementById("editHoraCita"),
    editAvailabilityNotice: document.getElementById("agendaEditAvailabilityNotice"),
    editBtnGuardar: document.getElementById("btnGuardarEdicionCita"),
    detailModal: document.getElementById("agendaDetailModal"),
    detailContent: document.getElementById("agendaDetailContent"),
    detailEstado: document.getElementById("agendaDetailEstado"),
    detailCalificacion: document.getElementById("agendaDetailCalificacion"),
    detailGuardarCalificacion: document.getElementById("btnDetailGuardarCalificacion"),
    detailFeedback: document.getElementById("agendaDetailFeedback"),
    detailEditar: document.getElementById("btnDetailEditar"),
    detailWhatsApp: document.getElementById("btnDetailWhatsApp"),
    detailEncuesta: document.getElementById("btnDetailEncuesta"),
    detailCopiarResumen: document.getElementById("btnDetailCopiarResumen"),
    detailCopiarTelefono: document.getElementById("btnDetailCopiarTelefono"),
    detailCopiarDireccion: document.getElementById("btnDetailCopiarDireccion"),
    completeModal: document.getElementById("agendaCompleteModal"),
    completeForm: document.getElementById("agendaCompleteForm"),
    completeCliente: document.getElementById("agendaCompleteCliente"),
    completeServicio: document.getElementById("agendaCompleteServicio"),
    completeTotalCobrado: document.getElementById("agendaCompleteTotalCobrado"),
    completeError: document.getElementById("agendaCompleteError"),
    completeBtnConfirmar: document.getElementById("btnConfirmarCompleteCita"),
    rewardModal: document.getElementById("agendaRewardModal"),
    rewardText: document.getElementById("agendaRewardText")
  };
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function normalizarIdsEmpleadosAsignados(value) {
  if (Array.isArray(value)) {
    return [...new Set(value.map((id) => String(id || "").trim()).filter(Boolean))];
  }
  const id = String(value || "").trim();
  return id ? [id] : [];
}

function normalizarNombresEmpleadosAsignados(value) {
  const valores = Array.isArray(value) ? value : [value];
  const nombres = [];
  valores.forEach((item) => {
    String(item || "")
      .split(/\s*(?:,|\||\/|;|\by\b)\s*/i)
      .map((nombre) => String(nombre || "").trim())
      .filter(Boolean)
      .forEach((nombre) => {
        const clave = nombre.toLowerCase();
        if (!nombres.some((existente) => existente.toLowerCase() === clave)) {
          nombres.push(nombre);
        }
      });
  });
  return nombres;
}

function obtenerSelectorEmpleadosAgenda(target) {
  const id = typeof target === "string" ? target : target?.id;
  const esEdicion = id === "editEmpleadoAsignadoContainer" || id === "editEmpleadoAsignadoId";
  return {
    container: document.getElementById(esEdicion ? "editEmpleadoAsignadoContainer" : "empleadoAsignadoContainer"),
    hiddenInput: document.getElementById(esEdicion ? "editEmpleadoAsignadoId" : "empleadoAsignadoId"),
    error: document.getElementById(esEdicion ? "editEmpleadoAsignadoError" : "empleadoAsignadoError")
  };
}

function obtenerSeleccionEmpleadosAgenda(target) {
  const { container } = obtenerSelectorEmpleadosAgenda(target);
  if (!container) return [];
  return Array.from(container.querySelectorAll('input[data-employee-selector]:checked'))
    .map((checkbox) => checkbox.value)
    .filter(Boolean);
}

function obtenerNombresSeleccionEmpleadosAgenda(target) {
  return obtenerSeleccionEmpleadosAgenda(target)
    .map((id) => {
      const empleado = obtenerEmpleadoAgendaPorId(id);
      return empleado?.nombreCompleto || empleado?.usuario || "";
    })
    .filter(Boolean);
}

function obtenerEmpleadoAgendaPorId(id) {
  const empleadoId = String(id || "");
  return empleadosAgenda.find((empleado) => String(empleado.id || empleado._id || "") === empleadoId) || null;
}

function obtenerNombresEmpleadosCita(cita = {}) {
  const nombres = normalizarNombresEmpleadosAsignados(cita.empleadosAsignadosNombres);
  if (nombres.length) return nombres;

  const ids = normalizarIdsEmpleadosAsignados(cita.empleadosAsignados?.length ? cita.empleadosAsignados : cita.empleadoAsignadoId);
  const nombresPorId = ids
    .map((id) => obtenerEmpleadoAgendaPorId(id)?.nombreCompleto)
    .filter(Boolean);
  if (nombresPorId.length) return nombresPorId;

  return normalizarNombresEmpleadosAsignados(cita.empleadoAsignadoNombre);
}

function formatearEmpleadosCita(cita = {}, separador = ", ") {
  const nombres = obtenerNombresEmpleadosCita(cita);
  return nombres.length ? nombres.join(separador) : "Sin asignar";
}

function formatearEdadMascota(value) {
  if (!Number.isInteger(value)) return "";
  return `${value} ${value === 1 ? "año" : "años"}`;
}

function obtenerTextoMascotaCita(cita = {}) {
  const mascotas = Array.isArray(cita.serviciosDetalle)
    ? cita.serviciosDetalle
      .filter((servicio) => servicio?.tipo === "mascota")
      .map((servicio) => {
        const nombreServicio = String(servicio.mascotaNombre || "").trim();
        const razaServicio = String(servicio.raza || "").trim();
        const edadServicio = formatearEdadMascota(servicio.mascotaEdad);
        return [nombreServicio, razaServicio, edadServicio].filter(Boolean).join(", ");
      })
      .filter(Boolean)
    : [];

  if (mascotas.length) return mascotas.join(" | ");

  const nombre = String(cita.mascotaNombre || "").trim();
  const edad = formatearEdadMascota(cita.mascotaEdad);
  if (nombre && edad) return `${nombre}, ${edad}`;
  return nombre || edad || "";
}

function actualizarCamposMascotaFormulario(prefijo = "", { limpiarSiAuto = true } = {}) {
  const elementos = obtenerElementosAgenda();
  const esEdicion = prefijo === "edit";
  const tipoSelect = esEdicion ? elementos.editTipoServicio : elementos.tipoServicio;
  const nombreWrapper = esEdicion ? elementos.editMascotaNombreWrapper : elementos.mascotaNombreWrapper;
  const edadWrapper = esEdicion ? elementos.editMascotaEdadWrapper : elementos.mascotaEdadWrapper;
  const nombreInput = esEdicion ? elementos.editMascotaNombre : elementos.mascotaNombre;
  const edadInput = esEdicion ? elementos.editMascotaEdad : elementos.mascotaEdad;
  const esMascota = (tipoSelect?.value || "mascota") === "mascota";

  nombreWrapper?.classList.add("hidden");
  edadWrapper?.classList.add("hidden");

  if (!esMascota && limpiarSiAuto) {
    if (nombreInput) nombreInput.value = "";
    if (edadInput) edadInput.value = "";
  }
}

function obtenerEdadMascotaFormulario(input) {
  const value = String(input?.value || "").trim();
  if (!value) return null;
  const edad = Number(value);
  if (!Number.isInteger(edad) || edad < 1 || edad > 40) {
    throw new Error("La edad de la mascota debe ser un número entero entre 1 y 40.");
  }
  return edad;
}

function normalizarEdadMascotaServicio(value, index = 0) {
  const texto = String(value ?? "").trim();
  if (!texto) return null;
  const edad = Number(texto);
  if (!Number.isInteger(edad) || edad < 1 || edad > 40) {
    throw new Error(`La edad de la mascota ${index + 1} debe ser un nÃºmero entero entre 1 y 40.`);
  }
  return edad;
}

function actualizarSelectorEmpleadosAgenda(target) {
  const { container, hiddenInput, error } = obtenerSelectorEmpleadosAgenda(target);
  if (!container) return [];

  const seleccionados = obtenerSeleccionEmpleadosAgenda(container);
  const limiteAlcanzado = seleccionados.length >= 2;

  container.querySelectorAll('input[data-employee-selector]').forEach((checkbox) => {
    const item = checkbox.closest(".employee-selector-item");
    const disabled = limiteAlcanzado && !checkbox.checked;
    checkbox.disabled = disabled;
    item?.classList.toggle("is-checked", checkbox.checked);
    item?.classList.toggle("is-disabled", disabled);
    item?.setAttribute("aria-checked", checkbox.checked ? "true" : "false");
  });

  if (hiddenInput) hiddenInput.value = seleccionados[0] || "";
  if (error) {
    if (seleccionados.length) {
      error.textContent = "";
      error.classList.add("hidden");
    }
  }

  return seleccionados;
}

function validarSeleccionEmpleadosAgenda(target) {
  const { error } = obtenerSelectorEmpleadosAgenda(target);
  const seleccionados = actualizarSelectorEmpleadosAgenda(target);
  const valido = seleccionados.length >= 1 && seleccionados.length <= 2;

  if (error) {
    error.textContent = valido ? "" : "Selecciona 1 o 2 empleados para esta cita.";
    error.classList.toggle("hidden", valido);
  }

  return { valido, seleccionados };
}

function renderizarSelectorEmpleadosAgenda(target, selectedValue = []) {
  const { container, hiddenInput, error } = obtenerSelectorEmpleadosAgenda(target);
  if (!container) return;

  const seleccionados = new Set(normalizarIdsEmpleadosAsignados(selectedValue).slice(0, 2));
  const empleadosActivos = empleadosAgenda.filter((empleado) => empleado.activo !== false);

  if (error) {
    error.textContent = "";
    error.classList.add("hidden");
  }

  if (!empleadosActivos.length) {
    container.innerHTML = `<div class="employee-selector-empty">No hay empleados activos disponibles.</div>`;
    if (hiddenInput) hiddenInput.value = "";
    return;
  }

  container.innerHTML = empleadosActivos.map((empleado) => {
    const id = String(empleado.id || empleado._id || "");
    const nombre = empleado.nombreCompleto || empleado.usuario || empleado.email || "Empleado";
    const puesto = empleado.puesto || empleado.especialidad || "Empleado operativo";
    const checked = seleccionados.has(id) ? "checked" : "";
    return `
      <label class="employee-selector-item" role="checkbox" aria-checked="${checked ? "true" : "false"}">
        <input data-employee-selector type="checkbox" value="${escapeHtml(id)}" ${checked}>
        <span class="employee-selector-check" aria-hidden="true"></span>
        ${renderizarAvatarEmpleadoAgenda(empleado, "sm")}
        <span class="employee-selector-copy">
          <strong>${escapeHtml(nombre)}</strong>
          <small>${escapeHtml(puesto)}</small>
        </span>
      </label>
    `;
  }).join("");

  container.querySelectorAll('input[data-employee-selector]').forEach((checkbox) => {
    checkbox.addEventListener("change", () => actualizarSelectorEmpleadosAgenda(container));
  });

  actualizarSelectorEmpleadosAgenda(container);
}

function obtenerInicialesEmpleadoAgenda(empleado = {}) {
  const nombre = String(empleado.nombreCompleto || empleado.nombre || empleado.usuario || empleado.email || "Empleado").trim();
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join("") || "WW";
}

function renderizarAvatarEmpleadoAgenda(empleado = {}, size = "md") {
  const nombre = empleado.nombreCompleto || empleado.nombre || empleado.usuario || empleado.email || "Empleado";
  const foto = String(empleado.fotoPerfilUrl || "").trim();
  const sizeClass = size === "sm" ? "agenda-employee-avatar-sm" : "agenda-employee-avatar-md";
  if (foto) {
    return `<span class="agenda-employee-avatar ${sizeClass}"><img src="${escapeHtml(foto)}" alt="${escapeHtml(nombre)}"></span>`;
  }
  return `<span class="agenda-employee-avatar ${sizeClass}" aria-hidden="true">${escapeHtml(obtenerInicialesEmpleadoAgenda(empleado))}</span>`;
}

function obtenerEmpleadosDetalleCitaAgenda(cita = {}) {
  const empleados = [];
  const agregarEmpleado = (empleado = {}, nombreFallback = "", fotoFallback = "") => {
    const id = String(empleado.id || empleado._id || empleado.empleadoAsignadoId || "").trim();
    const fotoPerfilUrl = String(empleado.fotoPerfilUrl || fotoFallback || "").trim();
    const nombres = normalizarNombresEmpleadosAsignados(
      empleado.nombreCompleto || empleado.nombre || empleado.usuario || empleado.email || nombreFallback
    );

    nombres.forEach((nombre) => {
      if (!nombre || nombre === "Sin asignar") return;
      const claveNombre = nombre.toLowerCase();
      const existente = empleados.find((item) =>
        (id && item.id === id) || item.claveNombre === claveNombre
      );

      if (existente) {
        if (!existente.fotoPerfilUrl && fotoPerfilUrl) existente.fotoPerfilUrl = fotoPerfilUrl;
        if (!existente.id && id) existente.id = id;
        return;
      }

      empleados.push({ id, claveNombre, nombreCompleto: nombre, fotoPerfilUrl });
    });
  };

  if (Array.isArray(cita.empleadosAsignadosDetalle)) {
    cita.empleadosAsignadosDetalle.forEach((empleado) => agregarEmpleado(empleado));
  }

  const ids = normalizarIdsEmpleadosAsignados(cita.empleadosAsignados?.length ? cita.empleadosAsignados : cita.empleadoAsignadoId);
  const nombres = obtenerNombresEmpleadosCita(cita);
  ids.forEach((id, index) => {
    const empleado = obtenerEmpleadoAgendaPorId(id);
    agregarEmpleado({ ...(empleado || {}), id }, nombres[index] || cita.empleadoAsignadoNombre || "Empleado", empleado?.fotoPerfilUrl || "");
  });

  nombres.forEach((nombre) => agregarEmpleado({}, nombre));
  normalizarNombresEmpleadosAsignados(cita.atendidoPor).forEach((nombre) => agregarEmpleado({}, nombre));

  return empleados.map(({ claveNombre, ...empleado }) => empleado);
}

function renderizarEmpleadosAsignadosAgenda(cita = {}) {
  const empleados = obtenerEmpleadosDetalleCitaAgenda(cita);

  if (!empleados.length) {
    return `
      <div class="agenda-assigned-employees is-unassigned">
        <span class="agenda-employee-avatar agenda-employee-avatar-sm" aria-hidden="true">WW</span>
        <span><small>Empleado asignado</small><strong>Sin asignar</strong></span>
      </div>
    `;
  }

  const etiqueta = empleados.length > 1 ? "Empleados asignados" : "Empleado asignado";
  return `
    <div class="agenda-assigned-employees">
      ${empleados.map((empleado) => renderizarAvatarEmpleadoAgenda(empleado, "sm")).join("")}
      <span><small>${escapeHtml(etiqueta)}</small><strong>${escapeHtml(empleados.map((empleado) => empleado.nombreCompleto).join(", "))}</strong></span>
    </div>
  `;
}

async function cargarEmpleadosAgenda() {
  try {
    const elementos = obtenerElementosAgenda();
    const fecha = elementos.filtroFechaDesde?.value || obtenerFechaLocalISO();
    const search = document.getElementById("empleadoSearchInput")?.value || "";
    const estado = document.getElementById("empleadoEstadoFilter")?.value || "todos";

    const listContainer = document.getElementById("empleadosAdminList");
    if (listContainer) {
      // show loading placeholders
      listContainer.innerHTML = Array.from({ length: 3 }).map(() => `
        <div class="empleado-card placeholder">
          <div class="empleado-header"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-chip"></div></div>
          <div class="empleado-body">
            <div class="skeleton skeleton-line"></div>
            <div class="skeleton skeleton-line short"></div>
          </div>
        </div>
      `).join("");
    }

    const qs = `fecha=${encodeURIComponent(fecha)}&search=${encodeURIComponent(search)}&estado=${encodeURIComponent(estado)}`;
    const data = await agendaFetch(`/admin/employees?${qs}`);
    empleadosAgenda = Array.isArray(data.empleados) ? data.empleados : [];
    renderizarMetricasEmpleadosAgenda(data);
    renderizarListaEmpleadosAgenda(data?.empleados || []);
  } catch {
    empleadosAgenda = [];
    renderizarMetricasEmpleadosAgenda(null);
    renderizarListaEmpleadosAgenda([]);
  }

  const elementos = obtenerElementosAgenda();
  renderizarSelectorEmpleadosAgenda(elementos.empleadoAsignadoContainer, elementos.empleadoAsignadoId?.value || []);
  renderizarSelectorEmpleadosAgenda(elementos.editEmpleadoAsignadoContainer, elementos.editEmpleadoAsignadoId?.value || []);
}

function renderizarMetricasEmpleadosAgenda(data) {
  const container = document.getElementById("agendaEmployeeMetrics");
  const goal = document.getElementById("employeeDailyGoal");
  const progress = document.getElementById("employeeDailyProgress");
  if (!container) return;

  if (goal) goal.textContent = `$${data?.metaDiariaMxn || 2000} MXN`;
  if (progress) progress.textContent = `${data?.progresoMetaPorcentaje || 0}% de avance`;

  const empleados = Array.isArray(data?.empleados) ? data.empleados : [];
  if (!empleados.length) {
    container.innerHTML = `<div class="agenda-employee-metric"><strong>Sin empleados</strong><small>Crea usuarios con rol empleado para ver métricas.</small></div>`;
    return;
  }

  container.innerHTML = empleados.map((empleado) => {
    const metricas = empleado.metricas || {};
    const calificacion = metricas.promedioCalificacion ? `${metricas.promedioCalificacion}/5` : "-";
    const puntualidad = Number.isInteger(metricas.puntualidadPorcentaje) ? `${metricas.puntualidadPorcentaje}%` : "-";
    return `
      <article class="agenda-employee-metric">
        <span>${escapeHtml(empleado.usuario || "Empleado")}</span>
        <strong>${escapeHtml(calificacion)}</strong>
        <small>${escapeHtml(metricas.serviciosCompletados || 0)} servicios · ${escapeHtml(puntualidad)} puntualidad</small>
      </article>
    `;
  }).join("");
}

function formatMonedaMXN(value) {
  const n = Number(value) || 0;
  return n.toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });
}

function obtenerColorDesempeno(metricas = {}) {
  const cal = typeof metricas.promedioCalificacion === "number" ? metricas.promedioCalificacion / 5 : null;
  const pun = typeof metricas.puntualidadPorcentaje === "number" ? metricas.puntualidadPorcentaje / 100 : null;
  const scoreParts = [];
  if (cal !== null) scoreParts.push(cal);
  if (pun !== null) scoreParts.push(pun);
  const score = scoreParts.length ? (scoreParts.reduce((a, b) => a + b, 0) / scoreParts.length) : null;
  if (score === null) return "neutral";
  if (score >= 0.85) return "good";
  if (score >= 0.65) return "medium";
  return "bad";
}

function renderizarEmpleadoCard(empleado) {
  const metricas = empleado.metricas || {};
  const color = obtenerColorDesempeno(metricas);
  const nombre = empleado.nombreCompleto || empleado.usuario || "Empleado";
  const promedio = typeof metricas.promedioCalificacion === "number" ? `${metricas.promedioCalificacion}/5` : "-";
  const puntualidad = typeof metricas.puntualidadPorcentaje === "number" ? `${metricas.puntualidadPorcentaje}%` : "-";
  const citas = Number(metricas.citasCompletadas) || 0;
  const ingresos = Number(metricas.ingresosGeneradosAproximados) || 0;
  const comision = Number(empleado.comision) || 0;
  const bonoPuntualidad = Number(metricas.bonificacionPuntualidad) || 0;
  const bonoResenas = Number(metricas.bonificacionResenas) || 0;
  const bonoManual = Number(empleado.bonoManual) || 0;
  const descuento = Number(empleado.descuentoAdministrativo) || 0;
  const comisionesAprox = Number(metricas.comisionesAproximadas) || 0;
  const totalPago = Number(metricas.totalPagoAproximado) || 0;

  return `
    <article class="empleado-card is-${color}" data-id="${escapeHtml(empleado.id)}">
      <header class="empleado-header">
        ${renderizarAvatarEmpleadoAgenda(empleado)}
        <div class="empleado-title">
          <strong>${escapeHtml(nombre)}</strong>
          <small>${escapeHtml(empleado.usuario || empleado.email || "")}</small>
        </div>
        <div class="empleado-status">
          <span class="status-dot ${color}"></span>
        </div>
      </header>
      <div class="empleado-body">
        <div class="empleado-row">
          <div><small>Promedio</small><div class="empleado-value">${escapeHtml(promedio)}</div></div>
          <div><small>Puntualidad</small><div class="empleado-value">${escapeHtml(puntualidad)}</div></div>
          <div><small>Citas</small><div class="empleado-value">${escapeHtml(String(citas))}</div></div>
        </div>
        <div class="empleado-row">
          <div><small>Ingresos aprox.</small><div class="empleado-value">${formatMonedaMXN(ingresos)}</div></div>
          <div><small>Comisión</small><div class="empleado-value">${formatMonedaMXN(comisionesAprox)}</div></div>
          <div><small>Bono puntualidad</small><div class="empleado-value">${formatMonedaMXN(bonoPuntualidad)}</div></div>
        </div>
        <div class="empleado-row">
          <div><small>Bono reseñas</small><div class="empleado-value">${formatMonedaMXN(bonoResenas)}</div></div>
          <div><small>Bono manual</small><div class="empleado-value">${formatMonedaMXN(bonoManual)}</div></div>
          <div><small>Descuentos</small><div class="empleado-value">${formatMonedaMXN(descuento)}</div></div>
        </div>
        <div class="empleado-row empleado-total">
          <div><small>Total pago aprox.</small><div class="empleado-value total">${formatMonedaMXN(totalPago)}</div></div>
        </div>
      </div>
    </article>
  `;
}

function renderizarListaEmpleadosAgenda(empleados) {
  const container = document.getElementById("empleadosAdminList");
  if (!container) return;
  if (!Array.isArray(empleados) || empleados.length === 0) {
    container.innerHTML = `<div class="empleado-empty">No se encontraron empleados.</div>`;
    return;
  }
  container.innerHTML = empleados.map(renderizarEmpleadoCard).join("");
}

function aplicarReglaZonaEnCampos({ fechaInput, zonaSelect, notice, submitButton }) {
  if (!fechaInput || !zonaSelect || !notice || !submitButton) return false;

  const regla = obtenerZonaPorFecha(fechaInput.value);
  zonaSelect.disabled = false;
  submitButton.disabled = false;

  if (!fechaInput.value) {
    zonaSelect.value = "";
    notice.textContent = "Selecciona una fecha para calcular la ruta.";
    notice.className = "agenda-date-notice";
    return false;
  }

  if (regla.esDescanso) {
    zonaSelect.value = "";
    zonaSelect.disabled = true;
    submitButton.disabled = true;
    notice.textContent = `${regla.dia}: día de descanso. No se pueden guardar citas.`;
    notice.className = "agenda-date-notice is-blocked";
    return false;
  }

  zonaSelect.value = normalizarZonaAgenda(regla.zona);
  notice.innerHTML = crearResumenZonaHtml(regla, `${regla.dia}: zona asignada automáticamente, ${formatearZonaServicio(regla.zona)}.`);
  zonaSelect.disabled = true;
  notice.className = "agenda-date-notice is-fixed";
  return true;
}

function actualizarZonaFormulario() {
  const { fechaCita, zonaCita, dateNotice, btnCrear } = obtenerElementosAgenda();
  aplicarReglaZonaEnCampos({ fechaInput: fechaCita, zonaSelect: zonaCita, notice: dateNotice, submitButton: btnCrear });
}

function actualizarZonaEdicion() {
  aplicarReglaZonaEnCampos({
    fechaInput: document.getElementById("editFechaCita"),
    zonaSelect: document.getElementById("editZonaCita"),
    notice: document.getElementById("agendaEditDateNotice"),
    submitButton: document.getElementById("btnGuardarEdicionCita")
  });
}

function mapearCitaApi(cita) {
  const serviciosDetalle = normalizarServiciosDetalleCita(cita);
  const tiposServicio = new Set(serviciosDetalle.map((servicio) => servicio.tipo).filter(Boolean));
  const empleadosAsignados = normalizarIdsEmpleadosAsignados(
    Array.isArray(cita.empleadosAsignados) && cita.empleadosAsignados.length ? cita.empleadosAsignados : cita.empleadoAsignadoId
  );
  const empleadosAsignadosNombres = normalizarNombresEmpleadosAsignados(
    Array.isArray(cita.empleadosAsignadosNombres) && cita.empleadosAsignadosNombres.length ? cita.empleadosAsignadosNombres : cita.empleadoAsignadoNombre
  );
  return {
    id: cita.id || cita._id,
    cliente: cita.clienteNombre || "",
    telefono: cita.clienteTelefono || "",
    email: cita.clienteEmail || "",
    mascotaNombre: cita.mascotaNombre || "",
    mascotaEdad: Number.isInteger(cita.mascotaEdad) ? cita.mascotaEdad : null,
    tipoServicio: tiposServicio.size > 1 ? "ambos" : (cita.servicioTipo || "mascota"),
    detalle: cita.servicioNombre || "",
    servicioCategoria: cita.servicioCategoria || "",
    servicioPaquete: cita.servicioPaquete || "",
    servicioKey: cita.servicioKey || "",
    serviciosDetalle,
    duracionMinutos: Number(cita.duracionMinutos) || 0,
    duracionEstimadaMinutos: Number(cita.duracionEstimadaMinutos) || 0,
    duracionBloqueadaMinutos: Number(cita.duracionBloqueadaMinutos) || 0,
    trasladoMinutos: Number(cita.trasladoMinutos) || 0,
    inicioBloque: Number(cita.inicioBloque) || 0,
    finBloque: Number(cita.finBloque) || 0,
    fecha: cita.fecha || "",
    hora: cita.hora || "",
    zona: normalizarZonaAgenda(cita.zona),
    direccion: cita.direccion || "",
    locationUrl: String(cita.locationUrl || ""),
    notas: cita.notas || "",
    atendidoPor: cita.atendidoPor || "",
    empleadoAsignadoId: empleadosAsignados[0] || "",
    empleadoAsignadoNombre: empleadosAsignadosNombres[0] || "",
    empleadosAsignados,
    empleadosAsignadosNombres,
    empleadosAsignadosDetalle: Array.isArray(cita.empleadosAsignadosDetalle) ? cita.empleadosAsignadosDetalle : [],
    estadoOperativo: cita.estadoOperativo || "pendiente",
    calificacionCliente: Number(cita.calificacionCliente) || null,
    comentarioCliente: cita.comentarioCliente || "",
    puntualidadMinutos: Number.isInteger(cita.puntualidadMinutos) ? cita.puntualidadMinutos : null,
    calificacionServicio: normalizarCalificacionServicio(cita.calificacionServicio),
    rewardGratisAplicado: Boolean(cita.rewardGratisAplicado),
    rewardTipo: cita.rewardTipo || "",
    rewardConsumido: Boolean(cita.rewardConsumido),
    rewardGrupoId: cita.rewardGrupoId || "",
    rewardSourceIds: Array.isArray(cita.rewardSourceIds) ? cita.rewardSourceIds : [],
    totalCobrado: Number.isFinite(cita.totalCobrado) ? cita.totalCobrado : null,
    paymentMethod: normalizarMetodoPagoRevision(cita.paymentMethod) || null,
    activeSettlementId: cita.activeSettlementId ? String(cita.activeSettlementId) : "",
    financialVersion: Number.isInteger(cita.financialVersion) ? cita.financialVersion : 0,
    estado: cita.estado || "pendiente",
    createdAt: cita.createdAt || ""
  };
}

function construirQueryCitas() {
  const params = new URLSearchParams();
  const hoy = obtenerFechaLocalISO();
  // Prioridad: rango > día específico > hoy
  if (filtroRangoActual && filtroRangoActual.desde && filtroRangoActual.hasta) {
    params.set("startDate", filtroRangoActual.desde);
    params.set("endDate", filtroRangoActual.hasta);
    return params.toString();
  }

  const dia = filtroDiaActual || hoy;
  params.set("startDate", dia);
  params.set("endDate", dia);
  return params.toString();
}

function limpiarAvisoRangoAgenda() {
  const { rangeNotice } = obtenerElementosAgenda();
  if (!rangeNotice) return;
  rangeNotice.textContent = "";
  rangeNotice.className = "agenda-range-notice hidden";
}

function mostrarAvisoRangoAgenda(mensaje, tipo = "info") {
  const { rangeNotice } = obtenerElementosAgenda();
  if (!rangeNotice) return;
  rangeNotice.textContent = mensaje;
  rangeNotice.className = `agenda-range-notice is-${tipo}`;
}

function limpiarCamposRangoAgenda() {
  const { filtroFechaDesde, filtroFechaHasta } = obtenerElementosAgenda();
  if (filtroFechaDesde) filtroFechaDesde.value = "";
  if (filtroFechaHasta) filtroFechaHasta.value = "";
  limpiarAvisoRangoAgenda();
  limpiarRangoAgendaStorage();
}

function aplicarRangoFechasAgenda() {
  const { filtroFechaDesde, filtroFechaHasta, filtroZona, buscador } = obtenerElementosAgenda();
  const desde = filtroFechaDesde?.value || "";
  const hasta = filtroFechaHasta?.value || "";

  if (!desde && !hasta) {
    filtroRangoActual = null;
    limpiarAvisoRangoAgenda();
    limpiarRangoAgendaStorage();
    actualizarModoVisual();
    return true;
  }

  if (!desde || !hasta) {
    filtroRangoActual = null;
    limpiarRangoAgendaStorage();
    mostrarAvisoRangoAgenda("Selecciona fecha desde y fecha hasta para consultar un rango.", "warning");
    return false;
  }

  if (desde > hasta) {
    filtroRangoActual = null;
    limpiarRangoAgendaStorage();
    mostrarAvisoRangoAgenda("La fecha desde no puede ser mayor que la fecha hasta.", "error");
    actualizarModoVisual();
    return false;
  }

  filtroRangoActual = { desde, hasta };
  guardarRangoAgendaStorage(filtroRangoActual);
  if (filtroZona) filtroZona.value = "todas";
  if (buscador) buscador.value = "";
  citaPendienteCancelacionId = null;
  mostrarAvisoRangoAgenda(`Viendo citas del ${formatearFechaAgenda(desde)} al ${formatearFechaAgenda(hasta)}.`, "info");
  actualizarModoVisual();
  return true;
}

async function cargarRewardsParaCitas(citas) {
  const telefonos = [...new Set(citas.map((cita) => cita.telefono).filter(Boolean))];
  const pares = await Promise.all(telefonos.map(async (telefono) => {
    try {
      const data = await agendaFetch(`/admin/customers/${encodeURIComponent(telefono)}/rewards`);
      return [telefono, data];
    } catch {
      return [telefono, null];
    }
  }));

  rewardsPorTelefono = Object.fromEntries(pares);
}

async function cargarCitasAgenda() {
  const { lista } = obtenerElementosAgenda();
  if (lista) {
    lista.innerHTML = `<div class="agenda-empty-state"><h3>Cargando citas...</h3></div>`;
  }

  try {
    const data = await agendaFetch(`/admin/appointments?${construirQueryCitas()}`);
    citasAgenda = Array.isArray(data.citas) ? data.citas.map(mapearCitaApi) : [];
    await cargarRewardsParaCitas(citasAgenda);
    await cargarEmpleadosAgenda();
  } catch (error) {
    citasAgenda = [];
    if (lista) {
      lista.innerHTML = `<div class="agenda-empty-state"><h3>No se pudo cargar la agenda</h3><p>${escapeHtml(error.message)}</p></div>`;
    }
    return;
  }

  renderizarCitasAgenda();
}

async function cargarStatsAgenda() {
  renderizarResumenAgenda();
  await cargarIngresoSemanal({ silent: true });
}

function obtenerCitasFiltradasLocal() {
  const { filtroZona, buscador } = obtenerElementosAgenda();
  const zona = normalizarZonaAgenda(filtroZona?.value || "todas");
  const busqueda = normalizarBusquedaAgenda(buscador?.value || "");
  const busquedaDigitos = busqueda.replace(/\D/g, "");

  return citasAgenda
    .filter((cita) => zona === "todas" || cita.zona === zona)
    .filter((cita) => filtroEstadoActual === "todos" || cita.estado === filtroEstadoActual)
    .filter((cita) => {
      if (!busqueda) return true;

      const texto = [
        cita.cliente,
        cita.telefono,
        cita.detalle,
        crearTextoServiciosDetalle(cita),
        cita.atendidoPor,
        formatearEmpleadosCita(cita),
        cita.zona,
        formatearZonaServicio(cita.zona),
        cita.direccion
      ].map(normalizarBusquedaAgenda).join(" ");
      const telefonoDigitos = String(cita.telefono || "").replace(/\D/g, "");

      return texto.includes(busqueda) || (Boolean(busquedaDigitos) && telefonoDigitos.includes(busquedaDigitos));
    })
    .sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`));
}

function renderizarResumenAgenda() {
  const { filtroFechaDesde } = obtenerElementosAgenda();
  const fecha = filtroFechaDesde?.value || obtenerFechaLocalISO();
  const regla = obtenerZonaPorFecha(fecha);
  const total = citasAgenda.length;
  const pendientes = citasAgenda.filter((cita) => cita.estado === "pendiente").length;
  const confirmadas = citasAgenda.filter((cita) => cita.estado === "confirmada").length;
  const completadas = citasAgenda.filter((cita) => cita.estado === "completada").length;
  const canceladas = citasAgenda.filter((cita) => ["cancelada", "no_asistio"].includes(cita.estado)).length;

  document.getElementById("statCitasDia").textContent = String(total);
  document.getElementById("statPendientesDia").textContent = String(pendientes);
  document.getElementById("statConfirmadasDia").textContent = String(confirmadas);
  document.getElementById("statCompletadasDia").textContent = String(completadas);
  document.getElementById("statCanceladasDia").textContent = String(canceladas);
  document.getElementById("statZonaDia").textContent = regla.esDescanso ? "Descanso" : formatearZonaServicio(regla.zona) || "-";
  document.getElementById("statDiaSemana").textContent = regla.dia || "Ruta activa";
}

function crearOpcionesEstado(estadoActual) {
  return Object.entries(AGENDA_ESTADOS)
    .map(([valor, etiqueta]) => `<option value="${valor}" ${valor === estadoActual ? "selected" : ""}>${etiqueta}</option>`)
    .join("");
}

function renderizarCitasAgenda() {
  const { lista, listCount } = obtenerElementosAgenda();
  if (!lista || !listCount) return;

  const citas = obtenerCitasFiltradasLocal();
  listCount.textContent = `${citas.length} ${citas.length === 1 ? "cita" : "citas"}`;

  if (!citas.length) {
    lista.innerHTML = `
      <div class="agenda-empty-state">
        <div class="agenda-empty-icon">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3M5 11h14M6 21h12a2 2 0 002-2V7a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
          </svg>
        </div>
        <h3>Sin citas para estos filtros</h3>
        <p>No hay servicios programados con esta combinacion. Puedes ajustar filtros o crear una nueva cita desde el formulario.</p>
      </div>
    `;
    renderizarResumenAgenda();
    return;
  }

  lista.innerHTML = citas.map((cita) => crearCardCita(cita)).join("");
  lista.querySelectorAll(".agenda-pet-thumb img").forEach((image) => {
    if (image.src.includes("res.cloudinary.com") && image.src.includes("/image/upload/")) {
      image.src = image.src.replace("/image/upload/", "/image/upload/w_160,h_160,c_fill,q_auto,f_auto/");
    }
  });
  renderizarResumenAgenda();
}

function crearCardCita(cita) {
  const cancelando = citaPendienteCancelacionId === cita.id;
  const whatsappUrl = crearUrlWhatsApp(cita);
  const whatsappValido = esUrlWhatsAppValida(whatsappUrl);
  const reward = rewardsPorTelefono[cita.telefono];
  const rewardEligible = Boolean(reward?.rewardEligible);
  const rewardSummary = obtenerResumenRecompensa(reward);
  const rewardCita = obtenerTextoRecompensaCita(cita);
  const calificacion = normalizarCalificacionServicio(cita.calificacionServicio);
  const etiquetaCalificacion = obtenerEtiquetaCalificacion(calificacion);
  const surveyUrl = crearUrlEncuestaWhatsApp(cita);
  const puedeEnviarEncuesta = cita.estado === "completada" && esUrlWhatsAppValida(surveyUrl);
  const resumenServicios = obtenerResumenServiciosCita(cita);
  const listaServicios = crearListaServiciosDetalleHtml(cita);
  const badgeServicios = crearBadgeServiciosCita(cita);
  const mascotas = obtenerServiciosVisualesCita(cita);
  const cantidadMascotas = mascotas.filter((item) => item.tipo === "mascota").length;
  const cantidadAutos = mascotas.filter((item) => item.tipo === "auto").length;
  const iconosModalidad = `${cantidadMascotas ? "🐶" : ""}${cantidadMascotas && cantidadAutos ? " + " : ""}${cantidadAutos ? "🚗" : ""}`;
  const detailsId = `agenda-pets-${String(cita.id).replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const detallesMascotas = mascotas.length ? `<div id="${detailsId}" class="agenda-pet-details hidden">${mascotas.map((item, index) => `<article><span class="agenda-pet-thumb">${item.fotoUrl ? `<img loading="lazy" decoding="async" src="${escapeHtml(item.fotoUrl)}" alt="Foto de ${item.tipo === "auto" ? `vehículo ${index + 1}` : escapeHtml(item.mascotaNombre || "mascota")}">` : placeholderSinFotoHtml()}</span><div><strong>${escapeHtml(item.tipo === "auto" ? item.vehiculoNombre || [item.marca, item.modelo].filter(Boolean).join(" ") || `Vehículo ${index + 1}` : item.mascotaNombre || "Mascota sin nombre")}</strong><p>${escapeHtml([item.tipo === "mascota" && item.raza ? `Raza: ${item.raza}` : "", item.tipo === "auto" ? [item.marca, item.modelo, item.color].filter(Boolean).join(" ") : "", item.categoria, item.tipo === "mascota" ? formatearEdadMascota(item.mascotaEdad) : ""].filter(Boolean).join(" / ") || "Sin datos adicionales")}</p>${item.paquete ? `<p>Paquete: ${escapeHtml(item.paquete)}</p>` : ""}${item.notas ? `<p>Indicaciones: ${escapeHtml(item.notas)}</p>` : ""}${crearControlComportamientoMascota(item, cita, index)}</div></article>`).join("")}</div>` : "";
  const detalleBloque = cita.duracionMinutos
    ? `<p class="agenda-appointment-notes">Duración: ${escapeHtml(cita.duracionMinutos)} min + ${escapeHtml(cita.trasladoMinutos || 0)} min traslado</p>`
    : "";

  return `
    <article class="agenda-appointment-card is-${escapeHtml(cita.estado)} ${cita.estado === "cancelada" ? "is-cancelled" : ""} ${cita.rewardGratisAplicado ? "is-reward-free" : ""}">
      <div class="agenda-appointment-main">
        <div class="agenda-appointment-title">
          <span class="agenda-service-mode-badge">${iconosModalidad || "📅"} ${escapeHtml(formatearServicio(cita.tipoServicio))}</span>
          <span class="agenda-status-badge is-${escapeHtml(cita.estado)}">${escapeHtml(AGENDA_ESTADOS[cita.estado] || cita.estado)}</span>
          ${rewardCita ? `<span class="agenda-free-service-badge">${escapeHtml(rewardCita)}</span>` : ""}
          ${badgeServicios}
          ${rewardSummary ? `<span class="agenda-reward-badge ${rewardEligible ? "is-eligible" : "is-progress"}">${escapeHtml(rewardSummary)}</span>` : ""}
          ${calificacion ? `<span class="agenda-rating-badge">${escapeHtml(etiquetaCalificacion)}</span>` : ""}
          <h3>${escapeHtml(cita.cliente)}</h3>
          <div class="agenda-service-counts">${cantidadMascotas ? `<span>🐶 ${cantidadMascotas} mascota${cantidadMascotas === 1 ? "" : "s"}</span>` : ""}${cantidadAutos ? `<span>🚗 ${cantidadAutos} auto${cantidadAutos === 1 ? "" : "s"}</span>` : ""}<span>🧾 ${mascotas.length} servicio${mascotas.length === 1 ? "" : "s"}</span></div>
          <p>${escapeHtml(resumenServicios)}</p>
          ${listaServicios}
          ${mascotas.length ? `<button type="button" class="agenda-pet-toggle" data-action="toggle-pets" data-id="${escapeHtml(cita.id)}" aria-expanded="false" aria-controls="${detailsId}">Ver más</button>${detallesMascotas}` : ""}
          ${renderizarEmpleadosAsignadosAgenda(cita)}
        </div>
        <div class="agenda-appointment-time">
          <strong>${escapeHtml(cita.hora)}</strong>
          <span>${escapeHtml(formatearFechaAgenda(cita.fecha))}</span>
        </div>
      </div>
      <dl class="agenda-appointment-meta">
        <div><dt>Teléfono</dt><dd>${escapeHtml(cita.telefono)}</dd></div>
        <div><dt>Servicio</dt><dd>${escapeHtml(formatearServicio(cita.tipoServicio))}</dd></div>
        <div><dt>Zona</dt><dd>${escapeHtml(formatearZonaServicio(cita.zona))}</dd></div>
        <div><dt>Atiende</dt><dd>${escapeHtml(formatearEmpleadosCita(cita))}</dd></div>
        <div><dt>Empleados</dt><dd>${escapeHtml(formatearEmpleadosCita(cita))}</dd></div>
        <div><dt>Dirección</dt><dd>${escapeHtml(cita.direccion)}</dd></div>
        <div><dt>Ubicación</dt><dd>${crearEnlaceUbicacionAgenda(cita)}</dd></div>
      </dl>
      ${detalleBloque}
      <p class="agenda-appointment-notes agenda-rating-line">Calificación: ${escapeHtml(formatearEstrellasCalificacion(calificacion))}</p>
      ${cita.notas ? `<p class="agenda-appointment-notes">${escapeHtml(cita.notas)}</p>` : ""}
      <div class="agenda-appointment-actions">
        <label>
          Estado
          <select data-action="estado" data-id="${escapeHtml(cita.id)}">
            ${crearOpcionesEstado(cita.estado)}
          </select>
        </label>
        <div class="agenda-action-buttons">
          <button type="button" class="admin-button admin-button-light" data-action="detalle" data-id="${escapeHtml(cita.id)}">Ver detalle</button>
          ${crearBotonWhatsAppAgenda(whatsappUrl, "Mensaje de confirmación", whatsappValido)}
          ${puedeEnviarEncuesta ? `<a class="admin-button admin-button-light agenda-survey-btn" href="${escapeHtml(surveyUrl)}" target="_blank" rel="noopener noreferrer">Enviar encuesta</a>` : ""}
          ${rewardEligible ? `<button type="button" class="admin-button admin-button-light agenda-reward-btn" data-action="preparar-correo" data-id="${escapeHtml(cita.id)}">Preparar correo</button>` : ""}
          <button type="button" class="admin-button admin-button-light" data-action="editar" data-id="${escapeHtml(cita.id)}">Editar cita</button>
          <button type="button" class="admin-button admin-button-light agenda-cancel-btn" data-action="cancelar" data-id="${escapeHtml(cita.id)}" ${cita.estado === "cancelada" ? "disabled" : ""}>Cancelar cita</button>
        </div>
      </div>
      ${cancelando ? `
        <div class="agenda-cancel-confirm">
          <p>Confirma la cancelación de esta cita. Se conservará en historial como cancelada.</p>
          <div>
            <button type="button" class="admin-button admin-button-dark" data-action="confirmar-cancelacion" data-id="${escapeHtml(cita.id)}">Confirmar cancelación</button>
            <button type="button" class="admin-button admin-button-light" data-action="mantener-cita" data-id="${escapeHtml(cita.id)}">Mantener cita</button>
          </div>
        </div>
      ` : ""}
    </article>
  `;
}

function limpiarTextoConfirmacionAgenda(value) {
  const texto = String(value || "").trim();
  if (!texto || /^(undefined|null|nan)$/i.test(texto)) return "";
  return texto;
}

function obtenerValoresUnicosConfirmacionAgenda(valores = []) {
  const resultado = [];
  valores.forEach((value) => {
    const texto = limpiarTextoConfirmacionAgenda(value);
    if (!texto) return;
    const existe = resultado.some((item) => item.toLowerCase() === texto.toLowerCase());
    if (!existe) resultado.push(texto);
  });
  return resultado;
}

function unirListaConfirmacionAgenda(valores = []) {
  const items = obtenerValoresUnicosConfirmacionAgenda(valores);
  if (items.length <= 1) return items[0] || "";
  if (items.length === 2) return `${items[0]} y ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`;
}

function obtenerServicioConfirmacionAgenda(cita = {}) {
  const servicios = obtenerServiciosVisualesCita(cita);
  const nombres = obtenerValoresUnicosConfirmacionAgenda(servicios.map((servicio) =>
    servicio?.paquete || servicio?.nombre || cita.detalle || servicio?.categoria
  ));

  if (nombres.length === 1) return nombres[0];
  if (nombres.length > 1) return "Servicios seleccionados";

  if (cita.tipoServicio === "auto") return "Lavado";
  return "Estética";
}

function obtenerDestinoConfirmacionAgenda(cita = {}) {
  const servicios = obtenerServiciosVisualesCita(cita);
  const esAuto = cita.tipoServicio === "auto" || servicios.some((servicio) => servicio?.tipo === "auto");

  if (esAuto) {
    const marcaModelo = [cita.marca, cita.modelo].map(limpiarTextoConfirmacionAgenda).filter(Boolean).join(" ");
    const auto = limpiarTextoConfirmacionAgenda(
      cita.autoNombre ||
      cita.vehiculo ||
      cita.vehiculoNombre ||
      cita.tipoVehiculo ||
      cita.tipoAuto ||
      marcaModelo ||
      servicios.find((servicio) => servicio?.tipo === "auto")?.categoria ||
      "auto"
    );
    return `tu ${auto || "auto"}`;
  }

  const mascotas = obtenerValoresUnicosConfirmacionAgenda([
    ...servicios
      .filter((servicio) => servicio?.tipo !== "auto")
      .map((servicio) => servicio?.mascotaNombre),
    cita.mascotaNombre
  ]);

  return unirListaConfirmacionAgenda(mascotas) || "tu mascota";
}

function obtenerLineaEmpleadosConfirmacionAgenda(cita = {}) {
  const nombres = obtenerNombresEmpleadosCita(cita).filter((nombre) => nombre && nombre !== "Sin asignar");
  if (!nombres.length) return "👨‍🔧 Personal asignado: Por confirmar";

  const empleados = unirListaConfirmacionAgenda(nombres);
  const verbo = nombres.length === 1 ? "atenderá" : "atenderán";
  return `👨‍🔧 Te ${verbo}: ${empleados}`;
}

function formatearHoraConfirmacionAgenda(hora) {
  const partes = String(hora || "").match(/^(\d{1,2}):(\d{2})/);
  if (!partes) return limpiarTextoConfirmacionAgenda(hora) || "hora por confirmar";

  const horas = Number(partes[1]);
  const minutos = partes[2];
  if (!Number.isInteger(horas) || horas < 0 || horas > 23) return limpiarTextoConfirmacionAgenda(hora) || "hora por confirmar";

  const periodo = horas >= 12 ? "p.m." : "a.m.";
  const hora12 = horas % 12 || 12;
  return `${hora12}:${minutos} ${periodo}`;
}

function formatearFechaConfirmacionAgenda(fecha) {
  const partes = String(fecha || "").split("-");
  if (partes.length !== 3) return formatearFechaAgenda(fecha || "") || "fecha por confirmar";

  const fechaLocal = new Date(`${fecha}T12:00:00`);
  if (Number.isNaN(fechaLocal.getTime())) return formatearFechaAgenda(fecha) || "fecha por confirmar";

  const diaSemana = fechaLocal.toLocaleDateString("es-MX", { weekday: "long" });
  const diaCapitalizado = diaSemana.charAt(0).toUpperCase() + diaSemana.slice(1);
  return `${diaCapitalizado} ${partes[2]}/${partes[1]}`;
}

function crearMensajeConfirmacionWhatsApp(cita = {}) {
  const nombreCliente = limpiarTextoConfirmacionAgenda(cita.cliente) || "cliente";
  const servicio = obtenerServicioConfirmacionAgenda(cita);
  const destino = obtenerDestinoConfirmacionAgenda(cita);
  const fecha = formatearFechaConfirmacionAgenda(cita.fecha);
  const hora = formatearHoraConfirmacionAgenda(cita.hora);
  const articuloHora = /^1:/.test(hora) ? "la" : "las";

  return [
    `🐶✨ Hola, ${nombreCliente}`,
    "",
    "Te contactamos de Woof & Wash para confirmar tu cita:",
    "",
    `🛁 Servicio: ${servicio} para ${destino}`,
    obtenerLineaEmpleadosConfirmacionAgenda(cita),
    `📅 Fecha y hora: ${fecha} a ${articuloHora} ${hora}`,
    "",
    "Por favor confírmanos si todos los datos son correctos.",
    "¡Gracias por confiar en Woof & Wash! 💙🐾"
  ].join("\n");
}

function crearUrlWhatsApp(cita) {
  const telefono = normalizarTelefonoWhatsApp(cita.telefono);
  if (!telefono) return "#";
  const mensaje = crearMensajeConfirmacionWhatsApp(cita);

  return `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
}

function crearUrlWhatsAppDetalle(cita) {
  const telefono = normalizarTelefonoWhatsApp(cita.telefono);
  if (!telefono) return "#";
  const mensaje = crearMensajeConfirmacionWhatsApp(cita);

  return `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
}

function crearUrlEncuestaWhatsApp(cita) {
  const telefono = normalizarTelefonoWhatsApp(cita.telefono);
  if (!telefono) return "#";

  const mensaje = [
    `¡Hola, ${cita.cliente}! 👋`,
    "Gracias por confiar en Woof & Wash 🐶🚗",
    "",
    "Esperamos que hayas quedado feliz con tu servicio de hoy.",
    "",
    "Nos ayudaria muchisimo si nos compartes tu experiencia en este breve formulario de satisfaccion:",
    "",
    AGENDA_FORMULARIO_SATISFACCION,
    "",
    "¡Gracias por ayudarnos a seguir mejorando! 💚"
  ].join("\n");

  return `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
}

function esUrlWhatsAppValida(url) {
  return typeof url === "string" && url.startsWith("https://wa.me/");
}

function crearBotonWhatsAppAgenda(url, texto, valido = esUrlWhatsAppValida(url)) {
  if (!valido) {
    return `<button type="button" class="admin-button admin-button-light agenda-whatsapp-btn" disabled title="Agrega un teléfono válido para enviar WhatsApp">Sin teléfono válido</button>`;
  }

  return `<a class="admin-button admin-button-light agenda-whatsapp-btn" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(texto)}</a>`;
}

function normalizarTelefonoWhatsApp(telefono) {
  const soloDigitos = String(telefono || "").replace(/\D/g, "");
  if (soloDigitos.length === 13 && soloDigitos.startsWith("521")) return `52${soloDigitos.slice(3)}`;
  if (soloDigitos.length === 12 && soloDigitos.startsWith("52")) return soloDigitos;
  if (soloDigitos.length === 11 && soloDigitos.startsWith("1")) return soloDigitos;
  if (soloDigitos.length === 10) return `52${soloDigitos}`;
  return "";
}

function formatearFechaAgenda(fecha) {
  const regla = obtenerZonaPorFecha(fecha);
  const partes = fecha.split("-");
  if (partes.length !== 3) return fecha;
  return `${regla.dia} ${partes[2]}/${partes[1]}`;
}

function formatearFechaHoraAgenda(value) {
  if (!value) return "-";
  const fecha = new Date(value);
  if (Number.isNaN(fecha.getTime())) return "-";

  return fecha.toLocaleString("es-MX", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function formatearServicio(servicio) {
  const etiquetas = { mascota: "Mascota", auto: "Auto", ambos: "Mascotas y autos" };
  return etiquetas[servicio] || servicio;
}

function obtenerUrlUbicacionCita(cita = {}) {
  return window.WoofWashAppointmentsCalendar?.resolveLocationUrl?.(
    cita.locationUrl || "",
    cita.direccion || cita.address || ""
  ) || "";
}

function crearEnlaceUbicacionAgenda(cita = {}) {
  const url = obtenerUrlUbicacionCita(cita);
  if (!url) return "No disponible";
  return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Ver ubicación</a>`;
}

function normalizarServiciosDetalleCita(cita) {
  const servicios = Array.isArray(cita?.serviciosDetalle) ? cita.serviciosDetalle : [];
  return servicios
    .filter((servicio) => servicio && ["mascota", "auto"].includes(servicio.tipo))
    .slice(0, 5)
    .map((servicio, index) => ({
      tipo: servicio.tipo || cita?.servicioTipo || "mascota",
      serviceUid: String(servicio.serviceUid || ""),
      categoria: servicio.categoria || "",
      paquete: servicio.paquete || "",
      nombre: servicio.nombre || "",
      key: servicio.key || "",
      notas: servicio.notas || "",
      raza: servicio.tipo === "mascota" ? String(servicio.raza || "") : "",
      tamano: String(servicio.tamano || ""), tipoPelo: String(servicio.tipoPelo || ""), cuidados: String(servicio.cuidados || ""),
      vehiculoNombre: String(servicio.vehiculoNombre || ""), marca: String(servicio.marca || ""),
      modelo: String(servicio.modelo || ""), anio: String(servicio.anio || ""), color: String(servicio.color || ""),
      tipoVehiculo: String(servicio.tipoVehiculo || ""), placas: String(servicio.placas || ""),
      historicalAppointmentId: String(servicio.historicalAppointmentId || ""),
      historicalServiceIndex: Number.isInteger(servicio.historicalServiceIndex) ? servicio.historicalServiceIndex : null,
      duracionMinutos: Number(servicio.duracionMinutos) || 0,
      mascotaNombre: servicio.mascotaNombre || (index === 0 ? cita?.mascotaNombre || "" : ""),
      mascotaEdad: Number.isInteger(servicio.mascotaEdad)
        ? servicio.mascotaEdad
        : (index === 0 && Number.isInteger(cita?.mascotaEdad) ? cita.mascotaEdad : null),
      fotoUrl: String(servicio.fotoUrl || ""),
      fotoPublicId: String(servicio.fotoPublicId || ""),
      clientItemId: String(servicio.clientItemId || ""),
      behaviorFlag: ["green", "orange", "red"].includes(servicio.behaviorFlag) ? servicio.behaviorFlag : "",
      serviceRef: String(servicio.serviceRef || ""),
      _clientId: String(servicio._clientId || servicio.serviceUid || `saved-${index}-${servicio.fotoPublicId || servicio.mascotaNombre || "pet"}`)
    }));
}

function obtenerServiciosVisualesCita(cita) {
  if (Array.isArray(cita?.serviciosDetalle) && cita.serviciosDetalle.length) {
    return cita.serviciosDetalle;
  }

  return [{
    tipo: cita?.tipoServicio || "mascota",
    categoria: cita?.servicioCategoria || "",
    paquete: cita?.servicioPaquete || "",
    nombre: cita?.detalle || "",
    key: cita?.servicioKey || "",
    notas: "",
    raza: "",
    duracionMinutos: Number(cita?.duracionMinutos) || 0,
    mascotaNombre: cita?.mascotaNombre || "",
    mascotaEdad: Number.isInteger(cita?.mascotaEdad) ? cita.mascotaEdad : null,
    fotoUrl: "",
    fotoPublicId: "",
    _clientId: "legacy-pet"
  }];
}

function crearEtiquetaServicioDetalle(servicio, index = 0) {
  const tipo = formatearServicio(servicio?.tipo || "servicio");
  const numero = index + 1;
  const categoria = servicio?.categoria || "";
  const paquete = servicio?.paquete || "";
  const nombre = servicio?.nombre || [categoria, paquete].filter(Boolean).join(" ");
  const detalle = categoria || paquete
    ? [categoria, paquete].filter(Boolean).join(" ")
    : nombre || "Servicio";
  return `${tipo} ${numero} - ${detalle}`;
}

function crearDetalleCortoServicio(servicio) {
  const categoria = servicio?.categoria || "";
  const paquete = servicio?.paquete || "";
  const nombre = servicio?.nombre || "";
  return [categoria, paquete].filter(Boolean).join(" ") || nombre || "Servicio";
}

function obtenerResumenServiciosCita(cita) {
  const servicios = obtenerServiciosVisualesCita(cita);
  if (servicios.length <= 1) return cita?.detalle || servicios[0]?.nombre || "Servicio";
  if (new Set(servicios.map((servicio) => servicio.tipo)).size > 1) {
    return `${servicios.length} servicios combinados`;
  }
  const tipo = formatearServicio(servicios[0]?.tipo || cita?.tipoServicio || "servicio").toLowerCase();
  return `${servicios.length} servicios de ${tipo}`;
}

function crearListaServiciosDetalleHtml(cita) {
  const servicios = obtenerServiciosVisualesCita(cita);
  if (servicios.length <= 1) return "";

  return `
    <ul class="agenda-services-detail-list">
      ${servicios.map((servicio, index) => `
        <li>
          <span>${escapeHtml(`${formatearServicio(servicio.tipo)} ${index + 1}`)}</span>
          <strong>${escapeHtml(crearDetalleCortoServicio(servicio))}</strong>
        </li>
      `).join("")}
    </ul>
  `;
}

function crearBadgeServiciosCita(cita) {
  const servicios = obtenerServiciosVisualesCita(cita);
  if (servicios.length <= 1) return "";
  return `<span class="agenda-services-count-badge">${escapeHtml(obtenerResumenServiciosCita(cita))}</span>`;
}

function crearMiniCardsServiciosHtml(cita) {
  const servicios = obtenerServiciosVisualesCita(cita);
  if (!servicios.length) return "";

  return `
    <section class="agenda-detail-services">
      <div class="agenda-detail-services-header">
        <span>Servicios incluidos</span>
        <strong>${escapeHtml(obtenerResumenServiciosCita(cita))}</strong>
      </div>
      <div class="agenda-detail-services-grid">
        ${servicios.map((servicio, index) => `
          <article class="agenda-detail-service-card">
            <span class="agenda-pet-thumb">${servicio.fotoUrl ? `<img loading="lazy" decoding="async" src="${escapeHtml(servicio.fotoUrl)}" alt="Foto de ${servicio.tipo === "auto" ? `vehículo ${index + 1}` : escapeHtml(servicio.mascotaNombre || "mascota")}">` : placeholderSinFotoHtml()}</span>
            <span>${escapeHtml(`${formatearServicio(servicio.tipo)} ${index + 1}`)}</span>
            <strong>${escapeHtml(crearDetalleCortoServicio(servicio))}</strong>
            ${servicio.tipo === "mascota" && (servicio.mascotaNombre || servicio.raza || Number.isInteger(servicio.mascotaEdad))
              ? `<p>${escapeHtml([servicio.mascotaNombre, servicio.raza ? `Raza: ${servicio.raza}` : "", formatearEdadMascota(servicio.mascotaEdad)].filter(Boolean).join(" / "))}</p>`
              : ""}
            ${servicio.notas ? `<p>${escapeHtml(servicio.notas)}</p>` : ""}
            ${crearControlComportamientoMascota(servicio, cita, index)}
          </article>
        `).join("")}
      </div>
    </section>
  `;
}

const AGENDA_BEHAVIOR_LABELS = {
  green: "Se deja trabajar",
  orange: "Poco inquieto",
  red: "No se deja o es agresivo"
};

function crearInsigniaComportamiento(behaviorFlag = "") {
  const flag = AGENDA_BEHAVIOR_LABELS[behaviorFlag] ? behaviorFlag : "";
  return `<span class="agenda-behavior-badge is-${escapeHtml(flag || "unclassified")}">Comportamiento: ${escapeHtml(flag ? AGENDA_BEHAVIOR_LABELS[flag] : "Sin clasificación")}</span>`;
}

function normalizarEstadoComportamiento(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
}

function citaEstaCompletadaParaComportamiento(cita = {}) {
  return [cita.estado, cita.status, cita.estadoOperativo, cita.operationalStatus, cita.estadoVisible, cita.visibleStatus]
    .map(normalizarEstadoComportamiento)
    .some((estado) => ["completada", "completado", "finalizada", "finalizado"].includes(estado));
}

function crearControlComportamientoMascota(servicio = {}, cita = {}, index = 0) {
  if (servicio.tipo !== "mascota") return "";
  const petId = String(servicio.clientItemId || "");
  const serviceRef = String(servicio.serviceRef || "");
  const badge = crearInsigniaComportamiento(servicio.behaviorFlag || "");
  const editable = citaEstaCompletadaParaComportamiento(cita);
  return `<div class="agenda-behavior-control" data-behavior-control>${badge}<button type="button" class="agenda-behavior-trigger" data-action="open-behavior" data-pet-id="${escapeHtml(petId)}" data-appointment-id="${escapeHtml(cita.id || "")}" data-service-ref="${escapeHtml(serviceRef)}" data-behavior-flag="${escapeHtml(servicio.behaviorFlag || "")}" data-pet-name="${escapeHtml(servicio.mascotaNombre || `Mascota ${index + 1}`)}" data-behavior-editable="${editable ? "true" : "false"}">🚩 Comportamiento</button></div>`;
}

function cerrarModalComportamiento() {
  const modal = document.getElementById("agendaBehaviorModal");
  modal?.classList.add("hidden");
  modal?.setAttribute("aria-hidden", "true");
  document.body.classList.remove("agenda-modal-open");
}

function abrirModalComportamiento(button) {
  const modal = document.getElementById("agendaBehaviorModal");
  const form = document.getElementById("agendaBehaviorForm");
  if (!modal || !form || !button) return;
  const flag = AGENDA_BEHAVIOR_LABELS[button.dataset.behaviorFlag] ? button.dataset.behaviorFlag : "";
  const editable = button.dataset.behaviorEditable === "true";
  const linked = Boolean(button.dataset.petId);
  form.reset();
  Object.assign(form.dataset, { petId: button.dataset.petId || "", appointmentId: button.dataset.appointmentId || "", serviceRef: button.dataset.serviceRef || "" });
  form.querySelector(`[name="behaviorFlag"][value="${flag}"]`)?.click();
  form.querySelector("[data-behavior-current]").textContent = flag ? AGENDA_BEHAVIOR_LABELS[flag] : "Sin clasificación";
  form.querySelector("[data-behavior-status]").textContent = "";
  form.querySelector("[data-behavior-unlinked]")?.classList.toggle("hidden", linked || !editable);
  form.querySelector("[data-behavior-readonly]")?.classList.toggle("hidden", editable);
  form.querySelector("[data-behavior-options]").disabled = !editable;
  const save = form.querySelector("[data-behavior-save]");
  save.classList.toggle("hidden", !editable);
  save.disabled = !editable || (!linked && !button.dataset.serviceRef);
  save.textContent = linked ? "Guardar comportamiento" : "Vincular mascota y guardar comportamiento";
  modal.querySelector("#agendaBehaviorTitle").textContent = `Comportamiento de ${button.dataset.petName || "la mascota"}`;
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("agenda-modal-open");
}

function mostrarCandidatosComportamiento(form, candidates = []) {
  const wrapper = form?.querySelector("[data-pet-candidates-wrapper]");
  const select = form?.querySelector("[data-pet-candidates]");
  if (!wrapper || !select || !Array.isArray(candidates) || !candidates.length) return;
  select.innerHTML = `<option value="">Selecciona la mascota correcta</option>${candidates.map((pet) => `<option value="${escapeHtml(pet.id || "")}">${escapeHtml([pet.nombre, pet.raza, pet.edad].filter(Boolean).join(" · ") || "Mascota")}</option>`).join("")}`;
  wrapper.classList.remove("hidden");
}

async function guardarComportamientoMascota(form) {
  const petId = String(form?.dataset.petId || "");
  const appointmentId = String(form?.dataset.appointmentId || "");
  const serviceRef = String(form?.dataset.serviceRef || "");
  const selected = form?.querySelector('input[type="radio"]:checked');
  const status = form?.querySelector("[data-behavior-status]");
  const controls = [...(form?.querySelectorAll("input, select, button") || [])];
  if (!selected || (!petId && (!appointmentId || !serviceRef))) return;
  controls.forEach((control) => { control.disabled = true; });
  if (status) status.textContent = "Guardando…";
  try {
    const candidateId = String(form.querySelector("[data-pet-candidates]")?.value || "");
    const createIfMissing = Boolean(form.querySelector("[data-confirm-pet-create]")?.checked);
    const data = petId
      ? await agendaFetch(`/admin/pets/${encodeURIComponent(petId)}/behavior`, { method: "PATCH", body: JSON.stringify({ behaviorFlag: selected.value }) })
      : await agendaFetch(`/admin/appointments/${encodeURIComponent(appointmentId)}/link-pet-behavior`, {
        method: "POST",
        body: JSON.stringify({ serviceRef, behaviorFlag: selected.value, ...(candidateId ? { petId: candidateId } : {}), createIfMissing })
      });
    const resolvedPetId = String(data.clientItemId || data.pet?.id || petId);
    const returnedFlag = data.behaviorFlag ?? data.pet?.behaviorFlag;
    const persistedFlag = ["green", "orange", "red"].includes(returnedFlag) ? returnedFlag : "";
    citasAgenda.forEach((cita) => {
      (Array.isArray(cita.serviciosDetalle) ? cita.serviciosDetalle : []).forEach((servicio) => {
        if ((petId && String(servicio.clientItemId || "") === petId)
          || (!petId && String(cita.id || "") === appointmentId && String(servicio.serviceRef || "") === serviceRef)) {
          servicio.clientItemId = resolvedPetId;
          servicio.behaviorFlag = persistedFlag;
        }
      });
    });
    document.querySelectorAll("[data-action='open-behavior']").forEach((button) => {
      if ((petId && button.dataset.petId === petId)
        || (!petId && button.dataset.appointmentId === appointmentId && button.dataset.serviceRef === serviceRef)) {
        button.dataset.petId = resolvedPetId;
        button.dataset.behaviorFlag = persistedFlag;
        const badge = button.closest("[data-behavior-control]")?.querySelector(".agenda-behavior-badge");
        if (badge) badge.outerHTML = crearInsigniaComportamiento(persistedFlag);
      }
    });
    if (status) status.textContent = "Comportamiento guardado";
    setTimeout(cerrarModalComportamiento, 450);
  } catch (error) {
    mostrarCandidatosComportamiento(form, error?.data?.candidates);
    const messages = {
      400: "Valor o datos de mascota inválidos.",
      401: "La sesión expiró.",
      403: "No tienes permisos para guardar.",
      404: "No se encontró la mascota o la cita.",
      409: error.message || "La mascota cambió; vuelve a intentarlo.",
      429: "Demasiadas solicitudes. Espera un momento.",
      500: "El servidor no pudo guardar el comportamiento."
    };
    if (status) status.textContent = messages[error?.status] || error.message || "No se pudo guardar";
  } finally {
    controls.forEach((control) => { control.disabled = false; });
  }
}

function manejarComportamientoDetalle(event) {
  const form = event.target.closest("[data-behavior-form]");
  if (!form) return;
  event.preventDefault();
  guardarComportamientoMascota(form);
}

function manejarClickComportamiento(event) {
  const trigger = event.target.closest?.("[data-action='open-behavior']");
  if (trigger) {
    event.preventDefault();
    abrirModalComportamiento(trigger);
    return true;
  }
  if (event.target.closest?.("[data-behavior-cancel]")) {
    cerrarModalComportamiento();
    return true;
  }
  return false;
}

function crearDetalleServiciosHistorialHtml(cita) {
  const servicios = Array.isArray(cita?.serviciosDetalle) ? cita.serviciosDetalle : [];
  if (servicios.length <= 1) return "";

  return `
    <small class="agenda-history-services-detail">
      ${servicios.map((servicio, index) => `
        <span>${escapeHtml(`${formatearServicio(servicio.tipo)} ${index + 1}: ${crearDetalleCortoServicio(servicio)}`)}</span>
      `).join("")}
    </small>
  `;
}

function crearTextoServiciosDetalle(cita) {
  const servicios = obtenerServiciosVisualesCita(cita);
  if (servicios.length <= 1) return cita?.detalle || servicios[0]?.nombre || "-";
  return [
    obtenerResumenServiciosCita(cita),
    ...servicios.map((servicio, index) => crearEtiquetaServicioDetalle(servicio, index))
  ].join("\n");
}

function crearTextoServicioHistorial(cita) {
  if (Array.isArray(cita?.serviciosDetalle) && cita.serviciosDetalle.length > 1) {
    return [
      obtenerResumenServiciosCita({
        tipoServicio: cita.servicioTipo,
        detalle: cita.servicioNombre,
        serviciosDetalle: cita.serviciosDetalle
      }),
      ...cita.serviciosDetalle.map((servicio, index) => crearEtiquetaServicioDetalle(servicio, index))
    ].join(" | ");
  }

  return cita?.servicioNombre || "Servicio";
}

function inferirServicioDesdeCita(cita) {
  const tipo = SERVICIOS_CATALOGO[cita?.tipoServicio] ? cita.tipoServicio : "mascota";
  const catalogo = SERVICIOS_CATALOGO[tipo];
  const referencia = normalizarServicioKey([
    cita?.detalle,
    cita?.servicioKey,
    cita?.servicioCategoria,
    cita?.servicioPaquete
  ].filter(Boolean).join(" "));
  const categoria = buscarOpcionServicio(catalogo.categorias, cita?.servicioCategoria)
    || catalogo.categorias.find((opcion) => referencia.includes(normalizarServicioKey(opcion.value)) || referencia.includes(normalizarServicioKey(opcion.nombre)))
    || catalogo.categorias[0];
  const paquete = buscarOpcionServicio(catalogo.paquetes, cita?.servicioPaquete)
    || catalogo.paquetes.find((opcion) => referencia.includes(normalizarServicioKey(opcion.value)) || referencia.includes(normalizarServicioKey(opcion.nombre)))
    || catalogo.paquetes[0];

  return {
    tipo,
    categoria: categoria?.value || "",
    paquete: paquete?.value || "",
    notas: ""
  };
}

function obtenerServiciosEdicionCita(cita) {
  if (Array.isArray(cita?.serviciosDetalle) && cita.serviciosDetalle.length) {
    return cita.serviciosDetalle.slice(0, AGENDA_SERVICIOS_MAX).map((servicio, index) => ({
      tipo: servicio.tipo || cita.tipoServicio || "mascota",
      categoria: servicio.categoria || "",
      paquete: servicio.paquete || "",
      notas: servicio.notas || "",
      raza: servicio.tipo === "mascota" ? String(servicio.raza || "") : "",
      mascotaNombre: servicio.mascotaNombre || (index === 0 ? cita.mascotaNombre || "" : ""),
      mascotaEdad: Number.isInteger(servicio.mascotaEdad)
        ? servicio.mascotaEdad
        : (index === 0 && Number.isInteger(cita.mascotaEdad) ? cita.mascotaEdad : null),
      fotoUrl: String(servicio.fotoUrl || ""),
      fotoPublicId: String(servicio.fotoPublicId || ""),
      _clientId: String(servicio._clientId || `edit-${index}-${servicio.fotoPublicId || servicio.mascotaNombre || "pet"}`)
    }));
  }

  const servicio = inferirServicioDesdeCita(cita);
  if ((servicio.tipo || cita?.servicioTipo) === "mascota") {
    servicio.mascotaNombre = cita?.mascotaNombre || "";
    servicio.mascotaEdad = Number.isInteger(cita?.mascotaEdad) ? cita.mascotaEdad : null;
  }
  return [servicio];
}

function obtenerTextoRecompensaCita(cita) {
  if (!cita?.rewardGratisAplicado) return "";
  const tipo = cita.rewardTipo || cita.tipoServicio || "servicio";
  return cita.rewardGrupoId
    ? `🎁 Servicio gratis de ${tipo} consumido`
    : `🎁 Servicio gratis de ${tipo} aplicado`;
}

function normalizarCalificacionServicio(value) {
  const numero = Number(value);
  return Number.isInteger(numero) && numero >= 1 && numero <= 5 ? numero : null;
}

function mostrarExitoAgenda(mensaje) {
  try {
    if (typeof window.mostrarExito === "function") {
      window.mostrarExito(mensaje).catch?.(() => {});
    }
  } catch (error) {
    // La animacion de exito es decorativa; nunca debe romper la accion completada.
  }
}

function formatearEstrellasCalificacion(value) {
  const calificacion = normalizarCalificacionServicio(value);
  if (!calificacion) return "Sin calificación";
  return `${"★".repeat(calificacion)}${"☆".repeat(5 - calificacion)} ${calificacion}/5`;
}

function crearOpcionesCalificacion(calificacionActual) {
  const actual = normalizarCalificacionServicio(calificacionActual);
  return [
    `<option value="" ${actual ? "" : "selected"}>Sin calificación</option>`,
    [5, "5/5 - Excelente"],
    [4, "4/5 - Bueno"],
    [3, "3/5 - Regular"],
    [2, "2/5 - Revisar"],
    [1, "1/5 - Revisar"]
  ].map((item) => {
    if (typeof item === "string") return item;
    const [valor, etiqueta] = item;
    return `<option value="${valor}" ${valor === actual ? "selected" : ""}>${etiqueta}</option>`;
  }).join("");
}

function obtenerEtiquetaCalificacion(value) {
  const calificacion = normalizarCalificacionServicio(value);
  return calificacion ? AGENDA_ETIQUETAS_CALIFICACION[calificacion] : "";
}

function normalizarMontoCobrado(value) {
  const texto = String(value ?? "").trim();
  if (!texto) {
    throw new Error("Ingresa el total cobrado.");
  }

  if (!/^\d+(\.\d{1,2})?$/.test(texto)) {
    throw new Error("Total cobrado debe contener solo números y hasta 2 decimales.");
  }

  const monto = Number(texto);
  if (!Number.isFinite(monto) || monto < 0) {
    throw new Error("Total cobrado debe ser un número positivo.");
  }

  return monto;
}

function obtenerMontoCobradoOpcional(input) {
  const texto = String(input?.value || "").trim();
  return texto ? normalizarMontoCobrado(texto) : null;
}

function esMontoCobradoParcialValido(value) {
  return /^\d*(\.\d{0,2})?$/.test(String(value || ""));
}

function limpiarEntradaMontoCobrado(value) {
  let limpio = String(value || "").replace(/[^\d.]/g, "");
  const partes = limpio.split(".");
  if (partes.length > 1) {
    limpio = `${partes.shift()}.${partes.join("")}`;
  }
  const [entero, decimal] = limpio.split(".");
  if (decimal !== undefined) {
    return `${entero}.${decimal.slice(0, 2)}`;
  }
  return entero;
}

function configurarInputMontoCobrado(input) {
  if (!input) return;

  input.addEventListener("beforeinput", (event) => {
    if (!event.data || event.inputType.startsWith("delete")) return;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    const siguiente = `${input.value.slice(0, start)}${event.data}${input.value.slice(end)}`;
    if (!esMontoCobradoParcialValido(siguiente)) {
      event.preventDefault();
    }
  });

  input.addEventListener("input", () => {
    const limpio = limpiarEntradaMontoCobrado(input.value);
    if (input.value !== limpio) input.value = limpio;
  });
}

function construirPayloadFormulario(form, prefijo = "") {
  const data = new FormData(form);
  const names = prefijo
    ? {
        clienteNombre: "editClienteNombre",
        clienteTelefono: "editClienteTelefono",
        clienteEmail: "editClienteEmail",
        mascotaNombre: "editMascotaNombre",
        mascotaEdad: "editMascotaEdad",
        servicioTipo: "editTipoServicio",
        servicioCategoria: "editServicioCategoria",
        servicioPaquete: "editServicioPaquete",
        atendidoPor: "editAtendidoPor",
        calificacionServicio: "editCalificacionServicio",
        comentarioCliente: "editComentarioCliente",
        fecha: "editFechaCita",
        hora: "editHoraCita",
        direccion: "editDireccionCita",
        locationUrl: "editLocationUrlCita",
        domicilioId: "editDomicilioId",
        domicilioAlias: "editDomicilioAlias",
        colonia: "editColoniaCita",
        referenciasDomicilio: "editReferenciasDomicilio",
        indicacionesAcceso: "editIndicacionesAcceso",
        recibeNombre: "editRecibeNombre",
        telefonoAlternativo: "editTelefonoAlternativo",
        notas: "editNotasCita"
      }
    : {
        clienteNombre: "clienteNombre",
        clienteTelefono: "clienteTelefono",
        clienteEmail: "clienteEmail",
        mascotaNombre: "mascotaNombre",
        mascotaEdad: "mascotaEdad",
        servicioTipo: "tipoServicio",
        servicioCategoria: "servicioCategoria",
        servicioPaquete: "servicioPaquete",
        atendidoPor: "atendidoPor",
        fecha: "fechaCita",
        hora: "horaCita",
        direccion: "direccionCita",
        locationUrl: "locationUrlCita",
        domicilioId: "domicilioId",
        domicilioAlias: "domicilioAlias",
        colonia: "coloniaCita",
        referenciasDomicilio: "referenciasDomicilio",
        indicacionesAcceso: "indicacionesAcceso",
        recibeNombre: "recibeNombre",
        telefonoAlternativo: "telefonoAlternativo",
        notas: "notasCita"
      };
  const get = (name) => String(data.get(names[name]) || "").trim();
  const telefono = prepararTelefonoFormulario(form, prefijo);

  if (!telefono.valido) {
    throw new Error("Ingresa un teléfono válido.");
  }

  const serviciosDetalle = construirServiciosDetalleFormulario(prefijo);
  const servicioPrincipal = serviciosDetalle[0];
  const esServicioMascota = servicioPrincipal.tipo === "mascota";
  const mascotaPrincipal = esServicioMascota ? servicioPrincipal : null;
  const duracionEstimadaMinutos = calcularDuracionEstimadaFormulario(prefijo);
  const duracionBloqueadaInput = document.getElementById(`${prefijo ? "editDuracionBloqueadaMinutos" : "duracionBloqueadaMinutos"}`);
  const duracionBloqueadaMinutos = obtenerDuracionBloqueadaValida(duracionBloqueadaInput?.value);
  const selectorEmpleadosId = prefijo ? "editEmpleadoAsignadoContainer" : "empleadoAsignadoContainer";
  const validacionEmpleados = validarSeleccionEmpleadosAgenda(selectorEmpleadosId);
  const empleadosSeleccionados = validacionEmpleados.seleccionados;
  const nombresEmpleadosSeleccionados = obtenerNombresSeleccionEmpleadosAgenda(selectorEmpleadosId);

  if (!duracionBloqueadaMinutos) {
    throw new Error("Ingresa una duracion operativa entre 30 y 720 minutos.");
  }

  if (!validacionEmpleados.valido && !empleadosSeleccionados.length) {
    throw new Error("Selecciona al menos un empleado asignado.");
  }

  if (!validacionEmpleados.valido) {
    throw new Error("Selecciona máximo 2 empleados asignados.");
  }

  const fechaPayload = get("fecha");
  const zonaAutomatica = obtenerZonaAutomaticaFormulario(fechaPayload);
  const zonaFormulario = normalizarZonaAgenda(document.getElementById(`${prefijo ? "editZonaCita" : "zonaCita"}`)?.value);

  const payload = {
    customerId: selectedCustomerProfileId || undefined,
    clienteNombre: get("clienteNombre"),
    clienteTelefono: telefono.normalizado,
    clienteEmail: get("clienteEmail"),
    mascotaNombre: mascotaPrincipal?.mascotaNombre || "",
    mascotaEdad: mascotaPrincipal?.mascotaEdad ?? null,
    servicioTipo: servicioPrincipal.tipo,
    servicioCategoria: servicioPrincipal.categoria,
    servicioPaquete: servicioPrincipal.paquete,
    servicioNombre: servicioPrincipal.nombre,
    servicioKey: servicioPrincipal.key,
    serviciosDetalle,
    duracionEstimadaMinutos,
    duracionBloqueadaMinutos,
    atendidoPor: nombresEmpleadosSeleccionados.join(", ") || get("atendidoPor"),
    empleadoAsignadoId: empleadosSeleccionados[0] || "",
    empleadosAsignados: empleadosSeleccionados,
    fecha: fechaPayload,
    hora: get("hora"),
    zona: zonaAutomatica || zonaFormulario,
    direccion: get("direccion"),
    locationUrl: get("locationUrl"),
    domicilioId: get("domicilioId") || undefined,
    domicilioAlias: get("domicilioAlias"),
    colonia: get("colonia"),
    referenciasDomicilio: get("referenciasDomicilio"),
    indicacionesAcceso: get("indicacionesAcceso"),
    recibeNombre: get("recibeNombre"),
    telefonoAlternativo: get("telefonoAlternativo"),
    notas: get("notas")
  };

  if (!prefijo) {
    payload.guardarDomicilio = Boolean(form.elements.guardarDomicilio?.checked);
    payload.domicilioOcasional = Boolean(form.elements.domicilioOcasional?.checked);
    if (direccionesClienteActual.length > 1 && !payload.domicilioId
      && !payload.guardarDomicilio && !payload.domicilioOcasional) {
      throw new Error("Selecciona un domicilio guardado, guarda uno nuevo o marca uso ocasional.");
    }
  }

  const citaEditadaActual = prefijo ? citasAgenda.find((item) => item.id === citaEnEdicionId) : null;
  if (prefijo && citaEditadaActual?.rewardGrupoId && !servicioEdicionActualizado) {
    delete payload.servicioTipo;
    delete payload.servicioCategoria;
    delete payload.servicioPaquete;
    delete payload.servicioNombre;
    delete payload.servicioKey;
    delete payload.serviciosDetalle;
  }

  if (prefijo && citaEnEdicionServicioLegacy && !servicioEdicionActualizado) {
    delete payload.servicioTipo;
    delete payload.servicioCategoria;
    delete payload.servicioPaquete;
    delete payload.servicioNombre;
    delete payload.servicioKey;
    delete payload.serviciosDetalle;
  }

  if (prefijo) {
    const calificacion = normalizarCalificacionServicio(get("calificacionServicio"));
    payload.calificacionServicio = calificacion;
    payload.calificacionCliente = calificacion;
    payload.comentarioCliente = get("comentarioCliente");
    const totalCobradoInput = document.getElementById("editTotalCobrado");
    const totalCobrado = obtenerMontoCobradoOpcional(totalCobradoInput);
    if (totalCobrado !== null) {
      payload.totalCobrado = totalCobrado;
    }
  }

  const rewardCheckbox = document.getElementById(`${prefijo ? "editRewardGratisAplicado" : "rewardGratisAplicado"}`);
  if (prefijo && rewardCheckbox?.disabled) {
    // Recompensas ya consumidas no se modifican desde el modal de edición.
  } else if (rewardCheckbox?.checked) {
    payload.rewardGratisAplicado = true;
    payload.rewardTipo = servicioPrincipal.tipo;
  } else if (prefijo) {
    payload.rewardGratisAplicado = false;
    payload.rewardTipo = "";
  }

  return payload;
}

async function crearCitaDesdeFormulario(event) {
  event.preventDefault();

  const { form, fechaCita, zonaCita, btnCrear, filtroFechaDesde, filtroFechaHasta, filtroZona, buscador } = obtenerElementosAgenda();
  if (!form || !fechaCita || !zonaCita) return;
  if (form.querySelector('[data-photo-uploading="true"]')) {
    alert("Hay una fotografía subiendo. Espera a que termine antes de guardar.");
    return;
  }
  if (btnCrear?.disabled) return;
  if (obtenerZonaPorFecha(fechaCita.value).esDescanso) return;

  btnCrear.disabled = true;

  try {
    const payload = construirPayloadFormulario(form);
    if (clasificacionClienteActual.clasificacion === "red") {
      const motivo = clasificacionClienteActual.observaciones || "Sin motivo registrado";
      if (!window.confirm(`Cliente restringido (rojo).\n\nMotivo: ${motivo}\n\n¿Confirmas explícitamente que autorizas crear esta cita?`)) return;
      payload.confirmacionClienteRestringido = true;
    }
    await agendaFetch("/admin/appointments", {
      method: "POST",
      body: JSON.stringify(payload)
    });

    if (filtroFechaDesde) filtroFechaDesde.value = payload.fecha;
    if (filtroFechaHasta) filtroFechaHasta.value = payload.fecha;
    if (filtroZona) filtroZona.value = "todas";
    if (buscador) buscador.value = "";
    filtroEstadoActual = "todos";
    filtroRangoActual = null;
    limpiarCamposRangoAgenda();
    citaPendienteCancelacionId = null;
    lookupClienteTelefono = "";
    rewardClienteActual = null;
    clasificacionClienteActual = { clasificacion: "gray", observaciones: "" };
    mostrarAvisoLookupCliente("");
    mostrarAvisoProgresoRecompensa(null);
    actualizarPanelAplicarRecompensa();
    actualizarChipsEstadoAgenda();
    form.reset();
    duracionBloqueadaManualCrear = false;
    fechaCita.value = payload.fecha;
    actualizarCatalogoFormulario();
    actualizarCamposMascotaFormulario("", { limpiarSiAuto: true });
    renderizarSelectorEmpleadosAgenda(document.getElementById("empleadoAsignadoContainer"));
    actualizarZonaFormulario();
    await actualizarDisponibilidadCrear();
    await cargarCitasAgenda();
    await cargarStatsAgenda();
    mostrarExitoAgenda("Cita registrada con \u00e9xito");
  } catch (error) {
    alert(error.message);
  } finally {
    actualizarZonaFormulario();
    await actualizarDisponibilidadCrear();
  }
}

function abrirModalEdicion(id) {
  const cita = citasAgenda.find((item) => item.id === id);
  const { modal, editForm, editRewardApplyPanel, editRewardApplyText, editRewardGratisAplicado } = obtenerElementosAgenda();
  if (!cita || !modal || !editForm) return;

  citaEnEdicionId = id;
  servicioEdicionActualizado = false;
  duracionBloqueadaManualEditar = false;
  editForm.elements.editClienteNombre.value = cita.cliente;
  cargarTelefonoEnFormulario(cita.telefono, "edit");
  editForm.elements.editClienteEmail.value = cita.email;
  editForm.elements.editMascotaNombre.value = cita.mascotaNombre || "";
  editForm.elements.editMascotaEdad.value = Number.isInteger(cita.mascotaEdad) ? String(cita.mascotaEdad) : "";
  editForm.elements.editTipoServicio.value = new Set((cita.serviciosDetalle || []).map((servicio) => servicio.tipo)).size > 1
    ? "ambos" : cita.tipoServicio;
  const serviciosEdicion = obtenerServiciosEdicionCita(cita);
  actualizarCatalogoEdicion(cita.servicioCategoria, cita.servicioPaquete, serviciosEdicion);
  citaEnEdicionServicioLegacy = !serviciosEdicion.every((servicio) =>
    servicioDisponibleEnCatalogo(servicio, cita.tipoServicio || "mascota")
  );
  actualizarCamposMascotaFormulario("edit", { limpiarSiAuto: !serviciosEdicion.some((servicio) => servicio.tipo === "mascota") });
  const duracionEstimadaEdicion = calcularDuracionEstimadaFormulario("edit");
  const duracionBloqueadaGuardada = obtenerDuracionBloqueadaValida(cita.duracionBloqueadaMinutos);
  const duracionBloqueadaInput = document.getElementById("editDuracionBloqueadaMinutos");
  if (duracionBloqueadaInput && duracionBloqueadaGuardada) {
    duracionBloqueadaInput.value = String(duracionBloqueadaGuardada);
    duracionBloqueadaManualEditar = duracionBloqueadaGuardada !== duracionEstimadaEdicion;
  }
  editForm.elements.editFechaCita.value = cita.fecha;
  editForm.elements.editZonaCita.value = obtenerZonaAutomaticaFormulario(cita.fecha) || normalizarZonaAgenda(cita.zona);
  editForm.elements.editDireccionCita.value = cita.direccion;
  editForm.elements.editLocationUrlCita.value = cita.locationUrl || "";
  editForm.elements.editDomicilioId.value = cita.domicilioId || "";
  editForm.elements.editDomicilioAlias.value = cita.domicilioAlias || "";
  editForm.elements.editColoniaCita.value = cita.colonia || "";
  editForm.elements.editReferenciasDomicilio.value = cita.referenciasDomicilio || "";
  editForm.elements.editIndicacionesAcceso.value = cita.indicacionesAcceso || "";
  editForm.elements.editRecibeNombre.value = cita.recibeNombre || "";
  editForm.elements.editTelefonoAlternativo.value = cita.telefonoAlternativo || "";
  editForm.elements.editNotasCita.value = cita.notas;
  const editAtendidoPor = editForm.elements.namedItem("editAtendidoPor");
  if (editAtendidoPor) {
    editAtendidoPor.value = cita.atendidoPor || "";
  }
  renderizarSelectorEmpleadosAgenda(
    document.getElementById("editEmpleadoAsignadoContainer"),
    Array.isArray(cita.empleadosAsignados) && cita.empleadosAsignados.length ? cita.empleadosAsignados : cita.empleadoAsignadoId || ""
  );
  editForm.elements.editEstadoCita.value = cita.estado;
  const editTotalCobrado = document.getElementById("editTotalCobrado");
  if (editTotalCobrado) {
    editTotalCobrado.value = Number.isFinite(cita.totalCobrado) ? String(cita.totalCobrado) : "";
  }
  editForm.elements.editCalificacionServicio.value = cita.calificacionServicio || "";
  if (editForm.elements.editComentarioCliente) {
    editForm.elements.editComentarioCliente.value = cita.comentarioCliente || "";
  }
  if (editRewardGratisAplicado) {
    editRewardGratisAplicado.checked = Boolean(cita.rewardGratisAplicado);
    editRewardGratisAplicado.disabled = Boolean(cita.rewardGrupoId);
  }
  if (editRewardApplyPanel) {
    editRewardApplyPanel.classList.toggle("hidden", !cita.rewardGratisAplicado);
    editRewardApplyPanel.classList.toggle("is-active", Boolean(cita.rewardGratisAplicado));
  }
  if (editRewardApplyText) {
    editRewardApplyText.textContent = cita.rewardGrupoId
      ? "La recompensa ya fue consumida al completar esta cita."
      : "La recompensa se consumira cuando la cita quede completada.";
  }
  actualizarCalificacionEdicion();

  const servicioAnterior = document.getElementById("editServicioAnterior");
  if (servicioAnterior) {
    servicioAnterior.textContent = citaEnEdicionServicioLegacy
      ? `Servicio guardado anteriormente: ${crearResumenServicioCita(cita)}`
      : "";
    servicioAnterior.classList.toggle("hidden", !citaEnEdicionServicioLegacy);
  }

  modal.classList.remove("hidden");
  document.body.classList.add("agenda-modal-open");
  actualizarZonaEdicion();
  actualizarDisponibilidadEdicion(cita.hora);
}

function cerrarModalEdicion() {
  const { modal, editForm } = obtenerElementosAgenda();
  citaEnEdicionId = null;
  citaEnEdicionServicioLegacy = false;
  servicioEdicionActualizado = false;
  duracionBloqueadaManualEditar = false;
  editForm?.reset();
  modal?.classList.add("hidden");
  document.body.classList.remove("agenda-modal-open");
}

function actualizarCalificacionEdicion() {
  const estado = document.getElementById("editEstadoCita")?.value || "";
  const calificacion = document.getElementById("editCalificacionServicio");
  if (!calificacion) return;
  calificacion.disabled = estado !== "completada";
  if (estado !== "completada") calificacion.value = "";
  actualizarTotalCobradoEdicion();
}

function actualizarTotalCobradoEdicion() {
  const estado = document.getElementById("editEstadoCita")?.value || "";
  const wrapper = document.getElementById("editTotalCobradoWrapper");
  const input = document.getElementById("editTotalCobrado");
  if (!wrapper || !input) return;
  wrapper.classList.toggle("hidden", estado !== "completada");
  input.required = estado === "completada";
}

async function guardarEdicionCita(event) {
  event.preventDefault();

  const { editForm, editBtnGuardar, filtroFechaDesde, filtroFechaHasta, filtroZona, buscador } = obtenerElementosAgenda();
  if (!editForm || !citaEnEdicionId) return;
  if (editForm.querySelector('[data-photo-uploading="true"]')) {
    alert("Hay una fotografía subiendo. Espera a que termine antes de guardar.");
    return;
  }
  if (editBtnGuardar?.disabled) return;

  editBtnGuardar.disabled = true;

  try {
    const payload = construirPayloadFormulario(editForm, "edit");
    payload.estado = String(editForm.elements.editEstadoCita.value || "").trim();

    if (obtenerZonaPorFecha(payload.fecha).esDescanso) return;

    await agendaFetch(`/admin/appointments/${encodeURIComponent(citaEnEdicionId)}`, {
      method: "PATCH",
      body: JSON.stringify(payload)
    });

    if (filtroFechaDesde) filtroFechaDesde.value = payload.fecha;
    if (filtroFechaHasta) filtroFechaHasta.value = payload.fecha;
    if (filtroZona) filtroZona.value = "todas";
    if (buscador) buscador.value = "";
    filtroEstadoActual = "todos";
    filtroRangoActual = null;
    limpiarCamposRangoAgenda();
    citaPendienteCancelacionId = null;
    actualizarChipsEstadoAgenda();
    cerrarModalEdicion();
    await cargarCitasAgenda();
    await cargarStatsAgenda();
    mostrarExitoAgenda("Cita actualizada con \u00e9xito");
  } catch (error) {
    alert(error.message);
  } finally {
    if (citaEnEdicionId) {
      await actualizarDisponibilidadEdicion(editForm.elements.editHoraCita.value);
    } else {
      editBtnGuardar.disabled = false;
    }
  }
}

async function cambiarEstadoCita(id, estado, totalCobrado = null, paymentMethod = undefined) {
  const body = { estado };
  if (Number.isFinite(totalCobrado)) {
    body.totalCobrado = totalCobrado;
  }
  if (paymentMethod === null || paymentMethod === "cash" || paymentMethod === "transfer") {
    body.paymentMethod = paymentMethod;
  }
  await agendaFetch(`/admin/appointments/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify(body)
  });
  invalidarResumenFinanciero();
  await cargarCitasAgenda();
  await cargarStatsAgenda();
}

function mostrarErrorCompletarCita(mensaje = "") {
  const { completeError } = obtenerElementosAgenda();
  if (!completeError) return;
  completeError.textContent = mensaje;
  completeError.classList.toggle("hidden", !mensaje);
}

function restaurarSelectCompletarPendiente() {
  if (citaPendienteCompletar?.selectElement) {
    citaPendienteCompletar.selectElement.value = citaPendienteCompletar.estadoAnterior || "";
  }
}

function montoCompletarEnCentavos() {
  const raw = document.getElementById("agendaCompleteTotalCobrado")?.value?.trim() || "";
  if (!raw) return 0;
  try { return Math.round(normalizarMontoCobrado(raw) * 100); }
  catch { return 0; }
}

function escribirMontoCompletar(id, cents) {
  const input = document.getElementById(id);
  if (input) input.value = (Math.max(0, cents) / 100).toFixed(2);
}

function limpiarCotizacionGiftCard(mensaje = "") {
  completeGiftQuote = null;
  escribirMontoCompletar("agendaCompleteGiftAmount", 0);
  document.getElementById("agendaCompleteGiftRemainder")?.classList.add("hidden");
  const status = document.getElementById("agendaCompleteGiftStatus");
  if (status) { status.textContent = mensaje; status.classList.remove("is-error"); }
}

function calcularDesglosePagoCompletar({ mode, totalCents, cashInputCents = 0, giftAmountCents = 0, giftRemainderMode = "cash" } = {}) {
  let cashCents = 0;
  let transferCents = 0;
  let giftCents = 0;
  if (mode === "cash") cashCents = totalCents;
  if (mode === "transfer") transferCents = totalCents;
  if (mode === "mixed") {
    cashCents = Math.min(totalCents, Math.max(0, cashInputCents));
    transferCents = totalCents - cashCents;
  }
  if (mode === "gift_card") {
    giftCents = Math.min(totalCents, Math.max(0, giftAmountCents));
    const remainderCents = totalCents - giftCents;
    if (giftRemainderMode === "transfer") transferCents = remainderCents;
    else cashCents = remainderCents;
  }
  return { cashCents, transferCents, giftCents };
}

function renderDesgloseCompletar() {
  const totalCents = montoCompletarEnCentavos();
  const rawCash = Number(document.getElementById("agendaCompleteCash")?.value || 0);
  const { cashCents, transferCents, giftCents } = calcularDesglosePagoCompletar({
    mode: completePaymentMode,
    totalCents,
    cashInputCents: Number.isFinite(rawCash) ? Math.round(rawCash * 100) : 0,
    giftAmountCents: completeGiftQuote?.redeemAmountCents || 0,
    giftRemainderMode: completeGiftRemainderMode
  });
  if (completePaymentMode !== "mixed") escribirMontoCompletar("agendaCompleteCash", cashCents);
  escribirMontoCompletar("agendaCompleteTransfer", transferCents);
  escribirMontoCompletar("agendaCompleteGiftAmount", giftCents);
  const applied = cashCents + transferCents + giftCents;
  const node = document.getElementById("agendaCompleteApplied");
  if (node) node.textContent = `Total aplicado: ${formatMonedaMXN(applied / 100)} · Pendiente: ${formatMonedaMXN((totalCents - applied) / 100)}`;
}

function seleccionarModoPagoCompletar(mode) {
  if (!["cash", "transfer", "gift_card", "mixed"].includes(mode)) return;
  completePaymentMode = mode;
  document.querySelectorAll("[data-payment-mode]").forEach((button) => {
    const active = button.dataset.paymentMode === mode;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  document.getElementById("agendaCompleteMixedFields")?.classList.toggle("hidden", mode !== "mixed");
  document.getElementById("agendaCompleteGiftFields")?.classList.toggle("hidden", mode !== "gift_card");
  if (mode !== "gift_card") {
    limpiarCotizacionGiftCard();
    const giftCode = document.getElementById("agendaCompleteGiftCode");
    if (giftCode) giftCode.value = "";
  }
  if (mode === "mixed") escribirMontoCompletar("agendaCompleteCash", 0);
  renderDesgloseCompletar();
}

function seleccionarDiferenciaGiftCard(mode) {
  completeGiftRemainderMode = mode === "transfer" ? "transfer" : "cash";
  document.querySelectorAll("[data-gift-remainder]").forEach((button) => {
    const active = button.dataset.giftRemainder === completeGiftRemainderMode;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  renderDesgloseCompletar();
}

async function consultarGiftCardCompletar() {
  const code = document.getElementById("agendaCompleteGiftCode")?.value?.trim() || "";
  const serviceValueCents = montoCompletarEnCentavos();
  const status = document.getElementById("agendaCompleteGiftStatus");
  const button = document.getElementById("agendaCompleteGiftQuote");
  if (!serviceValueCents) { mostrarErrorCompletarCita("Captura primero el importe total de la cita."); return; }
  if (!code) { mostrarErrorCompletarCita("Captura el código de la Gift Card."); return; }
  mostrarErrorCompletarCita("");
  if (button) button.disabled = true;
  if (status) { status.textContent = "Consultando vigencia y saldo…"; status.classList.remove("is-error"); }
  try {
    const data = await agendaFetch("/admin/finance/gift-cards/quote", {
      method: "POST", cache: "no-store", body: JSON.stringify({ code, serviceValueCents })
    });
    const quote = data?.quote;
    if (!quote || !Number.isSafeInteger(quote.redeemAmountCents) || !Number.isSafeInteger(quote.remainderCents)) throw new Error("La respuesta de saldo no es válida.");
    completeGiftQuote = { ...quote, code: code.toUpperCase(), serviceValueCents };
    escribirMontoCompletar("agendaCompleteGiftAmount", quote.redeemAmountCents);
    const expiry = quote.expiresOn ? ` · Vigente hasta ${quote.expiresOn}` : "";
    if (status) status.textContent = `Saldo disponible: ${formatMonedaMXN(quote.availableBalanceCents / 100)} · Se descontará: ${formatMonedaMXN(quote.redeemAmountCents / 100)}${expiry}`;
    const remainder = document.getElementById("agendaCompleteGiftRemainder");
    remainder?.classList.toggle("hidden", quote.remainderCents === 0);
    const difference = document.getElementById("agendaCompleteGiftDifference");
    if (difference) difference.textContent = quote.remainderCents ? `Faltan ${formatMonedaMXN(quote.remainderCents / 100)}. Elige cómo se pagó la diferencia.` : "La Gift Card cubre el total.";
    renderDesgloseCompletar();
  } catch (error) {
    limpiarCotizacionGiftCard();
    if (status) { status.textContent = error.message || "No se pudo consultar la Gift Card."; status.classList.add("is-error"); }
    renderDesgloseCompletar();
  } finally {
    if (button) button.disabled = false;
  }
}

function guardarIntentoLiquidacion(appointmentId) {
  if (!settlementIntentKey || !appointmentId) return;
  localStorage.setItem(SETTLEMENT_INTENT_STORAGE_KEY, JSON.stringify({ appointmentId: String(appointmentId), idempotencyKey: settlementIntentKey, expiresAt: Date.now() + SETTLEMENT_INTENT_TTL_MS }));
}

function limpiarIntentoLiquidacion() {
  localStorage.removeItem(SETTLEMENT_INTENT_STORAGE_KEY);
}

function recuperarIntentoLiquidacion(appointmentId) {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTLEMENT_INTENT_STORAGE_KEY) || "null");
    if (!saved || saved.expiresAt <= Date.now()) { limpiarIntentoLiquidacion(); return null; }
    if (String(saved.appointmentId) !== String(appointmentId) || typeof saved.idempotencyKey !== "string") return null;
    return saved.idempotencyKey;
  } catch { limpiarIntentoLiquidacion(); return null; }
}

async function verificarIntentoLiquidacionPersistido() {
  if (!settlementIntentKey) return;
  try {
    const result = await agendaFetch(`/admin/finance/operations/complete_appointment/${encodeURIComponent(settlementIntentKey)}`, { cache: "no-store" });
    if (result.status === "completed") {
      limpiarIntentoLiquidacion(); settlementIntentKey = null; settlementIntentUncertain = false;
      cerrarModalCompletarCita({ restaurarSelect: false });
      await Promise.allSettled([cargarCitasAgenda(), cargarStatsAgenda()]);
      return;
    }
    if (["processing", "commit_unknown"].includes(result.status)) {
      settlementIntentUncertain = true;
      mostrarErrorCompletarCita("Existe una liquidación pendiente o incierta. Reintenta con el mismo desglose; no generes otra operación.");
      return;
    }
    limpiarIntentoLiquidacion(); settlementIntentKey = null; settlementIntentUncertain = false;
  } catch {
    settlementIntentUncertain = true;
    mostrarErrorCompletarCita("No se pudo verificar la liquidación pendiente. No cierres ni generes otra hasta recuperar su estado.");
  }
}

function cerrarModalCompletarCita({ restaurarSelect = true } = {}) {
  if (settlementIntentUncertain) {
    mostrarErrorCompletarCita("La operación tiene resultado incierto. Reintenta desde esta pantalla para conservar la misma intención.");
    return;
  }
  const { completeModal, completeForm, completeBtnConfirmar } = obtenerElementosAgenda();
  if (restaurarSelect) restaurarSelectCompletarPendiente();
  citaPendienteCompletar = null;
  settlementIntentKey = null;
  settlementIntentUncertain = false;
  completeForm?.reset();
  mostrarErrorCompletarCita("");
  if (completeBtnConfirmar) completeBtnConfirmar.disabled = false;
  completeModal?.classList.add("hidden");
  document.body.classList.remove("agenda-modal-open");
}

function abrirModalCompletarCita(cita, selectElement) {
  const {
    completeModal,
    completeCliente,
    completeServicio,
    completeTotalCobrado,
    completeBtnConfirmar
  } = obtenerElementosAgenda();

  if (!cita || !completeModal) {
    if (selectElement) selectElement.value = cita?.estado || "";
    return;
  }

  citaPendienteCompletar = {
    id: cita.id,
    estadoAnterior: cita.estado,
    selectElement
  };

  if (completeCliente) completeCliente.textContent = cita.cliente || "-";
  if (completeServicio) {
    const partes = [
      crearTextoServiciosDetalle(cita),
      cita.fecha && cita.hora ? `${formatearFechaAgenda(cita.fecha)} ${cita.hora}` : ""
    ].filter(Boolean);
    completeServicio.textContent = partes.join(" - ") || "-";
  }
  if (completeTotalCobrado) {
    completeTotalCobrado.value = "";
    completeTotalCobrado.setCustomValidity("");
  }
  ["agendaCompleteCash", "agendaCompleteTransfer", "agendaCompleteGiftAmount"].forEach((id) => { const input = document.getElementById(id); if (input) input.value = "0.00"; });
  const giftCode = document.getElementById("agendaCompleteGiftCode"); if (giftCode) giftCode.value = "";
  completeGiftQuote = null;
  completeGiftRemainderMode = "cash";
  seleccionarDiferenciaGiftCard("cash");
  seleccionarModoPagoCompletar("cash");
  settlementIntentKey = recuperarIntentoLiquidacion(cita.id);
  settlementIntentUncertain = Boolean(settlementIntentKey);
  if (completeBtnConfirmar) completeBtnConfirmar.disabled = false;
  mostrarErrorCompletarCita("");
  completeModal.classList.remove("hidden");
  document.body.classList.add("agenda-modal-open");
  completeTotalCobrado?.focus();
  if (settlementIntentKey) verificarIntentoLiquidacionPersistido();
}

async function confirmarCompletarCita(event) {
  event.preventDefault();
  const { completeForm, completeTotalCobrado, completeBtnConfirmar } = obtenerElementosAgenda();
  const pendiente = citaPendienteCompletar;
  if (!pendiente?.id || !completeTotalCobrado || completeBtnConfirmar?.disabled) return;

  let totalCobrado = 0;
  try {
    totalCobrado = normalizarMontoCobrado(completeTotalCobrado.value);
  } catch (error) {
    mostrarErrorCompletarCita(error.message);
    completeTotalCobrado.focus();
    return;
  }

  if (completeBtnConfirmar) completeBtnConfirmar.disabled = true;
  mostrarErrorCompletarCita("");

  try {
    const parseComponent = (id) => {
      const raw = document.getElementById(id)?.value?.trim() || "0";
      const value = Number(raw);
      if (!Number.isFinite(value) || value < 0 || Math.round(value * 100) !== value * 100) throw new Error("El desglose admite importes no negativos con máximo dos decimales.");
      return Math.round(value * 100);
    };
    const cashCents = parseComponent("agendaCompleteCash");
    const transferCents = parseComponent("agendaCompleteTransfer");
    const giftAmountCents = parseComponent("agendaCompleteGiftAmount");
    const giftCode = document.getElementById("agendaCompleteGiftCode")?.value?.trim() || "";
    const serviceValueCents = Math.round(totalCobrado * 100);
    if (completePaymentMode === "gift_card" && (!completeGiftQuote
      || completeGiftQuote.code !== giftCode.toUpperCase()
      || completeGiftQuote.serviceValueCents !== serviceValueCents
      || completeGiftQuote.redeemAmountCents !== giftAmountCents)) {
      throw new Error("Consulta nuevamente el saldo de la Gift Card antes de completar la cita.");
    }
    if (cashCents + transferCents + giftAmountCents !== serviceValueCents) throw new Error("El desglose debe coincidir exactamente con el valor total del servicio.");
    if ((giftAmountCents > 0) !== Boolean(giftCode)) throw new Error("Código e importe de Gift Card deben capturarse juntos.");
    settlementIntentKey ||= `appointment_settlement_${globalThis.crypto?.randomUUID?.().replaceAll("-", "") || `${Date.now()}_${Math.random().toString(36).slice(2)}`}`;
    guardarIntentoLiquidacion(pendiente.id);
    const result = await agendaFetch(`/admin/finance/appointments/${encodeURIComponent(pendiente.id)}/settlements`, {
      method: "POST", headers: { "Idempotency-Key": settlementIntentKey },
      body: JSON.stringify({ serviceValueCents, allocations: { cashCents, transferCents, ...(giftAmountCents ? { giftCard: { code: giftCode, amountCents: giftAmountCents } } : {}) } })
    });
    if (["pending", "commit_unknown"].includes(result.status)) {
      settlementIntentUncertain = true;
      throw new Error("Resultado financiero incierto. Reintenta sin cerrar para conservar la misma intención.");
    }
    settlementIntentKey = null;
    settlementIntentUncertain = false;
    limpiarIntentoLiquidacion();
    cerrarModalCompletarCita({ restaurarSelect: false });
    await Promise.allSettled([cargarCitasAgenda(), cargarStatsAgenda()]);
    calendarioAgendaVisual?.refetchEvents?.();
  } catch (error) {
    const appointmentChanged = ["APPOINTMENT_VERSION_CONFLICT", "APPOINTMENT_NOT_SETTLEABLE"].includes(error?.code);
    if (appointmentChanged) {
      settlementIntentKey = null;
      settlementIntentUncertain = false;
      limpiarIntentoLiquidacion();
      cerrarModalCompletarCita();
      await Promise.allSettled([cargarCitasAgenda(), cargarStatsAgenda()]);
      alert("La cita cambió desde que abriste el cobro. Ya cargamos la versión vigente; revísala y confirma nuevamente.");
      return;
    }
    if (!error?.status || error.status >= 500 || error.status === 429) settlementIntentUncertain = true;
    else { settlementIntentKey = null; settlementIntentUncertain = false; limpiarIntentoLiquidacion(); }
    mostrarErrorCompletarCita(error.message);
    if (completeBtnConfirmar) completeBtnConfirmar.disabled = false;
  }
}

function crearItemDetalleAgenda(etiqueta, valor) {
  return `
    <div>
      <dt>${escapeHtml(etiqueta)}</dt>
      <dd>${escapeHtml(valor || "-")}</dd>
    </div>
  `;
}

function crearItemUbicacionDetalleAgenda(cita) {
  return `<div><dt>Ubicación</dt><dd>${crearEnlaceUbicacionAgenda(cita)}</dd></div>`;
}

function renderizarDetalleCita(cita) {
  const {
    detailContent,
    detailEstado,
    detailCalificacion,
    detailGuardarCalificacion,
    detailWhatsApp,
    detailEncuesta
  } = obtenerElementosAgenda();

  if (!cita || !detailContent || !detailEstado || !detailWhatsApp) return;

  const duracion = cita.duracionMinutos ? `${cita.duracionMinutos} min` : "-";
  const traslado = cita.trasladoMinutos ? `${cita.trasladoMinutos} min` : "-";
  const calificacion = normalizarCalificacionServicio(cita.calificacionServicio);
  const etiquetaCalificacion = obtenerEtiquetaCalificacion(calificacion);
  const rewardCita = obtenerTextoRecompensaCita(cita);
  const resumenServicios = obtenerResumenServiciosCita(cita);
  const textoServicios = crearTextoServiciosDetalle(cita);
  const listaServicios = crearListaServiciosDetalleHtml(cita);
  const miniCardsServicios = crearMiniCardsServiciosHtml(cita);
  const textoMascota = cita.tipoServicio === "mascota" ? obtenerTextoMascotaCita(cita) : "";

  detailContent.innerHTML = `
    <div class="agenda-detail-hero ${cita.rewardGratisAplicado ? "is-reward-free" : ""}">
      <span class="agenda-status-badge is-${escapeHtml(cita.estado)}">${escapeHtml(AGENDA_ESTADOS[cita.estado] || cita.estado)}</span>
      ${rewardCita ? `<span class="agenda-free-service-badge">${escapeHtml(rewardCita)}</span>` : ""}
      ${calificacion ? `<span class="agenda-rating-badge">${escapeHtml(etiquetaCalificacion)}</span>` : ""}
      <h3>${escapeHtml(cita.cliente || "Cliente sin nombre")}</h3>
      <p>${escapeHtml(resumenServicios || "Servicio sin detalle")}</p>
      ${listaServicios}
    </div>
    ${miniCardsServicios}
    ${renderizarEmpleadosAsignadosAgenda(cita)}
    <dl class="agenda-detail-grid">
      ${crearItemDetalleAgenda("Cliente", cita.cliente)}
      ${crearItemDetalleAgenda("Teléfono", cita.telefono)}
      ${crearItemDetalleAgenda("Servicio", textoServicios)}
      ${cita.tipoServicio === "mascota" ? crearItemDetalleAgenda("Mascota", textoMascota || "Sin datos") : ""}
      ${crearItemDetalleAgenda("Recompensa", rewardCita || "No aplica")}
      ${crearItemDetalleAgenda("Fecha", formatearFechaAgenda(cita.fecha))}
      ${crearItemDetalleAgenda("Hora", cita.hora)}
      ${crearItemDetalleAgenda("Zona", formatearZonaServicio(cita.zona))}
      ${crearItemDetalleAgenda("Atendido por", formatearEmpleadosCita(cita))}
      ${crearItemDetalleAgenda("Empleados asignados", formatearEmpleadosCita(cita))}
      ${crearItemDetalleAgenda("Calificación", formatearEstrellasCalificacion(calificacion))}
      ${crearItemDetalleAgenda("Comentario cliente", cita.comentarioCliente || "-")}
      ${crearItemDetalleAgenda("Dirección", cita.direccion)}
      ${crearItemUbicacionDetalleAgenda(cita)}
      ${crearItemDetalleAgenda("Estado actual", AGENDA_ESTADOS[cita.estado] || cita.estado)}
      ${crearItemDetalleAgenda("Total cobrado", Number.isFinite(cita.totalCobrado) ? `$${cita.totalCobrado.toFixed(2)}` : "-")}
      ${crearItemDetalleAgenda("Método de pago", etiquetaMetodoPagoRevision(cita.paymentMethod))}
      ${crearItemDetalleAgenda("Duración estimada", duracion)}
      ${crearItemDetalleAgenda("Traslado estimado", traslado)}
      ${crearItemDetalleAgenda("Fecha de creación", formatearFechaHoraAgenda(cita.createdAt))}
      ${crearItemDetalleAgenda("Notas", cita.notas || "Sin notas")}
    </dl>
    <section id="agendaCustomerHistory" class="agenda-customer-history" aria-live="polite">
      <div class="agenda-history-loading">Cargando historial...</div>
    </section>
  `;

  detailEstado.innerHTML = crearOpcionesEstado(cita.estado);
  detailEstado.value = cita.estado;
  if (detailCalificacion) {
    detailCalificacion.innerHTML = crearOpcionesCalificacion(calificacion);
    detailCalificacion.value = calificacion || "";
    detailCalificacion.disabled = cita.estado !== "completada";
  }
  const detailTotalCobrado = document.getElementById("agendaDetailTotalCobrado");
  const detailTotalCobradoWrapper = document.getElementById("agendaDetailTotalCobradoWrapper");
  if (detailTotalCobrado && detailTotalCobradoWrapper) {
    detailTotalCobrado.value = Number.isFinite(cita.totalCobrado) ? String(cita.totalCobrado) : "";
    detailTotalCobradoWrapper.classList.toggle("hidden", cita.estado !== "completada");
    detailTotalCobrado.required = cita.estado === "completada";
  }
  if (detailGuardarCalificacion) {
    detailGuardarCalificacion.disabled = cita.estado !== "completada";
  }
  const canReviseSettlement = cita.estado === "completada"
    && Boolean(cita.activeSettlementId)
    && Number.isInteger(cita.financialVersion)
    && Number.isFinite(cita.totalCobrado)
    && Boolean(normalizarMetodoPagoRevision(cita.paymentMethod));
  document.getElementById("btnDetailReviseSettlement")?.classList.toggle("hidden", !canReviseSettlement);
  document.getElementById("btnDetailReverseSettlement")?.classList.toggle("hidden", cita.estado !== "completada");
  const whatsappDetalleUrl = crearUrlWhatsAppDetalle(cita);
  const whatsappDetalleValido = esUrlWhatsAppValida(whatsappDetalleUrl);
  detailWhatsApp.textContent = whatsappDetalleValido ? "WhatsApp" : "Sin teléfono válido";
  detailWhatsApp.title = whatsappDetalleValido ? "" : "Agrega un teléfono válido para enviar WhatsApp";
  detailWhatsApp.classList.toggle("is-disabled", !whatsappDetalleValido);
  if (whatsappDetalleValido) {
    detailWhatsApp.href = whatsappDetalleUrl;
    detailWhatsApp.target = "_blank";
    detailWhatsApp.rel = "noopener noreferrer";
    detailWhatsApp.removeAttribute("aria-disabled");
    detailWhatsApp.removeAttribute("tabindex");
  } else {
    detailWhatsApp.removeAttribute("href");
    detailWhatsApp.removeAttribute("target");
    detailWhatsApp.removeAttribute("rel");
    detailWhatsApp.setAttribute("aria-disabled", "true");
    detailWhatsApp.setAttribute("tabindex", "-1");
  }
  if (detailEncuesta) {
    const surveyUrl = crearUrlEncuestaWhatsApp(cita);
    const surveyValido = esUrlWhatsAppValida(surveyUrl);
    if (surveyValido) {
      detailEncuesta.href = surveyUrl;
    } else {
      detailEncuesta.removeAttribute("href");
    }
    detailEncuesta.title = surveyValido ? "" : "Agrega un teléfono válido para enviar WhatsApp";
    detailEncuesta.classList.toggle("hidden", cita.estado !== "completada" || !surveyValido);
  }
}

function abrirModalDetalle(id) {
  const cita = citasAgenda.find((item) => item.id === id);
  const { detailModal, detailFeedback } = obtenerElementosAgenda();
  if (!cita || !detailModal) return;

  citaEnDetalleId = id;
  if (detailFeedback) {
    detailFeedback.textContent = "";
    detailFeedback.classList.add("hidden");
  }
  renderizarDetalleCita(cita);
  detailModal.classList.remove("hidden");
  document.body.classList.add("agenda-modal-open");
  cargarHistorialCliente(cita);
}

function cerrarModalDetalle() {
  const { detailModal } = obtenerElementosAgenda();
  citaEnDetalleId = null;
  detalleEstadoActualizando = false;
  detailModal?.classList.add("hidden");
  document.body.classList.remove("agenda-modal-open");
}

function normalizarMetodoPagoRevision(value) {
  return ["cash", "transfer"].includes(value) ? value : "";
}

function etiquetaMetodoPagoRevision(value) {
  return value === "cash" ? "Efectivo" : value === "transfer" ? "Transferencia" : "Sin clasificar";
}

function crearClaveRevisionLiquidacion() {
  const suffix = globalThis.crypto?.randomUUID?.().replaceAll("-", "")
    || `${Date.now()}_${Math.random().toString(36).slice(2)}`;
  return `revise_settlement_${suffix}`;
}

function leerIntentoRevisionLiquidacion() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTLEMENT_REVISION_STORAGE_KEY) || "null");
    if (!saved || saved.expiresAt <= Date.now() || !saved.idempotencyKey || !saved.appointmentId) {
      localStorage.removeItem(SETTLEMENT_REVISION_STORAGE_KEY);
      return null;
    }
    return saved;
  } catch {
    localStorage.removeItem(SETTLEMENT_REVISION_STORAGE_KEY);
    return null;
  }
}

function guardarIntentoRevisionLiquidacion(intent) {
  localStorage.setItem(SETTLEMENT_REVISION_STORAGE_KEY, JSON.stringify(intent));
}

function limpiarIntentoRevisionLiquidacion() {
  localStorage.removeItem(SETTLEMENT_REVISION_STORAGE_KEY);
}

function mostrarEstadoRevisionLiquidacion(message = "", type = "") {
  const status = document.getElementById("agendaSettlementRevisionStatus");
  if (!status) return;
  status.textContent = message;
  status.classList.remove("is-error", "is-warning", "is-success");
  if (type) status.classList.add(`is-${type}`);
}

function configurarControlesRevisionLiquidacion({ busy = false, uncertain = false } = {}) {
  const form = document.getElementById("agendaSettlementRevisionForm");
  const submit = document.getElementById("btnConfirmSettlementRevision");
  const cancel = document.getElementById("btnCancelSettlementRevision");
  const close = document.getElementById("btnCerrarSettlementRevisionModal");
  form?.querySelectorAll("select, textarea, input[type=checkbox]").forEach((control) => {
    control.disabled = busy || uncertain;
  });
  if (submit) {
    submit.disabled = busy;
    submit.textContent = uncertain ? "Verificar estado" : busy ? "Procesando…" : "Confirmar corrección";
  }
  if (cancel) cancel.disabled = busy || uncertain;
  if (close) close.disabled = busy || uncertain;
}

function actualizarImpactoRevisionLiquidacion() {
  if (!settlementRevisionContext) return;
  const current = settlementRevisionContext.paymentMethod;
  const next = document.getElementById("agendaSettlementRevisionNewMethod")?.value || "";
  const amount = formatMonedaMXN(settlementRevisionContext.totalCobrado);
  const oldLabel = document.getElementById("agendaSettlementRevisionOldImpactLabel");
  const newLabel = document.getElementById("agendaSettlementRevisionNewImpactLabel");
  const oldValue = document.getElementById("agendaSettlementRevisionOldImpact");
  const newValue = document.getElementById("agendaSettlementRevisionNewImpact");
  if (oldLabel) oldLabel.textContent = `${etiquetaMetodoPagoRevision(current)} (compensación)`;
  if (newLabel) newLabel.textContent = `${etiquetaMetodoPagoRevision(next)} (ingreso correcto)`;
  if (oldValue) oldValue.textContent = `−${amount}`;
  if (newValue) newValue.textContent = `+${amount}`;
}

function sincronizarBloqueoModalAgenda() {
  const open = [...document.querySelectorAll(".agenda-edit-modal, #weeklyRevenueModal")]
    .some((modal) => !modal.classList.contains("hidden"));
  document.body.classList.toggle("agenda-modal-open", open);
}

function cerrarCorreccionMetodoPago({ force = false } = {}) {
  if (settlementRevisionSubmitting) return;
  if (settlementRevisionUncertain && !force) {
    mostrarEstadoRevisionLiquidacion("La operación tiene resultado incierto. Verifica su estado con la misma intención antes de cerrar.", "warning");
    return;
  }
  const modal = document.getElementById("agendaSettlementRevisionModal");
  const trigger = settlementRevisionContext?.trigger;
  document.getElementById("agendaSettlementRevisionForm")?.reset();
  modal?.classList.add("hidden");
  modal?.setAttribute("aria-hidden", "true");
  settlementRevisionContext = null;
  settlementRevisionUncertain = false;
  configurarControlesRevisionLiquidacion();
  mostrarEstadoRevisionLiquidacion("");
  sincronizarBloqueoModalAgenda();
  if (trigger?.isConnected) trigger.focus?.();
}

async function finalizarRevisionLiquidacion() {
  const context = settlementRevisionContext;
  limpiarIntentoRevisionLiquidacion();
  settlementRevisionUncertain = false;
  invalidarResumenFinanciero();
  weeklyRevenueData = null;
  const refreshes = [cargarCitasAgenda(), cargarStatsAgenda()];
  if (context?.source === "weekly") refreshes.push(cargarIngresoSemanal({ silent: true, force: true }));
  await Promise.allSettled(refreshes);
  calendarioAgendaVisual?.refetchEvents?.();
  settlementRevisionSubmitting = false;
  cerrarCorreccionMetodoPago({ force: true });
  if (context?.source === "weekly") {
    const status = document.getElementById("weeklyRevenueStatus");
    if (status) status.textContent = "Método de pago corregido. El importe total no cambió.";
  } else {
    const updated = citasAgenda.find((item) => String(item.id) === String(context?.id));
    if (updated && citaEnDetalleId) renderizarDetalleCita(updated);
    mostrarFeedbackDetalle("Método de pago corregido; el total se conservó.");
  }
}

async function verificarIntentoRevisionLiquidacion(intent) {
  if (!intent) return "not_found";
  settlementRevisionSubmitting = true;
  configurarControlesRevisionLiquidacion({ busy: true, uncertain: true });
  mostrarEstadoRevisionLiquidacion("Verificando el estado de la corrección…", "warning");
  try {
    const known = await agendaFetch(`/admin/finance/operations/revise_settlement/${encodeURIComponent(intent.idempotencyKey)}`, { cache: "no-store" });
    if (known.status === "completed") {
      await finalizarRevisionLiquidacion();
      return "completed";
    }
    settlementRevisionSubmitting = false;
    if (["processing", "pending", "commit_unknown"].includes(known.status)) {
      settlementRevisionUncertain = true;
      configurarControlesRevisionLiquidacion({ uncertain: true });
      mostrarEstadoRevisionLiquidacion("La corrección sigue pendiente o su resultado es incierto. No generes otra operación; vuelve a verificar con este botón.", "warning");
      return known.status;
    }
    if (known.status === "failed") {
      limpiarIntentoRevisionLiquidacion();
      settlementRevisionUncertain = false;
      configurarControlesRevisionLiquidacion();
      mostrarEstadoRevisionLiquidacion("El intento anterior falló de forma concluyente. Revisa los datos antes de intentar de nuevo.", "error");
      return "failed";
    }
    settlementRevisionUncertain = false;
    configurarControlesRevisionLiquidacion();
    mostrarEstadoRevisionLiquidacion("");
    return "not_found";
  } catch (error) {
    settlementRevisionSubmitting = false;
    settlementRevisionUncertain = true;
    configurarControlesRevisionLiquidacion({ uncertain: true });
    mostrarEstadoRevisionLiquidacion(error.message || "No se pudo verificar la corrección. Conserva esta intención y vuelve a intentar.", "warning");
    return "unknown";
  }
}

async function abrirCorreccionMetodoPago(cita = {}) {
  const paymentMethod = normalizarMetodoPagoRevision(cita.paymentMethod);
  const amount = Number(cita.totalCobrado);
  const valid = cita.id && cita.activeSettlementId && Number.isInteger(cita.financialVersion)
    && Number.isFinite(amount) && paymentMethod;
  if (!valid) {
    const message = "Esta cita no tiene una liquidación simple activa que pueda corregirse desde este flujo.";
    if (cita.source === "weekly") {
      const status = document.getElementById("weeklyRevenueStatus");
      if (status) status.textContent = message;
    } else mostrarFeedbackDetalle(message);
    return;
  }

  const savedIntent = leerIntentoRevisionLiquidacion();
  if (savedIntent && String(savedIntent.appointmentId) !== String(cita.id)) {
    const message = "Existe una corrección financiera pendiente para otra cita. Verifica primero esa operación para no perder su trazabilidad.";
    if (cita.source === "weekly") {
      const status = document.getElementById("weeklyRevenueStatus");
      if (status) status.textContent = message;
    } else mostrarFeedbackDetalle(message);
    return;
  }

  const opposite = paymentMethod === "cash" ? "transfer" : "cash";
  settlementRevisionContext = {
    id: String(cita.id),
    cliente: cita.cliente || "Cliente",
    totalCobrado: amount,
    paymentMethod,
    activeSettlementId: String(cita.activeSettlementId),
    financialVersion: cita.financialVersion,
    source: cita.source === "weekly" ? "weekly" : "detail",
    trigger: document.activeElement
  };
  settlementRevisionSubmitting = false;
  settlementRevisionUncertain = false;

  const modal = document.getElementById("agendaSettlementRevisionModal");
  const client = document.getElementById("agendaSettlementRevisionClient");
  const amountInput = document.getElementById("agendaSettlementRevisionAmount");
  const current = document.getElementById("agendaSettlementRevisionCurrentMethod");
  const next = document.getElementById("agendaSettlementRevisionNewMethod");
  const reason = document.getElementById("agendaSettlementRevisionReason");
  const confirm = document.getElementById("agendaSettlementRevisionConfirm");
  if (!modal || !next || !reason || !confirm) return;
  if (client) client.value = settlementRevisionContext.cliente;
  if (amountInput) amountInput.value = amount.toFixed(2);
  if (current) current.value = etiquetaMetodoPagoRevision(paymentMethod);
  next.innerHTML = `<option value="${opposite}">${etiquetaMetodoPagoRevision(opposite)}</option>`;
  reason.value = "";
  confirm.checked = false;
  configurarControlesRevisionLiquidacion();
  mostrarEstadoRevisionLiquidacion("");
  actualizarImpactoRevisionLiquidacion();
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("agenda-modal-open");

  const saved = savedIntent;
  if (saved && String(saved.appointmentId) === settlementRevisionContext.id) {
    if (saved.newPaymentMethod === opposite) next.value = saved.newPaymentMethod;
    settlementRevisionUncertain = true;
    configurarControlesRevisionLiquidacion({ uncertain: true });
    verificarIntentoRevisionLiquidacion(saved);
  } else {
    reason.focus();
  }
}

async function enviarRevisionLiquidacion(event) {
  event.preventDefault();
  if (!settlementRevisionContext || settlementRevisionSubmitting) return;
  const saved = leerIntentoRevisionLiquidacion();
  if (settlementRevisionUncertain && saved) {
    await verificarIntentoRevisionLiquidacion(saved);
    return;
  }

  const form = event.currentTarget;
  const nextMethod = normalizarMetodoPagoRevision(document.getElementById("agendaSettlementRevisionNewMethod")?.value);
  const reason = String(document.getElementById("agendaSettlementRevisionReason")?.value || "").trim();
  const explicitlyConfirmed = document.getElementById("agendaSettlementRevisionConfirm")?.checked === true;
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }
  if (reason.length < 3 || reason.length > 300) {
    mostrarEstadoRevisionLiquidacion("Escribe un motivo de 3 a 300 caracteres.", "error");
    return;
  }
  if (!nextMethod || nextMethod === settlementRevisionContext.paymentMethod) {
    mostrarEstadoRevisionLiquidacion("El nuevo método debe ser diferente y sólo puede ser efectivo o transferencia.", "error");
    return;
  }
  if (!explicitlyConfirmed) {
    mostrarEstadoRevisionLiquidacion("Confirma que verificaste el comprobante antes de continuar.", "error");
    return;
  }

  const amountLabel = formatMonedaMXN(settlementRevisionContext.totalCobrado);
  const confirmed = window.confirm(
    `Se reclasificará ${amountLabel} de ${etiquetaMetodoPagoRevision(settlementRevisionContext.paymentMethod)} a ${etiquetaMetodoPagoRevision(nextMethod)}. El total de la venta no cambiará. ¿Autorizar la corrección?`
  );
  if (!confirmed) return;

  const intent = {
    appointmentId: settlementRevisionContext.id,
    expectedFinancialVersion: settlementRevisionContext.financialVersion,
    newPaymentMethod: nextMethod,
    idempotencyKey: crearClaveRevisionLiquidacion(),
    expiresAt: Date.now() + SETTLEMENT_REVISION_TTL_MS
  };
  guardarIntentoRevisionLiquidacion(intent);
  settlementRevisionSubmitting = true;
  configurarControlesRevisionLiquidacion({ busy: true });
  mostrarEstadoRevisionLiquidacion("Verificando y aplicando la corrección de forma atómica…", "warning");

  try {
    const known = await agendaFetch(`/admin/finance/operations/revise_settlement/${encodeURIComponent(intent.idempotencyKey)}`, { cache: "no-store" });
    if (known.status === "completed") {
      await finalizarRevisionLiquidacion();
      return;
    }
    if (["processing", "pending", "commit_unknown"].includes(known.status)) {
      settlementRevisionSubmitting = false;
      settlementRevisionUncertain = true;
      configurarControlesRevisionLiquidacion({ uncertain: true });
      mostrarEstadoRevisionLiquidacion("Ya existe una corrección pendiente o incierta con esta clave. No generes otra; verifica su estado.", "warning");
      return;
    }
    if (known.status === "failed") {
      limpiarIntentoRevisionLiquidacion();
      throw Object.assign(new Error("El intento anterior falló de forma concluyente."), { status: 400 });
    }

    const result = await agendaFetch(`/admin/finance/appointments/${encodeURIComponent(settlementRevisionContext.id)}/settlement-revision`, {
      method: "POST",
      headers: { "Idempotency-Key": intent.idempotencyKey },
      body: JSON.stringify({
        newPaymentMethod: nextMethod,
        reason,
        expectedFinancialVersion: settlementRevisionContext.financialVersion
      })
    });
    if (["pending", "processing", "commit_unknown"].includes(result.status)) {
      settlementRevisionSubmitting = false;
      settlementRevisionUncertain = true;
      configurarControlesRevisionLiquidacion({ uncertain: true });
      mostrarEstadoRevisionLiquidacion("El resultado es pendiente o incierto. No generes otra operación; verifica con la misma clave.", "warning");
      return;
    }
    await finalizarRevisionLiquidacion();
  } catch (error) {
    settlementRevisionSubmitting = false;
    const conflict = ["APPOINTMENT_VERSION_CONFLICT", "SETTLEMENT_NOT_ACTIVE", "APPOINTMENT_NOT_COMPLETED"].includes(error?.code);
    const uncertain = !error?.status || error.status >= 500 || error.status === 429;
    if (uncertain) {
      settlementRevisionUncertain = true;
      configurarControlesRevisionLiquidacion({ uncertain: true });
      mostrarEstadoRevisionLiquidacion("No fue posible confirmar el resultado. Conservamos la misma intención; verifica antes de volver a operar.", "warning");
      return;
    }
    limpiarIntentoRevisionLiquidacion();
    settlementRevisionUncertain = false;
    configurarControlesRevisionLiquidacion();
    if (conflict) {
      weeklyRevenueData = null;
      await Promise.allSettled([
        cargarCitasAgenda(),
        cargarStatsAgenda(),
        settlementRevisionContext.source === "weekly" ? cargarIngresoSemanal({ silent: true, force: true }) : Promise.resolve()
      ]);
      mostrarEstadoRevisionLiquidacion("La cita cambió antes de confirmar. Cierra esta ventana y vuelve a abrirla para usar la versión vigente.", "error");
      return;
    }
    if (error?.code === "CLOSED_FINANCIAL_PERIOD") {
      mostrarEstadoRevisionLiquidacion("Periodo financiero cerrado: por seguridad, esta versión sólo permite corregir citas de la semana en curso.", "error");
      return;
    }
    mostrarEstadoRevisionLiquidacion(error.message || "No se pudo corregir el método de pago.", "error");
  }
}

function mostrarFeedbackDetalle(mensaje) {
  const { detailFeedback } = obtenerElementosAgenda();
  if (!detailFeedback) return;

  detailFeedback.textContent = mensaje;
  detailFeedback.classList.remove("hidden");
  window.clearTimeout(mostrarFeedbackDetalle.timeoutId);
  mostrarFeedbackDetalle.timeoutId = window.setTimeout(() => {
    detailFeedback.classList.add("hidden");
  }, 1600);
}

async function reversarLiquidacionDesdeDetalle() {
  const cita = obtenerCitaDetalleActual(); if (!cita?.id) return;
  const reason = window.prompt("Motivo obligatorio del reverso contable")?.trim() || "";
  if (reason.length < 3 || !window.confirm("El reverso conservará el historial y NO registra una devolución física de dinero. ¿Continuar?")) return;
  const storageKey = "ww_financial_reverse_settlement_intent_v1"; let saved = null;
  try { saved = JSON.parse(localStorage.getItem(storageKey) || "null"); } catch {}
  if (!saved || saved.expiresAt <= Date.now() || String(saved.appointmentId) !== String(cita.id)) {
    saved = { appointmentId: String(cita.id), idempotencyKey: `reverse_settlement_${globalThis.crypto?.randomUUID?.().replaceAll("-", "") || `${Date.now()}_${Math.random().toString(36).slice(2)}`}`, expiresAt: Date.now() + 24 * 60 * 60 * 1000 };
    localStorage.setItem(storageKey, JSON.stringify(saved));
  }
  try {
    const known = await agendaFetch(`/admin/finance/operations/reverse_settlement/${encodeURIComponent(saved.idempotencyKey)}`, { cache: "no-store" });
    if (["processing", "commit_unknown"].includes(known.status)) return mostrarFeedbackDetalle("Existe un reverso pendiente o incierto; no generes otro.");
    if (known.status === "completed") { localStorage.removeItem(storageKey); cerrarModalDetalle(); await Promise.allSettled([cargarCitasAgenda(), cargarStatsAgenda()]); return; }
    if (known.status === "failed") { localStorage.removeItem(storageKey); return mostrarFeedbackDetalle("El intento anterior falló de forma concluyente. Revisa los datos antes de iniciar otro."); }
    const result = await agendaFetch(`/admin/finance/appointments/${encodeURIComponent(cita.id)}/settlement-reversal`, { method: "POST", headers: { "Idempotency-Key": saved.idempotencyKey }, body: JSON.stringify({ reason }) });
    if (["pending", "commit_unknown"].includes(result.status)) return mostrarFeedbackDetalle("Resultado incierto; conserva esta intención y no repitas con otra clave.");
    localStorage.removeItem(storageKey); cerrarModalDetalle(); await Promise.allSettled([cargarCitasAgenda(), cargarStatsAgenda()]);
  } catch (error) { mostrarFeedbackDetalle(error.message || "No fue posible reversar la liquidación."); }
}

function renderizarHistorialClienteLoading() {
  const container = document.getElementById("agendaCustomerHistory");
  if (!container) return;

  container.innerHTML = `<div class="agenda-history-loading">Cargando historial...</div>`;
}

function renderizarHistorialClienteError(mensaje = "No se pudo cargar el historial del cliente.") {
  const container = document.getElementById("agendaCustomerHistory");
  if (!container) return;

  container.innerHTML = `
    <div class="agenda-history-block">
      <div class="agenda-history-header">
        <div>
          <p class="admin-kicker">Historial del cliente</p>
          <h3>Sin historial disponible</h3>
        </div>
      </div>
      <p class="agenda-history-muted">${escapeHtml(mensaje)}</p>
    </div>
  `;
}

function renderizarHistorialCliente(data) {
  const container = document.getElementById("agendaCustomerHistory");
  if (!container) return;

  const servicios = Array.isArray(data?.serviciosPorTipo) ? data.serviciosPorTipo : [];
  const ultimasCitas = Array.isArray(data?.ultimasCitas) ? data.ultimasCitas : [];
  const mensajesRecompensa = obtenerMensajesRecompensa(data);
  const serviciosHtml = servicios.length
    ? servicios.map((servicio) => `
        <article class="agenda-history-service">
          <strong>${escapeHtml(servicio.servicioNombre || servicio.servicioTipo || servicio.servicioKey)}</strong>
          <span>${escapeHtml(servicio.completados || 0)} completados / ${escapeHtml(servicio.total || 0)} totales</span>
        </article>
      `).join("")
    : `<p class="agenda-history-muted">Aún no hay servicios suficientes para mostrar un conteo por tipo.</p>`;

  const citasHtml = ultimasCitas.length
    ? ultimasCitas.map((cita) => `
        <li class="${cita.rewardGratisAplicado ? "is-reward-free" : ""} ${Array.isArray(cita.serviciosDetalle) && cita.serviciosDetalle.length > 1 ? "has-services-detail" : ""}">
          <span>${escapeHtml(formatearFechaAgenda(cita.fecha))} ${escapeHtml(cita.hora || "")}</span>
          <strong>${cita.rewardGratisAplicado ? "🎁 " : ""}${escapeHtml(crearTextoServicioHistorial(cita))}</strong>
          ${crearDetalleServiciosHistorialHtml(cita)}
          <em>${escapeHtml(AGENDA_ESTADOS[cita.estado] || cita.estado || "-")}</em>
        </li>
      `).join("")
    : `<li class="agenda-history-empty">No hay citas anteriores registradas para este teléfono.</li>`;

  container.innerHTML = `
    <div class="agenda-history-block">
      <div class="agenda-history-header">
        <div>
          <p class="admin-kicker">Historial del cliente</p>
          <h3>${escapeHtml(data?.totalCompletados || 0)} servicios completados</h3>
        </div>
        ${data?.posibleServicioGratis ? `<span class="agenda-history-reward">Servicio gratis disponible</span>` : ""}
      </div>
      <div class="agenda-history-stats">
        <div><span>Total</span><strong>${escapeHtml(data?.totalServicios || 0)}</strong></div>
        <div><span>Completados</span><strong>${escapeHtml(data?.totalCompletados || 0)}</strong></div>
        <div><span>Cancelados</span><strong>${escapeHtml(data?.totalCancelados || 0)}</strong></div>
        <div><span>No asistió</span><strong>${escapeHtml(data?.totalNoAsistio || 0)}</strong></div>
      </div>
      <div class="agenda-history-services">
        ${serviciosHtml}
      </div>
      ${mensajesRecompensa.length ? `
        <div class="agenda-history-alert ${data?.posibleServicioGratis ? "is-eligible" : "is-progress"}">
          ${mensajesRecompensa.map((mensaje) => `<p>${escapeHtml(mensaje)}</p>`).join("")}
        </div>
      ` : `<p class="agenda-history-muted">Todavia no hay servicios completados para calcular recompensas.</p>`}
      <div class="agenda-history-latest">
        <h4>Últimas citas</h4>
        <ul>${citasHtml}</ul>
      </div>
    </div>
  `;
}

async function cargarHistorialCliente(cita) {
  if (!cita?.telefono) {
    renderizarHistorialClienteError("Esta cita no tiene teléfono para buscar historial.");
    return;
  }

  const detalleId = cita.id;
  renderizarHistorialClienteLoading();

  try {
    const params = new URLSearchParams({ telefono: cita.telefono });
    const data = await agendaFetch(`/admin/appointments/customer-history?${params.toString()}`);

    if (citaEnDetalleId !== detalleId) return;
    renderizarHistorialCliente(data);
  } catch (error) {
    if (citaEnDetalleId !== detalleId) return;
    renderizarHistorialClienteError(error.message);
  }
}

function copiarTextoFallback(texto) {
  const textarea = document.createElement("textarea");
  textarea.value = texto;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  let copiado = false;

  try {
    copiado = document.execCommand("copy");
  } catch {
    copiado = false;
  }

  textarea.remove();
  return copiado;
}

async function copiarTextoAgenda(texto, etiqueta) {
  const value = String(texto || "").trim();
  if (!value) {
    mostrarFeedbackDetalle("No hay dato para copiar.");
    return;
  }

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
    } else if (!copiarTextoFallback(value)) {
      throw new Error("No se pudo copiar");
    }
    mostrarFeedbackDetalle(`${etiqueta} copiado.`);
  } catch {
    mostrarFeedbackDetalle("No se pudo copiar automáticamente.");
  }
}

async function cambiarEstadoDesdeDetalle(estado) {
  if (!citaEnDetalleId || detalleEstadoActualizando) return;
  if (estado === "completada") {
    const cita = obtenerCitaDetalleActual();
    const { detailEstado } = obtenerElementosAgenda();
    abrirModalCompletarCita(cita, detailEstado);
    return;
  }
  const { detailEstado } = obtenerElementosAgenda();
  detalleEstadoActualizando = true;
  if (detailEstado) detailEstado.disabled = true;

  try {
    await cambiarEstadoCita(citaEnDetalleId, estado);
    const citaActualizada = citasAgenda.find((item) => item.id === citaEnDetalleId);
    if (citaActualizada) {
      renderizarDetalleCita(citaActualizada);
      cargarHistorialCliente(citaActualizada);
    }
    mostrarFeedbackDetalle("Estado actualizado.");
  } catch (error) {
    alert(error.message);
    const citaActual = citasAgenda.find((item) => item.id === citaEnDetalleId);
    if (citaActual) renderizarDetalleCita(citaActual);
  } finally {
    detalleEstadoActualizando = false;
    const elementosActuales = obtenerElementosAgenda();
    if (elementosActuales.detailEstado) elementosActuales.detailEstado.disabled = false;
  }
}

function actualizarDetalleTotalCobrado() {
  const estado = document.getElementById("agendaDetailEstado")?.value || "";
  const wrapper = document.getElementById("agendaDetailTotalCobradoWrapper");
  const input = document.getElementById("agendaDetailTotalCobrado");
  if (!wrapper || !input) return;
  wrapper.classList.toggle("hidden", estado !== "completada");
  input.required = estado === "completada";
}

async function guardarCalificacionDesdeDetalle() {
  const { detailCalificacion, detailGuardarCalificacion } = obtenerElementosAgenda();
  const cita = obtenerCitaDetalleActual();
  if (!cita || !detailCalificacion || !detailGuardarCalificacion || detailGuardarCalificacion.disabled) return;

  const calificacion = normalizarCalificacionServicio(detailCalificacion.value);
  if (detailCalificacion.value && !calificacion) {
    mostrarFeedbackDetalle("La calificación debe ser del 1 al 5.");
    return;
  }

  detailGuardarCalificacion.disabled = true;
  try {
    await agendaFetch(`/admin/appointments/${encodeURIComponent(cita.id)}`, {
      method: "PATCH",
      body: JSON.stringify({ calificacionServicio: calificacion, calificacionCliente: calificacion })
    });
    await cargarCitasAgenda();
    const citaActualizada = citasAgenda.find((item) => item.id === cita.id);
    if (citaActualizada) renderizarDetalleCita(citaActualizada);
    mostrarExitoAgenda("Calificaci\u00f3n enviada con \u00e9xito");
    mostrarFeedbackDetalle("Calificación guardada.");
  } catch (error) {
    mostrarFeedbackDetalle(error.message);
  } finally {
    const citaActual = obtenerCitaDetalleActual();
    if (citaActual?.estado === "completada") detailGuardarCalificacion.disabled = false;
  }
}

function editarDesdeDetalle() {
  const id = citaEnDetalleId;
  if (!id) return;
  cerrarModalDetalle();
  abrirModalEdicion(id);
}

function obtenerCitaDetalleActual() {
  return citasAgenda.find((item) => item.id === citaEnDetalleId) || null;
}

function construirResumenCita(cita) {
  if (!cita) return "";
  const textoMascota = cita.tipoServicio === "mascota" ? obtenerTextoMascotaCita(cita) : "";
  return [
    `Cliente: ${cita.cliente || "-"}`,
    `Telefono: ${cita.telefono || "-"}`,
    `Servicio: ${crearTextoServiciosDetalle(cita)}`,
    ...(cita.tipoServicio === "mascota" ? [`Mascota: ${textoMascota || "Sin datos"}`] : []),
    `Recompensa: ${obtenerTextoRecompensaCita(cita) || "No aplica"}`,
    `Atiende: ${formatearEmpleadosCita(cita)}`,
    `Empleados asignados: ${formatearEmpleadosCita(cita)}`,
    `Fecha y hora: ${formatearFechaAgenda(cita.fecha)} a las ${cita.hora || "-"}`,
    `Zona: ${formatearZonaServicio(cita.zona) || "-"}`,
    `Direccion: ${cita.direccion || "-"}`,
    `Estado: ${AGENDA_ESTADOS[cita.estado] || cita.estado || "-"}`,
    `Total cobrado: ${Number.isFinite(cita.totalCobrado) ? `$${cita.totalCobrado.toFixed(2)}` : "Sin cobro"}`,
    `Calificación: ${formatearEstrellasCalificacion(cita.calificacionServicio)}`,
    `Notas: ${cita.notas || "Sin notas"}`
  ].join("\n");
}

function abrirModalReward(cita) {
  const reward = rewardsPorTelefono[cita.telefono];
  const servicio = reward?.servicioTipoElegible || reward?.servicioElegible || cita.tipoServicio || cita.detalle;
  const texto = `Hola ${cita.cliente}, en Woof & Wash queremos agradecer tu preferencia. Ya acumulaste 8 servicios de ${servicio}, por lo que tienes un servicio gratis disponible. Puedes agendarlo cuando gustes.`;
  const { rewardModal, rewardText } = obtenerElementosAgenda();

  if (!rewardModal || !rewardText) return;
  rewardText.value = texto;
  rewardModal.classList.remove("hidden");
  document.body.classList.add("agenda-modal-open");
}

function cerrarModalReward() {
  const { rewardModal } = obtenerElementosAgenda();
  rewardModal?.classList.add("hidden");
  document.body.classList.remove("agenda-modal-open");
}

async function manejarAccionesLista(event) {
  const target = event.target;
  const id = target?.dataset?.id;
  const action = target?.dataset?.action;

  if (!id || !action) return;

  const cita = citasAgenda.find((item) => item.id === id);
  if (!cita) return;

  if (action === "estado") {
    if (event.type !== "change") return;

    if (target.value === "completada") {
      abrirModalCompletarCita(cita, target);
      return;
    }

    try {
      await cambiarEstadoCita(id, target.value);
    } catch (error) {
      alert(error.message);
      renderizarCitasAgenda();
    }
    return;
  }

  if (event.type !== "click") return;

  if (action === "toggle-pets") {
    event.stopPropagation();
    const panel = document.getElementById(target.getAttribute("aria-controls"));
    const expanded = target.getAttribute("aria-expanded") === "true";
    target.setAttribute("aria-expanded", String(!expanded));
    target.textContent = expanded ? "Ver más" : "Ver menos";
    panel?.classList.toggle("hidden", expanded);
    return;
  }

  if (action === "detalle") {
    abrirModalDetalle(id);
    return;
  }

  if (action === "editar") {
    abrirModalEdicion(id);
    return;
  }

  if (action === "preparar-correo") {
    abrirModalReward(cita);
    return;
  }

  if (action === "cancelar") {
    citaPendienteCancelacionId = id;
    renderizarCitasAgenda();
    return;
  }

  if (action === "mantener-cita") {
    citaPendienteCancelacionId = null;
    renderizarCitasAgenda();
    return;
  }

  if (action === "confirmar-cancelacion") {
    try {
      await agendaFetch(`/admin/appointments/${encodeURIComponent(id)}`, { method: "DELETE" });
      citaPendienteCancelacionId = null;
      await cargarCitasAgenda();
      await cargarStatsAgenda();
    } catch (error) {
      alert(error.message);
    }
  }
}

function actualizarChipsEstadoAgenda() {
  document.querySelectorAll("[data-status-filter]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.statusFilter === filtroEstadoActual);
  });
}

function aplicarFiltroEstadoAgenda(estado) {
  filtroEstadoActual = AGENDA_ESTADOS[estado] ? estado : "todos";
  citaPendienteCancelacionId = null;
  actualizarChipsEstadoAgenda();
  renderizarCitasAgenda();
}

function aplicarFiltroRapido(tipo) {
  const { filtroZona, buscador } = obtenerElementosAgenda();
  const hoy = new Date();

  if (filtroZona) filtroZona.value = "todas";
  if (buscador) buscador.value = "";
  limpiarCamposRangoAgenda();

  if (tipo === "today") {
    filtroRangoActual = { desde: obtenerFechaLocalISO(hoy), hasta: obtenerFechaLocalISO(hoy) };
    filtroEstadoActual = "todos";
  } else if (tipo === "tomorrow") {
    const manana = sumarDias(hoy, 1);
    filtroRangoActual = { desde: obtenerFechaLocalISO(manana), hasta: obtenerFechaLocalISO(manana) };
    filtroEstadoActual = "todos";
  } else if (tipo === "week") {
    filtroRangoActual = obtenerRangoSemana(hoy);
    const { filtroFechaDesde, filtroFechaHasta } = obtenerElementosAgenda();
    if (filtroFechaDesde) filtroFechaDesde.value = filtroRangoActual.desde;
    if (filtroFechaHasta) filtroFechaHasta.value = filtroRangoActual.hasta;
    mostrarAvisoRangoAgenda(`Viendo citas del ${formatearFechaAgenda(filtroRangoActual.desde)} al ${formatearFechaAgenda(filtroRangoActual.hasta)}.`, "info");
    filtroEstadoActual = "todos";
  } else if (AGENDA_ESTADOS[tipo]) {
    filtroEstadoActual = tipo;
  }

  citaPendienteCancelacionId = null;
  actualizarChipsEstadoAgenda();
  cargarCitasAgenda();
}

async function manejarFotoMascotaFormulario(event) {
  const input = event.target.closest("[data-pet-photo]");
  const remove = event.target.closest("[data-remove-pet-photo]");
  const block = event.target.closest("[data-service-block]");
  if (!block || (!input && !remove)) return;
  event.stopPropagation();
  const status = block.querySelector("[data-photo-status]");
  const preview = block.querySelector(".agenda-pet-photo-preview");
  const removeButton = block.querySelector("[data-remove-pet-photo]");
  const form = block.closest("form");
  const submitButton = form?.querySelector('button[type="submit"]');
  if (remove) {
    block.dataset.photoUrl = "";
    block.dataset.photoPublicId = "";
    preview.innerHTML = placeholderSinFotoHtml();
    removeButton?.classList.add("hidden");
    if (status) status.textContent = "Fotografía quitada. Se aplicará al guardar la cita.";
    return;
  }
  const file = input.files?.[0];
  if (!file) return;
  if (!new Set(["image/jpeg", "image/png", "image/webp"]).has(file.type)) {
    input.value = "";
    if (status) status.textContent = "Archivo no permitido. Usa JPG, PNG o WebP.";
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    input.value = "";
    if (status) status.textContent = "La imagen supera el límite de 5 MB.";
    return;
  }
  input.disabled = true;
  const alreadyUploading = Boolean(form?.querySelector('[data-photo-uploading="true"]'));
  if (submitButton && !alreadyUploading) submitButton.dataset.disabledBeforePhotoUpload = String(submitButton.disabled);
  block.dataset.photoUploading = "true";
  if (submitButton) submitButton.disabled = true;
  if (status) status.textContent = "Subiendo fotografía…";
  try {
    const response = await fetch(`${obtenerApiBaseAgenda()}/admin/appointments/photo`, {
      method: "POST", headers: { "Content-Type": file.type, Authorization: `Bearer ${obtenerTokenAgenda()}` }, body: file
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "No se pudo cargar la fotografía.");
    if (!block.isConnected) return;
    block.dataset.photoUrl = data.fotoUrl || "";
    block.dataset.photoPublicId = data.fotoPublicId || data.publicId || "";
    const image = document.createElement("img");
    image.src = data.fotoUrl;
    image.alt = `Foto de ${block.querySelector("[data-pet-name]")?.value || "vehículo"}`;
    image.addEventListener("error", () => { preview.innerHTML = placeholderSinFotoHtml(); });
    preview.replaceChildren(image);
    removeButton?.classList.remove("hidden");
    if (status) status.textContent = "Fotografía cargada.";
  } catch (error) {
    if (status) status.textContent = `No se pudo cargar la fotografía.${error.message ? ` ${error.message}` : ""} Puedes guardar la cita sin fotografía.`;
  } finally {
    delete block.dataset.photoUploading;
    input.disabled = false;
    input.value = "";
    if (submitButton && !form?.querySelector('[data-photo-uploading="true"]')) {
      submitButton.disabled = submitButton.dataset.disabledBeforePhotoUpload === "true";
      delete submitButton.dataset.disabledBeforePhotoUpload;
    }
  }
}

function formatearHoraResumen(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value || ""));
  if (!match) return "No disponible";
  const hour = Number(match[1]);
  return `${hour % 12 || 12}:${match[2]} ${hour >= 12 ? "PM" : "AM"}`;
}

function normalizarTextoResumen(value) {
  if (value && typeof value === "object") return "";
  const text = String(value ?? "").trim();
  return ["undefined", "null"].includes(text.toLowerCase()) ? "" : text;
}

function notasUnicasResumen(values = []) {
  const notes = [];
  const seen = new Set();
  (Array.isArray(values) ? values : [values]).flat().forEach((value) => {
    const text = normalizarTextoResumen(value);
    const key = text.toLocaleLowerCase("es-MX");
    if (text && !seen.has(key)) {
      seen.add(key);
      notes.push(text);
    }
  });
  return notes;
}

function formatearFechaResumenManana(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
  if (!match) return "";
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12));
  const formatted = new Intl.DateTimeFormat("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Mexico_City"
  }).format(date).replace(",", "");
  return formatted ? `${formatted.charAt(0).toUpperCase()}${formatted.slice(1)}` : "";
}

function puntoRutaResumen(appointment) {
  const address = normalizarTextoResumen(appointment?.address);
  const link = normalizarTextoResumen(appointment?.locationUrl);
  const coordinate = (value) => {
    const match = /^(-?\d{1,2}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)$/.exec(value);
    return match && Math.abs(Number(match[1])) <= 90 && Math.abs(Number(match[2])) <= 180
      ? `${Number(match[1])},${Number(match[2])}` : "";
  };
  const fromLink = (value) => {
    try {
      const url = new URL(value);
      if (url.protocol !== "https:" || !/(^|\.)google\.com$|^maps\.app\.goo\.gl$|^goo\.gl$/.test(url.hostname)) return "";
      const query = url.searchParams.get("query") || url.searchParams.get("q") || url.searchParams.get("destination");
      if (query && !/^https?:/i.test(query)) return coordinate(query) || query;
      const place = /\/maps\/place\/([^/]+)/.exec(url.pathname);
      return place ? decodeURIComponent(place[1].replace(/\+/g, " ")) : "";
    } catch { return ""; }
  };
  const explicit = fromLink(link);
  if (explicit) return explicit;
  const pasted = /https?:\/\/[^\s<>()]+/i.exec(address);
  if (pasted) {
    const parsed = fromLink(pasted[0].replace(/[.,;]+$/, ""));
    if (parsed) return parsed;
  }
  const withoutLinks = address.replace(/https?:\/\/[^\s<>()]+/gi, "").trim();
  return coordinate(withoutLinks) || (withoutLinks.length >= 8 ? withoutLinks : "");
}

function construirRutaResumen(appointments) {
  const points = appointments.map(puntoRutaResumen);
  const valid = points.filter(Boolean);
  const missing = points.length - valid.length;
  const lines = ["──────────────", "🚐 *RUTA DEL DÍA*"];
  if (valid.length) {
    const url = new URL("https://www.google.com/maps/dir/");
    url.searchParams.set("api", "1");
    if (valid.length === 1) url.searchParams.set("destination", valid[0]);
    else {
      url.searchParams.set("origin", valid[0]);
      url.searchParams.set("destination", valid[valid.length - 1]);
      if (valid.length > 2) url.searchParams.set("waypoints", valid.slice(1, -1).join("|"));
    }
    if (valid.length > 5 || url.href.length > 2048) {
      lines.push("Ruta completa no disponible en un solo enlace: supera el límite de Google Maps.");
    } else {
      lines.push(`${valid.length} ${valid.length === 1 ? "parada" : "paradas"} en orden de cita.`, url.href);
    }
  } else lines.push("Ruta no disponible: faltan ubicaciones válidas.");
  if (missing) lines.push(`⚠️ ${missing} ${missing === 1 ? "cita no pudo" : "citas no pudieron"} agregarse a la ruta por falta de ubicación.`);
  return lines.join("\n");
}

function construirResumenManana(appointments = [], summaryDate = "", isTomorrow = true) {
  const header = isTomorrow ? "🐾 *CITAS PARA MAÑANA* 🐾" : "🐾 *CITAS DEL DÍA* 🐾";
  if (!appointments.length) return `${header}\n\nNo hay citas programadas${isTomorrow ? " para mañana" : " para la fecha seleccionada"}.`;

  const dateLabel = formatearFechaResumenManana(summaryDate);
  const sortedAppointments = [...appointments].sort((left, right) => {
    const leftTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(left?.time || "")) ? left.time : "99:99";
    const rightTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(right?.time || "")) ? right.time : "99:99";
    return leftTime.localeCompare(rightTime);
  });
  const countLine = `Tenemos ${sortedAppointments.length} ${sortedAppointments.length === 1 ? "cita programada" : "citas programadas"}:`;
  const heading = [header, dateLabel ? `📅 ${dateLabel}` : "", "", countLine].join("\n");

  const appointmentBlocks = sortedAppointments.map((appointment) => {
    const pets = Array.isArray(appointment?.pets) ? appointment.pets : [];
    const vehicles = Array.isArray(appointment?.vehicles) ? appointment.vehicles : [];
    const sections = ["──────────────", `🕒 *${formatearHoraResumen(appointment?.time)}*`];
    const generalNotes = notasUnicasResumen(
      Array.isArray(appointment?.generalNotes) ? appointment.generalNotes : [appointment?.notes]
    );
    const generalKeys = new Set(generalNotes.map((note) => note.toLocaleLowerCase("es-MX")));
    const petNotes = pets.map((pet) => ({
      subject: normalizarTextoResumen(pet?.name) || "Mascota sin nombre",
      note: normalizarTextoResumen(pet?.notes)
    })).filter((item) => item.note && !generalKeys.has(item.note.toLocaleLowerCase("es-MX")));
    const vehicleNotes = vehicles.map((vehicle, index) => ({
      subject: normalizarTextoResumen(vehicle?.name) || `Vehículo ${index + 1}`,
      note: normalizarTextoResumen(vehicle?.notes)
    })).filter((item) => item.note && !generalKeys.has(item.note.toLocaleLowerCase("es-MX")));

    if (pets.length) {
      sections.push("", pets.length === 1 ? "🐶 *1 MASCOTA*" : `🐶 *MASCOTAS (${pets.length})*`);
      pets.forEach((pet) => {
        const name = normalizarTextoResumen(pet?.name) || "Mascota sin nombre";
        const details = [normalizarTextoResumen(pet?.breed), formatearEdadMascota(pet?.age)].filter(Boolean);
        sections.push(`• ${name}${details.length ? ` — ${details.join(", ")}` : ""}`);
      });
    }

    if (vehicles.length) {
      sections.push("", vehicles.length === 1 ? "🚗 *1 VEHÍCULO*" : `🚗 *VEHÍCULOS (${vehicles.length})*`);
      vehicles.forEach((vehicle, index) => {
        const name = normalizarTextoResumen(vehicle?.name) || `Vehículo ${index + 1}`;
        const type = normalizarTextoResumen(vehicle?.type);
        sections.push(`• ${name}${type && type !== name ? ` — ${type}` : ""}`);
      });
    }

    const petServices = pets.map((pet) => ({
      subject: normalizarTextoResumen(pet?.name) || "Mascota sin nombre",
      service: normalizarTextoResumen(pet?.package)
    })).filter((item) => item.service);
    const vehicleServices = vehicles.map((vehicle, index) => ({
      subject: normalizarTextoResumen(vehicle?.name) || `Vehículo ${index + 1}`,
      service: normalizarTextoResumen(vehicle?.package)
    })).filter((item) => item.service);

    if (petServices.length) {
      sections.push("", vehicles.length ? "🛁 *SERVICIOS DE MASCOTAS*" : "🛁 *SERVICIOS*");
      petServices.forEach((item) => sections.push(`• ${item.subject}: ${item.service}`));
    }
    if (vehicleServices.length) {
      sections.push("", pets.length ? "🧼 *SERVICIOS DE VEHÍCULOS*" : "🧼 *SERVICIOS*");
      vehicleServices.forEach((item) => sections.push(`• ${item.subject}: ${item.service}`));
    }

    sections.push(
      "", "👤 *CLIENTE*", normalizarTextoResumen(appointment?.clientName) || "No disponible",
      "", "📞 *CELULAR*", normalizarTextoResumen(appointment?.clientPhone) || "No disponible",
      "", "📍 *DIRECCIÓN*", normalizarTextoResumen(appointment?.address) || "No disponible",
      "", "🗺️ *UBICACIÓN*", normalizarTextoResumen(obtenerUrlUbicacionCita(appointment)) || "No disponible"
    );
    if (!generalNotes.length && !petNotes.length && !vehicleNotes.length) {
      sections.push("", "📝 *COMENTARIOS*", "Sin comentarios");
    } else {
      if (generalNotes.length) {
        sections.push("", petNotes.length || vehicleNotes.length ? "📝 *COMENTARIOS GENERALES*" : "📝 *COMENTARIOS*");
        generalNotes.forEach((note) => sections.push(`• ${note}`));
      }
      if (petNotes.length) {
        sections.push("", "📌 *INDICACIONES POR MASCOTA*");
        petNotes.forEach((item) => sections.push(`• ${item.subject}: ${item.note}`));
      }
      if (vehicleNotes.length) {
        sections.push("", "📌 *INDICACIONES POR VEHÍCULO*");
        vehicleNotes.forEach((item) => sections.push(`• ${item.subject}: ${item.note}`));
      }
    }
    return sections.join("\n");
  });

  return `${heading}\n\n${appointmentBlocks.join("\n\n")}\n\n${construirRutaResumen(sortedAppointments)}`;
}

function abrirModalResumenManana() {
  const modal = document.getElementById("agendaTomorrowModal");
  modal?.classList.remove("hidden");
  modal?.setAttribute("aria-hidden", "false");
  document.body.classList.add("agenda-modal-open");
}

function mostrarEstadoResumenManana(message) {
  const notice = document.getElementById("agendaTomorrowNotice");
  if (notice) {
    notice.textContent = message;
    notice.classList.remove("hidden");
  }
}

async function obtenerResumenManana(date) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 9000);
  try {
    return await agendaFetch(`/admin/appointments/tomorrow-summary?date=${encodeURIComponent(date)}`, { signal: controller.signal });
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function actualizarAccionesAdjuntosResumen(appointments = []) {
  const urls = appointments.flatMap((appointment) =>
    (Array.isArray(appointment.pets) ? appointment.pets : []).map((pet) => String(pet.photoUrl || "").trim())
  ).filter((value) => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  });
  fotosResumenManana = [...new Set(urls)];
  const actions = document.getElementById("agendaTomorrowPhotoActions");
  const button = document.getElementById("btnCompartirFotosManana");
  const notice = document.getElementById("agendaTomorrowPhotoNotice");
  const gallery = document.getElementById("agendaTomorrowGallery");
  actions?.classList.remove("hidden");
  if (button) {
    button.disabled = false;
    button.textContent = "Compartir fotos";
    button.classList.toggle("hidden", fotosResumenManana.length === 0);
  }
  if (notice) {
    notice.textContent = fotosResumenManana.length ? "" : "Las citas de la fecha seleccionada no tienen fotografías disponibles.";
    notice.classList.toggle("hidden", fotosResumenManana.length > 0);
  }
  if (gallery) { gallery.replaceChildren(); gallery.classList.add("hidden"); }
}

function obtenerUrlFotoResumenOptimizada(value) {
  const url = new URL(value);
  if (url.hostname.endsWith("cloudinary.com") && url.pathname.includes("/image/upload/")) {
    url.pathname = url.pathname.replace("/image/upload/", "/image/upload/c_limit,w_1200/");
  }
  return url.href;
}

function extensionSeguraFoto(blob) {
  const extensions = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
  return extensions[blob.type] || "jpg";
}

async function descargarFotoResumen(url, index) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(obtenerUrlFotoResumenOptimizada(url), { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const blob = await response.blob();
    if (!blob.type.startsWith("image/") || blob.size === 0) throw new Error("El recurso no es una imagen válida");
    if (blob.size > 15 * 1024 * 1024) throw new Error("La imagen es demasiado grande");
    return {
      file: new File([blob], `mascota-${index + 1}.${extensionSeguraFoto(blob)}`, { type: blob.type }),
      sourceUrl: obtenerUrlFotoResumenOptimizada(url)
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function mostrarAvisoFotosResumen(message) {
  const notice = document.getElementById("agendaTomorrowPhotoNotice");
  if (!notice) return;
  notice.textContent = message;
  notice.classList.toggle("hidden", !message);
}

function construirGaleriaFotosResumen(photos = []) {
  const gallery = document.getElementById("agendaTomorrowGallery");
  if (!gallery || !photos.length) return;
  urlsObjetoFotosResumen.forEach((url) => URL.revokeObjectURL(url));
  urlsObjetoFotosResumen = [];
  const cards = photos.map((photo, index) => {
    const objectUrl = URL.createObjectURL(photo.file);
    urlsObjetoFotosResumen.push(objectUrl);
    const card = document.createElement("article");
    const image = document.createElement("img");
    image.src = objectUrl;
    image.alt = `Fotografía de mascota ${index + 1}`;
    image.loading = "lazy";
    image.decoding = "async";
    const actions = document.createElement("div");
    actions.className = "agenda-photo-gallery-actions";
    const open = document.createElement("a");
    open.href = photo.sourceUrl;
    open.target = "_blank";
    open.rel = "noopener noreferrer";
    open.textContent = "Abrir foto";
    const download = document.createElement("a");
    download.href = objectUrl;
    download.download = photo.file.name;
    download.textContent = "Descargar";
    actions.append(open, download);
    card.append(image, actions);
    return card;
  });
  gallery.replaceChildren(...cards);
  gallery.classList.remove("hidden");
}

async function compartirFotosManana() {
  const button = document.getElementById("btnCompartirFotosManana");
  if (!fotosResumenManana.length) {
    mostrarAvisoFotosResumen("Las citas de la fecha seleccionada no tienen fotografías disponibles.");
    return;
  }
  if (button?.disabled) return;
  if (button) { button.disabled = true; button.textContent = "Preparando fotos…"; }
  mostrarAvisoFotosResumen("");
  try {
    const settled = await Promise.allSettled(fotosResumenManana.map(descargarFotoResumen));
    const photos = settled.filter((result) => result.status === "fulfilled").map((result) => result.value);
    const files = photos.map((photo) => photo.file);
    if (!files.length) {
      mostrarAvisoFotosResumen("No se pudo preparar ninguna fotografía. Puedes cerrar este aviso e intentarlo de nuevo.");
      return;
    }
    let canShareFiles = false;
    try {
      canShareFiles = Boolean(navigator.share && navigator.canShare?.({ files }));
    } catch {
      canShareFiles = false;
    }
    if (canShareFiles) {
      try {
        await navigator.share({ files });
      } catch (error) {
        if (error?.name === "AbortError") return;
        construirGaleriaFotosResumen(photos);
        mostrarAvisoFotosResumen("No se pudo abrir el menú para compartir. Puedes abrir o descargar las fotos aquí.");
      }
    } else {
      construirGaleriaFotosResumen(photos);
      const failedCount = settled.length - photos.length;
      mostrarAvisoFotosResumen(failedCount
        ? `Se prepararon ${photos.length} fotos; ${failedCount} no se pudieron cargar.`
        : "Tu navegador no permite compartir archivos directamente. Puedes abrir o descargar las fotos aquí.");
    }
  } finally {
    if (button) { button.disabled = false; button.textContent = "Compartir fotos"; }
  }
}

async function handleResumenMananaClick(event) {
  event.preventDefault();
  event.stopPropagation();
  resumenFechaTrigger = event.currentTarget || document.activeElement;
  const modal = document.getElementById("agendaSummaryDateModal");
  const input = document.getElementById("agendaSummaryDate");
  const status = document.getElementById("agendaSummaryDateStatus");
  if (input) input.value = sumarDiasCivilesAgenda(obtenerFechaMexicoAgenda(), 1);
  if (status) status.textContent = "";
  modal?.classList.remove("hidden");
  modal?.setAttribute("aria-hidden", "false");
  document.body.classList.add("agenda-modal-open");
  input?.focus();
}

async function generarResumenFecha(event) {
  event.preventDefault();
  const input = document.getElementById("agendaSummaryDate");
  const selectedDate = input?.value || "";
  const selectorStatus = document.getElementById("agendaSummaryDateStatus");
  if (!esFechaCivilValidaAgenda(selectedDate)) {
    if (selectorStatus) selectorStatus.textContent = "Selecciona una fecha válida.";
    input?.focus();
    return;
  }
  if (resumenMananaEnProceso) return;
  resumenMananaEnProceso = true;
  const trigger = document.getElementById("btnGenerarResumenFecha");
  const textArea = document.getElementById("agendaTomorrowText");
  const meta = document.getElementById("agendaTomorrowMeta");
  const actionButtons = [document.getElementById("btnCopiarResumenManana"), document.getElementById("btnWhatsAppResumenManana")];
  if (trigger) { trigger.disabled = true; trigger.textContent = "Generando…"; }
  document.getElementById("agendaSummaryDateModal")?.classList.add("hidden");
  document.getElementById("agendaSummaryDateModal")?.setAttribute("aria-hidden", "true");
  abrirModalResumenManana();
  mostrarEstadoResumenManana("Generando resumen…");
  if (meta) meta.textContent = formatearFechaAgenda(selectedDate);
  if (textArea) textArea.value = "";
  document.getElementById("agendaTomorrowPhotoActions")?.classList.add("hidden");
  document.getElementById("agendaTomorrowGallery")?.classList.add("hidden");
  actionButtons.forEach((button) => { if (button) button.disabled = true; });
  try {
    const data = await obtenerResumenManana(selectedDate);
    const appointments = Array.isArray(data.appointments) ? data.appointments : [];
    const tomorrow = sumarDiasCivilesAgenda(obtenerFechaMexicoAgenda(), 1);
    const text = construirResumenManana(appointments, data.date, data.date === tomorrow);
    actualizarAccionesAdjuntosResumen(appointments);
    if (meta) meta.textContent = `${formatearFechaAgenda(data.date)} - ${appointments.length} ${appointments.length === 1 ? "cita" : "citas"}`;
    if (textArea) textArea.value = text;
    actionButtons.forEach((button) => { if (button) button.disabled = false; });
    const notice = document.getElementById("agendaTomorrowNotice");
    if (notice) { notice.textContent = ""; notice.classList.add("hidden"); }
  } catch (error) {
    console.error("[RESUMEN] Error al generar resumen", error);
    mostrarEstadoResumenManana("No pudimos generar el resumen. Intenta nuevamente.");
  } finally {
    resumenMananaEnProceso = false;
    if (trigger) { trigger.disabled = false; trigger.textContent = "Generar resumen"; }
  }
}

async function configurarAgenda() {
  const elementos = obtenerElementosAgenda();
  configurarWeeklyRevenue();
  configurarCalendarioAgenda();
  await cargarConfigZonasAgenda();
  poblarSelectZonasAgenda();
  const hoy = obtenerFechaLocalISO();
  const rangoGuardado = leerRangoAgendaStorage();

  if (rangoGuardado) {
    filtroRangoActual = rangoGuardado;
    if (elementos.filtroFechaDesde) elementos.filtroFechaDesde.value = rangoGuardado.desde;
    if (elementos.filtroFechaHasta) elementos.filtroFechaHasta.value = rangoGuardado.hasta;
    mostrarAvisoRangoAgenda(
      `Último rango guardado: ${formatearFechaAgenda(rangoGuardado.desde)} a ${formatearFechaAgenda(rangoGuardado.hasta)}.`,
      "info"
    );
    // mantener modo rango si existe
    setModoRango(rangoGuardado.desde, rangoGuardado.hasta);
  }

  if (elementos.fechaCita) elementos.fechaCita.value = hoy;
  if (!rangoGuardado) {
    limpiarAvisoRangoAgenda();
    // por defecto al refrescar mostrar Hoy
    setModoHoy();
  }

  [elementos.filtroFechaDesde, elementos.filtroFechaHasta].forEach((input) => {
    input?.addEventListener("change", () => {
      if (!aplicarRangoFechasAgenda()) return;
      cargarCitasAgenda();
    });
  });
  // nuevo control: ver día y hoy
  elementos.btnHoy?.addEventListener("click", () => {
    setModoHoy();
    // recargar citas y limpiar filtros visuales
    limpiarCamposRangoAgenda();
    const elems = obtenerElementosAgenda();
    if (elems.filtroVerDia) elems.filtroVerDia.value = "";
    cargarCitasAgenda();
  });
  elementos.filtroVerDia?.addEventListener("change", (ev) => {
    const val = ev.target?.value || "";
    if (!val) {
      setModoHoy();
    } else {
      setModoDia(val);
    }
    cargarCitasAgenda();
  });
  elementos.buscador?.addEventListener("input", () => {
    citaPendienteCancelacionId = null;
    renderizarCitasAgenda();
  });
  elementos.filtroZona?.addEventListener("change", renderizarCitasAgenda);
  [elementos.clienteTelefono, elementos.editClienteTelefono].forEach((input) => {
    input?.addEventListener("input", () => {
      input.value = obtenerDigitosTelefono(input.value);
      input.setCustomValidity("");
    });
  });
  elementos.clienteTelefono?.addEventListener("input", () => {
    lookupClienteTelefono = "";
    selectedCustomerProfileId = "";
    selectedAddressId = "";
    rewardClienteActual = null;
    mascotasPersistentesCliente = [];
    autosPersistentesCliente = [];
    mostrarAvisoLookupCliente("");
    mostrarAvisoProgresoRecompensa(null);
    actualizarPanelAplicarRecompensa();
    programarLookupCliente();
  });
  [elementos.clienteTelefonoPais, elementos.editClienteTelefonoPais].forEach((select) => {
    select?.addEventListener("change", () => {
      const input = select.id === "editClienteTelefonoPais" ? elementos.editClienteTelefono : elementos.clienteTelefono;
      input?.setCustomValidity("");
    });
  });
  elementos.clienteTelefonoPais?.addEventListener("change", () => {
    lookupClienteTelefono = "";
    selectedCustomerProfileId = "";
    selectedAddressId = "";
    rewardClienteActual = null;
    mascotasPersistentesCliente = [];
    autosPersistentesCliente = [];
    mascotasHistoricasCliente = [];
    autosHistoricosCliente = [];
    renderizarSelectorClientesCoincidentes([]);
    renderizarSelectorDirecciones([]);
    mostrarAvisoLookupCliente("");
    mostrarAvisoProgresoRecompensa(null);
    actualizarPanelAplicarRecompensa();
    programarLookupCliente();
  });
  elementos.fechaCita?.addEventListener("change", () => {
    actualizarZonaFormulario();
    actualizarDisponibilidadCrear();
  });
  elementos.tipoServicio?.addEventListener("change", () => {
    limpiarFotosBloquesFormulario("");
    actualizarCamposMascotaFormulario("", { limpiarSiAuto: true });
    actualizarCatalogoFormulario();
    actualizarPanelAplicarRecompensa();
    actualizarDisponibilidadCrear();
  });
  elementos.serviciosCantidad?.addEventListener("change", () => {
    renderizarBloquesServicios("");
    actualizarDisponibilidadCrear();
  });
  elementos.serviciosDetalleContainer?.addEventListener("change", (event) => {
    const bloque = event.target.closest("[data-service-block]");
    if (!bloque) return;
    if (event.target.matches("[data-service-type]")) {
      renderizarBloquesServicios("", obtenerServiciosDesdeBloques(""));
      actualizarDisponibilidadCrear();
      return;
    }
    aplicarMascotaPersistenteSeleccionada(event.target);
    sincronizarServicioPrincipalDesdeBloques("");
    actualizarDuracionFormulario("");
    actualizarDisponibilidadCrear();
  });
  elementos.serviciosDetalleContainer?.addEventListener("click", (event) => {
    const card = event.target.closest("[data-link-item]");
    if (!card) return;
    aplicarRegistroDisponibleSeleccionado(card);
  });
  elementos.duracionBloqueada?.addEventListener("input", () => {
    duracionBloqueadaManualCrear = true;
  });
  elementos.duracionBloqueada?.addEventListener("change", actualizarDisponibilidadCrear);
  configurarInputMontoCobrado(document.getElementById("editTotalCobrado"));
  configurarInputMontoCobrado(document.getElementById("agendaDetailTotalCobrado"));
  configurarInputMontoCobrado(document.getElementById("agendaCompleteTotalCobrado"));
  elementos.rewardGratisAplicado?.addEventListener("change", actualizarPanelAplicarRecompensa);
  elementos.btnUsarServicioGratis?.addEventListener("click", () => {
    if (!elementos.rewardGratisAplicado || elementos.rewardGratisAplicado.disabled) return;
    elementos.rewardGratisAplicado.checked = true;
    actualizarPanelAplicarRecompensa();
  });
  elementos.editRewardGratisAplicado?.addEventListener("change", () => {
    elementos.editRewardApplyPanel?.classList.toggle("is-active", elementos.editRewardGratisAplicado.checked);
  });
  elementos.servicioPaquete?.addEventListener("change", actualizarDisponibilidadCrear);
  elementos.editTipoServicio?.addEventListener("change", () => {
    servicioEdicionActualizado = true;
    limpiarFotosBloquesFormulario("edit");
    actualizarCamposMascotaFormulario("edit", { limpiarSiAuto: true });
    actualizarCatalogoEdicion();
    actualizarDisponibilidadEdicion();
  });
  elementos.editServiciosCantidad?.addEventListener("change", () => {
    servicioEdicionActualizado = true;
    renderizarBloquesServicios("edit");
    actualizarDisponibilidadEdicion();
  });
  elementos.editServiciosDetalleContainer?.addEventListener("change", (event) => {
    const bloque = event.target.closest("[data-service-block]");
    if (!bloque) return;
    aplicarMascotaPersistenteSeleccionada(event.target);
    servicioEdicionActualizado = true;
    sincronizarServicioPrincipalDesdeBloques("edit");
    actualizarDuracionFormulario("edit");
    actualizarDisponibilidadEdicion();
  });
  elementos.editServiciosDetalleContainer?.addEventListener("click", (event) => {
    const card = event.target.closest("[data-link-item]");
    if (!card) return;
    aplicarRegistroDisponibleSeleccionado(card);
    servicioEdicionActualizado = true;
  });
  elementos.editServiciosDetalleContainer?.addEventListener("input", (event) => {
    if (event.target.closest("[data-service-block]")) servicioEdicionActualizado = true;
  });
  elementos.serviciosDetalleContainer?.addEventListener("click", manejarFotoMascotaFormulario);
  elementos.serviciosDetalleContainer?.addEventListener("change", manejarFotoMascotaFormulario);
  elementos.editServiciosDetalleContainer?.addEventListener("click", manejarFotoMascotaFormulario);
  elementos.editServiciosDetalleContainer?.addEventListener("change", manejarFotoMascotaFormulario);
  document.getElementById("agendaCustomerCandidate")?.addEventListener("change", (event) => {
    if (event.target.value) buscarYAutollenarClientePorTelefono(event.target.value);
  });
  document.getElementById("agendaAddressCandidate")?.addEventListener("change", (event) => {
    const address = direccionesClienteActual[Number(event.target.value)];
    if (!address) return;
    aplicarDireccionCliente(address);
  });
  document.getElementById("agendaAddressCards")?.addEventListener("click", (event) => {
    const card = event.target.closest("[data-address-index]");
    if (!card) return;
    const index = Number(card.dataset.addressIndex);
    const address = direccionesClienteActual[index];
    if (!address) return;
    const select = document.getElementById("agendaAddressCandidate");
    if (select) select.value = String(index);
    aplicarDireccionCliente(address);
  });
  document.getElementById("guardarDomicilio")?.addEventListener("change", (event) => {
    if (event.target.checked) document.getElementById("domicilioOcasional").checked = false;
  });
  document.getElementById("domicilioOcasional")?.addEventListener("change", (event) => {
    if (event.target.checked) {
      document.getElementById("guardarDomicilio").checked = false;
      document.getElementById("domicilioId").value = "";
      selectedAddressId = "";
      renderizarSelectorDirecciones(direccionesClienteActual);
    }
  });
  document.querySelectorAll("[data-mode-picker]").forEach((picker) => {
    picker.addEventListener("click", (event) => {
      const button = event.target.closest("[data-mode]");
      if (!button) return;
      const edit = picker.dataset.modePicker === "edit";
      const select = document.getElementById(edit ? "editTipoServicio" : "tipoServicio");
      if (!select || select.value === button.dataset.mode) return;
      const captured = obtenerServiciosDesdeBloques(edit ? "edit" : "");
      if (captured.some((service) => service.mascotaNombre || service.vehiculoNombre || service.clientItemId)
        && !window.confirm("Cambiar la modalidad puede retirar campos incompatibles. ¿Deseas continuar?")) return;
      select.value = button.dataset.mode;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
  });
  elementos.editDuracionBloqueada?.addEventListener("input", () => {
    duracionBloqueadaManualEditar = true;
  });
  elementos.editDuracionBloqueada?.addEventListener("change", () => actualizarDisponibilidadEdicion());
  elementos.editServicioCategoria?.addEventListener("change", () => {
    servicioEdicionActualizado = true;
  });
  elementos.editServicioPaquete?.addEventListener("change", () => {
    servicioEdicionActualizado = true;
    actualizarDisponibilidadEdicion();
  });
  elementos.form?.addEventListener("submit", crearCitaDesdeFormulario);
  elementos.lista?.addEventListener("change", manejarAccionesLista);
  elementos.lista?.addEventListener("click", manejarAccionesLista);
  elementos.lista?.addEventListener("click", manejarClickComportamiento);
  elementos.lista?.addEventListener("error", (event) => {
    const image = event.target.closest?.(".agenda-pet-thumb img");
    if (!image) return;
    const shell = image.closest(".agenda-pet-thumb");
    if (shell) shell.innerHTML = placeholderSinFotoHtml();
  }, true);
  elementos.editForm?.addEventListener("submit", guardarEdicionCita);
  const summaryButton = document.getElementById("btnResumenManana");
  if (summaryButton && summaryButton.dataset.listenerBound !== "true") {
    summaryButton.addEventListener("click", handleResumenMananaClick);
    summaryButton.dataset.listenerBound = "true";
  }
  const cerrarSelectorResumen = ({ restoreFocus = true } = {}) => {
    const modal = document.getElementById("agendaSummaryDateModal");
    modal?.classList.add("hidden");
    modal?.setAttribute("aria-hidden", "true");
    document.body.classList.remove("agenda-modal-open");
    if (restoreFocus) resumenFechaTrigger?.focus?.();
  };
  document.getElementById("agendaSummaryDateForm")?.addEventListener("submit", generarResumenFecha);
  document.getElementById("btnCerrarSelectorResumen")?.addEventListener("click", () => cerrarSelectorResumen());
  document.getElementById("btnCancelarSelectorResumen")?.addEventListener("click", () => cerrarSelectorResumen());
  document.getElementById("agendaSummaryDateModal")?.addEventListener("click", (event) => {
    if (event.target.id === "agendaSummaryDateModal") cerrarSelectorResumen();
  });
  const sharePhotosButton = document.getElementById("btnCompartirFotosManana");
  if (sharePhotosButton && sharePhotosButton.dataset.listenerBound !== "true") {
    sharePhotosButton.addEventListener("click", compartirFotosManana);
    sharePhotosButton.dataset.listenerBound = "true";
  }
  const cerrarResumen = () => {
    const modal = document.getElementById("agendaTomorrowModal");
    modal?.classList.add("hidden");
    modal?.setAttribute("aria-hidden", "true");
    document.body.classList.remove("agenda-modal-open");
    resumenFechaTrigger?.focus?.();
  };
  document.getElementById("btnCerrarResumenManana")?.addEventListener("click", cerrarResumen);
  document.getElementById("agendaTomorrowModal")?.addEventListener("click", (event) => { if (event.target.id === "agendaTomorrowModal") cerrarResumen(); });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const selector = document.getElementById("agendaSummaryDateModal");
    const summary = document.getElementById("agendaTomorrowModal");
    if (selector && !selector.classList.contains("hidden")) { event.preventDefault(); cerrarSelectorResumen(); }
    else if (summary && !summary.classList.contains("hidden")) { event.preventDefault(); cerrarResumen(); }
  });
  document.getElementById("btnCopiarResumenManana")?.addEventListener("click", () => copiarTextoAgenda(document.getElementById("agendaTomorrowText")?.value, "Resumen"));
  document.getElementById("btnWhatsAppResumenManana")?.addEventListener("click", () => {
    const text = document.getElementById("agendaTomorrowText")?.value || "";
    if (!text) return alert("No hay citas para compartir.");
    const popup = window.open(`https://wa.me/${WOOF_WASH_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    if (!popup) alert("WhatsApp no pudo abrirse. Revisa los permisos de ventanas emergentes.");
  });

  document.querySelectorAll("[data-quick-filter]").forEach((button) => {
    button.addEventListener("click", () => aplicarFiltroRapido(button.dataset.quickFilter));
  });
  document.querySelectorAll("[data-status-filter]").forEach((button) => {
    button.addEventListener("click", () => aplicarFiltroEstadoAgenda(button.dataset.statusFilter));
  });

  document.getElementById("editFechaCita")?.addEventListener("change", () => {
    actualizarZonaEdicion();
    actualizarDisponibilidadEdicion();
  });
  document.getElementById("editEstadoCita")?.addEventListener("change", actualizarCalificacionEdicion);
  document.getElementById("btnCerrarEditModal")?.addEventListener("click", cerrarModalEdicion);
  document.getElementById("btnCancelarEdicionCita")?.addEventListener("click", cerrarModalEdicion);
  elementos.modal?.addEventListener("click", (event) => {
    if (event.target === elementos.modal) cerrarModalEdicion();
  });

  document.getElementById("btnCerrarDetailModal")?.addEventListener("click", cerrarModalDetalle);
  document.getElementById("btnCerrarDetailModalFooter")?.addEventListener("click", cerrarModalDetalle);
  elementos.detailModal?.addEventListener("click", (event) => {
    if (event.target === elementos.detailModal) cerrarModalDetalle();
  });
  elementos.detailEstado?.addEventListener("change", (event) => {
    actualizarDetalleTotalCobrado();
    cambiarEstadoDesdeDetalle(event.target.value);
  });
  elementos.detailGuardarCalificacion?.addEventListener("click", guardarCalificacionDesdeDetalle);
  elementos.detailContent?.addEventListener("submit", manejarComportamientoDetalle);
  elementos.detailContent?.addEventListener("click", manejarClickComportamiento);
  document.getElementById("agendaBehaviorForm")?.addEventListener("submit", manejarComportamientoDetalle);
  document.getElementById("agendaBehaviorModal")?.addEventListener("click", (event) => {
    if (event.target.id === "agendaBehaviorModal") cerrarModalComportamiento();
    else if (event.target.closest?.("[data-behavior-cancel]")) manejarClickComportamiento(event);
  });
  elementos.detailEditar?.addEventListener("click", editarDesdeDetalle);
  document.getElementById("btnDetailReviseSettlement")?.addEventListener("click", () => {
    const cita = obtenerCitaDetalleActual();
    if (cita) abrirCorreccionMetodoPago({ ...cita, source: "detail" });
  });
  document.getElementById("btnDetailReverseSettlement")?.addEventListener("click", reversarLiquidacionDesdeDetalle);
  document.getElementById("agendaSettlementRevisionForm")?.addEventListener("submit", enviarRevisionLiquidacion);
  document.getElementById("agendaSettlementRevisionNewMethod")?.addEventListener("change", actualizarImpactoRevisionLiquidacion);
  document.getElementById("btnCerrarSettlementRevisionModal")?.addEventListener("click", () => cerrarCorreccionMetodoPago());
  document.getElementById("btnCancelSettlementRevision")?.addEventListener("click", () => cerrarCorreccionMetodoPago());
  document.getElementById("agendaSettlementRevisionModal")?.addEventListener("click", (event) => {
    if (event.target.id === "agendaSettlementRevisionModal") cerrarCorreccionMetodoPago();
  });
  elementos.detailCopiarResumen?.addEventListener("click", () => {
    const cita = obtenerCitaDetalleActual();
    copiarTextoAgenda(construirResumenCita(cita), "Resumen");
  });
  elementos.detailCopiarTelefono?.addEventListener("click", () => {
    const cita = obtenerCitaDetalleActual();
    copiarTextoAgenda(cita?.telefono, "Teléfono");
  });
  elementos.detailCopiarDireccion?.addEventListener("click", () => {
    const cita = obtenerCitaDetalleActual();
    copiarTextoAgenda(cita?.direccion, "Dirección");
  });

  elementos.completeForm?.addEventListener("submit", confirmarCompletarCita);
  document.getElementById("agendaPaymentChoices")?.addEventListener("click", (event) => seleccionarModoPagoCompletar(event.target.closest?.("[data-payment-mode]")?.dataset.paymentMode));
  document.getElementById("agendaCompleteGiftRemainder")?.addEventListener("click", (event) => seleccionarDiferenciaGiftCard(event.target.closest?.("[data-gift-remainder]")?.dataset.giftRemainder));
  document.getElementById("agendaCompleteGiftQuote")?.addEventListener("click", consultarGiftCardCompletar);
  document.getElementById("agendaCompleteTotalCobrado")?.addEventListener("input", () => {
    if (completePaymentMode === "gift_card") limpiarCotizacionGiftCard("El total cambió. Consulta nuevamente el saldo.");
    renderDesgloseCompletar();
  });
  document.getElementById("agendaCompleteCash")?.addEventListener("input", renderDesgloseCompletar);
  document.getElementById("agendaCompleteGiftCode")?.addEventListener("input", () => {
    if (completeGiftQuote) limpiarCotizacionGiftCard("El código cambió. Consulta nuevamente el saldo.");
    renderDesgloseCompletar();
  });
  document.getElementById("btnCerrarCompleteModal")?.addEventListener("click", () => cerrarModalCompletarCita());
  document.getElementById("btnCancelarCompleteCita")?.addEventListener("click", () => cerrarModalCompletarCita());
  elementos.completeModal?.addEventListener("click", (event) => {
    if (event.target === elementos.completeModal) cerrarModalCompletarCita();
  });

  document.getElementById("btnCerrarRewardModal")?.addEventListener("click", cerrarModalReward);
  document.getElementById("btnCerrarRewardModalFooter")?.addEventListener("click", cerrarModalReward);
  document.getElementById("btnCopiarRewardText")?.addEventListener("click", async () => {
    const text = document.getElementById("agendaRewardText")?.value || "";
    await navigator.clipboard?.writeText(text);
  });
  elementos.rewardModal?.addEventListener("click", (event) => {
    if (event.target === elementos.rewardModal) cerrarModalReward();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const revisionModal = document.getElementById("agendaSettlementRevisionModal");
    if (revisionModal && !revisionModal.classList.contains("hidden")) {
      event.preventDefault();
      cerrarCorreccionMetodoPago();
      return;
    }
    if (citaPendienteCompletar) cerrarModalCompletarCita();
    if (citaEnDetalleId) cerrarModalDetalle();
  });

  actualizarCatalogoFormulario();
  actualizarCamposMascotaFormulario("", { limpiarSiAuto: false });
  actualizarChipsEstadoAgenda();
  actualizarZonaFormulario();
  cargarEmpleadosAgenda();
  actualizarDisponibilidadCrear();
  cargarCitasAgenda();
  cargarStatsAgenda();
}

document.addEventListener("DOMContentLoaded", async () => {
  const autorizado = await protegerAgendaAdmin();
  if (!autorizado) return;
  await configurarAgenda();
});

window.obtenerZonaPorFecha = obtenerZonaPorFecha;


