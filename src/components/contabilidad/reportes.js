import { formatearCambios } from '../../contabilidad/auditoria.js';
import { obtenerColumnasTabla } from '../../contabilidad/interfaz-config.js';
import { puedeEjecutar } from '../../contabilidad/permisos.js';
import { renderFiltrosMovimientos } from '../filtros.js';
import { renderTabla } from '../tabla.js';
import { escapeHtml, formatearCentavos, renderBoton } from '../utiles.js';

const REPORTES = [
  { id: 'libroMayor', etiqueta: 'Libro Mayor' },
  { id: 'balanceComprobacion', etiqueta: 'Balance de Comprobación' },
  { id: 'estadoResultados', etiqueta: 'Estado de Resultados' },
  { id: 'balanceGeneral', etiqueta: 'Balance General' },
  { id: 'movimientos', etiqueta: 'Movimientos por Periodo' }
];

const COLUMNAS_MOVIMIENTOS = [
  { clave: 'fecha', etiqueta: 'Fecha', visible: true, ordenable: true, tipo: 'fecha' },
  { clave: 'concepto', etiqueta: 'Concepto', visible: true, ordenable: true, tipo: 'texto' },
  { clave: 'cuenta', etiqueta: 'Cuenta', visible: true, ordenable: true, tipo: 'texto' },
  { clave: 'debito', etiqueta: 'Débito (CLP)', visible: true, ordenable: true, tipo: 'centavos' },
  { clave: 'credito', etiqueta: 'Crédito (CLP)', visible: true, ordenable: true, tipo: 'centavos' }
];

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
  const numero = Number(String(valor ?? '').replace(/[^\d-]/g, ''));
  return Number.isFinite(numero) ? Math.trunc(numero) : 0;
}

function anchoDe(estado, filtros) {
  return texto(filtros.ancho ?? estado.ancho) === 'movil' ? 'movil' : 'escritorio';
}

function nombreCuenta(registro) {
  const nombre = `${texto(registro?.codigo ?? registro?.code)} ${texto(registro?.nombre ?? registro?.name)}`.trim();
  return nombre || texto(registro?.cuenta) || 'Cuenta sin nombre';
}

function reporteActivo(estado, filtros) {
  const id = texto(filtros.reporte ?? estado.reporteActivo);
  const reportes = objeto(estado.reportes);
  if (id && reportes[id]) return { id, datos: objeto(reportes[id]) };
  const encontrado = REPORTES.find((reporte) => reportes[reporte.id]);
  if (encontrado) return { id: encontrado.id, datos: objeto(reportes[encontrado.id]) };
  return { id: 'libroMayor', datos: objeto(estado.reporte ?? estado) };
}

function filasDeReporte(datos, idReporte) {
  let origen = datos.filas ?? datos.saldos ?? datos.detalle ?? datos.cuentas ?? datos.movimientos ?? [];
  if (origen && typeof origen === 'object' && !Array.isArray(origen)) origen = Object.values(origen);
  return lista(origen).map((registro) => {
    const debitos = centavosDe(registro?.debitos ?? registro?.debito ?? registro?.debit ?? 0);
    const creditos = centavosDe(registro?.creditos ?? registro?.credito ?? registro?.credit ?? 0);
    const saldo = registro?.saldo !== undefined
      ? centavosDe(registro.saldo)
      : centavosDe(registro?.saldoFinal ?? registro?.importe ?? 0);
    return {
      cuenta: nombreCuenta(registro),
      fecha: texto(registro?.fecha ?? registro?.date),
      concepto: texto(registro?.concepto ?? registro?.concept ?? registro?.glosa),
      debitos,
      creditos,
      debito: debitos,
      credito: creditos,
      saldo,
      tipo: texto(registro?.tipo),
      saldoDeudor: centavosDe(registro?.saldoDeudor ?? 0),
      saldoAcreedor: centavosDe(registro?.saldoAcreedor ?? 0)
    };
  });
}

function totalesDe(datos) {
  const totales = objeto(datos.totales);
  const candidatos = Object.entries(totales);
  if (!candidatos.length) {
    candidatos.push(
      ['débitos', datos.totalDeudor ?? datos.totalDebito ?? 0],
      ['créditos', datos.totalAcreedor ?? datos.totalCredito ?? 0],
      ['resultado', datos.resultado ?? 0]
    );
  }
  return candidatos.map(([clave, valor]) => ({
    etiqueta: clave.replace(/([A-Z])/g, ' $1').replace(/^./, (letra) => letra.toUpperCase()),
    centavos: centavosDe(valor)
  }));
}

