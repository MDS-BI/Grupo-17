import {
  CLAVES, asegurarEstadoInicial, cargarColeccion, cargarDatosEjemplo,
  migrarAlmacenLegado, restablecerDatos
} from './contabilidad/almacenamiento.js';
import { obtenerPeriodoInicialResumen } from './contabilidad/semilla.js';
import { fechaHoyISO } from './contabilidad/fechas.js';
import {
  cerrarSesion, iniciarSesion, obtenerSesionActiva, puedeAcceder, puedeEjecutar
} from './contabilidad/sesion.js';
import { obtenerOpcionesMenu } from './contabilidad/permisos.js';
import * as dominioCuentas from './contabilidad/cuentas.js';
import * as dominioAsientos from './contabilidad/asientos.js';
import * as dominioPagos from './contabilidad/pagos.js';
import * as dominioPeriodos from './contabilidad/periodos.js';
import { filtrarMovimientos } from './contabilidad/filtros-movimientos.js';
import {
  calcularBalanceGeneral, calcularEstadoResultados, calcularFlujoEfectivo,
  calcularLibroDiario, calcularResumen, calcularSaldosCuentas
} from './contabilidad/reportes.js';
import { calcularResumenPagos } from './contabilidad/resumen-pagos.js';
import { obtenerAlertasVencimientos } from './contabilidad/alertas-vencimientos.js';
import { registrarAuditoria, registrarCambios } from './contabilidad/auditoria.js';
import { exportarExcel, exportarPDF } from './contabilidad/exportacion-reportes.js';
import { configurarInterfaz } from './contabilidad/interfaz-config.js';
import { renderAcceso } from './components/acceso.js';
import { renderShell } from './components/shell.js';
import { renderPanel } from './components/panel.js';
import { renderResumenFinanciero } from './components/analisis-financiero.js';
import { renderVistaCuentas } from './components/contabilidad/cuentas.js';
import { renderVistaAsientos } from './components/contabilidad/asientos.js';
import { renderVistaPagos } from './components/contabilidad/pagos.js';
import { renderVistaPeriodos } from './components/contabilidad/periodos.js';
import { renderVistaReportes } from './components/contabilidad/reportes.js';
import { renderVistaAuditoria } from './components/contabilidad/auditoria.js';
import { renderVistaDatosDemo } from './components/contabilidad/datos-demo.js';

const VISTAS = {
  panel: 'panel',
  resumen: 'resumen',
  cuentas: 'cuentas',
  asientos: 'asientos',
  pagos: 'pagos',
  periodos: 'periodos',
  reportes: 'reportes',
  auditoria: 'reportes',
  datosDemo: 'datosDemo'
};

const ACCIONES_CLICK = new Set([
  'menu', 'cerrar-sesion', 'cargarDatos', 'restablecerDatos', 'verAuditoria',
  'limpiarFiltros', 'editar', 'eliminar', 'cambiarEstado', 'cerrar',
  'verHistorial', 'exportarPDF', 'exportarExcel'
]);

const estado = {
  raiz: null,
  sesion: null,
  vista: 'panel',
  mensajeAcceso: '',
  erroresAcceso: {},
  filtros: {},
  edicion: {},
  modal: null,
  toasts: [],
  ancho: 'escritorio',
  menuAbierto: true,
  tamanoTexto: 'normal',
  altoContraste: false,
  reducirMovimiento: false,
  contadorToast: 0
};

function texto(valor) {
  return String(valor ?? '').trim();
}

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function objeto(valor) {
  return valor && typeof valor === 'object' ? valor : {};
}

function obtenerRaiz() {
  if (estado.raiz && estado.raiz.isConnected !== false) return estado.raiz;
  estado.raiz = typeof document !== 'undefined' ? document.querySelector('#app') : null;
  return estado.raiz;
}

function obtenerFiltros(vista = estado.vista) {
  if (!estado.filtros[vista]) estado.filtros[vista] = {};
  return estado.filtros[vista];
}

function resetearEstado() {
  estado.sesion = null;
  estado.vista = 'panel';
  estado.mensajeAcceso = '';
  estado.erroresAcceso = {};
  estado.filtros = {};
  estado.edicion = {};
  estado.modal = null;
  estado.toasts = [];
  estado.menuAbierto = true;
  estado.tamanoTexto = 'normal';
  estado.altoContraste = false;
  estado.reducirMovimiento = false;
}

