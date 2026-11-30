import { sumarCentavos, formatearCLP } from './dinero.js';
import { compararFechas } from './fechas.js';

function texto(valor) {
  return String(valor ?? '').trim();
}

function copiar(registro) {
  return { ...registro };
}

function esAprobado(asiento) {
  return texto(asiento?.status ?? asiento?.estado) === 'aprobado';
}

function dentroDePeriodos(fecha, periodos) {
  if (!(periodos || []).length) return true;
  return periodos.some((periodo) => {
    const inicio = periodo?.startDate ?? periodo?.fechaInicio;
    const fin = periodo?.endDate ?? periodo?.fechaFin;
    return Boolean(inicio && fin && compararFechas(fecha, inicio) >= 0 && compararFechas(fecha, fin) <= 0);
  });
}

function asientosAprobados(asientos = [], periodos = []) {
  return (asientos || []).filter((asiento) => esAprobado(asiento) && dentroDePeriodos(
    asiento?.date ?? asiento?.fecha,
    periodos
  ));
}

function lineasAprobadas(asientos, lineas = []) {
  if (!(asientos || []).length) return (lineas || []).map(copiar);
  const ids = new Set(asientos.map((asiento) => asiento.id));
  return (lineas || []).filter((linea) => ids.has(linea?.asiento_id)).map(copiar);
}

function indiceCuentas(cuentas = []) {
  const mapa = new Map();
  (cuentas || []).forEach((cuenta) => {
    if (cuenta?.id) mapa.set(cuenta.id, cuenta);
    if (cuenta?.code) mapa.set(cuenta.code, cuenta);
  });
  return mapa;
}

function cuentaDeLinea(linea, cuentas) {
  const id = linea?.cuenta_id ?? linea?.idCuenta ?? linea?.cuenta;
  return cuentas.get(id) || cuentas.get(String(id)) || null;
}

function tipoDeCuenta(cuenta) {
  const tipo = texto(cuenta?.type ?? cuenta?.tipo).toLowerCase();
  return ['activo', 'pasivo', 'patrimonio', 'ingreso', 'gasto'].includes(tipo) ? tipo : null;
}

function importeLinea(linea, campo) {
  const valor = linea?.[campo];
  return Number.isInteger(valor) ? valor : 0;
}

function saldosPorCuenta(cuentas = [], lineas = []) {
  const mapa = indiceCuentas(cuentas);
  const acumulados = new Map();
  (cuentas || []).forEach((cuenta) => {
    acumulados.set(cuenta.id, {
      cuentaId: cuenta.id,
      codigo: cuenta.code ?? cuenta.codigo ?? '',
      nombre: cuenta.name ?? cuenta.nombre ?? '',
      tipo: tipoDeCuenta(cuenta),
      normalBalance: cuenta.normalBalance ?? (['activo', 'gasto'].includes(tipoDeCuenta(cuenta)) ? 'debit' : 'credit'),
      debitos: 0,
      creditos: 0
    });
  });
  (lineas || []).forEach((linea) => {
    const cuenta = cuentaDeLinea(linea, mapa);
    if (!cuenta) return;
    const destino = acumulados.get(cuenta.id);
    if (!destino) return;
    destino.debitos += importeLinea(linea, 'debit');
    destino.creditos += importeLinea(linea, 'credit');
  });
  acumulados.forEach((registro) => {
    registro.saldo = registro.debitos - registro.creditos;
    registro.saldoDeudor = registro.normalBalance === 'debit' ? Math.max(registro.saldo, 0) : Math.max(-registro.saldo, 0);
    registro.saldoAcreedor = registro.normalBalance === 'debit' ? Math.max(-registro.saldo, 0) : Math.max(registro.saldo, 0);
    registro.saldoFormateado = formatearCLP(registro.saldo);
  });
  return acumulados;
}

function listaSaldos(cuentas = [], lineas = []) {
  return Array.from(saldosPorCuenta(cuentas, lineas).values())
    .sort((primera, segunda) => texto(primera.codigo).localeCompare(texto(segunda.codigo)));
}

function codigoEs(cuenta, codigo) {
  return texto(cuenta?.code ?? cuenta?.codigo) === codigo;
}

