import { sumarCentavos } from './dinero.js';
import { compararFechas, validarFechaISO } from './fechas.js';

function arreglo(valor) {
  return Array.isArray(valor) ? valor : [];
}

function esAprobado(asiento) {
  return asiento?.estado === 'aprobado';
}

function centavosDeLinea(linea, campo) {
  const valor = linea?.[`${campo}Centavos`] ?? linea?.[campo] ?? 0;
  return Number.isSafeInteger(valor) ? valor : 0;
}

function montoDePago(pago) {
  const valor = pago?.montoCentavos ?? pago?.monto ?? 0;
  return Number.isSafeInteger(valor) ? valor : 0;
}

function suma(valores) {
  return sumarCentavos(valores);
}

function mapaCuentas(cuentas) {
  return new Map(arreglo(cuentas).map((cuenta) => [cuenta?.id, cuenta]));
}

function limitesPeriodo(periodo) {
  if (typeof periodo === 'string') return { inicio: '', fin: '', id: periodo };
  if (!periodo || typeof periodo !== 'object') return { inicio: '', fin: '', id: null };
  return {
    inicio: periodo.fechaInicio ?? periodo.inicio ?? '',
    fin: periodo.fechaFin ?? periodo.fin ?? '',
    id: periodo.id ?? null
  };
}

function asientoEnPeriodo(asiento, periodo) {
  const { inicio, fin, id } = limitesPeriodo(periodo);
  const fecha = asiento?.fecha ?? '';
  if (validarFechaISO(inicio) && validarFechaISO(fin) && validarFechaISO(fecha)) {
    return compararFechas(inicio, fecha) <= 0 && compararFechas(fecha, fin) <= 0;
  }
  return id ? asiento?.periodoId === id : true;
}

function ordenPeriodos(asientos) {
  const primeros = new Map();
  for (const asiento of arreglo(asientos)) {
    const clave = asiento?.periodoId ?? '';
    const fecha = asiento?.fecha ?? '';
    if (!clave || !validarFechaISO(fecha)) continue;
    if (!primeros.has(clave) || compararFechas(fecha, primeros.get(clave)) < 0) {
      primeros.set(clave, fecha);
    }
  }
  return [...primeros.entries()]
    .sort((a, b) => compararFechas(a[1], b[1]) || compararFechas(a[0], b[0]))
    .map(([id]) => id);
}

function asientosHasta(periodo, asientos) {
  const { fin, id } = limitesPeriodo(periodo);
  const aprobados = arreglo(asientos).filter(esAprobado);
  if (validarFechaISO(fin)) {
    return aprobados.filter((asiento) => (
      validarFechaISO(asiento.fecha) && compararFechas(asiento.fecha, fin) <= 0
    ));
  }
  if (!id) return aprobados;
  const orden = ordenPeriodos(asientos);
  const objetivo = orden.indexOf(id);
  if (objetivo < 0) return aprobados.filter((asiento) => asiento.periodoId === id);
  return aprobados.filter((asiento) => {
    const indice = orden.indexOf(asiento.periodoId ?? '');
    return indice >= 0 && indice <= objetivo;
  });
}

function asientosAntes(periodo, asientos) {
  const { inicio, id } = limitesPeriodo(periodo);
  const aprobados = arreglo(asientos).filter(esAprobado);
  if (validarFechaISO(inicio)) {
    return aprobados.filter((asiento) => (
      validarFechaISO(asiento.fecha) && compararFechas(asiento.fecha, inicio) < 0
    ));
  }
  if (!id) return [];
  const orden = ordenPeriodos(asientos);
  const objetivo = orden.indexOf(id);
  if (objetivo < 0) return [];
  return aprobados.filter((asiento) => {
    const indice = orden.indexOf(asiento.periodoId ?? '');
    return indice >= 0 && indice < objetivo;
  });
}

function saldoNatural(naturaleza, debe, haber) {
  return naturaleza === 'acreedora' ? suma([haber, -debe]) : suma([debe, -haber]);
}

