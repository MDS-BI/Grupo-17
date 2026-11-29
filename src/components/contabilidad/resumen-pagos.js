import { formatearCLP } from '../../contabilidad/dinero.js';
import { fechaHoyISO } from '../../contabilidad/fechas.js';
import { formatearResumen, resumirPagos } from '../../contabilidad/resumen-pagos.js';
import { alertasDeVencimientos, formatearAlerta, resumirAlertas } from '../../contabilidad/alertas-vencimientos.js';

const ESTADOS = Object.freeze([
  { clave: 'pendiente', etiqueta: 'Pendientes' },
  { clave: 'pagado', etiqueta: 'Pagados' },
  { clave: 'vencido', etiqueta: 'Vencidos' }
]);

export function renderizarResumenPagos(pagos, sesion, fechaActual = fechaHoyISO()) {
  if (typeof document === 'undefined') return null;
  const contenedor = document.querySelector('[data-resumen-pagos]');
  if (!contenedor) return null;
  const resumen = formatearResumen(resumirPagos(pagos, fechaActual));
  const rejilla = contenedor.querySelector('.rejilla-resumen-pagos') || document.createElement('div');
  rejilla.className = 'rejilla-resumen-pagos';
  rejilla.replaceChildren();

  for (const estado of ESTADOS) {
    const grupo = resumen[estado.clave] ?? { cantidad: 0, totalCentavos: 0, total: formatearCLP(0) };
    const tarjeta = document.createElement('article');
    tarjeta.className = 'tarjeta indicador tarjeta-resumen-pago';
    tarjeta.dataset.estado = estado.clave;
    tarjeta.dataset.totalCentavos = String(grupo.totalCentavos ?? 0);

    const etiqueta = document.createElement('p');
    etiqueta.className = 'etiqueta-indicador';
    etiqueta.textContent = estado.etiqueta;
    const valor = document.createElement('p');
    valor.className = 'valor-indicador';
    valor.textContent = grupo.total;
    const detalle = document.createElement('p');
    detalle.className = 'detalle-indicador';
    detalle.textContent = `${grupo.cantidad} ${grupo.cantidad === 1 ? 'registro' : 'registros'}`;

    tarjeta.append(etiqueta, valor, detalle);
    rejilla.append(tarjeta);
  }

  if (!rejilla.parentNode) contenedor.append(rejilla);
  contenedor.dataset.rol = String(sesion?.rolId ?? '');
  contenedor.dataset.fechaReferencia = fechaHoyISO(fechaActual);
  return contenedor;
}

export function renderizarAlertas(pagos, sesion, fechaActual = fechaHoyISO()) {
  if (typeof document === 'undefined') return null;
  const general = document.querySelector('[data-alertas-tesorero]');
  const contenedores = {
    vencidos: document.querySelector('[data-alerta-vencidos]'),
    semanal: document.querySelector('[data-alerta-semanal]'),
    sinAlertas: document.querySelector('[data-sin-alertas]')
  };
  if (!general && !Object.values(contenedores).some(Boolean)) return null;

  const resumen = resumirAlertas(alertasDeVencimientos(pagos, fechaActual));
  const aplicar = (contenedor, grupo) => {
    if (!contenedor) return;
    const cantidad = Number(grupo?.cantidad ?? 0);
    contenedor.textContent = cantidad > 0 ? formatearAlerta(grupo) : '';
    contenedor.hidden = cantidad === 0;
    contenedor.dataset.cantidad = String(cantidad);
    contenedor.dataset.totalCentavos = String(grupo?.totalCentavos ?? 0);
  };

  aplicar(contenedores.vencidos, resumen.vencidos);
  aplicar(contenedores.semanal, resumen.venceEstaSemana);

  if (contenedores.sinAlertas) {
    const cantidad = Number(resumen.vencidos.cantidad ?? 0) + Number(resumen.venceEstaSemana.cantidad ?? 0);
    contenedores.sinAlertas.hidden = cantidad > 0;
    contenedores.sinAlertas.textContent = 'No hay vencimientos próximos.';
  }
  if (general) {
    general.dataset.rol = String(sesion?.rolId ?? '');
    general.dataset.fechaReferencia = fechaHoyISO(fechaActual);
  }
  return general || contenedores.vencidos || contenedores.semanal || contenedores.sinAlertas;
}
