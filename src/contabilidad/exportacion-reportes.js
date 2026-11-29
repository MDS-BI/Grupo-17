import { formatearCLPDecimales, sumarCentavos } from './dinero.js';
import { fechaHoyISO, formatearFecha } from './fechas.js';
import {
  balanceComprobacion,
  balanceGeneral,
  estadoResultados,
  libroMayor,
  obtenerMovimientos
} from './reportes.js';

export const REPORTES_EXPORTABLES = Object.freeze([
  'libroMayor',
  'balanceComprobacion',
  'estadoResultados',
  'balanceGeneral',
  'movimientos'
]);

export const ETIQUETAS_REPORTES = Object.freeze({
  libroMayor: 'Libro Mayor',
  balanceComprobacion: 'Balance de Comprobación',
  estadoResultados: 'Estado de Resultados',
  balanceGeneral: 'Balance General',
  movimientos: 'Movimientos por Periodo'
});

const NOMBRE_EMPRESA = 'Comercial Los Andes SpA';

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
    { etiqueta: 'Fecha', clave: 'fecha' },
    { etiqueta: 'Concepto', clave: 'concepto' },
    { etiqueta: 'Cuenta', clave: 'cuenta' },
    { etiqueta: 'Débito', clave: 'debeCentavos', moneda: true },
    { etiqueta: 'Crédito', clave: 'haberCentavos', moneda: true }
  ])
});

function arreglo(valor) {
  return Array.isArray(valor) ? valor : [];
}

function suma(valores) {
  return sumarCentavos(valores);
}

function slug(valor) {
  const texto = String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return texto || 'sin-periodo';
}

function etiquetaPeriodo(periodo) {
  if (typeof periodo === 'string') return periodo;
  if (!periodo || typeof periodo !== 'object') return '';
  return periodo.nombre ?? periodo.id ?? '';
}

function calcularInforme(reporte, periodo, cuentas, asientos, pagos) {
  if (reporte === 'libroMayor') return libroMayor(periodo, cuentas, asientos);
  if (reporte === 'balanceComprobacion') return balanceComprobacion(periodo, cuentas, asientos);
  if (reporte === 'estadoResultados') return estadoResultados(periodo, cuentas, asientos);
  if (reporte === 'balanceGeneral') return balanceGeneral(periodo, cuentas, asientos);
  if (reporte === 'movimientos') {
    const filas = obtenerMovimientos(periodo, asientos, pagos, cuentas);
    const debitos = suma(filas.map((fila) => fila.debeCentavos ?? 0));
    const creditos = suma(filas.map((fila) => fila.haberCentavos ?? 0));
    return {
      filas,
      totales: { debitos, creditos, total: suma([debitos, creditos]) },
      valido: true,
      errores: [],
      vacio: filas.length === 0
    };
  }
  return {
    filas: [],
    totales: {},
    valido: false,
    errores: [`El reporte ${reporte} no está disponible.`],
    vacio: true
  };
}

function filasCrudas(reporte, informe) {
  if (reporte === 'libroMayor') return arreglo(informe?.cuentas);
  if (reporte === 'balanceGeneral') {
    return [
      { nombre: 'Activos', saldo: informe?.activos ?? 0 },
      { nombre: 'Pasivos', saldo: informe?.pasivos ?? 0 },
      { nombre: 'Patrimonio', saldo: informe?.patrimonio ?? 0 },
      { nombre: 'Resultado acumulado', saldo: informe?.resultadoAcumulado ?? 0 }
    ];
  }
  if (reporte === 'estadoResultados') {
    return [
      ...arreglo(informe?.detalle),
      { nombre: 'Ingresos', tipo: 'ingreso', montoCentavos: informe?.ingresos ?? 0 },
      { nombre: 'Gastos', tipo: 'gasto', montoCentavos: informe?.gastos ?? 0 },
      { nombre: 'Resultado', tipo: 'resultado', montoCentavos: informe?.resultado ?? 0 }
    ];
  }
  return arreglo(informe?.filas ?? informe?.saldos);
}

function totalesModelo(reporte, informe) {
  if (reporte === 'balanceComprobacion') {
    return {
      totalDeudor: informe?.totalDeudor ?? 0,
      totalAcreedor: informe?.totalAcreedor ?? 0,
      ...informe?.totales
    };
  }
  if (reporte === 'estadoResultados') {
    return {
      ingresos: informe?.ingresos ?? 0,
      gastos: informe?.gastos ?? 0,
      resultado: informe?.resultado ?? 0
    };
  }
  if (reporte === 'balanceGeneral') {
    return {
      activos: informe?.activos ?? 0,
      pasivos: informe?.pasivos ?? 0,
      patrimonio: informe?.patrimonio ?? 0,
      resultadoAcumulado: informe?.resultadoAcumulado ?? 0,
      pasivoPatrimonio: informe?.pasivoPatrimonio ?? 0
    };
  }
  return { ...informe?.totales };
}

