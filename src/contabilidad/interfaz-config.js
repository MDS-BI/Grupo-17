import {
  MODULO_NOMBRE, NOMBRE_EMPRESA, SECCIONES_MENU, userConfig
} from '../module-config.js';

function texto(valor) {
  return String(valor ?? '').trim();
}

function esMovil(ancho) {
  return texto(ancho).toLowerCase() === 'movil';
}

const COLUMNAS = {
  asientos: [
    { clave: 'numero', etiqueta: 'Número', visible: true, ordenable: true, tipo: 'texto' },
    { clave: 'fecha', etiqueta: 'Fecha', visible: true, ordenable: true, tipo: 'fecha' },
    { clave: 'concepto', etiqueta: 'Glosa', visible: true, ordenable: false, tipo: 'texto' },
    { clave: 'cuentas', etiqueta: 'Cuentas', visible: false, ordenable: false, tipo: 'texto' },
    { clave: 'debito', etiqueta: 'Débito (CLP)', visible: true, ordenable: true, tipo: 'centavos' },
    { clave: 'credito', etiqueta: 'Crédito (CLP)', visible: true, ordenable: true, tipo: 'centavos' },
    { clave: 'estado', etiqueta: 'Estado', visible: true, ordenable: true, tipo: 'estado' },
    { clave: 'acciones', etiqueta: 'Acciones', visible: true, ordenable: false, tipo: 'acciones' }
  ],
  pagos: [
    { clave: 'numero', etiqueta: 'Número', visible: true, ordenable: true, tipo: 'texto' },
    { clave: 'fecha', etiqueta: 'Fecha', visible: true, ordenable: true, tipo: 'fecha' },
    { clave: 'vencimiento', etiqueta: 'Vencimiento', visible: true, ordenable: true, tipo: 'fecha' },
    { clave: 'tercero', etiqueta: 'Tercero', visible: false, ordenable: true, tipo: 'texto' },
    { clave: 'tipo', etiqueta: 'Tipo', visible: true, ordenable: true, tipo: 'texto' },
    { clave: 'monto', etiqueta: 'Importe (CLP)', visible: true, ordenable: true, tipo: 'centavos' },
    { clave: 'estado', etiqueta: 'Estado', visible: true, ordenable: true, tipo: 'estado' },
    { clave: 'acciones', etiqueta: 'Acciones', visible: true, ordenable: false, tipo: 'acciones' }
  ],
  cuentas: [
    { clave: 'codigo', etiqueta: 'Código', visible: true, ordenable: true, tipo: 'texto' },
    { clave: 'nombre', etiqueta: 'Nombre', visible: true, ordenable: true, tipo: 'texto' },
    { clave: 'tipo', etiqueta: 'Tipo', visible: true, ordenable: true, tipo: 'texto' },
    { clave: 'saldo', etiqueta: 'Saldo (CLP)', visible: true, ordenable: true, tipo: 'centavos' },
    { clave: 'estado', etiqueta: 'Estado', visible: true, ordenable: true, tipo: 'estado' },
    { clave: 'acciones', etiqueta: 'Acciones', visible: true, ordenable: false, tipo: 'acciones' }
  ],
  periodos: [
    { clave: 'nombre', etiqueta: 'Nombre', visible: true, ordenable: true, tipo: 'texto' },
    { clave: 'inicio', etiqueta: 'Inicio', visible: true, ordenable: true, tipo: 'fecha' },
    { clave: 'fin', etiqueta: 'Fin', visible: true, ordenable: true, tipo: 'fecha' },
    { clave: 'estado', etiqueta: 'Estado', visible: true, ordenable: true, tipo: 'estado' },
    { clave: 'acciones', etiqueta: 'Acciones', visible: true, ordenable: false, tipo: 'acciones' }
  ],
  reportes: [
    { clave: 'cuenta', etiqueta: 'Cuenta', visible: true, ordenable: true, tipo: 'texto' },
    { clave: 'debito', etiqueta: 'Débito (CLP)', visible: true, ordenable: true, tipo: 'centavos' },
    { clave: 'credito', etiqueta: 'Crédito (CLP)', visible: true, ordenable: true, tipo: 'centavos' },
    { clave: 'saldo', etiqueta: 'Saldo (CLP)', visible: true, ordenable: true, tipo: 'centavos' }
  ],
  auditoria: [
    { clave: 'fecha', etiqueta: 'Fecha y hora', visible: true, ordenable: true, tipo: 'texto' },
    { clave: 'accion', etiqueta: 'Acción', visible: true, ordenable: true, tipo: 'texto' },
    { clave: 'movimiento', etiqueta: 'Movimiento', visible: true, ordenable: true, tipo: 'texto' },
    { clave: 'usuario', etiqueta: 'Usuario', visible: false, ordenable: true, tipo: 'texto' },
    { clave: 'rol', etiqueta: 'Rol', visible: false, ordenable: true, tipo: 'texto' },
    { clave: 'cambios', etiqueta: 'Cambios', visible: true, ordenable: false, tipo: 'texto' }
  ]
};

