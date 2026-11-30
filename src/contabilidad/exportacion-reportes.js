import { NOMBRE_EMPRESA } from './interfaz-config.js';
import { formatearCLP, sumarCentavos } from './dinero.js';
import { formatearFecha, formatearFechaHora } from './fechas.js';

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

export const ETIQUETAS_TOTALES = Object.freeze({
  saldoInicial: 'Saldo inicial',
  debitos: 'Débitos',
  creditos: 'Créditos',
  saldoFinal: 'Saldo final',
  totalDeudor: 'Total deudor',
  totalAcreedor: 'Total acreedor',
  ingresos: 'Ingresos',
  gastos: 'Gastos',
  resultado: 'Resultado',
  activos: 'Activos',
  pasivos: 'Pasivos',
  patrimonio: 'Patrimonio',
  resultadoAcumulado: 'Resultado acumulado'
});

export function etiquetaTotal(clave) {
  return ETIQUETAS_TOTALES[clave] ?? clave;
}

const COLUMNAS_REPORTES = {
  libroMayor: ['Código', 'Cuenta', 'Naturaleza', 'Saldo inicial (CLP)', 'Débitos (CLP)', 'Créditos (CLP)', 'Saldo final (CLP)'],
  balanceComprobacion: ['Código', 'Cuenta', 'Saldo deudor (CLP)', 'Saldo acreedor (CLP)'],
  estadoResultados: ['Cuenta', 'Concepto', 'Importe (CLP)'],
  balanceGeneral: ['Rubro', 'Importe (CLP)'],
  movimientos: ['Fecha', 'Concepto', 'Cuenta', 'Débito', 'Crédito']
};

function texto(valor) {
  return String(valor ?? '').trim();
}

function centavos(valor) {
  if (typeof valor === 'number' && Number.isInteger(valor)) return valor;
  const numero = Number(valor);
  return Number.isInteger(numero) ? numero : 0;
}

function nombreCuenta(fila) {
  const codigo = texto(fila?.codigo ?? fila?.code ?? fila?.numero);
  const nombre = texto(fila?.nombre ?? fila?.name ?? fila?.nombreCuenta);
  return codigo && nombre ? `${codigo} - ${nombre}` : codigo || nombre;
}

function fechaVisible(valor) {
  if (typeof valor === 'number' && texto(valor).match(/^\d{8}$/)) return formatearFecha(valor);
  return formatearFecha(valor) || texto(valor);
}

function filasMovimientos(datos) {
  const origen = datos?.movimientos ?? datos?.filas ?? (Array.isArray(datos) ? datos : []);
  return (origen || []).map((fila) => {
    const debe = centavos(fila?.debe ?? fila?.debito ?? fila?.Débito ?? 0);
    const haber = centavos(fila?.haber ?? fila?.credito ?? fila?.Crédito ?? 0);
    const fecha = fila?.fecha ?? fila?.Fecha ?? fila?.date ?? '';
    return {
      Fecha: fechaVisible(fecha),
      Concepto: texto(fila?.concepto ?? fila?.Concepto ?? fila?.descripcion ?? fila?.glosa ?? fila?.numeroAsiento),
      Cuenta: texto(fila?.cuenta) || nombreCuenta(fila),
      Débito: debe,
      Crédito: haber,
      fecha: fecha,
      debeCentavos: debe,
      haberCentavos: haber,
      debeVisible: formatearCLP(debe),
      haberVisible: formatearCLP(haber)
    };
  });
}

function filasLibroMayor(datos) {
  const origen = datos?.cuentas ?? datos?.filas ?? [];
  return (origen || []).map((fila) => ({
    'Código': texto(fila?.codigo),
    'Cuenta': nombreCuenta(fila),
    'Naturaleza': texto(fila?.naturaleza),
    'Saldo inicial (CLP)': centavos(fila?.saldoInicial),
    'Débitos (CLP)': centavos(fila?.debitos ?? fila?.debe),
    'Créditos (CLP)': centavos(fila?.creditos ?? fila?.haber),
    'Saldo final (CLP)': centavos(fila?.saldoFinal),
    codigo: fila?.codigo,
    nombre: fila?.nombre,
    saldoInicialCentavos: centavos(fila?.saldoInicial),
    debitosCentavos: centavos(fila?.debitos ?? fila?.debe),
    creditosCentavos: centavos(fila?.creditos ?? fila?.haber),
    saldoFinalCentavos: centavos(fila?.saldoFinal)
  }));
}

function filasComprobacion(datos) {
  const origen = datos?.saldos ?? datos?.filas ?? [];
  return (origen || []).map((fila) => ({
    'Código': texto(fila?.codigo),
    'Cuenta': nombreCuenta(fila),
    'Saldo deudor (CLP)': centavos(fila?.saldoDeudor),
    'Saldo acreedor (CLP)': centavos(fila?.saldoAcreedor),
    codigo: fila?.codigo,
    nombre: fila?.nombre,
    saldoDeudorCentavos: centavos(fila?.saldoDeudor),
    saldoAcreedorCentavos: centavos(fila?.saldoAcreedor)
  }));
}

