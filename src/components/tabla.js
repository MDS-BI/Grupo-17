import { esFechaISO, formatearFecha } from '../contabilidad/fechas.js';
import { obtenerAccionesParaFila } from '../contabilidad/acciones-tabla.js';
import { obtenerColumnasTabla } from '../contabilidad/interfaz-config.js';
import { escapeHtml, renderBoton, renderEtiquetaEstado, formatearCentavos } from './utiles.js';

const ETIQUETAS_ACCION = new Map([
  ['editar', 'Editar'],
  ['eliminar', 'Eliminar'],
  ['cambiarEstado', 'Cambiar estado'],
  ['cerrar', 'Cerrar'],
  ['ver', 'Ver'],
  ['verHistorial', 'Ver historial'],
  ['verAuditoria', 'Ver auditoría'],
  ['exportarPDF', 'Exportar PDF'],
  ['exportarExcel', 'Exportar Excel']
]);

const TIPO_COLUMNAS = new Map([
  ['cuenta', 'cuentas'],
  ['asiento', 'asientos'],
  ['pago', 'pagos'],
  ['periodo', 'periodos'],
  ['reporte', 'reportes'],
  ['auditoria', 'auditoria']
]);

function texto(valor) {
  return String(valor ?? '').trim();
}

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function normalizarColumnas(columnas) {
  return lista(columnas)
    .filter((columna) => columna && columna.visible !== false && texto(columna.clave))
    .map((columna) => (typeof columna === 'string'
      ? { clave: columna, etiqueta: columna.charAt(0).toUpperCase() + columna.slice(1) }
      : { ...columna, etiqueta: columna.etiqueta ?? columna.clave }));
}

function columnasDe(config) {
  if (config.columnas) return normalizarColumnas(config.columnas);
  const tipoColumnas = TIPO_COLUMNAS.get(texto(config.tipo)) || texto(config.tipo) || 'asientos';
  return normalizarColumnas(obtenerColumnasTabla(tipoColumnas, config.ancho));
}

function valorDe(fila, clave) {
  if (fila && Object.prototype.hasOwnProperty.call(fila, clave)) return fila[clave];
  return '';
}

function celdaDe(valor, columna) {
  if (columna.tipo === 'acciones' || columna.clave === 'acciones') return String(valor ?? '');
  if (columna.tipo === 'estado') return renderEtiquetaEstado(valor);
  if (columna.tipo === 'centavos') return formatearCentavos(valor);
  if (columna.tipo === 'fecha' && esFechaISO(texto(valor))) return formatearFecha(texto(valor));
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
  return escapeHtml(valor);
}

function atributosFila(fila) {
  const partes = [];
  if (fila?.id !== undefined && fila?.id !== null) partes.push(` data-id="${escapeHtml(fila.id)}"`);
  if (fila?.numero !== undefined && fila?.numero !== null) partes.push(` data-numero="${escapeHtml(fila.numero)}"`);
  if (fila?.atributos && typeof fila.atributos === 'object') {
    Object.entries(fila.atributos).forEach(([clave, valor]) => {
      if (valor !== undefined && valor !== null && valor !== false) {
        partes.push(` ${clave}="${escapeHtml(valor)}"`);
      }
    });
  }
  return partes.join('');
}

export function renderAccionesFila(acciones = [], fila = {}) {
  const botones = lista(acciones).map((item) => {
    const accion = typeof item === 'string' ? { accion: item } : (item || {});
    const nombre = texto(accion.accion ?? accion.nombre);
    const etiqueta = texto(accion.etiqueta) || ETIQUETAS_ACCION.get(nombre) || nombre || 'Acción';
    const variante = texto(accion.variante)
      || (['eliminar', 'anular'].includes(nombre) ? 'peligro' : 'secundario');
    const datos = {
      id: fila?.id ?? fila?.numero ?? fila?.codigo ?? '',
      ...(accion.datos && typeof accion.datos === 'object' ? accion.datos : {})
    };

    return renderBoton({
      texto: etiqueta,
      accion: nombre,
      variante,
      deshabilitado: accion.deshabilitada === true || accion.deshabilitado === true,
      titulo: accion.motivo ?? accion.titulo ?? '',
      datos
    });
  }).join('');

  return `<div class="acciones-tabla" data-acciones-tabla="true" role="group" aria-label="Acciones de fila">${botones || '<span class="sin-acciones">Sin acciones disponibles.</span>'}</div>`;
}