function filasLibroDiario(libro) {
  return libro.asientos.flatMap((asiento) => lista(asiento.lineas).map((linea) => ({
    fecha: asiento.date,
    concepto: asiento.concept,
    cuenta: `${linea.codigoCuenta || ''} ${linea.nombreCuenta || ''}`.trim() || linea.cuenta_id,
    debito: linea.debit,
    credito: linea.credit,
    numero: asiento.numero
  })));
}

function filasSaldos(saldos) {
  return lista(saldos).map((saldo) => ({
    cuenta: `${saldo.codigo || ''} ${saldo.nombre || ''}`.trim(),
    debitos: saldo.debitos,
    creditos: saldo.creditos,
    saldo: saldo.saldo,
    saldoDeudor: saldo.saldoDeudor,
    saldoAcreedor: saldo.saldoAcreedor,
    tipo: saldo.tipo
  }));
}

function desgloseDesde(asientos, pagos) {
  return [
    ...lista(asientos).map((asiento) => ({
      origen: 'Asiento',
      referencia: asiento.numero,
      importe: asiento.totalDebit
    })),
    ...lista(pagos).map((pago) => ({
      origen: pago.tipo === 'cobro' ? 'Cobro' : 'Pago',
      referencia: pago.numero,
      importe: pago.amount
    }))
  ];
}

function construirReportes(base, saldos, resumen) {
  const libro = calcularLibroDiario(base.asientos, base.lineas, base.cuentas);
  const flujo = calcularFlujoEfectivo(base.asientos, base.lineas, base.pagos);
  const resultado = calcularEstadoResultados(base.cuentas, base.asientos, base.lineas);
  const balance = calcularBalanceGeneral(base.cuentas, base.asientos, base.pagos, base.lineas);
  const desglose = desgloseDesde(base.asientos, base.pagos);
  const movimientos = [
    ...filasLibroDiario(libro),
    ...lista(base.pagos).map((pago) => ({
      fecha: pago.date,
      concepto: pago.notes || pago.numero,
      cuenta: pago.entity_id || 'Tercero',
      debito: pago.tipo === 'cobro' ? pago.amount : 0,
      credito: pago.tipo === 'pago' ? pago.amount : 0,
      numero: pago.numero
    }))
  ];

  return {
    libroMayor: {
      filas: filasLibroDiario(libro),
      totales: { 'Débitos': libro.totales.debitos, 'Créditos': libro.totales.creditos },
      desglose,
      advertencias: libro.valido ? [] : ['El libro diario contiene asientos desbalanceados.']
    },
    balanceComprobacion: {
      filas: filasSaldos(saldos),
      totales: {
        'Débitos': saldos.reduce((total, saldo) => total + saldo.debitos, 0),
        'Créditos': saldos.reduce((total, saldo) => total + saldo.creditos, 0)
      },
      desglose
    },
    estadoResultados: {
      filas: resultado.detalle,
      totales: {
        Ingresos: resultado.ingresos,
        Gastos: resultado.gastos,
        Resultado: resultado.resultado
      },
      desglose: lista(resultado.detalle).map((fila) => ({
        origen: fila.tipo === 'ingreso' ? 'Ingreso' : 'Gasto',
        referencia: fila.codigo,
        importe: fila.importe
      }))
    },
    balanceGeneral: {
      filas: filasSaldos(saldos),
      totales: {
        Activos: balance.activos,
        Pasivos: balance.pasivos,
        Patrimonio: balance.patrimonio,
        'Resultado acumulado': balance.resultadoAcumulado
      },
      desglose,
      advertencias: balance.errores
    },
    movimientos: {
      filas: movimientos,
      totales: {
        'Total débitos': movimientos.reduce((total, fila) => total + fila.debito, 0),
        'Total créditos': movimientos.reduce((total, fila) => total + fila.credito, 0),
        'Flujo neto': flujo.neto
      },
      desglose: flujo.detalle
    }
  };
}

