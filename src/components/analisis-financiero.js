import { formatearCLPCompacto, sumarCentavos } from '../contabilidad/dinero.js';
import { renderAlertasVencimientos } from './alertas.js';
import { renderTabla } from './tabla.js';
import { escapeHtml, formatearCentavos } from './utiles.js';

function objeto(valor) {
  return valor && typeof valor === 'object' ? valor : {};
}

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function texto(valor) {
  return String(valor ?? '').trim();
}

function centavosDe(valor) {
  if (Number.isInteger(valor)) return valor;
  if (typeof valor === 'number' && Number.isFinite(valor)) return Math.trunc(valor);
  const numero = Number(String(valor ?? '').replace(/[^\d-]/g, ''));
  return Number.isFinite(numero) ? Math.trunc(numero) : 0;
}

function nombreDe(registro, porDefecto = 'Sin nombre') {
  return texto(registro?.nombre ?? registro?.name ?? registro?.etiqueta ?? registro?.label
    ?? registro?.codigo ?? registro?.code ?? registro?.cuenta) || porDefecto;
}

function valorOpcion(registro) {
  return texto(registro?.id ?? registro?.valor ?? registro?.value ?? registro?.periodoId
    ?? registro?.name ?? registro?.nombre ?? registro?.codigo ?? registro?.code ?? registro);
}

function etiquetaOpcion(registro) {
  return texto(registro?.etiqueta ?? registro?.label ?? registro?.nombre ?? registro?.name
    ?? registro?.codigo ?? registro?.code ?? registro);
}

function opcionesSelect(registros, seleccionado, textoVacio) {
  const valores = lista(registros).map((registro) => (registro && typeof registro === 'object'
    ? { valor: valorOpcion(registro), etiqueta: etiquetaOpcion(registro) }
    : { valor: texto(registro), etiqueta: texto(registro) }));
  return [
    `<option value="">${escapeHtml(textoVacio)}</option>`,
    ...valores.map((opcion) => (
      `<option value="${escapeHtml(opcion.valor)}"${opcion.valor === texto(seleccionado) ? ' selected' : ''}>${escapeHtml(opcion.etiqueta)}</option>`
    ))
  ].join('');
}

function periodosDe(estado, filtros) {
  const origen = lista(filtros.periodos ?? estado.periodos ?? estado.resumen?.periodos);
  if (origen.length) return origen.map((periodo) => {
    const nombre = texto(periodo?.name ?? periodo?.nombre ?? periodo?.periodo ?? periodo?.id ?? periodo);
    return { ...(periodo && typeof periodo === 'object' ? periodo : {}), id: nombre, nombre };
  });
  return lista(estado.resumen?.series ?? estado.series).map((punto) => ({
    id: texto(punto?.etiqueta ?? punto?.name ?? punto?.periodoId),
    nombre: texto(punto?.etiqueta ?? punto?.name ?? punto?.periodoId)
  }));
}

function categoriasDe(estado, filtros) {
  const origen = lista(filtros.categorias ?? estado.categorias ?? estado.resumen?.categorias);
  if (origen.length) return origen;
  const saldos = lista(estado.saldos);
  const distribucion = estado.resumen?.distribucion ?? estado.resumen?.gastosPorCuenta;
  const fuentes = saldos.length ? saldos : (distribucion && typeof distribucion === 'object' ? Object.values(distribucion) : []);
  const vistas = new Set();
  return fuentes.map((registro) => texto(registro?.categoria ?? registro?.tipo)).filter((categoria) => {
    if (!categoria || vistas.has(categoria)) return false;
    vistas.add(categoria);
    return true;
  });
}

