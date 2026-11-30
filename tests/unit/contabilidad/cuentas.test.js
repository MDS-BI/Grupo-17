import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { instalarAlmacen } from '../../setup/contabilidad.js';
import { CLAVES, cargarColeccion, cargarDatosEjemplo } from '../../../src/contabilidad/almacenamiento.js';
import {
  actualizarCuenta, crearCuenta, eliminarCuenta, esCuentaHoja,
  obtenerCuenta, obtenerCuentas, obtenerCatalogoJerarquico
} from '../../../src/contabilidad/cuentas.js';

describe('cuentas contables', () => {
  beforeEach(() => {
    instalarAlmacen();
    cargarDatosEjemplo();
  });

  afterEach(() => {
    instalarAlmacen();
  });

  it('crea cuentas con normal balance según el tipo', () => {
    const cuenta = crearCuenta({ code: '1040', name: 'Caja chica', type: 'activo' });
    expect(cuenta.id).toBe('cue-1');
    expect(cuenta.normalBalance).toBe('debit');
    expect(obtenerCuentas()).toHaveLength(13);
    expect(crearCuenta({ code: '6030', name: 'Publicidad', type: 'gasto' }).normalBalance).toBe('debit');
    expect(crearCuenta({ code: '2030', name: 'Acreedores', type: 'pasivo' }).normalBalance).toBe('credit');
  });

  it('rechaza códigos duplicados y tipos inválidos', () => {
    expect(() => crearCuenta({ code: '1010', name: 'Otra caja', type: 'activo' }))
      .toThrow('ya existe');
    expect(() => crearCuenta({ code: '9999', name: 'Sin tipo', type: 'otro' }))
      .toThrow('no es válido');
  });

  it('construye catálogo jerárquico y detecta hojas', () => {
    crearCuenta({ id: 'cue-1000', code: '1000', name: 'Activo corriente', type: 'activo', isLeaf: false });
    crearCuenta({ id: 'cue-1040', code: '1040', name: 'Caja chica', type: 'activo', parent_id: 'cue-1000' });
    const arbol = obtenerCatalogoJerarquico();
    const padre = arbol.find((nodo) => nodo.code === '1000');
    expect(padre.hijos).toHaveLength(1);
    expect(padre.hijos[0].code).toBe('1040');
    expect(esCuentaHoja('cue-1000')).toBe(false);
    expect(esCuentaHoja('cue-1040')).toBe(true);
  });

  it('inactiva cuentas con movimientos o hijas en lugar de borrarlas', () => {
    const conMovimiento = eliminarCuenta('cue-1020');
    expect(conMovimiento.status).toBe('inactiva');
    expect(obtenerCuenta('cue-1020')).not.toBeNull();

    crearCuenta({ id: 'cue-1000', code: '1000', name: 'Activo corriente', type: 'activo', isLeaf: false });
    crearCuenta({ id: 'cue-1040', code: '1040', name: 'Caja chica', type: 'activo', parent_id: 'cue-1000' });
    const conHija = eliminarCuenta('cue-1000');
    expect(conHija.status).toBe('inactiva');
    expect(obtenerCuenta('cue-1000')).not.toBeNull();
  });

  it('elimina cuentas sin movimientos y conserva hallazgos en almacenamiento', () => {
    eliminarCuenta('cue-1010');
    expect(obtenerCuenta('cue-1010')).toBeNull();
    expect(cargarColeccion(CLAVES.cuentas, []).some((cuenta) => cuenta.code === '1010')).toBe(false);
    expect(() => eliminarCuenta('cue-9999')).toThrow('No se encontró');
  });

  it('actualiza tipo y recalcula saldo normal', () => {
    const actualizada = actualizarCuenta('cue-1010', { name: 'Caja general', type: 'pasivo' });
    expect(actualizada.name).toBe('Caja general');
    expect(actualizada.normalBalance).toBe('credit');
    expect(() => actualizarCuenta('cue-9999', { name: 'Inexistente' })).toThrow('No se encontró');
  });
});
