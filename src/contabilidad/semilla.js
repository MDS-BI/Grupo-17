import { aCentavos } from './dinero.js';
import { construirPermisos } from './permisos.js';
import { NOMBRE_EMPRESA } from '../module-config.js';

export const MARCA = '2026-11-23T10:00:00.000Z';

export const ROLES_SEMILLA = [
  {
    id: 'administrador',
    nombre: 'Administrador financiero',
    panelInicio: 'integral',
    accionesPanel: ['cargarDatos', 'restablecerDatos', 'cerrarSesion']
  },
  { id: 'contador', nombre: 'Contador', panelInicio: 'contable', accionesPanel: ['cerrarSesion'] },
  { id: 'tesorero', nombre: 'Tesorero', panelInicio: 'tesoreria', accionesPanel: ['cerrarSesion'] },
  { id: 'auditor', nombre: 'Auditor', panelInicio: 'auditoria', accionesPanel: ['cerrarSesion'] }
];

export const USUARIOS_SEMILLA = [
  { rut: '11.111.111-1', rutNormalizado: '11111111', nombre: 'María Andrades', contraseña: 'Admin2026!', rol_id: 'administrador', activo: true },
  { rut: '22.222.222-2', rutNormalizado: '22222222', nombre: 'Carlos Rojas', contraseña: 'Contador2026!', rol_id: 'contador', activo: true },
  { rut: '33.333.333-3', rutNormalizado: '33333333', nombre: 'Juana Fuentes', contraseña: 'Tesorero2026!', rol_id: 'tesorero', activo: true },
  { rut: '44.444.444-4', rutNormalizado: '44444444', nombre: 'Pedro Salazar', contraseña: 'Auditor2026!', rol_id: 'auditor', activo: true }
];

const PLAN_CUENTAS = [
  ['1010', 'Caja', 'activo'],
  ['1020', 'Bancos', 'activo'],
  ['1100', 'Clientes', 'activo'],
  ['1200', 'IVA Crédito Fiscal', 'activo'],
  ['2010', 'Proveedores', 'pasivo'],
  ['2100', 'IVA Débito Fiscal', 'pasivo'],
  ['3010', 'Capital social', 'patrimonio'],
  ['4010', 'Ventas', 'ingreso'],
  ['4020', 'Servicios', 'ingreso'],
  ['5010', 'Gastos de operación', 'gasto'],
  ['5020', 'Arriendo', 'gasto'],
  ['5030', 'Sueldos', 'gasto']
];

const PERIODOS = [
  ['per-2026-07', '2026-07', '2026-07-01', '2026-07-31', 'cerrado'],
  ['per-2026-08', '2026-08', '2026-08-01', '2026-08-31', 'cerrado'],
  ['per-2026-09', '2026-09', '2026-09-01', '2026-09-30', 'cerrado'],
  ['per-2026-10', '2026-10', '2026-10-01', '2026-10-31', 'abierto'],
  ['per-2026-11', '2026-11', '2026-11-01', '2026-11-30', 'abierto']
];

const ASIENTOS = [
  ['DI-1001', '2026-07-01', 'per-2026-07', 'Aportación de capital inicial', [['1020', 'debit', 50000], ['3010', 'credit', 50000]]],
  ['DI-1002', '2026-07-10', 'per-2026-07', 'Arriendo de julio', [['5020', 'debit', 35000], ['1020', 'credit', 35000]]],
  ['DI-1003', '2026-08-06', 'per-2026-08', 'Venta de agosto', [['1100', 'debit', 59500], ['4010', 'credit', 50000], ['2100', 'credit', 9500]]],
  ['DI-1004', '2026-08-12', 'per-2026-08', 'Gastos de operación de agosto', [['5010', 'debit', 12000], ['1020', 'credit', 12000]]],
  ['DI-1005', '2026-09-08', 'per-2026-09', 'Servicios de septiembre', [['1100', 'debit', 25000], ['4020', 'credit', 25000]]],
  ['DI-1006', '2026-09-15', 'per-2026-09', 'Arriendo de septiembre', [['5020', 'debit', 35000], ['1020', 'credit', 35000]]],
  ['DI-1007', '2026-10-12', 'per-2026-10', 'Cobro de clientes', [['1020', 'debit', 48000], ['1100', 'credit', 48000]]],
  ['DI-1008', '2026-10-18', 'per-2026-10', 'Servicios de octubre', [['5010', 'debit', 18000], ['1020', 'credit', 18000]]],
  ['DI-1009', '2026-10-22', 'per-2026-10', 'Venta de servicios de octubre', [['1100', 'debit', 30000], ['4020', 'credit', 30000]]],
  ['DI-1010', '2026-11-05', 'per-2026-11', 'Arriendo de noviembre', [['5020', 'debit', 40000], ['1020', 'credit', 40000]]]
];