function saldoDeudor(saldo, naturaleza) {
  return naturaleza === 'acreedora' ? Math.max(-saldo, 0) : Math.max(saldo, 0);
}

function saldoAcreedor(saldo, naturaleza) {
  return naturaleza === 'acreedora' ? Math.max(saldo, 0) : Math.max(-saldo, 0);
}

function movimientosPorCuenta(cuentas, asientos) {
  const resultado = new Map();
  for (const cuenta of arreglo(cuentas)) {
    resultado.set(cuenta?.id, {
      cuenta,
      debe: [],
      haber: []
    });
  }
  for (const asiento of arreglo(asientos).filter(esAprobado)) {
    for (const linea of arreglo(asiento?.lineas)) {
      const entrada = resultado.get(linea?.cuentaId);
      if (!entrada) continue;
      entrada.debe.push(centavosDeLinea(linea, 'debe'));
      entrada.haber.push(centavosDeLinea(linea, 'haber'));
    }
  }
  return resultado;
}

function filaSaldo(entrada) {
  const cuenta = entrada.cuenta;
  const naturaleza = cuenta?.naturaleza === 'acreedora' ? 'acreedora' : 'deudora';
  const debe = suma(entrada.debe);
  const haber = suma(entrada.haber);
  const saldo = saldoNatural(naturaleza, debe, haber);
  return {
    cuentaId: cuenta?.id ?? null,
    codigo: cuenta?.codigo ?? '',
    nombre: cuenta?.nombre ?? '',
    tipo: cuenta?.tipo ?? '',
    naturaleza,
    debe,
    haber,
    debeCentavos: debe,
    haberCentavos: haber,
    saldo,
    saldoCentavos: saldo,
    saldoDeudor: saldoDeudor(saldo, naturaleza),
    saldoAcreedor: saldoAcreedor(saldo, naturaleza)
  };
}

function totalesIngresosGastos(cuentas, asientos) {
  const tipos = mapaCuentas(cuentas);
  const ingresos = [];
  const gastos = [];
  for (const asiento of arreglo(asientos).filter(esAprobado)) {
    for (const linea of arreglo(asiento?.lineas)) {
      const debe = centavosDeLinea(linea, 'debe');
      const haber = centavosDeLinea(linea, 'haber');
      const tipo = tipos.get(linea?.cuentaId)?.tipo;
      if (tipo === 'ingreso') ingresos.push(suma([haber, -debe]));
      if (tipo === 'gasto') gastos.push(suma([debe, -haber]));
    }
  }
  return { ingresos: suma(ingresos), gastos: suma(gastos) };
}

export function asientosAprobadosDelPeriodo(periodoId, asientos) {
  let periodo = periodoId;
  let lista = asientos;
  if (Array.isArray(periodoId)) {
    periodo = asientos;
    lista = periodoId;
  }
  return arreglo(lista).filter((asiento) => esAprobado(asiento) && asientoEnPeriodo(asiento, periodo));
}

export function calcularSaldosCuentas(cuentas, asientos, pagos = [], fechaLimite = null) {
  let limite = fechaLimite;
  if (typeof pagos === 'string' || typeof pagos === 'number') {
    limite = pagos;
  } else if (typeof pagos === 'object' && pagos !== null && !Array.isArray(pagos)) {
    limite = pagos.fechaLimite ?? pagos.fecha ?? null;
  }
  if (typeof limite !== 'string' || !validarFechaISO(limite)) {
    return [...movimientosPorCuenta(cuentas, asientos).values()].map(filaSaldo);
  }
  const filtrados = arreglo(asientos).filter((asiento) => (
    validarFechaISO(asiento?.fecha) && compararFechas(asiento.fecha, limite) <= 0
  ));
  return [...movimientosPorCuenta(cuentas, filtrados).values()].map(filaSaldo);
}

