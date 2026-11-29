import { describe, it, expect } from 'vitest';
import {
  MENSAJE_PERIODO_CERRADO,
  validarAsiento
} from '../../../src/contabilidad/validaciones-asientos.js';

const FECHA_ACTUAL = '2026-10-15';

const cuentas = [
  { id: 'cta-1020', codigo: '1020', nombre: 'Bancos', activa: true },
  { id: 'cta-4010', codigo: '4010', nombre: 'Ventas', activa: true },
  { id: 'cta-5010', codigo: '5010', nombre: 'Gastos', activa: true },
  { id: 'cta-9990', codigo: '9990', nombre: 'Cuenta inactiva', activa: false }
];

const periodos = [
  {
    id: 'per-cerrado',
    nombre: '2026-09',
    fechaInicio: '2026-09-01',
    fechaFin: '2026-09-30',
    estado: 'cerrado'
  },
  {
    id: 'per-abierto',
    nombre: '2026-10',
    fechaInicio: '2026-10-01',
    fechaFin: '2026-10-31',
    estado: 'abierto'
  }
];

function linea(cuentaId, debe, haber) {
  return {
    cuentaId,
    debe,
    haber,
    debeCentavos: debe,
    haberCentavos: haber,
    descripcion: 'Movimiento de prueba'
  };
}

function asientoDe(cambios = {}, lineas = null) {
  return {
    id: 'asi-1',
    numero: 'DI-1001',
    fecha: '2026-10-05',
    concepto: 'Venta de servicios',
    tipo: 'ingreso',
    estado: 'borrador',
    periodoId: 'per-abierto',
    lineas: lineas ?? [linea('cta-1020', 10000, 0), linea('cta-4010', 0, 10000)],
    ...cambios
  };
}

describe('validación de asientos', () => {
  it('acepta una partida doble cuadrada en centavos', () => {
    const resultado = validarAsiento(asientoDe(), cuentas, periodos, FECHA_ACTUAL);
    expect(resultado.valido).toBe(true);
    expect(resultado.errores).toEqual({});
  });

  it('rechaza un descuadre de un centavo', () => {
    const asiento = asientoDe({}, [linea('cta-1020', 10000, 0), linea('cta-4010', 0, 9999)]);
    const resultado = validarAsiento(asiento, cuentas, periodos, FECHA_ACTUAL);
    expect(resultado.valido).toBe(false);
    expect(resultado.errores.cuadratura).toBe('La suma del debe y del haber debe ser igual.');
  });

  it('rechaza cuentas inexistentes e inactivas', () => {
    const inexistente = validarAsiento(
      asientoDe({}, [linea('cta-0000', 10000, 0), linea('cta-4010', 0, 10000)]),
      cuentas,
      periodos,
      FECHA_ACTUAL
    );
    const inactiva = validarAsiento(
      asientoDe({}, [linea('cta-9990', 10000, 0), linea('cta-4010', 0, 10000)]),
      cuentas,
      periodos,
      FECHA_ACTUAL
    );
    expect(inexistente.errores.cuenta1).toBeTruthy();
    expect(inactiva.errores.cuenta1).toBeTruthy();
  });

  it('rechaza importes negativos, simultáneos y en cero', () => {
    const negativo = validarAsiento(
      asientoDe({}, [linea('cta-1020', -100, 0), linea('cta-4010', 0, -100)]),
      cuentas,
      periodos,
      FECHA_ACTUAL
    );
    const simultaneo = validarAsiento(
      asientoDe({}, [linea('cta-1020', 10000, 10000), linea('cta-4010', 0, 10000)]),
      cuentas,
      periodos,
      FECHA_ACTUAL
    );
    const cero = validarAsiento(
      asientoDe({}, [linea('cta-1020', 0, 0), linea('cta-4010', 0, 0)]),
      cuentas,
      periodos,
      FECHA_ACTUAL
    );
    expect(negativo.errores.importes1).toBeTruthy();
    expect(simultaneo.errores.importes1).toBeTruthy();
    expect(cero.errores.cuadratura).toBeTruthy();
  });

  it('rechaza fechas fuera del periodo indicado', () => {
    const resultado = validarAsiento(asientoDe({ fecha: '2026-11-05' }), cuentas, periodos, FECHA_ACTUAL);
    expect(resultado.valido).toBe(false);
    expect(resultado.errores.fecha).toBe('La fecha del asiento debe estar dentro del periodo seleccionado.');
  });

  it('bloquea periodos cerrados con el mensaje exacto', () => {
    const resultado = validarAsiento(
      asientoDe({ periodoId: 'per-cerrado', fecha: '2026-09-05' }),
      cuentas,
      periodos,
      FECHA_ACTUAL
    );
    expect(resultado.valido).toBe(false);
    expect(Object.values(resultado.errores)).toContain(MENSAJE_PERIODO_CERRADO);
  });

  it('usa fechaActual para evaluar el cierre declarado en el periodo', () => {
    const dinamicos = [{
      id: 'per-dinamico',
      nombre: '2026-10',
      fechaInicio: '2026-10-01',
      fechaFin: '2026-10-31',
      cerradoEn: '2026-10-10'
    }];
    const cerrado = validarAsiento(
      asientoDe({ periodoId: 'per-dinamico' }),
      cuentas,
      dinamicos,
      '2026-10-12'
    );
    const abierto = validarAsiento(
      asientoDe({ periodoId: 'per-dinamico' }),
      cuentas,
      dinamicos,
      '2026-10-09'
    );
    expect(Object.values(cerrado.errores)).toContain(MENSAJE_PERIODO_CERRADO);
    expect(abierto.valido).toBe(true);
  });

  it('exige al menos dos líneas', () => {
    const resultado = validarAsiento(
      asientoDe({}, [linea('cta-1020', 10000, 0)]),
      cuentas,
      periodos,
      FECHA_ACTUAL
    );
    expect(resultado.errores.lineas).toBe('El asiento debe tener al menos dos líneas.');
  });
});
