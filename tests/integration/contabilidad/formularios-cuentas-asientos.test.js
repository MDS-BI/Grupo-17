import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bootContabilidad, enviarFormulario, hacerClick, qs } from '../../setup/contabilidad.js';

function asignar(documento, id, valor) {
  qs(id, documento).value = valor;
}

describe('formularios de cuentas y asientos', () => {
  let contexto;

  beforeEach(async () => {
    contexto = await bootContabilidad({}, { vista: 'cuentas' });
  });

  afterEach(() => {
    contexto.dom.window.close();
  });

  it('crea y edita una cuenta contable desde el formulario', () => {
    const documento = contexto.documento;
    asignar(documento, 'input-codigo-cuenta', '1090');
    asignar(documento, 'input-nombre-cuenta', 'Banco de prueba');
    asignar(documento, 'select-tipo-cuenta', 'activo');
    enviarFormulario(qs('form-cuenta', documento), contexto.ventana);
    expect(qs('toast-root', documento).textContent).toContain('Cuenta creada.');
    let cuentas = contexto.app.cargarColeccion(contexto.app.CLAVES.cuentas, []);
    expect(cuentas).toHaveLength(13);
    const creada = cuentas.find((cuenta) => cuenta.code === '1090');
    expect(creada.name).toBe('Banco de prueba');

    const botonEditar = documento.querySelector(`#tabla-cuentas [data-accion="editar"][data-id="${creada.id}"]`);
    hacerClick(botonEditar, contexto.ventana);
    asignar(documento, 'input-nombre-cuenta', 'Banco editado');
    enviarFormulario(qs('form-cuenta', documento), contexto.ventana);
    expect(qs('toast-root', documento).textContent).toContain('Cuenta actualizada.');
    cuentas = contexto.app.cargarColeccion(contexto.app.CLAVES.cuentas, []);
    expect(cuentas.find((cuenta) => cuenta.code === '1090').name).toBe('Banco editado');
  });

  it('registra un asiento en borrador con partida doble', () => {
    const documento = contexto.documento;
    hacerClick(documento.querySelector('#enlace-menu-asientos'), contexto.ventana);
    asignar(documento, 'input-fecha-asiento', '2026-11-10');
    asignar(documento, 'select-periodo-asiento', 'per-2026-11');
    asignar(documento, 'input-glosa-asiento', 'Venta de prueba');
    asignar(documento, 'linea-cuenta-0', 'cue-1010');
    asignar(documento, 'linea-glosa-0', 'Cobro');
    asignar(documento, 'linea-debito-0', '1000');
    asignar(documento, 'linea-cuenta-1', 'cue-4010');
    asignar(documento, 'linea-glosa-1', 'Ingreso');
    asignar(documento, 'linea-credito-1', '1000');
    enviarFormulario(qs('form-asiento', documento), contexto.ventana);
    expect(qs('toast-root', documento).textContent).toContain('Asiento registrado.');
    const asientos = contexto.app.cargarColeccion(contexto.app.CLAVES.asientos, []);
    expect(asientos).toHaveLength(11);
    const creado = asientos.find((asiento) => asiento.concept === 'Venta de prueba');
    expect(creado.numero).toBe('DI-1011');
    expect(creado.totalDebit).toBe(100000);
    expect(creado.totalCredit).toBe(100000);
  });

  it('rechaza un asiento desbalanceado', () => {
    const documento = contexto.documento;
    hacerClick(documento.querySelector('#enlace-menu-asientos'), contexto.ventana);
    asignar(documento, 'input-fecha-asiento', '2026-11-10');
    asignar(documento, 'select-periodo-asiento', 'per-2026-11');
    asignar(documento, 'input-glosa-asiento', 'Desbalanceado');
    asignar(documento, 'linea-cuenta-0', 'cue-1010');
    asignar(documento, 'linea-debito-0', '1000');
    asignar(documento, 'linea-cuenta-1', 'cue-4010');
    asignar(documento, 'linea-credito-1', '900');
    enviarFormulario(qs('form-asiento', documento), contexto.ventana);
    expect(qs('toast-root', documento).textContent).toContain('iguales');
    expect(contexto.app.cargarColeccion(contexto.app.CLAVES.asientos, [])).toHaveLength(10);
  });
});
