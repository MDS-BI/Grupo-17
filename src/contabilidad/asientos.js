import { CLAVES, escribirColeccion, leerColeccion } from './almacenamiento.js';
import { aCentavos, sumarCentavos } from './dinero.js';
import { MENSAJE_PERIODO_CERRADO, periodoPorFecha, validarEscrituraPeriodo } from './validaciones-periodos.js';
import { validarAsiento } from './validaciones-asientos.js';
import { calcularCamposModificados, registrarEvento } from './auditoria.js';

function texto(valor) {
  return String(valor ?? '').trim();
}

function centavos(valor) {
  if (typeof valor === 'number' && Number.isInteger(valor)) return valor;
  try {
    return aCentavos(valor);
  } catch {
    return 0;
  }
}

function identificador(registro) {
  return registro?.id ?? null;
}

function estadoAsiento(asiento) {
  return texto(asiento?.estado ?? asiento?.status) || 'borrador';
}

function fechaAsiento(asiento) {
  return asiento?.fecha ?? asiento?.date ?? null;
}

function serieAsiento(asiento) {
  return texto(asiento?.serie ?? asiento?.series) || 'DI';
}

function folioAsiento(asiento) {
  const folio = Number(asiento?.folio ?? 0);
  if (Number.isInteger(folio) && folio > 0) return folio;
  const coincidencia = texto(asiento?.numero ?? asiento?.numeroAsiento).match(/-(\d+)$/);
  return coincidencia ? Number(coincidencia[1]) : 0;
}

function errorValidacion(resultado) {
  const error = new Error(Object.values(resultado.errores)[0] || 'El asiento no es válido.');
  error.errores = resultado.errores;
  return error;
}

function despacharEvento(nombre, detalle) {
  const ventana = globalThis.window;
  if (!ventana || typeof ventana.dispatchEvent !== 'function') return;
  const evento = typeof ventana.CustomEvent === 'function'
    ? new ventana.CustomEvent(nombre, { detail: detalle })
    : new ventana.Event(nombre);
  ventana.dispatchEvent(evento);
}

function siguienteIdentificador(asientos, prefijo) {
  let numero = 1;
  while (asientos.some((asiento) => identificador(asiento) === `${prefijo}-${numero}`)) numero += 1;
  return `${prefijo}-${numero}`;
}

function normalizarLinea(linea, indice, numeroAsiento) {
  return {
    ...linea,
    id: linea?.id ?? `lin-${indice + 1}`,
    asientoId: linea?.asientoId ?? linea?.asiento_id ?? null,
    numeroAsiento: numeroAsiento,
    cuentaId: linea?.cuentaId ?? linea?.cuenta_id ?? linea?.idCuenta ?? linea?.cuenta ?? null,
    debe: centavos(linea?.debe ?? linea?.debit ?? linea?.debito ?? 0),
    haber: centavos(linea?.haber ?? linea?.credit ?? linea?.credito ?? 0),
    descripcion: texto(linea?.descripcion ?? linea?.concepto ?? linea?.glosa),
    orden: Number(linea?.orden ?? indice + 1)
  };
}

export function totalesAsiento(lineas = []) {
  const totalDebit = sumarCentavos((lineas || []).map((linea) => centavos(
    linea?.debe ?? linea?.debit ?? linea?.debito ?? 0
  )));
  const totalCredit = sumarCentavos((lineas || []).map((linea) => centavos(
    linea?.haber ?? linea?.credit ?? linea?.credito ?? 0
  )));
  return { totalDebit, totalCredit, totalDebe: totalDebit, totalHaber: totalCredit };
}

export function siguienteFolio(series = 'DI') {
  const serie = texto(series).toUpperCase() || 'DI';
  const asientos = leerColeccion(CLAVES.asientos, []);
  const folios = asientos
    .filter((asiento) => serieAsiento(asiento).toUpperCase() === serie)
    .map((asiento) => folioAsiento(asiento));
  return folios.reduce((maximo, folio) => Math.max(maximo, folio), 0) + 1;
}

export function listarAsientos() {
  return leerColeccion(CLAVES.asientos, []).map((asiento) => ({
    ...asiento,
    numero: asiento.numero ?? asiento.numeroAsiento ?? '',
    numeroAsiento: asiento.numeroAsiento ?? asiento.numero ?? '',
    estado: estadoAsiento(asiento),
    fecha: fechaAsiento(asiento),
    periodoId: asiento.periodoId ?? asiento.period_id ?? asiento.periodo ?? null
  }));
}

export function listarLineas() {
  return leerColeccion(CLAVES.lineas, []);
}

export function obtenerAsiento(id) {
  return listarAsientos().find((asiento) => identificador(asiento) === id) ?? null;
}

