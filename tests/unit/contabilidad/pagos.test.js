import { describe, it, expect } from 'vitest';
import {
  actualizarPago,
  anularPago,
  calcularEstadoPago,
  crearPago,
  eliminarPago,
  listarPagos,
  marcarPagado,
  obtenerPago
} from '../../../src/contabilidad/pagos.js';

const cuentas = [{ id: 'cta-1020', activa: true }];
const periodos = [
  { id: 'per-2026-10', fechaInicio: '2026-10-01', fechaFin: '2026-10-31', estado: 'abierto' },
  { id: 'per-2026-11', fechaInicio: '2026-11-01', fechaFin: '2026-11-30', estado: 'abierto' }
];

const pagoBase = {
  id: 'pag-1001',
  numero: 'PAG-1001',
  tipo: 'pago',
  fecha: '2026-10-05',
  vencimiento: '2026-10-10',
  entidadTipo: 'proveedor',
  entidadId: 'ent-1002',
  entidadNombre: 'Servicios del Sur SpA',
  cuentaId: 'cta-1020',
  metodo: 'transferencia',
  monto: 30000,
  montoCentavos: 30000,
  notas: 'Pago pendiente de gastos.',
  estado: 'pendiente',
  asientoId: null,
  creadoPor: '33.333.333-3',
  creadoEn: '2026-10-01',
  actualizadoEn: '2026-10-01'
};

const datosNuevos = {
  tipo: 'pago',
  fecha: '2026-10-06',
  vencimiento: '2026-10-09',
  entidadTipo: 'proveedor',
  entidadId: 'ent-1002',
  entidadNombre: 'Servicios del Sur SpA',
  cuentaId: 'cta-1020',
  metodo: 'cheque',
  montoCentavos: 12550,
  notas: 'Pago con cheque.'
};

describe('creación y edición de pagos', () => {
  it('crea el pago en centavos con número, auditoría y estado pendiente', () => {
    const resultado = crearPago(datosNuevos, [pagoBase], cuentas, periodos, '2026-10-05', '11.111.111-1');
    expect(resultado.errores).toEqual({});
    expect(resultado.pago).toMatchObject({
      id: 'pag-1002',
      numero: 'PAG-1002',
      monto: 12550,
      montoCentavos: 12550,
      estado: 'pendiente',
      creadoPor: '11.111.111-1',
      creadoEn: '2026-10-05',
      actualizadoEn: '2026-10-05'
    });
    expect(datosNuevos).not.toHaveProperty('id');
    expect(datosNuevos).not.toHaveProperty('numero');
  });

  it('rechaza el registro cuando el vencimiento es anterior', () => {
    const resultado = crearPago(
      { ...datosNuevos, vencimiento: '2026-10-03' },
      [pagoBase],
      cuentas,
      periodos,
      '2026-10-05'
    );
    expect(resultado.pago).toBeNull();
    expect(resultado.errores.vencimiento).toBe(
      'La fecha de vencimiento no puede ser anterior a la fecha del pago o cobro.'
    );
  });

  it('rechaza un número de pago repetido', () => {
    const resultado = crearPago(
      { ...datosNuevos, numero: 'PAG-1001' },
      [pagoBase],
      cuentas,
      periodos,
      '2026-10-05'
    );
    expect(resultado.pago).toBeNull();
    expect(resultado.errores.numero).toBe('El número de pago o cobro ya está registrado.');
  });

  it('actualiza importes y vencimiento conservando la auditoría de creación', () => {
    const resultado = actualizarPago(
      'pag-1001',
      { montoCentavos: 45075, vencimiento: '2026-10-12' },
      [pagoBase],
      cuentas,
      periodos,
      '2026-10-06'
    );
    expect(resultado.errores).toEqual({});
    expect(resultado.pago).toMatchObject({
      id: 'pag-1001',
      numero: 'PAG-1001',
      monto: 45075,
      montoCentavos: 45075,
      vencimiento: '2026-10-12',
      creadoPor: '33.333.333-3',
      creadoEn: '2026-10-01',
      actualizadoEn: '2026-10-06'
    });
  });

  it('no aplica una edición con vencimiento inválido', () => {
    const resultado = actualizarPago(
      'pag-1001',
      { vencimiento: '2026-10-01' },
      [pagoBase],
      cuentas,
      periodos,
      '2026-10-06'
    );
    expect(resultado.pago).toBeNull();
    expect(resultado.errores.vencimiento).toBe(
      'La fecha de vencimiento no puede ser anterior a la fecha del pago o cobro.'
    );
  });
});

describe('cambios de estado y consulta de pagos', () => {
  it('marca como pagado y anula usando un único campo de estado', () => {
    const pagado = marcarPagado('pag-1001', [pagoBase], '2026-10-06', periodos);
    expect(pagado.errores).toEqual({});
    expect(pagado.pago.estado).toBe('pagado');
    expect(pagado.pago).not.toHaveProperty('vencido');
    expect(pagado.pagos.find((pago) => pago.id === 'pag-1001').estado).toBe('pagado');

    const anulado = anularPago('pag-1001', [pagoBase], '2026-10-06', periodos);
    expect(anulado.pago.estado).toBe('anulado');
    expect(anulado.pago).not.toHaveProperty('anuladoEn');
    expect(marcarPagado('pag-1001', anulado.pagos, '2026-10-06', periodos).pago).toBeNull();
  });

  it('elimina un pago y bloquea la eliminación en periodo cerrado', () => {
    const eliminado = eliminarPago('pag-1001', [pagoBase], '2026-10-06', periodos);
    expect(eliminado.errores).toEqual({});
    expect(eliminado.pagos).toHaveLength(0);

    const cerrados = periodos.map((periodo) => ({ ...periodo, estado: 'cerrado' }));
    const bloqueado = eliminarPago('pag-1001', [pagoBase], '2026-10-06', cerrados);
    expect(bloqueado.pago).toBeNull();
    expect(bloqueado.errores.periodo).toBe(
      'El periodo está cerrado y no permite registrar ni modificar movimientos.'
    );
  });

  it('deriva el estado vencido sin persistirlo', () => {
    const referencia = '2026-10-01';
    expect(calcularEstadoPago({ ...pagoBase, vencimiento: '2026-09-28' }, referencia)).toBe('vencido');
    expect(calcularEstadoPago({ ...pagoBase, vencimiento: '2026-10-08' }, referencia)).toBe('pendiente');
    expect(calcularEstadoPago({ ...pagoBase, estado: 'pagado', vencimiento: '2026-09-28' }, referencia))
      .toBe('pagado');
    expect(calcularEstadoPago({ ...pagoBase, estado: 'anulado', vencimiento: '2026-09-28' }, referencia))
      .toBe('anulado');
    expect(calcularEstadoPago({ status: 'pendiente', fechaVencimiento: '2026-09-30' }, referencia))
      .toBe('vencido');
  });

  it('lista y obtiene copias de los pagos registrados', () => {
    const lista = listarPagos([pagoBase]);
    expect(lista).toHaveLength(1);
    expect(lista[0]).not.toBe(pagoBase);
    expect(obtenerPago('pag-1001', lista)).toMatchObject({ id: 'pag-1001', montoCentavos: 30000 });
    expect(obtenerPago('pag-9999', lista)).toBeNull();
  });
});
