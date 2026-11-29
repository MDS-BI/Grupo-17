import { aCentavosSeguro, formatearCLP } from '../../contabilidad/dinero.js';
import { formatearFecha } from '../../contabilidad/fechas.js';
import { ETIQUETAS_REPORTES } from '../../contabilidad/exportacion-reportes.js';

const COLUMNAS = Object.freeze({
  libroMayor: Object.freeze([
    { etiqueta: 'Cuenta', clave: 'nombre' },
    { etiqueta: 'Saldo inicial', clave: 'saldoInicial', moneda: true },
    { etiqueta: 'Débitos', clave: 'debitos', moneda: true },
    { etiqueta: 'Créditos', clave: 'creditos', moneda: true },
    { etiqueta: 'Saldo final', clave: 'saldoFinal', moneda: true }
  ]),
  balanceComprobacion: Object.freeze([
    { etiqueta: 'Cuenta', clave: 'nombre' },
    { etiqueta: 'Saldo deudor', clave: 'saldoDeudor', moneda: true },
    { etiqueta: 'Saldo acreedor', clave: 'saldoAcreedor', moneda: true }
  ]),
  estadoResultados: Object.freeze([
    { etiqueta: 'Cuenta', clave: 'nombre' },
    { etiqueta: 'Tipo', clave: 'tipo' },
    { etiqueta: 'Monto', clave: 'montoCentavos', moneda: true }
  ]),
  balanceGeneral: Object.freeze([
    { etiqueta: 'Concepto', clave: 'nombre' },
    { etiqueta: 'Saldo', clave: 'saldo', moneda: true }
  ]),
  movimientos: Object.freeze([
    { etiqueta: 'Fecha', clave: 'fecha', fecha: true },
    { etiqueta: 'Concepto', clave: 'concepto' },
    { etiqueta: 'Cuenta', clave: 'cuenta' },
    { etiqueta: 'Débito', clave: 'debeCentavos', moneda: true },
    { etiqueta: 'Crédito', clave: 'haberCentavos', moneda: true }
  ])
});

function texto(valor) {
  return String(valor ?? '').trim();
}

function centavosDe(valor) {
  if (Number.isSafeInteger(valor)) return valor;
  if (typeof valor === 'string') {
    const limpio = valor.trim().replace(/[\s\u00a0\u202f]/g, '');
    if (/^-?\d+$/.test(limpio)) return Number(limpio);
    return aCentavosSeguro(limpio) ?? 0;
  }
  if (typeof valor === 'number' && Number.isFinite(valor)) return Math.round(valor);
  return 0;
}

function columnasDe(datos, tipo) {
  if (Array.isArray(datos?.columnas) && datos.columnas.length > 0) {
    return datos.columnas.map((columna) => (
      typeof columna === 'string'
        ? { etiqueta: columna }
        : { etiqueta: columna?.etiqueta ?? '', clave: columna?.clave, moneda: columna?.moneda === true }
    ));
  }
  return COLUMNAS[tipo] ?? [{ etiqueta: 'Concepto', clave: 'nombre' }];
}

function filasDe(datos, tipo) {
  const origen = datos && typeof datos === 'object' ? datos : {};
  if (Array.isArray(origen.filas) && origen.filas.length > 0 && Array.isArray(origen.filas[0])) return origen.filas;
  if (tipo === 'libroMayor') return Array.isArray(origen.cuentas) ? origen.cuentas : Array.isArray(origen.filas) ? origen.filas : [];
  if (tipo === 'balanceComprobacion') return Array.isArray(origen.saldos) ? origen.saldos : Array.isArray(origen.filas) ? origen.filas : [];
  if (tipo === 'estadoResultados') {
    const detalle = Array.isArray(origen.detalle) ? origen.detalle : [];
    return [
      ...detalle,
      { nombre: 'Ingresos', tipo: 'ingreso', montoCentavos: origen.ingresos ?? 0 },
      { nombre: 'Gastos', tipo: 'gasto', montoCentavos: origen.gastos ?? 0 },
      { nombre: 'Resultado', tipo: 'resultado', montoCentavos: origen.resultado ?? 0 }
    ];
  }
  if (tipo === 'balanceGeneral') {
    return [
      { nombre: 'Activos', saldo: origen.activos ?? 0 },
      { nombre: 'Pasivos', saldo: origen.pasivos ?? 0 },
      { nombre: 'Patrimonio', saldo: origen.patrimonio ?? 0 },
      { nombre: 'Resultado acumulado', saldo: origen.resultadoAcumulado ?? 0 },
      { nombre: 'Pasivo y patrimonio', saldo: origen.pasivoPatrimonio ?? 0 }
    ];
  }
  return Array.isArray(origen.filas) ? origen.filas : [];
}

