import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CREDENCIALES, bootContabilidad, enviarFormulario, hacerClick, qs } from '../../setup/contabilidad.js';

describe('acceso y navegación', () => {
  let contexto;

  beforeEach(async () => {
    contexto = await bootContabilidad({}, { autenticar: false });
  });

  afterEach(() => {
    contexto.dom.window.close();
  });

  it('muestra la pantalla de acceso con los cuatro roles de demostración', () => {
    const documento = contexto.documento;
    expect(qs('pantalla-acceso', documento)).not.toBeNull();
    expect(qs('form-acceso', documento)).not.toBeNull();
    expect(documento.querySelectorAll('[data-rol-demo]')).toHaveLength(4);
    expect(documento.querySelector('[data-rol-demo="auditor"]')).not.toBeNull();
  });

  it('rechaza credenciales incorrectas y mantiene el formulario', () => {
    const documento = contexto.documento;
    qs('input-rut', documento).value = CREDENCIALES.administrador.rut;
    qs('input-contraseña', documento).value = 'Incorrecta2026!';
    enviarFormulario(qs('form-acceso', documento), contexto.ventana);
    expect(qs('mensaje-acceso', documento).textContent).toContain('incorrectos');
    expect(qs('pantalla-acceso', documento)).not.toBeNull();
    expect(contexto.app.obtenerEstadoApp().sesion).toBeNull();
  });

  it('ingresa con un usuario demo y abre su panel inicial', () => {
    hacerClick(contexto.documento.querySelector('[data-rol-demo="tesorero"]'), contexto.ventana);
    expect(contexto.app.obtenerEstadoApp().sesion.rolId).toBe('tesorero');
    expect(qs('shell-modulo', contexto.documento)).not.toBeNull();
    expect(contexto.documento.querySelector('#contenido-principal').dataset.vista).toBe('pagos');
    expect(qs('usuario-nombre', contexto.documento).textContent).toContain('Juana Fuentes');
  });

  it('navega entre secciones y cierra la sesión', () => {
    const documento = contexto.documento;
    hacerClick(documento.querySelector('[data-rol-demo="administrador"]'), contexto.ventana);
    hacerClick(documento.querySelector('#enlace-menu-cuentas'), contexto.ventana);
    expect(documento.querySelector('#contenido-principal').dataset.vista).toBe('cuentas');
    expect(qs('vista-cuentas', documento)).not.toBeNull();
    hacerClick(documento.querySelector('#btn-cerrar-sesion'), contexto.ventana);
    expect(qs('pantalla-acceso', documento)).not.toBeNull();
    expect(contexto.app.obtenerEstadoApp().sesion).toBeNull();
  });

  it('bloquea el acceso a secciones no permitidas por rol', () => {
    const documento = contexto.documento;
    hacerClick(documento.querySelector('[data-rol-demo="contador"]'), contexto.ventana);
    expect(documento.querySelector('#contenido-principal').dataset.vista).toBe('asientos');
    hacerClick(documento.querySelector('#enlace-menu-pagos'), contexto.ventana);
    expect(qs('toast-root', documento).textContent).toContain('No tienes acceso');
    expect(documento.querySelector('#contenido-principal').dataset.vista).toBe('asientos');
  });
});
