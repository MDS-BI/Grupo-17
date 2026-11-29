import { formatearCLP, numeroCompacto, sumarCentavos } from '../contabilidad/dinero.js';
import { calcularGastosPorCuenta, calcularResumen, asientosAprobadosDelPeriodo } from '../contabilidad/reportes.js';

const ESPACIO_SVG = 'http://www.w3.org/2000/svg';
const COLORES_DONA = ['var(--primario)', 'var(--informacion)', 'var(--exito)', 'var(--advertencia)', 'var(--error)', 'var(--texto-suave)'];

function documentoActivo() {
  return typeof document === 'undefined' ? null : document;
}

function texto(valor) {
  return valor === null || valor === undefined ? '' : String(valor);
}

function numero(valor) {
  const resultado = Number(valor);
  return Number.isFinite(resultado) ? resultado : 0;
}

function centavos(valor) {
  return Math.trunc(numero(valor));
}

function arreglo(valor) {
  return Array.isArray(valor) ? valor : [];
}

function crearElemento(etiqueta, atributos = {}, contenido = '') {
  const doc = documentoActivo();
  if (!doc) return null;
  const nodo = doc.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) {
    if (valor !== null && valor !== undefined && valor !== false) nodo.setAttribute(clave, String(valor));
  }
  if (contenido !== '') nodo.textContent = texto(contenido);
  return nodo;
}

function crearSVG(etiqueta, atributos = {}) {
  const doc = documentoActivo();
  if (!doc) return null;
  const nodo = doc.createElementNS(ESPACIO_SVG, etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) {
    if (valor !== null && valor !== undefined && valor !== false) nodo.setAttribute(clave, String(valor));
  }
  return nodo;
}

function tituloSVG(textoDelTitulo) {
  const titulo = crearSVG('title');
  if (titulo) titulo.textContent = textoDelTitulo;
  return titulo;
}

function acortar(valor, limite = 14) {
  const contenido = texto(valor);
  return contenido.length > limite ? `${contenido.slice(0, limite - 1)}…` : contenido;
}

function etiquetaPunto(punto) {
  return texto(punto?.etiqueta ?? punto?.nombre ?? punto?.periodoId ?? '');
}

function centavosPunto(punto, campo) {
  return centavos(punto?.[`${campo}Centavos`] ?? punto?.[campo]);
}

function limites(valores) {
  const lista = valores.map((valor) => centavos(valor));
  const minimo = Math.min(0, ...lista);
  const maximo = Math.max(0, ...lista);
  return { minimo, maximo, rango: maximo - minimo || 1 };
}

export function obtenerPuntosResumen(resumen) {
  const origen = Array.isArray(resumen) ? resumen : (resumen?.puntos ?? []);
  return arreglo(origen).map((punto) => ({
    periodoId: punto?.periodoId ?? punto?.periodo ?? punto?.id ?? null,
    etiqueta: texto(punto?.etiqueta ?? punto?.nombre ?? punto?.periodoId ?? punto?.periodo),
    ingresosCentavos: centavos(punto?.ingresosCentavos ?? punto?.ingresos),
    gastosCentavos: centavos(punto?.gastosCentavos ?? punto?.gastos),
    resultadoCentavos: centavos(punto?.resultadoCentavos ?? punto?.resultado)
  }));
}

