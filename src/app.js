import { userConfig } from './module-config.js';
import { loadDocuments, loadEntities, migrarAlmacenLegado } from './storage.js';
import {
  cargarColeccion,
  guardarColeccion,
  inicializarAlmacenContabilidad,
  restablecerDatos,
  cargarSemilla
} from './contabilidad/almacenamiento.js';
import { fechaHoyISO } from './contabilidad/fechas.js';
import { formatearCLP } from './contabilidad/dinero.js';
import { mostrarMensaje, estadoVista, confirmarEliminacion } from './contabilidad/interfaz-config.js';
import { iniciarSesion, cerrarSesion, obtenerSesionActiva } from './contabilidad/sesion.js';
import {
  puedeAcceder,
  puedeEjecutar,
  puedeCerrarPeriodo,
  puedeVerAuditoria
} from './contabilidad/permisos.js';
import { crearCuenta, actualizarCuenta, eliminarCuenta, obtenerCuenta } from './contabilidad/cuentas.js';
import {
  crearAsiento,
  actualizarAsiento,
  eliminarAsiento,
  aprobarAsiento,
  anularAsiento,
  obtenerAsiento
} from './contabilidad/asientos.js';
import {
  crearPago,
  actualizarPago,
  eliminarPago,
  marcarPagado,
  anularPago,
  obtenerPago
} from './contabilidad/pagos.js';
import {
  crearPeriodo,
  actualizarPeriodo,
  eliminarPeriodo,
  cerrarPeriodo,
  obtenerPeriodo
} from './contabilidad/periodos.js';
import {
  calcularResumen,
  calcularGastosPorCuenta,
  libroMayor,
  balanceComprobacion,
  estadoResultados,
  balanceGeneral,
  obtenerMovimientos
} from './contabilidad/reportes.js';
import { registrarEvento, listarEventos } from './contabilidad/auditoria.js';
import { alertasDeVencimientos } from './contabilidad/alertas-vencimientos.js';
import {
  construirModeloExportacion,
  exportarPDF,
  exportarExcel,
  REPORTES_EXPORTABLES
} from './contabilidad/exportacion-reportes.js';
import { renderizarAcceso, leerFormularioAcceso, mostrarErroresAcceso, limpiarErroresAcceso, formatearRUTEnCampo } from './components/acceso.js';
import { renderizarShell, ocultarShell, actualizarEncabezado, configurarMenuMovil } from './components/shell.js';
import { renderizarMenu, navegar } from './components/menu.js';
import { renderizarPanelInicio } from './components/panel-por-rol.js';
import { renderDashboard } from './components/dashboard.js';
import { renderizarFormularioCuenta, leerFormularioCuenta, limpiarFormularioCuenta, mostrarErroresCuenta } from './components/contabilidad/cuenta-form.js';
import { renderizarListaCuentas } from './components/contabilidad/cuenta-list.js';
import { renderizarFormularioAsiento, leerFormularioAsiento, agregarLinea, renderizarLineas, actualizarTotales, limpiarFormularioAsiento, mostrarErroresAsiento } from './components/contabilidad/asiento-form.js';
import { renderizarListaAsientos } from './components/contabilidad/asiento-list.js';
import { renderizarFormularioPago, leerFormularioPago, limpiarFormularioPago, mostrarErroresPago } from './components/contabilidad/pago-form.js';
import { renderizarListaPagos } from './components/contabilidad/pago-list.js';
import { renderizarResumenPagos, renderizarAlertas } from './components/contabilidad/resumen-pagos.js';
import { renderizarFormularioPeriodo, leerFormularioPeriodo, limpiarFormularioPeriodo } from './components/contabilidad/periodo-form.js';
import { renderizarListaPeriodos, mostrarConfirmacionCierre } from './components/contabilidad/periodo-list.js';
import { renderizarReportes as renderizarVistaReportes } from './components/contabilidad/reportes-view.js';
import { renderizarRegistroActividad } from './components/contabilidad/registro-actividad.js';
import { renderizarAdvertenciaExportacion, obtenerSeleccionExportacion } from './components/contabilidad/exportacion.js';

const estado = {
  sesion: null,
  fechaActual: '',
  vista: 'panel',
  reporte: 'libroMayor',
  lineasAsiento: [],
  cuentas: [],
  asientos: [],
  pagos: [],
  periodos: [],
  entidades: [],
  documentos: [],
  auditoria: [],
  eventosConfigurados: false,
  configuracion: {}
};

function nodo(selector, raiz = null) {
  if (typeof document === 'undefined') return null;
  return (raiz || document).querySelector(selector);
}

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function texto(valor) {
  return String(valor ?? '').trim();
}

function entero(valor) {
  const numero = Number(valor);
  return Number.isSafeInteger(numero) ? numero : 0;
}

