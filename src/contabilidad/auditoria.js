import { compararFechas, fechaHoyISO } from './fechas.js';
import { puedeVerAuditoria } from './permisos.js';

const ACCIONES_EVENTO = new Set(['crear', 'editar', 'aprobar', 'anular', 'eliminar']);

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function siguienteId(eventos) {
  let consecutivo = 0;
  for (const evento of eventos) {
    const coincide = /^aud-(\d+)$/.exec(String(evento?.id ?? ''));
    if (coincide) consecutivo = Math.max(consecutivo, Number(coincide[1]));
  }
  return `aud-${String(consecutivo + 1).padStart(4, '0')}`;
}

function texto(valor) {
  return String(valor ?? '').trim();
}

function huboCambios(campos) {
  return campos.some((campo) => (
    campo && String(campo.valorAnterior ?? '') !== String(campo.valorNuevo ?? '')
  ));
}

function detalleAutomatico(accion, entidad, entidadId, datos) {
  const numero = texto(datos.numero ?? datos.moveNumero);
  const referencia = numero || entidadId;
  const descripciones = {
    crear: 'Se registró la creación',
    editar: 'Se registró la edición',
    aprobar: 'Se registró la aprobación',
    anular: 'Se registró la anulación',
    eliminar: 'Se registró la eliminación'
  };
  return `${descripciones[accion] ?? 'Se registró la acción'} de ${entidad} ${referencia}.`;
}

export function registrarEvento(eventos, datos, fechaActual = fechaHoyISO()) {
  const resultado = lista(eventos).map((evento) => ({ ...evento }));
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) return resultado;

  const accion = texto(datos.accion);
  const entidad = texto(datos.entidad ?? datos.tipoMovimiento);
  const entidadId = texto(datos.entidadId ?? datos.movimientoId);
  if (!ACCIONES_EVENTO.has(accion) || entidad === '' || entidadId === '') return resultado;
  if (accion === 'editar' && Array.isArray(datos.camposModificados) && !huboCambios(datos.camposModificados)) {
    return resultado;
  }
  if (datos.sinCambios === true) return resultado;

  resultado.push({
    id: siguienteId(resultado),
    fecha: fechaHoyISO(fechaActual),
    usuarioRut: texto(datos.usuarioRut ?? datos.sesion?.usuarioRut),
    accion,
    entidad,
    entidadId,
    detalle: texto(datos.detalle) || detalleAutomatico(accion, entidad, entidadId, datos)
  });
  return resultado;
}

export function listarEventos(eventos, filtro = {}) {
  const filtros = filtro && typeof filtro === 'object' && !Array.isArray(filtro) ? filtro : {};
  const entidad = texto(filtros.entidad ?? filtros.tipoMovimiento ?? filtros.tipo);
  const entidadId = texto(filtros.entidadId ?? filtros.movimientoId);
  const usuarioRut = texto(filtros.usuarioRut ?? filtros.usuario);
  const textoBuscado = texto(filtros.texto ?? filtros.detalle).toLowerCase();

  return lista(eventos)
    .filter((evento) => {
      if (!evento) return false;
      if (texto(filtros.accion) && evento.accion !== texto(filtros.accion)) return false;
      if (entidad && evento.entidad !== entidad) return false;
      if (entidadId && evento.entidadId !== entidadId) return false;
      if (usuarioRut && evento.usuarioRut !== usuarioRut) return false;
      if (texto(filtros.fechaDesde) && compararFechas(evento.fecha, texto(filtros.fechaDesde)) < 0) return false;
      if (texto(filtros.fechaHasta) && compararFechas(evento.fecha, texto(filtros.fechaHasta)) > 0) return false;
      if (textoBuscado && !String(evento.detalle ?? '').toLowerCase().includes(textoBuscado)) return false;
      return true;
    })
    .sort((a, b) => compararFechas(b.fecha, a.fecha) || compararFechas(b.id, a.id))
    .map((evento) => ({ ...evento }));
}

export function historialPorMovimiento(eventos, entidad, entidadId) {
  return listarEventos(eventos, { entidad, entidadId })
    .sort((a, b) => compararFechas(a.fecha, b.fecha) || compararFechas(a.id, b.id));
}

export function puedeConsultarAuditoria(sesion) {
  return puedeVerAuditoria(sesion);
}