export function crearGraficaBarras(puntos) {
  const doc = documentoActivo();
  if (!doc) return null;
  const lista = obtenerPuntosResumen(puntos);
  if (lista.length === 0) return null;
  const ancho = 640;
  const alto = 280;
  const izquierda = 58;
  const derecha = 18;
  const arriba = 22;
  const abajo = 58;
  const area = ancho - izquierda - derecha;
  const altura = alto - arriba - abajo;
  const maximo = Math.max(100, ...lista.flatMap((punto) => [punto.ingresosCentavos, punto.gastosCentavos]));
  const svg = crearSVG('svg', {
    viewBox: `0 0 ${ancho} ${alto}`,
    class: 'grafica-barras',
    role: 'img',
    'aria-label': 'Gráfica de barras de ingresos y gastos por periodo'
  });
  if (!svg) return null;
  for (let indice = 0; indice <= 4; indice += 1) {
    const valor = Math.round((maximo * indice) / 4);
    const y = arriba + altura - (altura * indice) / 4;
    svg.appendChild(crearSVG('line', {
      x1: izquierda,
      y1: y,
      x2: ancho - derecha,
      y2: y,
      stroke: 'var(--borde)',
      'stroke-width': 1
    }));
    const etiqueta = crearSVG('text', { x: izquierda - 6, y: y + 4, 'text-anchor': 'end' });
    if (etiqueta) etiqueta.textContent = numeroCompacto(valor);
    svg.appendChild(etiqueta);
  }
  const paso = area / lista.length;
  const anchoBarra = Math.max(6, Math.min(24, paso / 3));
  lista.forEach((punto, indice) => {
    const centro = izquierda + paso * indice + paso / 2;
    const series = [
      { clave: 'ingresos', valor: punto.ingresosCentavos, nombre: 'Ingresos', color: 'var(--exito)' },
      { clave: 'gastos', valor: punto.gastosCentavos, nombre: 'Gastos', color: 'var(--error)' }
    ];
    series.forEach((serie, desplazamiento) => {
      const alturaBarra = Math.max(0, (serie.valor / maximo) * altura);
      const barra = crearSVG('rect', {
        x: centro - anchoBarra + desplazamiento * anchoBarra,
        y: arriba + altura - alturaBarra,
        width: anchoBarra,
        height: alturaBarra,
        rx: 3,
        fill: serie.color,
        'data-periodo': punto.periodoId,
        'data-serie': serie.clave,
        'data-valor-centavos': serie.valor
      });
      const titulo = tituloSVG(`${etiquetaPunto(punto)} — ${serie.nombre}: ${formatearCLP(serie.valor)}`);
      if (barra && titulo) barra.appendChild(titulo);
      svg.appendChild(barra);
    });
    const etiquetaEje = crearSVG('text', { x: centro, y: alto - 32, 'text-anchor': 'middle' });
    if (etiquetaEje) etiquetaEje.textContent = acortar(etiquetaPunto(punto));
    svg.appendChild(etiquetaEje);
  });
  const leyenda = crearSVG('text', { x: ancho / 2, y: alto - 8, 'text-anchor': 'middle' });
  if (leyenda) leyenda.textContent = 'Verde: ingresos · Rojo: gastos';
  svg.appendChild(leyenda);
  return svg;
}

export function crearGraficaLinea(puntos) {
  const doc = documentoActivo();
  if (!doc) return null;
  const lista = obtenerPuntosResumen(puntos);
  if (lista.length === 0) return null;
  const ancho = 640;
  const alto = 280;
  const izquierda = 58;
  const derecha = 18;
  const arriba = 22;
  const abajo = 58;
  const area = ancho - izquierda - derecha;
  const altura = alto - arriba - abajo;
  const escala = limites(lista.map((punto) => punto.resultadoCentavos));
  const coordenadaY = (valor) => arriba + ((escala.maximo - centavos(valor)) / escala.rango) * altura;
  const svg = crearSVG('svg', {
    viewBox: `0 0 ${ancho} ${alto}`,
    class: 'grafica-linea',
    role: 'img',
    'aria-label': 'Gráfica de línea de evolución del resultado'
  });
  if (!svg) return null;
  for (let indice = 0; indice <= 4; indice += 1) {
    const valor = escala.minimo + ((escala.maximo - escala.minimo) * indice) / 4;
    const y = coordenadaY(valor);
    svg.appendChild(crearSVG('line', {
      x1: izquierda,
      y1: y,
      x2: ancho - derecha,
      y2: y,
      stroke: 'var(--borde)',
      'stroke-width': 1
    }));
    const etiqueta = crearSVG('text', { x: izquierda - 6, y: y + 4, 'text-anchor': 'end' });
    if (etiqueta) etiqueta.textContent = numeroCompacto(valor);
    svg.appendChild(etiqueta);
  }
  const coordenadaX = (indice) => (lista.length === 1
    ? izquierda + area / 2
    : izquierda + (area * indice) / (lista.length - 1));
  const puntosPolilinea = lista.map((punto, indice) => `${coordenadaX(indice)},${coordenadaY(punto.resultadoCentavos)}`).join(' ');
  svg.appendChild(crearSVG('polyline', {
    points: puntosPolilinea,
    fill: 'none',
    stroke: 'var(--primario)',
    'stroke-width': 3,
    'stroke-linejoin': 'round',
    'stroke-linecap': 'round'
  }));
  lista.forEach((punto, indice) => {
    const circulo = crearSVG('circle', {
      cx: coordenadaX(indice),
      cy: coordenadaY(punto.resultadoCentavos),
      r: 5,
      fill: 'var(--primario)',
      'data-periodo': punto.periodoId,
      'data-valor-centavos': punto.resultadoCentavos
    });
    const titulo = tituloSVG(`${etiquetaPunto(punto)} — Resultado: ${formatearCLP(punto.resultadoCentavos)}`);
    if (circulo && titulo) circulo.appendChild(titulo);
    svg.appendChild(circulo);
    const etiquetaEje = crearSVG('text', { x: coordenadaX(indice), y: alto - 32, 'text-anchor': 'middle' });
    if (etiquetaEje) etiquetaEje.textContent = acortar(etiquetaPunto(punto));
    svg.appendChild(etiquetaEje);
  });
  return svg;
}