export function construirModeloExportacion(reporte, periodo, datos = {}, fechaActual = fechaHoyISO()) {
  const origen = datos && typeof datos === 'object' ? datos : {};
  const cuentas = arreglo(origen.cuentas);
  const asientos = arreglo(origen.asientos);
  const pagos = arreglo(origen.pagos);
  const informe = origen[reporte] ?? calcularInforme(reporte, periodo, cuentas, asientos, pagos);
  const columnas = COLUMNAS[reporte] ?? [];
  const crudas = filasCrudas(reporte, informe);
  const filas = crudas.map((fila) => columnas.map((columna) => {
    const valor = fila?.[columna.clave] ?? '';
    return columna.moneda ? formatearCLPDecimales(valor) : String(valor);
  }));
  const totales = totalesModelo(reporte, informe);
  const advertencias = [...arreglo(informe?.errores)];
  if (!REPORTES_EXPORTABLES.includes(reporte)) {
    advertencias.push(`El reporte ${reporte} no está disponible.`);
  }
  return {
    empresa: NOMBRE_EMPRESA,
    reporte,
    periodo: etiquetaPeriodo(periodo),
    fechaGeneracion: fechaHoyISO(fechaActual),
    columnas: columnas.map((columna) => columna.etiqueta),
    filas,
    totales,
    totalesFormateados: Object.fromEntries(
      Object.entries(totales).map(([clave, valor]) => [clave, formatearCLPDecimales(valor)])
    ),
    vacio: filas.length === 0,
    valido: informe?.valido !== false && advertencias.length === 0,
    advertencias
  };
}

export function nombreArchivo(modelo, extension = 'pdf') {
  const reporte = slug(modelo?.reporte ?? 'reportes');
  const periodo = slug(modelo?.periodo ?? 'sin-periodo');
  return `${slug(NOMBRE_EMPRESA)}_${reporte}_${periodo}.${extension}`;
}

function contenidoPDF(modelo) {
  const lineas = [
    modelo?.empresa ?? NOMBRE_EMPRESA,
    ETIQUETAS_REPORTES[modelo?.reporte] ?? '',
    `Periodo: ${modelo?.periodo ?? ''}`,
    `Fecha de generación: ${formatearFecha(modelo?.fechaGeneracion) || modelo?.fechaGeneracion || ''}`,
    '',
    (modelo?.columnas ?? []).join(' | ')
  ];
  for (const fila of arreglo(modelo?.filas)) lineas.push(fila.join(' | '));
  if (modelo?.vacio) lineas.push('Sin movimientos');
  lineas.push('');
  lineas.push('Totales');
  for (const [clave, valor] of Object.entries(modelo?.totalesFormateados ?? {})) {
    lineas.push(`${clave}: ${valor}`);
  }
  for (const advertencia of arreglo(modelo?.advertencias)) {
    lineas.push(`Advertencia: ${advertencia}`);
  }
  return lineas.join('\n');
}

function escaparXML(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function celdaXML(valor) {
  const texto = escaparXML(valor);
  const tipo = /^-?\d+$/.test(String(valor)) ? 'Number' : 'String';
  return `<Cell><Data ss:Type="${tipo}">${texto}</Data></Cell>`;
}

function filaXML(celdas) {
  return `<Row>${celdas.map(celdaXML).join('')}</Row>`;
}

function contenidoExcel(modelo) {
  const filas = [
    filaXML([modelo?.empresa ?? NOMBRE_EMPRESA]),
    filaXML([ETIQUETAS_REPORTES[modelo?.reporte] ?? '']),
    filaXML([`Periodo: ${modelo?.periodo ?? ''}`]),
    filaXML([`Fecha de generación: ${formatearFecha(modelo?.fechaGeneracion) || modelo?.fechaGeneracion || ''}`]),
    filaXML(modelo?.columnas ?? []),
    ...arreglo(modelo?.filas).map(filaXML)
  ];
  if (modelo?.vacio) filas.push(filaXML(['Sin movimientos']));
  filas.push(filaXML(['Totales']));
  for (const [clave, valor] of Object.entries(modelo?.totalesFormateados ?? {})) {
    filas.push(filaXML([clave, valor]));
  }
  for (const advertencia of arreglo(modelo?.advertencias)) {
    filas.push(filaXML([`Advertencia: ${advertencia}`]));
  }
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">',
    `<Worksheet ss:Name="${escaparXML(ETIQUETAS_REPORTES[modelo?.reporte] ?? 'Reporte')}">`,
    '<Table>',
    ...filas,
    '</Table>',
    '</Worksheet>',
    '</Workbook>'
  ].join('\n');
}

export function exportarPDF(modelo) {
  return {
    nombre: nombreArchivo(modelo, 'pdf'),
    contenido: contenidoPDF(modelo),
    tipo: 'application/pdf'
  };
}

export function exportarExcel(modelo) {
  return {
    nombre: nombreArchivo(modelo, 'xls'),
    contenido: contenidoExcel(modelo),
    tipo: 'application/vnd.ms-excel'
  };
}