function filasResultados(datos) {
  const origen = datos?.detalle ?? datos?.filas ?? [];
  return (origen || []).map((fila) => ({
    'Cuenta': nombreCuenta(fila),
    'Concepto': texto(fila?.concepto ?? fila?.descripcion ?? fila?.numeroAsiento),
    'Importe (CLP)': centavos(fila?.importe ?? fila?.monto ?? fila?.debe ?? fila?.haber),
    cuenta: fila?.nombre ?? fila?.codigo,
    concepto: texto(fila?.concepto ?? fila?.descripcion),
    importeCentavos: centavos(fila?.importe ?? fila?.monto ?? fila?.debe ?? fila?.haber)
  }));
}

function filasBalance(datos) {
  const origen = datos?.filas ?? [
    { rubro: 'Activos', valor: datos?.activos },
    { rubro: 'Pasivos', valor: datos?.pasivos },
    { rubro: 'Patrimonio', valor: datos?.patrimonio },
    { rubro: 'Resultado acumulado', valor: datos?.resultadoAcumulado }
  ];
  return (origen || []).map((fila) => ({
    'Rubro': texto(fila?.rubro ?? fila?.nombre),
    'Importe (CLP)': centavos(fila?.importe ?? fila?.valor ?? fila?.saldoCentavos),
    rubro: texto(fila?.rubro ?? fila?.nombre),
    importeCentavos: centavos(fila?.importe ?? fila?.valor ?? fila?.saldoCentavos)
  }));
}

function totalesReporte(reporte, datos) {
  const totales = datos?.totales ?? {};
  if (reporte === 'balanceComprobacion') {
    return {
      totalDeudor: centavos(datos?.totalDeudor ?? totales.totalDeudor),
      totalAcreedor: centavos(datos?.totalAcreedor ?? totales.totalAcreedor)
    };
  }
  if (reporte === 'estadoResultados') {
    return {
      ingresos: centavos(datos?.ingresos ?? totales.ingresos),
      gastos: centavos(datos?.gastos ?? totales.gastos),
      resultado: centavos(datos?.resultado ?? totales.resultado)
    };
  }
  if (reporte === 'balanceGeneral') {
    return {
      activos: centavos(datos?.activos ?? totales.activos),
      pasivos: centavos(datos?.pasivos ?? totales.pasivos),
      patrimonio: centavos(datos?.patrimonio ?? totales.patrimonio),
      resultadoAcumulado: centavos(datos?.resultadoAcumulado ?? totales.resultadoAcumulado)
    };
  }
  if (reporte === 'movimientos') {
    const filas = filasMovimientos(datos);
    return {
      debitos: sumarCentavos(filas.map((fila) => fila.Débito)),
      creditos: sumarCentavos(filas.map((fila) => fila.Crédito))
    };
  }
  return {
    saldoInicial: centavos(totales.saldoInicial),
    debitos: centavos(totales.debitos),
    creditos: centavos(totales.creditos),
    saldoFinal: centavos(totales.saldoFinal)
  };
}

function etiquetaPeriodo(periodo) {
  if (periodo && typeof periodo === 'object') {
    return texto(periodo.nombre ?? periodo.name ?? periodo.periodo ?? periodo.id);
  }
  return texto(periodo);
}

export function construirModeloExportacion(reporte, periodo, datos = {}) {
  const nombreReporte = texto(reporte);
  const advertencias = [];
  const validoCatalogo = REPORTES_EXPORTABLES.includes(nombreReporte);
  if (!validoCatalogo) advertencias.push('El reporte seleccionado no es exportable.');

  let filas = [];
  if (nombreReporte === 'movimientos') filas = filasMovimientos(datos);
  else if (nombreReporte === 'libroMayor') filas = filasLibroMayor(datos);
  else if (nombreReporte === 'balanceComprobacion') filas = filasComprobacion(datos);
  else if (nombreReporte === 'estadoResultados') filas = filasResultados(datos);
  else if (nombreReporte === 'balanceGeneral') filas = filasBalance(datos);

  const totales = totalesReporte(nombreReporte, datos);
  const vacio = filas.length === 0;
  let valido = validoCatalogo && datos?.valido !== false;
  if (nombreReporte === 'balanceComprobacion'
    && centavos(totales.totalDeudor) !== centavos(totales.totalAcreedor)) valido = false;
  if (!valido) advertencias.push('El reporte no es válido y no se puede exportar.');
  if (vacio) advertencias.push('Sin movimientos');

  const ahora = new Date().toISOString();
  return {
    empresa: NOMBRE_EMPRESA,
    reporte: nombreReporte,
    etiqueta: ETIQUETAS_REPORTES[nombreReporte] ?? nombreReporte,
    periodo: etiquetaPeriodo(periodo),
    fechaGeneracion: ahora,
    fechaGeneracionVisible: formatearFechaHora(ahora),
    columnas: COLUMNAS_REPORTES[nombreReporte] ?? [],
    filas,
    totales,
    vacio,
    valido,
    advertencias
  };
}

