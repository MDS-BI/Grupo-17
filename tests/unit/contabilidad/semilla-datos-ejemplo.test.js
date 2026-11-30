import { describe, expect, it } from 'vitest';
import { MARCA, ROLES_SEMILLA, USUARIOS_SEMILLA, crearSemilla, obtenerPeriodoInicialResumen } from '../../../src/contabilidad/semilla.js';
import { NOMBRE_EMPRESA } from '../../../src/module-config.js';

describe('semilla TDE-002', () => {
  it('es determinista y usa la marca fija', () => {
    const primera = crearSemilla();
    const segunda = crearSemilla();
    expect(segunda).toEqual(primera);
    expect(primera.empresa).toBe(NOMBRE_EMPRESA);
    expect(MARCA).toBe('2026-11-23T10:00:00.000Z');
    expect(primera.inicializado).toBe(true);
    expect(primera.sesion).toBeNull();
  });

  it('contiene exactamente los registros de TDE-002', () => {
    const semilla = crearSemilla();
    expect(semilla.periodos).toHaveLength(5);
    expect(semilla.cuentas).toHaveLength(12);
    expect(semilla.asientos).toHaveLength(10);
    expect(semilla.lineas).toHaveLength(21);
    expect(semilla.pagos).toHaveLength(6);
    expect(semilla.entidades).toHaveLength(2);
    expect(semilla.documentos).toEqual([]);
    expect(semilla.auditoria).toHaveLength(18);
    expect(ROLES_SEMILLA).toHaveLength(4);
    expect(USUARIOS_SEMILLA).toHaveLength(4);
  });

  it('respeta periodos, estados e importes exactos', () => {
    const semilla = crearSemilla();
    expect(semilla.periodos.map((periodo) => periodo.name)).toEqual([
      '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'
    ]);
    expect(semilla.periodos.filter((periodo) => periodo.status === 'cerrado')).toHaveLength(3);
    expect(semilla.periodos.filter((periodo) => periodo.status === 'abierto')).toHaveLength(2);
    expect(semilla.cuentas.find((cuenta) => cuenta.code === '5020').name).toBe('Arriendo');
    expect(semilla.asientos.every((asiento) => asiento.status === 'aprobado')).toBe(true);
    expect(semilla.asientos[0].totalDebit).toBe(5000000);
    expect(semilla.asientos[2].totalDebit).toBe(5950000);
    expect(semilla.asientos[2].totalCredit).toBe(5950000);
    expect(semilla.asientos[9].numero).toBe('DI-1010');
    expect(semilla.pagos.map((pago) => pago.numero)).toEqual([
      'COB-1001', 'PAG-1001', 'PAG-1002', 'COB-1002', 'PAG-1003', 'COB-1003'
    ]);
    expect(semilla.pagos.find((pago) => pago.numero === 'COB-1003').fechaVencimiento).toBe('2026-12-04');
    expect(semilla.pagos.find((pago) => pago.numero === 'PAG-1002').status).toBe('anulado');
    expect(semilla.roles.every((rol) => rol.permisos.length === 11)).toBe(true);
  });

  it('selecciona el periodo abierto más reciente para el resumen', () => {
    const semilla = crearSemilla();
    expect(obtenerPeriodoInicialResumen(semilla.periodos).name).toBe('2026-11');
    expect(obtenerPeriodoInicialResumen(semilla.periodos.map((periodo) => (
      { ...periodo, status: 'cerrado' }
    )))).toBeNull();
  });
});
