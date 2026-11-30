export const PREFIJO_BASE = 'erp_base_module:';
export const PREFIJO_CONTABILIDAD = 'erp_contabilidad:';

export const CLAVES_BASE = {
  entidades: `${PREFIJO_BASE}entities`,
  documentos: `${PREFIJO_BASE}documents`,
  configuracion: `${PREFIJO_BASE}module-config`,
  migracion: `${PREFIJO_BASE}migracion-legacy`
};

const almacenMemoria = new Map();
let migracionEjecutada = false;

function almacenActivo() {
  if (typeof globalThis.sessionStorage !== 'undefined' && globalThis.sessionStorage) {
    return globalThis.sessionStorage;
  }
  return {
    getItem: (clave) => (almacenMemoria.has(clave) ? almacenMemoria.get(clave) : null),
    setItem: (clave, valor) => almacenMemoria.set(clave, String(valor)),
    removeItem: (clave) => almacenMemoria.delete(clave),
    key: (indice) => Array.from(almacenMemoria.keys())[indice] ?? null,
    get length() {
      return almacenMemoria.size;
    }
  };
}

export function obtenerAlmacenSesion() {
  return almacenActivo();
}

export function leer(clave, defecto = null) {
  const valor = almacenActivo().getItem(clave);
  if (valor === null || valor === undefined) return defecto;
  try {
    return JSON.parse(valor);
  } catch {
    return defecto;
  }
}

export function escribir(clave, valor) {
  almacenActivo().setItem(clave, JSON.stringify(valor));
  return valor;
}

export function eliminar(clave) {
  almacenActivo().removeItem(clave);
}

function listarClaves() {
  const almacen = almacenActivo();
  const claves = [];
  for (let indice = 0; indice < almacen.length; indice += 1) {
    const clave = almacen.key(indice);
    if (clave) claves.push(clave);
  }
  return claves;
}

function nombresAlmacen(almacen) {
  if (typeof almacen.length === 'number' && typeof almacen.key === 'function') {
    return Array.from({ length: almacen.length }, (_, indice) => almacen.key(indice)).filter(Boolean);
  }
  return Object.keys(almacen);
}

export function migrarAlmacenLegado() {
  if (migracionEjecutada) return;
  migracionEjecutada = true;
  const legacy = typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null;
  if (!legacy || leer(CLAVES_BASE.migracion, false)) return;
  const prefijos = [PREFIJO_BASE, 'erp_contabilidad_', PREFIJO_CONTABILIDAD];
  for (const clave of nombresAlmacen(legacy)) {
    if (!prefijos.some((prefijo) => clave.startsWith(prefijo))) continue;
    const destino = clave.startsWith('erp_contabilidad_')
      ? `${PREFIJO_CONTABILIDAD}${clave.slice('erp_contabilidad_'.length)}`
      : clave;
    const valor = legacy.getItem(clave);
    if (valor !== null && leer(destino, null) === null) {
      almacenActivo().setItem(destino, valor);
    }
  }
  escribir(CLAVES_BASE.migracion, true);
}

export function clearAll() {
  for (const clave of listarClaves()) {
    if (clave.startsWith(PREFIJO_BASE) || clave.startsWith(PREFIJO_CONTABILIDAD)) {
      eliminar(clave);
    }
  }
}

export function loadEntities() {
  return leer(CLAVES_BASE.entidades, []);
}

export function saveEntities(entidades) {
  return escribir(CLAVES_BASE.entidades, entidades);
}

function generarIdentificador(prefijo, lista) {
  let contador = lista.length + 1;
  let candidato = `${prefijo}-${contador}`;
  while (lista.some((registro) => registro.id === candidato || registro.entity_id === candidato)) {
    contador += 1;
    candidato = `${prefijo}-${contador}`;
  }
  return candidato;
}

export function addEntity(entidad) {
  const entidades = loadEntities();
  if (!entidad || !String(entidad.name ?? '').trim() || !String(entidad.code ?? '').trim()) {
    throw new Error('La entidad requiere nombre y código.');
  }
  const ahora = new Date().toISOString();
  const registro = {
    ...entidad,
    id: entidad.id || generarIdentificador('ent', entidades),
    entity_id: entidad.entity_id || generarIdentificador('entidad', entidades),
    createdAt: entidad.createdAt || ahora,
    updatedAt: ahora
  };
  saveEntities([...entidades, registro]);
  return registro;
}

export function updateEntity(id, cambios) {
  const entidades = loadEntities();
  const indice = entidades.findIndex((entidad) => entidad.id === id || entidad.entity_id === id);
  if (indice < 0) throw new Error('No se encontró la entidad.');
  const actualizada = { ...entidades[indice], ...cambios, updatedAt: new Date().toISOString() };
  const copia = [...entidades];
  copia[indice] = actualizada;
  saveEntities(copia);
  return actualizada;
}

export function deleteDocumentsForEntity(entityId) {
  return saveDocuments(loadDocuments().filter((documento) => documento.entity_id !== entityId));
}

export function deleteEntity(id) {
  const entidades = loadEntities();
  const entidad = entidades.find((registro) => registro.id === id || registro.entity_id === id);
  if (!entidad) throw new Error('No se encontró la entidad.');
  saveEntities(entidades.filter((registro) => registro !== entidad));
  deleteDocumentsForEntity(entidad.entity_id);
  return entidad;
}

export function loadDocuments() {
  return leer(CLAVES_BASE.documentos, []);
}

export function saveDocuments(documentos) {
  return escribir(CLAVES_BASE.documentos, documentos);
}

export function addDocument(documento) {
  const documentos = loadDocuments();
  if (!Number.isInteger(Number(documento?.folio)) || Number(documento?.folio) <= 0) {
    throw new Error('El documento requiere un folio entero positivo.');
  }
  if (!loadEntities().some((entidad) => entidad.entity_id === documento.entity_id)) {
    throw new Error('El documento requiere una entidad existente.');
  }
  if (documento.discount !== undefined && documento.subtotal !== undefined && Number(documento.discount) > Number(documento.subtotal)) {
    throw new Error('El descuento no puede superar el subtotal.');
  }
  const ahora = new Date().toISOString();
  const registro = {
    ...documento,
    folio: Number(documento.folio),
    id: documento.id || generarIdentificador('doc', documentos),
    createdAt: documento.createdAt || ahora,
    updatedAt: ahora
  };
  saveDocuments([...documentos, registro]);
  return registro;
}

export function updateDocument(id, cambios) {
  const documentos = loadDocuments();
  const indice = documentos.findIndex((documento) => documento.id === id);
  if (indice < 0) throw new Error('No se encontró el documento.');
  const actualizado = { ...documentos[indice], ...cambios, updatedAt: new Date().toISOString() };
  const copia = [...documentos];
  copia[indice] = actualizado;
  saveDocuments(copia);
  return actualizado;
}

export function deleteDocument(id) {
  const documentos = loadDocuments();
  const documento = documentos.find((registro) => registro.id === id);
  if (!documento) throw new Error('No se encontró el documento.');
  saveDocuments(documentos.filter((registro) => registro !== documento));
  return documento;
}
