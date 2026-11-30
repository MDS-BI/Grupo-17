import { formatearCLP } from './dinero.js';
import { fechaHoyISO } from './fechas.js';
import { NOMBRE_EMPRESA } from '../module-config.js';

function texto(valor) {
  return String(valor ?? '').trim();
}

function escapar(valor) {
  const contenido = texto(valor);
  return /[",\n\r]/.test(contenido) ? `"${contenido.replace(/"/g, '""')}"` : contenido;
}

function columnasDe(datos) {
  const columnas = [];
  (datos || []).forEach((fila) => {
    if (!fila || typeof fila !== 'object' || Array.isArray(fila)) return;
    Object.keys(fila).forEach((clave) => {
      if (!columnas.includes(clave)) columnas.push(clave);
    });
  });
  return columnas;
}

function valorParaArchivo(valor) {
  if (typeof valor === 'number' && Number.isInteger(valor)) return formatearCLP(valor);
  return texto(valor);
}

function descargar(contenido, nombreArchivo, tipo) {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return nombreArchivo;
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return nombreArchivo;
  const enlace = document.createElement('a');
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  enlace.href = url;
  enlace.download = nombreArchivo;
  enlace.style.display = 'none';
  if (document.body && document.body.appendChild) document.body.appendChild(enlace);
  if (typeof enlace.click === 'function') enlace.click();
  if (typeof enlace.remove === 'function') enlace.remove();
  else if (document.body && document.body.removeChild) document.body.removeChild(enlace);
  if (typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
  return nombreArchivo;
}

export function construirContenidoCSV(datos = []) {
  if (!(datos || []).length) return '';
  if (Array.isArray(datos[0])) {
    return datos.map((fila) => (fila || []).map(escapar).join(',')).join('\r\n');
  }
  const columnas = columnasDe(datos);
  const encabezado = columnas.map(escapar).join(',');
  const filas = datos.map((fila) => columnas.map((columna) => escapar(fila?.[columna])).join(','));
  return [encabezado, ...filas].join('\r\n');
}

export function exportarPDF(datos = [], nombreArchivo = 'reporte.pdf') {
  const nombre = texto(nombreArchivo) || 'reporte.pdf';
  const encabezado = [NOMBRE_EMPRESA, `Fecha de generación: ${fechaHoyISO()}`, ''];
  const filas = (datos || []).map((fila) => {
    if (Array.isArray(fila)) return fila.map(valorParaArchivo).join(' | ');
    return Object.entries(fila || {}).map(([clave, valor]) => `${clave}: ${valorParaArchivo(valor)}`).join(' | ');
  });
  return descargar([...encabezado, ...filas].join('\n'), nombre, 'application/pdf');
}

export function exportarExcel(datos = [], nombreArchivo = 'reporte.csv') {
  const nombre = texto(nombreArchivo) || 'reporte.csv';
  return descargar(construirContenidoCSV(datos), nombre, 'text/csv;charset=utf-8');
}
