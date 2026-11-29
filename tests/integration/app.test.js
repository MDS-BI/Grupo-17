import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MENSAJE_PERIODO_CERRADO } from '../../src/contabilidad/validaciones-asientos.js';
import { mensajesPagos } from '../../src/contabilidad/validaciones-pagos.js';
import { MATRIZ_PERMISOS } from '../../src/contabilidad/roles.js';
import { bootContabilidad, crearDom } from '../setup/contabilidad.js';

const FECHA = '2026-10-01';

let dom;

function elemento(selector) {
  return dom.document.querySelector(selector);
}

function escribir(selector, valor) {
  const control = elemento(selector);
  if (!control) throw new Error(`No se encontró el control ${selector}`);
  control.value = String(valor);
  control.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  return control;
}

function clic(selector) {
  const control = elemento(selector);
  if (!control) throw new Error(`No se encontró el control ${selector}`);
  control.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
}

function enviar(selector) {
  const formulario = elemento(selector);
  if (!formulario) throw new Error(`No se encontró el formulario ${selector}`);
  formulario.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
}

function destinosMenu() {
  return [...elemento('#menu-principal').querySelectorAll('[data-menu="opcion"]')]
    .map((control) => control.dataset.destino);
}

function erroresDelFormulario(selector) {
  return [...elemento(selector).querySelectorAll('[data-error]')]
    .map((mensaje) => mensaje.textContent);
}

function agregarLineaAsiento(cuentaId, debe, haber) {
  escribir('#asiento-cuenta', cuentaId);
  escribir('#asiento-debe', debe);
  escribir('#asiento-haber', haber);
  clic('#asiento-agregar-linea');
}

beforeEach(() => {
  dom = crearDom();
});

afterEach(() => {
  dom.window.close();
});

