import { CLAVES, leerColeccion, escribirColeccion } from './almacenamiento.js';
import { formatearFechaHora } from './fechas.js';
import { obtenerSesion } from './sesion.js';

const CAMPOS_IGNORADOS = new Set([
  'id',
  'creadoEn',
  'actualizadoEn',
  'createdAt',
  'updatedAt',
  'fechaHora',
  'fechaHoraVisible'
]);

function texto(valor) {
  return String(valor ?? '').trim();
}

function tipoMovimientoValido(valor) {
  const tipo = texto(valor).toLowerCase();
  if (['asiento', 'asientos'].includes(tipo)) return 'asiento';
  if (['pago', 'pagos', 'cobro', 'cobros'].includes(tipo)) return 'pago';
  return '';
}

function numeroDesdeDetalle(detalle) {
  const coincidencia = texto(detalle).match(/\b(?:DI|PAG|COB)-\d+\b/);
  return coincidencia ? coincidencia[0] : '';
}

function normalizarEvento(evento) {
  const fechaHora = evento?.fechaHora ?? evento?.fecha ?? '';
  let accion = texto(evento?.accion).toLowerCase();
  if (accion === 'cambiarEstado' || accion === 'cambiarestado') {
    accion = /anul/i.test(texto(evento?.detalle)) ? 'anular' : 'editar';
  }
  return {
    ...evento,
    fechaHora,
    fechaHoraVisible: formatearFechaHora(fechaHora),
    accion,
    tipoMovimiento: tipoMovimientoValido(evento?.tipoMovimiento ?? evento?.entidad),
    movimientoId: evento?.movimientoId ?? evento?.entidadId ?? null,
    numero: evento?.numero ?? numeroDesdeDetalle(evento?.detalle),
    camposModificados: Array.isArray(evento?.camposModificados) ? evento.camposModificados : []
  };
}

function valorIgual(primero, segundo) {
  if (primero === segundo) return true;
  try {
    return JSON.stringify(primero) === JSON.stringify(segundo);
  } catch {
    return false;
  }
}

export function calcularCamposModificados(anterior = {}, cambios = {}) {
  const origen = anterior && typeof anterior === 'object' ? anterior : {};
  const propuestos = cambios && typeof cambios === 'object' ? cambios : {};
  return Object.keys(propuestos)
    .filter((campo) => !CAMPOS_IGNORADOS.has(campo))
    .filter((campo) => propuestos[campo] !== undefined)
    .filter((campo) => !valorIgual(origen[campo], propuestos[campo]))
    .map((campo) => ({
      campo,
      valorAnterior: origen[campo] ?? null,
      valorNuevo: propuestos[campo]
    }));
}

export function listarEventos(filtros = {}) {
  const eventos = leerColeccion(CLAVES.auditoria, []).map(normalizarEvento);
  const tipo = tipoMovimientoValido(filtros?.tipoMovimiento ?? filtros?.tipo);
  const accion = texto(filtros?.accion).toLowerCase();
  const usuario = texto(filtros?.usuario ?? filtros?.usuarioRut).toLowerCase();
  const movimientoId = filtros?.movimientoId ?? null;

  const filtrados = eventos.filter((evento) => {
    if (tipo && evento.tipoMovimiento !== tipo) return false;
    if (accion && evento.accion !== accion) return false;
    if (usuario && !texto(evento.usuarioRut).toLowerCase().includes(usuario)
      && !texto(evento.usuarioNombre).toLowerCase().includes(usuario)) return false;
    if (movimientoId && evento.movimientoId !== movimientoId) return false;
    return true;
  });

  return filtrados.sort((primero, segundo) => {
    const porFecha = texto(segundo.fechaHora).localeCompare(texto(primero.fechaHora));
    if (porFecha !== 0) return porFecha;
    return texto(segundo.id).localeCompare(texto(primero.id), 'es');
  });
}

export function historialPorMovimiento(tipoMovimiento, movimientoId) {
  return listarEventos({ tipoMovimiento, movimientoId });
}

export function puedeConsultarAuditoria(sesion = obtenerSesion()) {
  const rolId = sesion?.rolId ?? sesion?.rol_id ?? sesion?.rol ?? null;
  return rolId === 'auditor';
}

export function formatearFechaHoraEvento(evento) {
  return formatearFechaHora(evento?.fechaHora ?? evento?.fecha ?? '');
}

export function registrarEvento({
  accion,
  tipoMovimiento,
  movimiento = {},
  sesion = null,
  camposModificados = []
} = {}) {
  const accionNormalizada = texto(accion).toLowerCase();
  const tipo = tipoMovimientoValido(tipoMovimiento);
  if (!['crear', 'editar', 'anular'].includes(accionNormalizada) || !tipo) return null;

  const movimientoId = movimiento?.id ?? movimiento?.movimientoId ?? null;
  if (!movimientoId) return null;
  const campos = Array.isArray(camposModificados)
    ? camposModificados.filter((campo) => campo && campo.campo)
    : [];
  if (accionNormalizada === 'editar' && campos.length === 0) return null;

  const historial = historialPorMovimiento(tipo, movimientoId);
  if (accionNormalizada === 'anular' && historial.some((evento) => evento.accion === 'anular')) return null;

  const sesionEfectiva = sesion ?? obtenerSesion();
  const numero = movimiento?.numero ?? movimiento?.numeroAsiento ?? '';
  const fechaHora = new Date().toISOString();
  const eventos = leerColeccion(CLAVES.auditoria, []);
  const evento = normalizarEvento({
    id: `aud-${Date.now()}-${eventos.length + 1}`,
    fechaHora,
    accion: accionNormalizada,
    tipoMovimiento: tipo,
    movimientoId,
    numero,
    usuarioRut: sesionEfectiva?.rutVisible ?? sesionEfectiva?.rut ?? '',
    usuarioNombre: sesionEfectiva?.nombre ?? '',
    rolId: sesionEfectiva?.rolId ?? sesionEfectiva?.rol_id ?? sesionEfectiva?.rol ?? '',
    rolNombre: sesionEfectiva?.rolNombre ?? '',
    camposModificados: campos,
    detalle: accionNormalizada === 'crear'
      ? `Registró el ${tipo} ${numero}.`
      : accionNormalizada === 'anular'
        ? `Anuló el ${tipo} ${numero}.`
        : `Editó el ${tipo} ${numero}.`
  });
  escribirColeccion(CLAVES.auditoria, [...eventos, evento]);
  return evento;
}
