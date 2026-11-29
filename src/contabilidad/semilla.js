import { fechaHoyISO } from './fechas.js';

export const FECHA_REFERENCIA_SEMILLA = '2026-10-01';

const USUARIO_ADMINISTRADOR = '11.111.111-1';
const USUARIO_CONTADOR = '22.222.222-2';
const USUARIO_TESORERO = '33.333.333-3';

function desplazarFecha(fecha, dias) {
  const fechaBase = new Date(`${fecha}T00:00:00.000Z`);
  fechaBase.setUTCDate(fechaBase.getUTCDate() + dias);
  return fechaBase.toISOString().slice(0, 10);
}

function crearLinea(id, cuentaId, debeCentavos, haberCentavos, descripcion) {
  return {
    id,
    cuentaId,
    debe: debeCentavos,
    haber: haberCentavos,
    debeCentavos,
    haberCentavos,
    descripcion
  };
}

function crearPermiso(seccion, acceso, acciones = [], visibleEnMenu = true) {
  return { seccion, acceso, acciones, visibleEnMenu };
}

const DEFINICIONES_CUENTAS = [
  ['cta-1010', '1010', 'Caja', 'activo', 'deudora', 'Efectivo disponible en caja.'],
  ['cta-1020', '1020', 'Bancos', 'activo', 'deudora', 'Saldos mantenidos en cuentas bancarias.'],
  ['cta-1100', '1100', 'Clientes', 'activo', 'deudora', 'Cuentas por cobrar a clientes.'],
  ['cta-1200', '1200', 'IVA Crédito Fiscal', 'activo', 'deudora', 'Impuesto al valor agregado crédito fiscal.'],
  ['cta-2010', '2010', 'Proveedores', 'pasivo', 'acreedora', 'Cuentas por pagar a proveedores.'],
  ['cta-2100', '2100', 'IVA Débito Fiscal', 'pasivo', 'acreedora', 'Impuesto al valor agregado débito fiscal.'],
  ['cta-3010', '3010', 'Capital social', 'patrimonio', 'acreedora', 'Aportes de capital de la sociedad.'],
  ['cta-4010', '4010', 'Ventas', 'ingreso', 'acreedora', 'Ingresos por venta de mercancía.'],
  ['cta-4020', '4020', 'Servicios', 'ingreso', 'acreedora', 'Ingresos por prestación de servicios.'],
  ['cta-5010', '5010', 'Gastos de operación', 'gasto', 'deudora', 'Gastos generales de operación.'],
  ['cta-5020', '5020', 'Arriendo', 'gasto', 'deudora', 'Gastos por arriendo de oficinas.'],
  ['cta-5030', '5030', 'Sueldos', 'gasto', 'deudora', 'Remuneraciones del personal.']
];

function crearCuentas(referencia) {
  return DEFINICIONES_CUENTAS.map(([id, codigo, nombre, tipo, naturaleza, descripcion]) => ({
    id,
    codigo,
    nombre,
    tipo,
    naturaleza,
    descripcion,
    activa: true,
    creadoEn: referencia,
    actualizadoEn: referencia
  }));
}

function crearPeriodos(referencia) {
  return [
    {
      id: 'per-2026-09',
      nombre: '2026-09',
      fechaInicio: '2026-09-01',
      fechaFin: '2026-09-30',
      estado: 'cerrado',
      cerradoPor: USUARIO_ADMINISTRADOR,
      cerradoEn: referencia
    },
    {
      id: 'per-2026-10',
      nombre: '2026-10',
      fechaInicio: '2026-10-01',
      fechaFin: '2026-10-31',
      estado: 'abierto',
      cerradoPor: null,
      cerradoEn: null
    },
    {
      id: 'per-2026-11',
      nombre: '2026-11',
      fechaInicio: '2026-11-01',
      fechaFin: '2026-11-30',
      estado: 'abierto',
      cerradoPor: null,
      cerradoEn: null
    }
  ];
}