function filasDeSaldos(estado) {
  const resumen = objeto(estado.resumen);
  let origen = lista(estado.saldos ?? resumen.saldos);
  if (!origen.length && resumen.porCuenta && typeof resumen.porCuenta === 'object') {
    origen = Object.values(resumen.porCuenta);
  }
  return origen.map((registro) => {
    const debitos = centavosDe(registro?.debitos ?? registro?.debit ?? 0);
    const creditos = centavosDe(registro?.creditos ?? registro?.credit ?? 0);
    const saldo = registro?.saldo !== undefined
      ? centavosDe(registro.saldo)
      : sumarCentavos([debitos, -creditos]);
    return {
      cuenta: nombreDe(registro, 'Cuenta sin nombre'),
      categoria: texto(registro?.categoria ?? registro?.tipo ?? 'Sin categoría'),
      debitos,
      creditos,
      saldo
    };
  });
}

function registrosDistribucion(estado) {
  const resumen = objeto(estado.resumen);
  let origen = resumen.distribucion ?? resumen.gastosPorCuenta ?? estado.distribucion ?? [];
  if (origen && typeof origen === 'object' && !Array.isArray(origen)) origen = Object.values(origen);
  if (!lista(origen).length) {
    origen = lista(estado.saldos).filter((registro) => texto(registro?.tipo).toLowerCase() === 'gasto');
  }
  return lista(origen).map((registro) => ({
    nombre: nombreDe(registro, 'Cuenta sin nombre'),
    id: texto(registro?.cuentaId ?? registro?.id ?? registro?.codigo ?? registro?.code),
    valor: Math.abs(centavosDe(registro?.gastoCentavos ?? registro?.totalCentavos
      ?? registro?.importe ?? registro?.saldo ?? registro?.debitos ?? 0))
  })).filter((registro) => registro.valor > 0);
}

function graficoDona(estado, filtros) {
  const datos = registrosDistribucion(estado);
  const total = sumarCentavos(datos.map((registro) => registro.valor));
  if (!total) return '<p class="estado-vacio" role="status">No hay gastos para mostrar en el periodo seleccionado.</p>';
  const circunferencia = 2 * Math.PI * 70;
  let acumulado = 0;
  const sectores = datos.map((registro, indice) => {
    const longitud = (registro.valor / total) * circunferencia;
    const desplazamiento = acumulado;
    acumulado += longitud;
    const colores = ['#17324d', '#2f6f9f', '#5b9bc4', '#8fc4e8', '#c7a94f', '#7d9b76'];
    return `<circle cx="100" cy="100" r="70" fill="none" stroke="${colores[indice % colores.length]}" stroke-width="24" stroke-dasharray="${longitud.toFixed(2)} ${(circunferencia - longitud).toFixed(2)}" stroke-dashoffset="${(-desplazamiento).toFixed(2)}" transform="rotate(-90 100 100)" data-cuenta-id="${escapeHtml(registro.id || registro.nombre)}" data-valor-centavos="${registro.valor}"><title>${escapeHtml(`${registro.nombre}: ${formatearCentavos(registro.valor)}`)}</title></circle>`;
  }).join('');
  const etiqueta = texto(filtros.periodo ?? estado.periodoSeleccionado) || 'periodo seleccionado';

  return `<svg class="grafica grafica-dona" viewBox="0 0 200 200" role="img" aria-label="Distribución de gastos por cuenta en ${escapeHtml(etiqueta)}" focusable="false">
  <circle cx="100" cy="100" r="70" fill="none" stroke="#e4ecf3" stroke-width="24"></circle>
  ${sectores}
  <text x="100" y="96" text-anchor="middle" class="etiqueta-dona">Total</text>
  <text x="100" y="116" text-anchor="middle" class="valor-dona">${escapeHtml(formatearCLPCompacto(total))}</text>
</svg>`;
}