function construirDatos() {
  const base = asegurarEstadoInicial();
  const fechaActual = fechaHoyISO();
  const saldos = calcularSaldosCuentas(base.cuentas, base.asientos, base.pagos, base.lineas);
  const resumen = calcularResumen(base.periodos, base.cuentas, base.asientos, base.pagos, base.lineas);
  const resumenPagos = calcularResumenPagos(base.pagos, fechaActual);
  const alertas = obtenerAlertasVencimientos(base.pagos, fechaActual);
  const edicion = estado.edicion;
  const datos = {
    ...base,
    sesion: estado.sesion,
    fechaActual,
    periodoSeleccionado: obtenerPeriodoInicialResumen(base.periodos)?.name ?? '',
    ancho: estado.ancho,
    saldos,
    resumen,
    resumenPagos,
    alertas,
    reportes: construirReportes(base, saldos, resumen),
    cuentaEditar: lista(base.cuentas).find((registro) => registro.id === edicion.cuenta) || {},
    asientoEditar: lista(base.asientos).find((registro) => registro.id === edicion.asiento) || {},
    lineasEditar: edicion.asiento ? lista(base.lineas).filter((linea) => linea.asiento_id === edicion.asiento) : [],
    pagoEditar: lista(base.pagos).find((registro) => registro.id === edicion.pago) || {},
    periodoEditar: lista(base.periodos).find((registro) => registro.id === edicion.periodo) || {},
    movimiento: null
  };
  if (edicion.movimiento) {
    const origen = [
      ...lista(base.asientos), ...lista(base.pagos), ...lista(base.cuentas), ...lista(base.periodos)
    ];
    datos.movimiento = origen.find((registro) => registro.id === edicion.movimiento) || null;
  }
  return datos;
}

function aplicarFiltros(datos) {
  const filtros = obtenerFiltros();
  const criterios = {
    texto: filtros.texto,
    estado: filtros.estado,
    desde: filtros.desde,
    hasta: filtros.hasta,
    fechaActual: datos.fechaActual
  };
  if (!texto(criterios.texto) && (!criterios.estado || criterios.estado === 'todos')
    && !criterios.desde && !criterios.hasta) return datos;
  const filtrados = { ...datos };
  if (estado.vista === 'cuentas') filtrados.cuentas = filtrarMovimientos(datos.cuentas, criterios);
  if (estado.vista === 'asientos') {
    filtrados.asientos = filtrarMovimientos(datos.asientos, criterios);
    const ids = new Set(filtrados.asientos.map((asiento) => asiento.id));
    filtrados.lineas = lista(datos.lineas).filter((linea) => ids.has(linea.asiento_id));
  }
  if (estado.vista === 'pagos') filtrados.pagos = filtrarMovimientos(datos.pagos, criterios);
  if (estado.vista === 'periodos') filtrados.periodos = filtrarMovimientos(datos.periodos, criterios);
  if (estado.vista === 'auditoria') {
    filtrados.auditoria = lista(datos.auditoria).filter((evento) => {
      const fecha = texto(evento.fechaHora).slice(0, 10);
      if (criterios.desde && fecha < criterios.desde) return false;
      if (criterios.hasta && fecha > criterios.hasta) return false;
      if (criterios.estado && criterios.estado !== 'todos'
        && texto(evento.accion) !== criterios.estado) return false;
      if (!texto(criterios.texto)) return true;
      return [evento.numero, evento.usuarioNombre, evento.rolNombre, evento.accion]
        .join(' ').toLowerCase().includes(texto(criterios.texto).toLowerCase());
    });
  }
  return filtrados;
}

function contenidoVista(datos) {
  const filtros = obtenerFiltros();
  switch (estado.vista) {
    case 'panel': return renderPanel(estado.sesion, datos);
    case 'resumen': return renderResumenFinanciero(datos, filtros);
    case 'cuentas': return renderVistaCuentas(datos, filtros);
    case 'asientos': return renderVistaAsientos(datos, filtros);
    case 'pagos': return renderVistaPagos(datos, filtros);
    case 'periodos': return renderVistaPeriodos(datos, filtros);
    case 'reportes': return renderVistaReportes(datos, filtros);
    case 'auditoria': return renderVistaAuditoria(datos, filtros);
    case 'datosDemo': return renderVistaDatosDemo(datos);
    default: return renderPanel(estado.sesion, datos);
  }
}

