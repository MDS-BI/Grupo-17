import { compararFechas, fechaHoyISO } from './fechas.js';
import { puedeEjecutar } from './sesion.js';

function texto(valor) {
  return String(valor ?? '').trim().toLowerCase();
}

function estadoVisible(movimiento, fechaActual) {
  const estado = texto(movimiento?.status ?? movimiento?.estado);
  if (estado !== 'pendiente') return estado;
  const vencimiento = movimiento?.fechaVencimiento ?? movimiento?.vencimiento;
  if (vencimiento && compararFechas(vencimiento, fechaActual) < 0) return 'vencido';
  return estado;
}

function agregarAccion(lista, configuracion) {
  const permitidoPorRol = puedeEjecutar(configuracion.permiso, configuracion.sesion, configuracion.seccion);
  const deshabilitada = !configuracion.permitidoPorEstado || !permitidoPorRol;
  let motivo = '';
  if (!configuracion.permitidoPorEstado) motivo = configuracion.motivo;
  else if (!permitidoPorRol) motivo = `No tienes permiso para ${configuracion.etiqueta.toLowerCase()}.`;
  lista.push({
    accion: configuracion.accion,
    etiqueta: configuracion.etiqueta,
    deshabilitada,
    motivo
  });
}

export function obtenerAccionesParaFila(movimiento = {}, tipo = 'asiento', sesion = null, opciones = {}) {
  const resultado = [];
  const fechaActual = opciones?.fechaActual || fechaHoyISO();
  const tipoNormalizado = texto(tipo);

  if (tipoNormalizado === 'asiento') {
    const estado = texto(movimiento?.status ?? movimiento?.estado) || 'borrador';
    const editable = estado === 'borrador';
    agregarAccion(resultado, {
      accion: 'editar', etiqueta: 'Editar', seccion: 'asientos', permiso: 'editar', sesion,
      permitidoPorEstado: editable,
      motivo: 'El estado del asiento no permite editarlo.'
    });
    agregarAccion(resultado, {
      accion: 'eliminar', etiqueta: 'Eliminar', seccion: 'asientos', permiso: 'eliminar', sesion,
      permitidoPorEstado: editable,
      motivo: 'El estado del asiento no permite eliminarlo.'
    });
    agregarAccion(resultado, {
      accion: 'cambiarEstado', etiqueta: 'Cambiar estado', seccion: 'asientos', permiso: 'cambiarEstado', sesion,
      permitidoPorEstado: estado === 'borrador' || estado === 'aprobado',
      motivo: 'El estado del asiento no permite cambios posteriores.'
    });
  }

  if (tipoNormalizado === 'pago') {
    const estado = estadoVisible(movimiento, fechaActual) || 'pendiente';
    const pendiente = estado === 'pendiente' || estado === 'vencido';
    agregarAccion(resultado, {
      accion: 'editar', etiqueta: 'Editar', seccion: 'pagos', permiso: 'editar', sesion,
      permitidoPorEstado: pendiente,
      motivo: 'El estado del pago o cobro no permite editarlo.'
    });
    agregarAccion(resultado, {
      accion: 'cambiarEstado', etiqueta: 'Cambiar estado', seccion: 'pagos', permiso: 'cambiarEstado', sesion,
      permitidoPorEstado: pendiente,
      motivo: 'El estado del pago o cobro no permite cambios posteriores.'
    });
    agregarAccion(resultado, {
      accion: 'eliminar', etiqueta: 'Eliminar', seccion: 'pagos', permiso: 'eliminar', sesion,
      permitidoPorEstado: false,
      motivo: 'Los pagos y cobros no se eliminan; se anulan.'
    });
  }

  if (tipoNormalizado === 'cuenta') {
    const conMovimiento = movimiento?.tieneMovimiento === true || opciones?.tieneMovimiento === true;
    agregarAccion(resultado, {
      accion: 'editar', etiqueta: 'Editar', seccion: 'cuentas', permiso: 'editar', sesion,
      permitidoPorEstado: true,
      motivo: ''
    });
    agregarAccion(resultado, {
      accion: 'eliminar', etiqueta: 'Eliminar', seccion: 'cuentas', permiso: 'eliminar', sesion,
      permitidoPorEstado: !conMovimiento,
      motivo: 'La cuenta tiene movimientos o cuentas hijas; se marca como inactiva.'
    });
  }

  if (tipoNormalizado === 'periodo') {
    const abierto = texto(movimiento?.status ?? movimiento?.estado) === 'abierto';
    agregarAccion(resultado, {
      accion: 'editar', etiqueta: 'Editar', seccion: 'periodos', permiso: 'editar', sesion,
      permitidoPorEstado: abierto,
      motivo: 'El periodo está cerrado y no permite modificaciones.'
    });
    agregarAccion(resultado, {
      accion: 'cerrar', etiqueta: 'Cerrar', seccion: 'periodos', permiso: 'cerrarPeriodo', sesion,
      permitidoPorEstado: abierto,
      motivo: 'El periodo ya está cerrado.'
    });
  }

  return resultado;
}
