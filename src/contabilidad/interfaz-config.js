import { userConfig } from '../module-config.js';
import { formatearCLPCompacto } from './dinero.js';
import { compararFechas } from './fechas.js';
import { opcionesMenu } from './permisos.js';

export const NOMBRE_EMPRESA = userConfig.labels.nombreEmpresa;
export const ETIQUETA_ARIA = userConfig.labels.etiquetaInterfaz;
export const IDENTIDAD_EMPRESA = Object.freeze({
  nombre: NOMBRE_EMPRESA,
  logotipo: 'logo',
  ariaLabel: ETIQUETA_ARIA
});
export const paleta = Object.freeze({
  primario: '#17324d',
  exito: '#1b7a4b',
  error: '#a3282c',
  advertencia: '#b7791f',
  informacion: '#1d5f8a',
  texto: '#1f2933',
  fondo: '#f5f7fa'
});

export const PALETA_ESTADOS = {
  aprobado: { color: '#1b7a4b', token: '--exito' },
  pagado: { color: '#1b7a4b', token: '--exito' },
  activo: { color: '#1b7a4b', token: '--exito' },
  abierto: { color: '#1b7a4b', token: '--exito' },
  pendiente: { color: '#b7791f', token: '--advertencia' },
  vencido: { color: '#b7791f', token: '--advertencia' },
  borrador: { color: '#5a6b7b', token: '--neutro' },
  cerrado: { color: '#5a6b7b', token: '--neutro' },
  anulado: { color: '#a3282c', token: '--error' },
  cancelado: { color: '#a3282c', token: '--error' }
};

export const ICONOS = {
  panel: 'layout-dashboard',
  resumen: 'chart-pie',
  cuentas: 'book-open',
  asientos: 'file-text',
  pagos: 'banknote',
  periodos: 'calendar',
  reportes: 'bar-chart'
};

const COLUMNAS_TABLA = {
  asientos: [
    { clave: 'numero', etiqueta: 'Número' },
    { clave: 'fecha', etiqueta: 'Fecha' },
    { clave: 'descripcion', etiqueta: 'Descripción' },
    { clave: 'cuenta', etiqueta: 'Cuenta', ocultarEnMovil: true },
    { clave: 'debe', etiqueta: 'Debe' },
    { clave: 'haber', etiqueta: 'Haber' },
    { clave: 'estado', etiqueta: 'Estado' },
    { clave: 'acciones', etiqueta: 'Acciones' }
  ],
  pagos: [
    { clave: 'numero', etiqueta: 'Número' },
    { clave: 'fecha', etiqueta: 'Fecha' },
    { clave: 'tercero', etiqueta: 'Tercero', ocultarEnMovil: true },
    { clave: 'concepto', etiqueta: 'Concepto' },
    { clave: 'monto', etiqueta: 'Monto' },
    { clave: 'estado', etiqueta: 'Estado' },
    { clave: 'vencimiento', etiqueta: 'Vencimiento' },
    { clave: 'acciones', etiqueta: 'Acciones' }
  ],
  auditoria: [
    { clave: 'fecha', etiqueta: 'Fecha' },
    { clave: 'usuario', etiqueta: 'Usuario', ocultarEnMovil: true },
    { clave: 'accion', etiqueta: 'Acción' },
    { clave: 'entidad', etiqueta: 'Entidad' },
    { clave: 'detalle', etiqueta: 'Detalle' },
    { clave: 'acciones', etiqueta: 'Acciones' }
  ]
};

const COLUMNAS_GENERICAS = [
  { clave: 'numero', etiqueta: 'Número' },
  { clave: 'descripcion', etiqueta: 'Descripción' },
  { clave: 'valor', etiqueta: 'Valor' },
  { clave: 'estado', etiqueta: 'Estado' },
  { clave: 'acciones', etiqueta: 'Acciones' }
];

export function configurarInterfaz(ancho = 'escritorio') {
  const efectivo = ancho === 'movil' || ancho === 'mobile' || ancho === 'small'
    ? 'movil'
    : 'escritorio';
  return {
    ancho: efectivo,
    menuAbierto: efectivo !== 'movil',
    modulo: userConfig.nombreModulo,
    iconos: { ...ICONOS },
    paleta: {
      primario: userConfig.colorAcento,
      exito: PALETA_ESTADOS.aprobado.color,
      advertencia: PALETA_ESTADOS.pendiente.color,
      error: PALETA_ESTADOS.anulado.color,
      neutro: PALETA_ESTADOS.borrador.color
    }
  };
}

export function alternarMenu(estado) {
  const actual = estado && typeof estado === 'object' ? estado : configurarInterfaz();
  if (actual.ancho !== 'movil') return { ...actual };
  return { ...actual, menuAbierto: !actual.menuAbierto };
}