function htmlModal() {
  if (!estado.modal) return '';
  const configuracion = estado.modal;
  const opciones = lista(configuracion.opciones).map((opcion) => `
    <button type="button" class="btn btn-accion btn-secundario" data-modal-opcion="${texto(opcion.valor)}">${texto(opcion.etiqueta)}</button>
  `).join('');
  return `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-titulo">
    <h2 id="modal-titulo">${texto(configuracion.titulo)}</h2>
    <p>${texto(configuracion.mensaje)}</p>
    ${opciones}
    <div class="modal-acciones">
      ${configuracion.confirmarTexto ? `<button type="button" class="btn btn-accion btn-primario" data-modal-confirmar>${texto(configuracion.confirmarTexto)}</button>` : ''}
      <button type="button" class="btn btn-accion btn-secundario" data-modal-cancelar>Cancelar</button>
    </div>
  </div>`;
}

function htmlToasts() {
  return estado.toasts.map((toast) => (
    `<div class="toast toast-${texto(toast.tipo)}" data-toast="${toast.id}">${texto(toast.mensaje)}</div>`
  )).join('');
}

function render() {
  const raiz = obtenerRaiz();
  if (!raiz) return;
  if (!estado.sesion) {
    raiz.innerHTML = renderAcceso(estado.mensajeAcceso, estado.erroresAcceso);
    return;
  }
  const datos = aplicarFiltros(construirDatos());
  const contenido = contenidoVista(datos);
  const configuracionInterfaz = configurarInterfaz(estado.ancho);
  raiz.innerHTML = renderShell(estado.sesion, estado.vista, {
    ...datos,
    contenido,
    opcionesMenu: obtenerOpcionesMenu(estado.sesion, estado.ancho).opciones,
    ancho: configuracionInterfaz.ancho
  }, {
    ancho: estado.ancho,
    menuAbierto: estado.menuAbierto,
    tamanoTexto: estado.tamanoTexto,
    altoContraste: estado.altoContraste,
    reducirMovimiento: estado.reducirMovimiento
  });
  sincronizarOverlay();
}

function sincronizarOverlay() {
  const raiz = obtenerRaiz();
  if (!raiz) return;
  const modal = raiz.querySelector('#modal-root');
  const toasts = raiz.querySelector('#toast-root');
  if (modal) modal.innerHTML = htmlModal();
  if (toasts) toasts.innerHTML = htmlToasts();
}

function mostrarToast(mensaje, tipo = 'informacion') {
  estado.contadorToast += 1;
  const id = estado.contadorToast;
  estado.toasts.push({ id, mensaje, tipo });
  sincronizarOverlay();
  if (typeof setTimeout === 'function') {
    setTimeout(() => {
      estado.toasts = estado.toasts.filter((toast) => toast.id !== id);
      sincronizarOverlay();
    }, 5000);
  }
}

function abrirModal(configuracion) {
  estado.modal = {
    ...configuracion,
    ejecutar: configuracion.ejecutar || null
  };
  sincronizarOverlay();
}

function cerrarModal() {
  estado.modal = null;
  sincronizarOverlay();
}

function navegar(vista) {
  const destino = texto(vista);
  if (!VISTAS[destino]) return;
  const seccion = VISTAS[destino];
  const permitido = destino === 'auditoria'
    ? ['auditor', 'administrador'].includes(estado.sesion?.rolId)
    : destino === 'datosDemo'
      ? puedeEjecutar('cargarDatos', estado.sesion, 'datosDemo')
      : puedeAcceder(seccion, estado.sesion);
  if (!permitido) {
    mostrarToast('No tienes acceso a esta sección.', 'error');
    return;
  }
  estado.vista = destino;
  estado.edicion = {};
  estado.menuAbierto = estado.ancho !== 'movil' ? estado.menuAbierto : false;
  render();
}

function registrarAccion(accion, tipoMovimiento, registro, anteriores = {}) {
  if (!registro) return;
  const campos = Object.keys(anteriores);
  if (accion === 'editar' && campos.length) {
    registrarCambios(tipoMovimiento, registro, campos, anteriores);
    return;
  }
  registrarAuditoria({
    accion,
    tipoMovimiento,
    movimientoId: registro.id,
    numero: registro.numero ?? registro.name ?? registro.id,
    camposModificados: campos.map((campo) => ({
      campo,
      valorAnterior: anteriores[campo],
      valorNuevo: registro[campo]
    }))
  });
}

