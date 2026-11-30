import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { instalarAlmacen } from '../../setup/contabilidad.js';
import { CLAVES, cargarColeccion, guardarColeccion } from '../../../src/contabilidad/almacenamiento.js';
import {
  filtrarAuditoria, formatearCambios, obtenerAuditoria,
  registrarAuditoria, registrarCambios
} from '../../../src/contabilidad/auditoria.js';

const SESION = {
  estado: 'autenticada',
  usuarioRut: '22.222.222-2',
  usuarioNombre: 'Carlos Rojas',
  rolId: 'contador',
  rolNombre: 'Contador',
  permisos: []
};

describe('auditoría', () => {
  beforeEach(() => {
    instalarAlmacen();
    guardarColeccion(CLAVES.sesion, SESION);
  });

  afterEach(() => {
    instalarAlmacen();
  });

  it('registra eventos con datos de la sesión activa', () => {
    const evento = registrarAuditoria({
      accion: 'crear', tipoMovimiento: 'asiento', movimientoId: 'asi-1', numero: 'DI-1'
    });
    expect(evento.id).toBe('aud-1');
    expect(evento.usuarioRut).toBe('22.222.222-2');
    expect(evento.rolNombre).toBe('Contador');
    expect(obtenerAuditoria()).toHaveLength(1);
    expect(cargarColeccion(CLAVES.auditoria, [])[0].numero).toBe('DI-1');
  });

  it('formatea cambios de importe y etiquetas conocidas', () => {
    const evento = registrarAuditoria({
      accion: 'editar', tipoMovimiento: 'pago', numero: 'PAG-1',
      camposModificados: [
        { campo: 'amount', valorAnterior: 100000, valorNuevo: 200000 },
        { campo: 'status', valorAnterior: 'pendiente', valorNuevo: 'pagado' },
        { campo: '', valorAnterior: 1, valorNuevo: 2 }
      ]
    });
    expect(formatearCambios(evento)).toEqual([
      'Importe: $1.000 → $2.000',
      'Estado: pendiente → pagado'
    ]);
  });

  it('registra solo campos modificados y permite filtrar', () => {
    expect(registrarCambios('asiento', { id: 'asi-2', numero: 'DI-2', concept: 'Nuevo' },
      ['concept', 'notes'], { concept: 'Viejo', notes: '' })).not.toBeNull();
    expect(registrarCambios('asiento', { id: 'asi-3', numero: 'DI-3', concept: 'Igual' },
      ['concept'], { concept: 'Igual' })).toBeNull();
    expect(obtenerAuditoria()).toHaveLength(1);
    expect(filtrarAuditoria({ numero: 'DI-2' })).toHaveLength(1);
    expect(filtrarAuditoria({ texto: 'carlos' })).toHaveLength(1);
    expect(filtrarAuditoria({ accion: 'crear' })).toHaveLength(0);
  });
});
