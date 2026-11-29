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

let modulo;

beforeEach(async () => {
  globalThis.sessionStorage = crearAlmacen();
  globalThis.localStorage = crearAlmacen();
  vi.resetModules();
  modulo = await import('../../src/storage.js');
});

afterEach(() => {
  delete globalThis.sessionStorage;
  delete globalThis.localStorage;
});

describe('capa central de almacenamiento', () => {
  it('usa exclusivamente sessionStorage para leer y escribir', () => {
    expect(modulo.obtenerAlmacenSesion()).toBe(globalThis.sessionStorage);
    modulo.escribir('clave', { valor: 123 });
    expect(globalThis.sessionStorage.getItem('clave')).toBe('{"valor":123}');
    expect(modulo.leer('clave')).toEqual({ valor: 123 });
    expect(modulo.leer('ausente', 'predeterminado')).toBe('predeterminado');
  });

  it('migra las claves heredadas una sola vez sin sobrescribir datos presentes', () => {
    globalThis.localStorage.setItem('erp_base_module:entidades', JSON.stringify([{ id: 'antigua' }]));
    globalThis.localStorage.setItem('erp_base_module:documentos', JSON.stringify([{ id: 'doc-antiguo' }]));
    globalThis.sessionStorage.setItem('erp_base_module:entities', '[]');
    const lecturas = vi.spyOn(globalThis.localStorage, 'getItem');

    expect(modulo.migrarAlmacenLegado()).toBe(true);
    expect(modulo.migrarAlmacenLegado()).toBe(false);

    expect(lecturas).toHaveBeenCalledTimes(4);
    expect(JSON.parse(globalThis.sessionStorage.getItem('erp_base_module:entities'))).toEqual([]);
    expect(JSON.parse(globalThis.sessionStorage.getItem('erp_base_module:documents'))).toEqual([{ id: 'doc-antiguo' }]);
  });

  it('gestiona entidades y elimina sus documentos en cascada', () => {
    const entidad = modulo.addEntity({ nombre: 'Comercial Ejemplo', codigo: 'CLI-1', rut: '11.111.111-1' });
    expect(entidad.entity_id).toBeTruthy();
    expect(modulo.loadEntities()).toHaveLength(1);

    modulo.addDocumento({ folio: 7, entity_id: entidad.entity_id, monto: 1000 });
    expect(modulo.loadDocuments()).toHaveLength(1);

    expect(modulo.updateEntity(entidad.id, { nombre: 'Nombre actualizado' })).toMatchObject({ nombre: 'Nombre actualizado' });
    expect(modulo.deleteEntity(entidad.id)).toBe(true);
    expect(modulo.loadEntities()).toEqual([]);
    expect(modulo.loadDocuments()).toEqual([]);
  });

  it('rechaza documentos sin folio válido o sin entidad vinculada', () => {
    const entidad = modulo.addEntity({ nombre: 'Proveedor', codigo: 'PRO-1' });
    expect(() => modulo.addDocumento({ folio: 0, entity_id: entidad.entity_id })).toThrow(/folio/);
    expect(() => modulo.addDocumento({ folio: 1, entity_id: 'inexistente' })).toThrow(/entidad/);
  });

  it('elimina las claves al limpiar todo', () => {
    modulo.escribir('clave', 'valor');
    modulo.limpiarTodo();
    expect(modulo.leer('clave')).toBeNull();
  });
});