function graficoSaldos(estado) {
  const saldos = lista(estado.saldos ?? estado.resumen?.saldos).slice(0, 8);
  if (!saldos.length) return '<p class="estado-vacio" role="status">No hay saldos de cuentas para graficar.</p>';
  const valores = saldos.map((registro) => ({
    nombre: nombreDe(registro, 'Cuenta'),
    valor: centavosDe(registro?.saldo ?? 0),
    id: texto(registro?.cuentaId ?? registro?.id ?? registro?.codigo ?? registro?.code)
  }));
  const maximo = Math.max(...valores.map((registro) => Math.abs(registro.valor)), 1);
  const paso = 520 / (valores.length + 1);
  const barras = valores.map((registro, indice) => {
    const altura = Math.max((Math.abs(registro.valor) / maximo) * 90, 2);
    const posicionX = paso * (indice + 1) - 13;
    const posicionY = registro.valor < 0 ? 120 : 120 - altura;
    return `<g data-cuenta-id="${escapeHtml(registro.id || registro.nombre)}" data-valor-centavos="${registro.valor}">
      <rect x="${posicionX.toFixed(1)}" y="${posicionY.toFixed(1)}" width="26" height="${altura.toFixed(1)}" rx="3" fill="${registro.valor < 0 ? '#b45555' : '#2f6f9f'}"><title>${escapeHtml(`${registro.nombre}: ${formatearCentavos(registro.valor)}`)}</title></rect>
      <text x="${(posicionX + 13).toFixed(1)}" y="148" text-anchor="middle" font-size="10">${escapeHtml(registro.nombre.slice(0, 14))}</text>
    </g>`;
  }).join('');

  return `<svg class="grafica grafica-barras" viewBox="0 0 520 165" role="img" aria-label="Saldos por cuenta" focusable="false">
  <line x1="20" y1="120" x2="510" y2="120" stroke="#9db3c4" stroke-width="1"></line>
  <text x="20" y="18" font-size="11">${escapeHtml(formatearCLPCompacto(maximo))}</text>
  ${barras}
</svg>`;
}

function puntosTendencia(estado) {
  const resumen = objeto(estado.resumen);
  let serie = lista(resumen.series ?? resumen.tendencia ?? estado.series ?? estado.tendencia);
  if (serie && typeof serie === 'object' && !Array.isArray(serie)) serie = Object.values(serie);
  if (!serie.length && resumen.resultado !== undefined) {
    serie = [{ etiqueta: texto(estado.periodoSeleccionado) || 'Periodo actual', resultadoCentavos: resumen.resultado }];
  }
  return lista(serie).map((punto) => ({
    etiqueta: texto(punto?.etiqueta ?? punto?.nombre ?? punto?.periodoId ?? 'Periodo'),
    valor: centavosDe(punto?.resultadoCentavos ?? punto?.resultado ?? punto?.saldo ?? 0),
    periodo: texto(punto?.periodoId ?? punto?.id)
  }));
}

function graficoTendencia(estado) {
  const puntos = puntosTendencia(estado);
  if (!puntos.length) return '<p class="estado-vacio" role="status">No hay resultados por periodo para graficar.</p>';
  const minimo = Math.min(0, ...puntos.map((punto) => punto.valor));
  const maximo = Math.max(...puntos.map((punto) => punto.valor), 1);
  const rango = maximo - minimo || 1;
  const coordenadas = puntos.map((punto, indice) => {
    const posicionX = puntos.length === 1 ? 260 : 40 + (indice * 480) / (puntos.length - 1);
    const posicionY = 130 - ((punto.valor - minimo) / rango) * 100;
    return { ...punto, x: posicionX, y: posicionY };
  });
  const linea = coordenadas.length > 1
    ? `<polyline points="${coordenadas.map((punto) => `${punto.x.toFixed(1)},${punto.y.toFixed(1)}`).join(' ')}" fill="none" stroke="#2f6f9f" stroke-width="3"></polyline>`
    : '';
  const circulos = coordenadas.map((punto) => (
    `<circle cx="${punto.x.toFixed(1)}" cy="${punto.y.toFixed(1)}" r="5" fill="#17324d" data-periodo="${escapeHtml(punto.periodo || punto.etiqueta)}" data-valor-centavos="${punto.valor}"><title>${escapeHtml(`${punto.etiqueta}: ${formatearCentavos(punto.valor)}`)}</title></circle>`
  )).join('');

  return `<svg class="grafica grafica-linea" viewBox="0 0 520 165" role="img" aria-label="Evolución del resultado financiero por periodo" focusable="false">
  <line x1="20" y1="130" x2="510" y2="130" stroke="#9db3c4" stroke-width="1"></line>
  ${linea}
  ${circulos}
</svg>`;
}