const DEFINICIONES_ASIENTOS = [
  {
    id: 'asi-1001',
    numero: 'DI-1001',
    fecha: '2026-09-02',
    concepto: 'Aportación de capital inicial',
    tipo: 'apertura',
    estado: 'aprobado',
    periodoId: 'per-2026-09',
    creadoPor: USUARIO_ADMINISTRADOR,
    plantillasLineas: [
      ['cta-1020', 500000, 0, 'Aporte depositado en Bancos'],
      ['cta-3010', 0, 500000, 'Capital social suscrito']
    ]
  },
  {
    id: 'asi-1002',
    numero: 'DI-1002',
    fecha: '2026-09-10',
    concepto: 'Venta de mercancía de septiembre',
    tipo: 'ingreso',
    estado: 'aprobado',
    periodoId: 'per-2026-09',
    creadoPor: USUARIO_CONTADOR,
    plantillasLineas: [
      ['cta-1100', 116000, 0, 'Cuenta por cobrar por venta'],
      ['cta-4010', 0, 100000, 'Venta de mercancía'],
      ['cta-2100', 0, 16000, 'IVA Débito Fiscal']
    ]
  },
  {
    id: 'asi-1003',
    numero: 'DI-1003',
    fecha: '2026-09-20',
    concepto: 'Pago de arriendo de septiembre',
    tipo: 'gasto',
    estado: 'aprobado',
    periodoId: 'per-2026-09',
    creadoPor: USUARIO_ADMINISTRADOR,
    plantillasLineas: [
      ['cta-5020', 40000, 0, 'Arriendo del periodo'],
      ['cta-1020', 0, 40000, 'Pago desde cuenta bancaria']
    ]
  },
  {
    id: 'asi-1004',
    numero: 'DI-1004',
    fecha: '2026-10-05',
    concepto: 'Venta de servicios de octubre',
    tipo: 'ingreso',
    estado: 'aprobado',
    periodoId: 'per-2026-10',
    creadoPor: USUARIO_CONTADOR,
    plantillasLineas: [
      ['cta-1100', 70000, 0, 'Cuenta por cobrar por servicios'],
      ['cta-4020', 0, 70000, 'Servicios prestados']
    ]
  },
  {
    id: 'asi-1005',
    numero: 'DI-1005',
    fecha: '2026-10-12',
    concepto: 'Pago de gastos de operación de octubre',
    tipo: 'gasto',
    estado: 'aprobado',
    periodoId: 'per-2026-10',
    creadoPor: USUARIO_ADMINISTRADOR,
    plantillasLineas: [
      ['cta-5010', 90000, 0, 'Gastos generales de operación'],
      ['cta-1020', 0, 90000, 'Pago desde cuenta bancaria']
    ]
  },
  {
    id: 'asi-1006',
    numero: 'DI-1006',
    fecha: '2026-10-20',
    concepto: 'Cobro de clientes de septiembre',
    tipo: 'ajuste',
    estado: 'aprobado',
    periodoId: 'per-2026-10',
    creadoPor: USUARIO_TESORERO,
    plantillasLineas: [
      ['cta-1020', 120000, 0, 'Cobro recibido en Bancos'],
      ['cta-1100', 0, 120000, 'Regularización de cuenta por cobrar']
    ]
  },
  {
    id: 'asi-1007',
    numero: 'DI-1007',
    fecha: '2026-11-03',
    concepto: 'Pago de arriendo de noviembre',
    tipo: 'gasto',
    estado: 'aprobado',
    periodoId: 'per-2026-11',
    creadoPor: USUARIO_ADMINISTRADOR,
    plantillasLineas: [
      ['cta-5020', 60000, 0, 'Arriendo del periodo'],
      ['cta-1020', 0, 60000, 'Pago desde cuenta bancaria']
    ]
  },
  {
    id: 'asi-1008',
    numero: 'DI-1008',
    fecha: '2026-11-10',
    concepto: 'Venta de servicios de noviembre',
    tipo: 'ingreso',
    estado: 'aprobado',
    periodoId: 'per-2026-11',
    creadoPor: USUARIO_CONTADOR,
    plantillasLineas: [
      ['cta-1100', 58000, 0, 'Cuenta por cobrar por servicios'],
      ['cta-4020', 0, 58000, 'Servicios prestados']
    ]
  },
  {
    id: 'asi-1009',
    numero: 'DI-1009',
    fecha: '2026-11-18',
    concepto: 'Compra de suministros con IVA',
    tipo: 'gasto',
    estado: 'aprobado',
    periodoId: 'per-2026-11',
    creadoPor: USUARIO_CONTADOR,
    plantillasLineas: [
      ['cta-5010', 50000, 0, 'Suministros de operación'],
      ['cta-1200', 8000, 0, 'IVA Crédito Fiscal'],
      ['cta-1020', 0, 58000, 'Pago desde cuenta bancaria']
    ]
  },
  {
    id: 'asi-1010',
    numero: 'DI-1010',
    fecha: '2026-11-25',
    concepto: 'Venta en efectivo pendiente de revisión',
    tipo: 'ingreso',
    estado: 'borrador',
    periodoId: 'per-2026-11',
    creadoPor: USUARIO_ADMINISTRADOR,
    plantillasLineas: [
      ['cta-1010', 25000, 0, 'Ingreso recibido en caja'],
      ['cta-4010', 0, 25000, 'Venta de mercancía']
    ]
  }
];