export function calcularGastosPorCuenta(cuentas, asientos) {
  const tipos = mapaCuentas(cuentas);
  const montos = new Map();
  for (const asiento of arreglo(asientos).filter(esAprobado)) {
    for (const linea of arreglo(asiento?.lineas)) {
      if (tipos.get(linea?.cuentaId)?.tipo !== 'gasto') continue;
      const monto = suma([centavosDeLinea(linea, 'debe'), -centavosDeLinea(linea, 'haber')]);
      montos.set(linea.cuentaId, suma([montos.get(linea.cuentaId) ?? 0, monto]));
    }
  }
  const total = suma([...montos.values()]);
  return [...montos.entries()]
    .filter(([, monto]) => monto > 0)
    .map(([cuentaId, gastoCentavos]) => {
      const cuenta = tipos.get(cuentaId);
      return {
        cuentaId,
        codigo: cuenta?.codigo ?? '',
        nombre: cuenta?.nombre ?? '',
        gastoCentavos,
        montoCentavos: gastoCentavos,
        porcentaje: total === 0 ? 0 : Math.round((gastoCentavos * 10000) / total) / 100
      };
    })
    .sort((a, b) => b.gastoCentavos - a.gastoCentavos || compararFechas(a.codigo, b.codigo));
}

export function calcularResumen(periodos, cuentas, asientos, pagos) {
  const puntos = arreglo(periodos).map((periodo) => {
    const { ingresos, gastos } = totalesIngresosGastos(
      cuentas,
      asientosAprobadosDelPeriodo(periodo, asientos)
    );
    const resultado = suma([ingresos, -gastos]);
    return {
      periodoId: typeof periodo === 'string' ? periodo : periodo?.id ?? null,
      etiqueta: typeof periodo === 'string' ? periodo : periodo?.nombre ?? '',
      ingresos,
      gastos,
      resultado,
      ingresosCentavos: ingresos,
      gastosCentavos: gastos,
      resultadoCentavos: resultado
    };
  });

  const totales = puntos.length > 0
    ? {
      ingresos: suma(puntos.map((punto) => punto.ingresos)),
      gastos: suma(puntos.map((punto) => punto.gastos))
    }
    : totalesIngresosGastos(cuentas, asientos);
  const resultado = suma([totales.ingresos, -totales.gastos]);
  const pendientes = [];
  const pagados = [];
  for (const pago of arreglo(pagos)) {
    if (pago?.estado === 'pendiente') pendientes.push(montoDePago(pago));
    if (pago?.estado === 'pagado') pagados.push(montoDePago(pago));
  }
  const cuentasPorCuenta = {};
  for (const saldo of calcularSaldosCuentas(cuentas, asientos)) {
    cuentasPorCuenta[saldo.cuentaId] = saldo.saldo;
  }
  return {
    ingresos: totales.ingresos,
    gastos: totales.gastos,
    resultado,
    pagosPendientes: suma(pendientes),
    pagosPagados: suma(pagados),
    cuentasPorCuenta,
    puntos
  };
}

