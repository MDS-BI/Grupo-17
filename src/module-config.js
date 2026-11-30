export const NOMBRE_EMPRESA = 'Comercial Los Andes SpA';
export const MODULO_NOMBRE = 'Contabilidad y Finanzas';
export const MONEDA = 'CLP';
export const DESCRIPCION_LOGO = 'Logo de Comercial Los Andes SpA';

export const SECCIONES_MENU = [
  { id: 'panel', etiqueta: 'Panel', destino: 'panel', icono: 'layout-dashboard' },
  { id: 'resumen', etiqueta: 'Resumen financiero', destino: 'resumen', icono: 'chart-pie' },
  { id: 'cuentas', etiqueta: 'Cuentas contables', destino: 'cuentas', icono: 'book-open' },
  { id: 'asientos', etiqueta: 'Asientos contables', destino: 'asientos', icono: 'list-checks' },
  { id: 'pagos', etiqueta: 'Pagos y cobros', destino: 'pagos', icono: 'banknote' },
  { id: 'periodos', etiqueta: 'Periodos contables', destino: 'periodos', icono: 'calendar-range' },
  { id: 'reportes', etiqueta: 'Reportes financieros', destino: 'reportes', icono: 'file-chart' }
];

export const SECCIONES_EXCLUIDAS = ['entidades', 'documentos', 'busqueda'];

export const statusLifecycle = {
  asiento: ['borrador', 'aprobado', 'cancelado'],
  pago: ['pendiente', 'pagado', 'anulado'],
  periodo: ['abierto', 'cerrado']
};

export const userConfig = {
  moduleName: MODULO_NOMBRE,
  nombreEmpresa: NOMBRE_EMPRESA,
  labels: { document: 'Factura', entity: 'Tercero', payment: 'Pago o cobro' },
  customFields: [],
  statusLifecycle,
  palette: { primario: '#17324d', acento: '#2f6f9f' }
};

export function obtenerMapaNavegacion() {
  return SECCIONES_MENU.map((seccion) => ({
    pantalla: seccion.destino,
    control: seccion.etiqueta,
    destino: seccion.destino,
    visibleEnMenu: true,
    icono: seccion.icono
  }));
}

export function esAccion(control) {
  return ['cargarDatos', 'restablecerDatos', 'cerrarSesion', 'exportarPDF', 'exportarExcel'].includes(control);
}

export function validarUnicidadControles(controles) {
  const destinos = controles.filter((control) => control.visible !== false).map((control) => control.destino);
  return new Set(destinos).size === destinos.length;
}
