export const NOMBRE_EMPRESA = 'Comercial Los Andes SpA';

export const IDENTIDAD_EMPRESA = Object.freeze({
  nombre: NOMBRE_EMPRESA,
  logotipo: 'svg-en-linea',
  ariaLabel: `Logo de ${NOMBRE_EMPRESA}`
});

export const paleta = Object.freeze({
  primario: '#0f4c5c',
  exito: '#16794c',
  error: '#b42318',
  advertencia: '#a15c00',
  informacion: '#1d6f8c',
  texto: '#0b3946',
  fondo: '#f7fafb'
});

export const PALETA_ESTADOS = Object.freeze({
  pagado: 'estado-ok',
  aprobado: 'estado-ok',
  cerrado: 'estado-ok',
  activa: 'estado-ok',
  pendiente: 'estado-aviso',
  borrador: 'estado-aviso',
  abierto: 'estado-aviso',
  vencido: 'estado-error',
  cancelado: 'estado-error',
  anulado: 'estado-error',
  inactiva: 'estado-error'
});

export const ICONOS_SECCION = Object.freeze({
  panel: '⌂',
  dashboard: '⌂',
  resumen: '▤',
  cuentas: '☰',
  asientos: '✎',
  pagos: '$',
  periodos: '◷',
  reportes: '▥',
  auditoria: '◎',
  alertas: '!'
});

export const ETIQUETAS_SECCION = Object.freeze({
  panel: 'Panel principal',
  dashboard: 'Panel principal',
  resumen: 'Resumen financiero',
  cuentas: 'Cuentas contables',
  asientos: 'Asientos contables',
  pagos: 'Pagos y cobros',
  periodos: 'Gestión de periodos',
  reportes: 'Reportes financieros',
  auditoria: 'Auditoría',
  alertas: 'Alertas de vencimientos'
});

const SECCIONES_MENU = Object.freeze([
  'panel',
  'resumen',
  'cuentas',
  'asientos',
  'pagos',
  'periodos',
  'reportes',
  'auditoria',
  'alertas'
]);

const PANTALLA_SECCION = Object.freeze({
  panel: 'dashboard',
  dashboard: 'dashboard',
  resumen: 'resumen',
  cuentas: 'cuentas',
  asientos: 'asientos',
  pagos: 'pagos',
  periodos: 'periodos',
  reportes: 'reportes',
  auditoria: 'auditoria',
  alertas: 'alertas'
});

const TIPOS_MENSAJE = new Set(['exito', 'error', 'advertencia', 'informacion', 'info', 'success', 'warning', 'danger']);
const ESTADOS_VISTA = new Set(['cargando', 'vacio', 'error', 'listo']);
const ORDEN_ESTADO = Object.freeze({
  borrador: 0,
  pendiente: 1,
  abierto: 1,
  aprobado: 2,
  pagado: 2,
  cerrado: 2,
  activa: 2,
  vencido: 3,
  cancelado: 4,
  anulado: 5,
  inactiva: 5
});

export function iconoSeccion(seccion) {
  return ICONOS_SECCION[String(seccion ?? '')] || '•';
}

