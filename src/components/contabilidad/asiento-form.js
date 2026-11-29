import { aCentavosSeguro, formatearCLP, sumarCentavos } from '../../contabilidad/dinero.js';
import { celdaMonto } from './comun.js';

function nodo(selector) {
  if (typeof document === 'undefined') return null;
  return document.querySelector(selector);
}

function poner(selector, contenido) {
  const elemento = nodo(selector);
  if (!elemento) return;
  elemento.value = contenido === null || contenido === undefined ? '' : String(contenido);
}

function centavosDe(valor) {
  if (Number.isSafeInteger(valor)) return valor;
  if (typeof valor === 'string') {
    const limpio = valor.trim().replace(/[\s\u00a0\u202f]/g, '');
    if (/^-?\d+$/.test(limpio)) return Number(limpio);
    return aCentavosSeguro(limpio) ?? 0;
  }
  if (typeof valor === 'number' && Number.isFinite(valor)) return Math.round(valor);
  return 0;
}

function texto(valor) {
  return String(valor ?? '').trim();
}

function etiquetaCuenta(cuentas, id) {
  const cuenta = (Array.isArray(cuentas) ? cuentas : [])
    .find((entrada) => texto(entrada?.id) === texto(id));
  if (!cuenta) return texto(id) || 'Sin cuenta';
  return texto(cuenta.codigo) === ''
    ? texto(cuenta.nombre)
    : `${cuenta.codigo} - ${cuenta.nombre}`;
}

function etiquetaPeriodo(periodo) {
  if (typeof periodo === 'string') return periodo;
  const nombre = texto(periodo?.nombre);
  if (nombre !== '') return nombre;
  return [texto(periodo?.fechaInicio), texto(periodo?.fechaFin)].filter(Boolean).join(' a ');
}

function llenarSelector(selector, opciones, seleccion, placeholder) {
  const select = nodo(selector);
  if (!select) return;
  select.replaceChildren();
  const inicial = document.createElement('option');
  inicial.value = '';
  inicial.textContent = placeholder;
  select.append(inicial);
  for (const opcion of opciones) {
    const elemento = document.createElement('option');
    elemento.value = texto(opcion.valor);
    elemento.textContent = texto(opcion.etiqueta) || texto(opcion.valor);
    if (opcion.inactivo === true) elemento.disabled = true;
    select.append(elemento);
  }
  select.value = texto(seleccion);
}

function lineasDelDom() {
  const tbody = nodo('#asiento-lineas');
  if (!tbody) return [];
  return [...tbody.querySelectorAll('tr[data-registro]')].map((fila) => ({
    id: fila.dataset.lineaId ?? '',
    cuentaId: fila.dataset.cuentaId ?? '',
    debe: Number(fila.dataset.debeCentavos ?? 0),
    haber: Number(fila.dataset.haberCentavos ?? 0),
    descripcion: fila.dataset.descripcion ?? ''
  }));
}

function limpiarErrores(formulario) {
  if (!formulario) return;
  for (const nodoError of formulario.querySelectorAll('[data-error]')) nodoError.remove();
  for (const control of formulario.querySelectorAll('[aria-invalid="true"]')) control.removeAttribute('aria-invalid');
}

function colocarError(formulario, clave, mensaje) {
  if (!formulario || !mensaje) return;
  let parrafo = null;
  for (const candidato of formulario.querySelectorAll('[data-error]')) {
    if (candidato.dataset.error === clave) parrafo = candidato;
  }
  if (!parrafo) {
    parrafo = document.createElement('p');
    parrafo.className = 'error-campo';
    parrafo.dataset.error = clave;
    parrafo.id = `error-asiento-${clave}`;
    parrafo.setAttribute('role', 'alert');
    const control = formulario.querySelector(`[name="${clave}"]`);
    if (control) {
      control.after(parrafo);
      control.setAttribute('aria-invalid', 'true');
    } else {
      formulario.append(parrafo);
    }
  }
  parrafo.textContent = String(mensaje);
  parrafo.hidden = false;
}

export function renderizarFormularioAsiento(datos = {}, cuentas = [], periodos = []) {
  if (typeof document === 'undefined') return null;
  const formulario = nodo('#asiento-form');
  if (!formulario) return null;
  const origen = datos && typeof datos === 'object' ? datos : {};

  llenarSelector(
    '#asiento-periodo',
    (Array.isArray(periodos) ? periodos : []).map((periodo) => ({
      valor: periodo?.id,
      etiqueta: etiquetaPeriodo(periodo)
    })),
    origen.periodoId ?? origen.periodo,
    'Seleccione un periodo'
  );
  llenarSelector(
    '#asiento-cuenta',
    (Array.isArray(cuentas) ? cuentas : []).map((cuenta) => ({
      valor: cuenta?.id,
      etiqueta: etiquetaCuenta([cuenta], cuenta?.id),
      inactivo: cuenta?.activa === false
    })),
    origen.cuentaId ?? origen.cuenta,
    'Seleccione una cuenta'
  );

  poner('#asiento-fecha', origen.fecha ?? '');
  poner('#asiento-concepto', origen.concepto ?? '');
  poner('#asiento-tipo', origen.tipo ?? 'ajuste');
  formulario.dataset.asientoId = texto(origen.id);
  limpiarErrores(formulario);
  renderizarLineas(Array.isArray(origen.lineas) ? origen.lineas : [], cuentas);
  return formulario;
}