function renderTotales(totales) {
  const botones = totales.map((total, indice) => `<button type="button" class="btn-total" data-detalle-total="${indice}" aria-expanded="false">${escapeHtml(total.etiqueta)}: ${escapeHtml(formatearCentavos(total.centavos))}</button>`).join('');
  const desglose = lista(totales).flatMap((total, indice) => lista(total.detalle).map((item) => ({
    total: indice,
    origen: texto(item?.origen ?? total.etiqueta),
    referencia: texto(item?.referencia ?? item?.cuenta ?? item?.codigo),
    importe: centavosDe(item?.importe ?? item?.monto ?? 0)
  })));
  const filas = desglose.map((item) => `<tr data-total-fila="${item.total}"><td>${escapeHtml(item.origen)}</td><td>${escapeHtml(item.referencia)}</td><td>${escapeHtml(formatearCentavos(item.importe))}</td></tr>`).join('');

  return `<section class="totales-reporte" data-totales-reporte>
  <h2>Totales del reporte</h2>
  <div class="lista-totales">${botones || '<p>No hay totales para mostrar.</p>'}</div>
  <section class="detalle-totales" data-detalle-totales hidden>
    <div class="cabecera-detalle">
      <h3>Desglose de totales</h3>
      <button type="button" class="btn btn-accion btn-secundario" data-cerrar-detalle>Cerrar desglose</button>
    </div>
    <table class="tabla-datos"><thead><tr><th scope="col">Origen</th><th scope="col">Referencia</th><th scope="col">Importe (CLP)</th></tr></thead><tbody data-detalle-filas>${filas || '<tr class="fila-vacia"><td colspan="3">Sin registros en el desglose.</td></tr>'}</tbody></table>
  </section>
</section>`;
}

function pestañas(activo) {
  return REPORTES.map((reporte) => `<button type="button" class="btn-pestana${reporte.id === activo ? ' activa' : ''}" data-reporte="${escapeHtml(reporte.id)}"${reporte.id === activo ? ' aria-current="page"' : ''}>${escapeHtml(reporte.etiqueta)}</button>`).join('');
}

function eventosAuditoria(estado) {
  const origen = lista(estado.auditoria ?? estado.eventosAuditoria);
  return origen.map((evento) => ({
    ...evento,
    id: texto(evento?.id),
    fecha: texto(evento?.fechaHora ?? evento?.fecha),
    accion: texto(evento?.accion),
    movimiento: texto(evento?.numero ?? evento?.movimientoId),
    usuario: texto(evento?.usuarioNombre),
    rol: texto(evento?.rolNombre),
    cambios: formatearCambios(evento).join('; ') || 'Sin cambios registrados'
  }));
}

export function renderVistaReportes(estado = {}, filtros = {}) {
  const parametros = objeto(estado);
  const criterios = objeto(filtros);
  const sesion = parametros.sesion || null;
  const ancho = anchoDe(parametros, criterios);
  const seleccion = reporteActivo(parametros, criterios);
  const filas = filasDeReporte(seleccion.datos, seleccion.id);
  const columnas = seleccion.id === 'movimientos'
    ? COLUMNAS_MOVIMIENTOS
    : obtenerColumnasTabla('reportes', ancho);
  const totales = totalesDe(seleccion.datos);
  const puedeExportar = !sesion || puedeEjecutar('exportarPDF', sesion, 'reportes');
  const advertencias = lista(seleccion.datos.advertencias ?? seleccion.datos.errores);
  const puedeVerAuditoria = Boolean(sesion && puedeEjecutar('verAuditoria', sesion, 'reportes'));
  const botonesExportacion = puedeExportar
    ? `<div class="acciones-exportacion">
      ${renderBoton({ id: 'btn-exportar-pdf', texto: 'Exportar PDF', accion: 'exportarPDF', variante: 'primario' })}
      ${renderBoton({ id: 'btn-exportar-excel', texto: 'Exportar Excel', accion: 'exportarExcel', variante: 'secundario' })}
    </div>`
    : '';
  const advertencia = advertencias.length
    ? `<p class="advertencia-reporte" data-advertencia-reporte role="alert">${escapeHtml(advertencias.join(' '))}</p>`
    : `<p class="advertencia-reporte" data-advertencia-reporte role="alert" hidden></p>`;

  return `<section id="vista-reportes" class="vista vista-reportes" data-vista="reportes">
  <header class="cabecera-vista">
    <h1>Reportes financieros</h1>
    <p>Consulte estados financieros por periodo y exporte la información con el mismo modelo de pantalla.</p>
  </header>
  ${renderFiltrosMovimientos(criterios)}
  <nav class="pestanas-reportes" data-reportes-tabs aria-label="Tipos de reporte">${pestañas(seleccion.id)}</nav>
  ${botonesExportacion}
  ${advertencia}
  <div data-tabla-reporte>
    ${renderTabla({
      idTabla: 'tabla-reportes',
      titulo: REPORTES.find((reporte) => reporte.id === seleccion.id)?.etiqueta ?? 'Reporte financiero',
      columnas,
      filas,
      ancho,
      vacio: 'No hay movimientos ni saldos para el reporte seleccionado.'
    })}
  </div>
  <p class="estado-vacio" data-estado-vacio-reporte${filas.length ? ' hidden' : ''} role="status">No hay movimientos ni saldos para el reporte seleccionado.</p>
  ${renderTotales(totales.map((total) => ({ ...total, detalle: seleccion.datos.desglose ?? [] })))}
  ${puedeVerAuditoria ? `<section class="auditoria-consolidada" data-auditoria-consolidada>
    <h2>Historial de actividad</h2>
    ${renderTabla({
      idTabla: 'tabla-auditoria-reportes',
      titulo: 'Eventos de auditoría',
      tipo: 'auditoria',
      columnas: obtenerColumnasTabla('auditoria', ancho),
      filas: eventosAuditoria(parametros),
      ancho,
      vacio: 'No hay eventos de auditoría registrados.'
    })}
  </section>` : ''}
</section>`;
}
