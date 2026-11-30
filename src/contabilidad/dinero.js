export function aCentavos(pesos) {
  if (typeof pesos === 'number' && !Number.isFinite(pesos)) {
    throw new Error('El importe no es válido.');
  }
  let texto = String(pesos ?? '').trim().replace(/\s/g, '').replace(/^\$/, '');
  if (!texto) throw new Error('El importe no es válido.');
  if (texto.includes(',') && texto.includes('.')) {
    texto = texto.replace(/\./g, '').replace(',', '.');
  } else if (texto.includes(',')) {
    texto = texto.replace(',', '.');
  } else if ((texto.match(/\./g) ?? []).length > 1) {
    texto = texto.replace(/\./g, '');
  }
  const coincidencia = texto.match(/^([+-]?)(\d+)(?:\.(\d{1,2}))?$/);
  if (!coincidencia) {
    if (/^\d+(\.\d{3,})?$/.test(texto.replace(/^[+-]/, ''))) {
      throw new Error('El importe tiene más de dos decimales.');
    }
    throw new Error('El importe no es válido.');
  }
  const signo = coincidencia[1] === '-' ? -1 : 1;
  const enteros = Number(coincidencia[2]);
  const decimales = Number((coincidencia[3] ?? '').padEnd(2, '0'));
  const centavos = signo * (enteros * 100 + decimales);
  if (!Number.isSafeInteger(centavos)) throw new Error('El importe no es válido.');
  return centavos;
}

export function sumarCentavos(...valores) {
  const lista = valores.length === 1 && Array.isArray(valores[0]) ? valores[0] : valores;
  return lista.reduce((total, centavos) => {
    if (!Number.isSafeInteger(centavos)) {
      throw new Error('Solo se permiten centavos enteros.');
    }
    return total + centavos;
  }, 0);
}

export function formatearCLP(centavos) {
  const pesos = centavosAUnidades(centavos);
  const entero = Math.trunc(Math.abs(pesos));
  const numero = entero.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${pesos < 0 ? '-' : ''}$${numero}`;
}

export function formatearCLPCompacto(centavos) {
  const pesos = Math.trunc(Math.abs(centavosAUnidades(centavos)));
  const signo = centavosAUnidades(centavos) < 0 ? '-' : '';
  let valor = pesos;
  let sufijo = '';
  if (pesos >= 1000000) {
    valor = pesos / 1000000;
    sufijo = ' millón';
  } else if (pesos >= 1000) {
    valor = pesos / 1000;
    sufijo = ' mil';
  }
  let texto;
  if (sufijo === ' millón') {
    texto = `${valor.toFixed(1).replace('.', ',')}${sufijo}`;
  } else if (sufijo) {
    texto = `${Math.trunc(valor).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}${sufijo}`;
  } else {
    texto = Math.trunc(valor).toString();
  }
  return `${signo}$${texto}`;
}

export function centavosAUnidades(centavos) {
  const valor = Number(centavos);
  if (!Number.isSafeInteger(valor)) throw new Error('El importe no es válido.');
  return valor / 100;
}

export function validarImporte(importe) {
  try {
    aCentavos(importe);
    return true;
  } catch {
    return false;
  }
}

export const centavosAValor = centavosAUnidades;
