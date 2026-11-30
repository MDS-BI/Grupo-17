import { NOMBRE_EMPRESA } from '../contabilidad/interfaz-config.js';
import { ACCESO_SECCIONES } from '../contabilidad/permisos.js';
import { obtenerRol } from '../contabilidad/roles.js';
import { escapeHtml, renderIcono, renderizarBoton } from './utiles.js';

export function renderizarEncabezado(seccion, icono, sesion) {
  const destino = String(seccion ?? 'panel');
  const etiqueta = ACCESO_SECCIONES.find((opcion) => opcion.seccion === destino)?.etiqueta ?? destino;
  const nombreIcono = icono ?? ACCESO_SECCIONES.find((opcion) => opcion.seccion === destino)?.icono ?? 'informacion';
  const rolId = sesion?.rolId ?? sesion?.rol_id ?? sesion?.rol ?? '';
  const nombreRol = sesion?.rolNombre ?? obtenerRol(rolId)?.nombre ?? '';
  const nombreUsuario = sesion?.nombre ?? sesion?.usuarioNombre ?? '';
  const rutVisible = sesion?.rutVisible ?? sesion?.rut ?? '';
  return `<header class="encabezado-seccion" data-seccion="${escapeHtml(destino)}" aria-label="Encabezado de ${escapeHtml(etiqueta)}">
    <div class="identidad-seccion">
      <span class="icono-seccion" data-icono-seccion>${renderIcono(nombreIcono)}</span>
      <div class="texto-identidad">
        <span class="empresa">${escapeHtml(NOMBRE_EMPRESA)}</span>
        <span class="seccion-activa">${escapeHtml(etiqueta)}</span>
      </div>
    </div>
    <div class="datos-usuario" aria-label="Usuario autenticado">
      ${renderIcono('usuario')}
      <span class="nombre-usuario">${escapeHtml(nombreUsuario)}</span>
      <span class="rol-usuario">${escapeHtml(nombreRol)}</span>
      ${rutVisible ? `<span class="rut-usuario">${escapeHtml(rutVisible)}</span>` : ''}
    </div>
    ${renderizarBoton({ etiqueta: 'Cerrar sesión', accion: 'cerrar-sesion', modificador: 'neutro', extra: 'id="cerrar-sesion"' })}
  </header>`;
}
