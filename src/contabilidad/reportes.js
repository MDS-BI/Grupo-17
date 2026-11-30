import { CLAVES, leerColeccion } from './almacenamiento.js';
import { sumarCentavos } from './dinero.js';
import { compararFechas } from './fechas.js';

function texto(valor) {
  return String(valor ?? '').trim();
}

function centavos(valor) {
  if (typeof valor === 'number' && Number.isInteger(valor)) return valor;
  const numero = Number(valor);
  return Number.isInteger(numero) ? numero : 0;
}

function identificador(registro) {
  return registro?.id ?? registro?.cuentaId ?? null;
}

function codigoCuenta(cuenta) {
  return texto(cuenta?.codigo ?? cuenta?.code ?? cuenta?.numero ?? cuenta?.number);
}

function cuentaPorReferencia(cuentas, referencia) {
  if (referencia === null || referencia === undefined || referencia === '') return null;
  return (cuentas || []).find((cuenta) => (
    identificador(cuenta) === referencia
    || codigoCuenta(cuenta) === texto(referencia)
    || cuenta?.code === referencia
  )) ?? null;
}

function tipoCuenta(cuenta) {
  return texto(cuenta?.tipo ?? cuenta?.type).toLowerCase();
}

function naturalezaCuenta(cuenta) {
  const naturaleza = texto(cuenta?.naturaleza ?? cuenta?.naturalBalance ?? cuenta?.balance).toLowerCase();
  if (['deudora', 'debit', 'debe'].includes(naturaleza)) return 'deudora';
  if (['acreedora', 'credit', 'haber'].includes(naturaleza)) return 'acreedora';
  return ['activo', 'gasto'].includes(tipoCuenta(cuenta)) ? 'deudora' : 'acreedora';
}

function esAprobado(asiento) {
  return texto(asiento?.estado ?? asiento?.status).toLowerCase() === 'aprobado';
}

function fechaAsiento(asiento) {
  return asiento?.fecha ?? asiento?.date ?? null;
}

function idAsiento(asiento) {
  return asiento?.id ?? null;
}

function periodoIdAsiento(asiento) {
  return asiento?.periodoId ?? asiento?.period_id ?? asiento?.periodo ?? null;
}

function identificadorPeriodo(periodo) {
  return periodo?.id ?? periodo?.periodoId ?? periodo?.period_id ?? null;
}

function fechaInicioPeriodo(periodo) {
  return periodo?.startDate ?? periodo?.fechaInicio ?? periodo?.fechaInicial ?? null;
}

function fechaFinPeriodo(periodo) {
  return periodo?.endDate ?? periodo?.fechaFin ?? periodo?.fechaFinal ?? null;
}

function etiquetaPeriodo(periodo) {
  return texto(periodo?.nombre ?? periodo?.name ?? periodo?.periodo)
    || String(fechaInicioPeriodo(periodo) ?? identificadorPeriodo(periodo) ?? '');
}

function enPeriodo(asiento, periodo) {
  if (!periodo) return false;
  const idPeriodo = identificadorPeriodo(periodo);
  if (idPeriodo && idPeriodo === periodoIdAsiento(asiento)) return true;
  const fecha = fechaAsiento(asiento);
  const inicio = fechaInicioPeriodo(periodo);
  const fin = fechaFinPeriodo(periodo);
  return Boolean(fecha && inicio && fin
    && compararFechas(fecha, inicio) >= 0
    && compararFechas(fecha, fin) <= 0);
}

function cuentaIdLinea(linea) {
  return linea?.cuentaId ?? linea?.cuenta_id ?? linea?.idCuenta ?? linea?.cuenta ?? linea?.accountId ?? null;
}

function debeLinea(linea) {
  return centavos(linea?.debe ?? linea?.debit ?? linea?.debito ?? 0);
}

function haberLinea(linea) {
  return centavos(linea?.haber ?? linea?.credit ?? linea?.credito ?? 0);
}

