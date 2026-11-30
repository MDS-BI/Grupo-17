import { puedeEjecutar } from '../contabilidad/permisos.js';
import { formatearFecha } from '../contabilidad/fechas.js';
import { renderAlertasVencimientos } from './alertas.js';
import { renderBoton, escapeHtml } from './utiles.js';
import { renderTarjetasResumen } from './dashboard.js';

const PANEL_POR_ROL = {
  integral: [
    { titulo: 'Resumen integral', texto: 'Ingresos, gastos y resultado disponibles en el ejercicio.' },
    { titulo: 'Estado de periodos', texto: 'Revisión de periodos abiertos y cerrados.' },
    { titulo: 'Asuntos prioritarios', texto: 'Movimientos pendientes y vencimientos cercanos.' },
    { titulo: 'Análisis financiero', texto: 'Distribución, saldos y tendencia para la toma de decisiones.' }
  ],
  contable: [
    { titulo: 'Plan de cuentas', texto: 'Cuentas activas e inactivas del plan contable.' },
    { titulo: 'Asientos por revisar', texto: 'Asientos en borrador pendientes de aprobación.' },
    { titulo: 'Reportes disponibles', texto: 'Estados financieros generados a partir de movimientos aprobados.' }
  ],
  tesoreria: [
    { titulo: 'Pagos y cobros recientes', texto: 'Movimientos registrados y su estado actual.' },
    { titulo: 'Vencimientos', texto: 'Compromisos vencidos y próximos a vencer.' },
    { titulo: 'Flujo de efectivo', texto: 'Origen y destino de los recursos de la entidad.' }
  ],
  auditoria: [
    { titulo: 'Trazabilidad', texto: 'Historial de creación, edición y anulación de movimientos.' },
    { titulo: 'Reportes de solo lectura', texto: 'Consulta de estados financieros sin modificar registros.' },
    { titulo: 'Historial disponible', texto: 'Eventos registrados para la revisión de auditoría.' }
  ]
};

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function numero(valor) {
  return Number.isFinite(Number(valor)) ? Number(valor) : 0;
}

function panelDe(sesion) {
  const rol = sesion?.rolId || 'invitado';
  const declarado = sesion?.panelInicio;
  if (PANEL_POR_ROL[declarado]) return declarado;
  return {
    administrador: 'integral',
    contador: 'contable',
    tesorero: 'tesoreria',
    auditor: 'auditoria'
  }[rol] || 'integral';
}

function datosDelPanel(sesion, estado) {
  const periodos = lista(estado.periodos);
  const asientos = lista(estado.asientos);
  const pagos = lista(estado.pagos);
  const cuentas = lista(estado.cuentas);
  return {
    periodosAbiertos: periodos.filter((periodo) => (periodo.status ?? periodo.estado) === 'abierto').length,
    asientosBorrador: asientos.filter((asiento) => (asiento.status ?? asiento.estado) === 'borrador').length,
    pagosPendientes: pagos.filter((pago) => (pago.status ?? pago.estado) === 'pendiente').length,
    cuentasActivas: cuentas.filter((cuenta) => (cuenta.status ?? cuenta.estado) === 'activa').length,
    eventosAuditoria: lista(estado.auditoria).length
  };
}

function contenidoTarjeta(tarjeta, datos) {
  const valores = {
    'Plan de cuentas': `${numero(datos.cuentasActivas)} cuentas activas`,
    'Asientos por revisar': `${numero(datos.asientosBorrador)} asientos en borrador`,
    'Estado de periodos': `${numero(datos.periodosAbiertos)} periodos abiertos`,
    'Vencimientos': `${numero(datos.pagosPendientes)} pagos y cobros pendientes`,
    'Historial disponible': `${numero(datos.eventosAuditoria)} eventos registrados`
  };
  return valores[tarjeta.titulo] || tarjeta.texto;
}

export function renderPanel(sesion, estado = {}) {
  const parametros = estado || {};
  const perfil = sesion || {};
  const tipoPanel = panelDe(perfil);
  const datos = datosDelPanel(perfil, parametros);
  const tarjetas = (PANEL_POR_ROL[tipoPanel] || PANEL_POR_ROL.integral).map((tarjeta) => (
    `<article class="tarjeta-panel" data-tarjeta-panel="${escapeHtml(tarjeta.titulo)}">
      <h3>${escapeHtml(tarjeta.titulo)}</h3>
      <p>${escapeHtml(contenidoTarjeta(tarjeta, datos))}</p>
    </article>`
  )).join('');
  const puedeCargar = puedeEjecutar('cargarDatos', perfil);
  const puedeRestablecer = puedeEjecutar('restablecerDatos', perfil);
  const puedeAuditoria = puedeEjecutar('verAuditoria', perfil, 'reportes');
  const alertas = lista(parametros.alertas);
  const ultimaActualizacion = parametros.fechaActual ? formatearFecha(String(parametros.fechaActual)) : '';
  const acciones = [
    puedeCargar ? renderBoton({
      id: 'btn-cargar-datos', texto: 'Cargar datos de ejemplo', accion: 'cargarDatos', variante: 'primario'
    }) : '',
    puedeRestablecer ? renderBoton({
      id: 'btn-restablecer-datos', texto: 'Restablecer datos', accion: 'restablecerDatos', variante: 'secundario'
    }) : '',
    puedeAuditoria ? renderBoton({
      id: 'btn-ver-auditoria', texto: 'Ver auditoría', accion: 'verAuditoria', variante: 'secundario'
    }) : ''
  ].filter(Boolean).join('');

  return `<section id="panel-inicio" class="panel-inicio" data-panel="inicio" data-panel-rol="${escapeHtml(tipoPanel)}">
  <header class="cabecera-panel">
    <h1>Panel de inicio</h1>
    <p>${escapeHtml(perfil.usuarioNombre || 'Usuario sin identificar')} · ${escapeHtml(perfil.rolNombre || 'Sin rol asignado')}</p>
    ${ultimaActualizacion ? `<p class="fecha-referencia">Fecha de referencia: ${escapeHtml(ultimaActualizacion)}</p>` : ''}
  </header>
  ${renderTarjetasResumen(parametros)}
  <section class="seccion-tarjetas-panel" aria-label="Indicadores del panel">${tarjetas}</section>
  ${tipoPanel === 'tesoreria' ? `<section id="alertas-panel" class="seccion-alertas-panel"><h2>Alertas de vencimiento</h2>${renderAlertasVencimientos(alertas)}</section>` : ''}
  ${acciones ? `<section class="acciones-panel" data-acciones-panel="true" aria-label="Acciones del panel">${acciones}</section>` : ''}
</section>`;
}
