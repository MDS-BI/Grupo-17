import { compararFechas, esFechaISO, formatearFecha } from '../contabilidad/fechas.js';
import { sumarCentavos } from '../contabilidad/dinero.js';
import { escapeHtml, formatearCentavos, renderEtiquetaEstado } from './utiles.js';

const ETIQUETAS_NIVEL = new Map([
  ['vencido', 'Vencido'],
  ['estasemana', 'Vence esta semana'],
  ['proximo', 'Próximo'],
  ['sinalerta', 'Sin alerta']
]);

function normalizar(valor) {
  return String(valor ?? '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function objeto(valor) {
  return valor && typeof valor === 'object' ? valor : {};
}

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function centavosDe(alerta, pago) {
  const valor = pago.amount ?? pago.monto ?? alerta.monto ?? alerta.totalCentavos ?? 0;
  return Number.isInteger(valor) ? valor : 0;
}

export function renderAlertaIndividual(alerta = {}) {
  const datos = objeto(alerta);
  const pago = objeto(datos.pago);
  const nivel = normalizar(datos.nivel ?? datos.tipo ?? 'sinAlerta');
  const etiqueta = ETIQUETAS_NIVEL.get(nivel) || String(datos.nivel ?? 'Alerta');
  const numero = datos.numero ?? pago.numero ?? '';
  const vencimiento = datos.fechaVencimiento ?? pago.fechaVencimiento ?? pago.vencimiento ?? '';
  const entidad = pago.entidad ?? pago.entidadNombre ?? datos.entidad ?? '';
  const fechaTexto = esFechaISO(String(vencimiento)) ? formatearFecha(String(vencimiento)) : '';
  const importe = formatearCentavos(centavosDe(datos, pago));
  const mensaje = String(datos.mensaje ?? '').trim()
    || `${etiqueta}: ${numero || 'movimiento sin número'} por ${importe}${fechaTexto ? `, con vencimiento el ${fechaTexto}` : ''}.`;
  const atributosAlerta = {
    class: `alerta-vencimiento alerta-${escapeHtml(nivel)}`,
    'data-nivel': nivel,
    'data-numero': numero,
    role: 'alert'
  };

  return `<article ${Object.entries(atributosAlerta).map(([clave, valor]) => `${clave}="${escapeHtml(valor)}"`).join(' ')}>
  <div class="alerta-cabecera">
    ${renderEtiquetaEstado(nivel)}
    <strong class="alerta-numero">${escapeHtml(numero || 'Movimiento sin número')}</strong>
    <span class="alerta-importe">${escapeHtml(importe)}</span>
  </div>
  <p class="alerta-mensaje">${escapeHtml(mensaje)}</p>
  <dl class="alerta-detalle">
    ${fechaTexto ? `<div><dt>Vencimiento</dt><dd>${escapeHtml(fechaTexto)}</dd></div>` : ''}
    ${entidad ? `<div><dt>Tercero</dt><dd>${escapeHtml(entidad)}</dd></div>` : ''}
    <div><dt>Días</dt><dd>${escapeHtml(datos.dias ?? 0)}</dd></div>
  </dl>
</article>`;
}

export function renderAlertasVencimientos(alertas = []) {
  const listaAlertas = lista(alertas);
  if (!listaAlertas.length) {
    return '<section id="sin-alertas-vencimiento" class="estado-vacio alertas-vacias" role="status">No hay vencimientos pendientes.</section>';
  }
  const total = sumarCentavos(listaAlertas.map((alerta) => centavosDe(objeto(alerta), objeto(objeto(alerta).pago))));
  const vencidas = listaAlertas.filter((alerta) => normalizar(objeto(alerta).nivel) === 'vencido').length;
  const primera = objeto(listaAlertas[0]);
  const primerPago = objeto(primera.pago);
  const referencia = primera.fechaVencimiento ?? primerPago.fechaVencimiento ?? primerPago.vencimiento;
  const referenciaTexto = esFechaISO(String(referencia)) ? formatearFecha(String(referencia)) : '';
  const comparacion = referenciaTexto ? ` · Referencia más próxima: ${referenciaTexto}` : '';

  return `<section id="lista-alertas-vencimiento" class="lista-alertas-vencimiento" data-alertas-vencimiento="true" aria-label="Alertas de vencimiento">
  <header class="resumen-alertas">
    <h2>Vencimientos pendientes</h2>
    <p>${listaAlertas.length} alerta(s) · ${vencidas} vencida(s) · ${escapeHtml(formatearCentavos(total))}${escapeHtml(comparacion)}</p>
  </header>
  ${listaAlertas.map((alerta) => renderAlertaIndividual(alerta)).join('')}
</section>`;
}
