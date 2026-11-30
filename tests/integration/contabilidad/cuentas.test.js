import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootContabilidad } from '../../setup/contabilidad.js';

let contexto;

function enviar(formulario) {
  formulario.dispatchEvent(new contexto.window.Event('submit', { bubbles: true, cancelable: true }));
}

beforeEach(async () => {
  vi.useFakeTimers();
  contexto = await bootContabilidad({}, { fechaActual: '2026-11-29' });
  contexto.document.querySelector('[data-demo-rol="administrador"]').click();
  contexto.app.navegar('cuentas');
});

afterEach(() => {
  vi.useRealTimers();
  contexto?.dom?.window?.close();
});

describe('gestión de cuentas contables', () => {
  it('muestra el plan de cuentas de la semilla', () => {
    const documento = contexto.document;
    expect(documento.querySelector('[data-vista="cuentas"]')).not.toBe(null);
    expect(documento.querySelectorAll('[data-tabla="cuenta"] [data-fila-tabla]').length).toBeGreaterThanOrEqual(12);
    expect(documento.body.textContent).toContain('Bancos');
  });

  it('muestra contadores sin importe en cuentas y periodos', () => {
    const documento = contexto.document;
    const contadorCuentas = documento.querySelector('[data-vista="cuentas"] [data-resultado-filtros]');
    expect(contadorCuentas.textContent).toMatch(/^\d+ registro\(s\)$/);
    expect(contadorCuentas.textContent).not.toContain('$');

    contexto.app.navegar('periodos');
    const contadorPeriodos = documento.querySelector('[data-vista="periodos"] [data-resultado-filtros]');
    expect(contadorPeriodos.textContent).toMatch(/^\d+ registro\(s\)$/);
    expect(contadorPeriodos.textContent).not.toContain('$');
  });

  it('crea una cuenta nueva', () => {
    const documento = contexto.document;
    const formulario = documento.querySelector('[data-formulario="cuenta"]');
    formulario.querySelector('[data-campo="codigo"]').value = '1099';
    formulario.querySelector('[data-campo="nombre"]').value = 'Caja chica';
    formulario.querySelector('[data-campo="tipo"]').value = 'activo';
    enviar(formulario);
    expect(documento.body.textContent).toContain('Caja chica');
    expect(documento.querySelector('[data-mensaje="global"]').textContent).toContain('guardaron');
  });

  it('muestra errores de validación', () => {
    const documento = contexto.document;
    const formulario = documento.querySelector('[data-formulario="cuenta"]');
    formulario.querySelector('[data-campo="codigo"]').value = '1010';
    formulario.querySelector('[data-campo="nombre"]').value = 'Duplicada';
    formulario.querySelector('[data-campo="tipo"]').value = 'activo';
    enviar(formulario);
    expect(documento.querySelector('[data-error-campo="codigo"]')).not.toBe(null);
  });
});
