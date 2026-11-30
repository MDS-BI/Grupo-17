import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootContabilidad } from '../../setup/contabilidad.js';

let contexto;

beforeEach(async () => {
  vi.useFakeTimers();
  contexto = await bootContabilidad({}, { fechaActual: '2026-11-29' });
});

afterEach(() => {
  vi.useRealTimers();
  contexto?.dom?.window?.close();
});

describe('acceso a la aplicación', () => {
  it('muestra el formulario de acceso y los usuarios de demostración', () => {
    const documento = contexto.document;
    expect(documento.querySelector('[data-acceso="formulario"]')).not.toBe(null);
    expect(documento.querySelectorAll('[data-demo-rut]')).toHaveLength(4);
    expect(documento.querySelector('#acceso-rut')).not.toBe(null);
  });

  it('rechaza credenciales incorrectas', () => {
    const documento = contexto.document;
    documento.querySelector('[data-acceso="rut"]').value = '11.111.111-1';
    documento.querySelector('[data-acceso="contraseña"]').value = 'mala';
    documento.querySelector('[data-acceso="formulario"]').dispatchEvent(
      new contexto.window.Event('submit', { bubbles: true, cancelable: true })
    );
    expect(documento.querySelector('[data-error-campo="general"]').textContent).toContain('incorrectos');
    expect(documento.querySelector('[data-acceso="formulario"]')).not.toBe(null);
  });

  it('permite ingresar con la tarjeta de demostración del administrador', () => {
    const documento = contexto.document;
    documento.querySelector('[data-demo-rol="administrador"]').click();
    expect(documento.querySelector('[data-vista="panel"]')).not.toBe(null);
    expect(documento.querySelector('[data-panel="inicio"]')).not.toBe(null);
    expect(documento.querySelector('[data-grafica="resultado"]')).not.toBe(null);
    expect(documento.querySelector('#cerrar-sesion')).not.toBe(null);
  });

  it('cierra la sesión desde el encabezado', () => {
    contexto.document.querySelector('[data-demo-rol="administrador"]').click();
    contexto.document.querySelector('#cerrar-sesion').click();
    expect(contexto.document.querySelector('[data-acceso="formulario"]')).not.toBe(null);
  });
});