function lineasDisponibles(asientos = [], lineas = null) {
  if (Array.isArray(lineas) && lineas.length > 0) return lineas;
  const anidadas = (asientos || []).flatMap((asiento) => (
    (asiento?.lineas ?? asiento?.detalle ?? []).map((linea) => ({
      ...linea,
      asientoId: linea?.asientoId ?? idAsiento(asiento),
      numeroAsiento: linea?.numeroAsiento ?? asiento?.numero ?? asiento?.numeroAsiento ?? ''
    }))
  ));
  if (anidadas.length > 0) return anidadas;
  return leerColeccion(CLAVES.lineas, []);
}

function lineasDeAsientos(asientos, lineas) {
  const ids = new Set((asientos || []).map(idAsiento));
  const numeros = new Set((asientos || []).map((asiento) => asiento?.numero ?? asiento?.numeroAsiento));
  return lineas.filter((linea) => (
    ids.has(linea?.asientoId ?? linea?.asiento_id)
    || numeros.has(linea?.numeroAsiento ?? linea?.numero)
  ));
}

function saldoNatural(naturaleza, debe, haber) {
  return naturaleza === 'deudora' ? sumarCentavos([debe, -haber]) : sumarCentavos([haber, -debe]);
}

export function asientosAprobadosDelPeriodo(periodoId, asientos = []) {
  if (!periodoId) return (asientos || []).filter(esAprobado);
  return (asientos || []).filter((asiento) => esAprobado(asiento) && (
    periodoIdAsiento(asiento) === periodoId
    || texto(periodoId).endsWith(String(fechaAsiento(asiento) ?? '').slice(0, 7))
  ));
}

export function obtenerMovimientos(asientos = [], lineas = [], cuentas = [], periodoId = null) {
  const aprobados = (asientos || []).filter(esAprobado);
  const seleccionados = periodoId ? aprobados.filter((asiento) => (
    periodoIdAsiento(asiento) === periodoId
    || texto(periodoId).endsWith(String(fechaAsiento(asiento) ?? '').slice(0, 7))
  )) : aprobados;
  const disponibles = lineasDisponibles(seleccionados, lineas);
  const porAsiento = new Map(seleccionados.map((asiento) => [idAsiento(asiento), asiento]));

  return lineasDeAsientos(seleccionados, disponibles).map((linea) => {
    const asiento = porAsiento.get(linea?.asientoId ?? linea?.asiento_id) ?? seleccionados.find((item) => (
      (item?.numero ?? item?.numeroAsiento) === (linea?.numeroAsiento ?? linea?.numero)
    )) ?? {};
    const cuenta = cuentaPorReferencia(cuentas, cuentaIdLinea(linea));
    return {
      id: linea?.id ?? null,
      asientoId: asiento.id ?? linea?.asientoId ?? null,
      numeroAsiento: asiento.numero ?? asiento.numeroAsiento ?? linea?.numeroAsiento ?? '',
      numero: asiento.numero ?? asiento.numeroAsiento ?? '',
      fecha: fechaAsiento(asiento),
      concepto: texto(asiento.descripcion ?? asiento.concepto ?? asiento.glosa ?? linea?.descripcion),
      descripcion: texto(linea?.descripcion ?? asiento.descripcion ?? asiento.concepto),
      cuentaId: cuentaIdLinea(linea),
      codigo: codigoCuenta(cuenta),
      cuenta: texto(cuenta?.nombre) ? `${codigoCuenta(cuenta)} - ${cuenta.nombre}` : codigoCuenta(cuenta),
      nombreCuenta: texto(cuenta?.nombre),
      tipo: tipoCuenta(cuenta),
      debe: debeLinea(linea),
      haber: haberLinea(linea),
      debito: debeLinea(linea),
      credito: haberLinea(linea),
      estado: asiento.estado ?? 'aprobado'
    };
  }).filter((movimiento) => movimiento.numeroAsiento || movimiento.fecha || movimiento.cuentaId);
}

