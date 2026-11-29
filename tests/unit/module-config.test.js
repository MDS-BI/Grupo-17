import { describe, expect, it } from 'vitest';
import configuracion, { userConfig } from '../../src/module-config.js';

describe('configuración del módulo', () => {
  it('expone la misma configuración como exportación nominal y por defecto', () => {
    expect(configuracion).toBe(userConfig);
  });

  it('contiene todas las opciones contractuales', () => {
    for (const clave of [
      'siteName',
      'moduleName',
      'nombreEmpresa',
      'colorAcento',
      'etiquetas',
      'camposPersonalizados',
      'estadosDocumento',
      'cicloVida',
      'menu',
      'panelesPorRol'
    ]) {
      expect(Object.hasOwn(userConfig, clave)).toBe(true);
    }
  });

  it('fija la identidad corporativa y el color de acento', () => {
    expect(userConfig.nombreEmpresa).toBe('Comercial Los Andes SpA');
    expect(userConfig.colorAcento).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('no ofrece navegación a entidades, documentos ni búsqueda', () => {
    const secciones = userConfig.menu.map((entrada) => entrada.seccion);
    expect(secciones).toContain('panel');
    expect(secciones).toContain('reportes');
    for (const prohibida of ['entidades', 'documentos', 'busqueda']) {
      expect(secciones).not.toContain(prohibida);
    }
  });

  it('asigna un panel de inicio a cada rol', () => {
    expect(userConfig.panelesPorRol).toEqual({
      administrador: 'integral',
      contador: 'contable',
      tesorero: 'tesoreria',
      auditor: 'auditoria'
    });
  });
});
