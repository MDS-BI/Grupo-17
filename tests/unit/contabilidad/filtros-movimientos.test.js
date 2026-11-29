import { describe, it, expect } from 'vitest';
import { crearDatosSemilla } from '../../../src/contabilidad/semilla.js';
import {
  filtrarAsientos,
  filtrarAsientosDetallado,
  filtrarPagos,
  filtrarPagosDetallado,
  limpiarFiltros,
  mostrarTotalResultados,
  validarFiltro
} from '../../../src/contabilidad/filtros-movimientos.js';

describe('validación y limpieza de filtros', () => {
  it('acepta rangos válidos y alias de montos', () => {
    expect(validarFiltro({
      fechaDesde: '2026-10-01',
      fechaHasta: '2026-10-31',
      montoMin: 0,
      montoMax: 200000
    }).valido).toBe(true);
    expect(validarFiltro({ montoDesde: 50000, montoHasta: 40000 }).errores.rangoMontos)
      .toBe('El rango de montos es inverso.');
  });

  it('rechaza fechas inexistentes y montos negativos', () => {
    const resultado = validarFiltro({
      fechaDesde: '2026-13-01',
      fechaHasta: '2026-10-01',
      montoMin: -1,
      montoMax: 10
    });
    expect(resultado.valido).toBe(false);
    expect(resultado.errores.fechaDesde).toBe('La fecha desde no es válida.');
    expect(resultado.errores.rangoFechas).toBeUndefined();
    expect(resultado.errores.montoDesde).toBe('El monto mínimo no puede ser negativo.');
  });

  it('devuelve un estado sin filtros nuevo en cada llamada', () => {
    const primero = limpiarFiltros();
    primero.estado = 'aprobado';
    expect(limpiarFiltros().estado).toBe('todos');
    expect(limpiarFiltros()).not.toBe(primero);
  });
});

describe('filtro de asientos', () => {
  const datos = crearDatosSemilla();

  it('combina fecha, cuenta, monto, estado y texto normalizado', () => {
    const filtro = {
      fechaDesde: '2026-10-01',
      fechaHasta: '2026-10-31',
      cuentaId: 'cta-1020',
      montoMin: 70000,
      montoMax: 120000,
      estado: 'aprobado',
      texto: 'SEPTIEMBRE'
    };
    const resultado = filtrarAsientosDetallado(datos.asientos, filtro);
    expect(resultado.registros.map((asiento) => asiento.id)).toEqual(['asi-1006']);
    expect(resultado.totalCentavos).toBe(120000);
    expect(resultado.sinResultados).toBe(false);
    expect(resultado.errores).toEqual({});
    expect(filtrarAsientos(datos.asientos, { texto: 'operación' }).map((asiento) => asiento.id))
      .toEqual(['asi-1005', 'asi-1009']);
  });

  it('respeta alias montoMin y montoMax inclusive', () => {
    const resultado = filtrarAsientosDetallado(datos.asientos, {
      montoMin: 116000,
      montoMax: 116000
    });
    expect(resultado.registros.map((asiento) => asiento.id)).toEqual(['asi-1002']);
    expect(resultado.totalCentavos).toBe(116000);
  });

  it('no aplica un filtro inválido y detecta ausencia de coincidencias', () => {
    const invalido = filtrarAsientosDetallado(datos.asientos, { montoMin: 500, montoMax: 100 });
    expect(invalido.registros).toHaveLength(datos.asientos.length);
    expect(invalido.sinResultados).toBe(false);
    expect(invalido.errores.rangoMontos).toBeTruthy();

    const vacio = filtrarAsientosDetallado(datos.asientos, { texto: 'inexistente' });
    expect(vacio.registros).toEqual([]);
    expect(vacio.totalCentavos).toBe(0);
    expect(vacio.sinResultados).toBe(true);
  });
});

describe('filtro de pagos', () => {
  const datos = crearDatosSemilla();

  it('filtra por tipo, entidad y cuenta', () => {
    expect(filtrarPagosDetallado(datos.pagos, { tipoPago: 'cobro' }).registros)
      .toHaveLength(3);
    expect(filtrarPagosDetallado(datos.pagos, { entidadId: 'ent-1002' }).registros)
      .toHaveLength(2);
    expect(filtrarPagos(datos.pagos, { cuentaId: 'cta-1010' }).map((pago) => pago.id))
      .toEqual(['pag-1006']);
  });

  it('aplica fechas, montos con alias, estado y texto', () => {
    const resultado = filtrarPagosDetallado(datos.pagos, {
      fechaDesde: '2026-10-01',
      fechaHasta: '2026-10-31',
      montoMin: 30000,
      montoMax: 58000,
      estado: 'pendiente',
      texto: 'transferencia'
    });
    expect(resultado.registros.map((pago) => pago.id)).toEqual(['pag-1003']);
    expect(resultado.totalCentavos).toBe(58000);
  });

  it('muestra el contador con formato chileno', () => {
    expect(mostrarTotalResultados('contador', 2, 500000)).toBe('2 registro(s) · $5.000');
    expect(mostrarTotalResultados('contador', 0, 0)).toBe('0 registro(s) · $0');
  });
});
