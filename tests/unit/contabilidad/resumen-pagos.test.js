import { describe, expect, it } from 'vitest';
import {
  agruparPagosPorCategoria, calcularResumenPagos, filtrarPagosPorRango
} from '../../../src/contabilidad/resumen-pagos.js';
import { crearSemilla } from '../../../src/contabilidad/semilla.js';

describe('resumen de pagos', () => {
  const fechaActual = '2026-11-23';

  it('deriva montos y cantidades por estado desde TDE-002', () => {
    const resumen = calcularResumenPagos(crearSemilla().pagos, fechaActual);
    expect(resumen.pendiente).toMatchObject({ cantidad: 2, totalCentavos: 7500000, total: '$75.000' });
    expect(resumen.vencido).toMatchObject({ cantidad: 2, totalCentavos: 7000000, total: '$70.000' });
    expect(resumen.pagado).toMatchObject({ cantidad: 1, totalCentavos: 2500000, total: '$25.000' });
    expect(resumen.anulados).toBe(1);
    expect(resumen.totalCentavos).toBe(17000000);
    expect(resumen.total).toBe('$170.000');
  });

  it('filtra por rango de fechas', () => {
    const pagos = crearSemilla().pagos;
    expect(filtrarPagosPorRango(pagos, '2026-11-01', '2026-11-30', fechaActual)).toHaveLength(2);
    expect(filtrarPagosPorRango(pagos, '2026-11-20', null, fechaActual)).toHaveLength(2);
    expect(filtrarPagosPorRango(pagos, null, '2026-09-30', fechaActual)).toHaveLength(3);
  });

  it('agrupa por categoría y totaliza en centavos', () => {
    const grupos = agruparPagosPorCategoria([
      { id: 'p1', tipo: 'pago', amount: 100000 },
      { id: 'p2', tipo: 'pago', amount: 200000 },
      { id: 'c1', tipo: 'cobro', amount: 300000 }
    ]);
    expect(grupos.pago).toMatchObject({ cantidad: 2, totalCentavos: 300000, total: '$3.000' });
    expect(grupos.cobro).toMatchObject({ cantidad: 1, totalCentavos: 300000 });
    expect(grupos.pago.pagos.map((pago) => pago.id)).toEqual(['p1', 'p2']);
  });
});
