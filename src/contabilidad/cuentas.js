import { CLAVES, cargarColeccion, guardarColeccion } from './almacenamiento.js';
import { fechaHoyISO } from './fechas.js';
import { validarCuenta } from './validaciones.js';

export { validarCuenta };

function marcaTiempo() {
  return `${fechaHoyISO()}T00:00:00.000Z`;
}

function copiar(registro) {
  return { ...registro };
}

function texto(valor) {
  return String(valor ?? '').trim();
}

function saldoNormal(tipo) {
  return ['activo', 'gasto'].includes(tipo) ? 'debit' : 'credit';
}

function siguienteIdentificador(coleccion, prefijo) {
  let contador = 1;
  let candidato = `${prefijo}-${contador}`;
  while (coleccion.some((registro) => registro?.id === candidato)) {
    contador += 1;
    candidato = `${prefijo}-${contador}`;
  }
  return candidato;
}

function lanzarErrores(errores) {
  const mensajes = Object.values(errores);
  if (mensajes.length) throw new Error(mensajes.join(' '));
}

export function obtenerCuentas() {
  return cargarColeccion(CLAVES.cuentas, []).map(copiar);
}

export function obtenerCuenta(id) {
  return obtenerCuentas().find((cuenta) => cuenta.id === id) || null;
}

export function crearCuenta(datos = {}) {
  const cuentas = obtenerCuentas();
  const tipo = texto(datos.type ?? datos.tipo).toLowerCase();
  const registro = {
    ...datos,
    id: datos.id || siguienteIdentificador(cuentas, 'cue'),
    code: texto(datos.code ?? datos.codigo),
    name: texto(datos.name ?? datos.nombre),
    description: texto(datos.description ?? datos.descripcion),
    type: tipo,
    parent_id: datos.parent_id ?? datos.padreId ?? null,
    isLeaf: datos.isLeaf ?? datos.esHoja ?? true,
    entity_id: datos.entity_id ?? datos.entidadId ?? null,
    normalBalance: saldoNormal(tipo),
    status: texto(datos.status ?? datos.estado) || 'activa',
    createdAt: datos.createdAt || marcaTiempo(),
    updatedAt: marcaTiempo()
  };
  const validacion = validarCuenta(registro, cuentas);
  lanzarErrores(validacion.errores);
  guardarColeccion(CLAVES.cuentas, [...cuentas, registro]);
  return copiar(registro);
}

export function actualizarCuenta(id, cambios = {}) {
  const cuentas = obtenerCuentas();
  const indice = cuentas.findIndex((cuenta) => cuenta.id === id);
  if (indice < 0) throw new Error('No se encontró la cuenta contable.');
  const actual = cuentas[indice];
  const fusion = { ...actual, ...cambios };
  const tipo = texto(fusion.type ?? fusion.tipo).toLowerCase();
  const marca = marcaTiempo();
  const actualizada = {
    ...fusion,
    id,
    code: texto(fusion.code ?? fusion.codigo),
    name: texto(fusion.name ?? fusion.nombre),
    description: texto(fusion.description ?? fusion.descripcion),
    type: tipo,
    normalBalance: saldoNormal(tipo),
    createdAt: actual.createdAt || marca,
    updatedAt: marca
  };
  const validacion = validarCuenta(actualizada, cuentas);
  lanzarErrores(validacion.errores);
  const lineas = cargarColeccion(CLAVES.lineas, []);
  const conMovimiento = lineas.some((linea) => linea?.cuenta_id === id)
    || cuentas.some((cuenta) => cuenta.id !== id && (cuenta.parent_id === id || cuenta.padreId === id));
  if (conMovimiento) actualizada.status = 'inactiva';
  const copia = [...cuentas];
  copia[indice] = actualizada;
  guardarColeccion(CLAVES.cuentas, copia);
  return copiar(actualizada);
}

export function eliminarCuenta(id) {
  const cuentas = obtenerCuentas();
  const cuenta = cuentas.find((registro) => registro.id === id);
  if (!cuenta) throw new Error('No se encontró la cuenta contable.');
  const lineas = cargarColeccion(CLAVES.lineas, []);
  const conMovimiento = lineas.some((linea) => linea?.cuenta_id === id)
    || cuentas.some((registro) => registro.id !== id && (registro.parent_id === id || registro.padreId === id));
  if (conMovimiento) {
    return actualizarCuenta(id, { status: 'inactiva' });
  }
  guardarColeccion(CLAVES.cuentas, cuentas.filter((registro) => registro.id !== id));
  return copiar(cuenta);
}

export function obtenerCatalogoJerarquico(cuentas = obtenerCuentas()) {
  const ordenadas = [...(cuentas || [])]
    .map(copiar)
    .sort((primera, segunda) => texto(primera.code).localeCompare(texto(segunda.code)));
  const nodos = new Map();
  ordenadas.forEach((cuenta) => nodos.set(cuenta.id, { ...cuenta, hijos: [] }));
  const raices = [];
  ordenadas.forEach((cuenta) => {
    const padreId = cuenta.parent_id ?? cuenta.padreId ?? null;
    const padre = padreId ? nodos.get(padreId) : null;
    if (padre && padre !== nodos.get(cuenta.id)) padre.hijos.push(nodos.get(cuenta.id));
    else raices.push(nodos.get(cuenta.id));
  });
  return raices;
}

export function esCuentaHoja(cuenta, cuentas = obtenerCuentas()) {
  const objetivo = typeof cuenta === 'string'
    ? (cuentas || []).find((registro) => registro?.id === cuenta || registro?.code === cuenta)
    : cuenta;
  if (!objetivo) return false;
  if (objetivo.isLeaf === false || objetivo.esHoja === false) return false;
  return !(cuentas || []).some((registro) => registro?.id !== objetivo.id
    && (registro?.parent_id === objetivo.id || registro?.padreId === objetivo.id));
}