export function crearGraficaDona(datos) {
  const doc = documentoActivo();
  if (!doc) return null;
  const lista = arreglo(datos).filter((entrada) => centavos(entrada?.gastoCentavos ?? entrada?.montoCentavos ?? entrada?.monto) > 0);
  if (lista.length === 0) return null;
  const total = sumarCentavos(lista.map((entrada) => centavos(entrada?.gastoCentavos ?? entrada?.montoCentavos ?? entrada?.monto)));
  if (total <= 0) return null;
  const radio = 82;
  const circunferencia = 2 * Math.PI * radio;
  const svg = crearSVG('svg', {
    viewBox: '0 0 260 260',
    class: 'grafica-dona',
    role: 'img',
    'aria-label': 'Gráfica de dona de distribución de gastos por cuenta'
  });
  if (!svg) return null;
  let acumulado = 0;
  lista.forEach((entrada, indice) => {
    const valor = centavos(entrada?.gastoCentavos ?? entrada?.montoCentavos ?? entrada?.monto);
    const fraccion = valor / total;
    const porcentaje = numero(entrada?.porcentaje ?? (fraccion * 100));
    const segmento = crearSVG('circle', {
      cx: 130,
      cy: 130,
      r: radio,
      fill: 'none',
      stroke: COLORES_DONA[indice % COLORES_DONA.length],
      'stroke-width': 34,
      'stroke-dasharray': `${fraccion * circunferencia} ${circunferencia}`,
      'stroke-dashoffset': -acumulado * circunferencia,
      transform: 'rotate(-90 130 130)',
      'data-cuenta-id': entrada?.cuentaId ?? entrada?.id ?? '',
      'data-valor-centavos': valor
    });
    const nombre = texto(entrada?.nombre ?? entrada?.codigo ?? 'Cuenta');
    const titulo = tituloSVG(`${nombre}: ${formatearCLP(valor)} (${porcentaje.toFixed(1).replace('.', ',')}%)`);
    if (segmento && titulo) segmento.appendChild(titulo);
    svg.appendChild(segmento);
    acumulado += fraccion;
  });
  const totalTexto = crearSVG('text', { x: 130, y: 126, 'text-anchor': 'middle', class: 'dona-total' });
  if (totalTexto) totalTexto.textContent = numeroCompacto(total);
  svg.appendChild(totalTexto);
  const etiquetaTotal = crearSVG('text', { x: 130, y: 148, 'text-anchor': 'middle' });
  if (etiquetaTotal) etiquetaTotal.textContent = 'Total de gastos';
  svg.appendChild(etiquetaTotal);
  return svg;
}

export function mostrarEstadoVacio(contenedor, mensaje = '') {
  const doc = documentoActivo();
  if (!doc) return null;
  let destino = null;
  let contenido = texto(mensaje);
  if (contenedor === null || contenedor === undefined || typeof contenedor === 'string') {
    contenido = typeof contenedor === 'string' && texto(contenedor) !== '' ? texto(contenedor) : contenido;
  } else if (typeof contenedor === 'object') {
    destino = contenedor;
  } else {
    contenido = texto(contenedor);
  }
  if (contenido === '') contenido = 'No hay datos para mostrar.';
  const nodo = crearElemento('p', { class: 'estado-vista', role: 'status' }, contenido);
  if (destino && typeof destino.replaceChildren === 'function') {
    destino.replaceChildren(nodo);
    return nodo;
  }
  return nodo;
}

