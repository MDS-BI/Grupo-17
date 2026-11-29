export const userConfig = {
  siteName: 'ERP Contabilidad y Finanzas',
  moduleName: 'Contabilidad y Finanzas',
  nombreEmpresa: 'Comercial Los Andes SpA',
  colorAcento: '#0f4c5c',
  etiquetas: {
    entidad: 'Tercero',
    documento: 'Documento',
    cuenta: 'Cuenta contable',
    asiento: 'Asiento contable',
    pago: 'Pago o cobro',
    periodo: 'Periodo contable',
    reporte: 'Reporte financiero',
    auditoria: 'Auditoría',
    resumen: 'Resumen financiero'
  },
  camposPersonalizados: [],
  estadosDocumento: ['borrador', 'aprobado', 'anulado'],
  cicloVida: {
    entidad: ['activa', 'inactiva'],
    documento: ['borrador', 'aprobado', 'anulado'],
    cuenta: ['activa', 'inactiva'],
    asiento: ['borrador', 'aprobado', 'anulado'],
    pago: ['pendiente', 'pagado', 'anulado'],
    periodo: ['abierto', 'cerrado']
  },
  menu: [
    { seccion: 'panel', etiqueta: 'Panel', pantalla: 'dashboard' },
    { seccion: 'resumen', etiqueta: 'Resumen financiero', pantalla: 'resumen' },
    { seccion: 'cuentas', etiqueta: 'Cuentas contables', pantalla: 'cuentas' },
    { seccion: 'asientos', etiqueta: 'Asientos contables', pantalla: 'asientos' },
    { seccion: 'pagos', etiqueta: 'Pagos y cobros', pantalla: 'pagos' },
    { seccion: 'periodos', etiqueta: 'Periodos contables', pantalla: 'periodos' },
    { seccion: 'reportes', etiqueta: 'Reportes financieros', pantalla: 'reportes' }
  ],
  panelesPorRol: {
    administrador: 'integral',
    contador: 'contable',
    tesorero: 'tesoreria',
    auditor: 'auditoria'
  }
};

export default userConfig;