function emitir(nombre, detalle) {
  if (typeof document === 'undefined') return;
  document.dispatchEvent(new CustomEvent(nombre, { detail: detalle }));
}

function obtenerEstadoApp() {
  return estado;
}

function aplicarConfiguracion(config) {
  estado.configuracion = config && typeof config === 'object' ? { ...config } : {};
  for (const clave of ['nombreEmpresa', 'moduleName', 'colorAcento']) {
    const valor = texto(estado.configuracion[clave]);
    if (valor !== '') userConfig[clave] = valor;
  }
  estado.fechaActual = texto(estado.configuracion.fechaActual) || fechaHoyISO();
  if (typeof document === 'undefined') return;
  const nombre = texto(userConfig.nombreEmpresa);
  for (const elemento of document.querySelectorAll('[data-nombre-empresa]')) elemento.textContent = nombre;
  const logo = nodo('[data-logo-empresa]');
  if (logo) logo.setAttribute('aria-label', `Logo de ${nombre}`);
  const encabezado = nodo('[data-encabezado-modulo]');
  if (encabezado) encabezado.textContent = texto(userConfig.moduleName);
  const color = texto(userConfig.colorAcento);
  if (color && document.documentElement?.style) document.documentElement.style.setProperty('--color-acento', color);
}

function cargarDatosDesdeAlmacen() {
  inicializarAlmacenContabilidad(estado.fechaActual);
  estado.cuentas = lista(cargarColeccion('cuentas', []));
  estado.asientos = lista(cargarColeccion('asientos', []));
  estado.pagos = lista(cargarColeccion('pagos', []));
  estado.periodos = lista(cargarColeccion('periodos', []));
  estado.auditoria = lista(cargarColeccion('auditoria', []));
  estado.entidades = lista(loadEntities());
  estado.documentos = lista(loadDocuments());
}

function persistirColecciones() {
  guardarColeccion('cuentas', estado.cuentas);
  guardarColeccion('asientos', estado.asientos);
  guardarColeccion('lineas', estado.asientos.flatMap((asiento) => lista(asiento.lineas)));
  guardarColeccion('pagos', estado.pagos);
  guardarColeccion('periodos', estado.periodos);
  guardarColeccion('auditoria', estado.auditoria);
}

function registrar(accion, entidad, entidadId, detalle = '') {
  estado.auditoria = registrarEvento(
    estado.auditoria,
    {
      accion,
      entidad,
      entidadId,
      detalle,
      usuarioRut: estado.sesion?.usuarioRut ?? ''
    },
    estado.fechaActual
  );
}

function datosParaPanel() {
  const resumen = calcularResumen(estado.periodos, estado.cuentas, estado.asientos, estado.pagos);
  return {
    cuentas: estado.cuentas,
    asientos: estado.asientos,
    pagos: estado.pagos,
    periodos: estado.periodos,
    entidades: estado.entidades,
    documentos: estado.documentos,
    auditoria: estado.auditoria,
    historial: estado.auditoria,
    resumen,
    puntos: resumen.puntos,
    gastosPorCuenta: calcularGastosPorCuenta(estado.cuentas, estado.asientos),
    alertas: alertasDeVencimientos(estado.pagos, estado.fechaActual),
    reportes: ['libroMayor', 'balanceComprobacion', 'estadoResultados', 'balanceGeneral']
  };
}

function renderizarResumen() {
  return renderDashboard({
    sesion: estado.sesion,
    fechaActual: estado.fechaActual,
    periodos: estado.periodos,
    cuentas: estado.cuentas,
    asientos: estado.asientos,
    pagos: estado.pagos,
    alertas: alertasDeVencimientos(estado.pagos, estado.fechaActual),
    periodoSeleccionado: nodo('#resumen-periodo')?.value || estado.periodos[0]?.id || ''
  });
}

function renderizarCuentas() {
  renderizarFormularioCuenta(null);
  renderizarListaCuentas(estado.cuentas, { texto: nodo('#cuentas-filtro')?.value ?? '' });
}

function renderizarAsientos() {
  const filtro = {
    texto: nodo('#asientos-filtro')?.value ?? '',
    periodoId: nodo('#periodos-filtro')?.value ?? ''
  };
  const selectorPeriodos = nodo('#periodos-filtro');
  if (selectorPeriodos) {
    selectorPeriodos.replaceChildren();
    const opcionTodos = document.createElement('option');
    opcionTodos.value = '';
    opcionTodos.textContent = 'Todos los periodos';
    selectorPeriodos.append(opcionTodos);
    for (const periodo of estado.periodos) {
      const opcion = document.createElement('option');
      opcion.value = periodo.id;
      opcion.textContent = periodo.nombre;
      selectorPeriodos.append(opcion);
    }
    selectorPeriodos.value = filtro.periodoId;
  }
  renderizarFormularioAsiento({ fecha: estado.fechaActual }, estado.cuentas, estado.periodos);
  estado.lineasAsiento = [];
  actualizarTotales([]);
  renderizarListaAsientos(estado.asientos, filtro);
}

