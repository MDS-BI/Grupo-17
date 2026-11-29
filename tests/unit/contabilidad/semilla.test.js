import { describe, it, expect } from 'vitest';
import { sumarCentavos } from '../../../src/contabilidad/dinero.js';
import { crearDatosSemilla, FECHA_REFERENCIA_SEMILLA } from '../../../src/contabilidad/semilla.js';

function desplazarFecha(fecha, dias) {
  const fechaBase = new Date(`${fecha}T00:00:00.000Z`);
  fechaBase.setUTCDate(fechaBase.getUTCDate() + dias);
  return fechaBase.toISOString().slice(0, 10);
}

describe('semilla determinista', () => {
  it('devuelve el objeto completo del contrato con la fecha de referencia fija', () => {
    const datos = crearDatosSemilla();

    expect(FECHA_REFERENCIA_SEMILLA).toBe('2026-10-01');
    expect(Object.keys(datos)).toEqual([
      'periodos',
      'cuentas',
      'asientos',
      'lineas',
      'pagos',
      'entidades',
      'documentos',
      'usuarios',
      'roles',
      'auditoria'
    ]);
    expect(crearDatosSemilla('2026-10-01')).toEqual(datos);
    expect(crearDatosSemilla(new Date('2026-10-01T12:00:00.000Z'))).toEqual(datos);
    expect(datos.periodos.map((periodo) => periodo.nombre)).toEqual(['2026-09', '2026-10', '2026-11']);
    expect(datos.usuarios.map((usuario) => usuario.rol_id)).toEqual([
      'administrador',
      'contador',
      'tesorero',
      'auditor'
    ]);
    expect(datos.roles.map((rol) => rol.id)).toEqual([
      'administrador',
      'contador',
      'tesorero',
      'auditor'
    ]);
    expect(datos.usuarios.every((usuario) => (
      usuario.rutNormalizado === usuario.rut.replace(/[.-]/g, '').toLowerCase()
    ))).toBe(true);
  });

  it('cuadra por partida doble con montos enteros en centavos', () => {
    const datos = crearDatosSemilla();
    let totalLineas = 0;

    expect(datos.asientos.filter((asiento) => asiento.estado === 'aprobado').length).toBeGreaterThanOrEqual(8);
    expect(datos.asientos.some((asiento) => asiento.estado === 'borrador')).toBe(true);

    for (const asiento of datos.asientos) {
      const debe = sumarCentavos(asiento.lineas.map((linea) => linea.debeCentavos));
      const haber = sumarCentavos(asiento.lineas.map((linea) => linea.haberCentavos));
      expect(asiento.lineas.length).toBeGreaterThanOrEqual(2);
      expect(debe).toBe(haber);
      expect(debe).toBeGreaterThan(0);
      totalLineas += asiento.lineas.length;
    }

    expect(datos.lineas).toHaveLength(totalLineas);
    expect(datos.lineas.map((linea) => linea.id)).toEqual(
      datos.asientos.flatMap((asiento) => asiento.lineas.map((linea) => linea.id))
    );

    for (const linea of datos.lineas) {
      expect(Number.isSafeInteger(linea.debeCentavos)).toBe(true);
      expect(Number.isSafeInteger(linea.haberCentavos)).toBe(true);
      expect(linea.debe).toBe(linea.debeCentavos);
      expect(linea.haber).toBe(linea.haberCentavos);
      expect(linea.debeCentavos === 0 || linea.haberCentavos === 0).toBe(true);
      expect(datos.cuentas.some((cuenta) => cuenta.id === linea.cuentaId)).toBe(true);
    }
  });

  it('gobierna todos los vencimientos con la fecha de referencia inyectada', () => {
    const inicial = crearDatosSemilla('2026-10-01');
    const desplazada = crearDatosSemilla('2026-11-15');
    const diferenciaDias = 45;

    expect(desplazada.pagos).toHaveLength(inicial.pagos.length);

    for (let indice = 0; indice < inicial.pagos.length; indice += 1) {
      const pagoInicial = inicial.pagos[indice];
      const pagoDesplazado = desplazada.pagos[indice];
      expect(pagoDesplazado.fecha).toBe(desplazarFecha(pagoInicial.fecha, diferenciaDias));
      expect(pagoDesplazado.vencimiento).toBe(desplazarFecha(pagoInicial.vencimiento, diferenciaDias));
      expect(pagoDesplazado.vencimiento >= pagoDesplazado.fecha).toBe(true);
    }

    expect(inicial.pagos.find((pago) => pago.numero === 'COB-1003').vencimiento).toBe('2026-12-04');
  });

  it('mantiene coherentes entidades, documentos, usuarios, roles y auditoría', () => {
    const datos = crearDatosSemilla();
    const estadosPago = [...new Set(datos.pagos.map((pago) => pago.estado))].sort();
    const accionesAuditoria = [...new Set(datos.auditoria.map((evento) => evento.accion))].sort();
    const movimientos = new Set([
      ...datos.asientos.map((asiento) => asiento.id),
      ...datos.pagos.map((pago) => pago.id)
    ]);

    expect(estadosPago).toEqual(['anulado', 'pagado', 'pendiente']);
    expect(accionesAuditoria).toEqual(['anular', 'crear', 'editar']);
    expect(datos.pagos.every((pago) => (
      Number.isSafeInteger(pago.montoCentavos)
      && pago.monto === pago.montoCentavos
      && pago.montoCentavos > 0
      && datos.entidades.some((entidad) => entidad.id === pago.entidadId)
    ))).toBe(true);
    expect(datos.documentos.every((documento) => (
      Number.isSafeInteger(documento.monto)
      && documento.monto > 0
      && datos.entidades.some((entidad) => entidad.id === documento.entidadId)
    ))).toBe(true);
    expect(datos.roles.every((rol) => (
      rol.permisos.length > 0
      && rol.permisos.every((permiso) => Array.isArray(permiso.acciones))
      && Array.isArray(rol.accionesPanel)
    ))).toBe(true);
    expect(datos.auditoria.every((evento) => movimientos.has(evento.entidadId))).toBe(true);
  });
});