function importesPorCuenta(asientos, cuentas, lineas = null, fechaLimite = null) {
  const aprobados = (asientos || []).filter(esAprobado);
  const disponibles = lineasDisponibles(aprobados, lineas);
  const importes = new Map();

  for (const movimiento of obtenerMovimientos(aprobados, disponibles, cuentas)) {
    if (fechaLimite && movimiento.fecha && compararFechas(movimiento.fecha, fechaLimite) > 0) continue;
    const clave = movimiento.cuentaId ?? movimiento.codigo;
    const actual = importes.get(clave) ?? { debe: 0, haber: 0 };
    actual.debe = sumarCentavos([actual.debe, movimiento.debe]);
    actual.haber = sumarCentavos([actual.haber, movimiento.haber]);
    importes.set(clave, actual);
  }
  return importes;
}

export function calcularResumen(periodos = [], cuentas = [], asientos = [], pagos = null, periodoId = null) {
  const todos = Array.isArray(periodos) ? periodos : [];
  const seleccionados = periodoId ? todos.filter((periodo) => identificadorPeriodo(periodo) === periodoId) : todos;
  const porPeriodo = seleccionados.map((periodo) => {
    const aprobados = asientosAprobadosDelPeriodo(identificadorPeriodo(periodo), asientos);
    const movimientos = obtenerMovimientos(aprobados, null, cuentas);
    const ingresos = [];
    const gastos = [];

    for (const movimiento of movimientos) {
      if (movimiento.tipo === 'ingreso') ingresos.push(sumarCentavos([movimiento.haber, -movimiento.debe]));
      if (movimiento.tipo === 'gasto') gastos.push(sumarCentavos([movimiento.debe, -movimiento.haber]));
    }
    if (ingresos.length === 0 && gastos.length === 0) {
      for (const asiento of aprobados) {
        const cuenta = cuentaPorReferencia(cuentas, asiento.cuentaId ?? asiento.cuenta_id);
        const tipo = texto(asiento.tipoCuenta ?? asiento.tipoMovimiento ?? asiento.tipo).toLowerCase() || tipoCuenta(cuenta);
        const monto = centavos(asiento.monto ?? asiento.totalDebe ?? asiento.debe ?? 0);
        if (tipo === 'ingreso') ingresos.push(monto);
        if (tipo === 'gasto') gastos.push(monto);
      }
    }

    const ingresosCentavos = sumarCentavos(ingresos);
    const gastosCentavos = sumarCentavos(gastos);
    return {
      periodoId: identificadorPeriodo(periodo),
      etiqueta: etiquetaPeriodo(periodo),
      periodo: etiquetaPeriodo(periodo),
      ingresosCentavos,
      gastosCentavos,
      resultadoCentavos: sumarCentavos([ingresosCentavos, -gastosCentavos])
    };
  });

  return {
    ingresosCentavos: sumarCentavos(porPeriodo.map((item) => item.ingresosCentavos)),
    gastosCentavos: sumarCentavos(porPeriodo.map((item) => item.gastosCentavos)),
    resultadoCentavos: sumarCentavos(porPeriodo.map((item) => item.resultadoCentavos)),
    porPeriodo
  };
}

