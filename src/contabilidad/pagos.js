import { CLAVES, cargarColeccion, guardarColeccion } from './almacenamiento.js';
import { aCentavos } from './dinero.js';
import { compararFechas, fechaHoyISO } from './fechas.js';
import { statusLifecycle } from '../module-config.js';
import { validarPago } from './validaciones.js';

export { validarPago };

function marcaTiempo() {
  return `${fechaHoyISO()}T00:00:00.000Z`;
}

function texto(valor) {
  return String(valor ?? '').trim();
}

function copiar(registro) {
  return { ...registro };
}

function normalizar(valor) {
  return texto(valor)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function lanzarErrores(errores) {
  const mensajes = Object.values(errores);
  if (mensajes.length) throw new Error(mensajes.join(' '));
}

function tipoDe(datos) {
  const tipo = texto(datos?.tipo).toLowerCase();
  return tipo === 'cobro' ? 'cobro' : 'pago';
}

function serieDe(datos, tipo) {
  const serie = texto(datos?.series ?? datos?.serie).toUpperCase();
  return serie || (tipo === 'cobro' ? 'COB' : 'PAG');
}

function estadoVisible(pago, fechaActual) {
  const estado = texto(pago?.status ?? pago?.estado);
  if (estado === 'anulado') return 'anulado';
  if (estado === 'pagado') return 'pagado';
  const vencimiento = pago?.fechaVencimiento ?? pago?.vencimiento;
  if (vencimiento && compararFechas(vencimiento, fechaActual) < 0) return 'vencido';
  return 'pendiente';
}

function centavosSeguros(valor) {
  try {
    return aCentavos(valor);
  } catch {
    return null;
  }
}

export function obtenerPagos() {
  return cargarColeccion(CLAVES.pagos, []).map(copiar);
}

export function obtenerPago(id) {
  return obtenerPagos().find((pago) => pago.id === id) || null;
}

export function numerarPago(tipo = 'pago') {
  const tipoNormalizado = texto(tipo).toLowerCase();
  const serie = tipoNormalizado === 'cobro' || tipoNormalizado === 'cob' ? 'COB' : 'PAG';
  return obtenerPagos()
    .filter((pago) => texto(pago.series ?? pago.serie).toUpperCase() === serie)
    .reduce((maximo, pago) => Math.max(maximo, Number(pago.folio) || 0), 0) + 1;
}

function siguienteId(pagos, folio, tipo) {
  const base = `pag-${folio}-${tipo === 'cobro' ? 'C' : 'P'}`;
  let candidato = base;
  let sufijo = 1;
  while (pagos.some((pago) => pago?.id === candidato)) {
    candidato = `${base}-${sufijo}`;
    sufijo += 1;
  }
  return candidato;
}

export function crearPago(datos = {}) {
  const pagos = obtenerPagos();
  const entidades = cargarColeccion(CLAVES.entidades, []);
  const periodos = cargarColeccion(CLAVES.periodos, []);
  const tipo = tipoDe(datos);
  const serie = serieDe(datos, tipo);
  const folio = datos.folio ?? numerarPago(tipo);
  const entidadId = datos.entity_id ?? datos.entidadId ?? null;
  const referencias = entidades.length
    ? entidades
    : (entidadId ? [{ id: entidadId, entity_id: entidadId }] : []);
  const registro = {
    ...datos,
    id: datos.id || siguienteId(pagos, folio, tipo),
    numero: texto(datos.numero) || `${serie}-${folio}`,
    series: serie,
    folio,
    tipo,
    date: datos.date ?? datos.fecha ?? null,
    fechaVencimiento: datos.fechaVencimiento ?? datos.vencimiento ?? null,
    entity_id: entidadId,
    asiento_id: datos.asiento_id ?? datos.asientoId ?? null,
    amount: aCentavos(datos.amount ?? datos.monto),
    currency: texto(datos.currency ?? datos.moneda) || 'CLP',
    method: texto(datos.method ?? datos.metodo) || 'transferencia',
    status: texto(datos.status ?? datos.estado) || 'pendiente',
    notes: texto(datos.notes ?? datos.notas),
    createdAt: datos.createdAt || marcaTiempo(),
    updatedAt: marcaTiempo()
  };
  const validacion = validarPago(registro, referencias, periodos);
  lanzarErrores(validacion.errores);
  guardarColeccion(CLAVES.pagos, [...pagos, registro]);
  return copiar(registro);
}

export function actualizarPago(id, cambios = {}) {
  const pagos = obtenerPagos();
  const indice = pagos.findIndex((pago) => pago.id === id);
  if (indice < 0) throw new Error('No se encontró el pago o cobro.');
  const actual = pagos[indice];
  const entidades = cargarColeccion(CLAVES.entidades, []);
  const periodos = cargarColeccion(CLAVES.periodos, []);
  const fusion = { ...actual, ...cambios };
  const importeEnviado = Object.prototype.hasOwnProperty.call(cambios, 'amount')
    || Object.prototype.hasOwnProperty.call(cambios, 'monto');
  const tipo = tipoDe(fusion);
  const serie = serieDe(fusion, tipo);
  const entidadId = fusion.entity_id ?? fusion.entidadId ?? null;
  const referencias = entidades.length
    ? entidades
    : (entidadId ? [{ id: entidadId, entity_id: entidadId }] : []);
  const actualizado = {
    ...fusion,
    id,
    numero: texto(fusion.numero) || `${serie}-${fusion.folio}`,
    series: serie,
    folio: fusion.folio ?? actual.folio,
    tipo,
    date: fusion.date ?? fusion.fecha ?? null,
    fechaVencimiento: fusion.fechaVencimiento ?? fusion.vencimiento ?? null,
    entity_id: entidadId,
    asiento_id: fusion.asiento_id ?? fusion.asientoId ?? null,
    amount: importeEnviado ? aCentavos(cambios.amount ?? cambios.monto) : actual.amount,
    currency: texto(fusion.currency ?? fusion.moneda) || 'CLP',
    method: texto(fusion.method ?? fusion.metodo) || 'transferencia',
    status: texto(fusion.status ?? fusion.estado) || 'pendiente',
    notes: texto(fusion.notes ?? fusion.notas),
    createdAt: actual.createdAt || marcaTiempo(),
    updatedAt: marcaTiempo()
  };
  const validacion = validarPago(actualizado, referencias, periodos);
  lanzarErrores(validacion.errores);
  const copia = [...pagos];
  copia[indice] = actualizado;
  guardarColeccion(CLAVES.pagos, copia);
  return copiar(actualizado);
}

export function cambiarEstadoPago(id, estado) {
  const pago = obtenerPago(id);
  if (!pago) throw new Error('No se encontró el pago o cobro.');
  const nuevoEstado = texto(estado);
  if (!statusLifecycle.pago.includes(nuevoEstado)) {
    throw new Error('El estado del pago o cobro no es válido.');
  }
  if (pago.status === 'anulado' && nuevoEstado === 'anulado') {
    throw new Error('El pago o cobro ya está anulado.');
  }
  return actualizarPago(id, { status: nuevoEstado });
}

export function eliminarPago(id) {
  const pagos = obtenerPagos();
  const pago = pagos.find((registro) => registro.id === id);
  if (!pago) throw new Error('No se encontró el pago o cobro.');
  if (pago.status !== 'pendiente') {
    throw new Error('Los pagos confirmados no se eliminan; se anulan.');
  }
  guardarColeccion(CLAVES.pagos, pagos.filter((registro) => registro.id !== id));
  return copiar(pago);
}

export function filtrarPagos(filtros = {}, fechaActual = fechaHoyISO()) {
  const criterios = filtros || {};
  const desde = criterios.fechaDesde ?? criterios.desde ?? null;
  const hasta = criterios.fechaHasta ?? criterios.hasta ?? null;
  const montoDesde = centavosSeguros(criterios.montoDesde ?? criterios.montoMin);
  const montoHasta = centavosSeguros(criterios.montoHasta ?? criterios.montoMax);
  const estado = texto(criterios.estado ?? criterios.estadoPago) || 'todos';
  const tipo = texto(criterios.tipoPago ?? criterios.tipo);
  const entidadId = texto(criterios.entidadId);
  const asientoId = texto(criterios.asientoId);
  const textoBusqueda = normalizar(criterios.texto ?? criterios.busqueda);
  const cuentaId = texto(criterios.cuentaId);

  let lineasRelevantes = [];
  if (cuentaId) {
    lineasRelevantes = cargarColeccion(CLAVES.lineas, []).filter((linea) => (
      (linea?.cuenta_id ?? linea?.idCuenta) === cuentaId
    ));
  }

  return obtenerPagos().filter((pago) => {
    const fecha = pago.date ?? pago.fecha;
    if (desde && (!fecha || compararFechas(fecha, desde) < 0)) return false;
    if (hasta && (!fecha || compararFechas(fecha, hasta) > 0)) return false;
    if (montoDesde !== null && pago.amount < montoDesde) return false;
    if (montoHasta !== null && pago.amount > montoHasta) return false;
    if (estado !== 'todos' && estadoVisible(pago, fechaActual) !== estado) return false;
    if (tipo && texto(pago.tipo).toLowerCase() !== tipo.toLowerCase()) return false;
    if (entidadId && (pago.entity_id ?? pago.entidadId) !== entidadId) return false;
    if (asientoId && (pago.asiento_id ?? pago.asientoId) !== asientoId) return false;
    if (cuentaId) {
      const ids = lineasRelevantes
        .filter((linea) => linea?.asiento_id === (pago.asiento_id ?? pago.asientoId))
        .map((linea) => linea.asiento_id);
      if (!ids.length) return false;
    }
    if (textoBusqueda) {
      const contenido = normalizar([
        pago.numero,
        pago.method ?? pago.metodo,
        pago.notes ?? pago.notas,
        pago.concept ?? pago.concepto,
        pago.tipo
      ].join(' '));
      if (!contenido.includes(textoBusqueda)) return false;
    }
    return true;
  });
}