export function crearAsiento(datos = {}, lineas = [], sesion = null) {
  const asientos = leerColeccion(CLAVES.asientos, []);
  const lineasExistentes = leerColeccion(CLAVES.lineas, []);
  const cuentas = leerColeccion(CLAVES.cuentas, []);
  const periodos = leerColeccion(CLAVES.periodos, []);
  const serie = texto(datos.serie ?? datos.series ?? 'DI').toUpperCase() || 'DI';
  const folio = datos.folio === undefined || datos.folio === null
    ? siguienteFolio(serie)
    : Number(datos.folio);
  const numero = `${serie}-${folio}`;
  const fecha = datos.fecha ?? datos.date ?? null;
  const periodoId = datos.periodoId ?? datos.period_id
    ?? (periodoPorFecha(fecha, periodos)?.id ?? null);
  const lineasNormalizadas = (Array.isArray(lineas) && lineas.length > 0 ? lineas : datos.lineas ?? [])
    .map((linea, indice) => normalizarLinea(linea, indice, numero));
  const datosValidados = { ...datos, serie, folio, numero, estado: 'borrador', periodoId };
  const resultado = validarAsiento(datosValidados, lineasNormalizadas, cuentas, periodos);
  if (!resultado.valido) throw errorValidacion(resultado);
  if (!validarEscrituraPeriodo(fecha, fecha, periodos).valido) {
    throw new Error(MENSAJE_PERIODO_CERRADO);
  }

  const ahora = new Date().toISOString();
  const asiento = {
    ...datosValidados,
    id: datos.id ?? siguienteIdentificador(asientos, 'as'),
    numero,
    numeroAsiento: numero,
    folio,
    serie,
    fecha,
    descripcion: texto(datos.descripcion ?? datos.concepto ?? datos.glosa),
    periodoId,
    estado: 'borrador',
    totalDebe: resultado.totalDebit,
    totalHaber: resultado.totalCredit,
    totalDebit: resultado.totalDebit,
    totalCredit: resultado.totalCredit,
    creadoEn: ahora,
    actualizadoEn: ahora
  };
  delete asiento.date;
  delete asiento.status;
  delete asiento.lineas;
  delete asiento.detalle;

  const lineasGuardadas = lineasNormalizadas.map((linea, indice) => ({
    ...linea,
    id: `lin-${folio}-${indice + 1}-${lineasExistentes.length + 1}`,
    asientoId: asiento.id
  }));

  escribirColeccion(CLAVES.asientos, [...asientos, asiento]);
  escribirColeccion(CLAVES.lineas, [...lineasExistentes, ...lineasGuardadas]);
  registrarEvento({
    accion: 'crear',
    tipoMovimiento: 'asiento',
    movimiento: asiento,
    sesion,
    camposModificados: []
  });
  return asiento;
}

export function actualizarAsiento(id, cambios = {}, sesion = null) {
  const asientos = leerColeccion(CLAVES.asientos, []);
  const indice = asientos.findIndex((asiento) => identificador(asiento) === id);
  if (indice < 0) throw new Error('No se encontró el asiento.');
  if (estadoAsiento(asientos[indice]) !== 'borrador') {
    throw new Error('Solo los asientos en borrador se pueden modificar.');
  }
  const periodos = leerColeccion(CLAVES.periodos, []);
  const cuentas = leerColeccion(CLAVES.cuentas, []);
  const lineasExistentes = leerColeccion(CLAVES.lineas, []);
  const fechaOriginal = fechaAsiento(asientos[indice]);
  const fechaNueva = cambios.fecha ?? cambios.date ?? fechaOriginal;
  const escritura = validarEscrituraPeriodo(fechaOriginal, fechaNueva, periodos);
  if (!escritura.valido) throw new Error(escritura.mensaje);

  const serie = texto(cambios.serie ?? cambios.series ?? serieAsiento(asientos[indice])).toUpperCase() || 'DI';
  const folio = Number(cambios.folio ?? folioAsiento(asientos[indice]));
  const numero = `${serie}-${folio}`;
  const datoCombinado = { ...asientos[indice], ...cambios, id, serie, folio, numero, estado: 'borrador' };
  const cambioLineas = cambios.lineas ?? cambios.detalle;
  const lineasBase = Array.isArray(cambioLineas)
    ? cambioLineas
    : lineasExistentes.filter((linea) => linea.asientoId === id || linea.asiento_id === id);
  const lineasNormalizadas = lineasBase.map((linea, indiceLinea) => normalizarLinea(
    linea,
    indiceLinea,
    numero
  ));
  const resultado = validarAsiento(
    { ...datoCombinado, fechaOriginal, periodoId: datoCombinado.periodoId ?? null },
    lineasNormalizadas,
    cuentas,
    periodos
  );
  if (!resultado.valido) throw errorValidacion(resultado);

  const asiento = {
    ...datoCombinado,
    numero,
    numeroAsiento: numero,
    serie,
    folio,
    estado: 'borrador',
    totalDebe: resultado.totalDebit,
    totalHaber: resultado.totalCredit,
    totalDebit: resultado.totalDebit,
    totalCredit: resultado.totalCredit,
    actualizadoEn: new Date().toISOString()
  };
  delete asiento.date;
  delete asiento.status;
  delete asiento.lineas;
  delete asiento.detalle;

  const copiaAsientos = [...asientos];
  copiaAsientos[indice] = asiento;
  const copiaLineas = [
    ...lineasExistentes.filter((linea) => linea.asientoId !== id && linea.asiento_id !== id),
    ...lineasNormalizadas.map((linea) => ({ ...linea, asientoId: id }))
  ];
  escribirColeccion(CLAVES.asientos, copiaAsientos);
  escribirColeccion(CLAVES.lineas, copiaLineas);

  const campos = calcularCamposModificados(asientos[indice], cambios);
  registrarEvento({ accion: 'editar', tipoMovimiento: 'asiento', movimiento: asiento, sesion, camposModificados: campos });
  return asiento;
}