describe('integración de la aplicación de contabilidad', () => {
  it('muestra el panel integral y un menú sin duplicados ni secciones prohibidas', async () => {
    await bootContabilidad({ fechaActual: FECHA });

    expect(elemento('#pantalla-app').hidden).toBe(false);
    expect(elemento('#pantalla-acceso').hidden).toBe(true);
    expect(elemento('[data-panel="inicio"]').dataset.panelRol).toBe('integral');

    const destinos = destinosMenu();
    expect(destinos).toEqual(expect.arrayContaining([
      'panel', 'resumen', 'cuentas', 'asientos', 'pagos', 'periodos', 'reportes'
    ]));
    expect(new Set(destinos).size).toBe(destinos.length);
    for (const prohibido of ['entidades', 'documentos', 'busqueda', 'auditoria', 'alertas']) {
      expect(destinos).not.toContain(prohibido);
    }
  });

  it('autentica al administrador desde el formulario de acceso', async () => {
    await bootContabilidad({ fechaActual: FECHA }, { sesion: false });

    escribir('#acceso-rut', '11.111.111-1');
    escribir('#acceso-contraseña', 'Admin2026!');
    enviar('#pantalla-acceso');

    expect(elemento('#pantalla-app').hidden).toBe(false);
    expect(destinosMenu()).toContain('resumen');
    expect(elemento('[data-mensaje="global"]').hidden).toBe(true);
  });

  it('muestra el error de credenciales inválidas sin abrir la aplicación', async () => {
    await bootContabilidad({ fechaActual: FECHA }, { sesion: false });

    escribir('#acceso-rut', '11.111.111-1');
    escribir('#acceso-contraseña', 'Incorrecta2026!');
    enviar('#pantalla-acceso');

    expect(elemento('#error-acceso-general').hidden).toBe(false);
    expect(elemento('#error-acceso-general').textContent).toBe('RUT o contraseña incorrectos');
    expect(elemento('#pantalla-app').hidden).toBe(true);
  });

  it('registra una cuenta y un asiento cuadrado desde la interfaz', async () => {
    await bootContabilidad({ fechaActual: FECHA });
    const { obtenerEstadoApp } = await import('../../src/app.js');

    clic('[data-destino="cuentas"]');
    expect(elemento('#vista-cuentas').hidden).toBe(false);

    escribir('#cuenta-codigo', '1099');
    escribir('#cuenta-nombre', 'Caja chica');
    escribir('#cuenta-tipo', 'activo');
    escribir('#cuenta-naturaleza', 'deudora');
    enviar('#cuenta-form');

    const cuenta = obtenerEstadoApp().cuentas.find((item) => item.codigo === '1099');
    expect(cuenta).toBeTruthy();
    expect(elemento('#lista-cuentas').textContent).toContain('1099');

    clic('[data-destino="asientos"]');
    escribir('#asiento-fecha', '2026-10-15');
    escribir('#asiento-concepto', 'Asiento de prueba');
    escribir('#asiento-tipo', 'ingreso');
    escribir('#asiento-periodo', 'per-2026-10');
    agregarLineaAsiento(cuenta.id, '10000', '0');
    agregarLineaAsiento('cta-4010', '0', '10000');
    expect(elemento('#asiento-diferencia').dataset.centavos).toBe('0');

    enviar('#asiento-form');

    expect(obtenerEstadoApp().asientos.some((item) => item.concepto === 'Asiento de prueba')).toBe(true);
    expect(elemento('[data-mensaje="global"]').textContent).toContain('Asiento contable registrado.');
  });

  it('muestra el error de vencimiento anterior al intentar registrar un pago', async () => {
    await bootContabilidad({ fechaActual: FECHA });
    const { obtenerEstadoApp } = await import('../../src/app.js');

    clic('[data-destino="pagos"]');
    const entidad = [...elemento('#pago-entidad').options].find((opcion) => opcion.value !== '');
    expect(entidad).toBeTruthy();

    escribir('#pago-tipo', 'pago');
    escribir('#pago-fecha', '2026-10-10');
    escribir('#pago-vencimiento', '2026-10-05');
    escribir('#pago-entidad', entidad.value);
    escribir('#pago-cuenta', 'cta-1020');
    escribir('#pago-monto', '10000');
    enviar('#pago-form');

    expect(erroresDelFormulario('#pago-form')).toContain(mensajesPagos.vencimientoAnterior);
    expect(obtenerEstadoApp().pagos.some((item) => item.fecha === '2026-10-10')).toBe(false);
  });

  it('cierra un periodo y bloquea los asientos posteriores', async () => {
    await bootContabilidad({ fechaActual: FECHA });
    const { obtenerEstadoApp } = await import('../../src/app.js');

    clic('[data-destino="periodos"]');
    clic('[data-accion="cerrar-periodo"][data-periodo-id="per-2026-10"]');
    expect(elemento('[data-confirmar-cierre]').hidden).toBe(false);
    clic('[data-accion="confirmar-cierre"]');
    expect(obtenerEstadoApp().periodos.find((item) => item.id === 'per-2026-10').estado).toBe('cerrado');

    clic('[data-destino="asientos"]');
    escribir('#asiento-fecha', '2026-10-15');
    escribir('#asiento-concepto', 'Asiento bloqueado');
    escribir('#asiento-tipo', 'gasto');
    escribir('#asiento-periodo', 'per-2026-10');
    agregarLineaAsiento('cta-5010', '10000', '0');
    agregarLineaAsiento('cta-1020', '0', '10000');
    enviar('#asiento-form');

    expect(erroresDelFormulario('#asiento-form')).toContain(MENSAJE_PERIODO_CERRADO);
    expect(obtenerEstadoApp().asientos.some((item) => item.concepto === 'Asiento bloqueado')).toBe(false);
  });

  it('limita el menú del auditor a panel y reportes', async () => {
    await bootContabilidad({ fechaActual: FECHA }, {
      sesion: {
        id: 'ses-auditor',
        estado: 'autenticada',
        usuarioRut: '44.444.444-4',
        usuarioNombre: 'Auditor',
        rolId: 'auditor',
        panelInicio: 'auditoria',
        permisos: MATRIZ_PERMISOS.auditor,
        accionesPanel: ['cerrarSesion']
      }
    });

    expect(elemento('[data-panel="inicio"]').dataset.panelRol).toBe('auditoria');
    expect(destinosMenu()).toEqual(expect.arrayContaining(['panel', 'reportes']));
    for (const prohibido of ['resumen', 'cuentas', 'asientos', 'pagos', 'periodos', 'auditoria', 'alertas', 'entidades', 'documentos', 'busqueda']) {
      expect(destinosMenu()).not.toContain(prohibido);
    }
  });
});
