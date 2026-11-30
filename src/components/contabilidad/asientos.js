import { totalesAsiento } from '../../contabilidad/asientos.js';
import { filtrarAsientosDetallado } from '../../contabilidad/filtros-movimientos.js';
import { formatearFecha, formatearFechaHora } from '../../contabilidad/fechas.js';
import { tieneAcceso } from '../../contabilidad/permisos.js';
import { renderizarMensaje } from '../alertas.js';
import { renderizarFiltros, renderizarResultadoFiltrado } from '../filtros.js';
import { renderizarFormularioAsiento } from '../formularios.js';
import { obtenerMapaNavegacion } from '../menu.js';
import { renderizarTabla } from '../tabla.js';
import { escapeHtml, formatearMonto, insigniaEstado, renderizarBoton } from '../utiles.js';

function rolDe(sesion) {
  return String(sesion?.rolId ?? sesion?.rol_id ?? sesion?.rol ?? '').toLowerCase();
}

function tieneAccesoVista(sesion) {
  if (!sesion) return true;
  const rolId = rolDe(sesion);
  const roles = obtenerMapaNavegacion().asientos.roles;
  return tieneAcceso('asientos', sesion) && (!rolId || roles.includes(rolId));
}

function nombreCuenta(cuentas, referencia) {
  const cuenta = cuentas.find((item) => (
    (item?.id ?? item?.codigo) === referencia || item?.codigo === referencia
  ));
  if (!cuenta) return String(referencia ?? '');
  return `${cuenta?.codigo ?? ''} - ${cuenta?.nombre ?? ''}`.replace(/^- /, '');
}

export function renderizarDetalleAsiento(asiento = {}, lineas = [], cuentas = []) {
  const filas = lineas.map((linea, indice) => `<tr>
    <td>${indice + 1}</td>
    <td>${escapeHtml(nombreCuenta(cuentas, linea?.cuentaId ?? linea?.cuenta ?? ''))}</td>
    <td>${escapeHtml(linea?.descripcion ?? '')}</td>
    <td class="importe">${escapeHtml(formatearMonto(linea?.debe ?? 0))}</td>
    <td class="importe">${escapeHtml(formatearMonto(linea?.haber ?? 0))}</td>
  </tr>`).join('');
  const totales = totalesAsiento(lineas);
  return `<section class="detalle-asiento" data-detalle-asiento="${escapeHtml(asiento?.id ?? '')}" aria-label="Detalle del asiento">
    <header><h3>${escapeHtml(asiento?.numero ?? '')}</h3><p>${escapeHtml(asiento?.descripcion ?? '')}</p></header>
    <dl class="datos-detalle">
      <div><dt>Fecha</dt><dd>${escapeHtml(formatearFecha(asiento?.fecha))}</dd></div>
      <div><dt>Estado</dt><dd>${insigniaEstado(asiento?.estado ?? '')}</dd></div>
      <div><dt>Periodo</dt><dd>${escapeHtml(asiento?.periodoId ?? '')}</dd></div>
    </dl>
    <table class="tabla-datos"><caption>Líneas del asiento</caption>
      <thead><tr><th scope="col">N°</th><th scope="col">Cuenta</th><th scope="col">Descripción</th><th scope="col">Debe (CLP)</th><th scope="col">Haber (CLP)</th></tr></thead>
      <tbody>${filas}</tbody>
      <tfoot><tr><th scope="row" colspan="3">Totales</th><td class="importe">${escapeHtml(formatearMonto(totales.totalDebe))}</td><td class="importe">${escapeHtml(formatearMonto(totales.totalHaber))}</td></tr></tfoot>
    </table>
  </section>`;
}

export function renderizarHistorialAsiento(eventos = []) {
  const lista = Array.isArray(eventos) ? eventos : [];
  if (lista.length === 0) return '<p class="estado-vacio" role="status">Sin historial disponible.</p>';
  const filas = lista.map((evento) => `<tr>
    <td>${escapeHtml(formatearFechaHora(evento?.fechaHora ?? evento?.fecha))}</td>
    <td>${escapeHtml(evento?.accion ?? '')}</td>
    <td>${escapeHtml(evento?.detalle ?? '')}</td>
    <td>${escapeHtml(evento?.usuarioNombre ?? evento?.usuarioRut ?? '')}</td>
  </tr>`).join('');
  return `<section class="historial-asiento" data-historial-asiento aria-label="Historial del asiento">
    <table class="tabla-datos"><caption>Historial de cambios</caption>
      <thead><tr><th scope="col">Fecha y hora</th><th scope="col">Acción</th><th scope="col">Detalle</th><th scope="col">Usuario</th></tr></thead>
      <tbody>${filas}</tbody>
    </table>
  </section>`;
}

export function renderizarAsientos(contexto = {}) {
  const sesion = contexto.sesion ?? null;
  if (!tieneAccesoVista(sesion)) {
    return `<section class="vista-asientos" data-vista="asientos">${renderizarMensaje('error', 'Acceso no disponible')}</section>`;
  }
  const asientos = Array.isArray(contexto.asientos) ? contexto.asientos : [];
  const cuentas = Array.isArray(contexto.cuentas) ? contexto.cuentas : [];
  const periodos = Array.isArray(contexto.periodos) ? contexto.periodos : [];
  const resultado = filtrarAsientosDetallado(asientos, contexto.valoresFiltros ?? {});
  const columnas = [
    { clave: 'numero', etiqueta: 'Número' },
    { clave: 'fecha', etiqueta: 'Fecha' },
    { clave: 'descripcion', etiqueta: 'Descripción' },
    { clave: 'estado', etiqueta: 'Estado' },
    { clave: 'totalDebe', etiqueta: 'Total debe (CLP)' }
  ];
  const editable = sesion ? (contexto.permisos?.acciones ?? ['editar']).includes('editar') : true;
  const tabla = renderizarTabla({
    columnas,
    registros: resultado.registros,
    tipo: 'asiento',
    permisos: contexto.permisos ?? sesion,
    acciones: true,
    estado: contexto.estado ?? 'listo',
    mensaje: contexto.mensaje ?? '',
    orden: contexto.orden ?? null,
    sentido: contexto.sentido ?? 'asc',
    ancho: contexto.ancho ?? 'escritorio'
  });
  const detalle = contexto.asientoSeleccionado
    ? renderizarDetalleAsiento(contexto.asientoSeleccionado, contexto.lineasSeleccionadas ?? [], cuentas)
    : '';
  const historial = contexto.historialSeleccionado
    ? renderizarHistorialAsiento(contexto.historialSeleccionado)
    : '';
  return `<section class="vista-asientos" data-vista="asientos" aria-labelledby="titulo-asientos">
    <header class="cabecera-vista"><h1 id="titulo-asientos">Asientos contables</h1>${editable ? renderizarBoton({ etiqueta: 'Nuevo asiento', accion: 'crear-asiento', modificador: 'primario' }) : ''}</header>
    ${renderizarFormularioAsiento({
      asiento: { ...(contexto.asiento ?? {}), periodos },
      lineas: contexto.lineas ?? [],
      cuentas,
      errores: contexto.errores ?? {}
    })}
    ${renderizarFiltros({ tipo: 'asientos', periodos }, contexto.valoresFiltros ?? {})}
    ${renderizarResultadoFiltrado(resultado)}
    ${tabla}
    ${detalle}
    ${historial}
  </section>`;
}
