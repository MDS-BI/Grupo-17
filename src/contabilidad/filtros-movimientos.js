import { aCentavosSeguro, formatearCLP, sumarCentavos } from './dinero.js';
import { compararFechas, validarFechaISO } from './fechas.js';

function arreglo(valor) {
  return Array.isArray(valor) ? valor : [];
}

function suma(valores) {
  return sumarCentavos(valores);
}

function centavosFiltro(valor) {
  if (valor === null || valor === undefined || valor === '') return null;
  if (typeof valor === 'number' && Number.isSafeInteger(valor)) return valor;
  if (typeof valor === 'number' && Number.isFinite(valor)) return aCentavosSeguro(valor.toFixed(2));
  return aCentavosSeguro(valor);
}

function textoNormalizado(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function coincideTexto(valores, texto) {
  const busqueda = textoNormalizado(texto);
  if (!busqueda) return true;
  return valores.some((valor) => textoNormalizado(valor).includes(busqueda));
}

function totalAsiento(asiento) {
  return suma(arreglo(asiento?.lineas).map((linea) => (
    Number.isSafeInteger(linea?.debeCentavos) ? linea.debeCentavos : linea?.debe ?? 0
  )));
}

function montoPago(pago) {
  const valor = pago?.montoCentavos ?? pago?.monto ?? 0;
  return Number.isSafeInteger(valor) ? valor : 0;
}

export function limpiarFiltros() {
  return {
    fechaDesde: null,
    fechaHasta: null,
    cuentaId: null,
    montoDesde: null,
    montoHasta: null,
    montoMin: null,
    montoMax: null,
    estado: 'todos',
    texto: null,
    tipoPago: null,
    entidadId: null
  };
}

function normalizarFiltro(filtro) {
  const base = limpiarFiltros();
  const entrada = filtro && typeof filtro === 'object' ? filtro : {};
  const normalizado = { ...base, ...entrada };
  normalizado.montoDesde = entrada.montoDesde ?? entrada.montoMin ?? null;
  normalizado.montoHasta = entrada.montoHasta ?? entrada.montoMax ?? null;
  normalizado.estado = entrada.estado || 'todos';
  normalizado.texto = entrada.texto ?? '';
  normalizado.tipoPago = entrada.tipoPago ?? '';
  normalizado.entidadId = entrada.entidadId ?? '';
  return normalizado;
}

export function validarFiltro(filtro) {
  const errores = {};
  const entrada = normalizarFiltro(filtro);
  const desde = centavosFiltro(entrada.montoDesde);
  const hasta = centavosFiltro(entrada.montoHasta);
  if (entrada.fechaDesde && !validarFechaISO(entrada.fechaDesde)) {
    errores.fechaDesde = 'La fecha desde no es válida.';
  }
  if (entrada.fechaHasta && !validarFechaISO(entrada.fechaHasta)) {
    errores.fechaHasta = 'La fecha hasta no es válida.';
  }
  if (!errores.fechaDesde && !errores.fechaHasta
    && entrada.fechaDesde && entrada.fechaHasta
    && compararFechas(entrada.fechaDesde, entrada.fechaHasta) > 0) {
    errores.rangoFechas = 'El rango de fechas es inverso.';
  }
  if (entrada.montoDesde !== null && desde === null) {
    errores.montoDesde = 'El monto mínimo no es válido.';
  }
  if (entrada.montoHasta !== null && hasta === null) {
    errores.montoHasta = 'El monto máximo no es válido.';
  }
  if (!errores.montoDesde && !errores.montoHasta
    && desde !== null && hasta !== null && desde > hasta) {
    errores.rangoMontos = 'El rango de montos es inverso.';
  }
  if (desde !== null && desde < 0) errores.montoDesde = 'El monto mínimo no puede ser negativo.';
  if (hasta !== null && hasta < 0) errores.montoHasta = 'El monto máximo no puede ser negativo.';
  return { valido: Object.keys(errores).length === 0, errores };
}

function resultado(registros, errores, totales, filtroInvalido = false) {
  return {
    registros,
    errores,
    totalCentavos: suma(totales),
    sinResultados: !filtroInvalido && registros.length === 0
  };
}

export function filtrarAsientosDetallado(asientos, filtro = {}) {
  const comprobacion = validarFiltro(filtro);
  const lista = arreglo(asientos);
  if (!comprobacion.valido) {
    return resultado(lista, comprobacion.errores, lista.map(totalAsiento), true);
  }
  const entrada = normalizarFiltro(filtro);
  const desde = centavosFiltro(entrada.montoDesde);
  const hasta = centavosFiltro(entrada.montoHasta);
  const registros = lista.filter((asiento) => {
    if (entrada.fechaDesde && compararFechas(asiento?.fecha, entrada.fechaDesde) < 0) return false;
    if (entrada.fechaHasta && compararFechas(asiento?.fecha, entrada.fechaHasta) > 0) return false;
    if (entrada.cuentaId && !arreglo(asiento?.lineas).some((linea) => (
      linea?.cuentaId === entrada.cuentaId
    ))) return false;
    const total = totalAsiento(asiento);
    if (desde !== null && total < desde) return false;
    if (hasta !== null && total > hasta) return false;
    if (entrada.estado && entrada.estado !== 'todos' && asiento?.estado !== entrada.estado) return false;
    if (entrada.texto && !coincideTexto([
      asiento?.numero,
      asiento?.concepto,
      ...arreglo(asiento?.lineas).map((linea) => linea?.descripcion)
    ], entrada.texto)) return false;
    return true;
  });
  return resultado(registros, comprobacion.errores, registros.map(totalAsiento));
}

export function filtrarPagosDetallado(pagos, filtro = {}, asientos = []) {
  const comprobacion = validarFiltro(filtro);
  const lista = arreglo(pagos);
  if (!comprobacion.valido) {
    return resultado(lista, comprobacion.errores, lista.map(montoPago), true);
  }
  const entrada = normalizarFiltro(filtro);
  const desde = centavosFiltro(entrada.montoDesde);
  const hasta = centavosFiltro(entrada.montoHasta);
  const registros = lista.filter((pago) => {
    if (entrada.fechaDesde && compararFechas(pago?.fecha, entrada.fechaDesde) < 0) return false;
    if (entrada.fechaHasta && compararFechas(pago?.fecha, entrada.fechaHasta) > 0) return false;
    if (entrada.cuentaId) {
      const relacionado = arreglo(asientos).find((asiento) => asiento?.id === pago?.asientoId);
      const cuentaCoincide = pago?.cuentaId === entrada.cuentaId
        || arreglo(relacionado?.lineas).some((linea) => linea?.cuentaId === entrada.cuentaId);
      if (!cuentaCoincide) return false;
    }
    const monto = montoPago(pago);
    if (desde !== null && monto < desde) return false;
    if (hasta !== null && monto > hasta) return false;
    if (entrada.estado && entrada.estado !== 'todos' && pago?.estado !== entrada.estado) return false;
    if (entrada.tipoPago && pago?.tipo !== entrada.tipoPago) return false;
    if (entrada.entidadId && pago?.entidadId !== entrada.entidadId) return false;
    if (entrada.texto && !coincideTexto([
      pago?.numero,
      pago?.metodo,
      pago?.notas,
      pago?.entidadNombre
    ], entrada.texto)) return false;
    return true;
  });
  return resultado(registros, comprobacion.errores, registros.map(montoPago));
}

export function filtrarAsientos(asientos, filtro = {}) {
  return filtrarAsientosDetallado(asientos, filtro).registros;
}

export function filtrarPagos(pagos, filtro = {}, asientos = []) {
  return filtrarPagosDetallado(pagos, filtro, asientos).registros;
}

export function mostrarTotalResultados(id, cantidad, totalCentavos) {
  const texto = `${cantidad} registro(s) · ${formatearCLP(totalCentavos || 0)}`;
  if (id && typeof document !== 'undefined') {
    const elemento = typeof id === 'string' ? document.getElementById(id) : id;
    if (elemento) elemento.textContent = texto;
  }
  return texto;
}