function renderizarPagos() {
  renderizarFormularioPago({
    fecha: estado.fechaActual,
    vencimiento: estado.fechaActual
  }, estado.entidades, estado.cuentas);
  renderizarAlertas(estado.pagos, estado.sesion, estado.fechaActual);
  renderizarResumenPagos(estado.pagos, estado.sesion, estado.fechaActual);
  renderizarListaPagos(estado.pagos, {
    texto: nodo('#pagos-filtro-texto')?.value ?? '',
    tipo: nodo('#pagos-filtro-tipo')?.value ?? '',
    entidad: nodo('#pagos-filtro-entidad')?.value ?? ''
  }, estado.fechaActual);
  const aviso = nodo('#mensaje-confirmacion');
  if (aviso && texto(aviso.textContent) !== '') aviso.hidden = false;
}

function renderizarPeriodos() {
  renderizarFormularioPeriodo(null);
  renderizarListaPeriodos(estado.periodos, estado.sesion);
  mostrarConfirmacionCierre(null, false);
}

function periodoSeleccionadoParaReportes() {
  const selector = nodo('#resumen-periodo');
  const id = texto(selector?.value) || estado.periodos[0]?.id || '';
  return obtenerPeriodo(id, estado.periodos) ?? estado.periodos[0] ?? null;
}

function informeSeleccionado() {
  const periodo = periodoSeleccionadoParaReportes();
  if (estado.reporte === 'libroMayor') return libroMayor(periodo, estado.cuentas, estado.asientos);
  if (estado.reporte === 'balanceComprobacion') return balanceComprobacion(periodo, estado.cuentas, estado.asientos);
  if (estado.reporte === 'estadoResultados') return estadoResultados(periodo, estado.cuentas, estado.asientos);
  if (estado.reporte === 'balanceGeneral') {
    const informe = balanceGeneral(periodo, estado.cuentas, estado.asientos);
    return {
      ...informe,
      cuentas: [
        { nombre: 'Activos', saldo: informe.activos },
        { nombre: 'Pasivos', saldo: informe.pasivos },
        { nombre: 'Patrimonio', saldo: informe.patrimonio },
        { nombre: 'Resultado acumulado', saldo: informe.resultadoAcumulado }
      ],
      totales: informe.totales
    };
  }
  const filas = obtenerMovimientos(periodo, estado.asientos, estado.pagos, estado.cuentas);
  return {
    periodo,
    filas,
    totales: {
      debitos: filas.reduce((total, fila) => total + entero(fila.debeCentavos ?? fila.debe), 0),
      creditos: filas.reduce((total, fila) => total + entero(fila.haberCentavos ?? fila.haber), 0)
    },
    valido: true,
    errores: []
  };
}

function renderizarReportes() {
  const informe = informeSeleccionado();
  renderizarVistaReportes(estado.reporte, informe);
  renderizarRegistroActividad(
    puedeVerAuditoria(estado.sesion) ? listarEventos(estado.auditoria) : [],
    { accion: nodo('[data-filtro-auditoria]')?.value ?? '' }
  );
  renderizarAdvertenciaExportacion('');
  return informe;
}

function renderizarSegunVista(pantalla = estado.vista) {
  if (!estado.sesion) return;
  if (pantalla === 'panel') renderizarPanelInicio(estado.sesion, datosParaPanel());
  else if (pantalla === 'resumen') renderizarResumen();
  else if (pantalla === 'cuentas') renderizarCuentas();
  else if (pantalla === 'asientos') renderizarAsientos();
  else if (pantalla === 'pagos') renderizarPagos();
  else if (pantalla === 'periodos') renderizarPeriodos();
  else if (pantalla === 'reportes') renderizarReportes();
}

function actualizarTodo() {
  if (!estado.sesion || typeof document === 'undefined') return;
  actualizarEncabezado(estado.sesion);
  renderizarMenu(estado.sesion, estado.vista);
  renderizarSegunVista();
}

function mostrarAplicacion() {
  renderizarShell(estado.sesion);
  configurarMenuMovil();
  actualizarTodo();
}

function entrar(sesion) {
  estado.sesion = sesion;
  estado.vista = 'panel';
  cargarDatosDesdeAlmacen();
  mostrarAplicacion();
  emitir('acceso:sesion-iniciada', {
    usuarioRut: sesion.usuarioRut,
    rolId: sesion.rolId,
    panelInicio: sesion.panelInicio
  });
}

