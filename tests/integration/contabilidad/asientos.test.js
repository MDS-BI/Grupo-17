import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootContabilidad } from '../../setup/contabilidad.js';

let contexto;

function enlazarLineas(formulario, valores) {
  const filas = formulario.querySelectorAll('[data-linea]');
  valores.forEach((valor, indice) => {
    const fila = filas[indice];
    fila.querySelector('[data-campo="cuentaId"]').value = valor.cuentaId;
    fila.querySelector('[data-campo="debe"]').value = valor.debe;
    fila.querySelector('[data-campo="haber"]').value = valor.haber;
  });
}

beforeEach(async () => {
  vi.useFakeTimers();
  contexto = await bootContabilidad({}, { fechaActual: '2026-11-29' });
  contexto.document.querySelector('[data-demo-rol="administrador"]').click();
  contexto.app.navegar('asientos');
});

afterEach(() => {
  vi.useRealTimers();
  contexto?.dom?.window?.close();
});

describe('gestión de asientos contables', () => {
  it('lista los asientos aprobados de la semilla', () => {
    const documento = contexto.document;
    expect(documento.querySelector('[data-vista="asientos"]')).not.toBe(null);
    expect(documento.querySelectorAll('[data-tabla="asiento"] [data-fila-tabla]')).toHaveLength(10);
    expect(documento.body.textContent).toContain('DI-1010');
  });

  it('registra un asiento balanceado en el periodo abierto', () => {
    const documento = contexto.document;
    const formulario = documento.querySelector('[data-formulario="asiento"]');
    formulario.querySelector('[data-campo="fecha"]').value = '2026-11-10';
    formulario.querySelector('[data-campo="periodoId"]').value = 'per-2026-11';
    formulario.querySelector('[data-campo="descripcion"]').value = 'Asiento de prueba';
    enlazarLineas(formulario, [
      { cuentaId: 'cue-1010', debe: '100000', haber: '' },
      { cuentaId: 'cue-4010', debe: '', haber: '100000' }
    ]);
    formulario.dispatchEvent(new contexto.window.Event('submit', { bubbles: true, cancelable: true }));
    expect(documento.body.textContent).toContain('Asiento de prueba');
    expect(documento.querySelector('[data-mensaje="global"]').textContent).toContain('guardaron');
  });

  it('rechaza asientos descuadrados', () => {
    const documento = contexto.document;
    const formulario = documento.querySelector('[data-formulario="asiento"]');
    formulario.querySelector('[data-campo="fecha"]').value = '2026-11-10';
    formulario.querySelector('[data-campo="periodoId"]').value = 'per-2026-11';
    formulario.querySelector('[data-campo="descripcion"]').value = 'Descuadrado';
    enlazarLineas(formulario, [
      { cuentaId: 'cue-1010', debe: '100000', haber: '' },
      { cuentaId: 'cue-4010', debe: '', haber: '90000' }
    ]);
    formulario.dispatchEvent(new contexto.window.Event('submit', { bubbles: true, cancelable: true }));
    expect(documento.querySelector('[data-error-campo="totales"]')).not.toBe(null);
  });

  it('muestra el detalle y el historial de un asiento', () => {
    const documento = contexto.document;
    const fila = Array.from(documento.querySelectorAll('[data-tabla="asiento"] [data-fila-tabla]'))
      .find((entrada) => entrada.textContent.includes('DI-1007'));
    fila.querySelector('[data-accion="ver-detalle"]').click();
    expect(documento.querySelector('[data-detalle-asiento="as-1007"]')).not.toBe(null);
    expect(documento.body.textContent).toContain('Líneas del asiento');
  });
});
