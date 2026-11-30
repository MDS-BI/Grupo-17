import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootContabilidad } from '../../setup/contabilidad.js';

let contexto;

beforeEach(async () => {
  vi.useFakeTimers();
  contexto = await bootContabilidad({}, { fechaActual: '2026-11-29' });
  contexto.document.querySelector('[data-demo-rol="administrador"]').click();
});

afterEach(() => {
  vi.useRealTimers();
  contexto?.dom?.window?.close();
});

describe('gráficas del periodo seleccionado', () => {
  it('muestra la dona con segmento, leyenda y total para 2026-11', () => {
    const dona = contexto.document.querySelector('[data-grafica="gastos-cuenta"]');
    expect(dona).not.toBe(null);
    expect(dona.querySelectorAll('.segmento-dona')).toHaveLength(1);

    const leyenda = dona.parentElement.querySelector('.leyenda-dona');
    expect(leyenda.textContent).toContain('5020 Arriendo');
    expect(leyenda.textContent).toContain('$40.000');
    expect(leyenda.textContent).toContain('100 %');
    expect(dona.querySelector('.total-dona-valor').textContent).toBe('$40.000');
  });

  it('muestra dos barras con montos visibles, leyenda y eje en CLP', () => {
    const barras = contexto.document.querySelector('[data-grafica="ingresos-gastos"]');
    const contenedor = barras.parentElement;
    expect(barras.querySelectorAll('.bara-ingresos')).toHaveLength(1);
    expect(barras.querySelectorAll('.bara-gastos')).toHaveLength(1);
    expect(contenedor.querySelector('.leyenda-grafica').textContent).toContain('Ingresos');
    expect(contenedor.querySelector('.leyenda-grafica').textContent).toContain('Gastos');
    expect([...barras.querySelectorAll('.valor-barra')].map((nodo) => nodo.textContent)).toContain('$40.000');
    expect(barras.textContent).toContain('$40.000');
  });

  it('muestra la tendencia como línea sin relleno, con cinco puntos y referencia en $0', () => {
    const tendencia = contexto.document.querySelector('[data-grafica="resultado"]');
    expect(tendencia.querySelectorAll('.punto-resultado')).toHaveLength(5);
    expect(tendencia.querySelector('.linea-cero')).not.toBe(null);
    expect(tendencia.querySelector('.linea-resultado').getAttribute('fill')).toBe('none');
    expect([...tendencia.querySelectorAll('.punto-resultado title')].map((nodo) => nodo.textContent)).toContain('2026-11: -$40.000');
  });
});
