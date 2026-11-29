function valor(selector) {
  if (typeof document === 'undefined') return null;
  return document.querySelector(selector);
}

function asignar(selector, contenido) {
  const nodo = valor(selector);
  if (!nodo) return;
  nodo.value = contenido === null || contenido === undefined ? '' : String(contenido);
}

function limpiarErrores(formulario) {
  if (!formulario) return;
  for (const nodo of formulario.querySelectorAll('[data-error]')) nodo.remove();
  for (const nodo of formulario.querySelectorAll('[aria-invalid="true"]')) nodo.removeAttribute('aria-invalid');
}

function buscarError(formulario, clave) {
  for (const nodo of formulario.querySelectorAll('[data-error]')) {
    if (nodo.dataset.error === clave) return nodo;
  }
  return null;
}

function colocarError(formulario, clave, mensaje) {
  if (!formulario || !mensaje) return;
  let parrafo = buscarError(formulario, clave);
  if (!parrafo) {
    parrafo = document.createElement('p');
    parrafo.className = 'error-campo';
    parrafo.dataset.error = clave;
    parrafo.id = `error-cuenta-${clave}`;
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

export function renderizarFormularioCuenta(cuenta = null) {
  if (typeof document === 'undefined') return null;
  const formulario = valor('#cuenta-form');
  if (!formulario) return null;
  const datos = cuenta && typeof cuenta === 'object' ? cuenta : {};
  const edicion = Boolean(datos.id);

  asignar('#cuenta-codigo', datos.codigo ?? '');
  asignar('#cuenta-nombre', datos.nombre ?? '');
  asignar('#cuenta-tipo', datos.tipo ?? 'activo');
  asignar('#cuenta-naturaleza', datos.naturaleza ?? 'deudora');
  asignar('#cuenta-descripcion', datos.descripcion ?? '');
  const activa = valor('#cuenta-activa');
  if (activa) activa.checked = datos.activa !== false;
  const guardar = valor('#cuenta-guardar');
  if (guardar) guardar.textContent = edicion ? 'Actualizar cuenta' : 'Guardar cuenta';
  formulario.dataset.cuentaId = edicion ? String(datos.id) : '';
  formulario.dataset.estado = edicion ? 'editando' : 'creando';
  limpiarErrores(formulario);
  return formulario;
}

export function leerFormularioCuenta() {
  if (typeof document === 'undefined') return null;
  const formulario = valor('#cuenta-form');
  if (!formulario) return null;
  const activa = valor('#cuenta-activa');
  return {
    id: formulario.dataset.cuentaId || undefined,
    codigo: valor('#cuenta-codigo')?.value.trim() ?? '',
    nombre: valor('#cuenta-nombre')?.value.trim() ?? '',
    tipo: valor('#cuenta-tipo')?.value ?? '',
    naturaleza: valor('#cuenta-naturaleza')?.value ?? '',
    descripcion: valor('#cuenta-descripcion')?.value.trim() ?? '',
    activa: activa ? activa.checked : true
  };
}

export function limpiarFormularioCuenta() {
  return renderizarFormularioCuenta(null);
}

export function mostrarErroresCuenta(errores = {}) {
  if (typeof document === 'undefined') return null;
  const formulario = valor('#cuenta-form');
  if (!formulario) return null;
  limpiarErrores(formulario);
  const fuente = errores && typeof errores === 'object' ? errores : {};
  for (const [clave, mensaje] of Object.entries(fuente)) {
    const destino = clave === 'codigoDuplicado' || clave === 'global' ? 'codigo' : clave;
    colocarError(formulario, destino, mensaje);
  }
  return formulario;
}
