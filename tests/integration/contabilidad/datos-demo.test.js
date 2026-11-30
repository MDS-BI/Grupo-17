import { afterEach, describe, expect, it } from 'vitest';
import { bootContabilidad, hacerClick, qs } from '../../setup/contabilidad.js';

describe('carga y restablecimiento de datos de ejemplo', () => {
  let contexto;

  afterEach(() => {
    contexto.dom.window.close();
  });

  it('restablece y vuelve a cargar la semilla desde el panel', async () => {
    contexto = await bootContabilidad();
    const documento = contexto.documento;
    expect(documento.querySelector('#btn-restablecer-datos')).not.toBeNull();
    hacerClick(documento.querySelector('#btn-restablecer-datos'), contexto.ventana);
    hacerClick(documento.querySelector('[data-modal-confirmar]'), contexto.ventana);
    expect(qs('toast-root', documento).textContent).toContain('Datos restablecidos.');
    expect(contexto.app.cargarColeccion(contexto.app.CLAVES.asientos, [])).toHaveLength(0);
    expect(contexto.app.cargarColeccion(contexto.app.CLAVES.usuarios, [])).toHaveLength(4);

    hacerClick(documento.querySelector('#btn-cargar-datos'), contexto.ventana);
    hacerClick(documento.querySelector('[data-modal-confirmar]'), contexto.ventana);
    expect(qs('toast-root', documento).textContent).toContain('Datos de ejemplo cargados.');
    expect(contexto.app.cargarColeccion(contexto.app.CLAVES.cuentas, [])).toHaveLength(12);
    expect(contexto.app.cargarColeccion(contexto.app.CLAVES.asientos, [])).toHaveLength(10);
    expect(contexto.app.cargarColeccion(contexto.app.CLAVES.pagos, [])).toHaveLength(6);
  });

  it('oculta las acciones de datos para roles no administradores', async () => {
    contexto = await bootContabilidad({}, { usuario: 'tesorero' });
    const documento = contexto.documento;
    expect(documento.querySelector('#btn-cargar-datos')).toBeNull();
    expect(documento.querySelector('#btn-restablecer-datos')).toBeNull();
    expect(documento.querySelector('#btn-ver-auditoria')).toBeNull();
  });

  it('ofrece solo consulta de auditoría al rol auditor', async () => {
    contexto = await bootContabilidad({}, { usuario: 'auditor' });
    const documento = contexto.documento;
    expect(documento.querySelector('#contenido-principal').dataset.vista).toBe('reportes');
    expect(documento.querySelector('#tabla-auditoria-reportes')).not.toBeNull();
    expect(documento.querySelector('#form-asiento')).toBeNull();
    expect(documento.querySelector('#btn-cargar-datos')).toBeNull();
  });
});
