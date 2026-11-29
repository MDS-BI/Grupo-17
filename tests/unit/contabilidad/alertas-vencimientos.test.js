import { describe, it, expect } from 'vitest';
import {
  alertasDeVencimientos,
  formatearAlerta,
  resumirAlertas,
  semanaReferencia
} from '../../../src/contabilidad/alertas-vencimientos.js';

const referencia = '2026-10-01';

const pagos = [
  {
    id: 'pag-1001',
    numero: 'PAG-1001',
    tipo: 'pago',
    fecha: '2026-09-20',
    vencimiento: '2026-09-28',
    entidadNombre: 'Arriendos Metropolitanos',
    monto: 45000,
    montoCentavos: 45000,
    estado: 'pendiente'
  },
  {
    id: 'pag-1002',
    numero: 'COB-1002',
    tipo: 'cobro',
    fecha: '2026-10-01',
    vencimiento: '2026-10-03',
    entidadNombre: 'Comercial Andino Ltda.',
    monto: 58000,
    montoCentavos: 58000,
    estado: 'pendiente'
  },
  {
    id: 'pag-1003',
    numero: 'COB-1003',
    tipo: 'cobro',
    fecha: '2026-09-29',
    vencimiento: '2026-09-30',
    entidadNombre: 'Ingeniería Costera S.A.',
    monto: 25000,
    montoCentavos: 25000,
    estado: 'pagado'
  },
  {
    id: 'pag-1004',
    numero: 'PAG-1003',
    tipo: 'pago',
    fecha: '2026-09-29',
    vencimiento: '2026-10-02',
    entidadNombre: 'Servicios del Sur SpA',
    monto: 33000,
    montoCentavos: 33000,
    estado: 'anulado'
  },
  {
    id: 'pag-1005',
    numero: 'COB-1004',
    tipo: 'cobro',
    fecha: '2026-10-01',
    vencimiento: '2026-12-04',
    entidadNombre: 'Ingeniería Costera S.A.',
    monto: 42000,
    montoCentavos: 42000,
    estado: 'pendiente'
  }
];

describe('semana de referencia', () => {
  it('devuelve el intervalo lunes-domingo que contiene la fecha', () => {
    expect(semanaReferencia(referencia)).toEqual({ inicioLunes: '2026-09-28', finDomingo: '2026-10-04' });
    expect(semanaReferencia('2026-12-04')).toEqual({ inicioLunes: '2026-11-30', finDomingo: '2026-12-06' });
  });
});

describe('alertas de vencimientos', () => {
  it('separa vencidos de próximos y excluye pagados, anulados y fechas lejanas', () => {
    const alertas = alertasDeVencimientos(pagos, referencia);
    expect(alertas).toHaveLength(2);
    expect(alertas.map((alerta) => alerta.pagoId)).toEqual(['pag-1001', 'pag-1002']);
    expect(alertas.map((alerta) => alerta.categoria)).toEqual(['vencido', 'venceEstaSemana']);
    expect(alertas.map((alerta) => alerta.dias)).toEqual([-3, 2]);
    expect(alertas.vencidos).toHaveLength(1);
    expect(alertas.proximos).toHaveLength(1);
    expect(alertas[0].montoCentavos).toBe(45000);
  });

  it('consolida cada categoría con hasta tres detalles y contador de adicionales', () => {
    const resumen = resumirAlertas(alertasDeVencimientos(pagos, referencia));
    expect(resumen.vencidos).toMatchObject({ cantidad: 1, totalCentavos: 45000, adicionales: 0 });
    expect(resumen.venceEstaSemana).toMatchObject({ cantidad: 1, totalCentavos: 58000, adicionales: 0 });
    expect(resumen.vencidos.detalles[0]).toMatchObject({
      pagoId: 'pag-1001',
      entidad: 'Arriendos Metropolitanos',
      montoCentavos: 45000
    });
  });

  it('formatea alertas individuales y agrupadas en español', () => {
    const alertas = alertasDeVencimientos(pagos, referencia);
    const vencido = formatearAlerta(alertas[0]);
    const proximo = formatearAlerta(alertas[1]);
    expect(vencido).toContain('PAG-1001');
    expect(vencido).toContain('$450');
    expect(vencido).toContain('de atraso');
    expect(proximo).toContain('COB-1002');
    expect(proximo).toContain('$580');
    expect(proximo).toContain('vence');

    const resumen = resumirAlertas(alertas);
    expect(formatearAlerta(resumen.vencidos)).toBe('1 pago vencido por $450.');
  });
});
