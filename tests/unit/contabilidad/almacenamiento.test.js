import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function crearAlmacen() {
  const datos = new Map();
  return {
    datos,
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
      return [...datos.keys()][indice] ?? null;
    },
    get length() {
      return datos.size;
    }
  };
}

const semilla = {
  periodos: [{ id: 'per-1', nombre: '2026-10' }],
  cuentas: [{ id: 'cuenta-1', codigo: '1000' }],
  asientos: [{ id: 'as-1', numero: 1 }],
  lineas: [{ id: 'lin-1', cuentaId: 'cuenta-1' }],
  pagos: [{ id: 'pago-1', numero: 'PAG-1' }],
  entidades: [{ id: 'ent-1', nombre: 'Cliente', codigo: 'CLI-1' }],
  documentos: [],
  usuarios: [{ rut: '11.111.111-1' }],
  roles: [{ id: 'administrador' }],
  auditoria: []
};

vi.mock('../../../src/contabilidad/semilla.js', () => ({
  crearDatosSemilla: vi.fn((fecha) => ({ ...semilla, fecha }))
}));

let modulo;
let fabricaSemilla;

beforeEach(async () => {
  globalThis.sessionStorage = crearAlmacen();
  globalThis.localStorage = crearAlmacen();
  vi.resetModules();
  modulo = await import('../../../src/contabilidad/almacenamiento.js');
  ({ crearDatosSemilla: fabricaSemilla } = await import('../../../src/contabilidad/semilla.js'));
  fabricaSemilla.mockClear();
});

afterEach(() => {
  delete globalThis.sessionStorage;
  delete globalThis.localStorage;
});

describe('almacenamiento contable', () => {
  it('expone las claves y las colecciones contractuales', () => {
    expect(modulo.CLAVES_CONTABILIDAD.CUENTAS).toBe('erp_contabilidad:cuentas');
    expect(modulo.CLAVES_CONTABILIDAD.SEMILLA).toBe('erp_contabilidad:semilla-inicializada');
    modulo.guardarColeccion('cuentas', [{ id: 'c-1' }]);
    expect(modulo.cargarColeccion('cuentas')).toEqual([{ id: 'c-1' }]);
    expect(modulo.cargarColeccion('pagos', 'vacio')).toBe('vacio');
  });

  it('siembra los datos solo la primera vez', () => {
    expect(modulo.obtenerEstadoSemilla()).toBe(false);
    expect(modulo.inicializarAlmacenContabilidad('2026-10-01')).toBe(true);
    expect(modulo.inicializarAlmacenContabilidad('2026-10-01')).toBe(false);
    expect(fabricaSemilla).toHaveBeenCalledTimes(1);
    expect(fabricaSemilla).toHaveBeenCalledWith('2026-10-01');
    expect(modulo.cargarColeccion('cuentas')).toEqual(semilla.cuentas);
    expect(JSON.parse(globalThis.sessionStorage.getItem('erp_base_module:entities'))).toEqual(semilla.entidades);
    expect(modulo.obtenerEstadoSemilla()).toBe(true);
  });

  it('permite recargar y reemplazar datos de forma determinista', () => {
    modulo.cargarSemilla('2026-10-01');
    const primero = modulo.cargarColeccion('asientos');
    modulo.cargarSemilla('2026-10-01');
    expect(modulo.cargarColeccion('asientos')).toEqual(primero);

    modulo.reemplazarDatos({ cuentas: [{ id: 'nueva' }] }, '2026-10-01');
    expect(modulo.cargarColeccion('cuentas')).toEqual([{ id: 'nueva' }]);
  });

  it('guarda y borra la sesión activa', () => {
    expect(modulo.leerSesion()).toBeNull();
    modulo.guardarSesion({ id: 'ses-1', rolId: 'administrador' });
    expect(modulo.leerSesion()).toEqual({ id: 'ses-1', rolId: 'administrador' });
    modulo.borrarSesion();
    expect(modulo.leerSesion()).toBeNull();
  });

  it('restablece finanzas sin perder usuarios ni roles', () => {
    modulo.cargarSemilla('2026-10-01');
    modulo.guardarSesion({ id: 'ses-1' });
    modulo.restablecerDatos('2026-10-01');
    expect(modulo.cargarColeccion('cuentas')).toEqual([]);
    expect(modulo.cargarColeccion('asientos')).toEqual([]);
    expect(modulo.cargarColeccion('usuarios')).toEqual(semilla.usuarios);
    expect(modulo.cargarColeccion('roles')).toEqual(semilla.roles);
    expect(modulo.leerSesion()).toEqual({ id: 'ses-1' });
  });

  it('limpia únicamente las claves contables', () => {
    modulo.guardarColeccion('cuentas', [{ id: 'c-1' }]);
    globalThis.sessionStorage.setItem('erp_base_module:entities', '[]');
    modulo.limpiarTodoContabilidad();
    expect(modulo.cargarColeccion('cuentas')).toEqual([]);
    expect(globalThis.sessionStorage.getItem('erp_base_module:entities')).toBe('[]');
  });
});