function ejecutarConSeguridad(operacion, mensaje) {
  try {
    const resultado = operacion();
    if (mensaje) mostrarToast(mensaje, 'exito');
    return resultado;
  } catch (error) {
    mostrarToast(error instanceof Error ? error.message : 'No se pudo completar la operación.', 'error');
    return null;
  }
}

function intentarAcceso(rut, contraseña) {
  const resultado = iniciarSesion(rut, contraseña);
  if (!resultado.ok) {
    estado.mensajeAcceso = resultado.mensaje || '';
    estado.erroresAcceso = resultado.errores || {};
    render();
    return;
  }
  estado.sesion = resultado.sesion;
  estado.mensajeAcceso = '';
  estado.erroresAcceso = {};
  estado.vista = estado.sesion.panelInicio === 'tesoreria' ? 'pagos'
    : estado.sesion.panelInicio === 'contable' ? 'asientos'
      : estado.sesion.panelInicio === 'auditoria' ? 'reportes' : 'panel';
  asegurarEstadoInicial();
  render();
}

function datosFormulario(form) {
  const resultado = {};
  new FormData(form).forEach((valor, clave) => {
    resultado[clave] = typeof valor === 'string' ? valor.trim() : valor;
  });
  return resultado;
}

function lineasDelFormulario(form) {
  return lista(Array.from(form.querySelectorAll('#lineas-asiento tr[data-linea]'))).map((fila) => {
    const indice = fila.dataset.linea;
    const valor = (campo) => form.elements[`lineas[${indice}][${campo}]`]?.value ?? '';
    return {
      id: texto(fila.dataset.idLinea) || undefined,
      cuenta_id: valor('cuenta_id'),
      concept: valor('concept'),
      debit: valor('debit') || 0,
      credit: valor('credit') || 0
    };
  });
}

function guardarCuenta(form) {
  const datos = datosFormulario(form);
  const anterior = datos.id ? dominioCuentas.obtenerCuenta(datos.id) : null;
  const operacion = () => (datos.id
    ? dominioCuentas.actualizarCuenta(datos.id, datos)
    : dominioCuentas.crearCuenta(datos));
  const guardada = ejecutarConSeguridad(operacion, datos.id ? 'Cuenta actualizada.' : 'Cuenta creada.');
  if (!guardada) return;
  registrarAccion(datos.id ? 'editar' : 'crear', 'cuenta', guardada, anterior ? { ...anterior } : {});
  estado.edicion.cuenta = null;
  render();
}

function guardarAsiento(form) {
  const datos = datosFormulario(form);
  const lineas = lineasDelFormulario(form);
  const anterior = datos.id ? dominioAsientos.obtenerAsiento(datos.id) : null;
  const serie = texto(datos.series) || 'DI';
  const folio = texto(datos.folio) ? Number(datos.folio) : dominioAsientos.numerarAsiento(serie);
  const numero = texto(datos.numero) || `${serie}-${folio}`;
  const registro = { ...datos, series: serie, folio, numero };
  const operacion = () => (datos.id
    ? dominioAsientos.actualizarAsiento(datos.id, registro, lineas)
    : dominioAsientos.crearAsiento(registro, lineas));
  const guardado = ejecutarConSeguridad(operacion, datos.id ? 'Asiento actualizado.' : 'Asiento registrado.');
  if (!guardado) return;
  registrarAccion(datos.id ? 'editar' : 'crear', 'asiento', guardado, anterior ? { ...anterior } : {});
  estado.edicion.asiento = null;
  render();
}

function guardarPago(form) {
  const datos = datosFormulario(form);
  const registro = {
    ...datos,
    period_id: datos.periodo || datos.period_id || null
  };
  const anterior = datos.id ? dominioPagos.obtenerPago(datos.id) : null;
  const operacion = () => (datos.id
    ? dominioPagos.actualizarPago(datos.id, registro)
    : dominioPagos.crearPago(registro));
  const guardado = ejecutarConSeguridad(operacion, datos.id ? 'Pago o cobro actualizado.' : 'Pago o cobro registrado.');
  if (!guardado) return;
  registrarAccion(datos.id ? 'editar' : 'crear', 'pago', guardado, anterior ? { ...anterior } : {});
  estado.edicion.pago = null;
  render();
}

