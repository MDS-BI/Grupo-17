import { PANEL_POR_ROL } from '../contabilidad/roles.js';
import { puedeEjecutar, puedeVerAlertas } from '../contabilidad/permisos.js';
import { formatearCLP } from '../contabilidad/dinero.js';
import { formatearFecha } from '../contabilidad/fechas.js';
import { ordenarRegistros } from '../contabilidad/interfaz-config.js';
import { formatearAlerta, resumirAlertas } from '../contabilidad/alertas-vencimientos.js';
import { renderizarAnalisisFinanciero } from './analisis-financiero.js';

function documentoActivo() {
  return typeof document === 'undefined' ? null : document;
}

function texto(valor) {
  return valor === null || valor === undefined ? '' : String(valor);
}

function arreglo(valor) {
  return Array.isArray(valor) ? valor : [];
}

function centavos(valor) {
  const numero = Number(valor);
  return Number.isFinite(numero) ? Math.trunc(numero) : 0;
}

function crearElemento(etiqueta, atributos = {}, contenido = '') {
  const doc = documentoActivo();
  if (!doc) return null;
  const nodo = doc.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) {
    if (valor !== null && valor !== undefined && valor !== false) nodo.setAttribute(clave, String(valor));
  }
  if (contenido !== '') nodo.textContent = texto(contenido);
  return nodo;
}

function valorDe(origen, claves) {
  for (const clave of claves) {
    if (origen && origen[clave] !== undefined && origen[clave] !== null) return origen[clave];
  }
  return '';
}

function fechaDe(registro) {
  const fecha = valorDe(registro, ['fecha', 'fechaInicio', 'vencimiento', 'creadoEn', 'creadoEnISO']);
  return formatearFecha(fecha) || texto(fecha);
}

function estadoDe(registro) {
  return texto(valorDe(registro, ['estado', 'situacion']));
}

function listaDe(titulo, elementos, mensajeVacio) {
  const seccion = crearElemento('section', { class: 'tarjeta', 'data-seccion-panel': titulo });
  if (!seccion) return null;
  seccion.appendChild(crearElemento('h3', {}, titulo));
  if (elementos.length === 0) {
    seccion.appendChild(crearElemento('p', { class: 'estado-vista', role: 'status' }, mensajeVacio));
    return seccion;
  }
  const lista = crearElemento('ul', { class: 'lista-panel' });
  for (const elemento of elementos) {
    lista?.appendChild(crearElemento('li', {}, elemento));
  }
  seccion.appendChild(lista);
  return seccion;
}

function definicion(etiqueta, valor) {
  const grupo = crearElemento('div', { class: 'dato-panel' });
  if (!grupo) return null;
  grupo.append(
    crearElemento('dt', {}, etiqueta),
    crearElemento('dd', {}, valor)
  );
  return grupo;
}

function seccionResumenIntegral(datos) {
  const resumen = datos.resumen && typeof datos.resumen === 'object' ? datos.resumen : {};
  const seccion = crearElemento('section', { class: 'tarjeta', 'data-seccion-panel': 'Resumen integral' });
  if (!seccion) return null;
  seccion.appendChild(crearElemento('h3', {}, 'Resumen integral'));
  const lista = crearElemento('dl', { class: 'datos-panel' });
  const ingresos = centavos(valorDe(resumen, ['ingresosCentavos', 'ingresos', 'totalIngresosCentavos']));
  const gastos = centavos(valorDe(resumen, ['gastosCentavos', 'gastos', 'totalGastosCentavos']));
  const resultado = centavos(valorDe(resumen, ['resultadoCentavos', 'resultado']));
  for (const [etiqueta, valor] of [
    ['Ingresos', formatearCLP(ingresos)],
    ['Gastos', formatearCLP(gastos)],
    ['Resultado', formatearCLP(resultado)],
    ['Cuentas contables', String(arreglo(datos.cuentas).length)],
    ['Asientos contables', String(arreglo(datos.asientos).length)],
    ['Pagos y cobros', String(arreglo(datos.pagos).length)]
  ]) {
    lista?.appendChild(definicion(etiqueta, valor));
  }
  seccion.appendChild(lista);
  return seccion;
}

function seccionEstadoPeriodos(datos) {
  const periodos = arreglo(datos.periodos);
  const elementos = periodos.map((periodo) => {
    const nombre = texto(valorDe(periodo, ['nombre', 'id'])) || 'Periodo sin nombre';
    const estado = estadoDe(periodo) || 'sin estado';
    const inicio = fechaDe({ fecha:valorDe(periodo, ['fechaInicio', 'inicio']) });
    const fin = fechaDe({ fecha:valorDe(periodo, ['fechaFin', 'fin']) });
    return inicio === '' && fin === '' ? `${nombre} · ${estado}` : `${nombre} · ${estado} · ${inicio} a ${fin}`;
  });
  const seccion = listaDe('Estado de periodos', elementos, 'No hay periodos registrados.');
  if (seccion) {
    seccion.dataset.estadoPeriodos = '';
    seccion.insertBefore(crearElemento('p', { class: 'texto-ayuda' }, 'Consulta y cierre de periodos.'), seccion.querySelector('ul, p[role="status"]'));
  }
  return seccion;
}

