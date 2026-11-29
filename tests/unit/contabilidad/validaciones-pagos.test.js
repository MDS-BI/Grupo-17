import { describe, it, expect } from 'vitest';
import { mensajesPagos, validarPago } from '../../../src/contabilidad/validaciones-pagos.js';

const cuentas = [
  { id: 'cta-1020', codigo: '1020', nombre: 'Bancos', activa: true },
  { id: 'cta-1010', codigo: '1010', nombre: 'Caja', activa: true },
  { id: 'cta-9999', codigo: '9999', nombre: 'Cuenta inactiva', activa: false }
];

const periodos = [
  { id: 'per-2026-10', fechaInicio: '2026-10-01', fechaFin: '2026-10-31', estado: 'abierto' }
];

const pagoValido = {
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
  montoCentavos: 30000,
  notas: 'Pago de gastos de operación.',
  estado: 'pendiente',
  asientoId: null
};

describe('validación de pagos y cobros', () => {
  it('acepta un pago completo con vencimiento posterior', () => {
    expect(validarPago(pagoValido, cuentas, periodos, '2026-10-05')).toEqual({ valido: true, errores: {} });
  });

  it('rechaza el vencimiento anterior con el mensaje exacto', () => {
    const resultado = validarPago(
      { ...pagoValido, vencimiento: '2026-10-04' },
      cuentas,
      periodos,
      '2026-10-05'
    );
    expect(resultado.valido).toBe(false);
    expect(resultado.errores.vencimiento).toBe(
      'La fecha de vencimiento no puede ser anterior a la fecha del pago o cobro.'
    );
    expect(Object.values(resultado.errores)).toContain(mensajesPagos.vencimientoAnterior);
  });

  it('acepta que el vencimiento coincida con la fecha del movimiento', () => {
    expect(validarPago({ ...pagoValido, vencimiento: '2026-10-05' }, cuentas, periodos, '2026-10-05').valido)
      .toBe(true);
  });

  it('rechaza cuenta inactiva, monto fraccionario y método desconocido', () => {
    const resultado = validarPago({
      ...pagoValido,
      cuentaId: 'cta-9999',
      montoCentavos: 30000.5,
      metodo: 'criptomoneda'
    }, cuentas, periodos, '2026-10-05');
    expect(resultado.valido).toBe(false);
    expect(resultado.errores.cuentaId).toBe(mensajesPagos.cuentaInvalida);
    expect(resultado.errores.montoCentavos).toBe(mensajesPagos.montoInvalido);
    expect(resultado.errores.metodo).toBe(mensajesPagos.metodoInvalido);
  });

  it('bloquea la escritura en un periodo cerrado', () => {
    const cerrados = [{ ...periodos[0], estado: 'cerrado' }];
    const resultado = validarPago(pagoValido, cuentas, cerrados, '2026-10-05');
    expect(resultado.valido).toBe(false);
    expect(resultado.errores.periodo).toBe(
      'El periodo está cerrado y no permite registrar ni modificar movimientos.'
    );
  });

  it('interpreta los alias de fecha, monto y cuenta en centavos', () => {
    const resultado = validarPago({
      date: '2026-10-06',
      fechaVencimiento: '2026-10-08',
      cuenta_id: 'cta-1010',
      entidad_id: 'ent-1001',
      amount: '12550',
      method: 'cheque',
      tipo: 'cobro'
    }, cuentas, periodos, '2026-10-06');
    expect(resultado).toEqual({ valido: true, errores: {} });
  });
});
