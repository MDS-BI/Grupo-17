import { formatearAlerta } from '../contabilidad/alertas-vencimientos.js';
import { escapeHtml, formatearMonto, formatearFecha, renderIcono } from './utiles.js';

const ETIQUETAS_CATEGORIAS = {
  vencidos: 'Pagos vencidos',
  venceEstaSemana: 'Pagos que vencen esta semana'
};

function normalizarAlertas(alertas) {
  if (Array.isArray(alertas)) {
    return alertas.reduce((agrupado, alerta) => {
      const categoria = alerta?.categoria ?? 'vencidos';
      if (!agrupado[categoria]) agrupado[categoria] = { categoria, cantidad: 0, totalCentavos: 0, detalles: [], adicionales: 0 };
      agrupado[categoria].cantidad += Number(alerta?.cantidad ?? 1);
      agrupado[categoria].totalCentavos += Number(alerta?.totalCentavos ?? alerta?.montoCentavos ?? 0);
      agrupado[categoria].detalles.push(...(Array.isArray(alerta?.detalles) ? alerta.detalles : [alerta]));
      agrupado[categoria].adicionales += Number(alerta?.adicionales ?? 0);
      return agrupado;
    }, {});
  }
  return alertas ?? {};
}

export function renderizarMensaje(tipo, texto) {
  const clase = ['exito', 'error', 'advertencia', 'informacion'].includes(tipo) ? tipo : 'informacion';
  const rol = clase === 'error' ? 'alert' : 'status';
  return `<div class="mensaje mensaje-${clase}" data-tipo="${clase}" role="${rol}">${renderIcono(clase === 'error' ? 'alerta' : 'informacion')}<span>${escapeHtml(texto)}</span></div>`;
}

export function renderizarEstadoVacio(mensaje) {
  return `<p class="estado-vacio" role="status">${escapeHtml(mensaje)}</p>`;
}

export function renderizarAlertasVencimientos(alertas) {
  const agrupado = normalizarAlertas(alertas);
  const categorias = ['vencidos', 'venceEstaSemana'];
  const tarjetas = categorias.map((categoria) => {
    const alerta = formatearAlerta(agrupado[categoria] ?? { categoria, cantidad: 0, totalCentavos: 0, detalles: [], adicionales: 0 });
    const detalles = alerta.detalles.slice(0, 3).map((detalle) => (
      `<li class="detalle-alerta"><span>${escapeHtml(detalle.entidad || 'Sin entidad')}</span><span>${escapeHtml(formatearFecha(detalle.fechaVencimiento))}</span><strong>${escapeHtml(formatearMonto(detalle.montoCentavos ?? 0))}</strong></li>`
    )).join('');
    const adicionales = alerta.adicionales > 0
      ? `<p class="alertas-adicionales">Y ${alerta.adicionales} movimiento(s) más.</p>`
      : '';
    return `<article class="tarjeta-alerta" data-alerta="${categoria}">
      <h4>${escapeHtml(ETIQUETAS_CATEGORIAS[categoria])}</h4>
      <p class="alerta-cantidad" role="status">${alerta.cantidad} movimiento(s)</p>
      <p class="alerta-total">${escapeHtml(alerta.total)}</p>
      <ul class="lista-alertas">${detalles}</ul>
      ${adicionales}
    </article>`;
  }).join('');
  const total = Object.values(agrupado).reduce((acumulado, alerta) => acumulado + Number(alerta?.cantidad ?? 0), 0);
  return `<section class="alertas-vencimientos" aria-label="Alertas de vencimientos">
    ${total === 0 ? renderizarEstadoVacio('No hay alertas de vencimientos.') : `<div class="tarjetas-alertas">${tarjetas}</div>`}
  </section>`;
}
