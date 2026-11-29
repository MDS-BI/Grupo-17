function formulario() {
  if (typeof document === 'undefined') return null;
  return document.querySelector('#periodo-form');
}

function poner(selector, contenido) {
  if (typeof document === 'undefined') return;
  const nodo = document.querySelector(selector);
  if (!nodo) return;
  nodo.value = contenido === null || contenido === undefined ? '' : String(contenido);
}

export function renderizarFormularioPeriodo(periodo = null) {
  const nodo = formulario();
  if (!nodo) return null;
  const datos = periodo && typeof periodo === 'object' ? periodo : {};
  poner('#periodo-nombre', datos.nombre ?? '');
  poner('#periodo-fecha-inicio', datos.fechaInicio ?? '');
  poner('#periodo-fecha-fin', datos.fechaFin ?? '');
  nodo.dataset.periodoId = datos.id ?? '';
  nodo.dataset.estado = datos.estado ?? '';
  return nodo;
}

export function leerFormularioPeriodo() {
  if (typeof document === 'undefined') return null;
  const nodo = formulario();
  if (!nodo) return null;
  return {
    id: nodo.dataset.periodoId || undefined,
    nombre: document.querySelector('#periodo-nombre')?.value.trim() ?? '',
    fechaInicio: document.querySelector('#periodo-fecha-inicio')?.value ?? '',
    fechaFin: document.querySelector('#periodo-fecha-fin')?.value ?? ''
  };
}

export function limpiarFormularioPeriodo() {
  return renderizarFormularioPeriodo(null);
}