const PAGOS = [
  ['COB-1001', 'COB', 1001, 'cobro', '2026-07-15', '2026-07-30', 'ent-1', 25000, 'pagado', 'Cobro de servicios de julio'],
  ['PAG-1001', 'PAG', 1001, 'pago', '2026-08-20', '2026-08-25', 'ent-2', 12000, 'pendiente', 'Gastos de agosto, conservado como histórico en periodo cerrado'],
  ['PAG-1002', 'PAG', 1002, 'pago', '2026-09-18', '2026-09-25', 'ent-2', 45000, 'anulado', 'Pago anulado conservado para auditoría'],
  ['COB-1002', 'COB', 1002, 'cobro', '2026-10-25', '2026-11-14', 'ent-1', 58000, 'pendiente', 'Cobro visible como vencido cuando la fecha actual supera el vencimiento'],
  ['PAG-1003', 'PAG', 1003, 'pago', '2026-11-20', '2026-11-25', 'ent-2', 33000, 'pendiente', 'Pago con vencimiento posterior a su fecha'],
  ['COB-1003', 'COB', 1003, 'cobro', '2026-11-25', '2026-12-04', 'ent-1', 42000, 'pendiente', 'Cobro pendiente para la alerta "vence esta semana"']
];

function normalBalance(tipo) {
  return ['activo', 'gasto'].includes(tipo) ? 'debit' : 'credit';
}

function clonar(valor) {
  return JSON.parse(JSON.stringify(valor));
}

function crearCuentas() {
  return PLAN_CUENTAS.map(([code, name, type]) => ({
    id: `cue-${code}`,
    code,
    name,
    description: '',
    type,
    parent_id: null,
    isLeaf: true,
    entity_id: null,
    normalBalance: normalBalance(type),
    status: 'activa',
    createdAt: MARCA,
    updatedAt: MARCA
  }));
}

function crearPeriodos() {
  return PERIODOS.map(([id, name, startDate, endDate, status]) => ({
    id, name, startDate, endDate, status, createdAt: MARCA, updatedAt: MARCA
  }));
}

function crearAsientos() {
  const asientos = [];
  const lineas = [];
  ASIENTOS.forEach(([numero, date, period_id, concept, lineasTexto], indice) => {
    const folio = Number(numero.split('-')[1]);
    const totales = lineasTexto.reduce((acumulado, [, tipo, pesos]) => {
      acumulado[tipo] += aCentavos(pesos);
      return acumulado;
    }, { debit: 0, credit: 0 });
    const asientoId = `asi-${folio}`;
    asientos.push({
      id: asientoId,
      series: 'DI',
      folio,
      numero,
      date,
      period_id,
      concept,
      sourceDocumentType: null,
      sourceDocumentId: null,
      entity_id: null,
      totalDebit: totales.debit,
      totalCredit: totales.credit,
      currency: 'CLP',
      status: 'aprobado',
      notes: '',
      createdAt: MARCA,
      updatedAt: MARCA
    });
    lineasTexto.forEach(([code, tipo, pesos], indiceLinea) => {
      lineas.push({
        id: `lin-${folio}-${indiceLinea + 1}`,
        asiento_id: asientoId,
        cuenta_id: `cue-${code}`,
        concept,
        debit: tipo === 'debit' ? aCentavos(pesos) : 0,
        credit: tipo === 'credit' ? aCentavos(pesos) : 0,
        entity_id: null,
        createdAt: MARCA,
        updatedAt: MARCA
      });
    });
  });
  return { asientos, lineas };
}

