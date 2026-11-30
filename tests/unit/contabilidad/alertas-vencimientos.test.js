import { describe, expect, it } from 'vitest';
import { obtenerAlertasVencimientos } from '../../../src/contabilidad/alertas-vencimientos.js';

const pagos = [
  { numero: 'PAG-VEN-1', amount: 100000, fechaVencimiento: '2026-11-20', status: 'pendiente' },
  { numero: 'COB-SEM-1', amount: 200000, fechaVencimiento: '2026-11-26', status: 'pendiente' },
  { numero: 'PAG-PROX-1', amount: 300000, fechaVencimiento: '2026-12-10', status: 'pendiente' },
  { numero: 'COB-LEJOS-1', amount: 400000, fechaVencimiento: '2026-12-25', status: 'pendiente' },
  { numero: 'COB-PAG-1', amount: 500000, fechaVencimiento: '2026-11-24', status: 'pagado' },
  { numero: 'PAG-ANU-1', amount: 600000, fechaVencimiento: '2026-11-24', status: 'anulado' },
  { numero: 'PAG-SIN-1', amount: 700000, status: 'pendiente' }
];

describe('alertas de vencimientos', () => {
  it('clasifica vencido, esta semana y próximo con fecha inyectable', () => {
    const alertas = obtenerAlertasVencimientos(pagos, '2026-11-23');
    expect(alertas.map((alerta) => alerta.pago.numero)).toEqual(['PAG-VEN-1', 'COB-SEM-1', 'PAG-PROX-1']);
    expect(alertas.map((alerta) => alerta.nivel)).toEqual(['vencido', 'estaSemana', 'proximo']);
    expect(alertas.map((alerta) => alerta.dias)).toEqual([-3, 3, 17]);
    expect(alertas[0].mensaje).toContain('vencido hace 3 días por $1.000');
    expect(alertas[1].mensaje).toContain('vence esta semana, el 26/11/2026');
    expect(alertas[2].mensaje).toContain('vence en 17 días');
  });

  it('omite pagos confirmados, anulados, sin vencimiento y fuera del horizonte', () => {
    const alertas = obtenerAlertasVencimientos(pagos, '2026-11-23');
    expect(alertas.some((alerta) => alerta.pago.numero === 'COB-LEJOS-1')).toBe(false);
    expect(alertas.some((alerta) => alerta.pago.numero === 'COB-PAG-1')).toBe(false);
    expect(alertas.some((alerta) => alerta.pago.numero === 'PAG-ANU-1')).toBe(false);
    expect(alertas.some((alerta) => alerta.pago.numero === 'PAG-SIN-1')).toBe(false);
  });

  it('usa el singular y devuelve vacío con fecha inválida', () => {
    const alertas = obtenerAlertasVencimientos([
      { numero: 'COB-1', amount: 100000, fechaVencimiento: '2026-11-24', status: 'pendiente' }
    ], '2026-11-23');
    expect(alertas[0].nivel).toBe('estaSemana');
    expect(obtenerAlertasVencimientos(pagos, 'no-fecha')).toEqual([]);
  });
});