function guardarPeriodo(form) {
  const datos = datosFormulario(form);
  const anterior = datos.id ? dominioPeriodos.obtenerPeriodo(datos.id) : null;
  const operacion = () => (datos.id
    ? dominioPeriodos.actualizarPeriodo(datos.id, datos)
    : dominioPeriodos.crearPeriodo(datos));
  const guardado = ejecutarConSeguridad(operacion, datos.id ? 'Periodo actualizado.' : 'Periodo creado.');
  if (!guardado) return;
  registrarAccion(datos.id ? 'editar' : 'crear', 'periodo', guardado, anterior ? { ...anterior } : {});
  estado.edicion.periodo = null;
  render();
}

function manejarEnvio(evento) {
  const form = evento.target;
  if (!(form instanceof HTMLFormElement)) return;
  if (form.id === 'form-acceso') {
    evento.preventDefault();
    const datos = datosFormulario(form);
    intentarAcceso(datos.rut, datos.contraseña);
    return;
  }
  if (form.id === 'form-filtros') {
    evento.preventDefault();
    const datos = datosFormulario(form);
    Object.assign(obtenerFiltros(), {
      texto: datos.texto,
      estado: datos.estado,
      desde: datos.desde,
      hasta: datos.hasta
    });
    render();
    return;
  }
  if (form.id === 'form-cuenta') {
    evento.preventDefault();
    guardarCuenta(form);
    return;
  }
  if (form.id === 'form-asiento') {
    evento.preventDefault();
    guardarAsiento(form);
    return;
  }
  if (form.id === 'form-pago') {
    evento.preventDefault();
    guardarPago(form);
    return;
  }
  if (form.id === 'form-periodo') {
    evento.preventDefault();
    guardarPeriodo(form);
  }
}

function obtenerRegistro(id, tipo) {
  if (tipo === 'cuenta') return dominioCuentas.obtenerCuenta(id);
  if (tipo === 'asiento') return dominioAsientos.obtenerAsiento(id);
  if (tipo === 'pago') return dominioPagos.obtenerPago(id);
  if (tipo === 'periodo') return dominioPeriodos.obtenerPeriodo(id);
  return null;
}

function editarRegistro(id, tipo) {
  if (!id) return;
  const clave = { cuenta: 'cuenta', asiento: 'asiento', pago: 'pago', periodo: 'periodo' }[tipo];
  if (!clave) return;
  estado.edicion[clave] = id;
  render();
}

function eliminarRegistro(id, tipo) {
  const registro = obtenerRegistro(id, tipo);
  if (!registro) return;
  abrirModal({
    titulo: 'Confirmar eliminación',
    mensaje: `¿Deseas eliminar ${texto(registro.numero ?? registro.name ?? registro.code ?? registro.id)}? Esta acción no se puede deshacer.`,
    confirmarTexto: 'Eliminar',
    ejecutar: () => ejecutarConSeguridad(() => {
      if (tipo === 'cuenta') dominioCuentas.eliminarCuenta(id);
      if (tipo === 'asiento') dominioAsientos.eliminarAsiento(id);
      if (tipo === 'pago') dominioPagos.eliminarPago(id);
      if (tipo === 'periodo') {
        throw new Error('Los periodos no se eliminan; solo se cierran.');
      }
      registrarAccion('eliminar', tipo, registro);
      estado.edicion = {};
      mostrarToast('Registro eliminado.', 'exito');
      render();
    })
  });
}

function opcionesEstado(tipo, registro) {
  if (tipo === 'asiento') {
    if (registro?.status === 'borrador') return [{ valor: 'aprobado', etiqueta: 'Aprobar' }, { valor: 'cancelado', etiqueta: 'Cancelar' }];
    if (registro?.status === 'aprobado') return [{ valor: 'cancelado', etiqueta: 'Cancelar' }];
    return [];
  }
  if (tipo === 'pago') {
    const estadoActual = texto(registro?.status);
    if (estadoActual === 'anulado') return [];
    const opciones = [{ valor: 'pagado', etiqueta: 'Marcar como pagado' }];
    if (estadoActual !== 'pagado') opciones.push({ valor: 'anulado', etiqueta: 'Anular' });
    return opciones;
  }
  return [];
}

