import { renderizarMensaje } from '../alertas.js';
import { renderizarConfirmacion } from '../formularios.js';
import { renderizarBoton } from '../utiles.js';

function esAdministrador(sesion) {
  if (!sesion) return true;
  const rol = String(sesion?.rolId ?? sesion?.rol_id ?? sesion?.rol ?? '').toLowerCase();
  return rol === 'administrador';
}

export function renderizarEstadoDatosDemo(estado = {}) {
  const mensaje = textoEstado(estado);
  if (!mensaje) return '';
  return renderizarMensaje(estado.tipo ?? 'informacion', mensaje);
}

function textoEstado(estado) {
  if (typeof estado === 'string') return estado;
  return String(estado?.mensaje ?? '').trim();
}

export function renderizarDatosDemo(contexto = {}) {
  if (!esAdministrador(contexto.sesion ?? null)) {
    return `<section class="datos-demo" data-datos-demo>${renderizarMensaje('error', 'Acceso no disponible')}</section>`;
  }
  const confirmacion = contexto.confirmacion
    ? renderizarConfirmacion(
      '¿Desea continuar con la acción sobre los datos de ejemplo?',
      { Registros: contexto.cantidadRegistros ?? 'No especificado' }
    )
    : '';
  return `<section class="datos-demo" data-datos-demo aria-labelledby="titulo-datos-demo">
    <header><h2 id="titulo-datos-demo">Datos de ejemplo</h2><p>El módulo funciona solo en la sesión del navegador.</p></header>
    ${renderizarEstadoDatosDemo(contexto.estado ?? {})}
    <div class="acciones-datos-demo" role="group" aria-label="Acciones sobre los datos de ejemplo">
      ${renderizarBoton({ etiqueta: 'Cargar datos de ejemplo', accion: 'cargar-datos', modificador: 'primario' })}
      ${renderizarBoton({ etiqueta: 'Restablecer datos', accion: 'restablecer-datos', modificador: 'neutro' })}
    </div>
    ${confirmacion}
  </section>`;
}