function valorDe(fila, columna, indice) {
  let valor;
  if (typeof fila !== 'object' || fila === null) valor = fila;
  else if (Array.isArray(fila)) valor = fila[indice];
  else if (columna.clave) valor = fila[columna.clave];
  else valor = Object.values(fila)[indice];
  if (columna.fecha) return formatearFecha(valor) || texto(valor);
  if (columna.moneda) {
    const celda = document.createElement('td');
    celda.className = 'numero';
    const centavos = centavosDe(valor);
    celda.dataset.centavos = String(centavos);
    celda.textContent = formatearCLP(centavos);
    return celda;
  }
  const celda = document.createElement('td');
  celda.textContent = texto(valor);
  return celda;
}

export function renderizarPestanas(activa) {
  if (typeof document === 'undefined') return null;
  const contenedor = document.querySelector('[data-reportes-tabs]');
  if (!contenedor) return null;
  const seleccionada = texto(activa);
  for (const pestana of contenedor.querySelectorAll('[data-reporte]')) {
    const marcada = texto(pestana.dataset.reporte) === seleccionada;
    pestana.setAttribute('aria-selected', String(marcada));
    pestana.tabIndex = marcada ? 0 : -1;
    pestana.classList.toggle('activa', marcada);
  }
  return contenedor;
}

export function renderizarTablaReporte(datos) {
  if (typeof document === 'undefined') return null;
  const contenedor = document.querySelector('#reportes-contenido');
  if (!contenedor) return null;
  const tipo = texto(datos?.reporte) || texto(contenedor.dataset.reporte);
  const columnas = columnasDe(datos, tipo);
  const filas = filasDe(datos, tipo);
  contenedor.replaceChildren();

  const titulo = document.createElement('h3');
  titulo.textContent = ETIQUETAS_REPORTES[tipo] || 'Detalle del reporte';
  contenedor.append(titulo);

  if (filas.length === 0) {
    const aviso = document.createElement('p');
    aviso.className = 'estado-vista';
    aviso.dataset.estado = 'vacio';
    aviso.textContent = 'No hay datos para el reporte seleccionado.';
    contenedor.append(aviso);
    return contenedor;
  }

  const tabla = document.createElement('table');
  tabla.className = 'tabla-datos';
  tabla.dataset.reporte = tipo;
  const caption = document.createElement('caption');
  caption.textContent = ETIQUETAS_REPORTES[tipo] || 'Detalle del reporte';
  tabla.append(caption);

  const thead = document.createElement('thead');
  const cabecera = document.createElement('tr');
  for (const columna of columnas) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = texto(columna.etiqueta);
    if (columna.moneda) th.className = 'numero';
    cabecera.append(th);
  }
  thead.append(cabecera);
  tabla.append(thead);

  const tbody = document.createElement('tbody');
  for (const fila of filas) {
    const filaNodo = document.createElement('tr');
    filaNodo.dataset.registro = 'true';
    if (fila && typeof fila === 'object' && !Array.isArray(fila)) {
      filaNodo.dataset.cuentaId = texto(fila.cuentaId ?? fila.id);
      filaNodo.dataset.fecha = texto(fila.fecha);
    }
    columnas.forEach((columna, indice) => filaNodo.append(valorDe(fila, columna, indice)));
    tbody.append(filaNodo);
  }
  tabla.append(tbody);

  const totales = datos?.totalesFormateados
    ? Object.entries(datos.totalesFormateados).map(([clave, valor]) => [clave, texto(valor)])
    : Object.entries(datos?.totales ?? {}).map(([clave, valor]) => [clave, formatearCLP(centavosDe(valor))]);
  if (totales.length > 0) {
    const tfoot = document.createElement('tfoot');
    for (const [clave, valor] of totales) {
      const filaTotal = document.createElement('tr');
      const etiqueta = document.createElement('th');
      etiqueta.scope = 'row';
      etiqueta.colSpan = Math.max(1, columnas.length - 1);
      etiqueta.textContent = clave.replace(/([A-Z])/g, ' $1').replace(/^./, (letra) => letra.toUpperCase());
      const importe = document.createElement('td');
      importe.className = 'numero';
      importe.textContent = valor;
      filaTotal.append(etiqueta, importe);
      tfoot.append(filaTotal);
    }
    tabla.append(tfoot);
  }
  contenedor.append(tabla);
  return contenedor;
}

export function renderizarReportes(tipo, datos) {
  if (typeof document === 'undefined') return null;
  const contenedor = document.querySelector('#reportes-contenido');
  if (!contenedor) return null;
  contenedor.dataset.reporte = texto(tipo);
  renderizarPestanas(tipo);
  renderizarTablaReporte(datos);
  return contenedor;
}