function crearAsientos(referencia) {
  return DEFINICIONES_ASIENTOS.map((definicion) => {
    const { plantillasLineas, ...cabecera } = definicion;
    return {
      ...cabecera,
      lineas: plantillasLineas.map(([cuentaId, debeCentavos, haberCentavos, descripcion], indice) => (
        crearLinea(`lin-${definicion.id.slice(4)}-${indice + 1}`, cuentaId, debeCentavos, haberCentavos, descripcion)
      )),
      creadoEn: referencia,
      actualizadoEn: referencia
    };
  });
}

function crearEntidades() {
  return [
    {
      id: 'ent-1001',
      tipo: 'cliente',
      nombre: 'Comercial Andino Ltda.',
      rut: '12.345.678-5',
      email: 'contacto@comercialandino.cl',
      telefono: '+56 2 2333 1100',
      direccion: 'Av. Providencia 1234, Santiago',
      activo: true,
      camposPersonalizados: { rubro: 'Retail' }
    },
    {
      id: 'ent-1002',
      tipo: 'proveedor',
      nombre: 'Servicios del Sur SpA',
      rut: '87.654.321-4',
      email: 'facturacion@serviciossur.cl',
      telefono: '+56 2 2777 2210',
      direccion: 'Calle Lota 890, Providencia',
      activo: true,
      camposPersonalizados: { rubro: 'Servicios' }
    },
    {
      id: 'ent-1003',
      tipo: 'cliente',
      nombre: 'Ingeniería Costera S.A.',
      rut: '11.222.333-9',
      email: 'cobros@ingenieriacostera.cl',
      telefono: '+56 32 2555 0180',
      direccion: 'Av. Argentina 456, Valparaíso',
      activo: true,
      camposPersonalizados: { rubro: 'Ingeniería' }
    },
    {
      id: 'ent-1004',
      tipo: 'proveedor',
      nombre: 'Arriendos Metropolitanos',
      rut: '99.888.777-1',
      email: 'cartera@arriendosmetropolitanos.cl',
      telefono: '+56 2 2666 4400',
      direccion: 'Av. Libertador 321, Santiago',
      activo: true,
      camposPersonalizados: { rubro: 'Arriendos' }
    }
  ];
}

function crearDocumentos() {
  return [
    {
      id: 'doc-1001',
      tipo: 'factura',
      serie: 'FAC',
      folio: 1001,
      fecha: '2026-09-10',
      entidadId: 'ent-1001',
      monto: 116000,
      estado: 'aprobado',
      notas: 'Factura por venta de mercancía de septiembre.'
    },
    {
      id: 'doc-1002',
      tipo: 'factura',
      serie: 'FAC',
      folio: 1002,
      fecha: '2026-10-05',
      entidadId: 'ent-1003',
      monto: 70000,
      estado: 'aprobado',
      notas: 'Factura por servicios de octubre.'
    },
    {
      id: 'doc-1003',
      tipo: 'boleta',
      serie: 'BOL',
      folio: 1003,
      fecha: '2026-11-10',
      entidadId: 'ent-1001',
      monto: 58000,
      estado: 'aprobado',
      notas: 'Boleta por servicios de noviembre.'
    },
    {
      id: 'doc-1004',
      tipo: 'factura',
      serie: 'FAC',
      folio: 1004,
      fecha: '2026-11-18',
      entidadId: 'ent-1002',
      monto: 58000,
      estado: 'aprobado',
      notas: 'Factura por compra de suministros.'
    }
  ];
}

