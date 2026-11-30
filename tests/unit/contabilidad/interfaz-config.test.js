import { describe, expect, it, vi } from 'vitest';
import {
  alternarMenu, aplicarAccesibilidad, configurarInterfaz, obtenerColumnasTabla
} from '../../../src/contabilidad/interfaz-config.js';
import {
  esAccion, obtenerMapaNavegacion, validarUnicidadControles
} from '../../../src/module-config.js';

describe('configuración de interfaz', () => {
  it('configura escritorio y móvil', () => {
    const escritorio = configurarInterfaz();
    const movil = configurarInterfaz('movil');
    expect(escritorio.ancho).toBe('escritorio');
    expect(escritorio.menuAbierto).toBe(true);
    expect(movil.ancho).toBe('movil');
    expect(movil.menuAbierto).toBe(false);
    expect(movil.modulo).toBe('Contabilidad y Finanzas');
    expect(Object.keys(movil.iconos)).toHaveLength(7);
    expect(movil.paleta.primario).toBe('#17324d');
  });

  it('alterna el menú solo en móvil', () => {
    expect(alternarMenu({ ancho: 'escritorio', menuAbierto: true }).menuAbierto).toBe(true);
    expect(alternarMenu({ ancho: 'movil', menuAbierto: false }).menuAbierto).toBe(true);
    expect(alternarMenu({ ancho: 'movil', menuAbierto: true }).menuAbierto).toBe(false);
  });

  it('aplica accesibilidad sin mutar el estado global', () => {
    const atributos = {};
    const boton = { textContent: 'Editar', setAttribute: vi.fn() };
    const clase = { toggle: vi.fn() };
    const raiz = {
      setAttribute: vi.fn((clave, valor) => { atributos[clave] = valor; }),
      classList: clase,
      querySelectorAll: vi.fn(() => [boton])
    };
    expect(aplicarAccesibilidad(raiz, {
      altoContraste: true, reducirMovimiento: true, tamanoTexto: 'grande', etiqueta: 'Interfaz de prueba'
    })).toBe(raiz);
    expect(atributos).toEqual({
      'data-alto-contraste': 'true',
      'data-reducir-movimiento': 'true',
      'data-tamano-texto': 'grande',
      'aria-label': 'Interfaz de prueba'
    });
    expect(clase.toggle).toHaveBeenCalledWith('alta-contraste', true);
    expect(clase.toggle).toHaveBeenCalledWith('reducir-movimiento', true);
    expect(boton.setAttribute).toHaveBeenCalledWith('aria-label', 'Editar');
    expect(aplicarAccesibilidad(null)).toBeNull();
  });

  it('oculta columnas declaradas en móvil', () => {
    expect(obtenerColumnasTabla('pagos')).toHaveLength(8);
    const columnasMovil = obtenerColumnasTabla('pagos', 'movil');
    expect(columnasMovil).toHaveLength(7);
    expect(columnasMovil.some((columna) => columna.clave === 'tercero')).toBe(false);
    expect(obtenerColumnasTabla('auditoria', 'movil').some((columna) => columna.clave === 'usuario')).toBe(false);
    expect(obtenerColumnasTabla('desconocida')[0].clave).toBe('numero');
  });

  it('expone mapa de navegación y valida controles únicos', () => {
    const mapa = obtenerMapaNavegacion();
    expect(mapa).toHaveLength(7);
    expect(mapa[0]).toMatchObject({ pantalla: 'panel', control: 'Panel', destino: 'panel' });
    expect(validarUnicidadControles(mapa)).toBe(true);
    expect(validarUnicidadControles([...mapa, mapa[0]])).toBe(false);
    expect(esAccion('exportarPDF')).toBe(true);
    expect(esAccion('panel')).toBe(false);
  });
});
