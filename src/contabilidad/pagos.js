import { compararFechas, fechaHoyISO, validarFechaISO } from './fechas.js';
import {
  estadoPersistidoDe,
  fechaVencimientoDe,
  mensajesPagos,
  montoCentavosDe,
  validarPago,
  validarPeriodoEditable
} from './validaciones-pagos.js';

function texto(valor) {
  return String(valor ?? '').trim();
}

function copiar(pago) {
  return pago && typeof pago === 'object' ? { ...pago } : pago;
}

function valorDe(datos, nombres) {
  for (const nombre of nombres) {
    if (datos[nombre] !== undefined) return datos[nombre];
  }
  return undefined;
}

function numeroDe(datos) {
  if (texto(datos.numero) !== '') return texto(datos.numero);
  const serie = texto(datos.serie);
  const folio = datos.folio;
  if (serie !== '' || folio !== undefined) return [serie, texto(folio)].filter((parte) => parte !== '').join('-');
  return '';
}

function aplicarCambios(destino, datos) {
  const campos = [
    ['numero', ['numero']],
    ['tipo', ['tipo']],
    ['fecha', ['fecha', 'date']],
    ['vencimiento', ['vencimiento', 'fechaVencimiento']],
    ['entidadTipo', ['entidadTipo', 'tipoEntidad']],
    ['entidadId', ['entidadId', 'entidad_id', 'entityId', 'entity_id']],
    ['entidadNombre', ['entidadNombre', 'nombreEntidad', 'entityName']],
    ['cuentaId', ['cuentaId', 'cuenta_id', 'accountId']],
    ['metodo', ['metodo', 'method']],
    ['montoCentavos', ['montoCentavos', 'monto', 'amount']],
    ['notas', ['notas']],
    ['estado', ['estado', 'status']],
    ['asientoId', ['asientoId', 'asiento_id']]
  ];
  for (const [clave, nombres] of campos) {
    const valor = valorDe(datos, nombres);
    if (valor !== undefined) destino[clave] = valor;
  }
}

function finalizar(destino, referencia) {
  destino.monto = montoCentavosDe(destino);
  destino.montoCentavos = destino.monto;
  destino.estado = estadoPersistidoDe(destino);
  destino.actualizadoEn = referencia;
  return destino;
}

function resolverContexto(fechaActual, periodos) {
  if (Array.isArray(fechaActual)) return { referencia: fechaHoyISO(), periodos: fechaActual };
  return { referencia: fechaHoyISO(fechaActual), periodos: Array.isArray(periodos) ? periodos : [] };
}

function siguienteId(pagos) {
  let mayor = 0;
  for (const pago of Array.isArray(pagos) ? pagos : []) {
    const coincidencia = /^pag-(\d+)$/.exec(texto(pago?.id));
    if (coincidencia) mayor = Math.max(mayor, Number(coincidencia[1]));
  }
  return `pag-${String(mayor + 1).padStart(4, '0')}`;
}

function siguienteNumero(pagos, tipo) {
  const prefijo = tipo === 'cobro' ? 'COB' : 'PAG';
  let mayor = 1000;
  for (const pago of Array.isArray(pagos) ? pagos : []) {
    const coincidencia = /^(?:COB|PAG)-(\d+)$/.exec(texto(pago?.numero));
    if (coincidencia) mayor = Math.max(mayor, Number(coincidencia[1]));
  }
  return `${prefijo}-${mayor + 1}`;
}

function idExiste(id, pagos) {
  return (Array.isArray(pagos) ? pagos : []).some((pago) => texto(pago?.id) === id);
}

function numeroExiste(numero, pagos, idExcluido = '') {
  return (Array.isArray(pagos) ? pagos : [])
    .some((pago) => texto(pago?.id) !== idExcluido && texto(pago?.numero) === numero);
}

export function obtenerPago(id, pagos = []) {
  const pago = (Array.isArray(pagos) ? pagos : []).find((item) => texto(item?.id) === texto(id));
  return pago ? copiar(pago) : null;
}

export function listarPagos(pagos = []) {
  return (Array.isArray(pagos) ? pagos : []).map(copiar);
}

