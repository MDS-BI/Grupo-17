import { beforeEach, describe, expect, it, vi } from 'vitest';
import { instalarAlmacen } from '../../setup/contabilidad.js';
import { crearSemilla, cargarSemilla } from '../../../src/contabilidad/semilla.js';
import {
  calcularSaldosCuentas,
  balanceComprobacion,
  estadoResultados,
  serieResultado
} from '../../../src/contabilidad/reportes.js';

beforeEach(() => {
  vi.resetModules();
  instalarAlmacen();
});

describe('semilla contable TDE-002', () => {
  it('usa las cuentas y los asientos exactos del modelo de datos', () => {
    const semilla = crearSemilla();
    expect(semilla.cuentas).toHaveLength(12);
    expect(semilla.cuentas.map((cuenta) => cuenta.codigo)).toEqual([
      '1010', '1020', '1100', '1200', '2010', '2100', '3010', '4010', '4020', '5010', '5020', '5030'
    ]);
    expect(semilla.asientos.map((asiento) => asiento.numero)).toEqual([
      'DI-1001', 'DI-1002', 'DI-1003', 'DI-1004', 'DI-1005', 'DI-1006', 'DI-1007', 'DI-1008', 'DI-1009', 'DI-1010'
    ]);
    expect(semilla.periodos.map((periodo) => periodo.id)).toEqual([
      'per-2026-07', 'per-2026-08', 'per-2026-09', 'per-2026-10', 'per-2026-11'
    ]);
  });

  it('balancea débitos y créditos por periodo y en total', () => {
    const semilla = crearSemilla();
    const totalDebe = semilla.lineas.reduce((total, linea) => total + linea.debe, 0);
    const totalHaber = semilla.lineas.reduce((total, linea) => total + linea.haber, 0);
    expect(totalDebe).toBe(60250000);
    expect(totalHaber).toBe(60250000);
    const porPeriodo = semilla.periodos.map((periodo) => {
      const ids = new Set(semilla.asientos.filter((asiento) => asiento.periodoId === periodo.id).map((asiento) => asiento.id));
      return semilla.lineas
        .filter((linea) => ids.has(linea.asientoId))
        .reduce((total, linea) => total + linea.debe, 0);
    });
    expect(porPeriodo).toEqual([33500000, 7150000, 6000000, 9600000, 4000000]);
  });

  it('produce la serie de resultado y los saldos de Bancos esperados', () => {
    const semilla = cargarSemilla();
    expect(serieResultado(semilla.periodos, semilla.cuentas, semilla.asientos).map((item) => item.resultadoCentavos))
      .toEqual([-3500000, 3800000, -1000000, 1200000, -4000000]);
    const saldos = semilla.periodos.map((periodo) => {
      const encontrado = calcularSaldosCuentas(semilla.cuentas, semilla.asientos, [], periodo.endDate)
        .find((saldo) => saldo.codigo === '1020');
      return encontrado.saldoCentavos;
    });
    expect(saldos).toEqual([26500000, 25300000, 21800000, 24800000, 20800000]);
  });

  it('genera estados financieros balanceados', () => {
    const semilla = cargarSemilla();
    const periodo = semilla.periodos.find((item) => item.id === 'per-2026-10');
    const balance = balanceComprobacion(periodo, semilla.cuentas, semilla.asientos);
    const resultados = estadoResultados(periodo, semilla.cuentas, semilla.asientos);
    expect(balance.valido).toBe(true);
    expect(balance.totalDeudor).toBe(balance.totalAcreedor);
    expect(resultados.resultadoCentavos).toBe(1200000);
  });

  it('registra los seis pagos y cobros de demostración', () => {
    const semilla = crearSemilla();
    expect(semilla.pagos.map((pago) => pago.numero)).toEqual([
      'COB-1001', 'PAG-1001', 'PAG-1002', 'COB-1002', 'PAG-1003', 'COB-1003'
    ]);
    expect(semilla.pagos.find((pago) => pago.numero === 'COB-1001').monto).toBe(2500000);
    expect(semilla.pagos.find((pago) => pago.numero === 'PAG-1002').estado).toBe('anulado');
  });
});