export function leerFormularioAsiento() {
  if (typeof document === 'undefined') return null;
  const formulario = nodo('#asiento-form');
  if (!formulario) return null;
  return {
    id: formulario.dataset.asientoId || undefined,
    fecha: nodo('#asiento-fecha')?.value ?? '',
    concepto: (nodo('#asiento-concepto')?.value ?? '').trim(),
    tipo: nodo('#asiento-tipo')?.value ?? '',
    periodoId: nodo('#asiento-periodo')?.value ?? '',
    cuentaId: nodo('#asiento-cuenta')?.value ?? '',
    lineas: lineasDelDom()
  };
}

export function agregarLinea(linea, cuentas) {
  if (typeof document === 'undefined') return null;
  const tbody = nodo('#asiento-lineas');
  if (!tbody) return null;
  const datos = linea && typeof linea === 'object' ? linea : {};
  const debe = centavosDe(datos.debeCentavos ?? datos.debe);
  const haber = centavosDe(datos.haberCentavos ?? datos.haber);
  const id = texto(datos.id) || `lin-${tbody.querySelectorAll('tr[data-registro]').length + 1}`;

  const fila = document.createElement('tr');
  fila.dataset.registro = 'true';
  fila.dataset.lineaId = id;
  fila.dataset.cuentaId = texto(datos.cuentaId);
  fila.dataset.debeCentavos = String(debe);
  fila.dataset.haberCentavos = String(haber);
  fila.dataset.descripcion = texto(datos.descripcion);

  const cuenta = document.createElement('td');
  cuenta.textContent = etiquetaCuenta(cuentas, datos.cuentaId);
  const descripcion = document.createElement('td');
  descripcion.textContent = fila.dataset.descripcion;
  const acciones = document.createElement('td');
  const eliminar = document.createElement('button');
  eliminar.type = 'button';
  eliminar.className = 'boton-enlace';
  eliminar.dataset.accion = 'eliminar-linea';
  eliminar.dataset.lineaId = id;
  eliminar.textContent = 'Eliminar';
  eliminar.setAttribute('aria-label', `Eliminar línea ${id}`);
  acciones.append(eliminar);

  fila.append(cuenta, descripcion, celdaMonto(debe), celdaMonto(haber), acciones);
  tbody.append(fila);
  actualizarTotales(lineasDelDom());
  return fila;
}

export function renderizarLineas(lineas, cuentas) {
  if (typeof document === 'undefined') return null;
  const tbody = nodo('#asiento-lineas');
  if (!tbody) return null;
  tbody.replaceChildren();
  for (const linea of Array.isArray(lineas) ? lineas : []) agregarLinea(linea, cuentas);
  actualizarTotales(lineasDelDom());
  return tbody;
}

export function actualizarTotales(lineas) {
  if (typeof document === 'undefined') return null;
  const debitos = nodo('#asiento-total-debitos');
  const creditos = nodo('#asiento-total-creditos');
  const diferencia = nodo('#asiento-diferencia');
  if (!debitos || !creditos || !diferencia) return null;
  const lista = Array.isArray(lineas) ? lineas : [];
  const totalDebe = sumarCentavos(lista.map((linea) => centavosDe(linea?.debeCentavos ?? linea?.debe)));
  const totalHaber = sumarCentavos(lista.map((linea) => centavosDe(linea?.haberCentavos ?? linea?.haber)));
  const resto = totalDebe - totalHaber;
  debitos.textContent = formatearCLP(totalDebe);
  creditos.textContent = formatearCLP(totalHaber);
  diferencia.textContent = formatearCLP(resto);
  debitos.dataset.centavos = String(totalDebe);
  creditos.dataset.centavos = String(totalHaber);
  diferencia.dataset.centavos = String(resto);
  diferencia.dataset.cuadrado = String(resto === 0);
  return diferencia;
}

export function limpiarFormularioAsiento() {
  if (typeof document === 'undefined') return null;
  const formulario = nodo('#asiento-form');
  if (!formulario) return null;
  poner('#asiento-fecha', '');
  poner('#asiento-concepto', '');
  poner('#asiento-tipo', 'ajuste');
  if (nodo('#asiento-periodo')) nodo('#asiento-periodo').value = '';
  if (nodo('#asiento-cuenta')) nodo('#asiento-cuenta').value = '';
  const tbody = nodo('#asiento-lineas');
  if (tbody) tbody.replaceChildren();
  actualizarTotales([]);
  limpiarErrores(formulario);
  formulario.dataset.asientoId = '';
  return formulario;
}

export function mostrarErroresAsiento(errores = {}) {
  if (typeof document === 'undefined') return null;
  const formulario = nodo('#asiento-form');
  if (!formulario) return null;
  limpiarErrores(formulario);
  const fuente = errores && typeof errores === 'object' ? errores : {};
  for (const [clave, mensaje] of Object.entries(fuente)) {
    let destino = clave;
    if (clave === 'periodoId' || clave === 'periodo') destino = 'periodo';
    if (clave === 'cuentaId') destino = 'cuenta';
    if (clave === 'montoCentavos' || clave === 'monto') destino = 'debe';
    if (clave === 'lineas' || clave === 'totales' || clave === 'global') destino = 'general';
    colocarError(formulario, destino, mensaje);
  }
  return formulario;
}