export function normalizarTexto(valor) {
  return String(valor ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

export function compararTexto(a, b) {
  return normalizarTexto(a).localeCompare(normalizarTexto(b), 'es', { sensitivity: 'base' });
}

export function compararNumero(a, b) {
  return (Number(a) || 0) - (Number(b) || 0);
}

export function compararFecha(a, b) {
  return String(a ?? '').localeCompare(String(b ?? ''));
}

export function compararEstado(estado) {
  return ORDEN_ESTADO[normalizarTexto(estado)] ?? 99;
}

function inferirTipo(lista, clave) {
  const nombre = String(clave ?? '');
  if (/centavos|monto|total|debe|haber|saldo/i.test(nombre)) return 'numero';
  if (/fecha|vencimiento|creadoEn|actualizadoEn/i.test(nombre)) return 'fecha';
  if (/estado|status/i.test(nombre)) return 'estado';
  const valores = lista.map((registro) => registro?.[clave]).filter((valor) => valor !== null && valor !== undefined && valor !== '');
  if (valores.length === 0) return 'texto';
  if (valores.every((valor) => typeof valor === 'number' || (typeof valor === 'string' && /^-?\d+(?:\.\d+)?$/.test(valor)))) return 'numero';
  if (valores.every((valor) => /^\d{4}-\d{2}-\d{2}$/.test(String(valor)))) return 'fecha';
  if (valores.every((valor) => Object.hasOwn(ORDEN_ESTADO, normalizarTexto(valor)))) return 'estado';
  return 'texto';
}

export function ordenarRegistros(lista, clave, direccion = 'asc', tipo = null) {
  const registros = Array.isArray(lista) ? lista : [];
  const sentido = direccion === 'desc' || direccion === 'descendente' || direccion === -1 ? -1 : 1;
  const clase = tipo || inferirTipo(registros, clave);
  const copia = registros.map((registro, indice) => ({ registro, indice }));
  copia.sort((a, b) => {
    const valorA = a.registro?.[clave];
    const valorB = b.registro?.[clave];
    let comparacion = 0;
    if (clase === 'numero' || clase === 'centavos' || clase === 'monto') comparacion = compararNumero(valorA, valorB);
    else if (clase === 'fecha') comparacion = compararFecha(valorA, valorB);
    else if (clase === 'estado') comparacion = compararNumero(compararEstado(valorA), compararEstado(valorB));
    else comparacion = compararTexto(valorA, valorB);
    return comparacion === 0 ? a.indice - b.indice : comparacion * sentido;
  });
  return copia.map((entrada) => entrada.registro);
}

export function confirmarEliminacion(nombre) {
  const texto = String(nombre ?? '').trim();
  const mensaje = texto === ''
    ? '¿Confirmar la eliminación?'
    : (/^[¿?]/.test(texto) ? texto : `¿Confirmar la eliminación de ${texto}?`);
  const confirmar = globalThis.window?.confirm || globalThis.confirm;
  if (typeof confirmar !== 'function') return false;
  try {
    return Boolean(confirmar(mensaje));
  } catch (error) {
    return false;
  }
}

function normalizarTipoMensaje(tipo) {
  if (tipo === 'success') return 'exito';
  if (tipo === 'warning') return 'advertencia';
  if (tipo === 'danger') return 'error';
  return TIPOS_MENSAJE.has(tipo) ? tipo : 'info';
}

export function mostrarMensaje(mensaje, tipo = 'info') {
  if (typeof document === 'undefined') return null;
  let texto = mensaje;
  let clase = tipo;
  if (TIPOS_MENSAJE.has(mensaje) && typeof tipo === 'string' && !TIPOS_MENSAJE.has(tipo)) {
    texto = tipo;
    clase = mensaje;
  }
  const contenedor = document.querySelector('[data-mensaje="global"]') || document.querySelector('[data-mensaje]');
  if (!contenedor) return null;
  const contenido = texto === null || texto === undefined ? '' : String(texto);
  contenedor.textContent = contenido;
  contenedor.dataset.tipo = normalizarTipoMensaje(clase);
  contenedor.hidden = contenido === '';
  return contenedor;
}

export function estadoVista(nombre, vacio, mensaje = '') {
  if (typeof document === 'undefined') return null;
  const estado = typeof vacio === 'string' && ESTADOS_VISTA.has(vacio)
    ? vacio
    : (vacio === true ? 'vacio' : 'listo');
  const textos = Object.freeze({
    cargando: 'Cargando…',
    vacio: 'No hay registros para mostrar.',
    error: 'No se pudo cargar la información.',
    listo: ''
  });
  const contenido = mensaje === null || mensaje === undefined || mensaje === ''
    ? textos[estado]
    : String(mensaje);
  const selectores = `[data-estado-vista="${String(nombre ?? '').replace(/"/g, '')}"]`;
  const contenedor = document.querySelector(selectores) || document.querySelector('[data-estado-vista]');
  if (!contenedor) return null;
  contenedor.dataset.estado = estado;
  contenedor.dataset.vista = String(nombre ?? '');
  contenedor.textContent = contenido;
  contenedor.hidden = estado === 'listo' && contenido === '';
  return contenedor;
}

function extraerPermisos(entrada) {
  if (Array.isArray(entrada)) return entrada;
  if (!entrada || typeof entrada !== 'object') return [];
  if (Array.isArray(entrada.permisos)) return entrada.permisos;
  if (entrada.permisos && typeof entrada.permisos === 'object') {
    return Object.entries(entrada.permisos).map(([seccion, permiso]) => (
      permiso && typeof permiso === 'object'
        ? { seccion, ...permiso }
        : { seccion, acceso: permiso, visibleEnMenu: true }
    ));
  }
  return [];
}

export function obtenerOpcionesMenu(permisos, rolId = '') {
  const lista = extraerPermisos(permisos);
  const idRol = typeof rolId === 'string' ? rolId : String(permisos?.rolId ?? '');
  const porSeccion = new Map();
  for (const permiso of lista) {
    if (!permiso || typeof permiso !== 'object') continue;
    const seccion = String(permiso.seccion ?? permiso.seccionId ?? '');
    if (seccion === '' || permiso.visibleEnMenu === false) continue;
    const acceso = permiso.acceso ?? (permiso.lectura ? 'lectura' : 'ninguno');
    if (!acceso || acceso === 'ninguno') continue;
    porSeccion.set(seccion, {
      seccion,
      pantalla: PANTALLA_SECCION[seccion] || seccion,
      etiqueta: ETIQUETAS_SECCION[seccion] || permiso.etiqueta || seccion,
      acceso,
      acciones: Array.isArray(permiso.acciones) ? [...permiso.acciones] : [],
      rolId: idRol
    });
  }
  return SECCIONES_MENU.filter((seccion) => porSeccion.has(seccion)).map((seccion) => porSeccion.get(seccion));
}