export function aprobarAsiento(id, sesion = null) {
  const asientos = leerColeccion(CLAVES.asientos, []);
  const indice = asientos.findIndex((asiento) => identificador(asiento) === id);
  if (indice < 0) throw new Error('No se encontró el asiento.');
  if (estadoAsiento(asientos[indice]) !== 'borrador') throw new Error('El asiento no está en borrador.');
  const periodos = leerColeccion(CLAVES.periodos, []);
  const escritura = validarEscrituraPeriodo(fechaAsiento(asientos[indice]), fechaAsiento(asientos[indice]), periodos);
  if (!escritura.valido) throw new Error(escritura.mensaje);
  const asiento = {
    ...asientos[indice],
    estado: 'aprobado',
    status: 'aprobado',
    actualizadoEn: new Date().toISOString()
  };
  const copia = [...asientos];
  copia[indice] = asiento;
  escribirColeccion(CLAVES.asientos, copia);
  registrarEvento({
    accion: 'editar',
    tipoMovimiento: 'asiento',
    movimiento: asiento,
    sesion,
    camposModificados: [{ campo: 'estado', valorAnterior: 'borrador', valorNuevo: 'aprobado' }]
  });
  despacharEvento('asientos:estado-cambiado', {
    asientoId: id,
    estadoAnterior: 'borrador',
    estadoNuevo: 'aprobado'
  });
  return asiento;
}

export function anularAsiento(id, sesion = null) {
  const asientos = leerColeccion(CLAVES.asientos, []);
  const indice = asientos.findIndex((asiento) => identificador(asiento) === id);
  if (indice < 0) throw new Error('No se encontró el asiento.');
  const estadoAnterior = estadoAsiento(asientos[indice]);
  if (estadoAnterior === 'anulado' || estadoAnterior === 'cancelado') {
    throw new Error('El asiento ya está anulado.');
  }
  const periodos = leerColeccion(CLAVES.periodos, []);
  const escritura = validarEscrituraPeriodo(fechaAsiento(asientos[indice]), fechaAsiento(asientos[indice]), periodos);
  if (!escritura.valido) throw new Error(escritura.mensaje);
  const asiento = {
    ...asientos[indice],
    estado: 'anulado',
    status: 'anulado',
    actualizadoEn: new Date().toISOString()
  };
  const copia = [...asientos];
  copia[indice] = asiento;
  escribirColeccion(CLAVES.asientos, copia);
  registrarEvento({
    accion: 'anular',
    tipoMovimiento: 'asiento',
    movimiento: asiento,
    sesion,
    camposModificados: [{ campo: 'estado', valorAnterior, valorNuevo: 'anulado' }]
  });
  despacharEvento('asientos:estado-cambiado', { asientoId: id, estadoAnterior, estadoNuevo: 'anulado' });
  return asiento;
}

export function eliminarAsiento(id, sesion = null) {
  const asientos = leerColeccion(CLAVES.asientos, []);
  const asiento = asientos.find((item) => identificador(item) === id);
  if (!asiento) throw new Error('No se encontró el asiento.');
  if (estadoAsiento(asiento) !== 'borrador') {
    throw new Error('El asiento no se puede eliminar; debe anularse.');
  }
  const periodos = leerColeccion(CLAVES.periodos, []);
  const escritura = validarEscrituraPeriodo(fechaAsiento(asiento), fechaAsiento(asiento), periodos);
  if (!escritura.valido) throw new Error(escritura.mensaje);
  escribirColeccion(CLAVES.asientos, asientos.filter((item) => identificador(item) !== id));
  escribirColeccion(
    CLAVES.lineas,
    leerColeccion(CLAVES.lineas, []).filter((linea) => linea.asientoId !== id && linea.asiento_id !== id)
  );
  escribirColeccion(
    CLAVES.auditoria,
    leerColeccion(CLAVES.auditoria, []).filter((evento) => (
      (evento?.movimientoId ?? evento?.entidadId) !== id
    ))
  );
  return asiento;
}
