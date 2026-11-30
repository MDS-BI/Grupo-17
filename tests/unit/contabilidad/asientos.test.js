import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { instalarAlmacen } from '../../setup/contabilidad.js';
import { CLAVES, cargarColeccion, cargarDatosEjemplo } from '../../../src/contabilidad/almacenamiento.js';
import {
  actualizarAsiento, cambiarEstadoAsiento, crearAsiento, eliminarAsiento,
  numerarAsiento, obtenerAsiento, obtenerAsientos, obtenerLineas
} from '../../../src/contabilidad/asientos.js';

function lineasEquilibradas(concepto = 'Asiento de prueba') {
  return [
    { cuenta_id: 'cue-1010', concept: concepto, debit: 1000, credit: 0 },
    { cuenta_id: 'cue-4010', concept: concepto, debit: 0, credit: 1000 }
  ];
}

describe('asientos contables', () => {
  beforeEach(() => {
    instalarAlmacen();
    cargarDatosEjemplo();
  });

  afterEach(() => {
    instalarAlmacen();
  });

  it('numera y crea asientos en borrador con partida doble', () => {
    expect(numerarAsiento('DI')).toBe(1011);
    const asiento = crearAsiento({
      date: '2026-11-10', period_id: 'per-2026-11', concept: 'Venta de prueba', status: 'borrador'
    }, lineasEquilibradas('Venta de prueba'));
    expect(asiento.numero).toBe('DI-1011');
    expect(asiento.totalDebit).toBe(100000);
    expect(asiento.totalCredit).toBe(100000);
    expect(obtenerAsientos()).toHaveLength(11);
    expect(obtenerLineas(asiento.id)).toHaveLength(2);
  });

  it('rechaza asientos desbalanceados', () => {
    expect(() => crearAsiento({
      date: '2026-11-10', period_id: 'per-2026-11', concept: 'Desbalanceado'
    }, [
      { cuenta_id: 'cue-1010', debit: 100000, credit: 0 },
      { cuenta_id: 'cue-4010', debit: 0, credit: 90000 }
    ])).toThrow('iguales');
    expect(obtenerAsientos()).toHaveLength(10);
  });

  it('actualiza líneas solo en borrador', () => {
    const asiento = crearAsiento({
      date: '2026-11-10', period_id: 'per-2026-11', concept: 'Original'
    }, lineasEquilibradas('Original'));
    const actualizado = actualizarAsiento(asiento.id, { concept: 'Modificado' }, lineasEquilibradas('Modificado'));
    expect(actualizado.concept).toBe('Modificado');
    expect(obtenerLineas(asiento.id)[0].concept).toBe('Modificado');
    expect(() => actualizarAsiento('asi-1008', { concept: 'Ajuste' }, lineasEquilibradas('Ajuste')))
      .toThrow('Solo los asientos en borrador');
  });

  it('cambia estados y conserva la trazabilidad del asiento', () => {
    const asiento = crearAsiento({
      date: '2026-11-10', period_id: 'per-2026-11', concept: 'Aprobable'
    }, lineasEquilibradas('Aprobable'));
    expect(cambiarEstadoAsiento(asiento.id, 'aprobado').status).toBe('aprobado');
    expect(cambiarEstadoAsiento(asiento.id, 'cancelado').status).toBe('cancelado');
    expect(() => cambiarEstadoAsiento(asiento.id, 'archivado')).toThrow('no es válido');
    expect(obtenerAsiento(asiento.id).status).toBe('cancelado');
  });

  it('elimina solo borradores y limpia sus líneas', () => {
    const asiento = crearAsiento({
      date: '2026-11-10', period_id: 'per-2026-11', concept: 'Temporal'
    }, lineasEquilibradas('Temporal'));
    expect(() => eliminarAsiento('asi-1001')).toThrow('Solo se pueden eliminar asientos en borrador');
    eliminarAsiento(asiento.id);
    expect(obtenerAsiento(asiento.id)).toBeNull();
    expect(obtenerLineas(asiento.id)).toHaveLength(0);
    const almacen = cargarColeccion(CLAVES.lineas, []);
    expect(almacen.some((linea) => linea.asiento_id === asiento.id)).toBe(false);
  });
});
