import { filtrarPeriodos } from '../../contabilidad/filtros-movimientos.js';
import { formatearFecha } from '../../contabilidad/fechas.js';
import { tieneAcceso } from '../../contabilidad/permisos.js';
import { renderizarMensaje } from '../alertas.js';
import { renderizarFiltros, renderizarResultadoFiltrado } from '../filtros.js';
import { renderizarConfirmacion, renderizarFormularioPeriodo } from '../formularios.js';
import { obtenerMapaNavegacion } from '../menu.js';
import { renderizarTabla } from '../tabla.js';
import { escapeHtml, renderizarBoton } from '../utiles.js';

function rolDe(sesion) {
  return String(sesion?.rolId ?? sesion?.rol_id ?? sesion?.rol ?? '').toLowerCase();
}

function tieneAccesoVista(sesion) {
  if (!sesion) return true;
  const rolId = rolDe(sesion);
  const roles = obtenerMapaNavegacion().periodos.roles;
  return tieneAcceso('periodos', sesion) && (!rolId || roles.includes(rolId));
}

export function renderizarConfirmacionCierre(periodo = {}) {
  const nombre = periodo?.nombre ?? periodo?.periodo ?? '';
  const id = periodo?.id ?? periodo?.periodoId ?? '';
  const mensaje = `¿Desea cerrar el periodo ${nombre}? Esta acción no se puede deshacer.`;
  const datos = {
    Periodo: nombre,
    'Fecha de inicio': formatearFecha(periodo?.startDate ?? periodo?.fechaInicio),
    'Fecha de término': formatearFecha(periodo?.endDate ?? periodo?.fechaFin)
  };
  return `<div data-periodo-id="${escapeHtml(id)}">${renderizarConfirmacion(mensaje, datos)}</div>`;
}

export function renderizarPeriodos(contexto = {}) {
  const sesion = contexto.sesion ?? null;
  if (!tieneAccesoVista(sesion)) {
    return `<section class="vista-periodos" data-vista="periodos">${renderizarMensaje('error', 'Acceso no disponible')}</section>`;
  }
  const periodos = Array.isArray(contexto.periodos) ? contexto.periodos : [];
  const resultado = filtrarPeriodos(periodos, contexto.valoresFiltros ?? {});
  const columnas = [
    { clave: 'nombre', etiqueta: 'Nombre' },
    { clave: 'periodo', etiqueta: 'Periodo' },
    { clave: 'fechaInicio', etiqueta: 'Fecha de inicio' },
    { clave: 'fechaFin', etiqueta: 'Fecha de término' },
    { clave: 'estado', etiqueta: 'Estado' }
  ];
  const registros = resultado.registros.map((periodo) => ({
    ...periodo,
    fechaInicio: periodo?.startDate ?? periodo?.fechaInicio ?? '',
    fechaFin: periodo?.endDate ?? periodo?.fechaFin ?? ''
  }));
  const tabla = renderizarTabla({
    columnas,
    registros,
    tipo: 'periodo',
    permisos: contexto.permisos ?? sesion,
    acciones: true,
    estado: contexto.estado ?? 'listo',
    mensaje: contexto.mensaje ?? '',
    orden: contexto.orden ?? null,
    sentido: contexto.sentido ?? 'asc',
    ancho: contexto.ancho ?? 'escritorio'
  });
  const confirmacion = contexto.periodoACerrar ? renderizarConfirmacionCierre(contexto.periodoACerrar) : '';
  return `<section class="vista-periodos" data-vista="periodos" aria-labelledby="titulo-periodos">
    <header class="cabecera-vista"><h1 id="titulo-periodos">Periodos contables</h1>${renderizarBoton({ etiqueta: 'Crear periodo', accion: 'crear-periodo', modificador: 'primario' })}</header>
    ${renderizarFormularioPeriodo({ periodo: contexto.periodo ?? {}, errores: contexto.errores ?? {} })}
    ${renderizarFiltros({ tipo: 'periodos' }, contexto.valoresFiltros ?? {})}
    ${renderizarResultadoFiltrado(resultado, { mostrarMonto: false })}
    ${tabla}
    ${confirmacion}
  </section>`;
}
