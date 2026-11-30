import { CLAVES, escribirColeccion, leerColeccion } from './almacenamiento.js';
import { aCentavos } from './dinero.js';
import { MENSAJE_PERIODO_CERRADO, validarEscrituraPeriodo } from './validaciones-periodos.js';
import { validarPago } from './validaciones-pagos.js';
import { calcularCamposModificados, registrarEvento } from './auditoria.js';

function texto(valor) {
  return String(valor ?? '').trim();
}

function centavos(valor) {
  if (typeof valor === 'number' && Number.isInteger(valor)) return valor;
  try {
    return aCentavos(valor);
  } catch {
    return null;
  }
}

function identificador(registro) {
  return registro?.id ?? null;
}

function estadoPago(pago) {
  return texto(pago?.estado ?? pago?.status) || 'pendiente';
}

function tipoPago(pago) {
  return texto(pago?.tipo ?? pago?.type) || 'pago';
}

function fechaPago(pago) {
  return pago?.fecha ?? pago?.date ?? null;
}

function prefijoNumero(tipo) {
  return texto(tipo).toLowerCase() === 'cobro' ? 'COB' : 'PAG';
}

function folioPago(pago) {
  const folio = Number(pago?.folio ?? 0);
  if (Number.isInteger(folio) && folio > 0) return folio;
  const coincidencia = texto(pago?.numero ?? pago?.numeroPago).match(/-(\d+)$/);
  return coincidencia ? Number(coincidencia[1]) : 0;
}

