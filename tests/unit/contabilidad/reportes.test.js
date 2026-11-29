import { describe, it, expect } from 'vitest';
import { sumarCentavos } from '../../../src/contabilidad/dinero.js';
import { crearDatosSemilla } from '../../../src/contabilidad/semilla.js';
import {
  asientosAprobadosDelPeriodo,
  balanceComprobacion,
  balanceGeneral,
  calcularGastosPorCuenta,
  calcularResumen,
  calcularSaldosCuentas,
  estadoResultados,
  libroMayor,
  obtenerMovimientos
} from '../../../src/contabilidad/reportes.js';

describe('resumen integral', () => {
  it('devuelve las claves exactas y totales en centavos desde la semilla', () => {
    const datos = crearDatosSemilla();
    const resumen = calcularResumen(datos.periodos, datos.cuentas, datos.asientos, datos.pagos);

    expect(Object.keys(resumen)).toEqual([
      'ingresos',
      'gastos',
      'resultado',
      'pagosPendientes',
      'pagosPagados',
      'cuentasPorCuenta',
      'puntos'
    ]);
    expect(resumen.ingresos).toBe(228000);
    expect(resumen.gastos).toBe(240000);
    expect(resumen.resultado).toBe(-12000);
    expect(resumen.pagosPendientes).toBe(163000);
    expect(resumen.pagosPagados).toBe(80000);
    expect(resumen.puntos.map((punto) => punto.resultado)).toEqual([60000, -20000, -52000]);
    expect(resumen.cuentasPorCuenta['cta-1020']).toBe(372000);
    for (const valor of Object.values(resumen.cuentasPorCuenta)) {
      expect(Number.isSafeInteger(valor)).toBe(true);
    }
  });

  it('excluye asientos borrador y pagos anulados', () => {
    const datos = crearDatosSemilla();
    const aprobados = asientosAprobadosDelPeriodo('per-2026-11', datos.asientos);
    expect(aprobados.map((asiento) => asiento.id)).not.toContain('asi-1010');

    const borrador = {
      ...datos.asientos[0],
      id: 'asi-extra',
      estado: 'borrador',
      periodoId: 'per-2026-10',
      fecha: '2026-10-08',
      lineas: [
        { cuentaId: 'cta-1010', debeCentavos: 25000, debe: 25000, haberCentavos: 0, haber: 0 },
        { cuentaId: 'cta-4010', debeCentavos: 0, debe: 0, haberCentavos: 25000, haber: 25000 }
      ]
    };
    const resumen = calcularResumen(
      datos.periodos,
      datos.cuentas,
      [...datos.asientos, borrador],
      datos.pagos
    );
    expect(resumen.ingresos).toBe(228000);
    expect(resumen.pagosPendientes).toBe(163000);
  });
});

describe('saldos por cuenta', () => {
  it('respeta la naturaleza deudora y acreedora y cuadra por partida doble', () => {
    const datos = crearDatosSemilla();
    const saldos = calcularSaldosCuentas(datos.cuentas, datos.asientos, datos.pagos);
    const porId = new Map(saldos.map((saldo) => [saldo.cuentaId, saldo]));

    expect(porId.get('cta-1020').naturaleza).toBe('deudora');
    expect(porId.get('cta-1020').saldo).toBe(372000);
    expect(porId.get('cta-5010').saldo).toBe(140000);
    expect(porId.get('cta-4010').naturaleza).toBe('acreedora');
    expect(porId.get('cta-4010').saldo).toBe(100000);
    expect(porId.get('cta-1010').saldo).toBe(0);
    expect(sumarCentavos(saldos.map((saldo) => saldo.saldoDeudor))).toBe(744000);
    expect(sumarCentavos(saldos.map((saldo) => saldo.saldoAcreedor))).toBe(744000);
  });

  it('acepta una fecha límite y manufactura saldos contranaturaleza', () => {
    const datos = crearDatosSemilla();
    const saldos = calcularSaldosCuentas(datos.cuentas, datos.asientos, [], '2026-10-31');
    const bancos = saldos.find((saldo) => saldo.cuentaId === 'cta-1020');
    expect(bancos.saldo).toBe(490000);

    const cuenta = { id: 'cta-prueba', codigo: '9999', nombre: 'Prueba', naturaleza: 'deudora' };
    const asiento = {
      id: 'asi-prueba',
      estado: 'aprobado',
      fecha: '2026-10-01',
      lineas: [
        { cuentaId: 'cta-prueba', debeCentavos: 0, debe: 0, haberCentavos: 500, haber: 500 },
        { cuentaId: 'cta-1020', debeCentavos: 500, debe: 500, haberCentavos: 0, haber: 0 }
      ]
    };
    const resultado = calcularSaldosCuentas([cuenta], [asiento]);
    expect(resultado[0].saldo).toBe(-500);
    expect(resultado[0].saldoAcreedor).toBe(500);
  });

  it('ordena los gastos por cuenta de mayor a menor', () => {
    const datos = crearDatosSemilla();
    const gastos = calcularGastosPorCuenta(datos.cuentas, datos.asientos);
    expect(gastos.map((gasto) => gasto.cuentaId)).toEqual(['cta-5010', 'cta-5020']);
    expect(gastos[0].gastoCentavos).toBe(140000);
    expect(gastos[1].gastoCentavos).toBe(100000);
    expect(gastos.reduce((total, gasto) => total + gasto.porcentaje, 0)).toBeCloseTo(100, 2);
  });
});

