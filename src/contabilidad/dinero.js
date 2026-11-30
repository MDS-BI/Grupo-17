const SEPARADOR_MILES = /\B(?=(\d{3})+(?!\d))/g;

export function aCentavos(valor) {
  if (typeof valor === 'number') {
    if (!Number.isFinite(valor)) throw new Error('El importe no es válido.');
    if (!Number.isInteger(valor) && !/^\d+(\.\d{1,2})?$/.test(String(Math.abs(valor)))) {
      throw new Error('El importe no puede tener más de dos decimales.');
    }
    const texto = String(Math.abs(valor));
    return Math.sign(valor) * convertirTexto(texto);
  }
  const texto = String(valor ?? '').trim();
  if (!/^-?\d+(\.\d{1,2})?$/.test(texto)) {
    throw new Error('El importe no puede tener más de dos decimales.');
  }
  const negativo = texto.startsWith('-');
  const resultado = convertirTexto(negativo ? texto.slice(1) : texto);
  return negativo ? -resultado : resultado;
}

function convertirTexto(texto) {
  const [enteros, decimales = ''] = texto.split('.');
  if (decimales.length > 2) throw new Error('El importe no puede tener más de dos decimales.');
  return Number(enteros) * 100 + Number(decimales.padEnd(2, '0'));
}

export function sumarCentavos(valores) {
  return valores.reduce((total, valor) => {
    const centavos = typeof valor === 'number' && Number.isInteger(valor) ? valor : aCentavos(valor);
    if (!Number.isInteger(centavos)) throw new Error('Solo se pueden sumar importes en centavos enteros.');
    return total + centavos;
  }, 0);
}

export function formatearCLP(centavos) {
  const pesos = Math.trunc(Number(centavos || 0) / 100);
  const signo = pesos < 0 ? '-' : '';
  return `${signo}$${Math.abs(pesos).toString().replace(SEPARADOR_MILES, '.')}`;
}

export function formatearCLPCompacto(centavos) {
  const pesos = Math.abs(Math.trunc(Number(centavos || 0) / 100));
  const signo = centavos < 0 ? '-' : '';
  if (pesos >= 1000000) {
    const millones = pesos / 1000000;
    const texto = Number.isInteger(millones) ? String(millones) : millones.toFixed(1).replace('.', ',');
    return `${signo}$${texto} millón`;
  }
  if (pesos >= 1000) {
    const miles = pesos / 1000;
    const texto = Number.isInteger(miles) ? String(miles) : miles.toFixed(1).replace('.', ',');
    return `${signo}$${texto} mil`;
  }
  return `${signo}$${pesos}`;
}

export function obtenerPesos(centavos) {
  return Math.trunc(Number(centavos || 0) / 100);
}
