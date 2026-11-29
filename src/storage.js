export const CLAVES_BASE = Object.freeze({
  ENTIDADES: 'erp_base_module:entities',
  DOCUMENTOS: 'erp_base_module:documents',
  LEGACY_ENTIDADES: 'erp_base_module:entidades',
  LEGACY_DOCUMENTOS: 'erp_base_module:documentos'
});

const CLAVES_MIGRACION = Object.freeze([
  [CLAVES_BASE.LEGACY_ENTIDADES, CLAVES_BASE.ENTIDADES],
  [CLAVES_BASE.LEGACY_DOCUMENTOS, CLAVES_BASE.DOCUMENTOS],
  [CLAVES_BASE.ENTIDADES, CLAVES_BASE.ENTIDADES],
  [CLAVES_BASE.DOCUMENTOS, CLAVES_BASE.DOCUMENTOS]
]);

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
let migracionRealizada = false;
let contadorIdentificadores = 0;

function almacenDesde(almacen) {
  if (!almacen || typeof almacen.getItem !== 'function'
    || typeof almacen.setItem !== 'function' || typeof almacen.removeItem !== 'function') {
    return null;
  }
  return almacen;
}

function obtenerAlmacen(crudo) {
  const almacen = almacenDesde(globalThis[crudo]) || almacenDesde(globalThis.window?.[crudo]);
  if (!almacen) throw new Error(`El almacenamiento ${crudo} no está disponible.`);
  return almacen;
}

export function obtenerAlmacenSesion() {
  return obtenerAlmacen('sessionStorage');
}

function obtenerAlmacenLegado() {
  const almacen = almacenDesde(globalThis.localStorage) || almacenDesde(globalThis.window?.localStorage);
  return almacen;
}

export function migrarAlmacenLegado() {
  if (migracionRealizada) return false;
  migracionRealizada = true;
  const legado = obtenerAlmacenLegado();
  if (!legado) return false;
  const sesion = obtenerAlmacenSesion();
  for (const [origen, destino] of CLAVES_MIGRACION) {
    const valor = legado.getItem(origen);
    if (valor === null || valor === undefined) continue;
    if (sesion.getItem(destino) !== null) continue;
    sesion.setItem(destino, valor);
  }
  return true;
}

function interpretar(valor, valorPorDefecto) {
  if (valor === null || valor === undefined) return valorPorDefecto;
  try {
    return JSON.parse(valor);
  } catch {
    return valor;
  }
}

export function leer(clave, valorPorDefecto = null) {
  const contenido = obtenerAlmacenSesion().getItem(String(clave));
  return interpretar(contenido, valorPorDefecto);
}

export function escribir(clave, valor) {
  const contenido = valor === undefined ? 'null' : JSON.stringify(valor);
  obtenerAlmacenSesion().setItem(String(clave), contenido);
  return valor;
}

export function eliminar(clave) {
  obtenerAlmacenSesion().removeItem(String(clave));
}

export function limpiarTodo() {
  const almacen = obtenerAlmacenSesion();
  if (typeof almacen.clear === 'function') {
    almacen.clear();
    return;
  }
  for (const clave of Object.keys(almacen)) eliminar(clave);
}

function comoLista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function texto(valor) {
  return typeof valor === 'string' && valor.trim() !== '' ? valor.trim() : '';
}

function ahora() {
  return new Date().toISOString();
}

function nuevoIdentificador(prefijo) {
  contadorIdentificadores += 1;
  return `${prefijo}-${Date.now()}-${contadorIdentificadores}`;
}

function nombreDe(entidad) {
  return texto(entidad?.nombre ?? entidad?.name);
}

function codigoDe(entidad) {
  return texto(entidad?.codigo ?? entidad?.code ?? entidad?.rut);
}

function validarEntidad(entidad) {
  if (!entidad || typeof entidad !== 'object' || Array.isArray(entidad)) {
    throw new Error('La entidad no es válida.');
  }
  if (nombreDe(entidad) === '') throw new Error('El nombre de la entidad es obligatorio.');
  if (codigoDe(entidad) === '') throw new Error('El código de la entidad es obligatorio.');
  const correo = entidad.email ?? entidad.correo;
  if (correo !== undefined && correo !== null && correo !== '' && !CORREO_VALIDO.test(String(correo))) {
    throw new Error('El correo de la entidad no es válido.');
  }
  const limite = entidad.creditLimit ?? entidad.limiteCredito;
  if (limite !== undefined && limite !== null && (typeof limite !== 'number' || !Number.isFinite(limite) || limite < 0)) {
    throw new Error('El límite de crédito debe ser un número no negativo.');
  }
}

function identificadorDe(registro, prefijo) {
  return texto(registro?.id) || nuevoIdentificador(prefijo);
}

function entityIdDe(entidad) {
  return texto(entidad?.entity_id ?? entidad?.entidadId ?? entidad?.id);
}

