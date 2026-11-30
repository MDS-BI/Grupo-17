import { renderizarAcceso } from './components/acceso.js';
import { renderizarShell } from './components/shell.js';
import { renderizarDashboard } from './components/dashboard.js';
import { renderizarResumen } from './components/contabilidad/resumen.js';
import { renderizarCuentas } from './components/contabilidad/cuentas.js';
import { renderizarAsientos } from './components/contabilidad/asientos.js';
import { renderizarPagos } from './components/contabilidad/pagos.js';
import { renderizarPeriodos } from './components/contabilidad/periodos.js';
import { renderizarReportes } from './components/contabilidad/reportes.js';
import { renderizarBusqueda, leerBusqueda } from './components/contabilidad/busqueda.js';
import { renderizarAuditoria } from './components/contabilidad/auditoria.js';
import { renderizarDatosDemo } from './components/contabilidad/datos-demo.js';
import { renderizarConfirmacion } from './components/formularios.js';
import { leerFiltros } from './components/filtros.js';
import { leerFormulario } from './components/formularios.js';
import { aCentavos } from './contabilidad/dinero.js';
import { fechaHoyISO } from './contabilidad/fechas.js';
import { mostrarMensaje } from './contabilidad/interfaz-config.js';
import { CLAVES, escribirColeccion, leerColeccion } from './contabilidad/almacenamiento.js';
import { crearSemilla, cargarSemilla, restablecerDatos } from './contabilidad/semilla.js';
import { listarCuentas, crearCuenta, actualizarCuenta, eliminarCuenta, obtenerCuenta } from './contabilidad/cuentas.js';
import {
  listarAsientos,
  listarLineas,
  obtenerAsiento,
  crearAsiento,
  actualizarAsiento,
  aprobarAsiento,
  anularAsiento,
  eliminarAsiento
} from './contabilidad/asientos.js';
import {
  listarPagos,
  obtenerPago,
  crearPago,
  actualizarPago,
  marcarPagado,
  marcarAnulado
} from './contabilidad/pagos.js';
import { listarPeriodos, crearPeriodo, actualizarPeriodo, cerrarPeriodo } from './contabilidad/periodos.js';
import { listarEventos, historialPorMovimiento } from './contabilidad/auditoria.js';
import { iniciarSesion, cerrarSesion, obtenerSesion, puedeEjecutar } from './contabilidad/sesion.js';
import { formatearRUTEnEdicion } from './contabilidad/usuarios.js';
import { ACCESO_SECCIONES, tieneAcceso } from './contabilidad/permisos.js';
import { REPORTES_EXPORTABLES, construirModeloExportacion, exportarPDF, exportarExcel } from './contabilidad/exportacion-reportes.js';
import { libroMayor, balanceComprobacion, estadoResultados, balanceGeneral } from './contabilidad/reportes.js';
import { obtenerPeriodoInicialResumen } from './components/dashboard.js';

const CLAVE_SEMILLA_CARGADA = 'erp_contabilidad:semilla-cargada';
const VISTAS = [
  ...ACCESO_SECCIONES.map((entrada) => entrada.seccion),
  'auditoria',
  'datosDemo',
  'busqueda'
];