export function libroMayor(periodo, cuentas, asientos) {
  const iniciales = movimientosPorCuenta(cuentas, asientosAntes(periodo, asientos));
  const delPeriodo = movimientosPorCuenta(cuentas, asientosAprobadosDelPeriodo(periodo, asientos));
  const filas = arreglo(cuentas).map((cuenta) => {
    const inicial = filaSaldo(iniciales.get(cuenta?.id) ?? { cuenta, debe: [], haber: [] });
    const movimiento = filaSaldo(delPeriodo.get(cuenta?.id) ?? { cuenta, debe: [], haber: [] });
    const naturaleza = movimiento.naturaleza;
    const inicialDebe = naturaleza === 'acreedora' ? 0 : inicial.saldo;
    const inicialHaber = naturaleza === 'acreedora' ? inicial.saldo : 0;
    return {
      cuentaId: cuenta?.id ?? null,
      codigo: cuenta?.codigo ?? '',
      nombre: cuenta?.nombre ?? '',
      naturaleza,
      saldoInicial: inicial.saldo,
      debitos: movimiento.debe,
      creditos: movimiento.haber,
      saldoFinal: saldoNatural(
        naturaleza,
        suma([inicialDebe, movimiento.debe]),
        suma([inicialHaber, movimiento.haber])
      )
    };
  });
  const totalDebe = suma(filas.map((fila) => fila.debitos));
  const totalHaber = suma(filas.map((fila) => fila.creditos));
  const inicialDeudor = suma(filas.map((fila) => saldoDeudor(fila.saldoInicial, fila.naturaleza)));
  const inicialAcreedor = suma(filas.map((fila) => saldoAcreedor(fila.saldoInicial, fila.naturaleza)));
  const finalDeudor = suma(filas.map((fila) => saldoDeudor(fila.saldoFinal, fila.naturaleza)));
  const finalAcreedor = suma(filas.map((fila) => saldoAcreedor(fila.saldoFinal, fila.naturaleza)));
  const cuadrado = totalDebe === totalHaber
    && inicialDeudor === inicialAcreedor
    && finalDeudor === finalAcreedor;
  return {
    periodo,
    cuentas: filas,
    totales: {
      debitos: totalDebe,
      creditos: totalHaber,
      debe: totalDebe,
      haber: totalHaber,
      saldoInicialDeudor: inicialDeudor,
      saldoInicialAcreedor: inicialAcreedor,
      saldoFinalDeudor: finalDeudor,
      saldoFinalAcreedor: finalAcreedor
    },
    valido: cuadrado,
    errores: cuadrado ? [] : ['El libro mayor no cuadra por partida doble.']
  };
}

export function balanceComprobacion(periodo, cuentas, asientos) {
  const saldos = calcularSaldosCuentas(cuentas, asientosHasta(periodo, asientos));
  const filas = saldos
    .filter((saldo) => saldo.saldo !== 0)
    .map((saldo) => ({
      cuentaId: saldo.cuentaId,
      codigo: saldo.codigo,
      nombre: saldo.nombre,
      saldoDeudor: saldo.saldoDeudor,
      saldoAcreedor: saldo.saldoAcreedor
    }));
  const totalDeudor = suma(filas.map((fila) => fila.saldoDeudor));
  const totalAcreedor = suma(filas.map((fila) => fila.saldoAcreedor));
  const valido = totalDeudor === totalAcreedor;
  return {
    periodo,
    saldos: filas,
    totalDeudor,
    totalAcreedor,
    totales: { deudor: totalDeudor, acreedor: totalAcreedor, diferencia: suma([totalDeudor, -totalAcreedor]) },
    valido,
    errores: valido ? [] : ['El balance de comprobación no cuadra.']
  };
}

export function estadoResultados(periodo, cuentas, asientos) {
  const tipos = mapaCuentas(cuentas);
  const delPeriodo = asientosAprobadosDelPeriodo(periodo, asientos);
  const { ingresos, gastos } = totalesIngresosGastos(cuentas, delPeriodo);
  const detalle = [];
  for (const asiento of delPeriodo) {
    for (const linea of arreglo(asiento?.lineas)) {
      const cuenta = tipos.get(linea?.cuentaId);
      if (cuenta?.tipo !== 'ingreso' && cuenta?.tipo !== 'gasto') continue;
      const debe = centavosDeLinea(linea, 'debe');
      const haber = centavosDeLinea(linea, 'haber');
      const monto = cuenta.tipo === 'ingreso' ? suma([haber, -debe]) : suma([debe, -haber]);
      detalle.push({
        asientoId: asiento.id ?? null,
        numero: asiento.numero ?? '',
        fecha: asiento.fecha ?? '',
        cuentaId: cuenta.id ?? null,
        codigo: cuenta.codigo ?? '',
        nombre: cuenta.nombre ?? '',
        tipo: cuenta.tipo,
        debe,
        haber,
        montoCentavos: monto
      });
    }
  }
  const resultado = suma([ingresos, -gastos]);
  return {
    periodo,
    ingresos,
    gastos,
    resultado,
    detalle,
    totales: { ingresos, gastos, resultado },
    valido: true,
    errores: []
  };
}

