import { ROLES_SEMILLA, USUARIOS_SEMILLA } from '../contabilidad/semilla.js';
import { escapeHtml } from './utiles.js';

function rolDe(usuario) {
  return ROLES_SEMILLA.find((rol) => rol.id === (usuario.rol_id || usuario.rolId)) || { nombre: 'Rol sin nombre' };
}

function errorDe(errores, ...claves) {
  for (const clave of claves) {
    if (errores?.[clave]) return errores[clave];
  }
  return '';
}

export function renderMensajeAcceso(mensaje = '', errores = {}) {
  const textoGeneral = String(mensaje ?? '');
  const errorRut = String(errorDe(errores, 'rut') ?? '');
  const errorContrasena = String(errorDe(errores, 'contraseña', 'contrasena') ?? '');
  const tipo = textoGeneral && !errorRut && !errorContrasena ? 'error-acceso' : 'informacion-acceso';

  return `<div id="mensaje-acceso" class="mensaje-acceso ${tipo}" data-mensaje="acceso" role="${textoGeneral || errorRut || errorContrasena ? 'alert' : 'status'}" aria-live="polite">
  ${textoGeneral ? `<p class="mensaje-general">${escapeHtml(textoGeneral)}</p>` : ''}
  <span id="error-acceso-rut" class="error-campo"${errorRut ? '' : ' hidden'}>${escapeHtml(errorRut)}</span>
  <span id="error-acceso-contraseña" class="error-campo"${errorContrasena ? '' : ' hidden'}>${escapeHtml(errorContrasena)}</span>
</div>`;
}

export function renderAcceso(mensaje = '', errores = {}) {
  const usuariosDemo = (Array.isArray(USUARIOS_SEMILLA) ? USUARIOS_SEMILLA : []).map((usuario) => {
    const rol = rolDe(usuario);
    return `<tr>
      <td>${escapeHtml(rol.nombre)}</td>
      <td>${escapeHtml(usuario.rut)}</td>
      <td>${escapeHtml(usuario.contraseña)}</td>
      <td><button id="btn-demo-${escapeHtml(rol.id)}" type="button" class="btn btn-accion btn-secundario btn-demo" data-rol-demo="${escapeHtml(rol.id)}" data-rut-demo="${escapeHtml(usuario.rut)}" data-contraseña-demo="${escapeHtml(usuario.contraseña)}">Usar ${escapeHtml(rol.nombre)}</button></td>
    </tr>`;
  }).join('');

  return `<section id="pantalla-acceso" class="pantalla-acceso" data-acceso="pantalla">
  <div class="acceso-card">
    <h1>Ingreso al sistema</h1>
    <p class="acceso-descripcion">Ingrese su RUT y contraseña para continuar al módulo de Contabilidad y Finanzas.</p>
    ${renderMensajeAcceso(mensaje, errores)}
    <form id="form-acceso" class="acceso-formulario" data-acceso="formulario" novalidate>
      <div class="campo-acceso">
        <label for="input-rut">RUT</label>
        <input id="input-rut" name="rut" type="text" inputmode="numeric" autocomplete="username" placeholder="11.111.111-1" data-acceso="rut" required>
      </div>
      <div class="campo-acceso">
        <label for="input-contraseña">Contraseña</label>
        <input id="input-contraseña" name="contraseña" type="password" autocomplete="current-password" data-acceso="contraseña" required>
      </div>
      <button id="btn-ingresar" type="submit" class="btn btn-accion btn-primario" data-acceso="ingresar">Ingresar</button>
    </form>
    <div class="acceso-usuarios">
      <h2>Usuarios de demostración</h2>
      <table id="tabla-usuarios-demo" class="tabla-datos tabla-acceso">
        <thead><tr><th scope="col">Rol</th><th scope="col">RUT</th><th scope="col">Contraseña</th><th scope="col">Acción</th></tr></thead>
        <tbody>${usuariosDemo}</tbody>
      </table>
    </div>
  </div>
</section>`;
}
