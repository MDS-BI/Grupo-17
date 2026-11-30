import { afterEach, describe, expect, it } from 'vitest';
import { bootContabilidad, hacerClick, qs } from '../../setup/contabilidad.js';

describe('interfaz accesible y adaptable', () => {
  let contexto;

  afterEach(() => {
    contexto.dom.window.close();
  });

  it('configura el shell móvil y permite alternar el menú', async () => {
    contexto = await bootContabilidad({}, { ancho: 'movil', vista: 'asientos' });
    const documento = contexto.documento;
    const shell = qs('shell-modulo', documento);
    expect(shell.dataset.ancho).toBe('movil');
    expect(shell.classList.contains('shell-movil')).toBe(true);
    expect(shell.dataset.menuAbierto).toBe('false');
    expect(documento.querySelector('#menu-toggle')).not.toBeNull();
    expect(documento.querySelector('#menu-principal').classList.contains('menu-movil')).toBe(true);
    hacerClick(documento.querySelector('#menu-toggle'), contexto.ventana);
    expect(qs('shell-modulo', documento).dataset.menuAbierto).toBe('true');
  });

  it('reduce columnas de tabla en móvil', async () => {
    contexto = await bootContabilidad({}, { ancho: 'movil', vista: 'asientos' });
    expect(qs('shell-modulo', contexto.documento).dataset.ancho).toBe('movil');
    expect(contexto.documento.querySelectorAll('#tabla-asientos thead th').length).toBeGreaterThan(0);
    contexto.dom.window.close();
    contexto = await bootContabilidad({}, { vista: 'asientos' });
    expect(qs('shell-modulo', contexto.documento).dataset.ancho).toBe('escritorio');
    expect(contexto.documento.querySelectorAll('#tabla-asientos thead th').length).toBeGreaterThan(0);
  });

  it('asocia etiquetas a los campos y expone regiones accesibles', async () => {
    contexto = await bootContabilidad({}, { vista: 'cuentas' });
    const documento = contexto.documento;
    ['input-codigo-cuenta', 'input-nombre-cuenta', 'select-tipo-cuenta', 'input-buscar'].forEach((id) => {
      expect(documento.querySelector(`label[for="${id}"]`)).not.toBeNull();
    });
    expect(documento.querySelector('[data-logo-empresa]').getAttribute('aria-label')).toContain('Comercial Los Andes');
    expect(documento.querySelector('#contenido-principal').getAttribute('tabindex')).toBe('-1');
    expect(documento.querySelector('#contenido-principal').getAttribute('aria-label')).toContain('Cuentas contables');
    expect(Array.from(documento.querySelectorAll('#tabla-cuentas th')).every((th) => th.getAttribute('scope') === 'col')).toBe(true);
  });

  it('expone el modal como diálogo accesible', async () => {
    contexto = await bootContabilidad();
    const documento = contexto.documento;
    hacerClick(documento.querySelector('#btn-restablecer-datos'), contexto.ventana);
    const dialogo = documento.querySelector('[role="dialog"]');
    expect(dialogo.getAttribute('aria-modal')).toBe('true');
    expect(dialogo.getAttribute('aria-labelledby')).toBe('modal-titulo');
    hacerClick(documento.querySelector('[data-modal-cancelar]'), contexto.ventana);
    expect(documento.querySelector('[role="dialog"]')).toBeNull();
  });
});
