import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootContabilidad } from '../../setup/contabilidad.js';

let contexto;

beforeEach(async () => {
  vi.useFakeTimers();
  contexto = await bootContabilidad({}, { fechaActual: '2026-11-29' });
  contexto.document.querySelector('[data-demo-rol="tesorero"]').click();
  contexto.app.navegar('pagos');
});

afterEach(() => {
  vi.useRealTimers();
  contexto?.dom?.window?.close();
});

describe('pagos y cobros', () => {
  it('muestra resumen y alertas de vencimientos', () => {
    const documento = contexto.document;
    expect(documento.querySelector('[data-vista="pagos"]')).not.toBe(null);
    expect(documento.querySelectorAll('[data-resumen-pago]')).toHaveLength(3);
    expect(documento.querySelectorAll('[data-alerta]')).toHaveLength(2);
    expect(documento.body.textContent).toContain('COB-1002');
  });

  it('muestra el tercero de cada pago en la tabla y conserva el monto en el contador', () => {
    const documento = contexto.document;
    const tabla = documento.querySelector('[data-tabla="pago"]');
    const alertas = documento.querySelector('.alertas-vencimientos');
    expect(tabla.textContent).toContain('Constructora Andes SpA');
    expect(tabla.textContent).toContain('Servicios del Pacífico Ltda.');
    expect(tabla.textContent).toContain('Arriendos Metropolitanos SpA');
    expect(tabla.textContent).toContain('Servicios del Sur SpA');
    expect(tabla.textContent).toContain('Comercial Andino Ltda.');
    expect(tabla.textContent).toContain('Ingeniería Costera S.A.');
    expect(tabla.textContent).not.toContain('Sin entidad');
    expect(alertas.textContent).not.toContain('Sin entidad');
    const contador = documento.querySelector('[data-vista="pagos"] [data-resultado-filtros]');
    expect(contador.textContent).toMatch(/\d+ registro\(s\) · \$/);
  });

  it('filtra los pagos vencidos', () => {
    const documento = contexto.document;
    const formulario = documento.querySelector('[data-tipo-filtro="pagos"]');
    formulario.querySelector('[data-campo="estado"]').value = 'vencido';
    formulario.dispatchEvent(new contexto.window.Event('submit', { bubbles: true, cancelable: true }));
    const filas = documento.querySelectorAll('[data-tabla="pago"] [data-fila-tabla]');
    expect(filas).toHaveLength(3);
    expect(Array.from(filas).every((fila) => fila.dataset.estadoPago === 'vencido')).toBe(true);
  });

  it('registra un cobro nuevo', () => {
    const documento = contexto.document;
    const formulario = documento.querySelector('[data-formulario="pago"]');
    formulario.querySelector('[data-campo="fecha"]').value = '2026-11-20';
    formulario.querySelector('[data-campo="tipo"]').value = 'cobro';
    formulario.querySelector('[data-campo="monto"]').value = '50000';
    formulario.querySelector('[data-campo="vencimiento"]').value = '2026-12-20';
    formulario.querySelector('[data-campo="entidadId"]').value = 'ent-1';
    formulario.querySelector('[data-campo="concepto"]').value = 'Cobro de prueba';
    formulario.dispatchEvent(new contexto.window.Event('submit', { bubbles: true, cancelable: true }));
    expect(documento.body.textContent).toContain('Cobro de prueba');
    expect(documento.querySelector('[data-mensaje="global"]').textContent).toContain('guardaron');
  });
});
