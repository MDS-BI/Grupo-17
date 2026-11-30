import { aCentavos, sumarCentavos } from './dinero.js';
import {
  cargarEstadoContable,
  guardarEstadoContable,
  inicializarEstadoContable,
  restaurarEstadoInicial
} from './almacenamiento.js';

const FECHA_CARGA = '2026-11-01T00:00:00.000Z';

function cuenta(id, codigo, nombre, tipo, naturaleza) {
  return { id, codigo, numero: codigo, nombre, tipo, naturaleza, estado: 'activo' };
}

const CUENTAS_SEMILLA = [
  cuenta('cue-1010', '1010', 'Caja', 'activo', 'deudora'),
  cuenta('cue-1020', '1020', 'Bancos', 'activo', 'deudora'),
  cuenta('cue-1100', '1100', 'Clientes', 'activo', 'deudora'),
  cuenta('cue-1200', '1200', 'IVA Crédito Fiscal', 'activo', 'deudora'),
  cuenta('cue-2010', '2010', 'Proveedores', 'pasivo', 'acreedora'),
  cuenta('cue-2100', '2100', 'IVA Débito Fiscal', 'pasivo', 'acreedora'),
  cuenta('cue-3010', '3010', 'Capital social', 'patrimonio', 'acreedora'),
  cuenta('cue-4010', '4010', 'Ventas', 'ingreso', 'acreedora'),
  cuenta('cue-4020', '4020', 'Servicios', 'ingreso', 'acreedora'),
  cuenta('cue-5010', '5010', 'Gastos de operación', 'gasto', 'deudora'),
  cuenta('cue-5020', '5020', 'Arriendo', 'gasto', 'deudora'),
  cuenta('cue-5030', '5030', 'Sueldos', 'gasto', 'deudora')
];

const PERIODOS_SEMILLA = [
  ['per-2026-07', '2026-07', '2026-07-01', '2026-07-31', 'cerrado'],
  ['per-2026-08', '2026-08', '2026-08-01', '2026-08-31', 'cerrado'],
  ['per-2026-09', '2026-09', '2026-09-01', '2026-09-30', 'cerrado'],
  ['per-2026-10', '2026-10', '2026-10-01', '2026-10-31', 'abierto'],
  ['per-2026-11', '2026-11', '2026-11-01', '2026-11-30', 'abierto']
].map(([id, periodo, fechaInicio, fechaFin, estado]) => ({
  id,
  periodo,
  nombre: periodo,
  fechaInicio,
  fechaFin,
  startDate: fechaInicio,
  endDate: fechaFin,
  estado
}));

function asiento(folio, fecha, descripcion, lineas) {
  const id = `as-${folio}`;
  const numero = `DI-${folio}`;
  const periodoId = `per-${fecha.slice(0, 7)}`;
  const total = sumarCentavos(lineas.map((linea) => linea.debe));
  const asientoBase = {
    id,
    numero,
    numeroAsiento: numero,
    folio: Number(folio),
    serie: 'DI',
    fecha,
    descripcion,
    periodoId,
    estado: 'aprobado',
    totalDebe: total,
    totalHaber: sumarCentavos(lineas.map((linea) => linea.haber)),
    totalDebit: total,
    totalCredit: sumarCentavos(lineas.map((linea) => linea.haber)),
    monto: total,
    creadoEn: FECHA_CARGA,
    actualizadoEn: FECHA_CARGA
  };
  const lineasNormalizadas = lineas.map((linea, indice) => ({
    id: `lin-${folio}-${indice + 1}`,
    asientoId: id,
    numeroAsiento: numero,
    cuentaId: linea.cuentaId,
    debe: linea.debe,
    haber: linea.haber,
    descripcion: linea.descripcion,
    orden: indice + 1
  }));
  return { asiento: asientoBase, lineas: lineasNormalizadas };
}

function linea(cuentaId, debePesos, haberPesos, descripcion) {
  return {
    cuentaId,
    debe: aCentavos(debePesos),
    haber: aCentavos(haberPesos),
    descripcion
  };
}

