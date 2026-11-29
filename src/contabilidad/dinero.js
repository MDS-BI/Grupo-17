const FORMATO_CLP = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 });

function prepararTexto(valor) {
  if (typeof valor !== 'number' && typeof valor !== 'string') return null;
  if (typeof valor === 'number' && !Number.isFinite(valor)) return null;
  let texto = String(valor).trim().replace(/[\s\u00a0\u202f]/g, '');
  const conSimbolo = texto.startsWith('$') || texto.endsWith('$');
  texto = texto.replace(/^\$/, '').replace(/\$$/, '');
  if (texto === '') return null;
  let signo = 1;
  if (/^\(.*\)$/.test(texto)) {
    signo = -1;
    texto = texto.slice(1, -1);
  }
  if (texto.startsWith('-')) {
    signo = -1;
    texto = texto.slice(1);
  } else if (texto.startsWith('+')) {
    texto = texto.slice(1);
  }
  if (texto === '') return null;
  return { texto, signo, conSimbolo };
}

function separarPartes(texto, conSimbolo = false) {
  const coma = texto.lastIndexOf(',');
  const punto = texto.lastIndexOf('.');
  if (coma >= 0 && punto >= 0) {
    const separadorDecimal = coma > punto ? ',' : '.';
    const separadorMiles = separadorDecimal === ',' ? '.' : ',';
    const partes = texto.split(separadorDecimal);
    if (partes.length !== 2) return null;
    return { entero: partes[0].split(separadorMiles).join(''), decimales: partes[1] };
  }
  if (coma >= 0) {
    const partes = texto.split(',');
    if (partes.length !== 2) return null;
    return { entero: partes[0], decimales: partes[1] };
  }
  if (punto >= 0) {
    const partes = texto.split('.');
    if (partes.length !== 2) return null;
    if (conSimbolo && partes[1].length === 3 && /^\d{1,3}$/.test(partes[0])) {
      return { entero: partes.join(''), decimales: '' };
    }
    return { entero: partes[0], decimales: partes[1] };
  }
  return { entero: texto, decimales: '' };
}

function convertirACentavos(valor) {
  const preparado = prepararTexto(valor);
  if (!preparado) return null;
  const partes = separarPartes(preparado.texto, preparado.conSimbolo);
  if (!partes || !/^\d+$/.test(partes.entero)) return null;
  if (partes.decimales !== '' && !/^\d+$/.test(partes.decimales)) return null;
  const centavos = Number(partes.entero) * 100
    + Number((partes.decimales + '00').slice(0, 2))
    + (Number(partes.decimales[2] || '0') >= 5 ? 1 : 0);
  const resultado = preparado.signo * centavos;
  return Number.isSafeInteger(resultado) ? resultado : null;
}

export function aCentavos(valor) {
  const centavos = convertirACentavos(valor);
  if (centavos === null) throw new Error('El monto no es válido');
  return centavos;
}

export function aCentavosSeguro(valor) {
  return convertirACentavos(valor);
}

export function normalizarImporte(valor) {
  const centavos = convertirACentavos(valor);
  if (centavos === null) {
    return { valido: false, centavos: 0, error: 'El importe debe ser un número con hasta 2 decimales' };
  }
  return { valido: true, centavos, error: '' };
}

export function centavosAUnidades(centavos) {
  const numero = typeof centavos === 'string' && /^-?\d+$/.test(centavos.trim())
    ? Number(centavos.trim())
    : centavos;
  return Number.isFinite(numero) ? Number((numero / 100).toFixed(2)) : 0;
}

export function desdeCentavos(centavos) {
  return centavosAUnidades(centavos);
}

export function redondearCentavos(valor) {
  const preparado = prepararTexto(valor);
  if (!preparado || !/^\d+(?:\.\d+)?$/.test(preparado.texto)) return 0;
  const [entero, decimales = ''] = preparado.texto.split('.');
  const resultado = preparado.signo * (Number(entero) + (Number(decimales[0] || '0') >= 5 ? 1 : 0));
  return Number.isSafeInteger(resultado) ? resultado : 0;
}

export function sumarCentavos(...valores) {
  const lista = valores.length === 1 && Array.isArray(valores[0]) ? valores[0] : valores;
  let total = 0;
  for (const valor of lista) {
    const centavos = typeof valor === 'string' && /^-?\d+$/.test(valor.trim())
      ? Number(valor.trim())
      : valor;
    if (!Number.isSafeInteger(centavos)) {
      throw new TypeError('Todos los importes deben ser centavos enteros');
    }
    total += centavos;
  }
  if (!Number.isSafeInteger(total)) throw new RangeError('La suma excede el rango permitido');
  return total;
}

function enteroCentavos(centavos) {
  return Number.isSafeInteger(centavos) ? centavos : 0;
}

function unidadesRedondeadas(centavos) {
  const numero = enteroCentavos(centavos);
  const signo = numero < 0 ? -1 : 1;
  const absoluto = Math.abs(numero);
  return signo * (Math.trunc(absoluto / 100) + (absoluto % 100 >= 50 ? 1 : 0));
}

export function formatearCLP(centavos) {
  const valor = Math.abs(unidadesRedondeadas(centavos));
  return `${unidadesRedondeadas(centavos) < 0 ? '-' : ''}$${FORMATO_CLP.format(valor)}`;
}

export function formatearCLPDecimales(centavos) {
  const numero = enteroCentavos(centavos);
  const absoluto = Math.abs(numero);
  const signo = numero < 0 ? '-' : '';
  const entero = Math.trunc(absoluto / 100);
  const decimales = String(absoluto % 100).padStart(2, '0');
  return `${signo}$${FORMATO_CLP.format(entero)},${decimales}`;
}

export function numeroCompacto(centavos) {
  const numero = enteroCentavos(centavos);
  const signo = numero < 0 ? '-' : '';
  const absoluto = Math.abs(numero) / 100;
  if (absoluto >= 1000000) return `${signo}$${FORMATO_CLP.format(absoluto / 1000000)}M`;
  if (absoluto >= 1000) return `${signo}$${FORMATO_CLP.format(absoluto / 1000)}k`;
  return `${signo}$${FORMATO_CLP.format(absoluto)}`;
}

export function formatearCLPCompacto(centavos) {
  return numeroCompacto(centavos);
}
