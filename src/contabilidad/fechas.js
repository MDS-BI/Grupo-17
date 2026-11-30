export function fechaHoyISO() {
  return new Date().toISOString().slice(0, 10);
}

export function esFechaISO(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00.000Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

export function compararFechas(primera, segunda) {
  if (primera === segunda) return 0;
  return primera < segunda ? -1 : 1;
}

export function formatearFecha(iso, opciones = { dia: '2-digit', mes: '2-digit', anio: 'numeric' }) {
  if (!esFechaISO(iso)) return '';
  const [anio, mes, dia] = iso.split('-');
  if (opciones.soloMes) return `${mes}/${anio}`;
  return `${dia}/${mes}/${anio}`;
}

export function sumarDias(iso, dias) {
  const fecha = new Date(`${iso}T00:00:00.000Z`);
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

export function inicioSemanaLunes(iso) {
  const fecha = new Date(`${iso}T00:00:00.000Z`);
  const diaSemana = fecha.getUTCDay();
  const desplazamiento = diaSemana === 0 ? -6 : 1 - diaSemana;
  return sumarDias(iso, desplazamiento);
}

export function finSemanaDomingo(iso) {
  return sumarDias(inicioSemanaLunes(iso), 6);
}

export function estaEnRango(fecha, desde, hasta) {
  return (!desde || fecha >= desde) && (!hasta || fecha <= hasta);
}
