export const userConfig = {
  nombreModulo: 'Contabilidad y Finanzas',
  moduleName: 'Contabilidad y Finanzas',
  labels: {
    nombreEmpresa: 'Comercial Los Andes SpA',
    etiquetaInterfaz: 'Interfaz de contabilidad y finanzas',
    panel: 'Panel',
    resumen: 'Resumen financiero',
    cuentas: 'Cuentas contables',
    asientos: 'Asientos contables',
    pagos: 'Pagos y cobros',
    periodos: 'Periodos contables',
    reportes: 'Reportes financieros',
    entidades: 'Entidades',
    documentos: 'Documentos',
    busqueda: 'Búsqueda',
    auditoria: 'Auditoría',
    datosDemo: 'Datos de ejemplo',
    altaContraste: 'Alto contraste',
    reducirMovimiento: 'Reducir movimiento',
    tamanoTexto: 'Tamaño de texto',
    normal: 'Normal',
    grande: 'Grande',
    muyGrande: 'Muy grande',
    guardar: 'Guardar',
    cancelar: 'Cancelar',
    editar: 'Editar',
    eliminar: 'Eliminar',
    verDetalle: 'Ver detalle',
    aprobar: 'Aprobar',
    anular: 'Anular',
    historial: 'Historial',
    marcarPagado: 'Marcar pagado',
    cerrar: 'Cerrar',
    exportarExcel: 'Exportar Excel',
    exportarPdf: 'Exportar PDF',
    imprimir: 'Imprimir',
    tendencia: 'Tendencia',
    composicion: 'Composición',
    comparativo: 'Comparativo'
  },
  customFields: [],
  statusLifecycle: {
    asientos: {
      inicial: 'borrador',
      estados: ['borrador', 'aprobado', 'anulado', 'cancelado'],
      transiciones: {
        borrador: ['aprobado', 'anulado'],
        aprobado: ['anulado'],
        anulado: [],
        cancelado: []
      },
      terminales: ['anulado', 'cancelado']
    },
    pagos: {
      inicial: 'pendiente',
      estados: ['pendiente', 'vencido', 'pagado', 'anulado'],
      transiciones: {
        pendiente: ['pagado', 'anulado'],
        vencido: ['pagado', 'anulado'],
        pagado: [],
        anulado: []
      },
      terminales: ['pagado', 'anulado']
    },
    periodos: {
      inicial: 'abierto',
      estados: ['abierto', 'cerrado'],
      transiciones: {
        abierto: ['cerrado'],
        cerrado: []
      },
      terminales: ['cerrado']
    }
  },
  colorAcento: '#17324d'
};
