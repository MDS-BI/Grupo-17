import { userConfig } from '../module-config.js';

import { ROLES_SEMILLA } from '../contabilidad/roles.js';
import { renderizarMenu } from './menu.js';

function documentoActivo() {
  return typeof document === 'undefined' ? null : document;
}

function texto(valor) {
  return valor === null || valor === undefined ? '' : String(valor);
}

function nombreRol(sesion) {
  const id = texto(sesion?.rolId);
  return ROLES_SEMILLA.find((rol) => rol.id === id)?.nombre ?? (id === '' ? 'Sin rol' : id);
}

export function actualizarEncabezado(sesion) {
  const doc = documentoActivo();
  if (!doc) return null;
  const modulo = doc.querySelector('[data-encabezado-modulo]');
  if (modulo) modulo.textContent = texto(userConfig?.moduleName) || 'Contabilidad y Finanzas';
  const nombreEmpresa = texto(userConfig?.nombreEmpresa);
  const etiquetaEmpresa = doc.querySelector('[data-nombre-empresa]');
  if (etiquetaEmpresa) etiquetaEmpresa.textContent = nombreEmpresa;
  const logo = doc.querySelector('[data-logo-empresa]');
  if (logo) {
    logo.setAttribute('role', 'img');
    logo.setAttribute('aria-label', `Logo de ${nombreEmpresa}`);
  }
  const nombre = doc.querySelector('#usuario-nombre');
  if (nombre) nombre.textContent = texto(sesion?.usuarioNombre) || 'Usuario';
  const rol = doc.querySelector('#usuario-rol');
  if (rol) rol.textContent = nombreRol(sesion);
  return doc.querySelector('.encabezado-app') || modulo;
}

export function configurarMenuMovil() {
  const doc = documentoActivo();
  if (!doc) return null;
  const boton = doc.querySelector('#menu-toggle') || doc.querySelector('[data-menu-movil]');
  if (!boton) return null;
  if (boton.dataset.menuConfigurado === 'true') return boton;
  boton.dataset.menuConfigurado = 'true';
  const menu = doc.querySelector('#menu-principal') || doc.querySelector('[data-menu]');
  const cerrar = () => {
    boton.setAttribute('aria-expanded', 'false');
    boton.setAttribute('aria-label', 'Mostrar menú principal');
    if (menu) menu.classList.remove('menu-abierto');
  };
  boton.addEventListener('click', () => {
    const abierto = boton.getAttribute('aria-expanded') === 'true';
    if (abierto) {
      cerrar();
      return;
    }
    boton.setAttribute('aria-expanded', 'true');
    boton.setAttribute('aria-label', 'Ocultar menú principal');
    if (menu) menu.classList.add('menu-abierto');
  });
  doc.addEventListener('navegacion:seccion-cambiada', cerrar);
  return boton;
}

export function renderizarShell(sesion) {
  const doc = documentoActivo();
  if (!doc) return null;
  const app = doc.querySelector('#pantalla-app') || doc.querySelector('.app-shell');
  const acceso = doc.querySelector('#pantalla-acceso') || doc.querySelector('[data-acceso="formulario"]');
  if (app) app.hidden = false;
  if (acceso) acceso.hidden = true;
  actualizarEncabezado(sesion);
  renderizarMenu(sesion);
  configurarMenuMovil();
  return app;
}

export function ocultarShell() {
  const doc = documentoActivo();
  if (!doc) return null;
  const app = doc.querySelector('#pantalla-app') || doc.querySelector('.app-shell');
  const acceso = doc.querySelector('#pantalla-acceso') || doc.querySelector('[data-acceso="formulario"]');
  if (app) app.hidden = true;
  if (acceso) acceso.hidden = false;
  const boton = doc.querySelector('#menu-toggle') || doc.querySelector('[data-menu-movil]');
  if (boton) {
    boton.setAttribute('aria-expanded', 'false');
    boton.setAttribute('aria-label', 'Mostrar menú principal');
  }
  const menu = doc.querySelector('#menu-principal') || doc.querySelector('[data-menu]');
  if (menu) menu.classList.remove('menu-abierto');
  return app;
}