const DEFINICIONES_PAGOS = [
  {
    id: 'pag-1001',
    numero: 'COB-1001',
    tipo: 'cobro',
    diasFecha: -12,
    diasVencimiento: -5,
    entidadTipo: 'cliente',
    entidadId: 'ent-1001',
    cuentaId: 'cta-1020',
    metodo: 'transferencia',
    montoCentavos: 80000,
    notas: 'Cobro de servicios de julio.',
    estado: 'pagado',
    asientoId: 'asi-1002',
    creadoPor: USUARIO_TESORERO
  },
  {
    id: 'pag-1002',
    numero: 'PAG-1001',
    tipo: 'pago',
    diasFecha: -4,
    diasVencimiento: -1,
    entidadTipo: 'proveedor',
    entidadId: 'ent-1002',
    cuentaId: 'cta-1020',
    metodo: 'cheque',
    montoCentavos: 30000,
    notas: 'Pago pendiente de gastos de operación.',
    estado: 'pendiente',
    asientoId: null,
    creadoPor: USUARIO_TESORERO
  },
  {
    id: 'pag-1003',
    numero: 'COB-1002',
    tipo: 'cobro',
    diasFecha: 0,
    diasVencimiento: 3,
    entidadTipo: 'cliente',
    entidadId: 'ent-1003',
    cuentaId: 'cta-1020',
    metodo: 'transferencia',
    montoCentavos: 58000,
    notas: 'Cobro pendiente con vencimiento en la semana de referencia.',
    estado: 'pendiente',
    asientoId: 'asi-1004',
    creadoPor: USUARIO_TESORERO
  },
  {
    id: 'pag-1004',
    numero: 'PAG-1002',
    tipo: 'pago',
    diasFecha: -20,
    diasVencimiento: -10,
    entidadTipo: 'proveedor',
    entidadId: 'ent-1004',
    cuentaId: 'cta-1020',
    metodo: 'transferencia',
    montoCentavos: 45000,
    notas: 'Pago anulado conservado para auditoría.',
    estado: 'anulado',
    asientoId: null,
    creadoPor: USUARIO_ADMINISTRADOR
  },
  {
    id: 'pag-1005',
    numero: 'PAG-1003',
    tipo: 'pago',
    diasFecha: 1,
    diasVencimiento: 5,
    entidadTipo: 'proveedor',
    entidadId: 'ent-1002',
    cuentaId: 'cta-1020',
    metodo: 'efectivo',
    montoCentavos: 33000,
    notas: 'Pago con vencimiento próximo.',
    estado: 'pendiente',
    asientoId: 'asi-1007',
    creadoPor: USUARIO_TESORERO
  },
  {
    id: 'pag-1006',
    numero: 'COB-1003',
    tipo: 'cobro',
    diasFecha: 2,
    diasVencimiento: 64,
    entidadTipo: 'cliente',
    entidadId: 'ent-1001',
    cuentaId: 'cta-1010',
    metodo: 'otro',
    montoCentavos: 42000,
    notas: 'Cobro pendiente con vencimiento 2026-12-04.',
    estado: 'pendiente',
    asientoId: null,
    creadoPor: USUARIO_TESORERO
  }
];

function crearPagos(referencia, entidades) {
  const nombresEntidad = new Map(entidades.map((entidad) => [entidad.id, entidad.nombre]));
  return DEFINICIONES_PAGOS.map((definicion) => {
    const { diasFecha, diasVencimiento, montoCentavos, ...resto } = definicion;
    return {
      ...resto,
      fecha: desplazarFecha(referencia, diasFecha),
      vencimiento: desplazarFecha(referencia, diasVencimiento),
      monto: montoCentavos,
      montoCentavos,
      entidadNombre: nombresEntidad.get(definicion.entidadId),
      creadoEn: referencia,
      actualizadoEn: referencia
    };
  });
}

function crearUsuarios() {
  return [
    {
      rut: '11.111.111-1',
      rutNormalizado: '111111111',
      nombre: 'Camila Administrador',
      'contraseña': 'Admin2026!',
      rol_id: 'administrador',
      activo: true
    },
    {
      rut: '22.222.222-2',
      rutNormalizado: '222222222',
      nombre: 'Rodrigo Contador',
      'contraseña': 'Contador2026!',
      rol_id: 'contador',
      activo: true
    },
    {
      rut: '33.333.333-3',
      rutNormalizado: '333333333',
      nombre: 'Valentina Tesorero',
      'contraseña': 'Tesorero2026!',
      rol_id: 'tesorero',
      activo: true
    },
    {
      rut: '44.444.444-4',
      rutNormalizado: '444444444',
      nombre: 'Ignacio Auditor',
      'contraseña': 'Auditor2026!',
      rol_id: 'auditor',
      activo: true
    }
  ];
}

