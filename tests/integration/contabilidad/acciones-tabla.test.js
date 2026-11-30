import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bootContabilidad, enviarFormulario, hacerClick, qs } from '../../setup/contabilidad.js';

function asignar(documento, id, valor) {
  qs(id, documento).value = valor;
}

function crearBorrador(contexto) {
  const documento = contexto.documento;
  asignar(documento, 'input-fecha-asiento', '2026-11-10');
  asignar(documento, 'select-periodo-asiento', 'per-2026-11');
  asignar(documento, 'input-glosa-asiento', 'Borrador de prueba');
  asignar(documento, 'linea-cuenta-0', 'cue-1010');
  asignar(documento, 'linea-debito-0', '1000');
  asignar(documento, 'linea-cuenta-1', 'cue-4010');
  asignar(documento, 'linea-credito-1', '1000');
  enviarFormulario(qs('form-asiento', documento), contexto.ventana);
  return contexto.app.cargarColeccion(contexto.app.CLAVES.asientos, [])
    .find((asiento) => asiento.concept === 'Borrador de prueba');
}

describe('acciones de tabla', () => {
  let contexto;

  beforeEach(async () => {
    contexto = await bootContabilidad({}, { vista: 'asientos' });
  });

  afterEach(() => {
    contexto.dom.window.close();
  });

  it('aprueba un asiento borrador desde el modal de estados', () => {
    const documento = contexto.documento;
    const borrador = crearBorrador(contexto);
    hacerClick(documento.querySelector(`#tabla-asientos [data-accion="cambiarEstado"][data-id="${borrador.id}"]`), contexto.ventana);
    expect(documento.querySelector('[role="dialog"]')).not.toBeNull();
    hacerClick(documento.querySelector('[data-modal-opcion="aprobado"]'), contexto.ventana);
    expect(qs('toast-root', documento).textContent).toContain('Estado actualizado.');
    const asientos = contexto.app.cargarColeccion(contexto.app.CLAVES.asientos, []);
    expect(asientos.find((asiento) => asiento.id === borrador.id).status).toBe('aprobado');
  });

  it('elimina un borrador después de confirmar', () => {
    const documento = contexto.documento;
    const borrador = crearBorrador(contexto);
    hacerClick(documento.querySelector(`#tabla-asientos [data-accion="eliminar"][data-id="${borrador.id}"]`), contexto.ventana);
    expect(qs('modal-titulo', documento).textContent).toBe('Confirmar eliminación');
    hacerClick(documento.querySelector('[data-modal-confirmar]'), contexto.ventana);
    expect(qs('toast-root', documento).textContent).toContain('Registro eliminado.');
    expect(contexto.app.cargarColeccion(contexto.app.CLAVES.asientos, [])).toHaveLength(10);
  });

  it('cierra un periodo abierto y registra la auditoría', async () => {
    const documento = contexto.documento;
    hacerClick(documento.querySelector('#enlace-menu-periodos'), contexto.ventana);
    hacerClick(documento.querySelector('#tabla-periodos [data-accion="cerrar"][data-id="per-2026-10"]'), contexto.ventana);
    hacerClick(documento.querySelector('[data-modal-confirmar]'), contexto.ventana);
    expect(qs('toast-root', documento).textContent).toContain('Periodo cerrado.');
    const periodos = contexto.app.cargarColeccion(contexto.app.CLAVES.periodos, []);
    expect(periodos.find((periodo) => periodo.id === 'per-2026-10').status).toBe('cerrado');
    const eventos = contexto.app.cargarColeccion(contexto.app.CLAVES.auditoria, []);
    expect(eventos.some((evento) => evento.accion === 'cerrar' && evento.numero === '2026-10')).toBe(true);
  });

  it('anula un cobro pendiente', async () => {
    const documento = contexto.documento;
    hacerClick(documento.querySelector('#enlace-menu-pagos'), contexto.ventana);
    hacerClick(documento.querySelector('#tabla-pagos [data-accion="cambiarEstado"][data-id="pag-1003-P"]'), contexto.ventana);
    hacerClick(documento.querySelector('[data-modal-opcion="anulado"]'), contexto.ventana);
    expect(qs('toast-root', documento).textContent).toContain('Estado actualizado.');
    const pagos = contexto.app.cargarColeccion(contexto.app.CLAVES.pagos, []);
    expect(pagos.find((pago) => pago.numero === 'PAG-1003').status).toBe('anulado');
  });
});
