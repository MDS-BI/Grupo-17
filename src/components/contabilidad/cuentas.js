import { arbolCuentas } from '../../contabilidad/cuentas.js';
import { filtrarCuentas } from '../../contabilidad/filtros-movimientos.js';
import { obtenerPermiso, puedeEditar, puedeEliminar, tieneAcceso } from '../../contabilidad/permisos.js';
import { renderizarMensaje } from '../alertas.js';
import { renderizarFiltros, renderizarResultadoFiltrado } from '../filtros.js';
import { renderizarFormularioCuenta } from '../formularios.js';
import { obtenerMapaNavegacion } from '../menu.js';
import { renderizarTabla } from '../tabla.js';
import { escapeHtml, renderizarBoton } from '../utiles.js';

function rolDe(sesion) {
  return String(sesion?.rolId ?? sesion?.rol_id ?? sesion?.rol ?? '').toLowerCase();
}

function tieneAccesoVista(sesion) {
  if (!sesion) return true;
  const rolId = rolDe(sesion);
  const roles = obtenerMapaNavegacion().cuentas.roles;
  return tieneAcceso('cuentas', sesion) && (!rolId || roles.includes(rolId));
}

function aplanarCuentas(nodos, nivel = 0) {
  return nodos.flatMap((nodo) => [
    {
      ...nodo,
      codigo: `${'— '.repeat(nivel)}${nodo?.codigo ?? ''}`.trim(),
      nivel,
      estado: nodo?.estado ?? 'activo'
    },
    ...aplanarCuentas(nodo?.hijas ?? [], nivel + 1)
  ]);
}

function botonAccion(etiqueta, accion, modificador, cuenta) {
  return `<button type="button" class="btn-accion btn-accion-${modificador}" data-accion-tabla data-accion="${accion}" data-id="${escapeHtml(cuenta?.id ?? cuenta?.codigo ?? '')}" aria-label="${escapeHtml(etiqueta)}">${escapeHtml(etiqueta)}</button>`;
}

export function renderizarCuentas(contexto = {}) {
  const sesion = contexto.sesion ?? null;
  if (!tieneAccesoVista(sesion)) {
    return `<section class="vista-cuentas" data-vista="cuentas">${renderizarMensaje('error', 'Acceso no disponible')}</section>`;
  }
  const cuentas = Array.isArray(contexto.cuentas) ? contexto.cuentas : [];
  const resultado = filtrarCuentas(cuentas, contexto.valoresFiltros ?? {});
  const registros = aplanarCuentas(arbolCuentas(resultado.registros));
  const permiso = sesion ? obtenerPermiso('cuentas', sesion) : null;
  const editable = sesion ? puedeEditar('cuentas', sesion) : true;
  const eliminable = sesion ? puedeEliminar('cuentas', sesion) : true;
  const accionesFila = (cuenta) => [
    botonAccion('Ver detalle', 'ver-detalle', 'neutro', cuenta),
    editable ? botonAccion('Editar', 'editar', 'primario', cuenta) : '',
    eliminable ? botonAccion('Eliminar', 'eliminar', 'peligro', cuenta) : ''
  ].filter(Boolean).join('');
  const columnas = [
    { clave: 'codigo', etiqueta: 'Código' },
    { clave: 'nombre', etiqueta: 'Nombre' },
    { clave: 'tipo', etiqueta: 'Tipo' },
    { clave: 'estado', etiqueta: 'Estado' },
    { clave: 'acciones', etiqueta: 'Acciones', tipo: 'html' }
  ];
  const tabla = renderizarTabla({
    columnas,
    registros: registros.map((cuenta) => ({ ...cuenta, acciones: `<div class="acciones-tabla" data-acciones-tabla role="group" aria-label="Acciones de la cuenta">${accionesFila(cuenta)}</div>` })),
    tipo: 'cuenta',
    permisos: permiso,
    acciones: false,
    estado: contexto.estado ?? 'listo',
    mensaje: contexto.mensaje ?? '',
    orden: contexto.orden ?? null,
    sentido: contexto.sentido ?? 'asc',
    ancho: contexto.ancho ?? 'escritorio'
  });
  const crear = editable
    ? renderizarBoton({ etiqueta: 'Crear cuenta', accion: 'crear-cuenta', modificador: 'primario' })
    : '';
  return `<section class="vista-cuentas" data-vista="cuentas" aria-labelledby="titulo-cuentas">
    <header class="cabecera-vista"><h1 id="titulo-cuentas">Cuentas contables</h1>${crear}</header>
    ${renderizarFormularioCuenta({
      cuenta: contexto.cuenta ?? {},
      cuentas,
      errores: contexto.errores ?? {}
    })}
    ${renderizarFiltros({ tipo: 'cuentas', periodos: contexto.periodos ?? [] }, contexto.valoresFiltros ?? {})}
    ${renderizarResultadoFiltrado(resultado, { mostrarMonto: false })}
    ${tabla}
  </section>`;
}
