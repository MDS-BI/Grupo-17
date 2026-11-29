import { aCentavosSeguro } from '../../contabilidad/dinero.js';

function nodo(selector) {
  if (typeof document === 'undefined') return null;
  return document.querySelector(selector);
}

function poner(selector, contenido) {
  const elemento = nodo(selector);
  if (!elemento) return;
  elemento.value = contenido === null || contenido === undefined ? '' : String(contenido);
}

function texto(valor) {
  return String(valor ?? '').trim();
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

function limpiarErrores(formulario) {
  if (!formulario) return;
  for (const nodoError of formulario.querySelectorAll('[data-error]')) nodoError.remove();
  for (const control of formulario.querySelectorAll('[aria-invalid="true"]')) control.removeAttribute('aria-invalid');
  const monto = nodo('#error-pago-amount');
  if (monto) {
    monto.textContent = '';
    monto.hidden = true;
  }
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
    parrafo.id = `error-pago-${clave}`;
    parrafo.setAttribute('role', 'alert');
    const selector = clave === 'fecha' ? '#pago-fecha'
      : clave === 'vencimiento' ? '#pago-vencimiento'
        : clave === 'cuentaId' ? '#pago-cuenta'
          : clave === 'entidadId' ? '#pago-entidad'
            : '';
    const control = selector ? nodo(selector) : null;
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

function llenarEntidades(entidades, seleccion) {
  const select = nodo('#pago-entidad');
  if (!select) return;
  select.replaceChildren();
  const inicial = document.createElement('option');
  inicial.value = '';
  inicial.textContent = 'Seleccione un tercero';
  select.append(inicial);
  for (const entidad of Array.isArray(entidades) ? entidades : []) {
    const opcion = document.createElement('option');
    opcion.value = texto(entidad?.id);
    opcion.dataset.entidadTipo = texto(entidad?.tipo ?? entidad?.tipoEntidad);
    opcion.textContent = texto(entidad?.nombre) || texto(entidad?.id);
    select.append(opcion);
  }
  select.value = texto(seleccion);
}

function llenarCuentas(cuentas, seleccion) {
  const select = nodo('#pago-cuenta');
  if (!select) return;
  select.replaceChildren();
  const inicial = document.createElement('option');
  inicial.value = '';
  inicial.textContent = 'Seleccione una cuenta';
  select.append(inicial);
  for (const cuenta of Array.isArray(cuentas) ? cuentas : []) {
    const opcion = document.createElement('option');
    opcion.value = texto(cuenta?.id);
    opcion.textContent = texto(cuenta?.codigo) === ''
      ? texto(cuenta?.nombre)
      : `${cuenta.codigo} - ${cuenta.nombre}`;
    opcion.disabled = cuenta?.activa === false;
    select.append(opcion);
  }
  select.value = texto(seleccion);
}

function entidadSeleccionada() {
  const select = nodo('#pago-entidad');
  if (!select || select.value === '') return null;
  const opcion = select.selectedOptions?.[0]
    || [...select.options].find((entrada) => entrada.value === select.value);
  return opcion ?? null;
}

export function renderizarFormularioPago(datos = {}, entidades = [], cuentas = []) {
  if (typeof document === 'undefined') return null;
  const formulario = nodo('#pago-form');
  if (!formulario) return null;
  const origen = datos && typeof datos === 'object' ? datos : {};
  llenarEntidades(entidades, origen.entidadId);
  llenarCuentas(cuentas, origen.cuentaId);

  poner('#pago-tipo', origen.tipo ?? 'pago');
  poner('#pago-fecha', origen.fecha ?? '');
  poner('#pago-vencimiento', origen.vencimiento ?? '');
  poner('#pago-metodo', origen.metodo ?? 'transferencia');
  poner('#pago-monto', origen.montoCentavos ?? origen.monto ?? '');
  poner('#pago-notas', origen.notas ?? '');
  const confirmacion = nodo('#mensaje-confirmacion');
  if (confirmacion) {
    confirmacion.textContent = '';
    confirmacion.hidden = true;
  }
  limpiarErrores(formulario);
  formulario.dataset.pagoId = texto(origen.id);
  return formulario;
}

export function leerFormularioPago() {
  if (typeof document === 'undefined') return null;
  const formulario = nodo('#pago-form');
  if (!formulario) return null;
  const entidad = entidadSeleccionada();
  const centavos = centavosDe(nodo('#pago-monto')?.value ?? 0);
  return {
    id: formulario.dataset.pagoId || undefined,
    tipo: nodo('#pago-tipo')?.value ?? '',
    fecha: nodo('#pago-fecha')?.value ?? '',
    vencimiento: nodo('#pago-vencimiento')?.value ?? '',
    entidadTipo: entidad?.dataset.entidadTipo ?? '',
    entidadId: nodo('#pago-entidad')?.value ?? '',
    entidadNombre: entidad?.textContent ?? '',
    cuentaId: nodo('#pago-cuenta')?.value ?? '',
    metodo: nodo('#pago-metodo')?.value ?? '',
    montoCentavos: centavos,
    monto: centavos,
    notas: (nodo('#pago-notas')?.value ?? '').trim()
  };
}

export function limpiarFormularioPago() {
  if (typeof document === 'undefined') return null;
  const formulario = nodo('#pago-form');
  if (!formulario) return null;
  poner('#pago-tipo', 'pago');
  poner('#pago-fecha', '');
  poner('#pago-vencimiento', '');
  poner('#pago-metodo', 'transferencia');
  poner('#pago-monto', '');
  poner('#pago-notas', '');
  if (nodo('#pago-entidad')) nodo('#pago-entidad').value = '';
  if (nodo('#pago-cuenta')) nodo('#pago-cuenta').value = '';
  const confirmacion = nodo('#mensaje-confirmacion');
  if (confirmacion) {
    confirmacion.textContent = '';
    confirmacion.hidden = true;
  }
  limpiarErrores(formulario);
  formulario.dataset.pagoId = '';
  return formulario;
}

export function mostrarErroresPago(errores = {}) {
  if (typeof document === 'undefined') return null;
  const formulario = nodo('#pago-form');
  if (!formulario) return null;
  limpiarErrores(formulario);
  const fuente = errores && typeof errores === 'object' ? errores : {};
  const montos = new Set(['monto', 'montoCentavos', 'amount', 'importeCentavos']);
  for (const [clave, mensaje] of Object.entries(fuente)) {
    if (!mensaje) continue;
    if (montos.has(clave)) {
      const destino = nodo('#error-pago-amount');
      if (destino) {
        destino.textContent = String(mensaje);
        destino.hidden = false;
        nodo('#pago-monto')?.setAttribute('aria-invalid', 'true');
      }
      continue;
    }
    let destino = clave;
    if (clave === 'periodo' || clave === 'periodoId') destino = 'fecha';
    if (clave === 'entidadTipo' || clave === 'tercero') destino = 'entidadId';
    if (clave === 'cuenta') destino = 'cuentaId';
    colocarError(formulario, destino, mensaje);
  }
  return formulario;
}
