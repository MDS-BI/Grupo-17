function partesFecha(valor) {
  if (valor instanceof Date) {
    if (Number.isNaN(valor.getTime())) return null;
    return valor.toISOString().slice(0, 10);
  }
  const texto = String(valor ?? '').trim();
  if (!texto) return null;
  const fecha = texto.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return null;
  const anio = Number(fecha.slice(0, 4));
  const mes = Number(fecha.slice(5, 7));
  const dia = Number(fecha.slice(8, 10));
  const prueba = new Date(Date.UTC(anio, mes - 1, dia));
  if (prueba.getUTCFullYear() !== anio || prueba.getUTCMonth() !== mes - 1 || prueba.getUTCDate() !== dia) {
    return null;
  }
  return fecha;
}

function horaFecha(valor) {
  const texto = String(valor ?? '');
  const coincide = texto.match(/T(\d{2}):(\d{2})/);
  return coincide ? `${coincide[1]}:${coincide[2]}` : '00:00';
}

export function formatearFecha(iso) {
  const fecha = partesFecha(iso);
  if (!fecha) return '';
  return `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}/${fecha.slice(0, 4)}`;
}

export function formatearFechaHora(iso) {
  const fecha = formatearFecha(iso);
  if (!fecha) return '';
  return `${fecha} ${horaFecha(iso)}`;
}

export function convertirFechaVisible(valor) {
  const texto = String(valor ?? '').trim();
  const visible = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (visible) {
    const fecha = `${visible[3]}-${visible[2]}-${visible[1]}`;
    return partesFecha(fecha) ? fecha : '';
  }
  return partesFecha(texto) ?? '';
}

export function esFechaValida(iso) {
  return partesFecha(iso) !== null;
}

export function compararFechas(primera, segunda) {
  const a = partesFecha(primera);
  const b = partesFecha(segunda);
  if (!a || !b) return 0;
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

export function fechaHoyISO() {
  return new Date().toISOString().slice(0, 10);
}

export function inicioMes(iso, fechaActual = fechaHoyISO()) {
  const fecha = partesFecha(iso) ?? partesFecha(fechaActual) ?? fechaHoyISO();
  return `${fecha.slice(0, 7)}-01`;
}

export function finMes(iso, fechaActual = fechaHoyISO()) {
  const fecha = partesFecha(iso) ?? partesFecha(fechaActual) ?? fechaHoyISO();
  const anio = Number(fecha.slice(0, 4));
  const mes = Number(fecha.slice(5, 7));
  const ultimo = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  return `${fecha.slice(0, 7)}-${String(ultimo).padStart(2, '0')}`;
}

export function sumarDias(iso, dias) {
  const fecha = partesFecha(iso);
  if (!fecha) return '';
  const base = new Date(`${fecha}T00:00:00.000Z`);
  base.setUTCDate(base.getUTCDate() + Number(dias ?? 0));
  return base.toISOString().slice(0, 10);
}

export function inicioSemanaLunes(iso, fechaActual = fechaHoyISO()) {
  const fecha = partesFecha(iso) ?? partesFecha(fechaActual) ?? fechaHoyISO();
  const base = new Date(`${fecha}T00:00:00.000Z`);
  const diaSemana = base.getUTCDay() || 7;
  base.setUTCDate(base.getUTCDate() - (diaSemana - 1));
  return base.toISOString().slice(0, 10);
}

export function finSemanaDomingo(iso, fechaActual = fechaHoyISO()) {
  return sumarDias(inicioSemanaLunes(iso, fechaActual), 6);
}