export function renderResumenFinanciero(estado = {}, filtros = {}) {
  const parametros = objeto(estado);
  const criterios = objeto(filtros);
  const resumen = objeto(parametros.resumen);
  const periodoSeleccionado = texto(criterios.periodo ?? criterios.periodoId ?? parametros.periodoSeleccionado);
  const categoriaSeleccionada = texto(criterios.categoria ?? parametros.categoriaSeleccionada);
  const tipoSeleccionado = texto(criterios.tipoMovimiento ?? parametros.tipoMovimientoSeleccionado);
  const periodos = periodosDe(parametros, criterios);
  const categorias = categoriasDe(parametros, criterios);
  const tiposMovimiento = ['todos', 'ingreso', 'gasto', 'pago', 'cobro'];
  const filas = filasDeSaldos(parametros);

  return `<section id="resumen-financiero" class="vista vista-resumen-financiero" data-vista="resumen">
  <header class="cabecera-vista">
    <h1>Resumen financiero</h1>
    <p>Consulte indicadores, saldos y tendencias a partir de la información ya calculada.</p>
  </header>
  <section id="filtros-resumen" class="filtros-resumen" aria-label="Filtros del resumen financiero">
    <div class="campo-filtro">
      <label for="select-periodo">Periodo</label>
      <select id="select-periodo" name="periodo" data-filtro-resumen="periodo">${opcionesSelect(periodos, periodoSeleccionado, 'Todos los periodos')}</select>
    </div>
    <div class="campo-filtro">
      <label for="select-categoria">Categoría</label>
      <select id="select-categoria" name="categoria" data-filtro-resumen="categoria">${opcionesSelect(categorias, categoriaSeleccionada, 'Todas las categorías')}</select>
    </div>
    <div class="campo-filtro">
      <label for="select-tipo-movimiento">Tipo de movimiento</label>
      <select id="select-tipo-movimiento" name="tipoMovimiento" data-filtro-resumen="tipoMovimiento">${opcionesSelect(tiposMovimiento, tipoSeleccionado, 'Todos los movimientos')}</select>
    </div>
  </section>
  ${renderTabla({
    idTabla: 'tabla-resumen',
    titulo: 'Saldos por cuenta',
    columnas: [
      { clave: 'cuenta', etiqueta: 'Cuenta', visible: true, ordenable: true },
      { clave: 'categoria', etiqueta: 'Categoría', visible: true, ordenable: true },
      { clave: 'debitos', etiqueta: 'Débito (CLP)', visible: true, ordenable: true, tipo: 'centavos' },
      { clave: 'creditos', etiqueta: 'Crédito (CLP)', visible: true, ordenable: true, tipo: 'centavos' },
      { clave: 'saldo', etiqueta: 'Saldo (CLP)', visible: true, ordenable: true, tipo: 'centavos' }
    ],
    filas,
    vacio: 'No hay saldos para mostrar.'
  })}
  <section class="seccion-graficas" aria-label="Gráficas del resumen financiero">
    <article class="tarjeta-grafica">
      <h2>Distribución de gastos</h2>
      <div id="grafico-distribucion" class="contenedor-grafica">${graficoDona(parametros, criterios)}</div>
    </article>
    <article class="tarjeta-grafica">
      <h2>Saldos por cuenta</h2>
      <div id="grafico-saldos" class="contenedor-grafica">${graficoSaldos(parametros)}</div>
    </article>
    <article class="tarjeta-grafica">
      <h2>Tendencia del resultado</h2>
      <div id="grafico-tendencia" class="contenedor-grafica">${graficoTendencia(parametros)}</div>
    </article>
  </section>
  <section id="alertas-vencimiento" class="seccion-alertas-resumen" aria-label="Alertas de vencimiento">
    ${renderAlertasVencimientos(lista(resumen.alertas ?? parametros.alertas))}
  </section>
</section>`;
}