function crearRoles() {
  return [
    {
      id: 'administrador',
      nombre: 'Administrador financiero',
      panelInicio: 'integral',
      permisos: [
        crearPermiso('panel', 'ver', [], true),
        crearPermiso('resumen', 'consultar', [], true),
        crearPermiso('cuentas', 'gestionar', ['crear', 'editar', 'eliminar'], true),
        crearPermiso('asientos', 'gestionar', ['crear', 'editar', 'eliminar', 'cambiarEstado'], true),
        crearPermiso('pagos', 'gestionar', ['crear', 'editar', 'eliminar', 'cambiarEstado'], true),
        crearPermiso('periodos', 'gestionar', ['crear', 'editar', 'eliminar', 'cambiarEstado', 'consultarCerrarPeriodo'], true),
        crearPermiso('reportes', 'consultar', [], true),
        crearPermiso('auditoria', 'ver', [], false),
        crearPermiso('alertas', 'consultar', [], false)
      ],
      accionesPanel: ['cerrarSesion', 'cargarDatos', 'restablecerDatos']
    },
    {
      id: 'contador',
      nombre: 'Contador',
      panelInicio: 'contable',
      permisos: [
        crearPermiso('panel', 'ver', [], true),
        crearPermiso('resumen', 'consultar', [], true),
        crearPermiso('cuentas', 'gestionar', ['crear', 'editar', 'eliminar'], true),
        crearPermiso('asientos', 'gestionar', ['crear', 'editar', 'eliminar', 'cambiarEstado'], true),
        crearPermiso('pagos', 'noDisponible', [], false),
        crearPermiso('periodos', 'noDisponible', [], false),
        crearPermiso('reportes', 'consultar', [], true),
        crearPermiso('auditoria', 'noDisponible', [], false),
        crearPermiso('alertas', 'noDisponible', [], false)
      ],
      accionesPanel: ['cerrarSesion']
    },
    {
      id: 'tesorero',
      nombre: 'Tesorero',
      panelInicio: 'tesoreria',
      permisos: [
        crearPermiso('panel', 'ver', [], true),
        crearPermiso('resumen', 'noDisponible', [], false),
        crearPermiso('cuentas', 'noDisponible', [], false),
        crearPermiso('asientos', 'noDisponible', [], false),
        crearPermiso('pagos', 'registrarConsultar', ['crear', 'editar', 'cambiarEstado'], true),
        crearPermiso('periodos', 'noDisponible', [], false),
        crearPermiso('reportes', 'noDisponible', [], false),
        crearPermiso('auditoria', 'noDisponible', [], false),
        crearPermiso('alertas', 'consultar', [], false)
      ],
      accionesPanel: ['cerrarSesion']
    },
    {
      id: 'auditor',
      nombre: 'Auditor',
      panelInicio: 'auditoria',
      permisos: [
        crearPermiso('panel', 'ver', [], true),
        crearPermiso('resumen', 'noDisponible', [], false),
        crearPermiso('cuentas', 'noDisponible', [], false),
        crearPermiso('asientos', 'noDisponible', [], false),
        crearPermiso('pagos', 'noDisponible', [], false),
        crearPermiso('periodos', 'noDisponible', [], false),
        crearPermiso('reportes', 'consultar', [], true),
        crearPermiso('auditoria', 'consultar', [], true),
        crearPermiso('alertas', 'noDisponible', [], false)
      ],
      accionesPanel: ['cerrarSesion']
    }
  ];
}

function crearAuditoria(asientos, pagos, referencia) {
  const eventos = [];
  let consecutivo = 1;
  const agregarEvento = (accion, entidad, entidadId, detalle, usuarioRut) => {
    eventos.push({
      id: `aud-${String(consecutivo++).padStart(4, '0')}`,
      fecha: referencia,
      usuarioRut,
      accion,
      entidad,
      entidadId,
      detalle
    });
  };

  for (const asiento of asientos) {
    agregarEvento('crear', 'asiento', asiento.id, `Se creó el asiento ${asiento.numero}.`, asiento.creadoPor);
  }
  for (const pago of pagos) {
    agregarEvento(
      pago.estado === 'anulado' ? 'anular' : 'crear',
      'pago',
      pago.id,
      `Se registró ${pago.estado === 'anulado' ? 'la anulación' : 'el registro'} del movimiento ${pago.numero}.`,
      pago.creadoPor
    );
  }
  agregarEvento(
    'editar',
    'asiento',
    'asi-1005',
    'Se ajustó el concepto del asiento DI-1005.',
    USUARIO_CONTADOR
  );
  return eventos;
}

export function crearDatosSemilla(fechaActual = FECHA_REFERENCIA_SEMILLA) {
  const referencia = fechaHoyISO(fechaActual) || FECHA_REFERENCIA_SEMILLA;
  const periodos = crearPeriodos(referencia);
  const cuentas = crearCuentas(referencia);
  const asientos = crearAsientos(referencia);
  const lineas = asientos.flatMap((asiento) => asiento.lineas.map((linea) => ({ ...linea })));
  const entidades = crearEntidades();
  const documentos = crearDocumentos();
  const pagos = crearPagos(referencia, entidades);
  const usuarios = crearUsuarios();
  const roles = crearRoles();
  const auditoria = crearAuditoria(asientos, pagos, referencia);

  return { periodos, cuentas, asientos, lineas, pagos, entidades, documentos, usuarios, roles, auditoria };
}
