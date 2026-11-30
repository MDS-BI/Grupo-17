import { obtenerAccionesParaFila } from '../../contabilidad/acciones-tabla.js';
import { compararFechas, fechaHoyISO } from '../../contabilidad/fechas.js';
import { sumarCentavos } from '../../contabilidad/dinero.js';
import { obtenerColumnasTabla } from '../../contabilidad/interfaz-config.js';
import { puedeEjecutar } from '../../contabilidad/permisos.js';
import { renderAlertasVencimientos } from '../alertas.js';
import { renderFiltrosMovimientos } from '../filtros.js';
import { renderFormularioPago } from '../formularios.js';
import { renderTabla } from '../tabla.js';
import { escapeHtml, formatearCentavos } from '../utiles.js';

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function objeto(valor) {
  return valor && typeof valor === 'object' ? valor : {};
}

function texto(valor) {
  return String(valor ?? '').trim();
}

function centavosDe(valor) {
  if (Number.isInteger(valor)) return valor;
  try {
    return aCentavosSeguro(valor);
  } catch {
    return 0;
  }
}

function aCentavosSeguro(valor) {
  if (typeof valor === 'number' && Number.isFinite(valor)) return Math.trunc(valor * 100);
  const numerico = Number(String(valor ?? '').replace(/[^\d-]/g, ''));
  return Number.isFinite(numerico) ? numerico : 0;
}

function anchoDe(estado, filtros) {
  return texto(filtros.ancho ?? estado.ancho) === 'movil' ? 'movil' : 'escritorio';
}

function estadoVisible(pago, fechaActual) {
  const estado = texto(pago?.status ?? pago?.estado);
  if (estado === 'anulado' || estado === 'pagado') return estado;
  const vencimiento = texto(pago?.fechaVencimiento ?? pago?.vencimiento);
  if (vencimiento && compararFechas(vencimiento, fechaActual) < 0) return 'vencido';
  return 'pendiente';
}

function entidadesIndice(entidades) {
  const mapa = new Map();
  lista(entidades).forEach((entidad) => {
    const clave = texto(entidad?.id ?? entidad?.entity_id ?? entidad?.entidadId);
    if (clave) mapa.set(clave, entidad);
  });
  return mapa;
}

function nombreEntidad(entidad, identificador) {
  return texto(entidad?.name ?? entidad?.nombre)
    || texto(entidad?.code ?? entidad?.codigo)
    || texto(identificador)
    || 'Tercero sin nombre';
}

function pagosDe(estado, fechaActual) {
  const indiceEntidades = entidadesIndice(estado.entidades);
  const origen = lista(estado.pagos ?? estado.registros ?? estado.resultados ?? estado.datos);
  return origen.map((pago) => {
    const identificador = texto(pago?.entity_id ?? pago?.entidadId);
    const entidad = indiceEntidades.get(identificador);
    return {
      ...pago,
      id: texto(pago?.id),
      numero: texto(pago?.numero ?? pago?.id),
      fecha: texto(pago?.date ?? pago?.fecha),
      vencimiento: texto(pago?.fechaVencimiento ?? pago?.vencimiento ?? pago?.fecha_vencimiento),
      tercero: nombreEntidad(entidad, identificador),
      tipo: texto(pago?.tipo),
      monto: centavosDe(pago?.amount ?? pago?.monto),
      estado: estadoVisible(pago, fechaActual),
      metodo: texto(pago?.method ?? pago?.metodo)
    };
  });
}

function resumenDe(estado, pagos) {
  const resumen = objeto(estado.resumenPagos ?? estado.resumen);
  const etiquetas = [
    { clave: 'pendiente', etiqueta: 'Pendientes' },
    { clave: 'vencido', etiqueta: 'Vencidos' },
    { clave: 'pagado', etiqueta: 'Pagados' }
  ];
  return etiquetas.map(({ clave, etiqueta }) => {
    const origen = resumen[clave];
    const cantidad = origen?.cantidad ?? pagos.filter((pago) => pago.estado === clave).length;
    const total = origen?.totalCentavos !== undefined
      ? centavosDe(origen.totalCentavos)
      : sumarCentavos(pagos.filter((pago) => pago.estado === clave).map((pago) => pago.monto));
    return { clave, etiqueta, cantidad, total };
  });
}

function renderTarjetasResumen(resumen) {
  return resumen.map((grupo) => `<article class="tarjeta-resumen tarjeta-${escapeHtml(grupo.clave)}" data-estado-pago="${escapeHtml(grupo.clave)}">
  <h2>${escapeHtml(grupo.etiqueta)}</h2>
  <p class="cantidad-resumen">${escapeHtml(grupo.cantidad)}</p>
  <p class="monto-resumen">${escapeHtml(formatearCentavos(grupo.total))}</p>
</article>`).join('');
}

export function renderVistaPagos(estado = {}, filtros = {}) {
  const parametros = objeto(estado);
  const criterios = objeto(filtros);
  const fechaActual = texto(criterios.fechaActual ?? parametros.fechaActual) || fechaHoyISO();
  const pagos = pagosDe(parametros, fechaActual);
  const resumen = resumenDe(parametros, pagos);
  const sesion = parametros.sesion || null;
  const ancho = anchoDe(parametros, criterios);
  const columnas = obtenerColumnasTabla('pagos', ancho);
  const puedeCrear = !sesion || puedeEjecutar('crear', sesion, 'pagos');
  const formulario = puedeCrear
    ? `<section class="panel-formulario">${renderFormularioPago(
      parametros.pagoEditar ?? {},
      parametros.entidades ?? [],
      parametros.periodos ?? []
    )}</section>`
    : '';
  const totalCentavos = sumarCentavos(pagos.map((pago) => pago.monto));

  return `<section id="vista-pagos" class="vista vista-pagos" data-vista="pagos">
  <header class="cabecera-vista">
    <h1>Pagos y cobros</h1>
    <p>Registre, consulte y deje constancia de pagos y cobros pendientes.</p>
  </header>
  <section class="resumen-pagos" aria-label="Resumen de pagos y cobros">
    ${renderTarjetasResumen(resumen)}
  </section>
  <section id="alertas-vencimientos-pagos" aria-label="Alertas de vencimiento">
    ${renderAlertasVencimientos(lista(parametros.alertas ?? parametros.alertasVencimientos))}
  </section>
  <div data-filtros-pagos>
    ${renderFiltrosMovimientos(criterios)}
  </div>
  ${formulario}
  <div data-listado-filtrado>
    ${renderTabla({
      idTabla: 'tabla-pagos',
      titulo: 'Pagos y cobros',
      tipo: 'pago',
      columnas,
      filas: pagos,
      sesion,
      ancho,
      fechaActual,
      vacio: 'No hay pagos ni cobros registrados.',
      accionesPorFila: (fila) => obtenerAccionesParaFila(fila, 'pago', sesion, { fechaActual })
    })}
  </div>
  <output id="pagos-total-resultados" class="total-resultados">${escapeHtml(`${pagos.length} registro(s) · ${formatearCentavos(totalCentavos)}`)}</output>
</section>`;
}