function salir() {
  cerrarSesion();
  estado.sesion = null;
  estado.vista = 'panel';
  estado.lineasAsiento = [];
  ocultarShell();
  renderizarAcceso();
  limpiarErroresAcceso();
  emitir('acceso:sesion-cerrada', undefined);
}

function procesarAcceso(evento) {
  evento.preventDefault();
  const credenciales = leerFormularioAcceso();
  const resultado = iniciarSesion(credenciales.rut, credenciales.contraseña, estado.fechaActual);
  if (resultado.error || !resultado.sesion) {
    limpiarErroresAcceso();
    const errores = resultado.errores && Object.keys(resultado.errores).length > 0
      ? resultado.errores
      : { general: resultado.error };
    mostrarErroresAcceso(errores);
    return;
  }
  limpiarErroresAcceso();
  entrar(resultado.sesion);
}

function confirmar(mensaje) {
  return confirmarEliminacion(mensaje);
}

function procesarCuenta(evento) {
  evento.preventDefault();
  if (!puedeEjecutar('crear', estado.sesion, 'cuentas') && !puedeEjecutar('editar', estado.sesion, 'cuentas')) return;
  const datos = leerFormularioCuenta();
  const id = texto(datos.id);
  const resultado = id
    ? actualizarCuenta(id, datos, estado.cuentas, estado.fechaActual)
    : crearCuenta(datos, estado.cuentas, estado.fechaActual);
  if (!resultado.cuenta) {
    mostrarErroresCuenta(resultado.errores);
    return;
  }
  if (id) estado.cuentas = estado.cuentas.map((cuenta) => cuenta.id === id ? resultado.cuenta : cuenta);
  else estado.cuentas = [...estado.cuentas, resultado.cuenta];
  registrar(id ? 'editar' : 'crear', 'cuenta', resultado.cuenta.id, `Cuenta ${resultado.cuenta.codigo}`);
  persistirColecciones();
  limpiarFormularioCuenta();
  renderizarCuentas();
  mostrarMensaje(id ? 'Cuenta contable actualizada.' : 'Cuenta contable registrada.', 'exito');
  emitir('contabilidad:movimiento-registrado', { entidad: 'cuenta', id: resultado.cuenta.id });
}

function agregarLineaAsiento() {
  if (!puedeEjecutar('crear', estado.sesion, 'asientos') && !puedeEjecutar('editar', estado.sesion, 'asientos')) return;
  const cuentaId = texto(nodo('#asiento-cuenta')?.value);
  const debe = entero(nodo('#asiento-debe')?.value);
  const haber = entero(nodo('#asiento-haber')?.value);
  if (cuentaId === '') {
    mostrarErroresAsiento({ cuentaId: 'Seleccione una cuenta contable.' });
    return;
  }
  if ((debe > 0 && haber > 0) || (debe === 0 && haber === 0)) {
    mostrarErroresAsiento({ lineas: 'Indique debe o haber, pero no ambos.' });
    return;
  }
  const linea = {
    id: `lin-${estado.lineasAsiento.length + 1}`,
    cuentaId,
    debe,
    haber,
    debeCentavos: debe,
    haberCentavos: haber,
    descripcion: ''
  };
  estado.lineasAsiento = [...estado.lineasAsiento, linea];
  agregarLinea(linea, estado.cuentas);
  nodo('#asiento-debe').value = '';
  nodo('#asiento-haber').value = '';
}

function procesarAsiento(evento) {
  evento.preventDefault();
  if (!puedeEjecutar('crear', estado.sesion, 'asientos') && !puedeEjecutar('editar', estado.sesion, 'asientos')) return;
  const leido = leerFormularioAsiento();
  const datos = { ...leido, lineas: estado.lineasAsiento };
  const id = texto(leido.id);
  const resultado = id
    ? actualizarAsiento(id, datos, estado.asientos, estado.cuentas, estado.periodos, estado.fechaActual)
    : crearAsiento(datos, estado.cuentas, estado.periodos, estado.fechaActual, estado.sesion.usuarioRut);
  if (!resultado.asiento) {
    mostrarErroresAsiento(resultado.errores);
    const mensajeGlobal = resultado.errores.periodo ?? resultado.errores.estado;
    if (mensajeGlobal) mostrarMensaje(mensajeGlobal, 'error');
    return;
  }
  if (id) estado.asientos = estado.asientos.map((asiento) => asiento.id === id ? resultado.asiento : asiento);
  else estado.asientos = [...estado.asientos, resultado.asiento];
  registrar(id ? 'editar' : 'crear', 'asiento', resultado.asiento.id, resultado.asiento.concepto);
  persistirColecciones();
  limpiarFormularioAsiento();
  estado.lineasAsiento = [];
  actualizarTotales([]);
  renderizarAsientos();
  mostrarMensaje(id ? 'Asiento contable actualizado.' : 'Asiento contable registrado.', 'exito');
  emitir('contabilidad:movimiento-registrado', { entidad: 'asiento', id: resultado.asiento.id });
}