function seccionAsuntosPrioritarios(datos) {
  const personalizados = arreglo(datos.asuntosPrioritarios).map((asunto) => (
    typeof asunto === 'string' ? asunto : texto(valorDe(asunto, ['texto', 'mensaje', 'detalle', 'etiqueta']))
  )).filter((asunto) => asunto !== '');
  const abiertos = arreglo(datos.periodos).filter((periodo) => estadoDe(periodo) === 'abierto').length;
  const pendientes = arreglo(datos.pagos).filter((pago) => estadoDe(pago) === 'pendiente').length;
  if (personalizados.length === 0 && abiertos > 0) personalizados.push(`Hay ${abiertos} periodo(s) abierto(s) para revisar.`);
  if (personalizados.length === 0 && pendientes > 0) personalizados.push(`Hay ${pendientes} pago(s) o cobro(s) pendiente(s).`);
  if (personalizados.length === 0) personalizados.push('No hay asuntos prioritarios en este momento.');
  return listaDe('Asuntos prioritarios', personalizados, 'No hay asuntos prioritarios en este momento.');
}

function seccionCuentasContador(datos) {
  const cuentas = arreglo(datos.cuentas);
  const activas = cuentas.filter((cuenta) => cuenta?.activa !== false).length;
  const elementos = [
    `Cuentas registradas: ${cuentas.length}`,
    `Cuentas activas: ${activas}`,
    `Cuentas inactivas: ${cuentas.length - activas}`
  ];
  return listaDe('Cuentas contables', elementos, 'No hay cuentas contables registradas.');
}

function seccionAsientosContador(datos) {
  const asientos = arreglo(datos.asientos);
  const pendientes = asientos.filter((asiento) => ['borrador', 'pendiente'].includes(estadoDe(asiento)));
  const elementos = pendientes.slice(0, 6).map((asiento) => {
    const concepto = texto(valorDe(asiento, ['concepto', 'numero', 'id'])) || 'Asiento';
    return `${concepto} · ${estadoDe(asiento) || 'borrador'} · ${fechaDe(asiento)}`;
  });
  if (elementos.length > 0) elementos.push(`Total de asientos pendientes: ${pendientes.length}`);
  return listaDe('Asientos pendientes', elementos, 'No hay asientos pendientes de revisión.');
}

function seccionReportes(disponibles, titulo = 'Reportes disponibles') {
  const elementos = disponibles.length > 0 ? disponibles : ['Los reportes financieros están disponibles para consulta.'];
  return listaDe(titulo, elementos, 'No hay reportes disponibles.');
}

function seccionPagosRecientes(datos) {
  const pagos = ordenarRegistros(arreglo(datos.pagos), 'fecha', 'desc').slice(0, 6);
  const elementos = pagos.map((pago) => {
    const numero = texto(valorDe(pago, ['numero', 'id'])) || 'Pago o cobro';
    const entidad = texto(valorDe(pago, ['entidadNombre', 'entidad', 'nombre'])) || 'sin tercero';
    const monto = formatearCLP(centavos(valorDe(pago, ['montoCentavos', 'monto'])));
    return `${numero} · ${entidad} · ${monto} · ${fechaDe(pago)}`;
  });
  return listaDe('Pagos y cobros recientes', elementos, 'No hay pagos ni cobros registrados.');
}

function seccionFlujoEfectivo(datos) {
  const resumen = datos.resumen && typeof datos.resumen === 'object' ? datos.resumen : {};
  const pendientes = centavos(valorDe(resumen, ['pagosPendientes', 'pendientesCentavos']));
  const pagados = centavos(valorDe(resumen, ['pagosPagados', 'pagadosCentavos']));
  const seccion = crearElemento('section', { class: 'tarjeta', 'data-seccion-panel': 'Flujo de efectivo' });
  if (!seccion) return null;
  seccion.appendChild(crearElemento('h3', {}, 'Flujo de efectivo'));
  const lista = crearElemento('dl', { class: 'datos-panel' });
  lista?.append(
    definicion('Pagos pendientes', formatearCLP(pendientes)),
    definicion('Pagos realizados', formatearCLP(pagados))
  );
  seccion.appendChild(lista);
  return seccion;
}

function seccionAlertasTesorero(datos, sesion) {
  if (!puedeVerAlertas(sesion)) return null;
  const grupos = resumirAlertas(arreglo(datos.alertas));
  const seccion = crearElemento('section', {
    class: 'tarjeta alertas-tesorero',
    'data-alertas-tesorero': '',
    'aria-label': 'Alertas de tesorería'
  });
  if (!seccion) return null;
  seccion.appendChild(crearElemento('h3', {}, 'Alertas de vencimientos'));
  const vencidos = crearElemento('p', { class: 'alerta alerta-error', 'data-alerta-vencidos': '' }, formatearAlerta(grupos.vencidos));
  const semanales = crearElemento('p', { class: 'alerta alerta-aviso', 'data-alerta-semanal': '' }, formatearAlerta(grupos.venceEstaSemana));
  const sinAlertas = crearElemento('p', { class: 'alerta alerta-ok', 'data-sin-alertas': '', role: 'status' }, 'No hay vencimientos próximos.');
  if (vencidos) vencidos.hidden = grupos.vencidos.cantidad === 0;
  if (semanales) semanales.hidden = grupos.venceEstaSemana.cantidad === 0;
  if (sinAlertas) sinAlertas.hidden = grupos.vencidos.cantidad > 0 || grupos.venceEstaSemana.cantidad > 0;
  seccion.append(vencidos, semanales, sinAlertas);
  return seccion;
}

