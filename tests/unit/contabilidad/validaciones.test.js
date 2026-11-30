import { describe, expect, it } from 'vitest';
import {
  validarAsiento, validarCuenta, validarFechaEnPeriodoAbierto,
  validarPago, validarPeriodo
} from '../../../src/contabilidad/validaciones.js';
import { normalizarRUT, validarRUT } from '../../../src/contabilidad/usuarios.js';

const CUENTAS = [
  { id: 'cue-1010', code: '1010', name: 'Caja', type: 'activo', isLeaf: true, status: 'activa' },
  { id: 'cue-4010', code: '4010', name: 'Ventas', type: 'ingreso', isLeaf: true, status: 'activa' },
  { id: 'cue-5020', code: '5020', name: 'Arriendo', type: 'gasto', isLeaf: true, status: 'activa' },
  { id: 'cue-1000', code: '1000', name: 'Activo', type: 'activo', isLeaf: false, status: 'activa' },
  { id: 'cue-1030', code: '1030', name: 'Inactiva', type: 'activo', isLeaf: true, status: 'inactiva' }
];

const PERIODOS = [
  { id: 'per-2026-10', name: '2026-10', startDate: '2026-10-01', endDate: '2026-10-31', status: 'abierto' },
  { id: 'per-2026-11', name: '2026-11', startDate: '2026-11-01', endDate: '2026-11-30', status: 'abierto' },
  { id: 'per-2026-09', name: '2026-09', startDate: '2026-09-01', endDate: '2026-09-30', status: 'cerrado' }
];

describe('validaciones de acceso', () => {
  it('valida RUT chileno con dígito verificador', () => {
    expect(validarRUT('11.111.111-1')).toBe(true);
    expect(validarRUT('22.222.222-2')).toBe(true);
    expect(validarRUT('11.111.111-2')).toBe(false);
    expect(validarRUT('123')).toBe(false);
    expect(normalizarRUT('11.111.111-K')).toBe('11111111k');
  });
});

describe('validaciones contables', () => {
  it('valida cuenta, unicidad y jerarquía', () => {
    expect(validarCuenta({ code: '1040', name: 'Caja chica', type: 'activo' }, CUENTAS).valido).toBe(true);
    expect(validarCuenta({ code: '1010', name: 'Duplicada', type: 'activo' }, CUENTAS).errores.codigo)
      .toContain('ya existe');
    expect(validarCuenta({ code: '', name: '', type: 'otro' }, CUENTAS).errores).toMatchObject({
      codigo: expect.any(String), nombre: expect.any(String), tipo: expect.any(String)
    });
    expect(validarCuenta({ code: '1040', name: 'Hija', type: 'activo', parent_id: 'cue-1000' }, CUENTAS).valido)
      .toBe(true);
    expect(validarCuenta({ id: 'cue-1040', code: '1040', name: 'Ciclo', type: 'activo', parent_id: 'cue-1040' }, [
      ...CUENTAS, { id: 'cue-1040', code: '1040', parent_id: 'cue-1000' }
    ]).errores.padre).toBeTruthy();
  });

  it('exige partida doble, cuentas hoja activas y periodo abierto', () => {
    const base = {
      date: '2026-11-10', period_id: 'per-2026-11', concept: 'Venta', status: 'borrador'
    };
    const lineas = [
      { cuenta_id: 'cue-1010', debit: 100000, credit: 0 },
      { cuenta_id: 'cue-4010', debit: 0, credit: 100000 }
    ];
    expect(validarAsiento(base, lineas, CUENTAS, PERIODOS, '2026-11-23').valido).toBe(true);
    expect(validarAsiento(base, [lineas[0]], CUENTAS, PERIODOS, '2026-11-23').errores.lineas)
      .toContain('al menos dos');
    const desbalanceado = validarAsiento(base, [
      lineas[0], { cuenta_id: 'cue-4010', debit: 0, credit: 90000 }
    ], CUENTAS, PERIODOS, '2026-11-23');
    expect(desbalanceado.errores.totales).toContain('iguales');
    const mixta = validarAsiento(base, [
      { cuenta_id: 'cue-1010', debit: 100000, credit: 100000 }, lineas[1]
    ], CUENTAS, PERIODOS, '2026-11-23');
    expect(mixta.errores.lineas).toContain('débito o crédito');
    const inactiva = validarAsiento(base, [
      lineas[0], { cuenta_id: 'cue-1030', debit: 0, credit: 100000 }
    ], CUENTAS, PERIODOS, '2026-11-23');
    expect(inactiva.errores.cuentas).toContain('activas');
    const cerrado = validarAsiento({ ...base, date: '2026-09-10', period_id: 'per-2026-09' },
      lineas, CUENTAS, PERIODOS, '2026-11-23');
    expect(cerrado.errores.periodo).toBeTruthy();
    const futuro = validarAsiento({ ...base, date: '2026-12-10' },
      lineas, CUENTAS, PERIODOS, '2026-11-23');
    expect(futuro.errores.fecha).toContain('futura');
  });

  it('valida pagos con importe, tercero, vencimiento y periodo', () => {
    const entidades = [{ id: 'ent-1', entity_id: 'ent-1' }];
    const pago = {
      date: '2026-11-20', fechaVencimiento: '2026-11-25', entity_id: 'ent-1',
      amount: 100000, tipo: 'pago', status: 'pendiente', period_id: 'per-2026-11'
    };
    expect(validarPago(pago, entidades, PERIODOS, '2026-11-23').valido).toBe(true);
    expect(validarPago({ ...pago, amount: 0 }, entidades, PERIODOS, '2026-11-23').errores.monto)
      .toContain('positivo');
    expect(validarPago({ ...pago, fechaVencimiento: '2026-11-19' }, entidades, PERIODOS, '2026-11-23')
      .errores.vencimiento).toContain('anterior');
    expect(validarPago({ ...pago, entity_id: 'ent-9' }, entidades, PERIODOS, '2026-11-23').errores.entidad)
      .toContain('no existe');
    expect(validarPago({ ...pago, period_id: 'per-2026-09', date: '2026-09-10' },
      entidades, PERIODOS, '2026-11-23').errores.periodo).toBeTruthy();
  });

  it('valida periodos, solapes y cierre ordenado', () => {
    expect(validarPeriodo({ name: '2026-12', startDate: '2026-12-01', endDate: '2026-12-31' }, PERIODOS).valido)
      .toBe(true);
    expect(validarPeriodo({ name: '2026-11', startDate: '2026-11-01', endDate: '2026-11-30' }, PERIODOS)
      .errores.nombre).toContain('Ya existe');
    expect(validarPeriodo({ name: 'Solape', startDate: '2026-11-15', endDate: '2026-12-15' }, PERIODOS)
      .errores.rango).toContain('solapa');
    expect(validarPeriodo({ name: 'Invertido', startDate: '2026-12-31', endDate: '2026-12-01' }, PERIODOS)
      .errores.fechaFin).toBeTruthy();
    expect(validarPeriodo({ name: 'Cerrado', startDate: '2026-12-01', endDate: '2026-12-31', status: 'cerrado' },
      PERIODOS).errores.estado).toContain('periodos anteriores abiertos');
  });

  it('comprueba fechas dentro de periodos abiertos', () => {
    expect(validarFechaEnPeriodoAbierto('2026-11-10', PERIODOS, '2026-11-23')).toBe(true);
    expect(validarFechaEnPeriodoAbierto('2026-09-10', PERIODOS, '2026-11-23')).toBe(false);
    expect(validarFechaEnPeriodoAbierto('2026-12-10', PERIODOS, '2026-11-23')).toBe(false);
  });
});
