import { aCentavosSeguro, formatearCLP } from '../contabilidad/dinero.js';
import { formatearFecha } from '../contabilidad/fechas.js';
import { ordenarRegistros } from '../contabilidad/interfaz-config.js';

function documentoActivo() {
  return typeof document === 'undefined' ? null : document;
}

function texto(valor) {
  return valor === null || valor === undefined ? '' : String(valor);
}

function crearElemento(etiqueta, atributos = {}, contenido = '') {
  const doc = documentoActivo();
  if (!doc) return null;
  const nodo = doc.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) {
    if (valor !== null && valor !== undefined && valor !== false) nodo.setAttribute(clave, String(valor));
  }
  if (contenido !== '') nodo.textContent = texto(contenido);
  return nodo;
}

function normalizar(valor) {
  return texto(valor).toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function centavos(documento) {
  if (documento?.montoCentavos !== undefined && documento?.montoCentavos !== null) return Math.trunc(Number(documento.montoCentavos) || 0);
  return aCentavosSeguro(documento?.monto) ?? 0;
}

function coincide(documento, filtro) {
  const busqueda = normalizar(filtro?.texto ?? filtro?.busqueda ?? filtro?.termino);
  if (busqueda !== '') {
    const numero = `${texto(documento?.serie)} ${texto(documento?.folio)}`.trim();
    const campos = [numero, documento?.tipo, documento?.notas, documento?.entidadId, documento?.entidadNombre];
    if (!campos.some((campo) => normalizar(campo).includes(busqueda))) return false;
  }
  const tipo = texto(filtro?.tipo);
  if (tipo !== '' && texto(documento?.tipo) !== tipo) return false;
  const estado = texto(filtro?.estado);
  if (estado !== '' && texto(documento?.estado) !== estado) return false;
  const entidadId = texto(filtro?.entidadId);
  if (entidadId !== '' && texto(documento?.entidadId) !== entidadId) return false;
  const serie = texto(filtro?.serie);
  if (serie !== '' && texto(documento?.serie) !== serie) return false;
  return true;
}

function crearTarjeta(documento) {
  const numero = `${texto(documento?.serie)} ${texto(documento?.folio)}`.trim() || 'Documento sin folio';
  const articulo = crearElemento('article', {
    class: 'tarjeta documento-item',
    'data-documento-id': documento?.id ?? '',
    'data-estado': texto(documento?.estado),
    'data-tipo': texto(documento?.tipo)
  });
  if (!articulo) return null;
  const titulo = crearElemento('h3', {}, numero);
  const datos = crearElemento('dl', { class: 'datos-documento' });
  for (const [etiqueta, valor] of [
    ['Tipo', texto(documento?.tipo) || 'Sin tipo'],
    ['Tercero', texto(documento?.entidadNombre) || texto(documento?.entidadId) || 'Sin tercero'],
    ['Fecha', formatearFecha(documento?.fecha) || texto(documento?.fecha) || 'Sin fecha'],
    ['Monto', formatearCLP(centavos(documento))],
    ['Estado', texto(documento?.estado) || 'Sin estado'],
    ['Notas', texto(documento?.notas) || 'Sin notas']
  ]) {
    const grupo = crearElemento('div', { class: 'dato-documento' });
    grupo?.append(crearElemento('dt', {}, etiqueta), crearElemento('dd', {}, valor));
    datos?.appendChild(grupo);
  }
  const acciones = crearElemento('div', { class: 'acciones-documento' });
  acciones?.append(
    crearElemento('button', { type: 'button', class: 'boton boton-secundario', 'data-accion': 'editar-documento', 'data-documento-id': documento?.id ?? '' }, 'Editar'),
    crearElemento('button', { type: 'button', class: 'boton boton-peligro', 'data-accion': 'eliminar-documento', 'data-documento-id': documento?.id ?? '' }, 'Eliminar')
  );
  articulo.append(titulo, datos, acciones);
  return articulo;
}

export function renderizarListaDocumentos(documentos, filtro = {}) {
  const doc = documentoActivo();
  if (!doc) return null;
  const existente = doc.querySelector('[data-lista="documentos"]');
  if (existente) existente.replaceChildren();
  const contenedor = existente || crearElemento('div', { class: 'lista-documentos', 'data-lista': 'documentos' });
  if (!contenedor) return null;
  contenedor.className = 'lista-documentos';
  contenedor.dataset.lista = 'documentos';
  const filtrados = ordenarRegistros(
    (Array.isArray(documentos) ? documentos : []).filter((documento) => coincide(documento, filtro)),
    'fecha',
    'desc'
  );
  if (filtrados.length === 0) {
    contenedor.replaceChildren(crearElemento('p', { class: 'estado-vista', role: 'status' }, 'No hay documentos registrados.'));
    return contenedor;
  }
  contenedor.replaceChildren(...filtrados.map(crearTarjeta).filter(Boolean));
  return contenedor;
}