function errorValidacion(resultado) {
  const error = new Error(Object.values(resultado.errores)[0] || 'El pago o cobro no es válido.');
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

function siguienteIdentificador(pagos) {
  let numero = 1;
  while (pagos.some((pago) => identificador(pago) === `pag-${numero}`)) numero += 1;
  return `pag-${numero}`;
}

function nombreEntidad(entidad) {
  return texto(entidad?.nombre ?? entidad?.name ?? entidad?.razonSocial);
}

function resolverEntidad(datos, entidades) {
  const entidadId = datos.entidadId ?? datos.entity_id ?? datos.entidad_id ?? null;
  const entidad = entidadId
    ? entidades.find((item) => (
      item?.entity_id === entidadId || identificador(item) === entidadId || item?.id === entidadId
    )) ?? null
    : null;
  return {
    entidadId,
    tercero: entidad ? nombreEntidad(entidad) : texto(datos.tercero ?? datos.entityName ?? datos.nombreTercero)
  };
}

export function siguienteFolio(tipo = 'pago') {
  const prefijo = prefijoNumero(tipo);
  const pagos = leerColeccion(CLAVES.pagos, []);
  const folios = pagos
    .filter((pago) => prefijoNumero(tipoPago(pago)) === prefijo)
    .map((pago) => folioPago(pago));
  return folios.reduce((maximo, folio) => Math.max(maximo, folio), 0) + 1;
}

export function numeroAutomatico(tipo = 'pago') {
  return `${prefijoNumero(tipo)}-${siguienteFolio(tipo)}`;
}

export function listarPagos() {
  return leerColeccion(CLAVES.pagos, []).map((pago) => ({
    ...pago,
    numero: pago.numero ?? pago.numeroPago ?? '',
    tipo: tipoPago(pago),
    estado: estadoPago(pago),
    fecha: fechaPago(pago),
    vencimiento: pago.vencimiento ?? pago.fechaVencimiento ?? pago.dueDate ?? null,
    monto: centavos(pago.monto ?? pago.amount) ?? 0,
    periodoId: pago.periodoId ?? pago.period_id ?? pago.periodo ?? null
  }));
}

export function obtenerPago(id) {
  return listarPagos().find((pago) => identificador(pago) === id) ?? null;
}

function datosCompletos(datos, pagos, entidades) {
  const tipo = texto(datos.tipo ?? datos.type) || 'pago';
  const folio = datos.folio === undefined || datos.folio === null
    ? siguienteFolio(tipo)
    : Number(datos.folio);
  const numero = datos.numero ?? `${prefijoNumero(tipo)}-${folio}`;
  const { entidadId, tercero } = resolverEntidad(datos, entidades);
  return {
    ...datos,
    folio,
    numero,
    tipo,
    estado: estadoPago(datos),
    entidadId,
    tercero,
    fecha: fechaPago(datos),
    vencimiento: datos.vencimiento ?? datos.fechaVencimiento ?? datos.dueDate ?? null,
    monto: centavos(datos.monto ?? datos.amount),
    asiento_id: datos.asiento_id ?? datos.asientoId ?? datos.idAsiento ?? null,
    id: datos.id ?? null
  };
}

function validarRelacionAsiento(datos, pagos, asientos) {
  const asientoId = datos.asiento_id;
  if (asientoId === null || asientoId === '') return;
  const asiento = asientos.find((item) => (
    item?.id === asientoId || item?.numero === asientoId || item?.numeroAsiento === asientoId
  )) ?? null;
  if (asiento && asiento.pagoId && asiento.pagoId !== datos.id) {
    throw new Error('El asiento ya está vinculado a otro pago o cobro.');
  }
  const duplicado = pagos.find((pago) => (
    identificador(pago) !== datos.id
    && (pago.asiento_id ?? pago.asientoId ?? pago.idAsiento ?? null) === asientoId
  ));
  if (duplicado) throw new Error('El asiento ya está vinculado a otro pago o cobro.');
}

function construirPago(datos, id) {
  const pago = {
    ...datos,
    id,
    numero: datos.numero,
    folio: Number(datos.folio),
    tipo: tipoPago(datos),
    tercero: datos.tercero,
    entidadId: datos.entidadId ?? null,
    concepto: texto(datos.concepto ?? datos.concept ?? datos.notes ?? datos.notas),
    monto: centavos(datos.monto) ?? 0,
    estado: estadoPago(datos),
    fecha: datos.fecha,
    vencimiento: datos.vencimiento,
    fechaVencimiento: datos.vencimiento,
    cuentaId: datos.cuentaId ?? datos.cuenta_id ?? null,
    periodoId: datos.periodoId ?? datos.period_id ?? null,
    asiento_id: datos.asiento_id ?? null,
    creadoEn: datos.creadoEn ?? new Date().toISOString(),
    actualizadoEn: new Date().toISOString()
  };
  delete pago.amount;
  delete pago.date;
  delete pago.dueDate;
  delete pago.status;
  delete pago.type;
  delete pago.document_id;
  delete pago.documentId;
  delete pago.idDocumento;
  return pago;
}

export function crearPago(datos = {}, sesion = null) {
  const pagos = leerColeccion(CLAVES.pagos, []);
  const entidades = leerColeccion(CLAVES.entidades, []);
  const periodos = leerColeccion(CLAVES.periodos, []);
  const asientos = leerColeccion(CLAVES.asientos, []);
  const completo = datosCompletos(datos, pagos, entidades);
  const resultado = validarPago(completo, entidades, periodos, asientos);
  if (!resultado.valido) throw errorValidacion(resultado);
  validarRelacionAsiento(completo, pagos, asientos);
  if (!validarEscrituraPeriodo(completo.fecha, completo.fecha, periodos).valido) {
    throw new Error(MENSAJE_PERIODO_CERRADO);
  }
  const pago = construirPago(completo, datos.id ?? siguienteIdentificador(pagos));
  escribirColeccion(CLAVES.pagos, [...pagos, pago]);
  registrarEvento({
    accion: 'crear',
    tipoMovimiento: 'pago',
    movimiento: pago,
    sesion,
    camposModificados: []
  });
  despacharEvento('pagos:estado-cambiado', {
    pagoId: pago.id,
    estadoAnterior: '',
    estadoNuevo: pago.estado
  });
  return pago;
}

export function actualizarPago(id, cambios = {}, sesion = null) {
  const pagos = leerColeccion(CLAVES.pagos, []);
  const indice = pagos.findIndex((pago) => identificador(pago) === id);
  if (indice < 0) throw new Error('No se encontró el pago o cobro.');
  const anterior = pagos[indice];
  if (estadoPago(anterior) === 'anulado') throw new Error('El pago o cobro está anulado y no se puede modificar.');
  if (estadoPago(anterior) === 'pagado') throw new Error('El pago o cobro ya está pagado y no se puede modificar.');
  const periodos = leerColeccion(CLAVES.periodos, []);
  const entidades = leerColeccion(CLAVES.entidades, []);
  const asientos = leerColeccion(CLAVES.asientos, []);
  const fechaOriginal = fechaPago(anterior);
  const fechaNueva = cambios.fecha ?? cambios.date ?? fechaOriginal;
  const escritura = validarEscrituraPeriodo(fechaOriginal, fechaNueva, periodos);
  if (!escritura.valido) throw new Error(escritura.mensaje);

  const completo = datosCompletos({ ...anterior, ...cambios, id }, pagos, entidades);
  const resultado = validarPago({ ...completo, fechaOriginal }, entidades, periodos, asientos);
  if (!resultado.valido) throw errorValidacion(resultado);
  validarRelacionAsiento(completo, pagos, asientos);

  const pago = construirPago(completo, id);
  pago.creadoEn = anterior.creadoEn ?? pago.creadoEn;
  pago.actualizadoEn = new Date().toISOString();
  const copia = [...pagos];
  copia[indice] = pago;
  escribirColeccion(CLAVES.pagos, copia);

  const campos = calcularCamposModificados(anterior, cambios);
  registrarEvento({ accion: 'editar', tipoMovimiento: 'pago', movimiento: pago, sesion, camposModificados: campos });
  return pago;
}

function cambiarEstado(id, estadoNuevo, sesion, accion) {
  const pagos = leerColeccion(CLAVES.pagos, []);
  const indice = pagos.findIndex((pago) => identificador(pago) === id);
  if (indice < 0) throw new Error('No se encontró el pago o cobro.');
  const anterior = pagos[indice];
  const estadoAnterior = estadoPago(anterior);
  if (estadoAnterior === estadoNuevo) {
    throw new Error(estadoNuevo === 'anulado'
      ? 'El pago o cobro ya está anulado.'
      : 'El pago o cobro ya está pagado.');
  }
  if (estadoAnterior === 'anulado') throw new Error('El pago o cobro está anulado y no se puede modificar.');
  if (estadoAnterior === 'pagado') {
    throw new Error(accion === 'anular'
      ? 'El pago o cobro ya está pagado y no se puede anular.'
      : 'El pago o cobro ya está pagado y no se puede modificar.');
  }
  const periodos = leerColeccion(CLAVES.periodos, []);
  const escritura = validarEscrituraPeriodo(fechaPago(anterior), fechaPago(anterior), periodos);
  if (!escritura.valido) throw new Error(escritura.mensaje);

  const pago = { ...anterior, estado: estadoNuevo, status: estadoNuevo, actualizadoEn: new Date().toISOString() };
  const copia = [...pagos];
  copia[indice] = pago;
  escribirColeccion(CLAVES.pagos, copia);
  registrarEvento({
    accion,
    tipoMovimiento: 'pago',
    movimiento: pago,
    sesion,
    camposModificados: [{ campo: 'estado', valorAnterior, valorNuevo: estadoNuevo }]
  });
  despacharEvento('pagos:estado-cambiado', { pagoId: id, estadoAnterior, estadoNuevo });
  return pago;
}

export function marcarPagado(id, sesion = null) {
  return cambiarEstado(id, 'pagado', sesion, 'editar');
}

export function marcarAnulado(id, sesion = null) {
  return cambiarEstado(id, 'anulado', sesion, 'anular');
}
