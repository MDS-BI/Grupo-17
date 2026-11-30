import { formatearCLP, sumarCentavos } from './dinero.js';
import { compararFechas, convertirFechaVisible, esFechaValida, fechaHoyISO } from './fechas.js';
import { calcularEstadoPago } from './resumen-pagos.js';

function texto(valor) {
  return String(valor ?? '').trim();
}

function normalizar(valor) {
  return texto(valor)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function centavos(valor) {
  if (typeof valor === 'number' && Number.isInteger(valor)) return valor;
  const numero = Number(valor);
  return Number.isInteger(numero) ? numero : 0;
}

function fechaFiltro(valor) {
  if (valor === null || valor === undefined || texto(valor) === '') return null;
  return convertirFechaVisible(valor) || null;
}

function periodoFiltrable(registro) {
  return texto(registro?.periodoId ?? registro?.period_id ?? registro?.periodo);
}

function estadoFiltrable(registro) {
  return texto(registro?.estado ?? registro?.status).toLowerCase();
}

function tipoFiltrable(registro) {
  return texto(registro?.tipo ?? registro?.type ?? registro?.tipoPago).toLowerCase();
}

function totalAsiento(registro) {
  return centavos(registro?.totalDebe ?? registro?.totalDebit ?? registro?.debe ?? registro?.monto ?? 0);
}

function totalPago(registro) {
  return centavos(registro?.monto ?? registro?.amount ?? 0);
}

function totalCuenta(registro) {
  return centavos(registro?.saldoCentavos ?? registro?.saldo ?? registro?.monto ?? 0);
}

function construirResultado(registros, errores, total) {
  return {
    registros,
    errores,
    totalCentavos: total,
    sinResultados: Object.keys(errores).length === 0 && registros.length === 0
  };
}

export function validarFiltro(filtro = {}) {
  const errores = {};
  const desdeTexto = filtro?.fechaDesde ?? filtro?.desde ?? null;
  const hastaTexto = filtro?.fechaHasta ?? filtro?.hasta ?? null;
  const desde = fechaFiltro(desdeTexto);
  const hasta = fechaFiltro(hastaTexto);

  if (desdeTexto !== null && texto(desdeTexto) !== '' && !desde) {
    errores.fechaDesde = 'La fecha desde no es válida.';
  }
  if (hastaTexto !== null && texto(hastaTexto) !== '' && !hasta) {
    errores.fechaHasta = 'La fecha hasta no es válida.';
  }
  if (desde && hasta && compararFechas(desde, hasta) > 0) {
    errores.rango = 'La fecha desde no puede ser posterior a la fecha hasta.';
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

export function limpiarFiltros() {
  return {
    texto: '',
    tipo: '',
    tipoPago: '',
    estado: '',
    periodo: '',
    fechaDesde: null,
    fechaHasta: null,
    desde: null,
    hasta: null
  };
}

export function filtrarCuentas(cuentas = [], filtro = {}) {
  const original = Array.isArray(cuentas) ? cuentas : [];
  const validacion = validarFiltro(filtro);
  const totalOriginal = sumarCentavos(original.map(totalCuenta));
  if (!validacion.valido) return construirResultado([...original], validacion.errores, totalOriginal);

  const textoFiltro = normalizar(filtro?.texto ?? filtro?.busqueda);
  const tipo = texto(filtro?.tipo ?? filtro?.type).toLowerCase();
  const estado = texto(filtro?.estado ?? filtro?.status).toLowerCase();
  const registros = original.filter((cuenta) => {
    const coincideTexto = !textoFiltro
      || normalizar(cuenta?.codigo ?? cuenta?.code ?? cuenta?.numero).includes(textoFiltro)
      || normalizar(cuenta?.nombre ?? cuenta?.name).includes(textoFiltro);
    return coincideTexto
      && (!tipo || tipoFiltrable({ ...cuenta, tipo: cuenta?.tipo ?? cuenta?.type }) === tipo)
      && (!estado || estadoFiltrable(cuenta) === estado);
  });
  return construirResultado(registros, {}, sumarCentavos(registros.map(totalCuenta)));
}

export function filtrarPeriodos(periodos = [], filtro = {}) {
  const original = Array.isArray(periodos) ? periodos : [];
  const validacion = validarFiltro(filtro);
  if (!validacion.valido) return construirResultado([...original], validacion.errores, 0);
  const textoFiltro = normalizar(filtro?.texto ?? filtro?.busqueda);
  const estado = texto(filtro?.estado ?? filtro?.status).toLowerCase();
  const registros = original.filter((periodo) => (
    (!textoFiltro || normalizar(periodo?.nombre ?? periodo?.name ?? periodo?.periodo).includes(textoFiltro))
    && (!estado || estadoFiltrable(periodo) === estado)
  ));
  return construirResultado(registros, {}, 0);
}

export function filtrarAsientosDetallado(asientos = [], filtro = {}) {
  const original = Array.isArray(asientos) ? asientos : [];
  const validacion = validarFiltro(filtro);
  const totalOriginal = sumarCentavos(original.map(totalAsiento));
  if (!validacion.valido) return construirResultado([...original], validacion.errores, totalOriginal);

  const textoFiltro = normalizar(filtro?.texto ?? filtro?.busqueda);
  const estado = texto(filtro?.estado ?? filtro?.status).toLowerCase();
  const periodo = texto(filtro?.periodo ?? filtro?.period_id);
  const desde = fechaFiltro(filtro?.fechaDesde ?? filtro?.desde);
  const hasta = fechaFiltro(filtro?.fechaHasta ?? filtro?.hasta);
  const registros = original.filter((asiento) => {
    const numero = texto(asiento?.numero ?? asiento?.numeroAsiento);
    const serie = texto(asiento?.serie ?? asiento?.series);
    const folio = texto(asiento?.folio);
    const numeroCompleto = `${serie}-${folio}`;
    const coincideTexto = !textoFiltro
      || normalizar(numero).includes(textoFiltro)
      || normalizar(numeroCompleto).includes(textoFiltro)
      || normalizar(asiento?.concepto ?? asiento?.descripcion ?? asiento?.glosa).includes(textoFiltro);
    const fecha = asiento?.fecha ?? asiento?.date ?? null;
    return coincideTexto
      && (!estado || estadoFiltrable(asiento) === estado)
      && (!periodo || periodoFiltrable(asiento) === periodo)
      && (!desde || (fecha && compararFechas(fecha, desde) >= 0))
      && (!hasta || (fecha && compararFechas(fecha, hasta) <= 0));
  });
  return construirResultado(registros, {}, sumarCentavos(registros.map(totalAsiento)));
}

function nombreTercero(pago, entidades) {
  const id = pago?.entidadId ?? pago?.entity_id ?? pago?.entidad_id ?? null;
  const entidad = id
    ? (entidades || []).find((item) => (
      item?.id === id || item?.entity_id === id || item?.entidadId === id
    )) ?? null
    : null;
  return texto(entidad?.nombre ?? entidad?.name ?? pago?.tercero ?? pago?.entityName);
}

export function filtrarPagosDetallado(pagos = [], entidades = [], filtro = {}, fechaActual = fechaHoyISO()) {
  const original = Array.isArray(pagos) ? pagos : [];
  const validacion = validarFiltro(filtro);
  const totalOriginal = sumarCentavos(original.map(totalPago));
  if (!validacion.valido) return construirResultado([...original], validacion.errores, totalOriginal);

  const textoFiltro = normalizar(filtro?.texto ?? filtro?.busqueda);
  const tipo = texto(filtro?.tipoPago ?? filtro?.tipo ?? filtro?.type).toLowerCase();
  const estado = texto(filtro?.estado ?? filtro?.status).toLowerCase();
  const desde = fechaFiltro(filtro?.fechaDesde ?? filtro?.desde);
  const hasta = fechaFiltro(filtro?.fechaHasta ?? filtro?.hasta);
  const registros = original.filter((pago) => {
    const coincideTexto = !textoFiltro
      || normalizar(pago?.numero ?? pago?.numeroPago).includes(textoFiltro)
      || normalizar(nombreTercero(pago, entidades)).includes(textoFiltro)
      || normalizar(pago?.notas ?? pago?.notes ?? pago?.concepto ?? pago?.concept).includes(textoFiltro);
    const fecha = pago?.fecha ?? pago?.date ?? null;
    const estadoVisible = calcularEstadoPago(pago, fechaActual);
    return coincideTexto
      && (!tipo || tipoFiltrable(pago) === tipo)
      && (!estado || estado === 'todos' || estadoVisible === estado || estadoFiltrable(pago) === estado)
      && (!desde || (fecha && compararFechas(fecha, desde) >= 0))
      && (!hasta || (fecha && compararFechas(fecha, hasta) <= 0));
  });
  return construirResultado(registros, {}, sumarCentavos(registros.map(totalPago)));
}

export function filtrarReportes(reportes = [], filtro = {}) {
  const original = Array.isArray(reportes) ? reportes : [];
  const validacion = validarFiltro(filtro);
  if (!validacion.valido) return construirResultado([...original], validacion.errores, 0);
  const periodo = texto(filtro?.periodo ?? filtro?.periodoId);
  const registros = !periodo
    ? [...original]
    : original.filter((reporte) => (
      periodoFiltrable(reporte) === periodo
      || texto(reporte?.periodo?.id ?? reporte?.periodo?.nombre) === periodo
    ));
  return construirResultado(registros, {}, 0);
}

export function filtrarAsientos(asientos = [], filtro = {}) {
  return filtrarAsientosDetallado(asientos, filtro).registros;
}

export function filtrarPagos(pagos = [], entidades = [], filtro = {}, fechaActual = fechaHoyISO()) {
  return filtrarPagosDetallado(pagos, entidades, filtro, fechaActual).registros;
}

export function mostrarTotalResultados(id, cantidad, totalCentavos = 0) {
  if (typeof globalThis.document === 'undefined') return null;
  const elemento = globalThis.document.getElementById(id);
  if (!elemento) return null;
  elemento.textContent = `${cantidad} registro(s) · ${formatearCLP(totalCentavos || 0)}`;
  elemento.setAttribute('role', 'status');
  return elemento;
}
