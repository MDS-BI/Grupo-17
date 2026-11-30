import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootContabilidad } from '../../setup/contabilidad.js';

let contexto;

beforeEach(async () => {
  vi.useFakeTimers();
  contexto = await bootContabilidad({}, { fechaActual: '2026-11-29' });
  contexto.document.querySelector('[data-demo-rol="administrador"]').click();
  contexto.app.navegar('reportes');
});

afterEach(() => {
  vi.useRealTimers();
  contexto?.dom?.window?.close();
});

describe('reportes financieros y auditoría', () => {
  it('no muestra el estado Listo y deja un solo selector de reporte y periodo', () => {
    const documento = contexto.document;
    expect(documento.body.textContent).not.toContain('Listo.');
    expect(documento.querySelector('#selector-reporte-financiero')).toBe(null);
    expect(documento.querySelectorAll('#selector-periodo-resumen')).toHaveLength(1);
    expect(documento.querySelectorAll('[data-vista="reportes"] [data-filtros]')).toHaveLength(0);
    expect(documento.querySelectorAll('[data-accion="seleccionar-reporte"]')).toHaveLength(4);
  });

  it('muestra etiquetas legibles en los totales del reporte', () => {
    const documento = contexto.document;
    const totales = documento.querySelector('[data-totales-reporte]');
    expect(totales.textContent).toContain('Saldo inicial');
    expect(totales.textContent).toContain('Débitos');
    expect(totales.textContent).toContain('Créditos');
    expect(totales.textContent).toContain('Saldo final');
    expect(totales.textContent).not.toContain('saldoInicial');
    expect(totales.textContent).not.toContain('saldoFinal');
  });

  it('muestra los cuatro reportes financieros', () => {
    const documento = contexto.document;
    expect(documento.querySelector('[data-vista="reportes"]')).not.toBe(null);
    expect(documento.querySelectorAll('[data-accion="seleccionar-reporte"]')).toHaveLength(4);
    expect(documento.querySelector('[data-reporte="libroMayor"]')).not.toBe(null);
  });

  it('cambia al estado de resultados y respeta el periodo', () => {
    const documento = contexto.document;
    const selector = documento.querySelector('#selector-periodo-resumen');
    selector.value = 'per-2026-10';
    selector.dispatchEvent(new contexto.window.Event('change', { bubbles: true }));
    documento.querySelector('[data-reporte="estadoResultados"]').click();
    expect(documento.querySelector('[data-reporte="estadoResultados"]')).not.toBe(null);
    expect(documento.body.textContent).toContain('$12.000');
  });

  it('muestra el registro de actividad consolidado', () => {
    const documento = contexto.document;
    documento.querySelector('#cerrar-sesion').click();
    documento.querySelector('[data-demo-rol="auditor"]').click();
    contexto.app.navegar('auditoria');
    expect(documento.querySelector('[data-auditoria-consolidada]')).not.toBe(null);
    expect(documento.querySelectorAll('[data-evento-auditoria]')).toHaveLength(5);
  });

  it('carga y restablece los datos de ejemplo', () => {
    contexto.app.navegar('datosDemo');
    const documento = contexto.document;
    expect(documento.querySelector('[data-datos-demo]')).not.toBe(null);
    documento.querySelector('[data-accion="restablecer-datos"]').click();
    documento.querySelector('[data-accion="confirmar-eliminacion"]').click();
    expect(documento.querySelector('[data-mensaje="global"]').textContent).toContain('restablecieron');
  });
});