export function calcularSaldosCuentas(
  cuentas = [],
  asientos = [],
  pagos = null,
  fechaLimite = null,
  cuentasBase = null
) {
  const importes = importesPorCuenta(asientos, cuentas, null, fechaLimite);
  const bases = Array.isArray(cuentasBase) ? cuentasBase : [];

  for (const base of bases) {
    const referencia = base?.cuentaId ?? base?.codigo ?? base?.id;
    const clave = referencia ?? '';
    const cuenta = cuentaPorReferencia(cuentas, referencia);
    const naturaleza = naturalezaCuenta(cuenta ?? base);
    const saldoBase = centavos(base?.saldoCentavos ?? base?.saldo ?? 0);
    const debeBase = base?.debitoCentavos !== undefined
      ? centavos(base.debitoCentavos)
      : (naturaleza === 'deudora' && saldoBase > 0 ? saldoBase : 0);
    const haberBase = base?.creditoCentavos !== undefined
      ? centavos(base.creditoCentavos)
      : (naturaleza === 'acreedora' && saldoBase > 0 ? saldoBase : 0);
    const actual = importes.get(clave) ?? { debe: 0, haber: 0 };
    actual.debe = sumarCentavos([actual.debe, debeBase]);
    actual.haber = sumarCentavos([actual.haber, haberBase]);
    importes.set(clave, actual);
  }

  for (const pago of pagos || []) {
    if (texto(pago?.estado ?? pago?.status) === 'anulado') continue;
    const fecha = pago?.fecha ?? pago?.date ?? null;
    if (fechaLimite && fecha && compararFechas(fecha, fechaLimite) > 0) continue;
    const referencia = pago?.cuentaId ?? pago?.cuenta_id ?? null;
    if (!referencia) continue;
    const clave = cuentaPorReferencia(cuentas, referencia)?.id ?? referencia;
    const cuenta = cuentaPorReferencia(cuentas, referencia);
    const naturaleza = naturalezaCuenta(cuenta);
    const monto = centavos(pago?.monto ?? pago?.amount ?? 0);
    const esCobro = texto(pago?.tipo ?? pago?.type) === 'cobro';
    const actual = importes.get(clave) ?? { debe: 0, haber: 0 };
    const alDebe = esCobro ? naturaleza === 'deudora' : naturaleza === 'acreedora';
    actual.debe = sumarCentavos([actual.debe, alDebe ? monto : 0]);
    actual.haber = sumarCentavos([actual.haber, alDebe ? 0 : monto]);
    importes.set(clave, actual);
  }

  return (cuentas || []).map((cuenta) => {
    const clave = identificador(cuenta) ?? codigoCuenta(cuenta);
    const valores = importes.get(clave) ?? { debe: 0, haber: 0 };
    const naturaleza = naturalezaCuenta(cuenta);
    return {
      cuentaId: identificador(cuenta),
      codigo: codigoCuenta(cuenta),
      nombre: texto(cuenta?.nombre ?? cuenta?.name),
      tipo: tipoCuenta(cuenta),
      naturaleza,
      debitoCentavos: valores.debe,
      creditoCentavos: valores.haber,
      saldoCentavos: saldoNatural(naturaleza, valores.debe, valores.haber)
    };
  });
}

export function calcularGastosPorCuenta(cuentas = [], asientos = [], periodoId = null) {
  const movimientos = obtenerMovimientos(asientos, null, cuentas, periodoId)
    .filter((movimiento) => movimiento.tipo === 'gasto');
  const agrupado = new Map();

  for (const movimiento of movimientos) {
    const clave = movimiento.cuentaId ?? movimiento.codigo;
    const cuenta = cuentaPorReferencia(cuentas, clave);
    const monto = sumarCentavos([movimiento.debe, -movimiento.haber]);
    if (monto <= 0) continue;
    const actual = agrupado.get(clave) ?? {
      cuentaId: movimiento.cuentaId,
      codigo: movimiento.codigo,
      nombre: cuenta?.nombre ?? movimiento.nombreCuenta,
      montoCentavos: 0
    };
    actual.montoCentavos = sumarCentavos([actual.montoCentavos, monto]);
    agrupado.set(clave, actual);
  }

  const total = sumarCentavos([...agrupado.values()].map((item) => item.montoCentavos));
  return [...agrupado.values()]
    .map((item) => ({
      ...item,
      porcentaje: total === 0 ? 0 : Math.round((item.montoCentavos / total) * 10000) / 100
    }))
    .sort((primero, segundo) => segundo.montoCentavos - primero.montoCentavos);
}