function vistaDesdeHash() {
  if (typeof globalThis.location === 'undefined') return null;
  const fragmento = String(globalThis.location.hash ?? '').replace(/^#\/?/, '').split('?')[0];
  return VISTAS.includes(fragmento) ? fragmento : null;
}

function escribirHash(vista) {
  if (typeof globalThis.location === 'undefined') return;
  const destino = `#/${vista}`;
  if (globalThis.location.hash !== destino) globalThis.location.hash = destino;
}

function anchoActual() {
  if (typeof globalThis.window === 'undefined' || typeof globalThis.window.innerWidth !== 'number') return 'escritorio';
  return globalThis.window.innerWidth <= 760 ? 'movil' : 'escritorio';
}

function crearEstado(opciones = {}) {
  return {
    raiz: null,
    sesion: null,
    vistaActiva: 'panel',
    ancho: anchoActual(),
    menuAbierto: true,
    valoresFiltros: {},
    filtrosAuditoria: {},
    termino: '',
    errores: {},
    entidad: null,
    seleccion: null,
    historial: null,
    confirmacion: null,
    orden: null,
    sentido: 'asc',
    periodoSeleccionadoId: null,
    reporteSeleccionado: 'libroMayor',
    mensaje: '',
    tipoMensaje: 'info',
    fechaReferencia: opciones.fechaReferencia ?? fechaHoyISO(),
    limpiadores: []
  };
}

function estadoDatos(estado) {
  return {
    periodos: listarPeriodos(),
    cuentas: listarCuentas(),
    asientos: listarAsientos(),
    lineas: listarLineas(),
    pagos: listarPagos(),
    entidades: leerColeccion(CLAVES.entidades, []),
    documentos: leerColeccion(CLAVES.documentos, []),
    eventos: listarEventos()
  };
}

function datosContexto(estado, datos) {
  const seleccionado = datos.periodos.find((periodo) => (
    (periodo.id ?? periodo.periodo) === estado.periodoSeleccionadoId
  )) ?? obtenerPeriodoInicialResumen(datos.periodos);
  return {
    sesion: estado.sesion,
    fechaReferencia: estado.fechaReferencia,
    valoresFiltros: estado.valoresFiltros,
    errores: estado.errores,
    entidades: datos.entidades,
    documentos: datos.documentos,
    eventos: datos.eventos,
    periodoSeleccionado: seleccionado,
    reportesExportables: REPORTES_EXPORTABLES,
    ancho: estado.ancho,
    orden: estado.orden,
    sentido: estado.sentido
  };
}

function asegurarSemilla() {
  if (leerColeccion(CLAVE_SEMILLA_CARGADA, false) === true) return;
  cargarSemilla();
  escribirColeccion(CLAVE_SEMILLA_CARGADA, true);
}

function mesaMensaje(estado) {
  return {
    mensaje: estado.mensaje,
    tipo: estado.tipoMensaje,
    errores: estado.errores
  };
}

function limpiarMensaje(estado) {
  estado.mensaje = '';
  estado.tipoMensaje = 'info';
  estado.errores = {};
}

function notificar(estado, mensaje, tipo = 'exito', errores = {}) {
  estado.mensaje = String(mensaje ?? '');
  estado.tipoMensaje = tipo;
  estado.errores = errores ?? {};
}

function capturarError(estado, error) {
  const errores = error?.errores ?? {};
  notificar(estado, error?.message ?? 'No se pudo completar la operación.', 'error', errores);
}

function renderizarContenido(estado, datos) {
  const base = datosContexto(estado, datos);
  const contexto = { ...base, ...datos };
  switch (estado.vistaActiva) {
    case 'resumen': return renderizarResumen(contexto);
    case 'cuentas': return renderizarCuentas({ ...contexto, cuenta: estado.entidad ?? {} });
    case 'asientos': return renderizarAsientos({
      ...contexto,
      asiento: estado.entidad ?? {},
      lineas: estado.entidad?.lineas ?? [],
      asientoSeleccionado: estado.seleccion?.tipo === 'asiento' ? estado.seleccion.registro : null,
      lineasSeleccionadas: estado.seleccion?.lineas ?? [],
      historialSeleccionado: estado.historial ?? null,
      permisos: { acciones: estado.sesion ? undefined : ['editar'] }
    });
    case 'pagos': return renderizarPagos({
      ...contexto,
      pago: estado.entidad ?? {},
      pagoSeleccionado: estado.seleccion?.tipo === 'pago' ? estado.seleccion.registro : null
    });
    case 'periodos': return renderizarPeriodos({
      ...contexto,
      periodo: estado.entidad ?? {},
      periodoACerrar: estado.confirmacion?.tipo === 'cerrar-periodo' ? estado.confirmacion.registro : null
    });
    case 'reportes': return renderizarReportes({
      ...contexto,
      reporteSeleccionado: estado.reporteSeleccionado
    });
    default: return renderizarDashboard(contexto);
  }
}

function renderizar(estado) {
  if (!estado?.raiz || typeof estado.raiz.innerHTML !== 'string') return null;
  if (!estado.sesion) {
    estado.raiz.innerHTML = renderizarAcceso(mesaMensaje(estado));
    return estado.raiz;
  }
  const datos = estadoDatos(estado);
  const contenido = renderizarContenido(estado, datos);
  const extras = [];
  if (estado.confirmacion?.tipo === 'eliminar' || estado.confirmacion?.tipo === 'restablecer-datos') {
    extras.push(renderizarConfirmacion(
      estado.confirmacion.mensaje ?? '¿Desea continuar con la acción solicitada?',
      estado.confirmacion.datos ?? {}
    ));
  }
  if (estado.vistaActiva === 'busqueda') extras.push(renderizarBusqueda({
    ...datos, ...datosContexto(estado, datos), termino: estado.termino
  }));
  if (estado.vistaActiva === 'auditoria') extras.push(renderizarAuditoria({
    sesion: estado.sesion,
    eventos: datos.eventos,
    valoresFiltros: estado.filtrosAuditoria
  }));
  if (estado.vistaActiva === 'datosDemo') extras.push(renderizarDatosDemo({ sesion: estado.sesion }));
  estado.raiz.innerHTML = renderizarShell({
    sesion: estado.sesion,
    vistaActiva: estado.vistaActiva,
    contenido: `${contenido}${extras.join('')}`,
    ancho: estado.ancho,
    menuAbierto: estado.menuAbierto
  });
  if (estado.mensaje) mostrarMensaje(estado.tipoMensaje, estado.mensaje);
  return estado.raiz;
}

function navegar(estado, destino) {
  if (!VISTAS.includes(destino)) destino = 'panel';
  if (!tieneAcceso(destino, estado.sesion)) {
    notificar(estado, 'Acceso no disponible para la sección solicitada.', 'error');
    destino = 'panel';
  }
  estado.vistaActiva = destino;
  estado.confirmacion = null;
  estado.seleccion = null;
  estado.historial = null;
  limpiarMensaje(estado);
  escribirHash(destino);
  renderizar(estado);
}

function iniciarSesionDesdeDatos(estado, rut, contraseña) {
  const resultado = iniciarSesion(rut, contraseña);
  if (!resultado.ok) {
    notificar(estado, resultado.mensaje ?? '', 'error', resultado.errores ?? {});
    renderizar(estado);
    return false;
  }
  estado.sesion = resultado.sesion;
  asegurarSemilla();
  limpiarMensaje(estado);
  escribirHash('panel');
  renderizar(estado);
  return true;
}

function leerControl(raiz, selector) {
  return raiz?.querySelector?.(selector) ?? null;
}

function valorControl(raiz, selector) {
  return leerControl(raiz, selector)?.value ?? '';
}

function gestionarAcceso(estado, formulario) {
  const rut = valorControl(formulario, '[data-acceso="rut"]');
  const contraseña = valorControl(formulario, '[data-acceso="contraseña"]');
  return iniciarSesionDesdeDatos(estado, rut, contraseña);
}

function convertirLineas(lineas = []) {
  return lineas.map((linea) => ({
    ...linea,
    debe: linea.debe === '' ? 0 : aCentavos(linea.debe),
    haber: linea.haber === '' ? 0 : aCentavos(linea.haber)
  }));
}

function datosFormulario(tipo, datos) {
  if (tipo === 'cuenta') {
    return { ...datos, padreId: datos.padreId || null, id: datos.id || undefined };
  }
  if (tipo === 'asiento') {
    const resultado = { ...datos, lineas: convertirLineas(datos.lineas ?? []), id: datos.id || undefined };
    if (!resultado.id) delete resultado.id;
    return resultado;
  }
  if (tipo === 'pago') {
    return {
      ...datos,
      monto: datos.monto === '' ? 0 : aCentavos(datos.monto),
      entidadId: datos.entidadId || null,
      id: datos.id || undefined
    };
  }
  if (tipo === 'periodo') {
    return {
      ...datos,
      startDate: datos.fechaInicio,
      endDate: datos.fechaFin,
      id: datos.id || undefined
    };
  }
  return datos;
}

function guardarEntidad(estado, tipo, datos) {
  const id = datos.id ?? null;
  let guardada = null;
  try {
    const normalizados = datosFormulario(tipo, datos);
    if (tipo === 'cuenta') guardada = id ? actualizarCuenta(id, normalizados) : crearCuenta(normalizados);
    if (tipo === 'asiento') guardada = id ? actualizarAsiento(id, normalizados, estado.sesion) : crearAsiento(normalizados, normalizados.lineas ?? [], estado.sesion);
    if (tipo === 'pago') guardada = id ? actualizarPago(id, normalizados, estado.sesion) : crearPago(normalizados, estado.sesion);
    if (tipo === 'periodo') guardada = id ? actualizarPeriodo(id, normalizados, estado.sesion) : crearPeriodo(normalizados, estado.sesion);
    estado.entidad = null;
    notificar(estado, 'Los datos se guardaron correctamente.', 'exito');
  } catch (error) {
    capturarError(estado, error);
    estado.entidad = { ...datos, id: id ?? '' };
    if (tipo === 'asiento') estado.entidad.lineas = datos.lineas ?? [];
    renderizar(estado);
    return false;
  }
  renderizar(estado);
  return guardada;
}

function aplicarFiltros(estado, formulario) {
  const tipo = formulario?.dataset?.tipoFiltro ?? '';
  const valores = leerFiltros(formulario);
  if (tipo === 'busqueda') {
    estado.termino = leerBusqueda(formulario);
    estado.valoresFiltros = {};
  } else {
    estado.valoresFiltros = valores;
  }
  limpiarMensaje(estado);
  renderizar(estado);
}

function obtenerRegistro(estado, tipo, id) {
  if (!id) return null;
  if (tipo === 'cuenta') return obtenerCuenta(id);
  if (tipo === 'asiento') return obtenerAsiento(id);
  if (tipo === 'pago') return obtenerPago(id);
  return listarPeriodos().find((periodo) => (periodo.id ?? periodo.periodo) === id) ?? null;
}

function ejecutarAccionFila(estado, boton) {
  const fila = boton.closest?.('[data-fila-tabla]') ?? null;
  const tipo = fila?.dataset?.tipo ?? '';
  const id = boton.dataset.id ?? fila?.dataset?.id ?? '';
  const accion = boton.dataset.accion ?? '';
  const registro = obtenerRegistro(estado, tipo, id);
  if (!registro) {
    notificar(estado, 'No se encontró el registro seleccionado.', 'error');
    renderizar(estado);
    return;
  }
  try {
    if (accion === 'ver-detalle') {
      estado.seleccion = { tipo, registro };
      if (tipo === 'asiento') estado.seleccion.lineas = listarLineas().filter((linea) => (
        (linea.asientoId ?? linea.asiento_id) === (registro.id ?? registro.numero)
      ));
      if (tipo === 'asiento') estado.historial = historialPorMovimiento('asiento', registro.id).eventos ?? [];
    } else if (accion === 'editar') {
      estado.entidad = { ...registro };
      if (tipo === 'asiento') estado.entidad.lineas = listarLineas().filter((linea) => (
        (linea.asientoId ?? linea.asiento_id) === (registro.id ?? registro.numero)
      ));
    } else if (accion === 'eliminar') {
      estado.confirmacion = {
        tipo: 'eliminar',
        entidad: tipo,
        id,
        mensaje: `¿Desea eliminar ${registro.numero ?? registro.nombre ?? 'el registro'}?`,
        datos: { Registro: registro.numero ?? registro.nombre ?? '', Tipo: tipo }
      };
    } else if (accion === 'aprobar') {
      aprobarAsiento(id, estado.sesion);
      notificar(estado, 'El asiento quedó aprobado.', 'exito');
    } else if (accion === 'anular') {
      if (tipo === 'pago') marcarAnulado(id, estado.sesion);
      else anularAsiento(id, estado.sesion);
      notificar(estado, 'El movimiento quedó anulado.', 'exito');
    } else if (accion === 'marcar-pagado') {
      marcarPagado(id, estado.sesion);
      notificar(estado, 'El pago quedó registrado como pagado.', 'exito');
    } else if (accion === 'cerrar-periodo') {
      estado.confirmacion = {
        tipo: 'cerrar-periodo',
        registro,
        mensaje: `¿Desea cerrar el periodo ${registro.nombre ?? registro.periodo ?? ''}?`,
        datos: { Periodo: registro.nombre ?? registro.periodo ?? '' }
      };
    } else if (accion === 'historial') {
      estado.seleccion = { tipo, registro };
      estado.historial = historialPorMovimiento(tipo, id).eventos ?? [];
    }
  } catch (error) {
    capturarError(estado, error);
  }
  renderizar(estado);
}

function confirmarPendiente(estado) {
  const pendiente = estado.confirmacion;
  if (!pendiente) return;
  try {
    if (pendiente.tipo === 'eliminar') {
      if (pendiente.entidad === 'cuenta') eliminarCuenta(pendiente.id);
      if (pendiente.entidad === 'asiento') eliminarAsiento(pendiente.id, estado.sesion);
      notificar(estado, 'El registro se eliminó correctamente.', 'exito');
    }
    if (pendiente.tipo === 'cerrar-periodo') {
      cerrarPeriodo(pendiente.registro.id ?? pendiente.registro.periodo, estado.sesion);
      notificar(estado, 'El periodo quedó cerrado.', 'exito');
    }
    if (pendiente.tipo === 'restablecer-datos') {
      restablecerDatos();
      escribirColeccion(CLAVE_SEMILLA_CARGADA, false);
      notificar(estado, 'Los datos de ejemplo se restablecieron.', 'exito');
    }
    estado.confirmacion = null;
  } catch (error) {
    capturarError(estado, error);
  }
  renderizar(estado);
}

function modeloReporte(estado) {
  const datos = estadoDatos(estado);
  const periodo = datos.periodos.find((item) => (
    (item.id ?? item.periodo) === estado.periodoSeleccionadoId
  )) ?? obtenerPeriodoInicialResumen(datos.periodos);
  const reporte = estado.reporteSeleccionado;
  const calculadoras = {
    libroMayor,
    balanceComprobacion,
    estadoResultados,
    balanceGeneral
  };
  const calculadora = calculadoras[reporte] ?? libroMayor;
  const resultado = calculadora(periodo ?? {}, datos.cuentas, datos.asientos);
  return construirModeloExportacion(reporte, periodo, resultado);
}

function gestionarClick(estado, evento) {
  const objetivo = evento.target;
  if (!objetivo || typeof objetivo.closest !== 'function') return;
  const demo = objetivo.closest('[data-demo-rut]');
  if (demo) {
    iniciarSesionDesdeDatos(estado, demo.dataset.demoRut, demo.dataset.demoClave);
    return;
  }
  const opcion = objetivo.closest('[data-menu="opcion"]');
  if (opcion) {
    if (opcion.getAttribute('aria-disabled') === 'true') {
      notificar(estado, 'Acceso no disponible para la sección solicitada.', 'error');
      renderizar(estado);
      return;
    }
    navegar(estado, opcion.dataset.destino);
    return;
  }
  const detalleTotal = objetivo.closest('[data-detalle-total]');
  if (detalleTotal) {
    const clave = detalleTotal.dataset.total ?? '';
    const detalles = estado.raiz.querySelectorAll?.('[data-detalle-totales]') ?? [];
    for (const detalle of detalles) {
      if (detalle.dataset.total === clave) detalle.hidden = false;
    }
    return;
  }
  const cerrarDetalle = objetivo.closest('[data-cerrar-detalle]');
  if (cerrarDetalle) {
    const panel = cerrarDetalle.closest('[data-detalle-totales]');
    if (panel) panel.hidden = true;
    return;
  }
  const ordenar = objetivo.closest('[data-ordenar]');
  if (ordenar) {
    const columna = ordenar.dataset.ordenar;
    estado.sentido = estado.orden === columna && estado.sentido === 'asc' ? 'desc' : 'asc';
    estado.orden = columna;
    renderizar(estado);
    return;
  }
  const accionBoton = objetivo.closest('[data-accion-tabla]');
  if (accionBoton) {
    ejecutarAccionFila(estado, accionBoton);
    return;
  }
  const boton = objetivo.closest('[data-accion]');
  if (!boton) {
    const pestaña = objetivo.closest('[data-accion="seleccionar-reporte"]');
    if (pestaña) {
      estado.reporteSeleccionado = pestaña.dataset.reporte ?? 'libroMayor';
      renderizar(estado);
    }
    return;
  }
  const accion = boton.dataset.accion;
  if (accion === 'cerrar-sesion') {
    cerrarSesion();
    estado.sesion = null;
    limpiarMensaje(estado);
    if (typeof globalThis.location !== 'undefined') globalThis.location.hash = '';
    renderizar(estado);
    return;
  }
  if (accion === 'menu') {
    estado.menuAbierto = !estado.menuAbierto;
    renderizar(estado);
    return;
  }
  if (accion === 'cargar-datos') {
    cargarSemilla();
    escribirColeccion(CLAVE_SEMILLA_CARGADA, true);
    notificar(estado, 'Los datos de ejemplo se cargaron correctamente.', 'exito');
    renderizar(estado);
    return;
  }
  if (accion === 'restablecer-datos') {
    estado.confirmacion = {
      tipo: 'restablecer-datos',
      mensaje: '¿Desea restablecer los datos? Se eliminarán los movimientos registrados en esta sesión.',
      datos: { Alcance: 'Datos contables de la sesión' }
    };
    renderizar(estado);
    return;
  }
  if (accion === 'confirmar-eliminacion' || accion === 'confirmar') {
    confirmarPendiente(estado);
    return;
  }
  if (accion === 'cancelar-eliminacion') {
    estado.confirmacion = null;
    renderizar(estado);
    return;
  }
  if (accion === 'cancelar-formulario') {
    estado.entidad = null;
    limpiarMensaje(estado);
    renderizar(estado);
    return;
  }
  if (accion === 'crear-cuenta' || accion === 'crear-asiento' || accion === 'crear-pago' || accion === 'crear-periodo') {
    estado.entidad = {};
    limpiarMensaje(estado);
    renderizar(estado);
    return;
  }
  if (accion === 'agregar-linea' || accion === 'eliminar-linea') {
    const formulario = estado.raiz.querySelector('[data-formulario="asiento"]');
    const datos = leerFormulario(formulario);
    const lineas = Array.isArray(datos.lineas) ? [...datos.lineas] : [];
    if (accion === 'agregar-linea') lineas.push({ cuentaId: '', debe: '', haber: '', descripcion: '' });
    else lineas.splice(Number(boton.dataset.indice ?? 0), 1);
    estado.entidad = { ...datos, id: datos.id ?? '', lineas };
    renderizar(estado);
    return;
  }
  if (accion === 'seleccionar-reporte') {
    estado.reporteSeleccionado = boton.dataset.reporte ?? 'libroMayor';
    renderizar(estado);
    return;
  }
  if (accion === 'exportar-pdf' || accion === 'exportar-excel') {
    if (!puedeEjecutar(accion === 'exportar-pdf' ? 'exportarPdf' : 'exportarExcel', 'reportes', estado.sesion)) {
      notificar(estado, 'No tiene permisos para exportar reportes.', 'error');
      renderizar(estado);
      return;
    }
    const modelo = modeloReporte(estado);
    const nombre = accion === 'exportar-pdf' ? exportarPDF(modelo) : exportarExcel(modelo);
    notificar(estado, nombre ? `Se generó ${nombre}.` : 'No se pudo generar el archivo.', nombre ? 'exito' : 'error');
    renderizar(estado);
    return;
  }
  if (accion === 'detalle-total') {
    const clave = boton.dataset.total ?? '';
    const detalles = estado.raiz.querySelectorAll?.('[data-detalle-totales]') ?? [];
    for (const detalle of detalles) {
      if (detalle.dataset.total === clave) detalle.hidden = false;
    }
    return;
  }
  if (accion === 'buscar') return;
}

function gestionarSubmit(estado, evento) {
  const formulario = evento.target;
  if (!formulario || typeof formulario.matches !== 'function') return;
  evento.preventDefault?.();
  if (formulario.matches('[data-acceso="formulario"]')) return gestionarAcceso(estado, formulario);
  if (formulario.matches('[data-filtros]')) return aplicarFiltros(estado, formulario);
  if (formulario.matches('[data-filtro-auditoria]')) {
    estado.filtrosAuditoria = leerFiltros(formulario);
    renderizar(estado);
    return;
  }
  if (formulario.matches('[data-formulario]')) {
    const tipo = formulario.dataset.formulario;
    guardarEntidad(estado, tipo, leerFormulario(formulario));
  }
}

function gestionarCambio(estado, evento) {
  const objetivo = evento.target;
  if (!objetivo || typeof objetivo.closest !== 'function') return;
  if (objetivo.dataset?.accion === 'cambiar-periodo') {
    estado.periodoSeleccionadoId = objetivo.value ?? '';
    renderizar(estado);
  }
  if (objetivo.dataset?.accion === 'cambiar-reporte') {
    estado.reporteSeleccionado = objetivo.value ?? 'libroMayor';
    renderizar(estado);
  }
}

function gestionarEntrada(estado, evento) {
  const objetivo = evento.target;
  if (!objetivo || typeof objetivo.matches !== 'function') return;
  if (!objetivo.matches('[data-acceso="rut"]')) return;
  const formateado = formatearRUTEnEdicion(objetivo.value);
  if (objetivo.value !== formateado) objetivo.value = formateado;
}

function gestionarReset(estado, evento) {
  const formulario = evento.target;
  if (!formulario?.matches?.('[data-filtros]')) return;
  estado.valoresFiltros = {};
  estado.termino = '';
  window.setTimeout?.(() => renderizar(estado), 0) ?? renderizar(estado);
}

function gestionarHash(estado) {
  if (!estado.sesion) return;
  const vista = vistaDesdeHash();
  if (vista && vista !== estado.vistaActiva) navegar(estado, vista);
}

function agregarEscuchas(estado) {
  const raiz = estado.raiz;
  const manejadores = [
    ['submit', (evento) => gestionarSubmit(estado, evento)],
    ['click', (evento) => gestionarClick(estado, evento)],
    ['change', (evento) => gestionarCambio(estado, evento)],
    ['input', (evento) => gestionarEntrada(estado, evento)],
    ['reset', (evento) => gestionarReset(estado, evento)]
  ];
  for (const [nombre, manejador] of manejadores) {
    raiz.addEventListener(nombre, manejador);
    estado.limpiadores.push(() => raiz.removeEventListener(nombre, manejador));
  }
  if (typeof globalThis.window !== 'undefined' && typeof globalThis.window.addEventListener === 'function') {
    const alCambiarHash = () => gestionarHash(estado);
    const alRedimensionar = () => {
      const nuevoAncho = anchoActual();
      if (nuevoAncho !== estado.ancho) {
        estado.ancho = nuevoAncho;
        renderizar(estado);
      }
    };
    globalThis.window.addEventListener('hashchange', alCambiarHash);
    globalThis.window.addEventListener('resize', alRedimensionar);
    estado.limpiadores.push(() => globalThis.window.removeEventListener('hashchange', alCambiarHash));
    estado.limpiadores.push(() => globalThis.window.removeEventListener('resize', alRedimensionar));
  }
}

let instancia = null;

export function initApp(raiz = null, opciones = {}) {
  if (instancia?.limpiadores?.length) {
    for (const limpiar of instancia.limpiadores) limpiar();
  }
  const estado = crearEstado(opciones);
  estado.raiz = raiz ?? (typeof globalThis.document !== 'undefined' ? globalThis.document.getElementById('app') : null);
  instancia = estado;
  if (!estado.raiz) return null;
  estado.sesion = obtenerSesion();
  if (estado.sesion) asegurarSemilla();
  const vista = vistaDesdeHash();
  estado.vistaActiva = vista && (!estado.sesion || tieneAcceso(vista, estado.sesion)) ? vista : 'panel';
  agregarEscuchas(estado);
  renderizar(estado);
  return {
    estado,
    renderizar: () => renderizar(estado),
    navegar: (destino) => navegar(estado, destino),
    obtenerDatos: () => estadoDatos(estado),
    crearSemilla,
    destruir: () => {
      for (const limpiar of estado.limpiadores) limpiar();
      estado.limpiadores = [];
    }
  };
}

export const boot = initApp;
