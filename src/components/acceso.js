import { formatearRUT, USUARIOS_DEMO } from '../contabilidad/usuarios.js';
import { obtenerRol } from '../contabilidad/roles.js';
import { escapeHtml, renderIcono } from './utiles.js';

export function renderizarMensajeAcceso(errores = {}, mensaje = '') {
  const textoGeneral = String(mensaje ?? '').trim();
  const erroresCampo = Object.entries(errores ?? {}).filter(([, valor]) => String(valor ?? '').trim() !== '');
  if (!textoGeneral && erroresCampo.length === 0) return '';
  const general = textoGeneral
    ? `<p class="mensaje-acceso" data-error-campo="general" role="alert">${escapeHtml(textoGeneral)}</p>`
    : '';
  const campos = erroresCampo.map(([campo, valor]) => (
    `<p class="mensaje-campo" data-error-campo="${escapeHtml(campo)}" role="alert">${escapeHtml(valor)}</p>`
  )).join('');
  return `${general}${campos}`;
}

export function renderizarAcceso(contexto = {}) {
  const rut = formatearRUT(contexto.rut ?? '') || String(contexto.rut ?? '');
  const tarjetas = USUARIOS_DEMO.map((usuario) => {
    const rol = obtenerRol(usuario.rolId ?? usuario.rol_id);
    return `<button type="button" class="tarjeta-usuario-demo" data-demo-rut="${escapeHtml(usuario.rut)}" data-demo-clave="${escapeHtml(usuario.contraseña)}" data-demo-rol="${escapeHtml(usuario.rolId ?? usuario.rol_id)}" aria-label="Ingresar como ${escapeHtml(rol?.nombre ?? usuario.rolId)}">
      ${renderIcono('usuario')}
      <span class="demo-nombre">${escapeHtml(usuario.nombre)}</span>
      <span class="demo-rol">${escapeHtml(rol?.nombre ?? usuario.rolId)}</span>
      <span class="demo-rut">${escapeHtml(formatearRUT(usuario.rut))}</span>
    </button>`;
  }).join('');
  return `<section class="pantalla-acceso" aria-labelledby="titulo-acceso">
    <div class="tarjeta-acceso">
      <div class="cabecera-acceso">
        ${renderIcono('logo')}
        <h1 id="titulo-acceso">Acceso al módulo</h1>
        <p>Contabilidad y Finanzas · Comercial Los Andes SpA</p>
      </div>
      <form data-acceso="formulario" id="formulario-acceso" novalidate>
        <div class="campo-acceso">
          <label for="acceso-rut">RUT</label>
          <input id="acceso-rut" data-acceso="rut" name="rut" type="text" inputmode="text" maxlength="12" autocomplete="username" placeholder="11.111.111-1" value="${escapeHtml(rut)}" aria-describedby="mensaje-acceso" />
        </div>
        <div class="campo-acceso">
          <label for="acceso-contrasena">Contraseña</label>
          <input id="acceso-contrasena" data-acceso="contraseña" name="contraseña" type="password" autocomplete="current-password" aria-describedby="mensaje-acceso" />
        </div>
        <div id="mensaje-acceso" data-mensaje="acceso" role="status">${renderizarMensajeAcceso(contexto.errores ?? {}, contexto.mensaje ?? '')}</div>
        <button type="submit" class="btn btn-primario" data-acceso="ingresar" aria-label="Ingresar">Ingresar</button>
      </form>
      <div class="usuarios-demo" aria-label="Usuarios de demostración">
        <h2>Usuarios de demostración</h2>
        <div class="tarjetas-demo">${tarjetas}</div>
      </div>
    </div>
  </section>`;
}
