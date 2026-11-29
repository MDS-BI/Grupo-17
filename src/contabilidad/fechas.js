const FORMATO_FECHA = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC'
});

const FORMATO_CORTO = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit',
  month: 'short',
  timeZone: 'UTC'
});

export const meses = Object.freeze([
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre'
]);

export function validarFechaISO(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const [anio, mes, dia] = valor.split('-').map(Number);
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return false;
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return fecha.getUTCFullYear() === anio
    && fecha.getUTCMonth() === mes - 1
    && fecha.getUTCDate() === dia;
}

export function esFechaValida(valor) {
  return validarFechaISO(valor);
}

export function fechaHoyISO(fecha = new Date()) {
  if (typeof fecha === 'string') return validarFechaISO(fecha) ? fecha : '';
  if (fecha === null || fecha === undefined) return '';
  const fechaBase = fecha instanceof Date ? fecha : new Date(fecha);
  if (Number.isNaN(fechaBase.getTime())) return '';
  return fechaBase.toISOString().slice(0, 10);
}

export function compararFechas(a, b) {
  if (a === b) return 0;
  const textoA = fechaHoyISO(a) || String(a ?? '');
  const textoB = fechaHoyISO(b) || String(b ?? '');
  if (textoA === textoB) return 0;
  return textoA < textoB ? -1 : 1;
}

export function esFechaMenor(a, b) {
  return compararFechas(a, b) < 0;
}

export function esFechaMayor(a, b) {
  return compararFechas(a, b) > 0;
}

function fechaDesdeISO(valor) {
  if (!validarFechaISO(valor)) return null;
  const [anio, mes, dia] = valor.split('-').map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia));
}

export function formatearFecha(valor) {
  const fecha = fechaDesdeISO(valor);
  return fecha ? FORMATO_FECHA.format(fecha) : '';
}

export function formatearFechaCorta(valor) {
  const fecha = fechaDesdeISO(valor);
  return fecha ? FORMATO_CORTO.format(fecha).replace('-', ' ') : '';
}

function limitesPeriodo(periodo) {
  if (!periodo) return { inicio: '', fin: '' };
  return {
    inicio: periodo.fechaInicio ?? periodo.startDate ?? periodo.inicio ?? '',
    fin: periodo.fechaFin ?? periodo.endDate ?? periodo.fin ?? ''
  };
}

export function periodoContieneFecha(periodo, fecha) {
  const { inicio, fin } = limitesPeriodo(periodo);
  if (!validarFechaISO(inicio) || !validarFechaISO(fin) || !validarFechaISO(fecha)) return false;
  return compararFechas(inicio, fecha) <= 0 && compararFechas(fecha, fin) <= 0;
}

export function haySolapamiento(periodoA, periodoB) {
  const primero = limitesPeriodo(periodoA);
  const segundo = limitesPeriodo(periodoB);
  if (!validarFechaISO(primero.inicio) || !validarFechaISO(primero.fin)) return false;
  if (!validarFechaISO(segundo.inicio) || !validarFechaISO(segundo.fin)) return false;
  return compararFechas(primero.inicio, segundo.fin) <= 0
    && compararFechas(segundo.inicio, primero.fin) <= 0;
}
