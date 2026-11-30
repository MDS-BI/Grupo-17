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

function escribirRut(documento, valor) {
  const campo = documento.querySelector('[data-acceso="rut"]');
  campo.value = valor;
  campo.dispatchEvent(new contexto.window.Event('input', { bubbles: true }));
  return campo;
}

describe('campo RUT del inicio de sesión', () => {
  it('formatea automáticamente en cada entrada y limita el campo a 12 caracteres', () => {
    const campo = contexto.document.querySelector('[data-acceso="rut"]');
    expect(campo.maxLength).toBe(12);

    expect(escribirRut(contexto.document, '111111111').value).toBe('11.111.111-1');
    expect(escribirRut(contexto.document, '11.111.111-1').value).toBe('11.111.111-1');
    expect(escribirRut(contexto.document, '1111119k').value).toBe('1.111.119-K');
  });

  it('permite iniciar sesión con el RUT formateado automáticamente', () => {
    escribirRut(contexto.document, '111111111');
    contexto.document.querySelector('[data-acceso="contraseña"]').value = 'Admin2026!';
    contexto.document.querySelector('[data-acceso="formulario"]').dispatchEvent(
      new contexto.window.Event('submit', { bubbles: true, cancelable: true })
    );

    expect(contexto.document.querySelector('[data-vista="panel"]')).not.toBe(null);
  });

  it('permite iniciar sesión con un RUT pegado sin puntos ni guion', () => {
    const campo = contexto.document.querySelector('[data-acceso="rut"]');
    campo.value = '222222222';
    contexto.document.querySelector('[data-acceso="contraseña"]').value = 'Contador2026!';
    contexto.document.querySelector('[data-acceso="formulario"]').dispatchEvent(
      new contexto.window.Event('submit', { bubbles: true, cancelable: true })
    );

    expect(contexto.document.querySelector('[data-vista="panel"]')).not.toBe(null);
    expect(contexto.document.body.textContent).toContain('Carlos Muñoz');
  });
});
