import { formatearCLPCompacto } from '../contabilidad/dinero.js';
import { renderAlertasVencimientos } from './alertas.js';
import { escapeHtml, formatearCentavos } from './utiles.js';

function objeto(valor) {
  return valor && typeof valor === 'object' ? valor : {};
}

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function valorDe(resumen, clave) {
  const totales = objeto(resumen.totales);
  if (totales[clave] !== undefined && totales[clave] !== null) return String(totales[clave]);
  if (resumen[clave] !== undefined && resumen[clave] !== null) return formatearCentavos(resumen[clave]);
  return formatearCentavos(0);
}

export function renderTarjetasResumen(estado = {}) {
  const parametros = objeto(estado);
  const resumen = objeto(parametros.resumen);
  const tarjetas = [
    { clave: 'ingresos', etiqueta: 'Ingresos', valor: valorDe(resumen, 'ingresos') },
    { clave: 'gastos', etiqueta: 'Gastos', valor: valorDe(resumen, 'gastos') },
    { clave: 'resultado', etiqueta: 'Resultado', valor: valorDe(resumen, 'resultado') },
    { clave: 'caja', etiqueta: 'Caja', valor: valorDe(resumen, 'caja') },
    { clave: 'bancos', etiqueta: 'Bancos', valor: valorDe(resumen, 'bancos') },
    {
      clave: 'cantidad-asientos',
      etiqueta: 'Asientos aprobados',
      valor: String(resumen.cantidadAsientos ?? resumen.cantidad_asientos ?? 0)
    }
  ];

  return `<section id="tarjetas-resumen" class="tarjetas-resumen" data-resumen-financiero="true" aria-label="Indicadores financieros">
  ${tarjetas.map((tarjeta) => (
    `<article class="tarjeta-resumen" data-indicador="${escapeHtml(tarjeta.clave)}">
      <h2>${escapeHtml(tarjeta.etiqueta)}</h2>
      <p class="valor-indicador">${escapeHtml(tarjeta.valor)}</p>
    </article>`
  )).join('')}
</section>`;
}

function filasSaldos(estado) {
  const origen = lista(estado.saldos);
  if (!origen.length) {
    return '<p class="estado-vacio" role="status">No hay saldos de cuentas para mostrar.</p>';
  }
  return `<table class="tabla-datos tabla-saldos"><thead><tr><th scope="col">Cuenta</th><th scope="col">Débitos</th><th scope="col">Créditos</th><th scope="col">Saldo</th></tr></thead><tbody>${origen.map((saldo) => (
    `<tr>
      <td>${escapeHtml(saldo.nombre || saldo.name || saldo.codigo || saldo.code || '')}</td>
      <td>${escapeHtml(formatearCentavos(saldo.debitos ?? saldo.debit ?? 0))}</td>
      <td>${escapeHtml(formatearCentavos(saldo.creditos ?? saldo.credit ?? 0))}</td>
      <td>${escapeHtml(formatearCentavos(saldo.saldo ?? 0))}</td>
    </tr>`
  )).join('')}</tbody></table>`;
}

export function renderDashboard(estado = {}, alertas = []) {
  const parametros = objeto(estado);
  const listaAlertas = lista(alertas).length ? lista(alertas) : lista(parametros.alertas);
  const resumen = objeto(parametros.resumen);
  const totalCompacto = formatearCLPCompacto(resumen.resultado ?? 0);
  const saldos = lista(parametros.saldos);

  return `<section id="dashboard" class="dashboard" data-dashboard="true">
  ${renderTarjetasResumen(parametros)}
  <section class="seccion-saldos" aria-label="Saldos por cuenta">
    <h2>Saldos por cuenta</h2>
    ${saldos.length ? `<p class="resumen-compacto">Resultado compacto: ${escapeHtml(totalCompacto)}</p>` : ''}
    ${filasSaldos(parametros)}
  </section>
  <section id="panel-alertas-vencimiento" class="seccion-alertas-dashboard" aria-label="Alertas de vencimiento">
    ${renderAlertasVencimientos(listaAlertas)}
  </section>
</section>`;
}