function procesarPago(evento) {
  evento.preventDefault();
  if (!puedeEjecutar('crear', estado.sesion, 'pagos') && !puedeEjecutar('editar', estado.sesion, 'pagos')) return;
  const datos = leerFormularioPago();
  const id = texto(datos.id);
  const resultado = id
    ? actualizarPago(id, datos, estado.pagos, estado.cuentas, estado.periodos, estado.fechaActual)
    : crearPago(datos, estado.pagos, estado.cuentas, estado.periodos, estado.fechaActual, estado.sesion.usuarioRut);
  if (!resultado.pago) {
    mostrarErroresPago(resultado.errores);
    const mensajeGlobal = resultado.errores.periodo ?? resultado.errores.fecha;
    if (mensajeGlobal) mostrarMensaje(mensajeGlobal, 'error');
    return;
  }
  if (id) estado.pagos = estado.pagos.map((pago) => pago.id === id ? resultado.pago : pago);
  else estado.pagos = [...estado.pagos, resultado.pago];
  registrar(id ? 'editar' : 'crear', 'pago', resultado.pago.id, `${resultado.pago.tipo} ${resultado.pago.numero}`);
  persistirColecciones();
  limpiarFormularioPago();
  renderizarFormularioPago({ fecha: estado.fechaActual, vencimiento: estado.fechaActual }, estado.entidades, estado.cuentas);
  renderizarPagos();
  const confirmacion = nodo('#mensaje-confirmacion');
  if (confirmacion) {
    confirmacion.textContent = id ? 'Registro actualizado correctamente.' : 'Registro guardado correctamente.';
    confirmacion.hidden = false;
  }
  mostrarMensaje(id ? 'Pago o cobro actualizado.' : 'Pago o cobro registrado.', 'exito');
  emitir('contabilidad:movimiento-registrado', { entidad: 'pago', id: resultado.pago.id });
}

function procesarPeriodo(evento) {
  evento.preventDefault();
  if (!puedeEjecutar('crear', estado.sesion, 'periodos') && !puedeEjecutar('editar', estado.sesion, 'periodos')) return;
  const datos = leerFormularioPeriodo();
  const id = texto(datos.id);
  const resultado = id
    ? actualizarPeriodo(id, datos, estado.periodos, estado.fechaActual)
    : crearPeriodo(datos, estado.periodos, estado.fechaActual);
  if (!resultado.periodo) {
    mostrarMensaje(Object.values(resultado.errores)[0] ?? 'No se pudo guardar el periodo.', 'error');
    return;
  }
  if (id) estado.periodos = estado.periodos.map((periodo) => periodo.id === id ? resultado.periodo : periodo);
  else estado.periodos = [...estado.periodos, resultado.periodo];
  registrar(id ? 'editar' : 'crear', 'periodo', resultado.periodo.id, resultado.periodo.nombre);
  persistirColecciones();
  limpiarFormularioPeriodo();
  renderizarPeriodos();
  mostrarMensaje(id ? 'Periodo contable actualizado.' : 'Periodo contable registrado.', 'exito');
}

function ejecutarConfirmacionCierre() {
  if (!puedeCerrarPeriodo(estado.sesion)) {
    mostrarMensaje('Acceso no disponible', 'error');
    return;
  }
  const contenedor = nodo('[data-confirmar-cierre]');
  const id = texto(contenedor?.dataset.periodoId);
  const resultado = cerrarPeriodo(id, estado.periodos, estado.fechaActual);
  if (!resultado.periodo) {
    mostrarMensaje(Object.values(resultado.errores)[0] ?? 'No se pudo cerrar el periodo.', 'error');
    return;
  }
  estado.periodos = estado.periodos.map((periodo) => periodo.id === id ? resultado.periodo : periodo);
  registrar('cerrar', 'periodo', id, `Se cerró el periodo ${resultado.periodo.nombre}.`);
  persistirColecciones();
  renderizarPeriodos();
  mostrarMensaje('Periodo contable cerrado.', 'exito');
}