export function libroMayor(periodo = {}, cuentas = [], asientos = []) {
  const inicio = fechaInicioPeriodo(periodo);
  const fin = fechaFinPeriodo(periodo);
  const idPeriodo = identificadorPeriodo(periodo);
  const aprobados = (asientos || []).filter(esAprobado);
  const disponibles = lineasDisponibles(aprobados);
  const movimientos = obtenerMovimientos(aprobados, disponibles, cuentas);
  const anteriores = movimientos.filter((movimiento) => (
    inicio && movimiento.fecha && compararFechas(movimiento.fecha, inicio) < 0
  ));
  const delPeriodo = movimientos.filter((movimiento) => {
    if (!idPeriodo && !inicio && !fin) return true;
    const coincideId = idPeriodo && (
      movimiento.numeroAsiento && aprobados.some((asiento) => (
        (asiento.numero ?? asiento.numeroAsiento) === movimiento.numeroAsiento
        && periodoIdAsiento(asiento) === idPeriodo
      ))
    );
    return Boolean(coincideId || (
      movimiento.fecha
      && (!inicio || compararFechas(movimiento.fecha, inicio) >= 0)
      && (!fin || compararFechas(movimiento.fecha, fin) <= 0)
    ));
  });

  const agrupado = new Map();
  const asegurar = (referencia) => {
    const clave = referencia ?? '';
    if (!agrupado.has(clave)) agrupado.set(clave, { debeInicial: 0, haberInicial: 0, debitos: 0, creditos: 0 });
    return agrupado.get(clave);
  };
  for (const movimiento of anteriores) {
    const valores = asegurar(movimiento.cuentaId ?? movimiento.codigo);
    valores.debeInicial = sumarCentavos([valores.debeInicial, movimiento.debe]);
    valores.haberInicial = sumarCentavos([valores.haberInicial, movimiento.haber]);
  }
  for (const movimiento of delPeriodo) {
    const valores = asegurar(movimiento.cuentaId ?? movimiento.codigo);
    valores.debitos = sumarCentavos([valores.debitos, movimiento.debe]);
    valores.creditos = sumarCentavos([valores.creditos, movimiento.haber]);
  }

  const errores = [];
  const filas = [];
  for (const [clave, valores] of agrupado.entries()) {
    const cuenta = cuentaPorReferencia(cuentas, clave);
    if (!cuenta) {
      errores.push(`La cuenta ${clave} no existe en el plan de cuentas.`);
      continue;
    }
    if (!tipoCuenta(cuenta)) errores.push(`La cuenta ${codigoCuenta(cuenta)} no tiene un tipo válido.`);
    const naturaleza = naturalezaCuenta(cuenta);
    const saldoInicial = saldoNatural(naturaleza, valores.debeInicial, valores.haberInicial);
    const saldoFinal = saldoNatural(
      naturaleza,
      sumarCentavos([valores.debeInicial, valores.debitos]),
      sumarCentavos([valores.haberInicial, valores.creditos])
    );
    filas.push({
      cuentaId: identificador(cuenta),
      codigo: codigoCuenta(cuenta),
      nombre: texto(cuenta?.nombre ?? cuenta?.name),
      naturaleza,
      saldoInicial,
      debitos: valores.debitos,
      creditos: valores.creditos,
      saldoFinal
    });
  }

  filas.sort((primero, segundo) => codigoCuenta(primero).localeCompare(codigoCuenta(segundo), 'es'));
  const totales = {
    saldoInicial: sumarCentavos(filas.map((fila) => fila.saldoInicial)),
    debitos: sumarCentavos(filas.map((fila) => fila.debitos)),
    creditos: sumarCentavos(filas.map((fila) => fila.creditos)),
    saldoFinal: sumarCentavos(filas.map((fila) => fila.saldoFinal))
  };
  if (totales.debitos !== totales.creditos) errores.push('Los débitos y créditos del periodo no son iguales.');

  return {
    periodo,
    cuentas: filas,
    filas,
    totales,
    valido: errores.length === 0,
    errores
  };
}

export function balanceComprobacion(periodo = {}, cuentas = [], asientos = []) {
  const mayor = libroMayor(periodo, cuentas, asientos);
  const saldos = [];
  for (const fila of mayor.filas) {
    if (fila.saldoFinal === 0) continue;
    const deudor = fila.naturaleza === 'deudora' ? fila.saldoFinal : -fila.saldoFinal;
    const acreedor = fila.naturaleza === 'acreedora' ? fila.saldoFinal : -fila.saldoFinal;
    saldos.push({
      cuentaId: fila.cuentaId,
      codigo: fila.codigo,
      nombre: fila.nombre,
      saldoDeudor: Math.max(0, deudor),
      saldoAcreedor: Math.max(0, acreedor)
    });
  }
  const totalDeudor = sumarCentavos(saldos.map((saldo) => saldo.saldoDeudor));
  const totalAcreedor = sumarCentavos(saldos.map((saldo) => saldo.saldoAcreedor));
  return {
    periodo,
    saldos,
    filas: saldos,
    totalDeudor,
    totalAcreedor,
    totales: { totalDeudor, totalAcreedor },
    valido: totalDeudor === totalAcreedor && mayor.valido,
    errores: mayor.errores
  };
}

