import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { instalarAlmacen } from '../../setup/contabilidad.js';
import { cargarDatosEjemplo } from '../../../src/contabilidad/almacenamiento.js';
import {
  cambiarEstadoPago, crearPago, eliminarPago, filtrarPagos,
  numerarPago, obtenerPago, obtenerPagos
} from '../../../src/contabilidad/pagos.js';

describe('pagos y cobros', () => {
  beforeEach(() => {
    instalarAlmacen();
    cargarDatosEjemplo();
  });

  afterEach(() => {
    instalarAlmacen();
  });

  it('numera por serie y crea cobros con importe en centavos', () => {
    expect(numerarPago('cobro')).toBe(1004);
    const pago = crearPago({
      date: '2026-11-20', fechaVencimiento: '2026-11-30', entity_id: 'ent-1',
      amount: 1000, tipo: 'cobro', status: 'pendiente', period_id: 'per-2026-11',
      notes: 'Cobro de prueba'
    });
    expect(pago.numero).toBe('COB-1004');
    expect(pago.id).toBe('pag-1004-C');
    expect(pago.amount).toBe(100000);
    expect(obtenerPagos()).toHaveLength(7);
  });

  it('rechaza importes no positivos y vencimientos anteriores', () => {
    expect(() => crearPago({
      date: '2026-11-20', fechaVencimiento: '2026-11-30', entity_id: 'ent-1',
      amount: 0, tipo: 'pago', status: 'pendiente'
    })).toThrow('positivo');
    expect(() => crearPago({
      date: '2026-11-20', fechaVencimiento: '2026-11-19', entity_id: 'ent-1',
      amount: 100000, tipo: 'pago', status: 'pendiente'
    })).toThrow('anterior a la fecha');
    expect(obtenerPagos()).toHaveLength(6);
  });

  it('deriva el estado vencido y aplica filtros combinados', () => {
    const fechaActual = '2026-11-23';
    const vencidos = filtrarPagos({ estado: 'vencido' }, fechaActual);
    expect(vencidos.map((pago) => pago.numero).sort()).toEqual(['COB-1002', 'PAG-1001']);
    expect(filtrarPagos({ estado: 'pendiente' }, fechaActual).map((pago) => pago.numero))
      .toEqual(['PAG-1003', 'COB-1003']);
    expect(filtrarPagos({ tipoPago: 'cobro' }, fechaActual)).toHaveLength(3);
    expect(filtrarPagos({ entidadId: 'ent-2' }, fechaActual)).toHaveLength(3);
    expect(filtrarPagos({ montoDesde: '50000' }, fechaActual).map((pago) => pago.numero))
      .toEqual(['COB-1002']);
    expect(filtrarPagos({ texto: 'vencido' }, fechaActual).map((pago) => pago.numero))
      .toEqual(['COB-1002']);
  });

  it('cambia estados sin permitir eliminar confirmados ni anulados', () => {
    expect(cambiarEstadoPago('pag-1001-P', 'pagado').status).toBe('pagado');
    expect(obtenerPago('pag-1001-P').status).toBe('pagado');
    expect(() => eliminarPago('pag-1001-P')).toThrow('Los pagos confirmados no se eliminan');
    expect(obtenerPago('pag-1002-P').status).toBe('anulado');
    expect(() => cambiarEstadoPago('pag-1002-P', 'anulado')).toThrow('ya está anulado');
    expect(() => eliminarPago('pag-1002-P')).toThrow('Los pagos confirmados no se eliminan');
  });

  it('elimina pagos pendientes', () => {
    eliminarPago('pag-1003-P');
    expect(obtenerPago('pag-1003-P')).toBeNull();
    expect(obtenerPagos()).toHaveLength(5);
  });
});