function exportarReporte(extension) {
  if (!puedeEjecutar(extension === 'pdf' ? 'exportarPDF' : 'exportarExcel', estado.sesion, 'reportes')) {
    renderizarAdvertenciaExportacion('Acceso no disponible para exportar reportes.');
    return;
  }
  const reporte = obtenerSeleccionExportacion();
  if (!REPORTES_EXPORTABLES.includes(reporte)) {
    renderizarAdvertenciaExportacion(`El reporte ${reporte} no está disponible para exportación.`);
    return;
  }
  const periodo = periodoSeleccionadoParaReportes();
  const informe = informeSeleccionado();
  const modelo = construirModeloExportacion(reporte, periodo, {
    cuentas: estado.cuentas,
    asientos: estado.asientos,
    pagos: estado.pagos,
    [reporte]: informe
  }, estado.fechaActual);
  const archivo = extension === 'pdf' ? exportarPDF(modelo) : exportarExcel(modelo);
  renderizarAdvertenciaExportacion('');
  mostrarMensaje(`Exportación preparada: ${archivo.nombre}.`, 'exito');
  emitir('contabilidad:reporte-exportado', { reporte, extension, nombre: archivo.nombre });
}

function accionLista(evento) {
  const control = evento.target.closest('[data-accion]');
  if (!control || !estado.sesion) return;
  const accion = control.dataset.accion;
  const cuentaId = control.dataset.cuentaId;
  const asientoId = control.dataset.asientoId;
  const pagoId = control.dataset.pagoId;
  const periodoId = control.dataset.periodoId;

  if (accion === 'cerrar-sesion') {
    salir();
    return;
  }
  if (accion === 'eliminar-linea' && control.dataset.lineaId) {
    estado.lineasAsiento = estado.lineasAsiento.filter((linea) => linea.id !== control.dataset.lineaId);
    renderizarLineas(estado.lineasAsiento, estado.cuentas);
    return;
  }
  if (accion === 'cargarDatos' && puedeEjecutar('cargarDatos', estado.sesion)) {
    cargarSemilla(estado.fechaActual);
    cargarDatosDesdeAlmacen();
    actualizarTodo();
    mostrarMensaje('Datos de ejemplo cargados.', 'exito');
    return;
  }
  if (accion === 'restablecerDatos' && puedeEjecutar('restablecerDatos', estado.sesion)) {
    if (!confirm('¿Restablecer los datos de la aplicación?')) return;
    restablecerDatos(estado.fechaActual);
    cargarDatosDesdeAlmacen();
    actualizarTodo();
    mostrarMensaje('Datos restablecidos.', 'exito');
    return;
  }
  if (accion === 'editar-cuenta' && puedeEjecutar('editar', estado.sesion, 'cuentas')) {
    renderizarFormularioCuenta(obtenerCuenta(cuentaId, estado.cuentas));
    return;
  }
  if (accion === 'eliminar-cuenta' && puedeEjecutar('eliminar', estado.sesion, 'cuentas')) {
    const cuenta = obtenerCuenta(cuentaId, estado.cuentas);
    if (!cuenta || !confirm(`¿Confirmar la eliminación de ${cuenta.nombre}?`)) return;
    const resultado = eliminarCuenta(cuentaId, estado.cuentas);
    if (!resultado.eliminada) {
      mostrarMensaje(Object.values(resultado.errores)[0] ?? 'No se pudo eliminar la cuenta.', 'error');
      return;
    }
    estado.cuentas = estado.cuentas.filter((item) => item.id !== cuentaId);
    registrar('eliminar', 'cuenta', cuentaId, cuenta.nombre);
    persistirColecciones();
    renderizarCuentas();
    mostrarMensaje('Cuenta contable eliminada.', 'exito');
    return;
  }
  if (accion === 'editar-asiento' && puedeEjecutar('editar', estado.sesion, 'asientos')) {
    const asiento = obtenerAsiento(asientoId, estado.asientos);
    if (!asiento) return;
    renderizarFormularioAsiento(asiento, estado.cuentas, estado.periodos);
    estado.lineasAsiento = lista(asiento.lineas).map((linea) => ({ ...linea }));
    renderizarLineas(estado.lineasAsiento, estado.cuentas);
    return;
  }
  if (accion === 'aprobar-asiento' && puedeEjecutar('cambiarEstado', estado.sesion, 'asientos')) {
    const resultado = aprobarAsiento(asientoId, estado.asientos, estado.cuentas, estado.periodos, estado.fechaActual);
    if (!resultado.asiento) {
      mostrarMensaje(Object.values(resultado.errores)[0] ?? 'No se pudo aprobar el asiento.', 'error');
      return;
    }
    estado.asientos = estado.asientos.map((item) => item.id === asientoId ? resultado.asiento : item);
    registrar('aprobar', 'asiento', asientoId, 'Se aprobó el asiento.');
    persistirColecciones();
    renderizarAsientos();
    mostrarMensaje('Asiento contable aprobado.', 'exito');
    return;
  }
  if (accion === 'anular-asiento' && puedeEjecutar('cambiarEstado', estado.sesion, 'asientos')) {
    const resultado = anularAsiento(asientoId, estado.asientos, estado.periodos, estado.fechaActual);
    if (!resultado.asiento) {
      mostrarMensaje(Object.values(resultado.errores)[0] ?? 'No se pudo anular el asiento.', 'error');
      return;
    }
    estado.asientos = estado.asientos.map((item) => item.id === asientoId ? resultado.asiento : item);
    registrar('anular', 'asiento', asientoId, 'Se anuló el asiento.');
    persistirColecciones();
    renderizarAsientos();
    mostrarMensaje('Asiento contable anulado.', 'exito');
    return;
  }
  if (accion === 'eliminar-asiento' && puedeEjecutar('eliminar', estado.sesion, 'asientos')) {
    if (!confirm('¿Confirmar la eliminación del asiento?')) return;
    const resultado = eliminarAsiento(asientoId, estado.asientos, estado.periodos, estado.fechaActual);
    if (!resultado.eliminado) {
      mostrarMensaje(Object.values(resultado.errores)[0] ?? 'No se pudo eliminar el asiento.', 'error');
      return;
    }
    estado.asientos = estado.asientos.filter((item) => item.id !== asientoId);
    registrar('eliminar', 'asiento', asientoId, 'Se eliminó el asiento.');
    persistirColecciones();
    renderizarAsientos();
    mostrarMensaje('Asiento contable eliminado.', 'exito');
    return;
  }
  if (accion === 'editar-pago' && puedeEjecutar('editar', estado.sesion, 'pagos')) {
    renderizarFormularioPago(obtenerPago(pagoId, estado.pagos), estado.entidades, estado.cuentas);
    return;
  }
  if (accion === 'marcar-pagado-pago' && puedeEjecutar('cambiarEstado', estado.sesion, 'pagos')) {
    const resultado = marcarPagado(pagoId, estado.pagos, estado.fechaActual, estado.periodos);
    if (!resultado.pago) {
      mostrarMensaje(Object.values(resultado.errores)[0] ?? 'No se pudo marcar el registro como pagado.', 'error');
      return;
    }
    estado.pagos = resultado.pagos;
    registrar('editar', 'pago', pagoId, 'Se marcó el registro como pagado.');
    persistirColecciones();
    renderizarPagos();
    mostrarMensaje('Registro marcado como pagado.', 'exito');
    return;
  }
  if (accion === 'anular-pago' && puedeEjecutar('cambiarEstado', estado.sesion, 'pagos')) {
    const resultado = anularPago(pagoId, estado.pagos, estado.fechaActual, estado.periodos);
    if (!resultado.pago) {
      mostrarMensaje(Object.values(resultado.errores)[0] ?? 'No se pudo anular el registro.', 'error');
      return;
    }
    estado.pagos = resultado.pagos;
    registrar('anular', 'pago', pagoId, 'Se anuló el registro.');
    persistirColecciones();
    renderizarPagos();
    mostrarMensaje('Registro anulado.', 'exito');
    return;
  }
  if (accion === 'eliminar-pago' && puedeEjecutar('eliminar', estado.sesion, 'pagos')) {
    if (!confirm('¿Confirmar la eliminación del pago o cobro?')) return;
    const resultado = eliminarPago(pagoId, estado.pagos, estado.fechaActual, estado.periodos);
    if (!resultado.pago) {
      mostrarMensaje(Object.values(resultado.errores)[0] ?? 'No se pudo eliminar el registro.', 'error');
      return;
    }
    estado.pagos = resultado.pagos;
    registrar('eliminar', 'pago', pagoId, 'Se eliminó el registro.');
    persistirColecciones();
    renderizarPagos();
    mostrarMensaje('Pago o cobro eliminado.', 'exito');
    return;
  }
  if (accion === 'ver-historial-pago' && puedeVerAuditoria(estado.sesion)) {
    const historial = listarEventos(estado.auditoria, { entidad: 'pago', entidadId: pagoId });
    mostrarMensaje(historial.length > 0 ? historial[0].detalle : 'Sin historial para este registro.', 'info');
    return;
  }
  if (accion === 'editar-periodo' && puedeEjecutar('editar', estado.sesion, 'periodos')) {
    renderizarFormularioPeriodo(obtenerPeriodo(periodoId, estado.periodos));
    return;
  }
  if (accion === 'eliminar-periodo' && puedeEjecutar('eliminar', estado.sesion, 'periodos')) {
    if (!confirm('¿Confirmar la eliminación del periodo?')) return;
    const resultado = eliminarPeriodo(periodoId, estado.periodos, estado.fechaActual);
    if (!resultado.eliminado) {
      mostrarMensaje(Object.values(resultado.errores)[0] ?? 'No se pudo eliminar el periodo.', 'error');
      return;
    }
    estado.periodos = estado.periodos.filter((item) => item.id !== periodoId);
    registrar('eliminar', 'periodo', periodoId, 'Se eliminó el periodo.');
    persistirColecciones();
    renderizarPeriodos();
    mostrarMensaje('Periodo contable eliminado.', 'exito');
    return;
  }
  if (accion === 'cerrar-periodo' && puedeCerrarPeriodo(estado.sesion)) {
    mostrarConfirmacionCierre(obtenerPeriodo(periodoId, estado.periodos), true);
    return;
  }
  if (accion === 'confirmar-cierre') {
    ejecutarConfirmacionCierre();
    return;
  }
  if (accion === 'cancelar-cierre') {
    mostrarConfirmacionCierre(null, false);
  }
}

