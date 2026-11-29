import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { vi } from 'vitest';

const RUT_ADMINISTRADOR = '11.111.111-1';
const CONTRASEÑA_ADMINISTRADOR = 'Admin2026!';

function esAlmacen(valor) {
  return Boolean(valor)
    && typeof valor.getItem === 'function'
    && typeof valor.setItem === 'function'
    && typeof valor.removeItem === 'function';
}

function crearAlmacenMemoria() {
  const datos = new Map();
  return {
    getItem(clave) {
      const texto = String(clave);
      return datos.has(texto) ? datos.get(texto) : null;
    },
    setItem(clave, valor) {
      datos.set(String(clave), String(valor));
    },
    removeItem(clave) {
      datos.delete(String(clave));
    },
    clear() {
      datos.clear();
    },
    key(indice) {
      return Array.from(datos.keys())[Number(indice)] ?? null;
    },
    get length() {
      return datos.size;
    }
  };
}

function almacenDe(ventana, nombre) {
  try {
    const valor = ventana?.[nombre];
    return esAlmacen(valor) ? valor : null;
  } catch {
    return null;
  }
}

function fijarAlmacen(ventana, nombre, almacen) {
  if (!ventana || almacenDe(ventana, nombre) === almacen) return;
  try {
    Object.defineProperty(ventana, nombre, { value: almacen, configurable: true });
  } catch {
    return;
  }
}

export function instalarAlmacen() {
  const ventana = globalThis.window;
  const sesion = almacenDe(ventana, 'sessionStorage')
    ?? (esAlmacen(globalThis.sessionStorage) ? globalThis.sessionStorage : crearAlmacenMemoria());
  const local = almacenDe(ventana, 'localStorage')
    ?? (esAlmacen(globalThis.localStorage) ? globalThis.localStorage : crearAlmacenMemoria());
  globalThis.sessionStorage = sesion;
  globalThis.localStorage = local;
  fijarAlmacen(ventana, 'sessionStorage', sesion);
  fijarAlmacen(ventana, 'localStorage', local);
  return { sessionStorage: sesion, localStorage: local };
}

export function crearDom() {
  const ruta = resolve(process.cwd(), 'index.html');
  const contenido = readFileSync(ruta, 'utf8');
  const dom = new JSDOM(contenido, { url: 'http://localhost/', pretendToBeVisual: true });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.CustomEvent = dom.window.CustomEvent;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.Node = dom.window.Node;
  instalarAlmacen();
  return { window: dom.window, document: dom.window.document };
}

export function qs(id, raiz = document) {
  const texto = String(id ?? '').replace(/^#/, '');
  return raiz?.querySelector(`#${texto}`) ?? null;
}

export async function bootContabilidad(config = {}, opciones = {}) {
  vi.resetModules();
  if (typeof globalThis.document === 'undefined' || !globalThis.document.querySelector('#pantalla-acceso')) {
    crearDom();
  } else {
    instalarAlmacen();
  }

  let sesion = null;
  if (opciones.sesion !== false) {
    if (opciones.sesion && typeof opciones.sesion === 'object') {
      const { guardarSesion } = await import('../../../src/contabilidad/almacenamiento.js');
      sesion = guardarSesion({ id: 'ses-1', estado: 'autenticada', ...opciones.sesion });
    } else {
      const { iniciarSesion } = await import('../../../src/contabilidad/sesion.js');
      const resultado = iniciarSesion(RUT_ADMINISTRADOR, CONTRASEÑA_ADMINISTRADOR);
      if (resultado.error) throw new Error(resultado.error);
      sesion = resultado.sesion ?? null;
    }
  }

  const { initApp } = await import('../../../src/app.js');
  await initApp(config);
  return { window: globalThis.window, document: globalThis.document, sesion };
}