describe('estados financieros por periodo', () => {
  const datos = crearDatosSemilla();
  const periodo = datos.periodos.find((item) => item.id === 'per-2026-10');

  it('genera un libro mayor con saldo inicial y totales cuadrados', () => {
    const libro = libroMayor(periodo, datos.cuentas, datos.asientos);
    const filas = new Map(libro.cuentas.map((fila) => [fila.cuentaId, fila]));

    expect(libro.totales.debitos).toBe(280000);
    expect(libro.totales.creditos).toBe(280000);
    expect(libro.valido).toBe(true);
    expect(libro.errores).toEqual([]);
    expect(filas.get('cta-1020').saldoInicial).toBe(460000);
    expect(filas.get('cta-1020').saldoFinal).toBe(490000);
    expect(filas.get('cta-3010').saldoFinal).toBe(500000);
    expect(libro.totales.saldoFinalDeudor).toBe(libro.totales.saldoFinalAcreedor);
  });

  it('genera un balance de comprobación sin saldos cero y con igualdad de lados', () => {
    const balance = balanceComprobacion(periodo, datos.cuentas, datos.asientos);
    expect(balance.totalDeudor).toBe(686000);
    expect(balance.totalAcreedor).toBe(686000);
    expect(balance.valido).toBe(true);
    expect(balance.saldos.some((saldo) => saldo.cuentaId === 'cta-1010')).toBe(false);
    expect(balance.saldos.every((saldo) => (
      saldo.saldoDeudor === 0 || saldo.saldoAcreedor === 0
    ))).toBe(true);
  });

  it('calcula el estado de resultados solo con ingresos y gastos aprobados', () => {
    const estado = estadoResultados(datos.periodos[2], datos.cuentas, datos.asientos);
    expect(estado.ingresos).toBe(58000);
    expect(estado.gastos).toBe(110000);
    expect(estado.resultado).toBe(-52000);
    expect(estado.detalle.some((fila) => fila.numero === 'DI-1010')).toBe(false);
  });

  it('cuadra el balance general con el resultado acumulado', () => {
    const balance = balanceGeneral(periodo, datos.cuentas, datos.asientos);
    expect(balance.activos).toBe(556000);
    expect(balance.pasivos).toBe(16000);
    expect(balance.patrimonio).toBe(500000);
    expect(balance.resultadoAcumulado).toBe(40000);
    expect(balance.activos).toBe(sumarCentavos([
      balance.pasivos,
      balance.patrimonio,
      balance.resultadoAcumulado
    ]));
    expect(balance.valido).toBe(true);
  });
});

describe('movimientos del periodo', () => {
  it('combina líneas de asientos aprobados y pagos vigentes ordenados por fecha', () => {
    const datos = crearDatosSemilla();
    const periodo = datos.periodos[1];
    const movimientos = obtenerMovimientos(periodo, datos.asientos, datos.pagos, datos.cuentas);

    expect(movimientos.some((movimiento) => movimiento.numero === 'DI-1004')).toBe(true);
    expect(movimientos.some((movimiento) => movimiento.numero === 'DI-1010')).toBe(false);
    expect(movimientos.some((movimiento) => movimiento.numero === 'PAG-1002')).toBe(false);
    expect(movimientos.every((movimiento) => Number.isSafeInteger(movimiento.montoCentavos))).toBe(true);
    for (let indice = 1; indice < movimientos.length; indice += 1) {
      expect(movimientos[indice - 1].fecha <= movimientos[indice].fecha).toBe(true);
    }
  });
});