function montarGrafica(contenedor, svg, mensaje) {
  if (!contenedor) return null;
  if (svg) {
    contenedor.replaceChildren(svg);
    return svg;
  }
  return mostrarEstadoVacio(contenedor, mensaje);
}

function gastosDelContexto(contexto) {
  if (Array.isArray(contexto?.gastosPorCuenta) && contexto.gastosPorCuenta.length > 0) return contexto.gastosPorCuenta;
  const cuentas = arreglo(contexto?.cuentas);
  if (cuentas.length === 0) return [];
  const asientos = arreglo(contexto?.asientos);
  const seleccionados = contexto?.periodoSeleccionado
    ? asientosAprobadosDelPeriodo(contexto.periodoSeleccionado, asientos)
    : asientos;
  return calcularGastosPorCuenta(cuentas, seleccionados);
}

function puntosDelContexto(contexto) {
  const puntos = obtenerPuntosResumen(contexto?.resumen ?? contexto?.puntos);
  if (puntos.length > 0) return puntos;
  const periodos = arreglo(contexto?.periodos);
  if (periodos.length === 0) return [];
  return obtenerPuntosResumen(calcularResumen(periodos, contexto?.cuentas, contexto?.asientos, contexto?.pagos));
}

export function renderizarAnalisisFinanciero(contexto = {}) {
  const doc = documentoActivo();
  if (!doc) return null;
  const existente = doc.querySelector('[data-analisis-financiero]');
  if (existente) existente.replaceChildren();
  const seccion = existente || crearElemento('section', {
    class: 'tarjeta analisis-financiero',
    'data-analisis-financiero': '',
    'aria-labelledby': 'titulo-analisis-financiero'
  });
  if (!seccion) return null;
  seccion.className = 'tarjeta analisis-financiero';
  seccion.dataset.analisisFinanciero = '';
  const titulo = crearElemento('h3', { id: 'titulo-analisis-financiero' }, 'Análisis financiero');
  const puntos = puntosDelContexto(contexto);
  const gastos = gastosDelContexto(contexto);
  const periodo = arreglo(contexto?.periodos).find((entrada) => (
    (entrada?.id ?? null) === (contexto?.periodoSeleccionado ?? null)
  ));
  const etiquetaPeriodo = texto(periodo?.nombre ?? contexto?.periodoSeleccionado);
  seccion.replaceChildren(titulo);
  const definiciones = [
    {
      clave: 'ingresos-gastos',
      titulo: 'Ingresos vs gastos por periodo',
      svg: crearGraficaBarras(puntos),
      mensaje: 'No hay datos de movimientos aprobados para mostrar.'
    },
    {
      clave: 'resultado',
      titulo: 'Resultado financiero por periodo',
      svg: crearGraficaLinea(puntos),
      mensaje: 'No hay datos de movimientos aprobados para mostrar.'
    },
    {
      clave: 'gastos-cuenta',
      titulo: 'Gastos por cuenta',
      svg: crearGraficaDona(gastos),
      mensaje: 'No hay gastos registrados en el periodo seleccionado.'
    }
  ];
  for (const definicion of definiciones) {
    const articulo = crearElemento('article', { class: 'tarjeta-grafica' });
    const encabezado = crearElemento('h4', {}, definicion.titulo);
    const area = crearElemento('div', {
      class: 'grafica',
      'data-grafica': definicion.clave,
      role: 'img',
      'aria-label': definicion.titulo
    });
    if (definicion.clave === 'gastos-cuenta' && etiquetaPeriodo !== '' && definicion.svg) {
      definicion.svg.setAttribute('aria-label', `Gráfica de dona de distribución de gastos por cuenta del periodo ${etiquetaPeriodo}`);
    }
    montarGrafica(area, definicion.svg, definicion.mensaje);
    articulo.append(encabezado, area);
    seccion.appendChild(articulo);
  }
  return seccion;
}