export function balanceGeneral(periodo, cuentas, asientos) {
  const saldos = calcularSaldosCuentas(cuentas, asientosHasta(periodo, asientos));
  const activos = suma(saldos.filter((saldo) => saldo.tipo === 'activo').map((saldo) => saldo.saldo));
  const pasivos = suma(saldos.filter((saldo) => saldo.tipo === 'pasivo').map((saldo) => saldo.saldo));
  const patrimonio = suma(saldos.filter((saldo) => saldo.tipo === 'patrimonio').map((saldo) => saldo.saldo));
  const { ingresos, gastos } = totalesIngresosGastos(cuentas, asientosHasta(periodo, asientos));
  const resultadoAcumulado = suma([ingresos, -gastos]);
  const pasivoPatrimonio = suma([pasivos, patrimonio, resultadoAcumulado]);
  const diferencia = suma([activos, -pasivoPatrimonio]);
  const valido = diferencia === 0;
  return {
    periodo,
    activos,
    pasivos,
    patrimonio,
    resultadoAcumulado,
    pasivoPatrimonio,
    diferencia,
    totales: { activos, pasivos, patrimonio, resultadoAcumulado, pasivoPatrimonio, diferencia },
    valido,
    errores: valido ? [] : ['El balance general no cuadra.']
  };
}

export function obtenerMovimientos(periodo, asientos, pagos = [], cuentas = []) {
  let referencia = periodo;
  let listaAsientos = asientos;
  let listaPagos = pagos;
  let listaCuentas = cuentas;
  if (Array.isArray(periodo)) {
    const original = { asientos, pagos, cuentas };
    referencia = cuentas && !Array.isArray(cuentas) ? cuentas : null;
    listaAsientos = periodo;
    listaPagos = Array.isArray(original.asientos) ? original.asientos : [];
    listaCuentas = Array.isArray(original.pagos) ? original.pagos : [];
  }
  const tipos = mapaCuentas(listaCuentas);
  const filas = [];
  for (const asiento of asientosAprobadosDelPeriodo(referencia, listaAsientos)) {
    for (const linea of arreglo(asiento?.lineas)) {
      const cuenta = tipos.get(linea?.cuentaId);
      const debe = centavosDeLinea(linea, 'debe');
      const haber = centavosDeLinea(linea, 'haber');
      filas.push({
        id: `${asiento.id ?? ''}-${linea?.id ?? ''}`,
        origen: 'asiento',
        movimientoId: asiento.id ?? null,
        numero: asiento.numero ?? '',
        fecha: asiento.fecha ?? '',
        concepto: asiento.concepto ?? '',
        cuentaId: linea?.cuentaId ?? null,
        codigo: cuenta?.codigo ?? '',
        cuenta: cuenta?.nombre ?? '',
        debe,
        haber,
        debeCentavos: debe,
        haberCentavos: haber,
        montoCentavos: suma([debe, -haber]),
        estado: asiento.estado
      });
    }
  }
  const { inicio, fin, id } = limitesPeriodo(referencia);
  for (const pago of arreglo(listaPagos)) {
    if (pago?.estado === 'anulado') continue;
    const fecha = pago.fecha ?? '';
    if (validarFechaISO(inicio) && validarFechaISO(fin) && fecha
      && !asientoEnPeriodo({ fecha, periodoId: null }, referencia)) continue;
    const cuenta = tipos.get(pago?.cuentaId);
    filas.push({
      id: pago.id ?? '',
      origen: 'pago',
      movimientoId: pago.id ?? null,
      numero: pago.numero ?? '',
      fecha,
      concepto: pago.notas ?? pago.entidadNombre ?? '',
      cuentaId: pago.cuentaId ?? null,
      codigo: cuenta?.codigo ?? '',
      cuenta: cuenta?.nombre ?? '',
      debe: 0,
      haber: 0,
      debeCentavos: 0,
      haberCentavos: 0,
      montoCentavos: montoDePago(pago),
      estado: pago.estado
    });
  }
  return filas.sort((a, b) => compararFechas(a.fecha, b.fecha) || compararFechas(a.numero, b.numero));
}