export function calcularResumen(periodos = [], cuentas = [], asientos = [], pagos = [], lineas = []) {
  const aprobados = asientosAprobados(asientos, periodos);
  const usadas = lineasAprobadas(aprobados, lineas);
  const mapa = indiceCuentas(cuentas);
  const saldos = saldosPorCuenta(cuentas, usadas);
  const porCuenta = {};

  saldos.forEach((registro, id) => {
    const detalle = { ...registro };
    porCuenta[id] = detalle;
    if (registro.codigo) porCuenta[registro.codigo] = detalle;
  });

  let ingresos = 0;
  let gastos = 0;
  usadas.forEach((linea) => {
    const cuenta = cuentaDeLinea(linea, mapa);
    const tipo = tipoDeCuenta(cuenta);
    if (tipo === 'ingreso') ingresos += importeLinea(linea, 'credit') - importeLinea(linea, 'debit');
    if (tipo === 'gasto') gastos += importeLinea(linea, 'debit') - importeLinea(linea, 'credit');
  });

  const caja = Array.from(saldos.values())
    .filter((registro) => codigoEs({ code: registro.codigo }, '1010') || texto(registro.nombre).toLowerCase() === 'caja')
    .reduce((total, registro) => total + registro.debitos - registro.creditos, 0);
  const bancos = Array.from(saldos.values())
    .filter((registro) => codigoEs({ code: registro.codigo }, '1020') || texto(registro.nombre).toLowerCase() === 'bancos')
    .reduce((total, registro) => total + registro.debitos - registro.creditos, 0);

  return {
    ingresos,
    gastos,
    resultado: ingresos - gastos,
    caja,
    bancos,
    porCuenta,
    totales: {
      ingresos: formatearCLP(ingresos),
      gastos: formatearCLP(gastos),
      resultado: formatearCLP(ingresos - gastos),
      caja: formatearCLP(caja),
      bancos: formatearCLP(bancos)
    },
    cantidadAsientos: aprobados.length,
    cantidadPagos: (pagos || []).filter((pago) => texto(pago?.status ?? pago?.estado) !== 'anulado').length
  };
}

export function calcularSaldosCuentas(cuentas = [], asientos = [], pagos = [], lineas = []) {
  const aprobados = asientosAprobados(asientos);
  const usadas = lineasAprobadas(aprobados, lineas);
  return listaSaldos(cuentas, usadas);
}

export function calcularLibroDiario(asientos = [], lineas = [], cuentas = []) {
  const aprobados = asientosAprobados(asientos);
  const mapa = indiceCuentas(cuentas);
  const registros = aprobados.map((asiento) => {
    const propias = lineasAprobadas([asiento], lineas);
    const totalDebito = sumarCentavos(propias.map((linea) => importeLinea(linea, 'debit')));
    const totalCredito = sumarCentavos(propias.map((linea) => importeLinea(linea, 'credit')));
    return {
      ...copiar(asiento),
      lineas: propias.map((linea) => {
        const cuenta = cuentaDeLinea(linea, mapa);
        return {
          ...linea,
          codigoCuenta: cuenta?.code ?? cuenta?.codigo ?? '',
          nombreCuenta: cuenta?.name ?? cuenta?.nombre ?? ''
        };
      }),
      totalDebito,
      totalCredito,
      valido: totalDebito === totalCredito
    };
  });
  const totales = {
    debitos: sumarCentavos(registros.map((asiento) => asiento.totalDebito)),
    creditos: sumarCentavos(registros.map((asiento) => asiento.totalCredito))
  };
  registros.asientos = registros;
  registros.totales = totales;
  registros.totalDebito = totales.debitos;
  registros.totalCredito = totales.creditos;
  registros.valido = totales.debitos === totales.creditos;
  registros.vacio = registros.length === 0;
  return registros;
}

export function calcularBalanceGeneral(cuentas = [], asientos = [], pagos = [], lineas = []) {
  const aprobados = asientosAprobados(asientos);
  const usadas = lineasAprobadas(aprobados, lineas);
  const saldos = listaSaldos(cuentas, usadas);
  const mapa = indiceCuentas(cuentas);
  const errores = [];
  let activos = 0;
  let pasivos = 0;
  let patrimonio = 0;
  let ingresos = 0;
  let gastos = 0;

  saldos.forEach((registro) => {
    if (!registro.tipo) errores.push(`La cuenta ${registro.codigo || registro.nombre} no tiene un tipo válido.`);
    if (registro.tipo === 'activo') activos += registro.saldo;
    if (registro.tipo === 'pasivo') pasivos -= registro.saldo;
    if (registro.tipo === 'patrimonio') patrimonio -= registro.saldo;
  });
  usadas.forEach((linea) => {
    const cuenta = cuentaDeLinea(linea, mapa);
    const tipo = tipoDeCuenta(cuenta);
    if (tipo === 'ingreso') ingresos += importeLinea(linea, 'credit') - importeLinea(linea, 'debit');
    if (tipo === 'gasto') gastos += importeLinea(linea, 'debit') - importeLinea(linea, 'credit');
  });

  const resultadoAcumulado = ingresos - gastos;
  const totalPasivoPatrimonio = pasivos + patrimonio + resultadoAcumulado;
  return {
    activos,
    pasivos,
    patrimonio,
    resultadoAcumulado,
    totalActivos: activos,
    totalPasivoPatrimonio,
    totales: {
      activos: formatearCLP(activos),
      pasivos: formatearCLP(pasivos),
      patrimonio: formatearCLP(patrimonio),
      resultadoAcumulado: formatearCLP(resultadoAcumulado)
    },
    saldos,
    valido: errores.length === 0 && activos === totalPasivoPatrimonio,
    errores,
    vacio: activos === 0 && pasivos === 0 && patrimonio === 0 && resultadoAcumulado === 0
  };
}

