import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bootContabilidad, enviarFormulario, hacerClick, qs } from '../../setup/contabilidad.js';

function asignar(documento, id, valor) {
  qs(id, documento).value = valor;
}

describe('formularios de pagos y periodos', () => {
  let contexto;

  afterEach(() => {
    contexto.dom.window.close();
  });

  it('registra un cobro con importe en centavos', async () => {
    contexto = await bootContabilidad({}, { usuario: 'tesorero' });
    const documento = contexto.documento;
    expect(documento.querySelector('#contenido-principal').dataset.vista).toBe('pagos');
    asignar(documento, 'select-tipo-pago', 'cobro');
    asignar(documento, 'input-fecha-pago', '2026-11-24');
    asignar(documento, 'input-vencimiento-pago', '2026-12-05');
    asignar(documento, 'select-entidad-pago', 'ent-1');
    asignar(documento, 'select-periodo-pago', 'per-2026-11');
    asignar(documento, 'input-monto-pago', '1000');
    asignar(documento, 'select-metodo-pago', 'transferencia');
    asignar(documento, 'select-estado-pago', 'pendiente');
    enviarFormulario(qs('form-pago', documento), contexto.ventana);
    expect(qs('toast-root', documento).textContent).toContain('Pago o cobro registrado.');
    const pagos = contexto.app.cargarColeccion(contexto.app.CLAVES.pagos, []);
    expect(pagos).toHaveLength(7);
    expect(pagos.find((pago) => pago.numero === 'COB-1004').amount).toBe(100000);
  });

  it('rechaza un cobro sin importe positivo', async () => {
    contexto = await bootContabilidad({}, { usuario: 'tesorero' });
    const documento = contexto.documento;
    asignar(documento, 'select-tipo-pago', 'cobro');
    asignar(documento, 'input-fecha-pago', '2026-11-24');
    asignar(documento, 'input-vencimiento-pago', '2026-12-05');
    asignar(documento, 'select-entidad-pago', 'ent-1');
    asignar(documento, 'select-periodo-pago', 'per-2026-11');
    asignar(documento, 'input-monto-pago', '0');
    enviarFormulario(qs('form-pago', documento), contexto.ventana);
    expect(qs('toast-root', documento).textContent).toContain('positivo');
    expect(contexto.app.cargarColeccion(contexto.app.CLAVES.pagos, [])).toHaveLength(6);
  });

  it('crea un periodo contable abierto', async () => {
    contexto = await bootContabilidad({}, { vista: 'periodos' });
    const documento = contexto.documento;
    asignar(documento, 'input-nombre-periodo', '2026-12');
    asignar(documento, 'input-fecha-inicio-periodo', '2026-12-01');
    asignar(documento, 'input-fecha-fin-periodo', '2026-12-31');
    asignar(documento, 'select-estado-periodo', 'abierto');
    enviarFormulario(qs('form-periodo', documento), contexto.ventana);
    expect(qs('toast-root', documento).textContent).toContain('Periodo creado.');
    const periodos = contexto.app.cargarColeccion(contexto.app.CLAVES.periodos, []);
    expect(periodos).toHaveLength(6);
    expect(periodos.find((periodo) => periodo.name === '2026-12').status).toBe('abierto');
  });

  it('impide cerrar un periodo con periodos anteriores abiertos', async () => {
    contexto = await bootContabilidad({}, { vista: 'periodos' });
    const documento = contexto.documento;
    asignar(documento, 'input-nombre-periodo', 'Cierre anticipado');
    asignar(documento, 'input-fecha-inicio-periodo', '2026-12-01');
    asignar(documento, 'input-fecha-fin-periodo', '2026-12-31');
    asignar(documento, 'select-estado-periodo', 'cerrado');
    enviarFormulario(qs('form-periodo', documento), contexto.ventana);
    expect(qs('toast-root', documento).textContent).toContain('periodos anteriores abiertos');
    expect(contexto.app.cargarColeccion(contexto.app.CLAVES.periodos, [])).toHaveLength(5);
  });
});