function escaparTexto(valor) {
  return texto(valor)
    .replace(/[áàäâã]/gi, 'a')
    .replace(/[éèëê]/gi, 'e')
    .replace(/[íìïî]/gi, 'i')
    .replace(/[óòöôõ]/gi, 'o')
    .replace(/[úùüû]/gi, 'u')
    .replace(/[ñ]/gi, 'n')
    .replace(/[\\()]/g, '\\$&');
}

function contenidoModelo(modelo) {
  const lineas = [
    modelo.empresa,
    `${modelo.etiqueta} · ${modelo.periodo}`,
    `Generado: ${modelo.fechaGeneracionVisible}`,
    '',
    modelo.columnas.join(' | '),
    ...modelo.filas.map((fila) => modelo.columnas.map((columna) => (
      typeof fila[columna] === 'number' ? formatearCLP(fila[columna]) : texto(fila[columna])
    )).join(' | ')),
    '',
    modelo.vacio ? 'Sin movimientos' : '',
    `Totales: ${Object.entries(modelo.totales).map(([clave, valor]) => `${etiquetaTotal(clave)}: ${formatearCLP(valor)}`).join(' · ')}`
  ];
  return lineas.filter((linea, indice) => linea !== '' || indice > 3).join('\n');
}

function construirPdf(modelo) {
  const contenido = contenidoModelo(modelo);
  const flujo = `BT /F1 10 Tf 40 800 Td 13 TL\n${contenido
    .split('\n')
    .map((linea) => `(${escaparTexto(linea)}) Tj T*`)
    .join('\n')}\nET`;
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${flujo.length} >>\nstream\n${flujo}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  ];
  let pdf = '%PDF-1.4\n';
  const desplazamientos = [];
  objetos.forEach((objeto, indice) => {
    desplazamientos.push(pdf.length);
    pdf += `${indice + 1} 0 obj\n${objeto}\nendobj\n`;
  });
  const inicioXref = pdf.length;
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  for (const desplazamiento of desplazamientos) {
    pdf += `${String(desplazamiento).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${inicioXref}\n%%EOF`;
  return pdf;
}

function escaparXml(valor) {
  return texto(valor)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function celdaXml(valor) {
  const tipo = typeof valor === 'number' ? 'Number' : 'String';
  return `<Cell><Data ss:Type="${tipo}">${escaparXml(valor)}</Data></Cell>`;
}

function construirExcel(modelo) {
  const filas = [
    [modelo.empresa],
    [`${modelo.etiqueta} · ${modelo.periodo}`],
    [`Generado: ${modelo.fechaGeneracionVisible}`],
    [],
    modelo.columnas,
    ...modelo.filas.map((fila) => modelo.columnas.map((columna) => fila[columna] ?? '')),
    [],
    [modelo.vacio ? 'Sin movimientos' : ''],
    ...Object.entries(modelo.totales).map(([clave, valor]) => [etiquetaTotal(clave), valor])
  ];
  const cuerpo = filas.map((fila) => `<Row>${fila.map(celdaXml).join('')}</Row>`).join('');
  return `<?xml version="1.0"?>\n<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="${escaparXml(modelo.etiqueta.slice(0, 31))}"><Table>${cuerpo}</Table></Worksheet></Workbook>`;
}

export function descargarArchivo(blob, nombre) {
  if (typeof globalThis.document === 'undefined' || typeof globalThis.URL?.createObjectURL !== 'function') return null;
  const enlace = globalThis.document.createElement('a');
  const url = globalThis.URL.createObjectURL(blob);
  enlace.href = url;
  enlace.download = nombre;
  enlace.style.display = 'none';
  globalThis.document.body.appendChild(enlace);
  enlace.click();
  globalThis.document.body.removeChild(enlace);
  globalThis.URL.revokeObjectURL(url);
  return nombre;
}

export function nombreArchivo(modelo = {}, extension = 'pdf') {
  const empresa = NOMBRE_EMPRESA.replace(/\s+/g, '-').replace(/[^A-Za-z0-9-]/g, '');
  const reporte = texto(modelo.reporte).replace(/[^A-Za-z0-9]/g, '') || 'reporte';
  const periodo = texto(modelo.periodo).replace(/[^A-Za-z0-9-]/g, '') || 'sin-periodo';
  const extensionNormalizada = texto(extension).replace(/^\./, '') || 'pdf';
  return `${empresa}_${reporte}_${periodo}.${extensionNormalizada}`;
}

export function exportarPDF(modelo) {
  if (!modelo || modelo.valido === false) return null;
  const blob = new Blob([construirPdf(modelo)], { type: 'application/pdf' });
  return descargarArchivo(blob, nombreArchivo(modelo, 'pdf'));
}

export function exportarExcel(modelo) {
  if (!modelo || modelo.valido === false) return null;
  const blob = new Blob([construirExcel(modelo)], { type: 'application/vnd.ms-excel' });
  return descargarArchivo(blob, nombreArchivo(modelo, 'xls'));
}
