const TIPOS_CUENTA = ['activo', 'pasivo', 'patrimonio', 'ingreso', 'gasto'];
const ESTADOS_CUENTA = ['activo', 'activa', 'inactivo', 'inactiva'];
const NATURALEZAS = ['deudora', 'acreedora', 'debit', 'credit', 'debe', 'haber'];

function texto(valor) {
  return String(valor ?? '').trim();
}

function identificador(cuenta) {
  return cuenta?.id ?? cuenta?.cuentaId ?? null;
}

function codigoCuenta(cuenta) {
  return texto(cuenta?.code ?? cuenta?.codigo ?? cuenta?.numero ?? cuenta?.number);
}

function padreCuenta(cuenta) {
  return cuenta?.parent_id ?? cuenta?.padreId ?? cuenta?.parentId ?? cuenta?.padre ?? null;
}

function esHija(padre, cuenta) {
  const padreId = identificador(padre) ?? codigoCuenta(padre);
  return padreCuenta(cuenta) === padreId || cuenta?.parent_id === padreId;
}

function buscarCuenta(cuentas, referencia) {
  if (referencia === null || referencia === undefined || referencia === '') return null;
  return (cuentas || []).find((cuenta) => (
    identificador(cuenta) === referencia
    || codigoCuenta(cuenta) === texto(referencia)
    || cuenta?.code === referencia
    || cuenta?.numero === referencia
  )) ?? null;
}

function formaCiclo(cuentas, cuenta, idExcluido) {
  const visitados = new Set([idExcluido]);
  let actual = cuenta;
  while (padreCuenta(actual)) {
    const padreId = padreCuenta(actual);
    if (visitados.has(padreId) || padreId === identificador(actual)) return true;
    visitados.add(padreId);
    actual = buscarCuenta(cuentas, padreId);
    if (!actual) return false;
  }
  return false;
}

function referenciaLinea(linea) {
  return linea?.cuentaId ?? linea?.cuenta_id ?? linea?.idCuenta ?? linea?.cuenta ?? linea?.accountId ?? null;
}

function mensajeResultado(errores) {
  return Object.keys(errores).length === 0 ? '' : Object.values(errores)[0];
}

export function validarCodigoUnico(codigo, cuentas = [], excluirId = null) {
  const codigoNormalizado = texto(codigo);
  if (!codigoNormalizado) return false;
  return !(cuentas || []).some((cuenta) => (
    codigoCuenta(cuenta) === codigoNormalizado && identificador(cuenta) !== excluirId
  ));
}

export function validarJerarquia(cuentas = []) {
  const errores = {};
  const lista = cuentas || [];
  const codigosVistos = new Set();

  for (const cuenta of lista) {
    const id = identificador(cuenta) ?? codigoCuenta(cuenta);
    const codigo = codigoCuenta(cuenta);
    if (codigo && codigosVistos.has(codigo)) {
      errores[id] = 'El código de la cuenta ya existe en el plan.';
    }
    if (codigo) codigosVistos.add(codigo);

    const padreId = padreCuenta(cuenta);
    if (padreId) {
      const padre = buscarCuenta(lista, padreId);
      if (!padre) errores[id] = 'La cuenta padre no existe.';
      else if (formaCiclo(lista, cuenta, id)) errores[id] = 'La jerarquía de cuentas no puede formar ciclos.';
    }
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

export function validarBajaCuenta(cuenta, cuentas = [], lineas = []) {
  const errores = {};
  if (!cuenta) errores.cuenta = 'No se encontró la cuenta.';

  if (cuenta) {
    const hijas = (cuentas || []).filter((otra) => esHija(cuenta, otra));
    if (hijas.length > 0) errores.hijas = 'La cuenta tiene cuentas hijas y no se puede eliminar.';

    const id = identificador(cuenta) ?? codigoCuenta(cuenta);
    const conMovimientos = (lineas || []).filter((linea) => {
      const referencia = referenciaLinea(linea);
      return referencia === id || texto(referencia) === codigoCuenta(cuenta);
    });
    if (conMovimientos.length > 0) errores.lineas = 'La cuenta tiene movimientos asociados y no se puede eliminar.';
  }

  return {
    valido: Object.keys(errores).length === 0,
    errores,
    mensaje: mensajeResultado(errores)
  };
}

export function validarCuenta(datos = {}, cuentas = []) {
  const errores = {};
  const codigo = texto(datos.code ?? datos.codigo ?? datos.numero);
  const nombre = texto(datos.name ?? datos.nombre);
  const tipo = texto(datos.type ?? datos.tipo);
  const naturaleza = texto(datos.naturaleza ?? datos.naturalBalance ?? datos.balance);
  const estado = texto(datos.status ?? datos.estado) || 'activo';
  const id = datos.id ?? null;

  if (!codigo) errores.codigo = 'El código de la cuenta es obligatorio.';
  if (!nombre) errores.nombre = 'El nombre de la cuenta es obligatorio.';
  if (!TIPOS_CUENTA.includes(tipo)) errores.tipo = 'El tipo de cuenta no es válido.';
  if (naturaleza && !NATURALEZAS.includes(naturaleza)) {
    errores.naturaleza = 'La naturaleza de la cuenta no es válida.';
  }
  if (!ESTADOS_CUENTA.includes(estado)) errores.estado = 'El estado de la cuenta no es válido.';
  if (texto(datos.description ?? datos.descripcion).length > 500) {
    errores.descripcion = 'La descripción no puede superar los 500 caracteres.';
  }

  if (codigo && !validarCodigoUnico(codigo, cuentas, id)) {
    errores.codigo = 'El código de la cuenta ya existe en el plan.';
  }

  const padreId = padreCuenta(datos);
  if (padreId) {
    const padre = buscarCuenta(cuentas, padreId);
    if (!padre) errores.padre = 'La cuenta padre no existe.';
    else if (formaCiclo(cuentas, { ...datos, id }, id)) errores.padre = 'La jerarquía de cuentas no puede formar ciclos.';
  }

  return { valido: Object.keys(errores).length === 0, errores };
}