export function aplicarAccesibilidad(raiz, opciones = {}) {
  if (!raiz || typeof raiz.setAttribute !== 'function') return null;
  const alto = opciones.altoContraste === true;
  const reducir = opciones.reducirMovimiento === true;
  const tamano = opciones.tamanoTexto || 'normal';
  const etiqueta = opciones.etiqueta || ETIQUETA_ARIA;
  raiz.setAttribute('data-alto-contraste', String(alto));
  raiz.setAttribute('data-reducir-movimiento', String(reducir));
  raiz.setAttribute('data-tamano-texto', tamano);
  raiz.setAttribute('aria-label', etiqueta);
  raiz.classList?.toggle('alta-contraste', alto);
  raiz.classList?.toggle('reducir-movimiento', reducir);
  const controles = typeof raiz.querySelectorAll === 'function'
    ? raiz.querySelectorAll('button, [role="button"], a[href]')
    : [];
  controles.forEach((control) => {
    const texto = String(control.textContent ?? '').trim();
    if (texto && typeof control.setAttribute === 'function') {
      control.setAttribute('aria-label', texto);
    }
  });
  return raiz;
}

export function obtenerOpcionesMenu(sesion, ancho = 'escritorio') {
  return opcionesMenu(sesion, ancho);
}

function tipoOrden(columna, tipo) {
  if (tipo) return tipo;
  const nombre = String(columna ?? '').toLowerCase();
  if (nombre.includes('fecha') || nombre.includes('vencimiento')) return 'fecha';
  if (/monto|importe|debe|haber|saldo|centavos|valor/.test(nombre)) return 'centavos';
  if (nombre.includes('estado')) return 'estado';
  return 'texto';
}

export function ordenarRegistros(registros, columna, direccion = 'asc', tipo = null) {
  if (!Array.isArray(registros)) return [];
  const factor = direccion === 'desc' ? -1 : 1;
  const modo = tipoOrden(columna, tipo);
  return [...registros].sort((primero, segundo) => {
    const a = primero?.[columna];
    const b = segundo?.[columna];
    let comparacion = 0;
    if (modo === 'centavos') {
      comparacion = Number(a ?? 0) - Number(b ?? 0);
    } else if (modo === 'fecha') {
      comparacion = compararFechas(a, b);
    } else {
      comparacion = String(a ?? '').localeCompare(String(b ?? ''), 'es');
    }
    return comparacion * factor;
  });
}

export function obtenerColumnasTabla(tipo, ancho = 'escritorio') {
  const definiciones = COLUMNAS_TABLA[tipo] ?? COLUMNAS_GENERICAS;
  const esMovil = ancho === 'movil' || ancho === 'mobile' || ancho === 'small';
  return definiciones
    .filter((columna) => !(esMovil && columna.ocultarEnMovil))
    .map(({ clave, etiqueta }) => ({ clave, etiqueta }));
}

export function estadoVista(tipo, datos, mensaje = '') {
  if (typeof datos === 'string') {
    if (typeof globalThis.document === 'undefined') return { estado: datos, mensaje };
    const elemento = globalThis.document.querySelector('[data-estado-vista]');
    if (!elemento) return { estado: datos, mensaje };
    elemento.dataset.estado = datos;
    elemento.textContent = datos === 'cargando' ? 'Cargando…' : mensaje;
    return elemento;
  }
  const cargando = datos === undefined;
  const vacio = !cargando && (!datos || (Array.isArray(datos) && datos.length === 0));
  return {
    tipo,
    cargando,
    vacio,
    error: datos?.error ?? null
  };
}

export function confirmarEliminacion(mensaje) {
  if (typeof globalThis.window === 'undefined' || typeof globalThis.window.confirm !== 'function') return false;
  return globalThis.window.confirm(String(mensaje ?? ''));
}

export function applyTheme(tema = {}) {
  if (typeof globalThis.document === 'undefined' || !globalThis.document.documentElement) return null;
  const raiz = globalThis.document.documentElement;
  const entradas = Object.entries(tema ?? {});
  for (const [clave, valor] of entradas) {
    raiz.style.setProperty(clave.startsWith('--') ? clave : `--${clave}`, String(valor));
  }
  return raiz;
}

export function claseEstado(estado) {
  const normalizado = String(estado ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `estado-${normalizado || 'desconocido'}`;
}

export function numeroCompacto(centavos) {
  return formatearCLPCompacto(centavos);
}

export function mostrarMensaje(texto, tipo = 'info') {
  if (typeof globalThis.document === 'undefined') return null;
  const tiposValidos = ['exito', 'error', 'advertencia', 'informacion', 'info'];
  const argumentos = tiposValidos.includes(String(texto)) && arguments.length > 1
    ? { texto: tipo, tipo: String(texto) }
    : { texto, tipo: String(tipo) };
  const documento = globalThis.document;
  const elemento = documento.getElementById('mensaje-global')
    ?? documento.querySelector('[data-mensaje="global"]')
    ?? documento.querySelector('[data-rol="mensaje"]');
  if (!elemento) return null;
  elemento.textContent = String(argumentos.texto ?? '');
  elemento.className = `mensaje mensaje-${argumentos.tipo}`;
  elemento.dataset.tipo = argumentos.tipo;
  elemento.setAttribute('role', argumentos.tipo === 'error' ? 'alert' : 'status');
  elemento.hidden = !elemento.textContent.trim();
  return elemento;
}