const MOVIMIENTOS_SEMILLA = [
  asiento(1001, '2026-07-01', 'Aportación de capital inicial', [
    linea('cue-1020', 300000, 0, 'Aportación de capital inicial'),
    linea('cue-3010', 0, 300000, 'Aportación de capital inicial')
  ]),
  asiento(1002, '2026-07-10', 'Arriendo de julio', [
    linea('cue-5020', 35000, 0, 'Arriendo de julio'),
    linea('cue-1020', 0, 35000, 'Arriendo de julio')
  ]),
  asiento(1003, '2026-08-06', 'Venta de agosto', [
    linea('cue-1100', 59500, 0, 'Venta de agosto'),
    linea('cue-4010', 0, 50000, 'Venta de agosto'),
    linea('cue-2100', 0, 9500, 'IVA débito fiscal de la venta')
  ]),
  asiento(1004, '2026-08-12', 'Gastos de operación de agosto', [
    linea('cue-5010', 12000, 0, 'Gastos de operación de agosto'),
    linea('cue-1020', 0, 12000, 'Gastos de operación de agosto')
  ]),
  asiento(1005, '2026-09-08', 'Servicios de septiembre', [
    linea('cue-1100', 25000, 0, 'Servicios de septiembre'),
    linea('cue-4020', 0, 25000, 'Servicios de septiembre')
  ]),
  asiento(1006, '2026-09-15', 'Arriendo de septiembre', [
    linea('cue-5020', 35000, 0, 'Arriendo de septiembre'),
    linea('cue-1020', 0, 35000, 'Arriendo de septiembre')
  ]),
  asiento(1007, '2026-10-12', 'Cobro de clientes', [
    linea('cue-1020', 48000, 0, 'Cobro de clientes'),
    linea('cue-1100', 0, 48000, 'Cobro de clientes')
  ]),
  asiento(1008, '2026-10-18', 'Servicios de octubre', [
    linea('cue-5010', 18000, 0, 'Servicios de octubre'),
    linea('cue-1020', 0, 18000, 'Servicios de octubre')
  ]),
  asiento(1009, '2026-10-22', 'Venta de servicios de octubre', [
    linea('cue-1100', 30000, 0, 'Venta de servicios de octubre'),
    linea('cue-4020', 0, 30000, 'Venta de servicios de octubre')
  ]),
  asiento(1010, '2026-11-05', 'Arriendo de noviembre', [
    linea('cue-5020', 40000, 0, 'Arriendo de noviembre'),
    linea('cue-1020', 0, 40000, 'Arriendo de noviembre')
  ])
];

const ASIENTOS_SEMILLA = MOVIMIENTOS_SEMILLA.map((movimiento) => movimiento.asiento);
const LINEAS_SEMILLA = MOVIMIENTOS_SEMILLA.flatMap((movimiento) => movimiento.lineas);

const PAGOS_SEMILLA = [
  ['pag-1001', 'COB-1001', 'cobro', '2026-07-15', '2026-07-30', 'Cobro de servicios de julio', 'pagado', 25000, 'cue-1010', 'per-2026-07', 'ent-1'],
  ['pag-1002', 'PAG-1001', 'pago', '2026-08-20', '2026-08-25', 'Pago a proveedor por insumos de agosto', 'pendiente', 12000, 'cue-2010', 'per-2026-08', 'ent-4'],
  ['pag-1003', 'PAG-1002', 'pago', '2026-09-18', '2026-09-25', 'Pago de mantención anulado por error en factura', 'anulado', 45000, 'cue-2010', 'per-2026-09', 'ent-2'],
  ['pag-1004', 'COB-1002', 'cobro', '2026-10-25', '2026-11-14', 'Cobro de factura de servicios de octubre', 'pendiente', 58000, 'cue-1100', 'per-2026-10', 'ent-5'],
  ['pag-1005', 'PAG-1003', 'pago', '2026-11-20', '2026-11-25', 'Pago de arriendo de bodega de noviembre', 'pendiente', 33000, 'cue-2010', 'per-2026-11', 'ent-3'],
  ['pag-1006', 'COB-1003', 'cobro', '2026-11-25', '2026-12-04', 'Cobro de venta de servicios de noviembre', 'pendiente', 42000, 'cue-1100', 'per-2026-11', 'ent-6']
].map(([id, numero, tipo, fecha, vencimiento, concepto, estado, monto, cuentaId, periodoId, entidadId]) => ({
  id,
  numero,
  folio: Number(String(numero).split('-').pop()),
  tipo,
  fecha,
  vencimiento,
  fechaVencimiento: vencimiento,
  concepto,
  estado,
  monto: aCentavos(monto),
  cuentaId,
  periodoId,
  entidadId
}));