export function calcularEstadoResultados(cuentas = [], asientos = [], lineas = []) {
  const aprobados = asientosAprobados(asientos);
  const usadas = lineasAprobadas(aprobados, lineas);
  const mapa = indiceCuentas(cuentas);
  const detalle = [];
  let ingresos = 0;
  let gastos = 0;

  listaSaldos(cuentas, usadas).forEach((registro) => {
    if (!['ingreso', 'gasto'].includes(registro.tipo)) return;
    const importe = registro.tipo === 'ingreso'
      ? registro.creditos - registro.debitos
      : registro.debitos - registro.creditos;
    if (registro.tipo === 'ingreso') ingresos += importe;
    else gastos += importe;
    detalle.push({
      cuentaId: registro.cuentaId,
      codigo: registro.codigo,
      nombre: registro.nombre,
      tipo: registro.tipo,
      debitos: registro.debitos,
      creditos: registro.creditos,
      importe,
      importeFormateado: formatearCLP(importe)
    });
  });

  const resultado = ingresos - gastos;
  return {
    ingresos,
    gastos,
    resultado,
    detalle,
    totales: {
      ingresos: formatearCLP(ingresos),
      gastos: formatearCLP(gastos),
      resultado: formatearCLP(resultado)
    },
    vacio: detalle.length === 0
  };
}

function tipoPorIdentificadorCuenta(id) {
  const textoId = texto(id);
  if (/30\d\d$/.test(textoId)) return 'patrimonio';
  if (/40\d\d$/.test(textoId)) return 'ingreso';
  if (/50\d\d$/.test(textoId)) return 'gasto';
  if (/20\d\d$/.test(textoId)) return 'pasivo';
  if (/10\d\d$/.test(textoId)) return 'activo';
  return '';
}

export function calcularFlujoEfectivo(asientos = [], lineas = [], pagos = []) {
  const aprobados = asientosAprobados(asientos);
  const usadas = lineasAprobadas(aprobados, lineas);
  const detalle = [];
  let operaciones = 0;
  let inversiones = 0;
  let financiamiento = 0;

  aprobados.forEach((asiento) => {
    const propias = usadas.filter((linea) => linea?.asiento_id === asiento.id);
    propias.forEach((linea) => {
      const idCuenta = texto(linea?.cuenta_id ?? linea?.idCuenta ?? linea?.cuenta);
      if (!idCuenta.endsWith('1010') && !idCuenta.endsWith('1020')) return;
      const importe = importeLinea(linea, 'debit') - importeLinea(linea, 'credit');
      const contrapartes = propias.filter((otra) => otra !== linea);
      const tipos = contrapartes.map((otra) => texto(otra?.tipoCuenta ?? otra?.tipo)
        || tipoPorIdentificadorCuenta(otra?.cuenta_id ?? otra?.idCuenta ?? otra?.cuenta));
      let categoria = 'operaciones';
      if (tipos.includes('financiamiento') || tipos.includes('patrimonio') || tipos.includes('pasivo')) categoria = 'financiamiento';
      else if (tipos.includes('inversiones') || (tipos.includes('activo') && !tipos.includes('ingreso') && !tipos.includes('gasto'))) {
        categoria = 'inversiones';
      }
      if (categoria === 'operaciones') operaciones += importe;
      else if (categoria === 'inversiones') inversiones += importe;
      else financiamiento += importe;
      detalle.push({
        origen: asiento.numero ?? asiento.id,
        referencia: linea.cuenta_id ?? linea.idCuenta ?? '',
        categoria,
        importe,
        importeFormateado: formatearCLP(importe)
      });
    });
  });

  (pagos || []).forEach((pago) => {
    if (texto(pago?.status ?? pago?.estado) === 'anulado' || pago?.asiento_id) return;
    const importe = texto(pago?.tipo) === 'cobro' ? pago.amount : -pago.amount;
    operaciones += importe;
    detalle.push({
      origen: pago.numero ?? pago.id,
      referencia: pago.entity_id ?? '',
      categoria: 'operaciones',
      importe,
      importeFormateado: formatearCLP(importe)
    });
  });

  const neto = operaciones + inversiones + financiamiento;
  return {
    operaciones,
    inversiones,
    financiamiento,
    entradas: detalle.filter((item) => item.importe > 0).reduce((total, item) => total + item.importe, 0),
    salidas: detalle.filter((item) => item.importe < 0).reduce((total, item) => total + item.importe, 0),
    neto,
    saldoInicial: 0,
    saldoFinal: neto,
    detalle,
    totales: {
      operaciones: formatearCLP(operaciones),
      inversiones: formatearCLP(inversiones),
      financiamiento: formatearCLP(financiamiento),
      neto: formatearCLP(neto)
    },
    vacio: detalle.length === 0
  };
}
