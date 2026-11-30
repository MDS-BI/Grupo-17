import { describe, expect, it } from 'vitest';
import { validarCuenta, validarAsiento, validarPago, validarPeriodo } from '../../../src/contabilidad/validaciones.js';

const cuentas = [
  { id: 'c1', codigo: '1010', nombre: 'Caja', tipo: 'activo', estado: 'activo', naturaleza: 'deudora' },
  { id: 'c2', codigo: '4010', nombre: 'Ventas', tipo: 'ingreso', estado: 'activo', naturaleza: 'acreedora' }
];

const periodos = [
  { id: 'p1', nombre: '2026-11', fechaInicio: '2026-11-01', fechaFin: '2026-11-30', estado: 'abierto' },
  { id: 'p2', nombre: '2026-10', fechaInicio: '2026-10-01', fechaFin: '2026-10-31', estado: 'cerrado' }
];

describe('validaciones contables', () => {
  it('valida cuentas y detecta códigos duplicados', () => {
    expect(validarCuenta({ codigo: '2000', nombre: 'Proveedores', tipo: 'pasivo' }, cuentas).valido).toBe(true);
    expect(validarCuenta({ codigo: '1010', nombre: 'Caja 2', tipo: 'activo' }, cuentas).errores.codigo)
      .toBe('El código de la cuenta ya existe en el plan.');
  });

  it('exige cuadratura y cuentas hoja en los asientos', () => {
    const datos = { concepto: 'Venta', fecha: '2026-11-10', periodoId: 'p1', folio: 1, serie: 'DI' };
    const lineas = [
      { cuentaId: 'c1', debe: 10000, haber: 0 },
      { cuentaId: 'c2', debe: 0, haber: 10000 }
    ];
    expect(validarAsiento(datos, lineas, cuentas, periodos, '2026-11-29').valido).toBe(true);
    const descuadrado = validarAsiento(datos, [{ ...lineas[0] }, { cuentaId: 'c2', debe: 0, haber: 9000 }], cuentas, periodos, '2026-11-29');
    expect(descuadrado.errores.totales).toBeTruthy();
    const cerrado = validarAsiento({ ...datos, fecha: '2026-10-10', periodoId: 'p2' }, lineas, cuentas, periodos, '2026-11-29');
    expect(cerrado.errores.periodo).toBeTruthy();
  });

  it('valida pagos con entidad y vencimiento posterior', () => {
    const entidades = [{ id: 'e1', nombre: 'Cliente' }];
    const pago = { fecha: '2026-11-10', vencimiento: '2026-11-20', monto: 10000, tipo: 'cobro', entidadId: 'e1', periodoId: 'p1' };
    expect(validarPago(pago, entidades, periodos, '2026-11-29').valido).toBe(true);
    expect(validarPago({ ...pago, vencimiento: '2026-11-01' }, entidades, periodos, '2026-11-29').errores.vencimiento)
      .toBeTruthy();
  });

  it('rechaza periodos solapados', () => {
    const resultado = validarPeriodo({ nombre: 'Solape', fechaInicio: '2026-11-15', fechaFin: '2026-12-15' }, periodos);
    expect(resultado.errores.rango).toBeTruthy();
  });
});
