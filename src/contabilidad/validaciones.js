import { aCentavos, sumarCentavos } from './dinero.js';
import { compararFechas, esFechaValida, fechaHoyISO } from './fechas.js';

export { validarAcceso } from './validaciones-acceso.js';
export {
  formatearRUT,
  formatearRUTVisible,
  normalizarRUT,
  validarFormatoRUT
} from './usuarios.js';
export {
  aCentavos,
  centavosAUnidades,
  formatearCLP,
  formatearCLPCompacto,
  sumarCentavos,
  validarImporte
} from './dinero.js';
export {
  compararFechas,
  convertirFechaVisible,
  esFechaValida,
  fechaHoyISO,
  finMes,
  formatearFecha,
  formatearFechaHora,
  inicioMes
} from './fechas.js';

const TIPOS_CUENTA = ['activo', 'pasivo', 'patrimonio', 'ingreso', 'gasto'];
const ESTADOS_CUENTA = ['activo', 'activa', 'inactivo', 'inactiva'];
const ESTADOS_ASIENTO = ['borrador', 'aprobado', 'cancelado', 'anulado'];
const ESTADOS_PAGO = ['pendiente', 'vencido', 'pagado', 'anulado'];
const ESTADOS_PERIODO = ['abierto', 'cerrado'];
const TIPOS_PAGO = ['pago', 'cobro'];

function texto(valor) {
  return String(valor ?? '').trim();
}

function centavosSeguros(valor) {
  if (typeof valor === 'number' && Number.isInteger(valor)) return valor;
  try {
    const centavos = aCentavos(valor);
    return Number.isFinite(centavos) ? centavos : null;
  } catch {
    return null;
  }
}

function buscarCuenta(cuentas, id) {
  return (cuentas || []).find((cuenta) => (
    cuenta?.id === id || cuenta?.codigo === id || cuenta?.code === id
  )) ?? null;
}

function esHoja(cuenta, cuentas) {
  if (!cuenta) return false;
  if (cuenta.isLeaf === false || cuenta.esHoja === false) return false;
  return !(cuentas || []).some((otra) => otra?.parent_id === cuenta.id || otra?.padreId === cuenta.id);
}

function tieneCiclo(cuentas, cuenta, idExcluido) {
  const visitados = new Set([idExcluido]);
  let actual = cuenta;
  while (actual?.parent_id || actual?.padreId) {
    const padreId = actual.parent_id || actual.padreId;
    if (visitados.has(padreId)) return true;
    visitados.add(padreId);
    actual = buscarCuenta(cuentas, padreId);
    if (!actual) return false;
  }
  return false;
}

function lineaCuentaId(linea) {
  return linea?.cuentaId ?? linea?.cuenta_id ?? linea?.idCuenta ?? linea?.cuenta ?? null;
}

function lineaDebe(linea) {
  return centavosSeguros(linea?.debe ?? linea?.debit ?? linea?.debito ?? 0) ?? 0;
}

function lineaHaber(linea) {
  return centavosSeguros(linea?.haber ?? linea?.credit ?? linea?.credito ?? 0) ?? 0;
}

function estadoPeriodo(periodo) {
  return periodo?.status ?? periodo?.estado ?? null;
}

function periodoContieneFecha(periodo, fecha) {
  if (!periodo || estadoPeriodo(periodo) !== 'abierto') return false;
  const inicio = periodo.startDate ?? periodo.fechaInicio;
  const fin = periodo.endDate ?? periodo.fechaFin;
  return Boolean(inicio && fin && compararFechas(fecha, inicio) >= 0 && compararFechas(fecha, fin) <= 0);
}

function periodoParaFecha(fecha, periodos) {
  return (periodos || []).find((periodo) => periodoContieneFecha(periodo, fecha)) ?? null;
}

export function validarFechaEnPeriodoAbierto(fecha, periodos = [], fechaActual = fechaHoyISO()) {
  if (!esFechaValida(fecha)) return false;
  if (compararFechas(fecha, fechaActual) > 0) return false;
  return Boolean(periodoParaFecha(fecha, periodos));
}