function crearPagos() {
  return PAGOS.map(([numero, series, folio, tipo, date, fechaVencimiento, entity_id, pesos, status, notes]) => ({
    id: `pag-${folio}-${tipo === 'cobro' ? 'C' : 'P'}`,
    numero,
    series,
    folio,
    tipo,
    date,
    fechaVencimiento,
    entity_id,
    asiento_id: null,
    amount: aCentavos(pesos),
    currency: 'CLP',
    method: 'transferencia',
    status,
    notes,
    createdAt: MARCA,
    updatedAt: MARCA
  }));
}

function crearEntidades() {
  return [
    { id: 'ent-1', entity_id: 'ent-1', code: 'CLI-001', name: 'Cliente Andina SpA', category: 'cliente', email: 'contacto@andina.cl', createdAt: MARCA, updatedAt: MARCA },
    { id: 'ent-2', entity_id: 'ent-2', code: 'PRO-001', name: 'Proveedor del Sur Ltda.', category: 'proveedor', email: 'contacto@delsur.cl', createdAt: MARCA, updatedAt: MARCA }
  ];
}

function crearAuditoria(asientos, pagos) {
  const eventos = [];
  let contador = 1;
  asientos.forEach((asiento) => {
    eventos.push({
      id: `aud-${contador++}`,
      fechaHora: MARCA,
      accion: 'crear',
      tipoMovimiento: 'asiento',
      movimientoId: asiento.id,
      numero: asiento.numero,
      usuarioRut: '22.222.222-2',
      usuarioNombre: 'Carlos Rojas',
      rolId: 'contador',
      rolNombre: 'Contador',
      camposModificados: []
    });
  });
  pagos.forEach((pago) => {
    eventos.push({
      id: `aud-${contador++}`,
      fechaHora: MARCA,
      accion: 'crear',
      tipoMovimiento: 'pago',
      movimientoId: pago.id,
      numero: pago.numero,
      usuarioRut: '33.333.333-3',
      usuarioNombre: 'Juana Fuentes',
      rolId: 'tesorero',
      rolNombre: 'Tesorero',
      camposModificados: []
    });
  });
  eventos.push({
    id: `aud-${contador++}`,
    fechaHora: MARCA,
    accion: 'editar',
    tipoMovimiento: 'asiento',
    movimientoId: 'asi-1008',
    numero: 'DI-1008',
    usuarioRut: '22.222.222-2',
    usuarioNombre: 'Carlos Rojas',
    rolId: 'contador',
    rolNombre: 'Contador',
    camposModificados: [{ campo: 'concept', valorAnterior: 'Servicios de octubre', valorNuevo: 'Servicios de octubre (ajuste)' }]
  });
  eventos.push({
    id: `aud-${contador++}`,
    fechaHora: MARCA,
    accion: 'anular',
    tipoMovimiento: 'pago',
    movimientoId: 'pag-1002-P',
    numero: 'PAG-1002',
    usuarioRut: '33.333.333-3',
    usuarioNombre: 'Juana Fuentes',
    rolId: 'tesorero',
    rolNombre: 'Tesorero',
    camposModificados: []
  });
  return eventos;
}

export function crearSemilla() {
  const cuentas = crearCuentas();
  const periodos = crearPeriodos();
  const { asientos, lineas } = crearAsientos();
  const pagos = crearPagos();
  const entidades = crearEntidades();
  return clonar({
    empresa: NOMBRE_EMPRESA,
    cuentas,
    periodos,
    asientos,
    lineas,
    pagos,
    entidades,
    documentos: [],
    usuarios: USUARIOS_SEMILLA,
    roles: ROLES_SEMILLA.map((rol) => ({ ...rol, permisos: construirPermisos(rol.id) })),
    auditoria: crearAuditoria(asientos, pagos),
    sesion: null,
    inicializado: true
  });
}

export function obtenerPeriodoInicialResumen(periodos) {
  const abiertos = (periodos || []).filter((periodo) => periodo.status === 'abierto');
  if (!abiertos.length) return null;
  return abiertos.reduce((seleccionado, periodo) => (
    !seleccionado || periodo.startDate > seleccionado.startDate ? periodo : seleccionado
  ), null);
}
