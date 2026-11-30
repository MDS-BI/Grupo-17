import { DESCRIPCION_LOGO, MODULO_NOMBRE, NOMBRE_EMPRESA } from '../module-config.js';
import { formatearRUT } from '../contabilidad/usuarios.js';
import { atributos, escapeHtml, renderBoton } from './utiles.js';

function logotipo() {
  return `<svg class="logo-empresa" data-logo-empresa="true" viewBox="0 0 48 48" role="img" aria-label="${escapeHtml(DESCRIPCION_LOGO)}" focusable="false"><rect x="3" y="3" width="42" height="42" rx="10" fill="#17324d"></rect><path d="M14 34V14h5l10 12V14h5v20h-5L19 22v12z" fill="#ffffff"></path><path d="M31 14h4v20h-4z" fill="#8fc4e8"></path></svg>`;
}

export function renderEncabezado(sesion, opciones = {}) {
  const parametros = opciones || {};
  const perfil = sesion || {};
  const nombreUsuario = perfil.usuarioNombre || 'Usuario sin identificar';
  const rolUsuario = perfil.rolNombre || 'Sin rol asignado';
  const rutUsuario = perfil.usuarioRut ? formatearRUT(perfil.usuarioRut) : '';
  const tituloSeccion = parametros.titulo || MODULO_NOMBRE;
  const esMovil = parametros.esMovil === true;
  const menuAbierto = parametros.menuAbierto !== false;
  const iconoSeccion = parametros.icono
    ? `<span class="icono-seccion" data-icono-seccion="true" aria-hidden="true">${parametros.icono}</span>`
    : '';
  const botonMenu = esMovil
    ? `<button id="menu-toggle" type="button" class="btn btn-accion btn-secundario boton-menu" data-accion="menu" aria-controls="menu-principal" aria-expanded="${menuAbierto}">Menú</button>`
    : '';

  return `<header id="encabezado-app" class="encabezado-app" data-encabezado-modulo="true">
  <div class="encabezado-identidad">
    ${logotipo()}
    <div class="identidad-texto">
      <span class="nombre-empresa" data-nombre-empresa="true">${escapeHtml(NOMBRE_EMPRESA)}</span>
      <span class="nombre-modulo">${escapeHtml(tituloSeccion)}</span>
    </div>
  </div>
  <div class="encabezado-titulo">
    ${iconoSeccion}
    <span class="titulo-seccion">${escapeHtml(tituloSeccion)}</span>
  </div>
  <div class="encabezado-sesion" data-sesion-usuario="true">
    ${botonMenu}
    <div class="datos-usuario">
      <span id="usuario-nombre" class="usuario-nombre">${escapeHtml(nombreUsuario)}</span>
      <span id="usuario-rol" class="usuario-rol">${escapeHtml(rolUsuario)}</span>
      ${rutUsuario ? `<span id="usuario-rut" class="usuario-rut">${escapeHtml(rutUsuario)}</span>` : ''}
    </div>
    ${renderBoton({
      id: 'btn-cerrar-sesion',
      texto: 'Cerrar sesión',
      accion: 'cerrar-sesion',
      variante: 'secundario',
      datos: { cerrarSesion: true }
    })}
  </div>
</header>`;
}