function cambiarEstadoRegistro(id, tipo) {
  const registro = obtenerRegistro(id, tipo);
  if (!registro) return;
  const opciones = opcionesEstado(tipo, registro);
  if (!opciones.length) {
    mostrarToast('El registro no admite cambios de estado.', 'error');
    return;
  }
  abrirModal({
    titulo: 'Cambiar estado',
    mensaje: `Selecciona el nuevo estado para ${texto(registro.numero ?? registro.id)}.`,
    opciones: opciones.map((opcion) => ({
      ...opcion,
      ejecutar: () => ejecutarConSeguridad(() => {
        const anterior = { status: registro.status };
        const actualizado = tipo === 'asiento'
          ? dominioAsientos.cambiarEstadoAsiento(id, opcion.valor)
          : dominioPagos.cambiarEstadoPago(id, opcion.valor);
        registrarAccion('cambiarEstado', tipo, actualizado, anterior);
        cerrarModal();
        mostrarToast('Estado actualizado.', 'exito');
        render();
      })
    }))
  });
}

function cerrarPeriodoRegistro(id) {
  const registro = dominioPeriodos.obtenerPeriodo(id);
  if (!registro) return;
  abrirModal({
    titulo: 'Cerrar periodo contable',
    mensaje: `¿Deseas cerrar el periodo ${texto(registro.name)}? No se podrán registrar movimientos en él.`,
    confirmarTexto: 'Cerrar periodo',
    ejecutar: () => ejecutarConSeguridad(() => {
      const actualizado = dominioPeriodos.cerrarPeriodo(id);
      registrarAccion('cerrar', 'periodo', actualizado, { status: registro.status });
      cerrarModal();
      mostrarToast('Periodo cerrado.', 'exito');
      render();
    })
  });
}

function exportarReporte(tipo) {
  const datos = construirDatos();
  const activo = texto(obtenerFiltros('reportes').reporte || datos.reporteActivo) || 'libroMayor';
  const reporte = datos.reportes[activo] || datos.reportes.libroMayor;
  const nombre = `reporte-${activo}.${tipo === 'exportarExcel' ? 'csv' : 'pdf'}`;
  const operacion = () => (tipo === 'exportarExcel'
    ? exportarExcel(reporte.filas, nombre)
    : exportarPDF(reporte.filas, nombre));
  ejecutarConSeguridad(operacion, 'Reporte exportado.');
}

function ejecutarAccion(accion, boton) {
  if (accion === 'menu') {
    estado.menuAbierto = !estado.menuAbierto;
    render();
    return;
  }
  if (accion === 'cerrar-sesion') {
    cerrarSesion();
    resetearEstado();
    render();
    return;
  }
  if (accion === 'cargarDatos') {
    abrirModal({
      titulo: 'Cargar datos de ejemplo',
      mensaje: 'Se reemplazarán los movimientos contables actuales por el conjunto de demostración.',
      confirmarTexto: 'Cargar datos',
      ejecutar: () => ejecutarConSeguridad(() => {
        cargarDatosEjemplo();
        estado.edicion = {};
        cerrarModal();
        mostrarToast('Datos de ejemplo cargados.', 'exito');
        render();
      })
    });
    return;
  }
  if (accion === 'restablecerDatos') {
    abrirModal({
      titulo: 'Restablecer datos',
      mensaje: 'Se eliminarán todos los movimientos contables y se conservarán los usuarios y roles.',
      confirmarTexto: 'Restablecer',
      ejecutar: () => ejecutarConSeguridad(() => {
        restablecerDatos();
        estado.edicion = {};
        cerrarModal();
        mostrarToast('Datos restablecidos.', 'exito');
        render();
      })
    });
    return;
  }
  if (accion === 'verAuditoria') {
    navegar('auditoria');
    return;
  }
  if (accion === 'limpiarFiltros') {
    estado.filtros[estado.vista] = {};
    render();
    return;
  }
  if (accion === 'exportarPDF' || accion === 'exportarExcel') {
    exportarReporte(accion);
    return;
  }
  if (accion === 'verHistorial') {
    navegar('auditoria');
    return;
  }
  const id = texto(boton.dataset.id);
  const tipo = texto(boton.closest('[data-tabla]')?.dataset.tabla);
  if (accion === 'editar') editarRegistro(id, tipo);
  if (accion === 'eliminar') eliminarRegistro(id, tipo);
  if (accion === 'cambiarEstado') cambiarEstadoRegistro(id, tipo);
  if (accion === 'cerrar') cerrarPeriodoRegistro(id);
}

