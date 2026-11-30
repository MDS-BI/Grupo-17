import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootContabilidad } from '../../setup/contabilidad.js';

let contexto;

beforeEach(async () => {
  vi.useFakeTimers();
  contexto = await bootContabilidad({}, { fechaActual: '2026-11-29' });
  contexto.document.querySelector('[data-demo-rol="administrador"]').click();
});

afterEach(() => {
  vi.useRealTimers();
  contexto?.dom?.window?.close();
});

describe('panel y resumen financiero', () => {
  it('carga la semilla y muestra indicadores del periodo abierto más reciente', () => {
    const documento = contexto.document;
    expect(documento.querySelectorAll('#selector-periodo-panel option')).toHaveLength(6);
    expect(documento.querySelectorAll('[data-grafica]')).toHaveLength(3);
    expect(documento.body.textContent).toContain('$40.000');
    expect(documento.body.textContent).toContain('-$40.000');
  });

  it('actualiza los indicadores al cambiar el periodo', () => {
    const documento = contexto.document;
    const selector = documento.querySelector('#selector-periodo-panel');
    selector.value = 'per-2026-10';
    selector.dispatchEvent(new contexto.window.Event('change', { bubbles: true }));
    expect(documento.querySelector('#selector-periodo-panel').value).toBe('per-2026-10');
    expect(documento.body.textContent).toContain('$30.000');
    expect(documento.body.textContent).toContain('$12.000');
  });

  it('muestra la vista de resumen financiero', () => {
    contexto.app.navegar('resumen');
    const documento = contexto.document;
    expect(documento.querySelector('[data-vista="resumen"]')).not.toBe(null);
    expect(documento.querySelector('#selector-periodo-resumen')).not.toBe(null);
    expect(documento.querySelectorAll('[data-grafica]')).toHaveLength(3);
  });
});
