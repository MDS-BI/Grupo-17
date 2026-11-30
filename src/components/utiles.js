import { formatearCLP } from '../contabilidad/dinero.js';
import { esFechaISO, formatearFecha } from '../contabilidad/fechas.js';

const ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

const ETIQUETAS_ESTADO = new Map([
  ['activa', 'Activa'],
  ['inactiva', 'Inactiva'],
  ['borrador', 'Borrador'],
  ['aprobado', 'Aprobado'],
  ['cancelado', 'Cancelado'],
  ['pendiente', 'Pendiente'],
  ['pagado', 'Pagado'],
  ['vencido', 'Vencido'],
  ['anulado', 'Anulado'],
  ['abierto', 'Abierto'],
  ['cerrado', 'Cerrado'],
  ['estasemana', 'Vence esta semana'],
  ['proximo', 'Próximo'],
  ['sinestado', 'Sin estado']
]);

const CLASE_ESTADO_PERMITIDA = /^[a-zA-Z][a-zA-Z0-9:_-]*$/;

function normalizar(valor) {
  return String(valor ?? '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function cuerpoEstado(valor) {
  return normalizar(valor).replace(/[^a-z0-9]+/g, '');
}

function nombreDato(clave) {
  const nombre = String(clave ?? '').trim();
  if (nombre.startsWith('data-')) return nombre;
  return `data-${nombre.replace(/([A-Z])/g, '-$1').replace(/_/g, '-').toLowerCase()}`;
}

function capitalizar(valor) {
  const texto = String(valor ?? '').trim();
  return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : '';
}

export function escapeHtml(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (caracter) => ESCAPES[caracter]);
}

export function atributos(objeto = {}) {
  if (!objeto || typeof objeto !== 'object') return '';
  return Object.entries(objeto)
    .filter(([clave, valor]) => CLASE_ESTADO_PERMITIDA.test(clave)
      && valor !== undefined && valor !== null && valor !== false)
    .map(([clave, valor]) => (valor === true ? ` ${clave}` : ` ${clave}="${escapeHtml(valor)}"`))
    .join('');
}

export function renderEtiquetaEstado(estado) {
  const cuerpo = cuerpoEstado(estado);
  const etiqueta = ETIQUETAS_ESTADO.get(cuerpo) || (cuerpo ? String(estado).trim() : 'Sin estado');
  return `<span class="etiqueta-estado estado-${escapeHtml(cuerpo || 'sinestado')}" data-estado="${escapeHtml(cuerpo)}">${escapeHtml(etiqueta)}</span>`;
}

export function renderBoton({
  id,
  texto,
  accion,
  variante,
  deshabilitado,
  titulo,
  datos
} = {}) {
  const varianteNormalizada = normalizar(variante || 'secundario').replace(/[^a-z0-9]+/g, '-') || 'secundario';
  const atributosBoton = {
    id,
    type: 'button',
    class: `btn btn-accion btn-${varianteNormalizada}`,
    'data-accion': accion,
    title: titulo,
    disabled: deshabilitado ? true : undefined,
    'aria-disabled': deshabilitado ? 'true' : undefined
  };

  if (datos && typeof datos === 'object') {
    Object.entries(datos).forEach(([clave, valor]) => {
      if (valor !== undefined && valor !== null) atributosBoton[nombreDato(clave)] = valor;
    });
  }

  return `<button${atributos(atributosBoton)}>${escapeHtml(texto ?? '')}</button>`;
}

function normalizarColumnas(columnas) {
  return (Array.isArray(columnas) ? columnas : [])
    .filter((columna) => columna && columna.visible !== false)
    .map((columna) => (typeof columna === 'string'
      ? { clave: columna, etiqueta: capitalizar(columna) }
      : { ...columna, etiqueta: columna.etiqueta ?? capitalizar(columna.clave) }));
}

function valorDe(fila, clave) {
  if (fila && Object.prototype.hasOwnProperty.call(fila, clave)) return fila[clave];
  const alternativa = String(clave ?? '').replace(/([A-Z])/g, '-$1').toLowerCase();
  if (fila && Object.prototype.hasOwnProperty.call(fila, alternativa)) return fila[alternativa];
  return '';
}

function celdaDe(valor, columna) {
  if (columna.tipo === 'acciones' || columna.clave === 'acciones') return String(valor ?? '');
  if (columna.tipo === 'estado') return renderEtiquetaEstado(valor);
  if (columna.tipo === 'centavos') return formatearCentavos(valor);
  if (columna.tipo === 'fecha' && esFechaISO(String(valor ?? ''))) return formatearFecha(String(valor));
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
  return escapeHtml(valor);
}

function atributosFila(fila) {
  const resultado = {};
  if (fila?.id !== undefined) resultado['data-id'] = fila.id;
  if (fila?.atributos && typeof fila.atributos === 'object') {
    Object.entries(fila.atributos).forEach(([clave, valor]) => {
      resultado[nombreDato(clave)] = valor;
    });
  }
  return atributos(resultado);
}

export function renderTablaHtml({
  columnas = [],
  filas = [],
  idTabla = 'tabla-datos',
  vacio = 'No hay registros.'
} = {}) {
  const columnasNormalizadas = normalizarColumnas(columnas);
  const cantidadColumnas = Math.max(columnasNormalizadas.length, 1);
  const cabeceras = columnasNormalizadas.map((columna) => (
    `<th scope="col" data-columna="${escapeHtml(columna.clave)}">${escapeHtml(columna.etiqueta)}</th>`
  )).join('');
  const cuerpo = (Array.isArray(filas) && filas.length)
    ? filas.map((fila) => (
      `<tr${atributosFila(fila)}>${columnasNormalizadas.map((columna) => (
        `<td data-columna="${escapeHtml(columna.clave)}">${celdaDe(valorDe(fila, columna.clave), columna)}</td>`
      )).join('')}</tr>`
    )).join('')
    : `<tr class="fila-vacia"><td colspan="${cantidadColumnas}" role="status">${escapeHtml(vacio)}</td></tr>`;

  return `<div class="contenedor-tabla"><table id="${escapeHtml(idTabla)}" class="tabla-datos"><thead><tr>${cabeceras}</tr></thead><tbody>${cuerpo}</tbody></table></div>`;
}

export function formatearCentavos(centavos) {
  return formatearCLP(centavos ?? 0);
}