export function crearPago(datos = {}, pagos = [], cuentas = [], periodos = [], fechaActual = fechaHoyISO(), usuarioRut = '') {
  const origen = datos && typeof datos === 'object' ? datos : {};
  const referencia = fechaHoyISO(fechaActual) || '';
  const tipo = texto(valorDe(origen, ['tipo'])) || 'pago';
  const pago = {
    id: texto(origen.id) || siguienteId(pagos),
    numero: numeroDe(origen) || siguienteNumero(pagos, tipo),
    tipo,
    fecha: '',
    vencimiento: '',
    entidadTipo: 'otro',
    entidadId: '',
    entidadNombre: '',
    cuentaId: '',
    metodo: 'transferencia',
    montoCentavos: 0,
    notas: '',
    estado: 'pendiente',
    asientoId: null,
    creadoPor: usuarioRut,
    creadoEn: referencia,
    actualizadoEn: referencia
  };
  aplicarCambios(pago, origen);
  finalizar(pago, referencia);

  const errores = {};
  if (idExiste(pago.id, pagos)) errores.id = 'El identificador del pago o cobro ya está registrado.';
  if (numeroExiste(pago.numero, pagos)) errores.numero = mensajesPagos.numeroDuplicado;
  Object.assign(errores, validarPago(pago, cuentas, periodos, referencia).errores);
  if (Object.keys(errores).length > 0) return { pago: null, errores };
  return { pago, errores: {} };
}

export function actualizarPago(id, datos = {}, pagos = [], cuentas = [], periodos = [], fechaActual = fechaHoyISO()) {
  const { referencia, periodos: periodosValidos } = resolverContexto(fechaActual, periodos);
  const anterior = obtenerPago(id, pagos);
  if (!anterior) return { pago: null, errores: { id: mensajesPagos.pagoInexistente } };

  const origen = datos && typeof datos === 'object' ? datos : {};
  const actualizado = { ...anterior };
  const numero = numeroDe(origen);
  if (numero !== '') actualizado.numero = numero;
  aplicarCambios(actualizado, origen);
  finalizar(actualizado, referencia);
  actualizado.id = anterior.id;
  actualizado.creadoPor = anterior.creadoPor ?? '';
  actualizado.creadoEn = anterior.creadoEn ?? '';

  const errores = {};
  if (numeroExiste(actualizado.numero, pagos, anterior.id)) errores.numero = mensajesPagos.numeroDuplicado;
  const errorPeriodo = validarPeriodoEditable(anterior, periodosValidos);
  if (errorPeriodo) errores.periodo = errorPeriodo;
  Object.assign(errores, validarPago(actualizado, cuentas, periodosValidos, referencia).errores);
  if (Object.keys(errores).length > 0) return { pago: null, errores };
  return { pago: actualizado, errores: {} };
}

export function eliminarPago(id, pagos = [], fechaActual = fechaHoyISO(), periodos = []) {
  const { periodos: periodosValidos } = resolverContexto(fechaActual, periodos);
  const pago = obtenerPago(id, pagos);
  const actuales = listarPagos(pagos);
  if (!pago) return { pago: null, pagos: actuales, errores: { id: mensajesPagos.pagoInexistente } };
  const errorPeriodo = validarPeriodoEditable(pago, periodosValidos);
  if (errorPeriodo) return { pago: null, pagos: actuales, errores: { periodo: errorPeriodo } };
  return { pago, pagos: actuales.filter((item) => item.id !== pago.id), errores: {} };
}

function cambiarEstado(id, estado, pagos, fechaActual, periodos) {
  const { referencia, periodos: periodosValidos } = resolverContexto(fechaActual, periodos);
  const pago = obtenerPago(id, pagos);
  const actuales = listarPagos(pagos);
  if (!pago) return { pago: null, pagos: actuales, errores: { id: mensajesPagos.pagoInexistente } };
  if (estadoPersistidoDe(pago) === 'anulado' && estado !== 'anulado') {
    return { pago: null, pagos: actuales, errores: { estado: 'No se puede modificar un pago o cobro anulado.' } };
  }
  const errorPeriodo = validarPeriodoEditable(pago, periodosValidos);
  if (errorPeriodo) return { pago: null, pagos: actuales, errores: { periodo: errorPeriodo } };
  const actualizado = { ...pago, estado, actualizadoEn: referencia };
  return {
    pago: actualizado,
    pagos: actuales.map((item) => (item.id === actualizado.id ? copiar(actualizado) : item)),
    errores: {}
  };
}

export function marcarPagado(id, pagos = [], fechaActual = fechaHoyISO(), periodos = []) {
  return cambiarEstado(id, 'pagado', pagos, fechaActual, periodos);
}

export function anularPago(id, pagos = [], fechaActual = fechaHoyISO(), periodos = []) {
  return cambiarEstado(id, 'anulado', pagos, fechaActual, periodos);
}

export function calcularEstadoPago(pago, fechaActual = fechaHoyISO()) {
  const estado = estadoPersistidoDe(pago);
  if (estado !== 'pendiente') return estado;
  const vencimiento = fechaVencimientoDe(pago);
  const referencia = fechaHoyISO(fechaActual);
  if (validarFechaISO(vencimiento) && validarFechaISO(referencia) && compararFechas(vencimiento, referencia) < 0) {
    return 'vencido';
  }
  return 'pendiente';
}