export function validarCuenta(datos = {}, cuentas = []) {
  const errores = {};
  const codigo = texto(datos.code ?? datos.codigo);
  const nombre = texto(datos.name ?? datos.nombre);
  const tipo = texto(datos.type ?? datos.tipo);
  const id = datos.id ?? null;

  if (!codigo) errores.codigo = 'El código de la cuenta es obligatorio.';
  if (!nombre) errores.nombre = 'El nombre de la cuenta es obligatorio.';
  if (!TIPOS_CUENTA.includes(tipo)) errores.tipo = 'El tipo de cuenta no es válido.';
  if (texto(datos.description ?? datos.descripcion).length > 500) {
    errores.descripcion = 'La descripción no puede superar los 500 caracteres.';
  }

  const duplicada = (cuentas || []).some((cuenta) => {
    const otroCodigo = texto(cuenta?.code ?? cuenta?.codigo);
    return otroCodigo === codigo && cuenta?.id !== id;
  });
  if (codigo && duplicada) errores.codigo = 'El código de la cuenta ya existe en el plan.';

  const padreId = datos.parent_id ?? datos.padreId ?? null;
  if (padreId) {
    const padre = buscarCuenta(cuentas, padreId);
    if (!padre) errores.padre = 'La cuenta padre no existe.';
    else if (tieneCiclo(cuentas, { ...datos, id }, id)) errores.padre = 'La jerarquía de cuentas no puede formar ciclos.';
  }

  const estado = texto(datos.status ?? datos.estado) || 'activo';
  if (!ESTADOS_CUENTA.includes(estado)) errores.estado = 'El estado de la cuenta no es válido.';

  return { valido: Object.keys(errores).length === 0, errores };
}