export function estadoResultados(periodo = {}, cuentas = [], asientos = []) {
  const resumen = calcularResumen([periodo], cuentas, asientos);
  const detalle = obtenerMovimientos(asientosAprobadosDelPeriodo(identificadorPeriodo(periodo), asientos), null, cuentas)
    .filter((movimiento) => ['ingreso', 'gasto'].includes(movimiento.tipo));
  return {
    periodo,
    ingresos: resumen.ingresosCentavos,
    gastos: resumen.gastosCentavos,
    resultado: resumen.resultadoCentavos,
    ingresosCentavos: resumen.ingresosCentavos,
    gastosCentavos: resumen.gastosCentavos,
    resultadoCentavos: resumen.resultadoCentavos,
    detalle,
    filas: detalle,
    totales: {
      ingresos: resumen.ingresosCentavos,
      gastos: resumen.gastosCentavos,
      resultado: resumen.resultadoCentavos
    }
  };
}

export function balanceGeneral(periodo = {}, cuentas = [], asientos = []) {
  const fin = fechaFinPeriodo(periodo);
  const saldos = calcularSaldosCuentas(cuentas, asientos, null, fin);
  const sumarTipo = (tipo, natural) => sumarCentavos(saldos
    .filter((saldo) => saldo.tipo === tipo)
    .map((saldo) => (saldo.naturaleza === natural ? saldo.saldoCentavos : -saldo.saldoCentavos)));
  const activos = sumarTipo('activo', 'deudora');
  const pasivos = sumarTipo('pasivo', 'acreedora');
  const patrimonio = sumarTipo('patrimonio', 'acreedora');
  const periodoAcumulado = fin
    ? { id: 'acumulado', fechaInicio: '0000-01-01', fechaFin: fin }
    : periodo;
  const resumen = calcularResumen([periodoAcumulado], cuentas, asientos);
  const resultadoAcumulado = resumen.resultadoCentavos;
  return {
    periodo,
    activos,
    pasivos,
    patrimonio,
    resultadoAcumulado,
    valido: sumarCentavos([pasivos, patrimonio, resultadoAcumulado]) === activos,
    filas: saldos
  };
}

export function seriesIngresosGastos(periodos = [], cuentas = [], asientos = [], periodoId = null) {
  const seleccionados = periodoId
    ? (periodos || []).filter((periodo) => identificadorPeriodo(periodo) === periodoId)
    : periodos;
  return calcularResumen(seleccionados, cuentas, asientos).porPeriodo.map((item) => ({
    periodoId: item.periodoId,
    etiqueta: item.etiqueta,
    ingresosCentavos: item.ingresosCentavos,
    gastosCentavos: item.gastosCentavos
  }));
}

export function serieResultado(periodos = [], cuentas = [], asientos = []) {
  const ordenados = [...(periodos || [])].sort((primero, segundo) => (
    compararFechas(fechaInicioPeriodo(primero), fechaInicioPeriodo(segundo))
  ));
  return calcularResumen(ordenados, cuentas, asientos).porPeriodo.map((item) => ({
    periodoId: item.periodoId,
    etiqueta: item.etiqueta,
    resultadoCentavos: item.resultadoCentavos
  }));
}

export function distribucionGastos(cuentas = [], asientos = [], periodoId = null) {
  return calcularGastosPorCuenta(cuentas, asientos, periodoId).map((item) => ({
    cuentaId: item.cuentaId,
    codigo: item.codigo,
    nombre: item.nombre,
    gastoCentavos: item.montoCentavos,
    montoCentavos: item.montoCentavos,
    porcentaje: item.porcentaje
  }));
}
