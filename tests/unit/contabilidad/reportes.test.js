import { describe, expect, it } from 'vitest';
import {
  calcularBalanceGeneral, calcularEstadoResultados, calcularFlujoEfectivo,
  calcularLibroDiario, calcularResumen, calcularSaldosCuentas
} from '../../../src/contabilidad/reportes.js';
import { crearSemilla } from '../../../src/contabilidad/semilla.js';

const PERIODO = [{
  id: 'per-2026-11', name: '2026-11', startDate: '2026-11-01', endDate: '2026-11-30', status: 'abierto'
}];

const CUENTAS = [
  { id: 'cue-1010', code: '1010', name: 'Caja', type: 'activo', normalBalance: 'debit', status: 'activa' },
  { id: 'cue-1020', code: '1020', name: 'Bancos', type: 'activo', normalBalance: 'debit', status: 'activa' },
  { id: 'cue-3010', code: '3010', name: 'Capital social', type: 'patrimonio', normalBalance: 'credit', status: 'activa' },
  { id: 'cue-4010', code: '4010', name: 'Ventas', type: 'ingreso', normalBalance: 'credit', status: 'activa' },
  { id: 'cue-5010', code: '5010', name: 'Gastos', type: 'gasto', normalBalance: 'debit', status: 'activa' }
];

function asientoConLineas(id, numero, fecha, concepto, definiciones) {
  const asiento = {
    id, numero, date: fecha, period_id: 'per-2026-11', concept: concepto,
    status: 'aprobado', totalDebit: 0, totalCredit: 0
  };
  const lineas = definiciones.map(([cuenta_id, debit, credit], indice) => ({
    id: `lin-${id}-${indice + 1}`, asiento_id: id, cuenta_id,
    debit, credit, concept: concepto
  }));
  asiento.totalDebit = lineas.reduce((total, linea) => total + linea.debit, 0);
  asiento.totalCredit = lineas.reduce((total, linea) => total + linea.credit, 0);
  return { asiento, lineas };
}

function datosSolicitados() {
  const ingreso = asientoConLineas('asi-sint-1', 'DI-S1', '2026-11-10', 'Venta de prueba', [
    ['cue-1020', 9500000, 0],
    ['cue-1010', 1000000, 0],
    ['cue-4010', 0, 10500000]
  ]);
  const gasto = asientoConLineas('asi-sint-2', 'DI-S2', '2026-11-15', 'Gasto de prueba', [
    ['cue-5010', 11000000, 0],
    ['cue-1010', 0, 9800000],
    ['cue-3010', 0, 1200000]
  ]);
  return {
    asientos: [ingreso.asiento, gasto.asiento],
    lineas: [...ingreso.lineas, ...gasto.lineas],
    pagos: [{ id: 'pag-sint', numero: 'COB-S1', tipo: 'cobro', amount: 100000, status: 'pagado', date: '2026-11-20' }]
  };
}

describe('reportes financieros', () => {
  it('calcula los totales exactos solicitados desde un conjunto sintético', () => {
    const datos = datosSolicitados();
    const resumen = calcularResumen(PERIODO, CUENTAS, datos.asientos, datos.pagos, datos.lineas);
    expect(resumen.ingresos).toBe(10500000);
    expect(resumen.gastos).toBe(11000000);
    expect(resumen.resultado).toBe(-500000);
    expect(resumen.caja).toBe(-8800000);
    expect(resumen.bancos).toBe(9500000);
    expect(resumen.totales).toEqual({
      ingresos: '$105.000',
      gastos: '$110.000',
      resultado: '-$5.000',
      caja: '-$88.000',
      bancos: '$95.000'
    });
    expect(resumen.cantidadAsientos).toBe(2);
    expect(resumen.cantidadPagos).toBe(1);
  });

  it('calcula un balance general cuadrado con el conjunto sintético', () => {
    const datos = datosSolicitados();
    const balance = calcularBalanceGeneral(CUENTAS, datos.asientos, datos.pagos, datos.lineas);
    expect(balance.activos).toBe(700000);
    expect(balance.pasivos).toBe(0);
    expect(balance.patrimonio).toBe(1200000);
    expect(balance.resultadoAcumulado).toBe(-500000);
    expect(balance.totalPasivoPatrimonio).toBe(700000);
    expect(balance.valido).toBe(true);
    expect(balance.errores).toEqual([]);
  });

  it('calcula estado de resultados y flujo de efectivo', () => {
    const datos = datosSolicitados();
    const resultado = calcularEstadoResultados(CUENTAS, datos.asientos, datos.lineas);
    expect(resultado.ingresos).toBe(10500000);
    expect(resultado.gastos).toBe(11000000);
    expect(resultado.resultado).toBe(-500000);
    expect(resultado.detalle).toHaveLength(2);
    const flujo = calcularFlujoEfectivo(datos.asientos, datos.lineas, datos.pagos);
    expect(flujo.operaciones).toBe(10600000);
    expect(flujo.financiamiento).toBe(-9800000);
    expect(flujo.neto).toBe(800000);
    expect(flujo.detalle.length).toBe(4);
  });

  it('valida el libro diario de la semilla TDE-002', () => {
    const semilla = crearSemilla();
    const libro = calcularLibroDiario(semilla.asientos, semilla.lineas, semilla.cuentas);
    expect(libro).toHaveLength(10);
    expect(libro.valido).toBe(true);
    expect(libro.totales.debitos).toBe(libro.totales.creditos);
    expect(libro[0].lineas[0].codigoCuenta).toBe('1020');
  });

  it('calcula saldos y resumen de la semilla TDE-002', () => {
    const semilla = crearSemilla();
    const saldos = calcularSaldosCuentas(semilla.cuentas, semilla.asientos, semilla.pagos, semilla.lineas);
    const resumen = calcularResumen(
      semilla.periodos, semilla.cuentas, semilla.asientos, semilla.pagos, semilla.lineas
    );
    expect(saldos).toHaveLength(12);
    expect(resumen.ingresos).toBe(10500000);
    expect(resumen.gastos).toBe(14000000);
    expect(resumen.resultado).toBe(-3500000);
    expect(resumen.caja).toBe(0);
    expect(resumen.bancos).toBe(-4200000);
    expect(resumen.cantidadPagos).toBe(5);
  });

  it('excluye asientos en borrador y pagos anulados del resumen', () => {
    const datos = datosSolicitados();
    const borrador = { ...datos.asientos[0], id: 'asi-borrador', status: 'borrador' };
    const resumen = calcularResumen(PERIODO, CUENTAS, [borrador, datos.asientos[1]], datos.pagos, datos.lineas);
    expect(resumen.ingresos).toBe(0);
    expect(resumen.gastos).toBe(11000000);
    expect(resumen.cantidadAsientos).toBe(1);
  });
});
