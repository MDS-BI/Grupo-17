import { describe, it, expect } from 'vitest';
import {
  NOMBRE_EMPRESA,
  IDENTIDAD_EMPRESA,
  paleta,
  PALETA_ESTADOS,
  iconoSeccion,
  ordenarRegistros,
  confirmarEliminacion,
  obtenerOpcionesMenu
} from '../../../src/contabilidad/interfaz-config.js';

describe('identidad y paleta compartidas', () => {
  it('fija el nombre y la identidad corporativa', () => {
    expect(NOMBRE_EMPRESA).toBe('Comercial Los Andes SpA');
    expect(IDENTIDAD_EMPRESA.nombre).toBe(NOMBRE_EMPRESA);
    expect(IDENTIDAD_EMPRESA.ariaLabel).toBe('Logo de Comercial Los Andes SpA');
  });

  it('define tokens semánticos y clases de estado', () => {
    expect(paleta.exito).toBe('#16794c');
    expect(paleta.error).toBe('#b42318');
    expect(PALETA_ESTADOS.aprobado).toBe('estado-ok');
    expect(PALETA_ESTADOS.vencido).toBe('estado-error');
    expect(iconoSeccion('cuentas')).toBe('☰');
  });
});

describe('ordenación de registros', () => {
  const registros = [
    { id: 1, fecha: '2026-12-01', montoCentavos: 3000, estado: 'aprobado', nombre: 'Álvarez' },
    { id: 2, fecha: '2026-10-01', montoCentavos: -1500, estado: 'borrador', nombre: 'beta' },
    { id: 3, fecha: '2026-11-01', montoCentavos: 2000, estado: 'pendiente', nombre: 'zeta' }
  ];

  it('ordena fechas ISO en ambos sentidos sin mutar la entrada', () => {
    const original = [...registros];
    expect(ordenarRegistros(registros, 'fecha').map((registro) => registro.id)).toEqual([2, 3, 1]);
    expect(ordenarRegistros(registros, 'fecha', 'desc').map((registro) => registro.id)).toEqual([1, 3, 2]);
    expect(registros).toEqual(original);
    expect(ordenarRegistros(registros, 'fecha')[0]).not.toBe(registros[0]);
  });

  it('ordena montos en centavos y estados por su jerarquía', () => {
    expect(ordenarRegistros(registros, 'montoCentavos').map((registro) => registro.id)).toEqual([2, 3, 1]);
    expect(ordenarRegistros(registros, 'montoCentavos', 'desc').map((registro) => registro.id)).toEqual([1, 3, 2]);
    expect(ordenarRegistros(registros, 'estado').map((registro) => registro.id)).toEqual([2, 3, 1]);
    expect(ordenarRegistros(registros, 'estado', 'desc').map((registro) => registro.id)).toEqual([1, 3, 2]);
  });

  it('ordena texto ignorando tildes y conserva el orden estable de equivalentes', () => {
    expect(ordenarRegistros(registros, 'nombre').map((registro) => registro.id)).toEqual([1, 2, 3]);
    const empatados = [{ id: 'a', nombre: 'Ana' }, { id: 'b', nombre: 'ana' }];
    expect(ordenarRegistros(empatados, 'nombre').map((registro) => registro.id)).toEqual(['a', 'b']);
  });
});

describe('opciones de menú', () => {
  const permisos = [
    { seccion: 'pagos', acceso: 'escritura', acciones: ['crear'], visibleEnMenu: true },
    { seccion: 'reportes', acceso: 'lectura', acciones: [], visibleEnMenu: true },
    { seccion: 'cuentas', acceso: 'lectura', acciones: [], visibleEnMenu: false },
    { seccion: 'auditoria', acceso: 'lectura', acciones: [], visibleEnMenu: true }
  ];

  it('deriva las secciones permitidas y excluye las ocultas', () => {
    const opciones = obtenerOpcionesMenu(permisos, 'auditor');
    expect(opciones.map((opcion) => opcion.seccion)).toEqual(['pagos', 'reportes', 'auditoria']);
    expect(opciones[0].etiqueta).toBe('Pagos y cobros');
    expect(opciones[0].pantalla).toBe('pagos');
    expect(opciones[0].acciones).toEqual(['crear']);
    expect(opciones.every((opcion) => opcion.rolId === 'auditor')).toBe(true);
  });

  it('produce las mismas opciones desde permisos de sesión y con distinto orden de entrada', () => {
    const opciones = obtenerOpcionesMenu(permisos, 'auditor');
    const desdeSesion = obtenerOpcionesMenu({ permisos, rolId: 'auditor' }, 'auditor');
    const reordenados = obtenerOpcionesMenu([...permisos].reverse(), 'auditor');
    expect(desdeSesion).toEqual(opciones);
    expect(reordenados).toEqual(opciones);
  });

  it('devuelve una lista vacía cuando no hay accesos visibles', () => {
    expect(obtenerOpcionesMenu([], 'contador')).toEqual([]);
    expect(obtenerOpcionesMenu(null, 'contador')).toEqual([]);
  });
});

describe('confirmación de eliminación', () => {
  it('usa la confirmación del entorno y respeta cancelación', () => {
    const ventanaOriginal = globalThis.window;
    try {
      globalThis.window = { confirm: (mensaje) => mensaje.includes('Cuenta de ejemplo') };
      expect(confirmarEliminacion('Cuenta de ejemplo')).toBe(true);
      expect(confirmarEliminacion('Otra cuenta')).toBe(false);
    } finally {
      globalThis.window = ventanaOriginal;
    }
  });

  it('devuelve falto si no hay confirmación disponible', () => {
    const ventanaOriginal = globalThis.window;
    const confirmacionOriginal = globalThis.confirm;
    try {
      globalThis.window = undefined;
      globalThis.confirm = undefined;
      expect(confirmarEliminacion('Cuenta de ejemplo')).toBe(false);
    } finally {
      globalThis.window = ventanaOriginal;
      globalThis.confirm = confirmacionOriginal;
    }
  });
});
