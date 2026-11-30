import { aCentavos } from './dinero.js';
import { compararFechas, esFechaISO, fechaHoyISO } from './fechas.js';

function texto(valor) {
  return String(valor ?? '').trim();
}

function normalizar(valor) {
  return texto(valor)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function centavosSeguros(valor) {
  if (valor === undefined || valor === null || valor === '') return null;
  try {
    return aCentavos(valor);
  } catch {
    return null;
  }
}

function fechaDe(movimiento) {
  return movimiento?.date ?? movimiento?.fecha ?? null;
}

function montoDe(movimiento) {
  const valor = movimiento?.amount ?? movimiento?.monto ?? movimiento?.total ?? movimiento?.totalDebit;
  return Number.isInteger(valor) ? valor : 0;
}

function estadoDe(movimiento, fechaActual) {
  const estado = texto(movimiento?.status ?? movimiento?.estado);
  if (estado === 'anulado' || estado === 'pagado' || estado === 'cancelado' || estado === 'aprobado') return estado;
  const vencimiento = movimiento?.fechaVencimiento ?? movimiento?.vencimiento;
  if (estado === 'pendiente' || estado === 'borrador') {
    if (vencimiento && compararFechas(vencimiento, fechaActual) < 0) return 'vencido';
    return estado;
  }
  return estado || 'pendiente';
}

export function normalizarFiltros(filtros = {}) {
  const criterios = filtros || {};
  const errores = {};
  const fechaDesde = criterios.fechaDesde ?? criterios.desde ?? null;
  const fechaHasta = criterios.fechaHasta ?? criterios.hasta ?? null;
  const montoDesde = centavosSeguros(criterios.montoDesde ?? criterios.montoMin);
  const montoHasta = centavosSeguros(criterios.montoHasta ?? criterios.montoMax);

  if (fechaDesde && !esFechaISO(fechaDesde)) errores.fechaDesde = 'La fecha desde no es válida.';
  if (fechaHasta && !esFechaISO(fechaHasta)) errores.fechaHasta = 'La fecha hasta no es válida.';
  if (criterios.montoDesde !== undefined && criterios.montoDesde !== null && montoDesde === null) {
    errores.montoDesde = 'El importe mínimo no es válido.';
  }
  if (criterios.montoHasta !== undefined && criterios.montoHasta !== null && montoHasta === null) {
    errores.montoHasta = 'El importe máximo no es válido.';
  }
  if (!errores.fechaDesde && !errores.fechaHasta && fechaDesde && fechaHasta
    && compararFechas(fechaHasta, fechaDesde) < 0) {
    errores.rangoFechas = 'La fecha hasta no puede ser anterior a la fecha desde.';
  }
  if (montoDesde !== null && montoHasta !== null && montoHasta < montoDesde) {
    errores.rangoMontos = 'El importe máximo no puede ser menor que el mínimo.';
  }

  const fechasValidas = !errores.fechaDesde && !errores.fechaHasta && !errores.rangoFechas;
  const montosValidos = !errores.montoDesde && !errores.montoHasta && !errores.rangoMontos;
  return {
    fechaDesde: fechasValidas ? fechaDesde : null,
    fechaHasta: fechasValidas ? fechaHasta : null,
    cuentaId: texto(criterios.cuentaId),
    montoDesde: montosValidos ? montoDesde : null,
    montoHasta: montosValidos ? montoHasta : null,
    estado: texto(criterios.estado) || 'todos',
    texto: texto(criterios.texto ?? criterios.busqueda),
    tipoPago: texto(criterios.tipoPago ?? criterios.tipo),
    entidadId: texto(criterios.entidadId),
    asientoId: texto(criterios.asientoId),
    fechaActual: criterios.fechaActual || fechaHoyISO(),
    errores
  };
}

export function aplicarBusquedaTexto(movimientos = [], textoBusqueda = '') {
  const termino = normalizar(textoBusqueda);
  if (!termino) return (movimientos || []).slice();
  return (movimientos || []).filter((movimiento) => {
    const campos = [
      movimiento?.numero,
      movimiento?.folio,
      movimiento?.concept,
      movimiento?.concepto,
      movimiento?.glosa,
      movimiento?.name,
      movimiento?.nombre,
      movimiento?.code,
      movimiento?.codigo,
      movimiento?.type,
      movimiento?.tipo,
      movimiento?.method,
      movimiento?.metodo,
      movimiento?.notes,
      movimiento?.notas,
      movimiento?.serie,
      movimiento?.series,
      movimiento?.id
    ];
    return normalizar(campos.join(' ')).includes(termino);
  });
}

export function filtrarMovimientos(movimientos = [], filtros = {}) {
  const criterios = normalizarFiltros(filtros);
  return aplicarBusquedaTexto(movimientos, criterios.texto).filter((movimiento) => {
    const fecha = fechaDe(movimiento);
    if (criterios.fechaDesde && (!fecha || compararFechas(fecha, criterios.fechaDesde) < 0)) return false;
    if (criterios.fechaHasta && (!fecha || compararFechas(fecha, criterios.fechaHasta) > 0)) return false;
    if (criterios.montoDesde !== null && montoDe(movimiento) < criterios.montoDesde) return false;
    if (criterios.montoHasta !== null && montoDe(movimiento) > criterios.montoHasta) return false;
    if (criterios.estado !== 'todos' && estadoDe(movimiento, criterios.fechaActual) !== criterios.estado) return false;
    if (criterios.cuentaId && !(
      (movimiento?.cuenta_id ?? movimiento?.idCuenta) === criterios.cuentaId
      || (movimiento?.lineas || []).some((linea) => (
        (linea?.cuenta_id ?? linea?.idCuenta) === criterios.cuentaId
      ))
    )) return false;
    if (criterios.tipoPago && texto(movimiento?.tipo).toLowerCase() !== criterios.tipoPago.toLowerCase()) return false;
    if (criterios.entidadId && (movimiento?.entity_id ?? movimiento?.entidadId) !== criterios.entidadId) return false;
    if (criterios.asientoId && (movimiento?.asiento_id ?? movimiento?.asientoId) !== criterios.asientoId) return false;
    return true;
  });
}