const ENTIDADES_SEMILLA = [
  { id: 'ent-1', entity_id: 'entidad-1', nombre: 'Constructora Andes SpA', rut: '76.123.456-7', tipo: 'cliente' },
  { id: 'ent-2', entity_id: 'entidad-2', nombre: 'Servicios del Pacífico Ltda.', rut: '77.987.654-3', tipo: 'proveedor' },
  { id: 'ent-3', entity_id: 'entidad-3', nombre: 'Arriendos Metropolitanos SpA', rut: '76.543.210-K', tipo: 'proveedor' },
  { id: 'ent-4', entity_id: 'entidad-4', nombre: 'Servicios del Sur SpA', rut: '78.456.123-9', tipo: 'proveedor' },
  { id: 'ent-5', entity_id: 'entidad-5', nombre: 'Comercial Andino Ltda.', rut: '79.321.654-8', tipo: 'cliente' },
  { id: 'ent-6', entity_id: 'entidad-6', nombre: 'Ingeniería Costera S.A.', rut: '80.654.321-2', tipo: 'cliente' }
];

const DOCUMENTOS_SEMILLA = [];

function evento(indice, accion, tipoMovimiento, movimientoId, detalle) {
  return {
    id: `aud-${indice}`,
    fecha: FECHA_CARGA,
    fechaHora: FECHA_CARGA,
    usuarioRut: '11.111.111-1',
    usuarioNombre: 'María González',
    rolId: 'administrador',
    rolNombre: 'Administrador',
    accion,
    entidad: tipoMovimiento,
    tipoMovimiento,
    movimientoId,
    detalle,
    camposModificados: []
  };
}

const AUDITORIA_SEMILLA = [
  evento(1, 'crear', 'asiento', 'as-1001', 'Creó el asiento DI-1001 por $300.000.'),
  evento(2, 'editar', 'asiento', 'as-1001', 'Aprobó el asiento DI-1001.'),
  evento(3, 'crear', 'periodo', 'per-2026-10', 'Creó el periodo 2026-10.'),
  evento(4, 'crear', 'pago', 'pag-1004', 'Registró el cobro COB-1002 por $58.000.'),
  evento(5, 'anular', 'pago', 'pag-1003', 'Anuló el pago PAG-1002.')
];

export function crearSemilla() {
  const totalDebe = sumarCentavos(LINEAS_SEMILLA.map((linea) => linea.debe));
  const totalHaber = sumarCentavos(LINEAS_SEMILLA.map((linea) => linea.haber));
  if (totalDebe !== totalHaber) {
    throw new Error('La semilla debe tener balanceados el debe y el haber.');
  }
  return JSON.parse(JSON.stringify({
    periodos: PERIODOS_SEMILLA,
    cuentas: CUENTAS_SEMILLA,
    asientos: ASIENTOS_SEMILLA,
    lineas: LINEAS_SEMILLA,
    pagos: PAGOS_SEMILLA,
    entidades: ENTIDADES_SEMILLA,
    documentos: DOCUMENTOS_SEMILLA,
    auditoria: AUDITORIA_SEMILLA
  }));
}

export function cargarSemilla() {
  inicializarEstadoContable();
  const semilla = crearSemilla();
  const estado = cargarEstadoContable();
  guardarEstadoContable({
    ...estado,
    periodos: semilla.periodos,
    cuentas: semilla.cuentas,
    asientos: semilla.asientos,
    lineas: semilla.lineas,
    pagos: semilla.pagos,
    entidades: semilla.entidades,
    documentos: semilla.documentos,
    auditoria: semilla.auditoria
  });
  return semilla;
}

export function obtenerDatosSemilla() {
  return crearSemilla();
}

export function restablecerDatos() {
  return restaurarEstadoInicial();
}