function configurarEventos() {
  if (estado.eventosConfigurados || typeof document === 'undefined') return;
  estado.eventosConfigurados = true;

  nodo('#pantalla-acceso')?.addEventListener('submit', procesarAcceso);
  nodo('#acceso-rut')?.addEventListener('input', (evento) => formatearRUTEnCampo(evento.target));
  document.addEventListener('click', (evento) => {
    const opcion = evento.target.closest('[data-menu="opcion"]');
    if (opcion && estado.sesion) {
      const destino = texto(opcion.dataset.destino);
      if (navegar(destino, estado.sesion)) {
        estado.vista = destino;
        renderizarSegunVista(destino);
      }
      return;
    }
    const pestana = evento.target.closest('[data-reporte]');
    if (pestana && estado.sesion) {
      estado.reporte = texto(pestana.dataset.reporte);
      renderizarReportes();
      return;
    }
    if (evento.target.closest('[data-exportar-pdf]')) {
      exportarReporte('pdf');
      return;
    }
    if (evento.target.closest('[data-exportar-excel]')) {
      exportarReporte('excel');
      return;
    }
    const generalCierre = evento.target.closest('[data-cerrar-periodo]');
    if (generalCierre && estado.sesion) {
      const abierto = estado.periodos.find((periodo) => periodo.estado === 'abierto');
      mostrarConfirmacionCierre(abierto ?? null, Boolean(abierto));
      return;
    }
    accionLista(evento);
  });

  nodo('#cuenta-form')?.addEventListener('submit', procesarCuenta);
  nodo('#asiento-form')?.addEventListener('submit', procesarAsiento);
  nodo('#pago-form')?.addEventListener('submit', procesarPago);
  nodo('#periodo-form')?.addEventListener('submit', procesarPeriodo);
  nodo('#asiento-agregar-linea')?.addEventListener('click', agregarLineaAsiento);

  nodo('#cuentas-filtro')?.addEventListener('input', () => renderizarListaCuentas(estado.cuentas, { texto: nodo('#cuentas-filtro').value }));
  nodo('#asientos-filtro')?.addEventListener('input', () => renderizarListaAsientos(estado.asientos, {
    texto: nodo('#asientos-filtro').value,
    periodoId: nodo('#periodos-filtro')?.value ?? ''
  }));
  nodo('#periodos-filtro')?.addEventListener('change', () => renderizarListaAsientos(estado.asientos, {
    texto: nodo('#asientos-filtro')?.value ?? '',
    periodoId: nodo('#periodos-filtro').value
  }));
  nodo('#pagos-filtro-texto')?.addEventListener('input', () => renderizarPagos());
  nodo('#pagos-filtro-tipo')?.addEventListener('change', () => renderizarPagos());
  nodo('#pagos-filtro-entidad')?.addEventListener('change', () => renderizarPagos());
  nodo('#resumen-periodo')?.addEventListener('change', () => renderizarResumen());
  nodo('[data-filtro-auditoria]')?.addEventListener('change', () => renderizarReportes());

  document.addEventListener('contabilidad:datos-cargados', () => {
    if (!estado.sesion) return;
    cargarDatosDesdeAlmacen();
    actualizarTodo();
  });
  document.addEventListener('contabilidad:datos-restreablecidos', () => {
    if (!estado.sesion) return;
    cargarDatosDesdeAlmacen();
    actualizarTodo();
  });
  document.addEventListener('contabilidad:datos-restablecidos', () => {
    if (!estado.sesion) return;
    cargarDatosDesdeAlmacen();
    actualizarTodo();
  });
}

export async function initApp(config = {}) {
  aplicarConfiguracion(config);
  if (typeof document === 'undefined') return estado;
  migrarAlmacenLegado();
  configurarEventos();
  const sesion = obtenerSesionActiva();
  if (sesion) entrar(sesion);
  else {
    estado.sesion = null;
    ocultarShell();
    renderizarAcceso();
    limpiarErroresAcceso();
  }
  return estado;
}

export { obtenerEstadoApp, estadoVista, formatearCLP };
export default initApp;
