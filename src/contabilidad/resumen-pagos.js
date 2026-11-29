import { compararFechas, fechaHoyISO, validarFechaISO } from './fechas.js';
import { formatearCLP, sumarCentavos } from './dinero.js';
import { calcularEstadoPago } from './pagos.js';
import { fechaPagoDe, montoCentavosDe } from './validaciones-pagos.js';

const ESTADOS = Object.freeze(['pendiente', 'pagado', 'vencido']);

function texto(valor) {
  return String(valor ?? '').trim();
}

function sinTildes(valor) {
  return texto(valor)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function resumirPagos(pagos = [], fechaActual = fechaHoyISO()) {
  const referencia = fechaHoyISO(fechaActual);
  const resumen = {
    pendiente: { cantidad: 0, totalCentavos: 0 },
    pagado: { cantidad: 0, totalCentavos: 0 },
    vencido: { cantidad: 0, totalCentavos: 0 }
  };
  const importes = { pendiente: [], pagado: [], vencido: [] };

  for (const pago of Array.isArray(pagos) ? pagos : []) {
    const estado = calcularEstadoPago(pago, referencia);
    if (!ESTADOS.includes(estado)) continue;
    resumen[estado].cantidad += 1;
    importes[estado].push(montoCentavosDe(pago));
  }
  for (const estado of ESTADOS) resumen[estado].totalCentavos = sumarCentavos(importes[estado]);
  return resumen;
}

export function formatearResumen(resumen = {}) {
  const resultado = {};
  for (const estado of ESTADOS) {
    const grupo = resumen[estado] ?? { cantidad: 0, totalCentavos: 0 };
    resultado[estado] = {
      cantidad: grupo.cantidad ?? 0,
      totalCentavos: grupo.totalCentavos ?? 0,
      total: formatearCLP(grupo.totalCentavos ?? 0)
    };
  }
  return resultado;
}

function limiteMonto(filtro, clave) {
  const valor = filtro[clave];
  if (valor === undefined || valor === null || valor === '') return null;
  const centavos = montoCentavosDe({ montoCentavos: valor });
  return Number.isSafeInteger(centavos) ? centavos : null;
}

function coincideTexto(pago, busqueda) {
  const termino = sinTildes(busqueda);
  if (termino === '') return true;
  const campos = [pago.numero, pago.notas, pago.entidadNombre, pago.metodo, pago.tipo];
  return campos.some((campo) => sinTildes(campo).includes(termino));
}

function cumpleFiltro(pago, filtro, referencia) {
  const estado = texto(filtro.estado ?? filtro.estadoPago ?? 'todos');
  if (estado !== 'todos' && calcularEstadoPago(pago, referencia) !== estado) return false;

  const tipo = texto(filtro.tipo ?? filtro.tipoPago);
  if (tipo !== '' && texto(pago.tipo) !== tipo) return false;

  const entidadId = texto(filtro.entidadId ?? filtro.entidad_id);
  if (entidadId !== '' && texto(pago.entidadId) !== entidadId) return false;

  const cuentaId = texto(filtro.cuentaId ?? filtro.cuenta_id);
  if (cuentaId !== '' && texto(pago.cuentaId) !== cuentaId) return false;

  const asientoId = texto(filtro.asientoId ?? filtro.asiento_id);
  if (asientoId !== '' && texto(pago.asientoId) !== asientoId) return false;

  const metodo = texto(filtro.metodo);
  if (metodo !== '' && texto(pago.metodo) !== metodo) return false;

  const fechaFiltro = texto(filtro.fecha);
  const fecha = fechaPagoDe(pago);
  if (fechaFiltro !== '' && fecha !== fechaFiltro) return false;
  const fechaDesde = texto(filtro.fechaDesde);
  const fechaHasta = texto(filtro.fechaHasta);
  if (validarFechaISO(fechaDesde) && compararFechas(fecha, fechaDesde) < 0) return false;
  if (validarFechaISO(fechaHasta) && compararFechas(fecha, fechaHasta) > 0) return false;

  const monto = montoCentavosDe(pago);
  const montoDesde = limiteMonto(filtro, 'montoDesde');
  const montoHasta = limiteMonto(filtro, 'montoHasta');
  if (montoDesde !== null && monto < montoDesde) return false;
  if (montoHasta !== null && monto > montoHasta) return false;

  return coincideTexto(pago, filtro.texto ?? filtro.busqueda);
}

export function filtrarPagos(pagos = [], filtro = 'todos', fechaActual = fechaHoyISO()) {
  const referencia = fechaHoyISO(fechaActual);
  const lista = Array.isArray(pagos) ? pagos : [];
  if (filtro === null || filtro === undefined || texto(filtro) === 'todos') return lista.map((pago) => ({ ...pago }));
  if (typeof filtro === 'string') {
    return lista.filter((pago) => calcularEstadoPago(pago, referencia) === texto(filtro))
      .map((pago) => ({ ...pago }));
  }
  if (typeof filtro !== 'object') return [];
  return lista.filter((pago) => cumpleFiltro(pago, filtro, referencia)).map((pago) => ({ ...pago }));
}
