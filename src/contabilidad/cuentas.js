import { fechaHoyISO } from './fechas.js';
import { validarCuenta } from './validaciones-cuentas.js';

export { validarCuenta };

function texto(valor) {
  return String(valor ?? '').trim();
}

function listaSegura(cuentas) {
  return Array.isArray(cuentas) ? cuentas : [];
}

function objetoSeguro(datos) {
  return datos !== null && typeof datos === 'object' ? datos : {};
}

function sinTildes(valor) {
  return texto(valor).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function coincide(valor, buscado) {
  if (buscado === undefined || buscado === null || buscado === '') return true;
  if (Array.isArray(buscado)) return buscado.some((elemento) => coincide(valor, elemento));
  return sinTildes(valor).includes(sinTildes(buscado));
}

function generarId(codigo, cuentas) {
  const raiz = `cta-${codigo.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}` || 'cta-cuenta';
  let id = raiz;
  let sufijo = 2;
  while (cuentas.some((cuenta) => String(cuenta?.id ?? '') === id)) {
    id = `${raiz}-${sufijo}`;
    sufijo += 1;
  }
  return id;
}

function cantidadMovimientos(valor) {
  if (Array.isArray(valor)) return valor.length;
  if (typeof valor === 'number' && Number.isFinite(valor)) return valor;
  if (typeof valor === 'boolean') return valor ? 1 : 0;
  return 0;
}

function tieneMovimientos(cuenta) {
  if (cuenta?.tieneMovimientos === true || cuenta?.conMovimientos === true) return true;
  return [
    cuenta?.movimientos,
    cuenta?.lineas,
    cuenta?.asientos,
    cuenta?.cantidadMovimientos,
    cuenta?.totalMovimientos
  ].some((valor) => cantidadMovimientos(valor) > 0);
}

export function codigoExiste(codigo, cuentas, idExcluido = null) {
  const buscado = texto(codigo);
  if (buscado === '') return false;
  const excluir = idExcluido !== null && idExcluido !== undefined && idExcluido !== '';
  return listaSegura(cuentas).some((cuenta) => {
    if (texto(cuenta?.codigo) !== buscado) return false;
    return !(excluir && String(cuenta?.id ?? '') === String(idExcluido));
  });
}

export function obtenerCuenta(id, cuentas) {
  if (id === undefined || id === null || id === '') return null;
  return listaSegura(cuentas).find((cuenta) => String(cuenta?.id ?? '') === String(id)) ?? null;
}

export function listarCuentas(cuentas, filtro = {}) {
  const filtroSeguro = typeof filtro === 'string'
    ? { texto: filtro }
    : objetoSeguro(filtro);
  const busqueda = sinTildes(filtroSeguro.texto ?? filtroSeguro.busqueda ?? '');

  return listaSegura(cuentas).filter((cuenta) => {
    if (busqueda !== '' && ![cuenta?.codigo, cuenta?.nombre, cuenta?.tipo]
      .some((valor) => sinTildes(valor).includes(busqueda))) return false;
    if (!coincide(cuenta?.codigo, filtroSeguro.codigo)) return false;
    if (!coincide(cuenta?.nombre, filtroSeguro.nombre)) return false;
    if (!coincide(cuenta?.tipo, filtroSeguro.tipo)) return false;
    if (!coincide(cuenta?.naturaleza, filtroSeguro.naturaleza)) return false;
    if (filtroSeguro.activa !== undefined && filtroSeguro.activa !== null) {
      const esperada = typeof filtroSeguro.activa === 'string'
        ? filtroSeguro.activa === 'true'
        : Boolean(filtroSeguro.activa);
      if ((cuenta?.activa !== false) !== esperada) return false;
    }
    return true;
  });
}

export function crearCuenta(datos, cuentas, fechaActual = fechaHoyISO()) {
  const lista = listaSegura(cuentas);
  const entrada = objetoSeguro(datos);
  const fecha = fechaHoyISO(fechaActual);
  const propuesta = {
    codigo: texto(entrada.codigo),
    nombre: texto(entrada.nombre),
    tipo: texto(entrada.tipo),
    naturaleza: texto(entrada.naturaleza),
    descripcion: texto(entrada.descripcion),
    activa: entrada.activa !== false
  };
  const validacion = validarCuenta(propuesta, lista);
  if (!validacion.valido) return { cuenta: null, errores: validacion.errores };

  return {
    cuenta: {
      id: generarId(propuesta.codigo, lista),
      ...propuesta,
      creadoEn: fecha,
      actualizadoEn: fecha
    },
    errores: {}
  };
}

export function actualizarCuenta(id, cambios, cuentas, fechaActual = fechaHoyISO()) {
  const lista = listaSegura(cuentas);
  const anterior = obtenerCuenta(id, lista);
  if (!anterior) return { cuenta: null, errores: { global: 'No se encontró la cuenta.' } };

  const entrada = objetoSeguro(cambios);
  const fecha = fechaHoyISO(fechaActual);
  const propuesta = {
    ...anterior,
    ...entrada,
    id: anterior.id,
    codigo: texto(entrada.codigo ?? anterior.codigo),
    nombre: texto(entrada.nombre ?? anterior.nombre),
    tipo: texto(entrada.tipo ?? anterior.tipo),
    naturaleza: texto(entrada.naturaleza ?? anterior.naturaleza),
    descripcion: texto(entrada.descripcion ?? anterior.descripcion),
    activa: entrada.activa === undefined ? anterior.activa !== false : entrada.activa !== false,
    creadoEn: anterior.creadoEn ?? '',
    actualizadoEn: fecha
  };
  const validacion = validarCuenta(propuesta, lista);
  if (!validacion.valido) return { cuenta: null, errores: validacion.errores };

  return { cuenta: propuesta, errores: {} };
}

export function eliminarCuenta(id, cuentas) {
  const cuenta = obtenerCuenta(id, listaSegura(cuentas));
  if (!cuenta) return { eliminada: false, errores: { global: 'No se encontró la cuenta.' } };
  if (tieneMovimientos(cuenta)) {
    return {
      eliminada: false,
      errores: { global: 'No se puede eliminar una cuenta con movimientos.' }
    };
  }
  return { eliminada: true, errores: {} };
}
