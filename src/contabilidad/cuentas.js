import { CLAVES, leerColeccion, escribirColeccion } from './almacenamiento.js';
import { validarBajaCuenta, validarCuenta } from './validaciones-cuentas.js';

function texto(valor) {
  return String(valor ?? '').trim();
}

function identificador(cuenta) {
  return cuenta?.id ?? cuenta?.cuentaId ?? null;
}

function codigoCuenta(cuenta) {
  return texto(cuenta?.codigo ?? cuenta?.code ?? cuenta?.numero ?? cuenta?.number);
}

function padreCuenta(cuenta) {
  return cuenta?.parent_id ?? cuenta?.padreId ?? cuenta?.parentId ?? cuenta?.padre ?? null;
}

function estadoCuenta(cuenta) {
  return texto(cuenta?.estado ?? cuenta?.status) || 'activo';
}

function normalizarEstado(estado) {
  if (estado === 'activa' || estado === 'inactiva') return estado;
  return estado === 'inactivo' ? 'inactiva' : 'activo';
}

function errorValidacion(resultado) {
  const error = new Error(Object.values(resultado.errores)[0] || 'La cuenta no es válida.');
  error.errores = resultado.errores;
  return error;
}

function siguienteIdentificador(cuentas) {
  let numero = 1;
  while (cuentas.some((cuenta) => identificador(cuenta) === `cue-${numero}`)) numero += 1;
  return `cue-${numero}`;
}

export function normalBalancePara(tipo) {
  return ['activo', 'gasto'].includes(texto(tipo)) ? 'deudora' : 'acreedora';
}

function normalizarCuenta(datos) {
  const codigo = texto(datos.codigo ?? datos.code ?? datos.numero);
  const tipo = texto(datos.tipo ?? datos.type);
  const padreId = padreCuenta(datos);
  const registro = {
    ...datos,
    codigo,
    numero: datos.numero ?? codigo,
    nombre: texto(datos.nombre ?? datos.name),
    tipo,
    naturaleza: datos.naturaleza ?? normalBalancePara(tipo),
    estado: normalizarEstado(datos.estado ?? datos.status ?? 'activo')
  };
  if (padreId) {
    registro.padreId = padreId;
  }
  delete registro.status;
  delete registro.type;
  delete registro.name;
  return registro;
}

export function crearCuenta(datos = {}) {
  const cuentas = leerColeccion(CLAVES.cuentas, []);
  const resultado = validarCuenta(datos, cuentas);
  if (!resultado.valido) throw errorValidacion(resultado);
  const cuenta = {
    ...normalizarCuenta(datos),
    id: datos.id ?? siguienteIdentificador(cuentas)
  };
  escribirColeccion(CLAVES.cuentas, [...cuentas, cuenta]);
  return cuenta;
}

export function actualizarCuenta(id, cambios = {}) {
  const cuentas = leerColeccion(CLAVES.cuentas, []);
  const indice = cuentas.findIndex((cuenta) => identificador(cuenta) === id || codigoCuenta(cuenta) === id);
  if (indice < 0) throw new Error('No se encontró la cuenta.');
  const datos = { ...cuentas[indice], ...cambios, id: cuentas[indice].id };
  const resultado = validarCuenta(datos, cuentas);
  if (!resultado.valido) throw errorValidacion(resultado);
  const cuenta = normalizarCuenta(datos);
  const copia = [...cuentas];
  copia[indice] = cuenta;
  escribirColeccion(CLAVES.cuentas, copia);
  return cuenta;
}

export function listarCuentas() {
  return leerColeccion(CLAVES.cuentas, []);
}

export function obtenerCuenta(id) {
  return listarCuentas().find((cuenta) => (
    identificador(cuenta) === id || codigoCuenta(cuenta) === id
  )) ?? null;
}

export function eliminarCuenta(id) {
  const cuentas = leerColeccion(CLAVES.cuentas, []);
  const cuenta = cuentas.find((item) => identificador(item) === id || codigoCuenta(item) === id);
  if (!cuenta) throw new Error('No se encontró la cuenta.');
  const lineas = leerColeccion(CLAVES.lineas, []);
  const resultado = validarBajaCuenta(cuenta, cuentas, lineas);
  if (!resultado.valido) {
    const inactiva = { ...cuenta, estado: 'inactiva', status: 'inactiva' };
    const copia = cuentas.map((item) => (identificador(item) === identificador(cuenta) ? inactiva : item));
    escribirColeccion(CLAVES.cuentas, copia);
    return inactiva;
  }
  escribirColeccion(CLAVES.cuentas, cuentas.filter((item) => identificador(item) !== identificador(cuenta)));
  return cuenta;
}

export function arbolCuentas(cuentas = null) {
  const lista = cuentas === null ? listarCuentas() : (cuentas || []);
  const nodos = lista.map((cuenta) => ({ ...cuenta, hijas: [] }));
  const porId = new Map();
  for (const nodo of nodos) {
    porId.set(identificador(nodo), nodo);
    porId.set(codigoCuenta(nodo), nodo);
  }
  const raices = [];
  for (const nodo of nodos) {
    const padreId = padreCuenta(nodo);
    const padre = padreId ? (porId.get(padreId) ?? null) : null;
    if (padre && padre !== nodo) padre.hijas.push(nodo);
    else raices.push(nodo);
  }
  const ordenar = (items) => items
    .sort((a, b) => codigoCuenta(a).localeCompare(codigoCuenta(b), 'es'))
    .map((item) => ({ ...item, hijas: ordenar(item.hijas) }));
  return ordenar(raices);
}
