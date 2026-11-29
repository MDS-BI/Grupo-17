import { formatearRUT, normalizarRUT } from '../contabilidad/usuarios.js';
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

function coincide(entidad, filtro) {
  const busqueda = normalizar(filtro?.texto ?? filtro?.busqueda ?? filtro?.termino);
  if (busqueda !== '') {
    const campos = [entidad?.nombre, entidad?.rut, entidad?.email, entidad?.tipo];
    if (!campos.some((campo) => normalizar(campo).includes(busqueda))) return false;
  }
  const rut = texto(filtro?.rut);
  if (rut !== '' && normalizarRUT(entidad?.rut) !== normalizarRUT(rut)) return false;
  const tipo = texto(filtro?.tipo);
  if (tipo !== '' && texto(entidad?.tipo) !== tipo) return false;
  if (filtro?.activo === true && entidad?.activo === false) return false;
  if (filtro?.activo === false && entidad?.activo !== false) return false;
  return true;
}

function crearTarjeta(entidad) {
  const articulo = crearElemento('article', {
    class: 'tarjeta entidad-item',
    'data-entidad-id': entidad?.id ?? '',
    'data-tipo': texto(entidad?.tipo),
    'data-estado': entidad?.activo === false ? 'inactiva' : 'activa'
  });
  if (!articulo) return null;
  const titulo = crearElemento('h3', {}, texto(entidad?.nombre) || 'Tercero sin nombre');
  const datos = crearElemento('dl', { class: 'datos-entidad' });
  for (const [etiqueta, valor] of [
    ['RUT', formatearRUT(entidad?.rut) || 'Sin RUT'],
    ['Tipo', texto(entidad?.tipo) === 'proveedor' ? 'Proveedor' : 'Cliente'],
    ['Contacto', texto(entidad?.email) || texto(entidad?.telefono) || 'Sin contacto'],
    ['Dirección', texto(entidad?.direccion) || 'Sin dirección'],
    ['Estado', entidad?.activo === false ? 'Inactiva' : 'Activa']
  ]) {
    const grupo = crearElemento('div', { class: 'dato-entidad' });
    grupo?.append(crearElemento('dt', {}, etiqueta), crearElemento('dd', {}, valor));
    datos?.appendChild(grupo);
  }
  const acciones = crearElemento('div', { class: 'acciones-entidad' });
  acciones?.append(
    crearElemento('button', { type: 'button', class: 'boton boton-secundario', 'data-accion': 'editar-entidad', 'data-entidad-id': entidad?.id ?? '' }, 'Editar'),
    crearElemento('button', { type: 'button', class: 'boton boton-peligro', 'data-accion': 'eliminar-entidad', 'data-entidad-id': entidad?.id ?? '' }, 'Eliminar')
  );
  articulo.append(titulo, datos, acciones);
  return articulo;
}

export function renderizarListaEntidades(entidades, filtro = {}) {
  const doc = documentoActivo();
  if (!doc) return null;
  const existente = doc.querySelector('[data-lista="entidades"]');
  if (existente) existente.replaceChildren();
  const contenedor = existente || crearElemento('div', { class: 'lista-entidades', 'data-lista': 'entidades' });
  if (!contenedor) return null;
  contenedor.className = 'lista-entidades';
  contenedor.dataset.lista = 'entidades';
  const filtradas = ordenarRegistros(
    (Array.isArray(entidades) ? entidades : []).filter((entidad) => coincide(entidad, filtro)),
    'nombre',
    'asc'
  );
  if (filtradas.length === 0) {
    contenedor.replaceChildren(crearElemento('p', { class: 'estado-vista', role: 'status' }, 'No hay terceros registrados.'));
    return contenedor;
  }
  const articulos = filtradas.map(crearTarjeta).filter(Boolean);
  contenedor.replaceChildren(...articulos);
  return contenedor;
}
