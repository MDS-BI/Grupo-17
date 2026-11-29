import { describe, it, expect } from 'vitest';
import {
  actualizarAsiento,
  anularAsiento,
  aprobarAsiento,
  crearAsiento,
  diferenciaAsiento,
  eliminarAsiento,
  listarAsientos,
  obtenerAsiento,
  totalDebe,
  totalHaber
} from '../../../src/contabilidad/asientos.js';
import { MENSAJE_PERIODO_CERRADO } from '../../../src/contabilidad/validaciones-asientos.js';

const FECHA_ACTUAL = '2026-10-15';

const cuentas = [
  { id: 'cta-1020', codigo: '1020', nombre: 'Bancos', activa: true },
  { id: 'cta-4010', codigo: '4010', nombre: 'Ventas', activa: true }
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
    creadoPor: '22.222.222-2',
    creadoEn: FECHA_ACTUAL,
    actualizadoEn: FECHA_ACTUAL,
    ...cambios
  };
}

function datosDe(cambios = {}, lineas = null) {
  return {
    numero: 'DI-2001',
    fecha: '2026-10-05',
    concepto: 'Venta de servicios',
    tipo: 'ingreso',
    periodoId: 'per-abierto',
    lineas: lineas ?? [{ cuentaId: 'cta-1020', debe: 10000, haber: 0 }, { cuentaId: 'cta-4010', debe: 0, haber: 10000 }],
    ...cambios
  };
}

describe('creación de asientos', () => {
  it('crea un asiento cuadrado en borrador con importes normalizados', () => {
    const resultado = crearAsiento(datosDe(), cuentas, periodos, FECHA_ACTUAL, '22.222.222-2');
    expect(resultado.errores).toEqual({});
    expect(resultado.asiento).toMatchObject({
      numero: 'DI-2001',
      fecha: '2026-10-05',
      estado: 'borrador',
      creadoPor: '22.222.222-2',
      creadoEn: FECHA_ACTUAL,
      actualizadoEn: FECHA_ACTUAL
    });
    expect(resultado.asiento.lineas[0]).toMatchObject({ debe: 10000, debeCentavos: 10000, haber: 0, haberCentavos: 0 });
    expect(diferenciaAsiento(resultado.asiento)).toBe(0);
  });

  it('rechaza la creación cuando el asiento no cuadra', () => {
    const datos = datosDe({}, [
      { cuentaId: 'cta-1020', debe: 10000, haber: 0 },
      { cuentaId: 'cta-4010', debe: 0, haber: 9999 }
    ]);
    const resultado = crearAsiento(datos, cuentas, periodos, FECHA_ACTUAL);
    expect(resultado.asiento).toBeNull();
    expect(resultado.errores.cuadratura).toBeTruthy();
  });

  it('rechaza la creación en un periodo cerrado con el mensaje exacto', () => {
    const datos = datosDe({ periodoId: 'per-cerrado', fecha: '2026-09-05' });
    const resultado = crearAsiento(datos, cuentas, periodos, FECHA_ACTUAL);
    expect(resultado.asiento).toBeNull();
    expect(Object.values(resultado.errores)).toContain(MENSAJE_PERIODO_CERRADO);
  });
});

