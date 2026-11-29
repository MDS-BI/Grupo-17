import { describe, it, expect } from 'vitest';
import {
  historialPorMovimiento,
  listarEventos,
  puedeConsultarAuditoria,
  registrarEvento
} from '../../../src/contabilidad/auditoria.js';
import { crearRoles } from '../../../src/contabilidad/roles.js';

function sesionDe(rolId) {
  const rol = crearRoles().find((entrada) => entrada.id === rolId);
  return {
    id: 'ses-1',
    usuarioRut: '11.111.111-1',
    rolId: rol.id,
    permisos: rol.permisos.map((permiso) => ({ ...permiso, acciones: [...permiso.acciones] })),
    panelInicio: rol.panelInicio,
    estado: 'autenticada'
  };
}

function evento(accion, entidad, entidadId, fecha, usuarioRut = '22.222.222-2') {
  return registrarEvento([], {
    accion,
    entidad,
    entidadId,
    numero: entidadId === 'asi-1' ? 'DI-1001' : 'PAG-1001',
    usuarioRut
  }, fecha)[0];
}

describe('registro de eventos de auditoría', () => {
  it('devuelve un arreglo nuevo e inmutable con el evento registrado', () => {
    const originales = [];
    const resultado = registrarEvento(originales, {
      accion: 'crear',
      entidad: 'asiento',
      entidadId: 'asi-1',
      numero: 'DI-1001',
      usuarioRut: '22.222.222-2'
    }, '2026-10-05');
    expect(originales).toEqual([]);
    expect(resultado).not.toBe(originales);
    expect(resultado).toHaveLength(1);
    expect(resultado[0]).toMatchObject({
      id: 'aud-0001',
      fecha: '2026-10-05',
      accion: 'crear',
      entidad: 'asiento',
      entidadId: 'asi-1',
      usuarioRut: '22.222.222-2'
    });
    expect(resultado[0].detalle).toContain('DI-1001');
  });

  it('no registra ediciones sin cambios reales ni datos incompletos', () => {
    const inicial = [evento('crear', 'asiento', 'asi-1', '2026-10-05')];
    const sinCambios = registrarEvento(inicial, {
      accion: 'editar',
      entidad: 'asiento',
      entidadId: 'asi-1',
      camposModificados: [{ campo: 'concepto', valorAnterior: 'Igual', valorNuevo: 'Igual' }]
    }, '2026-10-06');
    expect(sinCambios).toHaveLength(1);
    expect(sinCambios).not.toBe(inicial);
    expect(registrarEvento(inicial, { accion: 'crear' }, '2026-10-06')).toHaveLength(1);
  });

  it('asigna identificadores consecutivos a eventos posteriores', () => {
    const primero = evento('crear', 'asiento', 'asi-1', '2026-10-05');
    const resultado = registrarEvento([primero], {
      accion: 'editar',
      entidad: 'asiento',
      entidadId: 'asi-1',
      detalle: 'Se ajustó el concepto del asiento.'
    }, '2026-10-06');
    expect(resultado.map((entrada) => entrada.id)).toEqual(['aud-0001', 'aud-0002']);
  });
});

describe('consulta de auditoría', () => {
  const eventos = [
    { ...evento('crear', 'asiento', 'asi-1', '2026-10-05'), id: 'aud-0001' },
    { ...evento('editar', 'asiento', 'asi-1', '2026-10-06'), id: 'aud-0002' },
    { ...evento('anular', 'pago', 'pag-1', '2026-10-07', '33.333.333-3'), id: 'aud-0003' }
  ];

  it('lista eventos del más reciente al más antiguo y aplica filtros', () => {
    expect(listarEventos(eventos).map((entrada) => entrada.id)).toEqual(['aud-0003', 'aud-0002', 'aud-0001']);
    expect(listarEventos(eventos, { accion: 'anular' }).map((entrada) => entrada.entidadId)).toEqual(['pag-1']);
    expect(listarEventos(eventos, { entidad: 'asiento', usuarioRut: '22.222.222-2' })).toHaveLength(2);
    expect(listarEventos(eventos, { fechaDesde: '2026-10-06' })).toHaveLength(2);
  });

  it('devuelve el historial cronológico de un movimiento', () => {
    expect(historialPorMovimiento(eventos, 'asiento', 'asi-1').map((entrada) => entrada.accion)).toEqual([
      'crear',
      'editar'
    ]);
    expect(historialPorMovimiento(eventos, 'pago', 'pag-1')).toHaveLength(1);
    expect(historialPorMovimiento(eventos, 'asiento', 'inexistente')).toEqual([]);
  });

  it('permite la consulta solo al rol auditor con sesión vigente', () => {
    expect(puedeConsultarAuditoria(sesionDe('auditor'))).toBe(true);
    for (const rolId of ['administrador', 'contador', 'tesorero']) {
      expect(puedeConsultarAuditoria(sesionDe(rolId))).toBe(false);
    }
    expect(puedeConsultarAuditoria(null)).toBe(false);
  });
});