export function configurarInterfaz(ancho = 'escritorio') {
  const movil = esMovil(ancho);
  return {
    ancho: movil ? 'movil' : 'escritorio',
    esMovil: movil,
    empresa: NOMBRE_EMPRESA,
    modulo: MODULO_NOMBRE,
    paleta: { ...userConfig.palette },
    iconos: SECCIONES_MENU.reduce((mapa, seccion) => {
      mapa[seccion.id] = seccion.icono;
      return mapa;
    }, {}),
    menu: SECCIONES_MENU.map((seccion) => ({ ...seccion })),
    mensajes: {
      exito: 'Los cambios se guardaron correctamente.',
      error: 'No fue posible completar la operación.',
      advertencia: 'Revisa los datos antes de continuar.',
      informacion: 'La información se actualizó.'
    },
    estadosVista: {
      cargando: 'Cargando…',
      vacio: 'No hay registros para mostrar.',
      error: 'No fue posible cargar la información.'
    },
    menuAbierto: !movil
  };
}

export function alternarMenu(estadoInterfaz = {}) {
  const estado = estadoInterfaz || {};
  const movil = esMovil(estado.ancho);
  return {
    ...estado,
    ancho: movil ? 'movil' : 'escritorio',
    esMovil: movil,
    menuAbierto: movil ? !Boolean(estado.menuAbierto) : true
  };
}

export function aplicarAccesibilidad(root, opciones = {}) {
  if (!root || typeof root.setAttribute !== 'function') return null;
  const parametros = opciones || {};
  const altoContraste = parametros.altoContraste === true;
  const reducirMovimiento = parametros.reducirMovimiento === true;
  const tamanoTexto = ['pequeno', 'normal', 'grande'].includes(parametros.tamanoTexto)
    ? parametros.tamanoTexto
    : 'normal';

  root.setAttribute('data-alto-contraste', String(altoContraste));
  root.setAttribute('data-reducir-movimiento', String(reducirMovimiento));
  root.setAttribute('data-tamano-texto', tamanoTexto);
  root.setAttribute('aria-label', texto(parametros.etiqueta) || 'Interfaz de Contabilidad y Finanzas');

  if (root.classList && typeof root.classList.toggle === 'function') {
    root.classList.toggle('alta-contraste', altoContraste);
    root.classList.toggle('reducir-movimiento', reducirMovimiento);
  }
  if (typeof root.querySelectorAll === 'function') {
    root.querySelectorAll('[data-accion-tabla]').forEach((boton) => {
      if (boton && typeof boton.setAttribute === 'function' && parametros.etiquetasVisibles !== false) {
        boton.setAttribute('aria-label', texto(boton.textContent) || 'Acción de tabla');
      }
    });
  }
  return root;
}

export function obtenerColumnasTabla(tipo = 'asientos', ancho = 'escritorio') {
  const movil = esMovil(ancho);
  return (COLUMNAS[texto(tipo).toLowerCase()] || COLUMNAS.asientos)
    .filter((columna) => (movil ? columna.visible : true))
    .map((columna) => ({ ...columna }));
}