function prepararEntidad(entidad, entidades) {
  validarEntidad(entidad);
  const id = identificadorDe(entidad, 'ent');
  const usados = new Set(entidades.map((item) => entityIdDe(item)));
  let entityId = texto(entidad.entity_id ?? entidad.entidadId);
  if (entityId === '' || usados.has(entityId)) {
    entityId = id;
    let sufijo = 2;
    while (usados.has(entityId)) {
      entityId = `${id}-${sufijo}`;
      sufijo += 1;
    }
  }
  const marca = ahora();
  return {
    ...entidad,
    id,
    entity_id: entityId,
    entidadId: entityId,
    createdAt: texto(entidad.createdAt) || marca,
    updatedAt: marca,
    creadoEn: texto(entidad.creadoEn) || marca,
    actualizadoEn: marca
  };
}

export function loadEntities() {
  return comoLista(leer(CLAVES_BASE.ENTIDADES, []));
}

export function saveEntities(lista) {
  const entidades = comoLista(lista);
  escribir(CLAVES_BASE.ENTIDADES, entidades);
  return entidades;
}

export function addEntity(entidad) {
  const entidades = loadEntities();
  const preparada = prepararEntidad(entidad, entidades);
  saveEntities([...entidades, preparada]);
  return preparada;
}

function coinciden(entidad, id) {
  return entityIdDe(entidad) === String(id) || texto(entidad?.id) === String(id);
}

export function updateEntity(id, cambios) {
  const entidades = loadEntities();
  const indice = entidades.findIndex((entidad) => coinciden(entidad, id));
  if (indice < 0) return null;
  const anterior = entidades[indice];
  const actualizada = {
    ...anterior,
    ...cambios,
    updatedAt: ahora(),
    actualizadoEn: ahora()
  };
  entidades[indice] = actualizada;
  saveEntities(entidades);
  return actualizada;
}

export function deleteEntity(id) {
  const entidades = loadEntities();
  const eliminada = entidades.find((entidad) => coinciden(entidad, id));
  if (!eliminada) return false;
  saveEntities(entidades.filter((entidad) => !coinciden(entidad, id)));
  deleteDocumentsForEntity(entityIdDe(eliminada));
  if (texto(eliminada?.id) && texto(eliminada?.id) !== entityIdDe(eliminada)) {
    deleteDocumentsForEntity(texto(eliminada.id));
  }
  return true;
}

function folioDe(documento) {
  const folio = documento?.folio;
  return Number.isInteger(folio) && folio > 0 ? folio : 0;
}

function entityIdDocumento(documento) {
  return texto(documento?.entity_id ?? documento?.entidadId);
}

function validarDocumento(documento, entidades) {
  if (!documento || typeof documento !== 'object' || Array.isArray(documento)) {
    throw new Error('El documento no es válido.');
  }
  if (folioDe(documento) === 0) throw new Error('El folio del documento debe ser un entero positivo.');
  const entityId = entityIdDocumento(documento);
  if (entityId === '' || !entidades.some((entidad) => entityIdDe(entidad) === entityId || texto(entidad?.id) === entityId)) {
    throw new Error('El documento debe estar vinculado a una entidad existente.');
  }
  const subtotal = documento.subtotal ?? documento.monto;
  const descuento = documento.discount ?? documento.descuento;
  if (descuento !== undefined && descuento !== null && Number(subtotal) < Number(descuento)) {
    throw new Error('El descuento no puede superar el subtotal.');
  }
}

export function loadDocuments() {
  return comoLista(leer(CLAVES_BASE.DOCUMENTOS, []));
}

export function saveDocuments(lista) {
  const documentos = comoLista(lista);
  escribir(CLAVES_BASE.DOCUMENTOS, documentos);
  return documentos;
}

export function addDocumento(documento) {
  const documentos = loadDocuments();
  validarDocumento(documento, loadEntities());
  const marca = ahora();
  const preparado = {
    ...documento,
    id: identificadorDe(documento, 'doc'),
    createdAt: texto(documento.createdAt) || marca,
    updatedAt: marca,
    creadoEn: texto(documento.creadoEn) || marca,
    actualizadoEn: marca
  };
  saveDocuments([...documentos, preparado]);
  return preparado;
}

function coincidenDocumento(documento, id) {
  return texto(documento?.id) === String(id);
}

export function updateDocumento(id, cambios) {
  const documentos = loadDocuments();
  const indice = documentos.findIndex((documento) => coincidenDocumento(documento, id));
  if (indice < 0) return null;
  const marca = ahora();
  const actualizado = { ...documentos[indice], ...cambios, updatedAt: marca, actualizadoEn: marca };
  documentos[indice] = actualizado;
  saveDocuments(documentos);
  return actualizado;
}

export function deleteDocumento(id) {
  const documentos = loadDocuments();
  const restantes = documentos.filter((documento) => !coincidenDocumento(documento, id));
  if (restantes.length === documentos.length) return false;
  saveDocuments(restantes);
  return true;
}

export function deleteDocumentsForEntity(id) {
  const documentos = loadDocuments();
  const objetivo = String(id ?? '');
  const restantes = documentos.filter((documento) => entityIdDocumento(documento) !== objetivo);
  if (restantes.length === documentos.length) return false;
  saveDocuments(restantes);
  return true;
}
