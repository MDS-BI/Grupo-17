import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { vi } from 'vitest';

const RUTA_INDEX = resolve(process.cwd(), 'index.html');

function almacenMemoria() {
  const datos = new Map();
  return {
    getItem(clave) {
      return datos.has(String(clave)) ? datos.get(String(clave)) : null;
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
      return Array.from(datos.keys())[indice] ?? null;
    },
    get length() {
      return datos.size;
    }
  };
}

export function instalarAlmacen() {
  const sesion = almacenMemoria();
  const local = almacenMemoria();
  Object.defineProperty(globalThis, 'sessionStorage', { value: sesion, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'localStorage', { value: local, configurable: true, writable: true });
  return { sesion, local };
}

function definirGlobal(nombre, valor) {
  Object.defineProperty(globalThis, nombre, { value: valor, configurable: true, writable: true });
}

export function crearDom() {
  const html = readFileSync(RUTA_INDEX, 'utf8');
  const dom = new JSDOM(html, {
    url: 'http://localhost:5173/',
    pretendToBeVisual: true
  });
  definirGlobal('window', dom.window);
  definirGlobal('document', dom.window.document);
  definirGlobal('navigator', dom.window.navigator);
  definirGlobal('location', dom.window.location);
  definirGlobal('HTMLElement', dom.window.HTMLElement);
  definirGlobal('CustomEvent', dom.window.CustomEvent);
  definirGlobal('Event', dom.window.Event);
  definirGlobal('Blob', dom.window.Blob);
  definirGlobal('URL', dom.window.URL);
  return dom;
}

export async function bootContabilidad(config = {}, opciones = {}) {
  vi.resetModules();
  const almacenes = instalarAlmacen();
  const dom = crearDom();
  if (opciones.fechaActual) vi.setSystemTime(new Date(`${opciones.fechaActual}T12:00:00.000Z`));
  const modulo = await import('../../src/app.js');
  const fechaReferencia = opciones.fechaReferencia ?? opciones.fechaActual ?? '2026-11-29';
  const app = modulo.initApp(dom.window.document.getElementById('app'), {
    ...opciones,
    fechaReferencia
  });
  return {
    app,
    almacenes,
    dom,
    window: dom.window,
    document: dom.window.document,
    qs: (id) => dom.window.document.getElementById(id),
    modulo
  };
}

export function qs(id) {
  return globalThis.document?.getElementById?.(id) ?? null;
}