function manejarClic(evento) {
  const objetivo = evento.target;
  if (!(objetivo instanceof Element)) return;
  const raiz = obtenerRaiz();

  if (objetivo.closest('[data-modal-confirmar]')) {
    const ejecutar = estado.modal?.ejecutar;
    if (ejecutar) ejecutar();
    else cerrarModal();
    return;
  }
  if (objetivo.closest('[data-modal-cancelar]')) {
    cerrarModal();
    return;
  }
  const opcion = objetivo.closest('[data-modal-opcion]');
  if (opcion) {
    const configuracion = estado.modal;
    const seleccionada = lista(configuracion?.opciones).find((item) => texto(item.valor) === texto(opcion.dataset.modalOpcion));
    if (seleccionada?.ejecutar) seleccionada.ejecutar();
    else cerrarModal();
    return;
  }

  const demo = objetivo.closest('[data-rut-demo]');
  if (demo) {
    intentarAcceso(demo.dataset.rutDemo, demo.dataset.contraseñaDemo);
    return;
  }

  const vista = objetivo.closest('a[data-vista], button[data-vista]');
  if (vista && estado.sesion) {
    evento.preventDefault();
    navegar(vista.dataset.vista);
    return;
  }

  const pestana = objetivo.closest('[data-reporte]');
  if (pestana) {
    obtenerFiltros('reportes').reporte = pestana.dataset.reporte;
    render();
    return;
  }

  const detalle = objetivo.closest('[data-detalle-total]');
  if (detalle && raiz) {
    const seccion = raiz.querySelector('[data-detalle-totales]');
    const filas = raiz.querySelectorAll('[data-total-fila]');
    const indice = texto(detalle.dataset.detalleTotal);
    if (seccion) seccion.hidden = !seccion.hidden;
    filas.forEach((fila) => {
      fila.hidden = texto(fila.dataset.totalFila) !== indice;
    });
    detalle.setAttribute('aria-expanded', String(!seccion?.hidden));
    return;
  }
  if (objetivo.closest('[data-cerrar-detalle]') && raiz) {
    const seccion = raiz.querySelector('[data-detalle-totales]');
    if (seccion) seccion.hidden = true;
    return;
  }

  const botonAccion = objetivo.closest('[data-accion]');
  if (!botonAccion) return;
  const accion = texto(botonAccion.dataset.accion);
  if (ACCIONES_CLICK.has(accion)) ejecutarAccion(accion, botonAccion);
}

function manejarCambio(evento) {
  const objetivo = evento.target;
  if (!(objetivo instanceof Element) || !estado.sesion) return;
  const filtro = objetivo.dataset.filtroResumen;
  if (filtro) {
    obtenerFiltros('resumen')[filtro] = objetivo.value;
    render();
    return;
  }
  if (objetivo.id === 'select-periodo' || objetivo.id === 'select-categoria' || objetivo.id === 'select-tipo-movimiento') {
    const nombre = objetivo.id === 'select-tipo-movimiento' ? 'tipoMovimiento' : objetivo.id === 'select-periodo' ? 'periodo' : 'categoria';
    obtenerFiltros('resumen')[nombre] = objetivo.value;
    render();
  }
}

function instalarEventos(raiz) {
  if (raiz.dataset.appInicializado === 'true') return;
  raiz.dataset.appInicializado = 'true';
  raiz.addEventListener('submit', manejarEnvio);
  raiz.addEventListener('click', manejarClic);
  raiz.addEventListener('change', manejarCambio);
}

export function boot(opciones = {}) {
  const raiz = typeof document !== 'undefined' ? document.querySelector('#app') : null;
  if (!raiz) return null;
  estado.raiz = raiz;
  if (opciones.reiniciar !== false) resetearEstado();
  migrarAlmacenLegado();
  instalarEventos(raiz);
  estado.ancho = texto(opciones.ancho) === 'movil' ? 'movil' : 'escritorio';
  estado.sesion = obtenerSesionActiva();
  if (estado.sesion) asegurarEstadoInicial();
  render();
  return estado;
}

export function initApp(opciones = {}) {
  return boot(opciones);
}

export function obtenerEstadoApp() {
  return estado;
}

export { CLAVES, cargarColeccion };