export function renderFila(config = {}) {
  const parametros = config || {};
  const columnas = normalizarColumnas(parametros.columnas);
  const fila = parametros.fila && typeof parametros.fila === 'object' ? parametros.fila : {};
  const conAcciones = columnas.some((columna) => columna.clave === 'acciones' || columna.tipo === 'acciones');
  let accionesHtml = '';

  if (conAcciones) {
    if (typeof parametros.acciones === 'string') accionesHtml = parametros.acciones;
    else {
      const acciones = lista(parametros.acciones).length
        ? lista(parametros.acciones)
        : (parametros.tipo
          ? obtenerAccionesParaFila(fila, parametros.tipo, parametros.sesion || null, {
            fechaActual: parametros.fechaActual,
            ...(parametros.opcionesAcciones && typeof parametros.opcionesAcciones === 'object'
              ? parametros.opcionesAcciones
              : {})
          })
          : []);
      accionesHtml = renderAccionesFila(acciones, fila);
    }
  }

  const celdas = columnas.map((columna) => {
    const valor = columna.clave === 'acciones'
      ? accionesHtml
      : celdaDe(valorDe(fila, columna.clave), columna);
    return `<td data-columna="${escapeHtml(columna.clave)}">${valor}</td>`;
  }).join('');

  return `<tr${atributosFila(fila)}>${celdas}</tr>`;
}

export function renderTabla(config = {}) {
  const parametros = config || {};
  const columnas = columnasDe(parametros);
  const filas = lista(parametros.filas ?? parametros.registros ?? parametros.datos);
  const orden = parametros.orden && typeof parametros.orden === 'object' ? parametros.orden : {};
  const ordenable = parametros.ordenable !== false;
  const cabeceras = columnas.map((columna) => {
    const puedeOrdenar = ordenable && columna.ordenable !== false && columna.tipo !== 'acciones';
    const sentido = orden.columna === columna.clave ? texto(orden.sentido) : '';
    const atributosOrden = puedeOrdenar ? ` data-ordenar="${escapeHtml(columna.clave)}"` : '';
    const ariaSort = sentido
      ? ` aria-sort="${sentido.toLowerCase() === 'desc' ? 'descending' : 'ascending'}"`
      : '';
    return `<th scope="col" data-columna="${escapeHtml(columna.clave)}"${atributosOrden}${ariaSort}>${escapeHtml(columna.etiqueta)}</th>`;
  }).join('');
  const cuerpo = filas.length
    ? filas.map((fila) => {
      let acciones = [];
      if (typeof parametros.accionesPorFila === 'function') acciones = parametros.accionesPorFila(fila);
      else if (Array.isArray(parametros.acciones)) acciones = parametros.acciones;
      else if (texto(parametros.tipo)) {
        acciones = obtenerAccionesParaFila(fila, texto(parametros.tipo), parametros.sesion || null, {
          fechaActual: parametros.fechaActual,
          ...(parametros.opcionesAcciones && typeof parametros.opcionesAcciones === 'object'
            ? parametros.opcionesAcciones
            : {})
        });
      }
      return renderFila({
        ...parametros,
        columnas,
        fila,
        acciones
      });
    }).join('')
    : `<tr class="fila-vacia"><td colspan="${Math.max(columnas.length, 1)}" role="status">${escapeHtml(parametros.vacio ?? 'No hay registros.')}</td></tr>`;
  const idTabla = texto(parametros.idTabla ?? parametros.id) || 'tabla-datos';
  const caption = parametros.titulo
    ? `<caption class="tabla-caption">${escapeHtml(parametros.titulo)}</caption>`
    : '';

  return `<div class="contenedor-tabla"${parametros.tipo ? ` data-tabla="${escapeHtml(parametros.tipo)}"` : ''}><table id="${escapeHtml(idTabla)}" class="tabla-datos">${caption}<thead><tr>${cabeceras}</tr></thead><tbody>${cuerpo}</tbody></table></div>`;
}
