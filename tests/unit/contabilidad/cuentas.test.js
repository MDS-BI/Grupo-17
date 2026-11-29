import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  validarCuenta,
  crearCuenta,
  actualizarCuenta,
  eliminarCuenta,
  listarCuentas,
  obtenerCuenta,
  codigoExiste
} from '../../../src/contabilidad/cuentas.js';

function cuentaBase(cambios = {}) {
  return {
    id: 'cta-1010',
    codigo: '1010',
    nombre: 'Caja',
    tipo: 'activo',
    naturaleza: 'deudora',
    descripcion: 'Efectivo disponible en caja.',
    activa: true,
    creadoEn: '2026-10-01',
    actualizadoEn: '2026-10-01',
    ...cambios
  };
}

function datosCuenta(cambios = {}) {
  return {
    codigo: '1040',
    nombre: 'Cuenta de prueba',
    tipo: 'activo',
    naturaleza: 'deudora',
    ...cambios
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('validarCuenta reexportada desde el módulo de cuentas', () => {
  it('devuelve el resultado de la validación compartida', () => {
    expect(validarCuenta(datosCuenta(), []).valido).toBe(true);
  });
});

describe('codigoExiste', () => {
  it('detecta códigos repetidos con espacios', () => {
    expect(codigoExiste(' 1010 ', [cuentaBase()])).toBe(true);
  });

  it('responde falso cuando el código no está registrado', () => {
    expect(codigoExiste('2040', [cuentaBase()])).toBe(false);
    expect(codigoExiste('   ', [cuentaBase()])).toBe(false);
  });

  it('excluye la cuenta indicada por identificador', () => {
    expect(codigoExiste('1010', [cuentaBase()], 'cta-1010')).toBe(false);
    expect(codigoExiste('1010', [cuentaBase()], 'cta-otra')).toBe(true);
  });

  it('tolera listas ausentes', () => {
    expect(codigoExiste('1010', null)).toBe(false);
  });
});

describe('crearCuenta', () => {
  it('crea la cuenta normalizada con la fecha inyectada', () => {
    const lista = [cuentaBase()];
    const resultado = crearCuenta({
      codigo: ' 1020 ',
      nombre: ' Bancos ',
      tipo: 'activo',
      naturaleza: 'deudora',
      descripcion: ' Cuenta bancaria ',
      activa: false
    }, lista, '2026-11-29');

    expect(resultado.errores).toEqual({});
    expect(resultado.cuenta).toEqual({
      id: 'cta-1020',
      codigo: '1020',
      nombre: 'Bancos',
      tipo: 'activo',
      naturaleza: 'deudora',
      descripcion: 'Cuenta bancaria',
      activa: false,
      creadoEn: '2026-11-29',
      actualizadoEn: '2026-11-29'
    });
  });

  it('usa la fecha actual cuando no se inyecta otra', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-29T09:30:00.000Z'));
    const { cuenta } = crearCuenta(datosCuenta(), [], undefined);
    expect(cuenta.creadoEn).toBe('2026-11-29');
    expect(cuenta.actualizadoEn).toBe('2026-11-29');
  });

  it('aplica valores por defecto para descripción y estado', () => {
    const { cuenta } = crearCuenta({ codigo: '1050', nombre: 'Caja chica', tipo: 'activo', naturaleza: 'deudora' }, [], '2026-11-29');
    expect(cuenta.descripcion).toBe('');
    expect(cuenta.activa).toBe(true);
  });

  it('rechaza códigos duplicados sin modificar la lista', () => {
    const original = cuentaBase();
    const lista = [original];
    const resultado = crearCuenta(datosCuenta({ codigo: '1010' }), lista, '2026-11-29');
    expect(resultado.cuenta).toBeNull();
    expect(resultado.errores).toEqual({ codigo: 'El código de la cuenta ya está registrado.' });
    expect(lista).toEqual([original]);
    expect(lista[0]).toBe(original);
  });

  it('rechaza datos inválidos', () => {
    const resultado = crearCuenta(datosCuenta({ nombre: '', tipo: 'capital', naturaleza: 'acreedora' }), [], '2026-11-29');
    expect(resultado.cuenta).toBeNull();
    expect(resultado.errores).toEqual({
      nombre: 'Ingresa el nombre de la cuenta.',
      tipo: 'Selecciona un tipo de cuenta válido.'
    });
  });

  it('evita colisionar con identificadores existentes', () => {
    const lista = [cuentaBase({ codigo: '9999' })];
    const { cuenta } = crearCuenta(datosCuenta({ codigo: '1010' }), lista, '2026-11-29');
    expect(cuenta.id).toBe('cta-1010-2');
  });
});

describe('actualizarCuenta', () => {
  it('actualiza los cambios permitidos y conserva identificador y creación', () => {
    const original = cuentaBase();
    const lista = [original];
    const resultado = actualizarCuenta('cta-1010', {
      nombre: ' Caja principal ',
      descripcion: ' Efectivo principal ',
      activa: false
    }, lista, '2026-11-29');

    expect(resultado.errores).toEqual({});
    expect(resultado.cuenta).toEqual({
      ...original,
      nombre: 'Caja principal',
      descripcion: 'Efectivo principal',
      activa: false,
      actualizadoEn: '2026-11-29'
    });
    expect(original.nombre).toBe('Caja');
    expect(lista[0]).toBe(original);
  });

  it('ignora cambios sobre el identificador y la fecha de creación', () => {
    const resultado = actualizarCuenta('cta-1010', {
      id: 'cta-otro',
      creadoEn: '2000-01-01'
    }, [cuentaBase()], '2026-11-29');
    expect(resultado.cuenta.id).toBe('cta-1010');
    expect(resultado.cuenta.creadoEn).toBe('2026-10-01');
    expect(resultado.cuenta.actualizadoEn).toBe('2026-11-29');
  });

  it('rechaza un código perteneciente a otra cuenta', () => {
    const lista = [
      cuentaBase(),
      cuentaBase({ id: 'cta-1020', codigo: '1020', nombre: 'Bancos' })
    ];
    const resultado = actualizarCuenta('cta-1010', { codigo: '1020' }, lista, '2026-11-29');
    expect(resultado.cuenta).toBeNull();
    expect(resultado.errores).toEqual({ codigo: 'El código de la cuenta ya está registrado.' });
    expect(lista).toHaveLength(2);
  });

  it('valida el registro resultante', () => {
    const resultado = actualizarCuenta('cta-1010', { tipo: 'ingreso' }, [cuentaBase()], '2026-11-29');
    expect(resultado.cuenta).toBeNull();
    expect(resultado.errores).toEqual({ naturaleza: 'La naturaleza no corresponde al tipo de la cuenta.' });
  });

  it('informa cuando la cuenta no existe', () => {
    expect(actualizarCuenta('cta-inexistente', { nombre: 'Otra' }, [cuentaBase()], '2026-11-29')).toEqual({
      cuenta: null,
      errores: { global: 'No se encontró la cuenta.' }
    });
  });
});

describe('eliminarCuenta', () => {
  it('permite eliminar cuando no hay información de movimientos', () => {
    const original = cuentaBase();
    const lista = [original];
    expect(eliminarCuenta('cta-1010', lista)).toEqual({ eliminada: true, errores: {} });
    expect(lista).toEqual([original]);
  });

  it('bloquea la eliminación cuando la cuenta registra movimientos', () => {
    const casos = [
      cuentaBase({ movimientos: 2 }),
      cuentaBase({ lineas: [{ id: 'lin-1' }] }),
      cuentaBase({ asientos: ['asi-1002'] }),
      cuentaBase({ tieneMovimientos: true })
    ];

    for (const cuenta of casos) {
      expect(eliminarCuenta(cuenta.id, [cuenta])).toEqual({
        eliminada: false,
        errores: { global: 'No se puede eliminar una cuenta con movimientos.' }
      });
    }
  });

  it('permite eliminar cuando los movimientos están vacíos', () => {
    expect(eliminarCuenta('cta-1010', [cuentaBase({ movimientos: 0, lineas: [] })])).toEqual({
      eliminada: true,
      errores: {}
    });
  });

  it('informa cuando la cuenta no existe', () => {
    expect(eliminarCuenta('cta-inexistente', [cuentaBase()])).toEqual({
      eliminada: false,
      errores: { global: 'No se encontró la cuenta.' }
    });
  });
});

describe('listarCuentas', () => {
  const cuentas = [
    cuentaBase(),
    cuentaBase({
      id: 'cta-2010',
      codigo: '2010',
      nombre: 'Proveedores',
      tipo: 'pasivo',
      naturaleza: 'acreedora'
    }),
    cuentaBase({
      id: 'cta-5010',
      codigo: '5010',
      nombre: 'Gastos de operación',
      tipo: 'gasto',
      naturaleza: 'deudora',
      activa: false
    })
  ];

  it('devuelve una copia sin filtro y conserva el orden', () => {
    const resultado = listarCuentas(cuentas);
    expect(resultado).not.toBe(cuentas);
    expect(resultado).toEqual(cuentas);
  });

  it('busca por código, nombre o tipo sin tildes ni mayúsculas', () => {
    expect(listarCuentas(cuentas, { texto: 'GASTOS DE OPERACION' }).map((cuenta) => cuenta.id)).toEqual(['cta-5010']);
    expect(listarCuentas(cuentas, { texto: '2010' }).map((cuenta) => cuenta.id)).toEqual(['cta-2010']);
    expect(listarCuentas(cuentas, { texto: 'ingreso' })).toEqual([]);
    expect(listarCuentas(cuentas, 'proveedores').map((cuenta) => cuenta.id)).toEqual(['cta-2010']);
  });

  it('combina filtros por campo y por estado', () => {
    expect(listarCuentas(cuentas, { tipo: 'activo', activa: true }).map((cuenta) => cuenta.id)).toEqual(['cta-1010']);
    expect(listarCuentas(cuentas, { activa: false }).map((cuenta) => cuenta.id)).toEqual(['cta-5010']);
    expect(listarCuentas(cuentas, { naturaleza: 'deudora' })).toHaveLength(2);
    expect(listarCuentas(cuentas, { codigo: '101' })).toHaveLength(1);
  });

  it('tolera filtros nulos y listas ausentes', () => {
    expect(listarCuentas(null)).toEqual([]);
    expect(listarCuentas(cuentas, null)).toHaveLength(3);
  });
});

describe('obtenerCuenta', () => {
  it('encuentra la cuenta por identificador', () => {
    const original = cuentaBase();
    expect(obtenerCuenta('cta-1010', [original])).toBe(original);
  });

  it('devuelve null cuando no hay coincidencia', () => {
    expect(obtenerCuenta('cta-otra', [cuentaBase()])).toBeNull();
    expect(obtenerCuenta(null, [cuentaBase()])).toBeNull();
    expect(obtenerCuenta('cta-1010', null)).toBeNull();
  });
});
