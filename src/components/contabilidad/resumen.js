import { tieneAcceso } from '../../contabilidad/permisos.js';
import { renderizarResumenFinanciero, renderizarTablaResumen } from '../analisis-financiero.js';
import { renderizarMensaje } from '../alertas.js';
import { obtenerMapaNavegacion } from '../menu.js';
import { escapeHtml, formatearMonto } from '../utiles.js';

function rolDe(sesion) {
  return String(sesion?.rolId ?? sesion?.rol_id ?? sesion?.rol ?? '').toLowerCase();
}

function tieneAccesoVista(sesion) {
  if (!sesion) return true;
  const rolId = rolDe(sesion);
  const roles = obtenerMapaNavegacion().resumen.roles;
  return tieneAcceso('resumen', sesion) && (!rolId || roles.includes(rolId));
}

export function renderizarIndicadores(resumen = {}) {
  const indicadores = [
    ['Ingresos', formatearMonto(resumen.ingresosCentavos ?? 0)],
    ['Gastos', formatearMonto(resumen.gastosCentavos ?? 0)],
    ['Resultado financiero', formatearMonto(resumen.resultadoCentavos ?? 0)]
  ];
  return `<div class="tarjetas-resumen">${indicadores.map(([etiqueta, valor]) => `
    <article class="tarjeta-resumen"><span>${escapeHtml(etiqueta)}</span><strong>${escapeHtml(valor)}</strong></article>
  `).join('')}</div>`;
}

export function renderizarTablaGastos(gastos = []) {
  return renderizarTablaResumen(gastos);
}

export function renderizarResumen(contexto = {}) {
  const sesion = contexto.sesion ?? null;
  if (!tieneAccesoVista(sesion)) {
    return `<section class="vista-resumen" data-vista="resumen">${renderizarMensaje('error', 'Acceso no disponible')}</section>`;
  }
  return renderizarResumenFinanciero(contexto);
}
