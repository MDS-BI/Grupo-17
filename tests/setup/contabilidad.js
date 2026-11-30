import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { vi } from 'vitest';
import { CLAVES } from '../../src/contabilidad/almacenamiento.js';

export const CREDENCIALES = {
  administrador: { rut: '11.111.111-1', contraseña: 'Admin2026!' },
  contador: { rut: '22.222.222-2', contraseña: 'Contador2026!' },
  tesorero: { rut: '33.333.333-3', contraseña: 'Tesorero2026!' },
  auditor: { rut: '44.444.444-4', contraseña: 'Auditor2026!' }
};

const RUTA_INDEX = new URL('../../index.html', import.meta.url);

const CLAVES_COLECCION = {
  cuentas: CLAVES.cuentas,
  asientos: CLAVES.asientos,
  lineas: CLAVES.lineas,
  pagos: CLAVES.pagos,
  periodos: CLAVES.periodos,
  entidades: CLAVES.entidades,
  documentos: CLAVES.documentos,
  usuarios: CLAVES.usuarios,
  roles: CLAVES.roles,
  auditoria: CLAVES.auditoria,
  sesion: CLAVES.sesion,
  inicializado: CLAVES.inicializado,
  vistaActiva: CLAVES.vistaActiva
};

class AlmacenMemoria {
  constructor() {
    this.datos = new Map();
  }

  getItem(clave) {
    return this.datos.has(clave) ? this.datos.get(clave) : null;
  }

  setItem(clave, valor) {
    this.datos.set(clave, String(valor));
  }

  removeItem(clave) {
    this.datos.delete(clave);
  }

  clear() {
    this.datos.clear();
  }

  key(indice) {
    return Array.from(this.datos.keys())[indice] ?? null;
  }

  get length() {
    return this.datos.size;
  }
}

function definirGlobal(clave, valor) {
  Object.defineProperty(globalThis, clave, {
    value: valor,
    configurable: true,
    writable: true
  });
}

export function instalarAlmacen() {
  const almacen = {
    sessionStorage: new AlmacenMemoria(),
    localStorage: new AlmacenMemoria()
  };
  definirGlobal('sessionStorage', almacen.sessionStorage);
  definirGlobal('localStorage', almacen.localStorage);
  return almacen;
}

export function crearDom() {
  const html = readFileSync(RUTA_INDEX, 'utf8').replace(
    '<script type="module" src="/src/main.js"></script>',
    ''
  );
  const dom = new JSDOM(html, { url: 'http://localhost:5173/', pretendToBeVisual: true });
  definirGlobal('window', dom.window);
  definirGlobal('document', dom.window.document);
  definirGlobal('location', dom.window.location);
  definirGlobal('sessionStorage', dom.window.sessionStorage);
  definirGlobal('localStorage', dom.window.localStorage);
  definirGlobal('HTMLFormElement', dom.window.HTMLFormElement);
  definirGlobal('Element', dom.window.Element);
  definirGlobal('FormData', dom.window.FormData);
  return dom;
}

export function qs(id, dom = globalThis.document) {
  const documento = dom?.window?.document ?? dom?.document ?? dom;
  return documento?.getElementById?.(id) ?? null;
}

function vaciarAlmacen(almacen) {
  for (const clave of Object.keys(almacen)) {
    if (typeof almacen.getItem(clave) === 'string') almacen.removeItem(clave);
  }
  const claves = [];
  for (let indice = 0; indice < almacen.length; indice += 1) {
    const clave = almacen.key(indice);
    if (clave) claves.push(clave);
  }
  claves.forEach((clave) => almacen.removeItem(clave));
}

function aplicarConfiguracion(config) {
  const valores = { ...config };
  if (valores.vacio) {
    Object.assign(valores, {
      cuentas: [], asientos: [], lineas: [], pagos: [], periodos: [],
      entidades: [], documentos: [], auditoria: [], sesion: null, inicializado: true
    });
  }
  Object.entries(valores).forEach(([clave, valor]) => {
    if (valor === undefined) return;
    const destino = CLAVES_COLECCION[clave]
      || (Object.values(CLAVES).includes(clave) ? clave : null);
    if (destino) globalThis.sessionStorage.setItem(destino, JSON.stringify(valor));
  });
}

function despacharSubmit(formulario, ventana) {
  formulario.dispatchEvent(new ventana.Event('submit', { bubbles: true, cancelable: true }));
}

function despacharClick(elemento, ventana) {
  elemento.dispatchEvent(new ventana.MouseEvent('click', { bubbles: true, cancelable: true }));
}

export function hacerClick(elemento, ventana = globalThis.window) {
  elemento.dispatchEvent(new ventana.MouseEvent('click', { bubbles: true, cancelable: true }));
}

export function enviarFormulario(formulario, ventana = globalThis.window) {
  formulario.dispatchEvent(new ventana.Event('submit', { bubbles: true, cancelable: true }));
}

export async function bootContabilidad(config = {}, opciones = {}) {
  vi.resetModules();
  const dom = crearDom();
  vaciarAlmacen(globalThis.sessionStorage);
  vaciarAlmacen(globalThis.localStorage);
  aplicarConfiguracion(config);
  const modulo = await import('../../src/app.js');
  const estadoApp = modulo.boot(opciones);
  const documento = dom.window.document;
  const app = { ...modulo, estado: estadoApp };

  if (opciones.autenticar !== false && !estadoApp.sesion) {
    const rol = opciones.usuario || 'administrador';
    const credenciales = CREDENCIALES[rol] || CREDENCIALES.administrador;
    const rut = qs('input-rut', documento);
    const contraseña = qs('input-contraseña', documento);
    const formulario = qs('form-acceso', documento);
    if (rut && contraseña && formulario) {
      rut.value = credenciales.rut;
      contraseña.value = credenciales.contraseña;
      despacharSubmit(formulario, dom.window);
    }
  }

  if (opciones.vista && app.obtenerEstadoApp().sesion) {
    const enlace = documento.querySelector(`[data-vista="${opciones.vista}"]`);
    if (enlace) despacharClick(enlace, dom.window);
    else if (opciones.vista === 'auditoria') {
      const boton = documento.querySelector('[data-accion="verAuditoria"]');
      if (boton) despacharClick(boton, dom.window);
    }
  }

  return {
    dom,
    app,
    ventana: dom.window,
    documento,
    almacen: {
      sessionStorage: dom.window.sessionStorage,
      localStorage: dom.window.localStorage
    }
  };
}
