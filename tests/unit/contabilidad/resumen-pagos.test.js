import { describe, it, expect } from 'vitest';
import { filtrarPagos, formatearResumen, resumirPagos } from '../../../src/contabilidad/resumen-pagos.js';

const referencia = '2026-10-01';

const pagos = [
  {
    id: 'pag-1001',
    numero: 'COB-1001',
    tipo: 'cobro',
    fecha: '2026-09-20',
    vencimiento: '2026-09-28',
    entidadTipo: 'cliente',
    entidadId: 'ent-1001',
    entidadNombre: 'Comercial Andino Ltda.',
    cuentaId: 'cta-1020',
    metodo: 'transferencia',
    montoCentavos: 45000,
    estado: 'pendiente'
  },
  {
    id: 'pag-1002',
    numero: 'COB-1002',
    tipo: 'cobro',
    fecha: '2026-10-01',
    vencimiento: '2026-10-04',
    entidadTipo: 'cliente',
    entidadId: 'ent-1001',
    entidadNombre: 'Comercial Andino Ltda.',
    cuentaId: 'cta-1020',
    metodo: 'transferencia',
    montoCentavos: 58000,
    estado: 'pendiente'
  },
  {
    id: 'pag-1003',
    numero: 'PAG-1001',
    tipo: 'pago',
    fecha: '2026-09-25',
    vencimiento: '2026-10-10',
    entidadTipo: 'proveedor',
    entidadId: 'ent-1002',
    entidadNombre: 'Servicios del Sur SpA',
    cuentaId: 'cta-1020',
    metodo: 'cheque',
    montoCentavos: 33000,
    estado: 'pagado'
  },
  {
    id: 'pag-1004',
    numero: 'PAG-1002',
    tipo: 'pago',
    fecha: '2026-09-26',
    vencimiento: '2026-10-02',
    entidadTipo: 'proveedor',
    entidadId: 'ent-1004',
    entidadNombre: 'Arriendos Metropolitanos',
    cuentaId: 'cta-1020',
    metodo: 'transferencia',
    montoCentavos: 90000,
    estado: 'anulado'
  }
];

describe('resumen de pagos por estado derivado', () => {
  it('agrupa cantidades y totales en centavos y excluye anulados', () => {
    expect(resumirPagos(pagos, referencia)).toEqual({
      pendiente: { cantidad: 1, totalCentavos: 58000 },
      pagado: { cantidad: 1, totalCentavos: 33000 },
      vencido: { cantidad: 1, totalCentavos: 45000 }
    });
  });

  it('muestra los tres estados en cero cuando no hay pagos', () => {
    expect(resumirPagos([], referencia)).toEqual({
      pendiente: { cantidad: 0, totalCentavos: 0 },
      pagado: { cantidad: 0, totalCentavos: 0 },
      vencido: { cantidad: 0, totalCentavos: 0 }
    });
  });

  it('formatea los totales sin alterar los centavos originales', () => {
    const resumen = resumirPagos(pagos, referencia);
    const formateado = formatearResumen(resumen);
    expect(formateado.vencido).toEqual({ cantidad: 1, totalCentavos: 45000, total: '$450' });
    expect(resumen.vencido.totalCentavos).toBe(45000);
  });
});

describe('filtro local de pagos', () => {
  it('filtra por estado derivado y por el valor persistido anulado', () => {
    expect(filtrarPagos(pagos, 'todos', referencia)).toHaveLength(4);
    expect(filtrarPagos(pagos, 'vencido', referencia).map((pago) => pago.id)).toEqual(['pag-1001']);
    expect(filtrarPagos(pagos, 'pendiente', referencia).map((pago) => pago.id)).toEqual(['pag-1002']);
    expect(filtrarPagos(pagos, 'pagado', referencia).map((pago) => pago.id)).toEqual(['pag-1003']);
    expect(filtrarPagos(pagos, 'anulado', referencia).map((pago) => pago.id)).toEqual(['pag-1004']);
  });

  it('combina texto sin tildes, tipo y límites en centavos', () => {
    const resultado = filtrarPagos(pagos, {
      estado: 'todos',
      tipo: 'cobro',
      texto: 'andino',
      montoDesde: 40000,
      montoHasta: 60000
    }, referencia);
    expect(resultado.map((pago) => pago.id)).toEqual(['pag-1001', 'pag-1002']);
  });

  it('aplica límites de fecha inclusivos y devuelve copias', () => {
    const resultado = filtrarPagos(pagos, {
      fechaDesde: '2026-10-01',
      fechaHasta: '2026-10-01'
    }, referencia);
    expect(resultado.map((pago) => pago.id)).toEqual(['pag-1002']);
    expect(resultado[0]).not.toBe(pagos[0]);
  });
});
