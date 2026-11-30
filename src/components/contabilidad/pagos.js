import { alertasDeVencimientos } from '../../contabilidad/alertas-vencimientos.js';
import { filtrarPagosDetallado } from '../../contabilidad/filtros-movimientos.js';
import { formatearFecha } from '../../contabilidad/fechas.js';
import { tieneAcceso } from '../../contabilidad/permisos.js';
import { calcularEstadoPago, formatearResumen, resumirPagos } from '../../contabilidad/resumen-pagos.js';
import { renderizarAlertasVencimientos, renderizarMensaje } from '../alertas.js';
import { renderizarFiltros, renderizarResultadoFiltrado } from '../filtros.js';
import { renderizarFormularioPago } from '../formularios.js';
import { obtenerMapaNavegacion } from '../menu.js';
import { renderizarTabla } from '../tabla.js';
import { escapeHtml, formatearMonto, insigniaEstado, renderizarBoton } from '../utiles.js';

function rolDe(sesion) {
  return String(sesion?.rolId ?? sesion?.rol_id ?? sesion?.rol ?? '').toLowerCase();
}

function tieneAccesoVista(sesion) {
  if (!sesion) return true;
  const rolId = rolDe(sesion);
  const roles = obtenerMapaNavegacion().pagos.roles;
  return tieneAcceso('pagos', sesion) && (!rolId || roles.includes(rolId));
}

function nombreEntidad(entidades, pago) {
  const referencia = pago?.entidadId ?? pago?.entity_id ?? pago?.entidad_id;
  const entidad = entidades.find((item) => (
    (item?.id ?? item?.entity_id) === referencia || item?.nombre === pago?.tercero
  ));
  return entidad?.nombre ?? entidad?.name ?? pago?.tercero ?? '';
}

export function renderizarResumenPagos(resumen = {}) {
  const formateado = formatearResumen(resumen);
  const estados = [
    ['pendiente', 'Pendiente'],
    ['pagado', 'Pagado'],
    ['vencido', 'Vencido']
  ];
  const sinPagos = estados.every(([estado]) => Number(formateado[estado].cantidad ?? 0) === 0);
  const vacio = sinPagos
    ? '<p class="estado-vacio" data-estado-vacio-resumen role="status">No hay pagos registrados.</p>'
    : '';
  return `<section class="resumen-pagos" data-resumen-pagos aria-label="Resumen de pagos y cobros">
    <div class="tarjetas-resumen">${estados.map(([estado, etiqueta]) => `
      <article class="tarjeta-resumen" data-resumen-pago="${estado}" data-estado="${estado}" data-total-centavos="${resumen?.[estado]?.totalCentavos ?? 0}">
        <span>${etiqueta}</span><strong>${escapeHtml(formateado[estado].total)}</strong><small>${formateado[estado].cantidad} movimiento(s)</small>
      </article>
    `).join('')}</div>
    ${vacio}
  </section>`;
}

export function renderizarDetallePago(pago = {}, entidades = []) {
  const asiento = pago?.asiento_id ?? pago?.asientoId ?? pago?.idAsiento ?? '';
  return `<section class="detalle-pago" data-detalle-pago="${escapeHtml(pago?.id ?? '')}" aria-label="Detalle del pago o cobro">
    <header><h3>${escapeHtml(pago?.numero ?? '')}</h3><p>${escapeHtml(pago?.concepto ?? '')}</p></header>
    <dl class="datos-detalle">
      <div><dt>Tipo</dt><dd>${escapeHtml(pago?.tipo ?? '')}</dd></div>
      <div><dt>Estado</dt><dd>${insigniaEstado(calcularEstadoPago(pago))}</dd></div>
      <div><dt>Fecha</dt><dd>${escapeHtml(formatearFecha(pago?.fecha))}</dd></div>
      <div><dt>Vencimiento</dt><dd>${escapeHtml(formatearFecha(pago?.vencimiento))}</dd></div>
      <div><dt>Entidad</dt><dd>${escapeHtml(nombreEntidad(entidades, pago))}</dd></div>
      <div><dt>Monto</dt><dd>${escapeHtml(formatearMonto(pago?.monto ?? 0))}</dd></div>
      <div><dt>Asiento vinculado</dt><dd>${escapeHtml(asiento || 'Sin asiento vinculado')}</dd></div>
    </dl>
  </section>`;
}

export function renderizarPagos(contexto = {}) {
  const sesion = contexto.sesion ?? null;
  if (!tieneAccesoVista(sesion)) {
    return `<section class="vista-pagos" data-vista="pagos">${renderizarMensaje('error', 'Acceso no disponible')}</section>`;
  }
  const pagos = Array.isArray(contexto.pagos) ? contexto.pagos : [];
  const entidades = Array.isArray(contexto.entidades) ? contexto.entidades : [];
  const resultado = filtrarPagosDetallado(pagos, entidades, contexto.valoresFiltros ?? {}, contexto.fechaReferencia);
  const resumen = resumirPagos(pagos, contexto.fechaReferencia);
  const alertas = alertasDeVencimientos(pagos, entidades, contexto.fechaReferencia);
  const columnas = [
    { clave: 'numero', etiqueta: 'Número' },
    { clave: 'fecha', etiqueta: 'Fecha' },
    { clave: 'tercero', etiqueta: 'Tercero', ocultarEnMovil: true },
    { clave: 'concepto', etiqueta: 'Concepto' },
    { clave: 'monto', etiqueta: 'Monto (CLP)' },
    { clave: 'estado', etiqueta: 'Estado' },
    { clave: 'vencimiento', etiqueta: 'Vencimiento' }
  ];
  const tabla = renderizarTabla({
    columnas,
    registros: resultado.registros.map((pago) => ({
      ...pago,
      tercero: nombreEntidad(entidades, pago),
      estado: calcularEstadoPago(pago, contexto.fechaReferencia)
    })),
    tipo: 'pago',
    permisos: contexto.permisos ?? sesion,
    acciones: true,
    estado: contexto.estado ?? 'listo',
    mensaje: contexto.mensaje ?? '',
    orden: contexto.orden ?? null,
    sentido: contexto.sentido ?? 'asc',
    ancho: contexto.ancho ?? 'escritorio'
  });
  const detalle = contexto.pagoSeleccionado ? renderizarDetallePago(contexto.pagoSeleccionado, entidades) : '';
  return `<section class="vista-pagos" data-vista="pagos" aria-labelledby="titulo-pagos">
    <header class="cabecera-vista"><h1 id="titulo-pagos">Pagos y cobros</h1>${renderizarBoton({ etiqueta: 'Registrar pago o cobro', accion: 'crear-pago', modificador: 'primario' })}</header>
    ${renderizarResumenPagos(resumen)}
    ${renderizarAlertasVencimientos(alertas)}
    ${renderizarFormularioPago({ pago: contexto.pago ?? {}, entidades, errores: contexto.errores ?? {} })}
    ${renderizarFiltros({ tipo: 'pagos' }, contexto.valoresFiltros ?? {})}
    ${renderizarResultadoFiltrado(resultado)}
    ${resultado.sinResultados ? '<p class="estado-vacio" data-estado-vacio-filtro role="status">No hay pagos para el estado seleccionado.</p>' : ''}
    <div data-lista-pagos>${tabla}</div>
    ${detalle}
  </section>`;
}
