import { compararFechas, fechaHoyISO, periodoContieneFecha, validarFechaISO } from './fechas.js';

export const mensajesPagos = Object.freeze({
  vencimientoAnterior: 'La fecha de vencimiento no puede ser anterior a la fecha del pago o cobro.',
  periodoCerrado: 'El periodo está cerrado y no permite registrar ni modificar movimientos.',
  tipoInvalido: 'El tipo de movimiento debe ser pago o cobro.',
  fechaInvalida: 'La fecha del pago o cobro no es válida.',
  vencimientoInvalido: 'La fecha de vencimiento no es válida.',
  montoInvalido: 'El monto debe ser un entero positivo en centavos.',
  cuentaRequerida: 'Selecciona una cuenta contable.',
  cuentaInvalida: 'La cuenta contable seleccionada no existe o está inactiva.',
  terceroRequerido: 'Selecciona el tercero del pago o cobro.',
  entidadTipoInvalida: 'El tipo de tercero no es válido.',
  metodoInvalido: 'El método de pago o cobro no es válido.',
  periodoInexistente: 'No existe un periodo que contenga la fecha del pago o cobro.',
  numeroDuplicado: 'El número de pago o cobro ya está registrado.',
  pagoInexistente: 'No se encontró el pago o cobro indicado.'
});

const TIPOS = Object.freeze(['pago', 'cobro']);
const METODOS = Object.freeze(['efectivo', 'cheque', 'transferencia', 'otro']);
const ENTIDADES_TIPO = Object.freeze(['cliente', 'proveedor', 'otro']);

function texto(valor) {
  return String(valor ?? '').trim();
}

function leerCentavos(datos) {
  const valor = datos.montoCentavos ?? datos.monto ?? datos.amount ?? datos.importeCentavos;
  if (typeof valor === 'string' && /^-?\d+$/.test(valor.trim())) return Number(valor.trim());
  return valor;
}

export function montoCentavosDe(pago) {
  const datos = pago && typeof pago === 'object' ? pago : {};
  const centavos = leerCentavos(datos);
  return Number.isSafeInteger(centavos) ? centavos : 0;
}

export function fechaPagoDe(pago) {
  const datos = pago && typeof pago === 'object' ? pago : {};
  return texto(datos.fecha ?? datos.date);
}

export function fechaVencimientoDe(pago) {
  const datos = pago && typeof pago === 'object' ? pago : {};
  return texto(datos.vencimiento ?? datos.fechaVencimiento);
}

export function estadoPersistidoDe(pago) {
  const datos = pago && typeof pago === 'object' ? pago : {};
  const estado = texto(datos.estado ?? datos.status).toLowerCase();
  if (estado === 'cancelado' || estado === 'anulado' || datos.anulado === true) return 'anulado';
  if (estado === 'aplicado' || estado === 'pagado') return 'pagado';
  return 'pendiente';
}

export function validarPeriodoEditable(pago, periodos = []) {
  if (!Array.isArray(periodos) || periodos.length === 0) return '';
  const fecha = fechaPagoDe(pago);
  if (!validarFechaISO(fecha)) return '';
  const periodo = periodos.find((item) => periodoContieneFecha(item, fecha));
  if (periodo && texto(periodo.estado).toLowerCase() === 'cerrado') return mensajesPagos.periodoCerrado;
  return '';
}

function cuentaValida(cuentaId, cuentas) {
  if (!Array.isArray(cuentas)) return false;
  return cuentas.some((cuenta) => texto(cuenta?.id) === cuentaId && cuenta?.activa !== false);
}

function periodosDeFechas(fechas, periodos, errores) {
  if (!Array.isArray(periodos) || periodos.length === 0) return;
  const referencias = [...new Set(fechas.filter(validarFechaISO))];
  for (const fecha of referencias) {
    const periodo = periodos.find((item) => periodoContieneFecha(item, fecha));
    if (!periodo) errores.periodo = mensajesPagos.periodoInexistente;
    else if (texto(periodo.estado).toLowerCase() === 'cerrado') errores.periodo = mensajesPagos.periodoCerrado;
  }
}

export function validarPago(pago, cuentas = [], periodos = [], fechaActual = fechaHoyISO()) {
  const datos = pago && typeof pago === 'object' ? pago : {};
  const errores = {};
  const tipo = texto(datos.tipo);
  const fecha = fechaPagoDe(datos);
  const vencimiento = fechaVencimientoDe(datos);
  const centavos = leerCentavos(datos);
  const cuentaId = texto(datos.cuentaId ?? datos.cuenta_id ?? datos.accountId);
  const entidadId = texto(datos.entidadId ?? datos.entidad_id ?? datos.entityId);
  const entidadTipo = texto(datos.entidadTipo ?? datos.tipoEntidad);
  const metodo = texto(datos.metodo ?? datos.method);

  if (!TIPOS.includes(tipo)) errores.tipo = mensajesPagos.tipoInvalido;
  if (!validarFechaISO(fecha)) errores.fecha = mensajesPagos.fechaInvalida;
  if (!validarFechaISO(vencimiento)) errores.vencimiento = mensajesPagos.vencimientoInvalido;
  else if (validarFechaISO(fecha) && compararFechas(vencimiento, fecha) < 0) {
    errores.vencimiento = mensajesPagos.vencimientoAnterior;
  }
  if (!Number.isSafeInteger(centavos) || centavos <= 0) errores.montoCentavos = mensajesPagos.montoInvalido;
  if (cuentaId === '') errores.cuentaId = mensajesPagos.cuentaRequerida;
  else if (!cuentaValida(cuentaId, cuentas)) errores.cuentaId = mensajesPagos.cuentaInvalida;
  if (entidadId === '') errores.entidadId = mensajesPagos.terceroRequerido;
  if (entidadTipo !== '' && !ENTIDADES_TIPO.includes(entidadTipo)) {
    errores.entidadTipo = mensajesPagos.entidadTipoInvalida;
  }
  if (metodo !== '' && !METODOS.includes(metodo)) errores.metodo = mensajesPagos.metodoInvalido;

  periodosDeFechas([fecha, fechaHoyISO(fechaActual)], periodos, errores);

  return { valido: Object.keys(errores).length === 0, errores };
}
