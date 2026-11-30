import { formatearCLP, sumarCentavos } from '../contabilidad/dinero.js';
import { ETIQUETAS_REPORTES } from '../contabilidad/exportacion-reportes.js';
import { formatearFecha } from '../contabilidad/fechas.js';
import { escapeHtml, formatearMonto, renderIcono, renderizarBoton } from './utiles.js';

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function contar(listaRegistros, predicado) {
  return lista(listaRegistros).filter(predicado).length;
}

function estadoValor(valor) {
  return String(valor?.estado ?? valor?.status ?? '').toLowerCase();
}

function indicador(etiqueta, valor, icono = 'informacion') {
  return `<div class="indicador-panel"><span class="icono-indicador">${renderIcono(icono)}</span><span class="etiqueta-indicador">${escapeHtml(etiqueta)}</span><strong class="valor-indicador">${escapeHtml(valor)}</strong></div>`;
}

function seccionDetalle(titulo, contenido) {
  return `<section class="seccion-panel"><h3>${escapeHtml(titulo)}</h3>${contenido}</section>`;
}

function panelIntegral(datos) {
  const resumen = datos.resumen ?? {};
  const periodos = lista(datos.periodos);
  const alertas = datos.alertas ?? {};
  const indicadores = [
    indicador('Ingresos del periodo', formatearMonto(resumen.ingresosCentavos ?? 0), 'bar-chart'),
    indicador('Gastos del periodo', formatearMonto(resumen.gastosCentavos ?? 0), 'chart-pie'),
    indicador('Resultado financiero', formatearMonto(resumen.resultadoCentavos ?? 0), 'banknote'),
    indicador('Periodos abiertos', String(contar(periodos, (periodo) => estadoValor(periodo) === 'abierto')), 'calendar')
  ].join('');
  return `${seccionDetalle('Resumen integral', `<div class="indicadores-panel">${indicadores}</div>`)}
    ${seccionDetalle('Estado de periodos', `<p>${contar(periodos, (periodo) => estadoValor(periodo) === 'cerrado')} periodo(s) cerrado(s) y ${contar(periodos, (periodo) => estadoValor(periodo) === 'abierto')} periodo(s) abierto(s).</p>`)}
    ${datos.analisisFinanciero ?? ''}
    ${seccionDetalle('Asuntos prioritarios', `<ul><li>${alertas.vencidos?.cantidad ?? 0} pago(s) vencido(s).</li><li>${contar(datos.asientos, (asiento) => estadoValor(asiento) === 'borrador')} asiento(s) en borrador.</li></ul>`)}`;
}

function panelContable(datos) {
  const cuentas = lista(datos.cuentas);
  const asientos = lista(datos.asientos);
  const indicadores = [
    indicador('Cuentas activas', String(contar(cuentas, (cuenta) => ['activo', 'activa'].includes(estadoValor(cuenta)))), 'book-open'),
    indicador('Asientos en borrador', String(contar(asientos, (asiento) => estadoValor(asiento) === 'borrador')), 'file-text'),
    indicador('Asientos aprobados', String(contar(asientos, (asiento) => estadoValor(asiento) === 'aprobado')), 'exito'),
    indicador('Reportes disponibles', String(Object.keys(ETIQUETAS_REPORTES).length), 'bar-chart')
  ].join('');
  return `${seccionDetalle('Plan de cuentas y asientos', `<div class="indicadores-panel">${indicadores}</div>`)}
    ${seccionDetalle('Asuntos prioritarios', `<p>${contar(asientos, (asiento) => estadoValor(asiento) === 'borrador')} asiento(s) requieren aprobación.</p>`)}`;
}

function panelTesoreria(datos) {
  const pagos = lista(datos.pagos);
  const pagados = pagos.filter((pago) => estadoValor(pago) === 'pagado');
  const alertas = datos.alertas ?? {};
  const recientes = [...pagos]
    .sort((primero, segundo) => String(segundo.fecha ?? '').localeCompare(String(primero.fecha ?? '')))
    .slice(0, 3)
    .map((pago) => `<li><span>${escapeHtml(pago.numero ?? '')} · ${escapeHtml(formatearFecha(pago.fecha))}</span><strong>${escapeHtml(formatearMonto(pago.monto ?? 0))}</strong></li>`)
    .join('');
  const indicadores = [
    indicador('Flujo de efectivo pagado', formatearCLP(sumarCentavos(pagados.map((pago) => Number(pago.monto ?? 0)))), 'banknote'),
    indicador('Pagos vencidos', String(alertas.vencidos?.cantidad ?? 0), 'alerta'),
    indicador('Vencen esta semana', String(alertas.venceEstaSemana?.cantidad ?? 0), 'calendar')
  ].join('');
  return `${seccionDetalle('Pagos y cobros recientes', `<div class="indicadores-panel">${indicadores}</div><ul class="lista-recientes">${recientes || '<li>No hay movimientos recientes.</li>'}</ul>`)}
    ${seccionDetalle('Prioridades de tesorería', `<p>${alertas.vencidos?.cantidad ?? 0} pago(s) requieren gestión inmediata.</p>`)}`;
}

function panelAuditoria(datos) {
  const eventos = lista(datos.eventos);
  const indicadores = [
    indicador('Eventos registrados', String(eventos.length), 'historia'),
    indicador('Asientos auditados', String(new Set(eventos.filter((evento) => evento.tipoMovimiento === 'asiento').map((evento) => evento.movimientoId)).size), 'file-text'),
    indicador('Pagos auditados', String(new Set(eventos.filter((evento) => evento.tipoMovimiento === 'pago').map((evento) => evento.movimientoId)).size), 'banknote'),
    indicador('Reportes en consulta', String(Object.keys(ETIQUETAS_REPORTES).length), 'bar-chart')
  ].join('');
  return `${seccionDetalle('Trazabilidad disponible', `<div class="indicadores-panel">${indicadores}</div>`)}
    ${seccionDetalle('Historial', `<p>Consulta el historial desde la sección de reportes, sin modificar movimientos.</p>`)}`;
}

export function renderizarPanelInicio(sesion, datos = {}) {
  const panel = sesion?.panelInicio ?? 'integral';
  const esAdministrador = String(sesion?.rolId ?? sesion?.rol_id ?? sesion?.rol ?? '') === 'administrador';
  const contenidos = {
    integral: panelIntegral,
    contable: panelContable,
    tesoreria: panelTesoreria,
    auditoria: panelAuditoria
  };
  const contenido = (contenidos[panel] ?? panelIntegral)(datos ?? {});
  const acciones = [
    esAdministrador ? renderizarBoton({ etiqueta: 'Cargar datos de ejemplo', accion: 'cargar-datos', modificador: 'primario' }) : '',
    esAdministrador ? renderizarBoton({ etiqueta: 'Restablecer datos', accion: 'restablecer-datos', modificador: 'neutro' }) : '',
    renderizarBoton({ etiqueta: 'Cerrar sesión', accion: 'cerrar-sesion', modificador: 'neutro' })
  ].filter(Boolean).join('');
  return `<section class="panel-inicio" data-panel="inicio" data-panel-rol="${escapeHtml(panel)}" aria-label="Panel de inicio">
    <header class="panel-inicio-cabecera">
      ${renderIcono('logo')}
      <h2>Panel de inicio</h2>
      <p>${escapeHtml(sesion?.nombre ?? '')} · ${escapeHtml(sesion?.rolNombre ?? '')}</p>
    </header>
    ${contenido}
    <div class="acciones-panel" data-acciones-panel role="group" aria-label="Acciones del panel">${acciones}</div>
  </section>`;
}