function seccionTrazabilidad(datos) {
  const eventos = arreglo(datos.auditoria).slice(0, 6);
  const elementos = eventos.map((evento) => {
    const accion = texto(valorDe(evento, ['accion', 'tipo'])) || 'Acción registrada';
    const entidad = texto(valorDe(evento, ['entidad', 'detalle'])) || 'sin detalle';
    return `${accion} · ${entidad} · ${fechaDe(evento)}`;
  });
  return listaDe('Trazabilidad de movimientos', elementos, 'No hay movimientos trazables registrados.');
}

function seccionHistorial(datos) {
  const historial = arreglo(datos.historial ?? datos.auditoria).slice(0, 6);
  const elementos = historial.map((entrada) => {
    const detalle = texto(valorDe(entrada, ['detalle', 'accion', 'entidad'])) || 'Historial';
    return `${detalle} · ${fechaDe(entrada)}`;
  });
  return listaDe('Historial de auditoría', elementos, 'No hay historial disponible.');
}

export function contenidoPanel(sesion, datos = {}) {
  const doc = documentoActivo();
  if (!doc) return null;
  const tipo = texto(sesion?.panelInicio) || PANEL_POR_ROL[texto(sesion?.rolId)] || '';
  const contenedor = crearElemento('div', { class: 'contenido-panel', 'data-panel-tipo': tipo });
  if (!contenedor) return null;
  const agregar = (nodo) => {
    if (nodo) contenedor.appendChild(nodo);
  };
  if (tipo === 'integral') {
    agregar(seccionResumenIntegral(datos));
    agregar(seccionEstadoPeriodos(datos));
    agregar(renderizarAnalisisFinanciero({ ...datos, sesion }));
    agregar(seccionAsuntosPrioritarios(datos));
  } else if (tipo === 'contable') {
    agregar(seccionCuentasContador(datos));
    agregar(seccionAsientosContador(datos));
    agregar(seccionReportes(arreglo(datos.reportes)));
  } else if (tipo === 'tesoreria') {
    agregar(seccionPagosRecientes(datos));
    agregar(seccionFlujoEfectivo(datos));
    agregar(seccionAlertasTesorero(datos, sesion));
  } else if (tipo === 'auditoria') {
    agregar(seccionTrazabilidad(datos));
    agregar(seccionReportes(arreglo(datos.reportes)));
    agregar(seccionHistorial(datos));
  } else {
    agregar(listaDe('Panel principal', ['No hay información disponible para este perfil.'], 'No hay información disponible para este perfil.'));
  }
  return contenedor;
}

export function renderizarAccionesPanel(sesion) {
  const doc = documentoActivo();
  if (!doc) return null;
  const fragmento = doc.createDocumentFragment();
  const acciones = [
    { accion: 'cargarDatos', permitida: puedeEjecutar('cargarDatos', sesion), etiqueta: 'Cargar datos de ejemplo', clase: 'boton boton-primario' },
    { accion: 'restablecerDatos', permitida: puedeEjecutar('restablecerDatos', sesion), etiqueta: 'Restablecer datos', clase: 'boton boton-secundario' },
    { accion: 'cerrar-sesion', permitida: puedeEjecutar('cerrarSesion', sesion), etiqueta: 'Cerrar sesión', clase: 'boton boton-secundario' }
  ];
  for (const entrada of acciones) {
    if (!entrada.permitida) continue;
    const boton = crearElemento('button', {
      type: 'button',
      class: entrada.clase,
      'data-accion': entrada.accion
    }, entrada.etiqueta);
    fragmento.appendChild(boton);
  }
  return fragmento;
}

export function renderizarPanelInicio(sesion, datos = {}) {
  const doc = documentoActivo();
  if (!doc) return null;
  const panel = doc.querySelector('[data-panel="inicio"]');
  if (!panel) return null;
  const tipo = texto(sesion?.panelInicio) || PANEL_POR_ROL[texto(sesion?.rolId)] || '';
  panel.dataset.panelRol = tipo;
  const contenido = contenidoPanel(sesion, datos);
  panel.replaceChildren(...(contenido ? [contenido] : []));
  const acciones = doc.querySelector('[data-acciones-panel]');
  if (acciones) {
    const fragmento = renderizarAccionesPanel(sesion);
    acciones.replaceChildren(...(fragmento ? [fragmento] : []));
  }
  return panel;
}
