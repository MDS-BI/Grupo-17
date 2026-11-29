const TIPOS_VALIDOS = ['activo', 'pasivo', 'patrimonio', 'ingreso', 'gasto'];
const NATURALEZAS_VALIDAS = ['deudora', 'acreedora'];

const NATURALEZA_POR_TIPO = Object.freeze({
  activo: 'deudora',
  pasivo: 'acreedora',
  patrimonio: 'acreedora',
  ingreso: 'acreedora',
  gasto: 'deudora'
});

function texto(valor) {
  return String(valor ?? '').trim();
}

function listaSegura(cuentas) {
  return Array.isArray(cuentas) ? cuentas : [];
}

function codigoRepetido(codigo, cuentas, id) {
  const excluir = id !== null && id !== undefined && id !== '';
  return cuentas.some((cuenta) => {
    if (texto(cuenta?.codigo) !== codigo) return false;
    return !(excluir && String(cuenta?.id ?? '') === String(id));
  });
}

export function validarCuenta(cuenta, cuentas = []) {
  const errores = {};
  const codigo = texto(cuenta?.codigo);
  const nombre = texto(cuenta?.nombre);
  const tipo = texto(cuenta?.tipo);
  const naturaleza = texto(cuenta?.naturaleza);

  if (codigo === '') errores.codigo = 'Ingresa el código de la cuenta.';
  else if (codigoRepetido(codigo, listaSegura(cuentas), cuenta?.id)) {
    errores.codigo = 'El código de la cuenta ya está registrado.';
  }

  if (nombre === '') errores.nombre = 'Ingresa el nombre de la cuenta.';
  if (!TIPOS_VALIDOS.includes(tipo)) errores.tipo = 'Selecciona un tipo de cuenta válido.';
  if (!NATURALEZAS_VALIDAS.includes(naturaleza)) errores.naturaleza = 'Selecciona una naturaleza válida.';
  else if (TIPOS_VALIDOS.includes(tipo) && NATURALEZA_POR_TIPO[tipo] !== naturaleza) {
    errores.naturaleza = 'La naturaleza no corresponde al tipo de la cuenta.';
  }

  return { valido: Object.keys(errores).length === 0, errores };
}