export function validarAsiento(datos = {}, lineas = [], cuentas = [], periodos = [], fechaActual = fechaHoyISO()) {
  const errores = {};
  const fecha = datos.date ?? datos.fecha ?? null;
  const periodoId = datos.period_id ?? datos.periodoId ?? null;
  const concepto = texto(datos.concept ?? datos.concepto ?? datos.glosa ?? datos.descripcion);
  const serie = texto(datos.series ?? datos.serie);
  const folio = datos.folio;

  if (!concepto) errores.concepto = 'La glosa del asiento es obligatoria.';
  if (folio !== undefined && folio !== null && (!Number.isInteger(Number(folio)) || Number(folio) <= 0)) {
    errores.folio = 'El folio debe ser un entero positivo.';
  }
  if (serie && !/^[A-Za-z]{1,6}$/.test(serie)) errores.serie = 'La serie del asiento no es válida.';

  if (!esFechaValida(fecha)) {
    errores.fecha = 'La fecha del asiento no es válida.';
  } else {
    if (compararFechas(fecha, fechaActual) > 0) errores.fecha = 'No se pueden registrar asientos con fecha futura.';
    const periodo = periodoId ? (periodos || []).find((item) => item?.id === periodoId) : periodoParaFecha(fecha, periodos);
    if (!periodo) errores.periodo = 'El asiento debe pertenecer a un periodo existente.';
    else if (!periodoContieneFecha({ ...periodo, status: 'abierto' }, fecha)) {
      errores.periodo = 'El periodo está cerrado o la fecha no está dentro de sus límites.';
    }
    if (periodoId && !validarFechaEnPeriodoAbierto(fecha, periodos, fechaActual)) {
      errores.periodo = 'La fecha debe caer dentro de un periodo abierto.';
    }
  }

  const estado = texto(datos.status ?? datos.estado) || 'borrador';
  if (!ESTADOS_ASIENTO.includes(estado)) errores.estado = 'El estado del asiento no es válido.';

  const listaLineas = lineas || [];
  if (listaLineas.length < 2) {
    errores.lineas = 'El asiento debe tener al menos dos líneas.';
  }

  const importesDebe = [];
  const importesHaber = [];
  const cuentasInvalidas = [];
  const lineasInvalidas = [];

  listaLineas.forEach((linea) => {
    const debe = lineaDebe(linea);
    const haber = lineaHaber(linea);
    importesDebe.push(debe);
    importesHaber.push(haber);
    if ((debe > 0) === (haber > 0)) lineasInvalidas.push(linea);
    if (debe < 0 || haber < 0) lineasInvalidas.push(linea);
    const cuenta = buscarCuenta(cuentas, lineaCuentaId(linea));
    const inactiva = cuenta?.status === 'inactiva' || cuenta?.estado === 'inactiva'
      || cuenta?.status === 'inactivo' || cuenta?.estado === 'inactivo';
    if (!esHoja(cuenta, cuentas) || inactiva) cuentasInvalidas.push(linea);
  });

  const totalDebe = sumarCentavos(importesDebe);
  const totalHaber = sumarCentavos(importesHaber);
  if (lineasInvalidas.length) {
    errores.lineas = 'Cada línea debe registrar débito o crédito, nunca ambos ni ninguno.';
  }
  if (cuentasInvalidas.length) {
    errores.cuentas = 'Todas las líneas deben referenciar cuentas hoja activas y existentes.';
  }
  if (totalDebe <= 0 || totalDebe !== totalHaber) {
    errores.totales = 'Los débitos y créditos deben ser iguales y mayores que cero.';
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

export function validarPago(datos = {}, entidades = [], periodos = [], fechaActual = fechaHoyISO()) {
  const errores = {};
  const fecha = datos.date ?? datos.fecha ?? null;
  const vencimiento = datos.fechaVencimiento ?? datos.vencimiento ?? null;
  const entidadId = datos.entity_id ?? datos.entidadId ?? null;
  const monto = centavosSeguros(datos.amount ?? datos.monto);
  const tipo = texto(datos.tipo) || 'pago';
  const estado = texto(datos.status ?? datos.estado) || 'pendiente';
  const periodoId = datos.period_id ?? datos.periodoId ?? null;
  const folio = datos.folio;

  if (folio !== undefined && folio !== null && (!Number.isInteger(Number(folio)) || Number(folio) <= 0)) {
    errores.folio = 'El folio debe ser un entero positivo.';
  }
  if (!esFechaValida(fecha)) errores.fecha = 'La fecha del pago o cobro no es válida.';
  if (!esFechaValida(vencimiento)) {
    errores.vencimiento = 'La fecha de vencimiento no es válida.';
  } else if (esFechaValida(fecha) && compararFechas(vencimiento, fecha) < 0) {
    errores.vencimiento = 'La fecha de vencimiento no puede ser anterior a la fecha del pago o cobro.';
  }
  if (monto === null || monto <= 0 || !Number.isInteger(monto)) {
    errores.monto = 'El importe debe ser un entero positivo en centavos.';
  }
  if (!TIPOS_PAGO.includes(tipo)) errores.tipo = 'El tipo de movimiento debe ser pago o cobro.';
  if (!ESTADOS_PAGO.includes(estado)) errores.estado = 'El estado del pago o cobro no es válido.';
  if (entidadId && (entidades || []).length) {
    const existe = entidades.some((entidad) => entidad?.entity_id === entidadId || entidad?.id === entidadId);
    if (!existe) errores.entidad = 'El tercero seleccionado no existe.';
  } else if (!entidadId) {
    errores.entidad = 'El tercero es obligatorio.';
  }
  if (periodoId && (periodos || []).length) {
    const periodo = periodos.find((item) => item?.id === periodoId);
    if (!periodo) errores.periodo = 'El periodo seleccionado no existe.';
    else if (esFechaValida(fecha) && !periodoContieneFecha(periodo, fecha)) {
      errores.periodo = 'La fecha debe pertenecer a un periodo abierto.';
    }
  }
  if (!esFechaValida(fechaActual)) errores.fechaActual = 'La fecha de referencia no es válida.';

  return { valido: Object.keys(errores).length === 0, errores };
}

export function validarPeriodo(datos = {}, periodos = []) {
  const errores = {};
  const nombre = texto(datos.name ?? datos.nombre);
  const inicio = datos.startDate ?? datos.fechaInicio ?? null;
  const fin = datos.endDate ?? datos.fechaFin ?? null;
  const estado = texto(datos.status ?? datos.estado) || 'abierto';
  const id = datos.id ?? null;

  if (!nombre) errores.nombre = 'El nombre del periodo es obligatorio.';
  if (!esFechaValida(inicio)) errores.fechaInicio = 'La fecha de inicio no es válida.';
  if (!esFechaValida(fin)) errores.fechaFin = 'La fecha de fin no es válida.';
  if (esFechaValida(inicio) && esFechaValida(fin) && compararFechas(fin, inicio) < 0) {
    errores.fechaFin = 'La fecha de fin no puede ser anterior a la fecha de inicio.';
  }
  if (!ESTADOS_PERIODO.includes(estado)) errores.estado = 'El estado del periodo no es válido.';

  const duplicado = (periodos || []).some((periodo) => {
    const otroNombre = texto(periodo?.name ?? periodo?.nombre);
    return otroNombre === nombre && periodo?.id !== id;
  });
  if (nombre && duplicado) errores.nombre = 'Ya existe un periodo con ese nombre.';

  if (esFechaValida(inicio) && esFechaValida(fin)) {
    const solapado = (periodos || []).some((periodo) => {
      if (periodo?.id === id) return false;
      const otroInicio = periodo?.startDate ?? periodo?.fechaInicio;
      const otroFin = periodo?.endDate ?? periodo?.fechaFin;
      if (!esFechaValida(otroInicio) || !esFechaValida(otroFin)) return false;
      return compararFechas(inicio, otroFin) <= 0 && compararFechas(fin, otroInicio) >= 0;
    });
    if (solapado) errores.rango = 'El rango del periodo se solapa con otro periodo existente.';
  }

  if (estado === 'cerrado' && esFechaValida(inicio)) {
    const anteriorAbierto = (periodos || []).some((periodo) => {
      if (periodo?.id === id || estadoPeriodo(periodo) !== 'abierto') return false;
      const otroFin = periodo?.endDate ?? periodo?.fechaFin;
      return esFechaValida(otroFin) && compararFechas(otroFin, inicio) < 0;
    });
    if (anteriorAbierto) errores.estado = 'No se puede cerrar un periodo mientras haya periodos anteriores abiertos.';
  }

  return { valido: Object.keys(errores).length === 0, errores };
}