describe('modificación y ciclo de vida de asientos', () => {
  it('actualiza sin mutar el original y recalcula los totales', () => {
    const original = asientoDe();
    const cambios = {
      concepto: 'Concepto corregido',
      lineas: [{ cuentaId: 'cta-1020', debe: 15000, haber: 0 }, { cuentaId: 'cta-4010', debe: 0, haber: 15000 }]
    };
    const resultado = actualizarAsiento('asi-1', cambios, [original], cuentas, periodos, FECHA_ACTUAL);
    expect(resultado.errores).toEqual({});
    expect(resultado.asiento.concepto).toBe('Concepto corregido');
    expect(resultado.asiento).not.toBe(original);
    expect(original.concepto).toBe('Venta de servicios');
    expect(totalDebe(resultado.asiento)).toBe(15000);
    expect(totalHaber(resultado.asiento)).toBe(15000);
  });

  it('rechaza la modificación en un periodo cerrado con el mensaje exacto', () => {
    const cerrado = asientoDe({ periodoId: 'per-cerrado', fecha: '2026-09-05' });
    const resultado = actualizarAsiento('asi-1', { concepto: 'Otro concepto' }, [cerrado], cuentas, periodos, FECHA_ACTUAL);
    expect(resultado.asiento).toBeNull();
    expect(Object.values(resultado.errores)).toContain(MENSAJE_PERIODO_CERRADO);
  });

  it('elimina borradores y bloquea aprobados y periodos cerrados', () => {
    expect(eliminarAsiento('asi-1', [asientoDe()], periodos, FECHA_ACTUAL).eliminado).toBe(true);
    expect(eliminarAsiento('asi-1', [asientoDe({ estado: 'aprobado' })], periodos, FECHA_ACTUAL).eliminado).toBe(false);
    const cerrado = asientoDe({ periodoId: 'per-cerrado', fecha: '2026-09-05' });
    const resultado = eliminarAsiento('asi-1', [cerrado], periodos, FECHA_ACTUAL);
    expect(resultado.eliminado).toBe(false);
    expect(Object.values(resultado.errores)).toContain(MENSAJE_PERIODO_CERRADO);
  });

  it('aprueba y anula asientos del periodo abierto', () => {
    const aprobado = aprobarAsiento('asi-1', [asientoDe()], cuentas, periodos, FECHA_ACTUAL);
    expect(aprobado.errores).toEqual({});
    expect(aprobado.asiento.estado).toBe('aprobado');
    const anulado = anularAsiento('asi-1', [aprobado.asiento], periodos, FECHA_ACTUAL);
    expect(anulado.errores).toEqual({});
    expect(anulado.asiento.estado).toBe('anulado');
  });

  it('bloquea el cambio de estado en periodos cerrados', () => {
    const cerrado = asientoDe({ periodoId: 'per-cerrado', fecha: '2026-09-05' });
    const anulado = anularAsiento('asi-1', [cerrado], periodos, FECHA_ACTUAL);
    const aprobado = aprobarAsiento('asi-1', [cerrado], cuentas, periodos, FECHA_ACTUAL);
    expect(Object.values(anulado.errores)).toContain(MENSAJE_PERIODO_CERRADO);
    expect(Object.values(aprobado.errores)).toContain(MENSAJE_PERIODO_CERRADO);
  });
});

describe('consulta y totales de asientos', () => {
  it('calcula totales y diferencia en centavos enteros', () => {
    const asiento = asientoDe();
    expect(totalDebe(asiento)).toBe(10000);
    expect(totalHaber(asiento)).toBe(10000);
    expect(diferenciaAsiento(asiento)).toBe(0);
    const descuadrado = asientoDe({}, [linea('cta-1020', 10000, 0), linea('cta-4010', 0, 9000)]);
    expect(diferenciaAsiento(descuadrado)).toBe(1000);
  });

  it('lista, filtra y obtiene asientos sin exponer el original', () => {
    const primero = asientoDe();
    const segundo = asientoDe({ id: 'asi-2', numero: 'DI-1002', fecha: '2026-10-06', estado: 'aprobado' });
    expect(listarAsientos([primero, segundo]).map((asiento) => asiento.id)).toEqual(['asi-2', 'asi-1']);
    expect(listarAsientos([primero, segundo], { estado: 'borrador' }).map((asiento) => asiento.id)).toEqual(['asi-1']);
    expect(listarAsientos([primero, segundo], { cuentaId: 'cta-4010' })).toHaveLength(2);
    expect(obtenerAsiento('asi-2', [primero, segundo]).numero).toBe('DI-1002');
    expect(obtenerAsiento('inexistente', [primero])).toBeNull();
  });
});
